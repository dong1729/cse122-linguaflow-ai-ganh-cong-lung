import { localizeLesson } from "./lesson-vi.js";
import { suggest, checkQuestion } from "./studio-ai.js";
import { DatabaseSync } from "node:sqlite";
import { createReadStream, mkdirSync, existsSync, unlinkSync, statSync, statfsSync } from "node:fs";
import { open, rm } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildLesson, normalizeCues, readCaptions, alignTranslations } from "../js/domain/studio.js";
import { youtubeVideoId } from "../js/domain/video.js";

const exec = promisify(execFile);
const run = async (tool,args,timeout=30000) =>
  (await exec(tool,args,{timeout,maxBuffer:2_000_000,killSignal:"SIGKILL"})).stdout;
const fail = (message,status=400)=>{throw Object.assign(Error(message),{status});};
const limit = 100*1024**2;
const worker = fileURLToPath(new URL("captions.py",import.meta.url));
const input = ["-v","error","-protocol_whitelist","file","-format_whitelist","mov,matroska,webm,mov,mp4,m4a,3gp,3g2,mj2"];

// Only public YouTube previews. No user files or edited lessons are cached.
export function captionCache(now=Date.now) {
  const entries=new Map();
  function prune(){
    for(const [key,row] of entries)if(row.until <= now())entries.delete(key);
  }
  function get(owner,id,fetchPreview){
    prune();
    const key=owner+":"+id;
    const hit=entries.get(key);
    if(hit)return hit.preview;
    const preview=Promise.resolve().then(fetchPreview);
    if(entries.size>=20)entries.delete(entries.keys().next().value);
    entries.set(key,{preview,until:now()+300000});
    preview.catch(()=>{if(entries.get(key)?.preview===preview)entries.delete(key)});
    return preview;
  }
  return {get,prune,clear:()=>entries.clear()};
}

export function createStudio(dir,{body,json,removeProgress}) {
  const previews=captionCache();
  const folder = join(dir,"private-media");
  const tools = process.env.LF_VIDEO_TOOLS || join(dir,"video-tools");
  const python = join(tools,process.platform==="win32"?"Scripts/python.exe":"bin/python");
  const viDir=process.env.LF_VI_TOOLS||join(tools,"vi");
  const viPython=join(viDir,process.platform==="win32"?"Scripts/python.exe":"bin/python");
  const viScript=fileURLToPath(new URL("vietnamese.py",import.meta.url));
  const hasVi=()=>existsSync(viPython)&&existsSync(join(viDir,"translate-en_vi-1_9/model/model.bin"));

  // No student text in command-line arguments, temporary files or remote services.
  async function translate(lines) {
    if(!Array.isArray(lines)||!lines.length||lines.length>40||
       lines.some(line=>typeof line!=="string"||!line.trim()||line.length>600)||lines.join("").length>6000)
      fail("Mỗi lần dịch tối đa 40 câu và 6.000 ký tự.",422);
    if(!hasVi())fail("Máy chủ chưa cài bộ dịch Anh–Việt.",503);
    return task(async()=>{
      try{
        const pending=exec(viPython,["-I","-B",viScript],{timeout:45000,maxBuffer:300000,killSignal:"SIGKILL"});
        pending.child.stdin.on("error",()=>{}); // Child exit is handled by the awaited promise.
        pending.child.stdin.end(JSON.stringify(lines));
        const translations=JSON.parse((await pending).stdout);
        if(!Array.isArray(translations)||translations.length!==lines.length)throw Error();
        return {translations:translations.map(v=>typeof v==="string"&&v.trim()&&v.length<=600?v.trim():"")};
      }catch{fail("Bộ dịch tiếng Việt chưa phản hồi. Hãy thử lại.",503)}
    });
  }
  // Recheck after setup or when the user reopens Studio. Share concurrent probes.
  let probe;
  function capabilities(refresh=false){
    if(refresh)probe=undefined;
    return probe??=Promise.all([
      run("ffmpeg",["-version"],5000).then(()=>true,()=>false),
      run("ffprobe",["-version"],5000).then(()=>true,()=>false),
      run(python,["-B","-c","import importlib.util as u; print(int(u.find_spec('youtube_transcript_api')!=None),int(u.find_spec('pywhispercpp')!=None))"],5000)
        .then(s=>s.trim().split(" "),()=>[])
    ]).then(([ffmpeg,ffprobe,[yt,voice]])=>({
      vietnamese:hasVi(),subtitles:true,upload:ffprobe,embedded:ffprobe&&ffmpeg,youtube:yt==="1",
      whisper:ffmpeg&&ffprobe&&voice==="1"&&existsSync(join(tools,"ggml-base.en.bin"))
    }));
  }
  mkdirSync(folder,{recursive:true,mode:0o700});
  const db = new DatabaseSync(join(dir,"studio.sqlite"));
  db.exec(`CREATE TABLE IF NOT EXISTS studio (
    id INTEGER PRIMARY KEY AUTOINCREMENT, owner INTEGER NOT NULL,
    media TEXT UNIQUE, duration REAL NOT NULL, payload TEXT, created INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS studio_owner ON studio(owner)`);
  const discard = row => {
    if (row.media && existsSync(join(folder,row.media))) unlinkSync(join(folder,row.media));
    db.prepare("DELETE FROM studio WHERE id=? AND owner=?").run(row.id,row.owner);
  };
  function expire() {
    for(const row of db.prepare("SELECT * FROM studio WHERE payload IS NULL AND created < ?").all(Date.now()-3600000)) discard(row);
  }
  expire();
  const timer=setInterval(expire, 900000).unref();
  const purge=setInterval(previews.prune,60000).unref();
  let active = 0;
  const queue=[];
  // One CPU-heavy job at a time on a host. A finished upload waits its turn instead of being thrown away.
  async function task(fn,wait=false) {
    if (active>=(process.env.LF_HOSTED==="1"?1:2)) {
      if(!wait)fail("Máy chủ đang xử lý video. Hãy thử lại sau.",429);
      await new Promise(resolve=>queue.push(resolve)); // The finished job hands over its slot.
    } else active++;
    try {return await fn();} finally {
      const next=queue.shift();
      if(next)next();else active--;
    }
  }
  // Receiving a file only uses the network, so a slow connection must not hold the CPU slot.
  const uploading=new Map();
  // AI suggestions run on another service. Limit them per learner to protect the shared quota.
  const asked=new Map();
  function allowSuggestion(owner){
    const now=Date.now();
    for(const [id,times] of asked)if(times.at(-1)<=now-60000)asked.delete(id);
    const recent=(asked.get(owner)||[]).filter(t=>t>now-60000);
    if(recent.length>=5)fail("Đã dùng 5 gợi ý trong một phút. Vui lòng chờ.",429);
    asked.set(owner,[...recent,now]);
  }
  async function upload(req,owner,auto) {
    const bytes = Number(req.headers["content-length"]);
    if (!Number.isSafeInteger(bytes) || bytes<1 || bytes>limit) fail("Mỗi video tối đa 100 MB.",413);
    const ext = {"video/mp4":"mp4","video/webm":"webm"}[req.headers["content-type"]];
    if (!ext || typeof ext !== "string") fail("Chọn tệp MP4 hoặc WebM.",415);
    if (db.prepare("SELECT count(*) n FROM studio WHERE owner=? AND media IS NOT NULL").get(owner).n >= 20) fail("Thư viện tối đa 20 tệp. Hãy xóa video cũ trước.");
    if(uploading.has(owner))fail("Bạn đang tải một video khác. Hãy đợi video đó xong.",429);
    if(uploading.size>=3)fail("Máy chủ đang nhận nhiều video. Hãy thử lại sau.",429);
    const disk=statfsSync(folder),incoming=[...uploading.values()].reduce((sum,n)=>sum+n,0);
    if (disk.bavail*disk.bsize < bytes+incoming+128*1024*1024) fail("Kho video gần đầy. Hãy xóa video cũ hoặc liên hệ quản trị viên.",507);
    const media = randomUUID()+"."+ext, file = join(folder,media);
    let kept=false;
    uploading.set(owner,bytes);
    try {
      const target = await open(file,"wx",0o600);
      try {await target.writeFile(req);} finally {await target.close();}
      if (statSync(file).size!==bytes) fail("Tệp tải lên chưa hoàn tất.");
      const result=await task(()=>analyzeUpload(file,ext,auto),true);
      db.prepare("INSERT INTO studio(owner,media,duration,created) VALUES (?,?,?,?)").run(owner,media,result.duration,Date.now());
      kept=true;
      return {media,...result};
    } finally {
      uploading.delete(owner);
      await rm(file+".wav",{force:true});
      if (!kept) await rm(file,{force:true});
    }
  }
  async function analyzeUpload(file,ext,auto) {
    let info;
    try {
      info = JSON.parse(await run("ffprobe",[...input,"-show_entries","format=duration,format_name:stream=index,codec_type,codec_name:stream_tags=language","-of","json",file]));
    } catch(e) {fail(e.code==="ENOENT"?"Máy chủ thiếu FFprobe.":"Không đọc được tệp. Hãy dùng MP4 hoặc WebM hợp lệ.");}
    const duration = Math.ceil(Number(info.format.duration)*1000)/1000;
    if (!info.streams.some(s=>s.codec_type==="video") || !Number.isFinite(duration) || duration<1 || duration>600 ||
        !info.format.format_name.includes(ext)) fail("Cần video đúng định dạng dài từ 1 giây đến 10 phút.");
    let segments=[], origin="", warning="";
    if (auto) {
      const sub = info.streams.find(s=>s.codec_type==="subtitle" && /^(eng?|und)$/i.test(s.tags?.language||"und") &&
        ["mov_text","subrip","webvtt","ass"].includes(s.codec_name));
      if (sub) {
        try {
          segments=readCaptions(await run("ffmpeg",[...input,"-i",file,"-map","0:"+sub.index,"-f","srt","-"]),duration);
          origin="Phụ đề nhúng";
        } catch { /* Try speech if the text track cannot be used. */ }
      }
      if (!segments.length) {
        if(!info.streams.some(s=>s.codec_type==="audio")) {
          warning="Video không có luồng âm thanh hoặc phụ đề đọc được.";
        } else if(!existsSync(python)||!existsSync(join(tools,"ggml-base.en.bin"))) {
          warning="Máy chủ thiếu Whisper. Xem hướng dẫn cài đặt trong DOC-TRUOC.txt.";
        } else {
          try {
            // Detect silence during conversion without removing pauses or shifting timestamps.
            const {stderr}=await exec("ffmpeg",[...input,"-v","info","-i",file,"-map","0:a:0",
              "-t","600","-ac","1","-ar","16000","-af","volumedetect","-c:a","pcm_s16le",file+".wav"],
              {timeout:60000,maxBuffer:2_000_000,killSignal:"SIGKILL"});
            const peak=Array.from(stderr.matchAll(/max_volume: ([-.\d]+) dB/g)).at(-1);
            if(peak && Number(peak[1])<=-90) {
              warning="Âm thanh im lặng. Hãy kiểm tra lại bản ghi.";
            } else {
              const raw=JSON.parse(await run(python,[worker,"audio",file+".wav"],240000));
              segments=normalizeCues(raw,duration,true);
              origin="Whisper · tiếng Anh";
            }
          } catch(error){
            warning=error.code==="ENOENT"?"Máy chủ thiếu FFmpeg.":"Chưa nhận dạng được lời thoại rõ ràng.";
          }
        }
        if(!segments.length)warning+=" Hãy nhập SRT/VTT cho video này.";
      }
    }
    return {duration,segments,origin,warning};
  }
  async function stream(req,res,row) {
    const file = join(folder,row.media), size = statSync(file).size;
    const range = req.headers.range, match = range?.match(/^bytes=(\d*)-(\d*)$/);
    const start = !range ? 0 : match?.[1] ? Number(match[1]) : Math.max(0,size-Number(match?.[2]));
    const end = match?.[2] && match[1] ? Math.min(size-1,Number(match[2])) : size-1;
    if ((range && (!match||(!match[1]&&!match[2]))) || !Number.isSafeInteger(start) || start<0 || start>end) {
      res.writeHead(416,{"Content-Range":"bytes */"+size});return res.end();
    }
    res.writeHead(range?206:200,{"Content-Type":row.media.endsWith(".mp4")?"video/mp4":"video/webm",
      "Cache-Control":"private, no-store","Accept-Ranges":"bytes","Content-Length":end-start+1,
      "X-Content-Type-Options":"nosniff","Cross-Origin-Resource-Policy":"same-origin",
      ...(range?{"Content-Range":`bytes ${start}-${end}/${size}`}:{})});
    if(req.method==="HEAD") return res.end();
    await pipeline(createReadStream(file,{start,end}),res).catch(()=>res.destroy());
  }
  const handler=async (req,res,url,owner) => {
    const route=url.pathname.slice("/api/studio".length), method=req.method;
    const reply=data=>json(res,200,data);
    if(route==="/status"&&method==="GET")return reply(await capabilities(true));
    if(route==="/vietnamese"&&method==="POST")return reply(await translate((await body(req))?.lines));
    if(route==="/analyze"&&method==="POST"){
      const data=await body(req);
      try{
        const duration=Number(data?.duration);
        const rows=typeof data?.subtitles==="string"?readCaptions(data.subtitles,duration):data?.segments;
        const seconds=duration||Math.ceil(rows.at(-1)?.end);
        const info=buildLesson(rows,seconds);
        if(data?.vietnamese){
          const aligned=alignTranslations(info.segments,data.vietnamese,seconds);
          info.segments=aligned.segments;
          info.alignment={matched:aligned.matched,total:aligned.total};
        }
        return reply({...info,duration:seconds});
      }catch(e){fail(e instanceof TypeError?"Kiểm tra dữ liệu phụ đề.":e.message,422)}
    }
    if(route==="/upload" && method==="POST")
      return reply(await upload(req,owner,url.searchParams.get("mode")!=="manual"));
    const media=route.match(/^\/media\/([a-f0-9-]{36}\.(?:mp4|webm))$/)?.[1];
    if(media) {
      const row=db.prepare("SELECT * FROM studio WHERE owner=? AND media=?").get(owner,media);
      if(!row) fail("Không tìm thấy video.",404);
      if(method==="GET" || method==="HEAD") return stream(req,res,row);
      if(method==="DELETE" && !row.payload) {discard(row);return reply({ok:true});}
    }
    if(route==="/suggest" && method==="POST"){
      const data=await body(req);
      allowSuggestion(owner);
      return reply(await suggest(data));
    }
    if(route==="/captions" && method==="POST") {
      const id=youtubeVideoId((await body(req))?.url);
      if(!id) fail("Cần liên kết YouTube HTTPS hợp lệ.");
      if(!(await capabilities()).youtube && !(await capabilities(true)).youtube)
          fail("Thiếu bộ đọc YouTube. Trên máy chạy LinguaFlow, chạy npm run setup:captions rồi thử lại. Bạn cũng có thể nhập SRT/VTT.",503);
      return reply(await previews.get(owner,id,()=>task(async()=>{
        let cues;
        try {cues=JSON.parse(await run(python,["-B",worker,"youtube",id],60000));}
        catch(error){
          if(error.killed||error.code===75)
            fail("YouTube phản hồi chậm. Thử lại hoặc nhập phụ đề SRT/VTT.",504);
          fail("Không đọc được phụ đề tiếng Anh công khai. Chọn Nhập phụ đề để dùng SRT/VTT.",422);
        }
        if(!Array.isArray(cues)||!cues.length||cues.length>1000)fail("Cần 1–1000 dòng phụ đề. Hãy dùng tệp SRT/VTT ngắn hơn.",422);
        const duration=Math.ceil(Math.max(...cues.map(s=>s.end)));
        try {
          const lesson=buildLesson(normalizeCues(cues,duration,true),duration);
          return {...localizeLesson(id,lesson),duration,rawCount:cues.length,origin:"Phụ đề YouTube"};
        }
        catch(e){fail(e.message,422);}
      })));
    }
    if(!route && method==="GET") return reply({lessons:db.prepare("SELECT payload FROM studio WHERE owner=? AND payload IS NOT NULL ORDER BY id DESC").all(owner).map(row=>{
      const saved=JSON.parse(row.payload);
      return localizeLesson(youtubeVideoId(saved.sourceUrl),saved);
    })});
    if(!route && method==="POST") {
      const data=await body(req);
      if(!data || typeof data!=="object")fail("Thiếu dữ liệu bài học.");
      const title=String(data.title||"").trim(), yt=youtubeVideoId(data.url);
      // The same preview can be retried after a lost response. Check it before
      // looking for the temporary file, which may have become a saved lesson.
      let receipt;
      if(data.saveId!==undefined) {
        if(typeof data.saveId!=="string"||!/^[a-f0-9-]{36}$/i.test(data.saveId))fail("Mã lưu bài không hợp lệ.");
        receipt={saveId:data.saveId,signature:createHash("sha256").update(JSON.stringify(data)).digest("hex")};
        const prior=db.prepare("SELECT payload FROM studio WHERE owner=? AND json_extract(payload,'$.saveId')=?").get(owner,data.saveId);
        if(prior) {
          const lesson=JSON.parse(prior.payload);
          if(lesson.signature!==receipt.signature)fail("Bài đã được lưu trước khi nội dung thay đổi. Hãy tải SRT đã sửa và kiểm tra thư viện.",409);
          return reply({lesson:localizeLesson(yt,lesson)});
        }
      }
      const draft=typeof data.media==="string" && db.prepare("SELECT * FROM studio WHERE owner=? AND media=? AND payload IS NULL").get(owner,data.media);
      if(!draft && (!yt || data.media)) fail("Video chưa hợp lệ hoặc bản tạm đã hết hạn. Hãy tải lại.");
      if(!title || title.length>120) fail("Đặt tên bài học từ 1 đến 120 ký tự.");
      if(db.prepare("SELECT count(*) n FROM studio WHERE owner=? AND payload IS NOT NULL").get(owner).n>=60) fail("Thư viện đã đủ 60 bài học.");
      const duration=draft?.duration || Number(data.duration);
      if(!Number.isFinite(duration)||duration<1)fail("Thời lượng cần từ 1 giây.");
      let content;
      try {content=buildLesson(data.segments,duration);}
      catch(e){fail(e.message,422);}
      if(data.question) {
        const q=checkQuestion(data.question,content.segments.map(s=>s.text));
        content.questions.push({id:content.questions.length+1,type:"mcq",question:q.question,options:q.options,answer:q.answer,
          segment:q.line,explain:`Câu ${q.line+1} · ${content.segments[q.line].text}`});
      }
      const key=draft?.id || db.prepare("INSERT INTO studio(owner,duration,created) VALUES(?,?,?)").run(owner,duration,Date.now()).lastInsertRowid;
      const lesson={...content,...receipt,id:2000000000+key,title,sourceUrl:draft?"/api/studio/media/"+draft.media:"https://www.youtube.com/watch?v="+yt,
        sourceCredit:draft?"Video cá nhân":"YouTube · "+yt,channelName:"Bài của tôi",duration_sec:duration,status:"active",studio:true};
      db.prepare("UPDATE studio SET payload=? WHERE id=? AND owner=?").run(JSON.stringify(lesson),key,owner);
      return reply({lesson:localizeLesson(yt,lesson)});
    }
    if(method==="DELETE" && /^\/\d+$/.test(route)) {
      const row=db.prepare("SELECT * FROM studio WHERE id=? AND owner=? AND payload IS NOT NULL").get(Number(route.slice(1))-2000000000,owner);
      if(!row) fail("Không tìm thấy bài học.",404);
      discard(row);
      await removeProgress?.(owner,row.id+2000000000);
      return reply({ok:true});
    }
    fail("Không có thao tác này.",404);
  };
  // A short mono sample goes straight to the existing local Whisper worker.
  // Separate permission from video. Share the CPU slot, never keep the voice.
  const recent=new Map();
  handler.recognize=async (req,owner)=>{
    if(req.headers["x-lf-consent"]!=="once")fail("Cần đồng ý gửi bản thu này.",400);
    if(req.headers["content-type"]!=="application/octet-stream")fail("Cần âm thanh PCM 16 kHz.",415);
    const length=Number(req.headers["content-length"]);
    if(!Number.isInteger(length)||length%2||length<12800||length>960000)
      fail("Cần bản thu từ 0,4 đến 30 giây.",413);
    if(!existsSync(python)||!existsSync(join(tools,"ggml-base.en.bin")))
      fail("Máy chủ chưa có Whisper. Bạn vẫn có thể gõ lại để đối chiếu.",503);
    for(const [id,t] of recent)if(t<Date.now()-60000)recent.delete(id);
    const last=recent.get(owner);
    if(last && last>Date.now()-5000)fail("Hãy đợi 5 giây trước lần đối chiếu tiếp theo.",429);
    return task(async()=>{
      recent.set(owner,Date.now());
      const chunks=[];
      for await(const chunk of req)chunks.push(chunk);
      const data=Buffer.concat(chunks);
      if(data.length!==length)fail("Bản thu chưa tải xong.");
      let text;
      try{
        const work=exec(python,["-I","-B",worker,"practice","-"],{timeout:45000,maxBuffer:200000,killSignal:"SIGKILL"});
        work.child.stdin.on("error",()=>{});
        work.child.stdin.end(data);
        text=JSON.parse((await work).stdout).map(s=>s.text).join(" ").trim();
      }catch{fail("Chưa nhận dạng được. Bạn có thể gõ lại câu vừa đọc.",503)}
      if(!text||text.length>480)fail("Chưa nghe rõ lời. Hãy thu lại ở nơi yên tĩnh.",422);
      return {text};
    });
  };
  handler.owns=(owner,id)=>!!db.prepare("SELECT 1 FROM studio WHERE owner=? AND id=? AND payload IS NOT NULL").get(owner,id-2000000000);
  handler.ready=()=>!!db.prepare("SELECT 1 FROM studio LIMIT 1").all();
  handler.close=()=>{clearInterval(timer);clearInterval(purge);previews.clear();db.close();};
  return handler;
}
