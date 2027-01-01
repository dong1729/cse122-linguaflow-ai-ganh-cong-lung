import {randomBytes} from "node:crypto";
import {spawn} from "node:child_process";

const limit=10*1024*1024, ttl=7*864e5, frame=32000;
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
export function header(size){
  const h=Buffer.alloc(44);
  h.write("RIFF");h.writeUInt32LE(size+36,4);h.write("WAVEfmt ",8);
  h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);
  h.writeUInt32LE(16000,24);h.writeUInt32LE(frame,28);h.writeUInt16LE(2,32);
  h.writeUInt16LE(16,34);h.write("data",36);h.writeUInt32LE(size,40);
  return h;
}

// Decode untrusted audio through pipes only. Re-encode as bounded, seekable mono PCM
// without copying other streams, container metadata or the original filename.
async function wav(input) {
  const magic=input.toString("latin1",0,4);
  const format=magic==="RIFF" && input.toString("latin1",8,12)==="WAVE"?"wav":
    magic==="OggS"?"ogg":input.readUInt32BE(0)===0x1a45dfa3?"matroska":
    input.toString("latin1",4,8)==="ftyp"?"mov":magic.startsWith("ID3")||
    (input[0]===255 && (input[1]&224)===224)?"mp3":null;
  if(!format)fail(415,"Định dạng chưa hỗ trợ. Chọn WAV, WebM, MP3, M4A hoặc Ogg.");
  if(input.subarray(0,44).equals(header(input.length-44))) {
    if(input.length%2||input.length<frame/2+44||input.length>300*frame+44)fail(422,"Bản thu cần dài từ 0,5 giây đến 5 phút.");
    return input;
  }
  const pcm=await new Promise((resolve,reject)=>{
    const parts=[];
    let n=0;
    const child=spawn("ffmpeg",["-v","error","-nostdin","-protocol_whitelist","pipe","-threads","1","-f",format,"-i","pipe:0",
      "-map","0:a:0","-t","301","-ac","1","-ar","16000","-f","s16le","pipe:1"],{timeout:20000,killSignal:"SIGKILL",stdio:["pipe","pipe","ignore"]});
    child.stdin.on("error",()=>{});
    child.on("error",()=>reject(Object.assign(Error("Máy chủ thiếu bộ chuyển âm thanh. Hãy dùng WAV mono 16 kHz."),{status:503})));
    child.stdout.on("data",chunk=>{n+=chunk.length;if(n>frame*301)child.kill("SIGKILL");else parts.push(chunk)});
    child.once("close",code=>{if(code!==0)reject(Object.assign(Error("Không giải mã được bản ghi. Thử tệp khác."),{status:422}));else resolve(Buffer.concat(parts))});
    child.stdin.end(input);
  });
  if(pcm.length>frame*300||pcm.length<frame/2)fail(422,"Bản thu cần dài từ 0,5 giây đến 5 phút.");
  return Buffer.concat([header(pcm.length),pcm]);
}
function present(row) {
  return {fileId:row.id,type:"audio/wav",name:"Bài nói · "+Math.ceil((row.size-44)/frame)+" giây",bytes:row.size,
    duration:(row.size-44)/frame,expiresAt:row.expires_at?new Date(row.expires_at).toISOString():null};
}
const missing=()=>fail(404,"Không còn bản ghi này hoặc bạn không có quyền nghe.");
export function recordings(db,canTeach){
  db.exec(`CREATE TABLE IF NOT EXISTS speech_files(
    id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL, assignment_id INTEGER NOT NULL,
    created_at INTEGER NOT NULL, expires_at INTEGER, content BLOB NOT NULL);
    CREATE INDEX IF NOT EXISTS speech_owner ON speech_files(owner_id,assignment_id,expires_at);`);
  if(db.prepare("PRAGMA user_version").get().user_version<4)db.exec("PRAGMA user_version=4");
  const trim=()=>db.prepare("DELETE FROM speech_files WHERE expires_at IS NOT NULL AND expires_at<=?").run(Date.now());
  trim();
  const state=()=>JSON.parse(db.prepare("SELECT data FROM coursework WHERE id=1").get().data);
  const lookup=(id)=>db.prepare("SELECT id,owner_id,assignment_id,expires_at,length(content) AS size FROM speech_files WHERE id=?").get(id);
  const pending=new Set();
  function canSubmit(user,assignmentId) {
    const s=state(),a=s.assignments.find(r=>r.id===assignmentId);
    if(!a||user.role!=="student"||a.type!=="speaking"||!a.studentIds.includes(user.id)||!canTeach(a.teacherId,user.id)||a.status!=="active"||
      (a.opensAt&&Date.parse(a.opensAt)>Date.now())||(!a.allowLate&&Date.parse(a.dueAt)<Date.now())||
      s.submissions.some(r=>r.studentId===user.id&&r.assignmentId===a.id&&r.status==="graded"))
      fail(403,"Không thể đính kèm cho bài này.");
  }
  return {
    async upload(req,user,assignmentId) {
      canSubmit(user,assignmentId);
      if(!/^(audio\/(wav|x-wav|webm|ogg|mpeg|mp4|x-m4a)|video\/(webm|mp4)|application\/octet-stream)(;|$)/i.test(req.headers["content-type"]||""))
        fail(415,"Cần tệp âm thanh.");
      if(Number(req.headers["content-length"])>limit)fail(413,"Giới hạn 10 MB.");
      if(pending.has(user.id)||pending.size>=3)fail(429,"Đang xử lý bản thu. Hãy thử lại sau.");
      pending.add(user.id);
      try {
        trim();
        const count=db.prepare("SELECT count(*) total FROM speech_files WHERE owner_id=? AND expires_at IS NOT NULL").get(user.id).total;
        if(count>=12)fail(429,"Đã đủ 12 bản thu tạm. Hãy gỡ bản thu chưa dùng.");
        let size=0;const parts=[];
        for await(const chunk of req){
          size+=chunk.length;
          if(size>limit)fail(413,"Giới hạn 10 MB.");
          parts.push(chunk);
        }
        if(size<44)fail(422,"Tệp âm thanh trống hoặc hỏng.");
        const buffer=await wav(Buffer.concat(parts));
        canSubmit(user,assignmentId);
        const id=randomBytes(20).toString("hex");
        db.prepare("INSERT INTO speech_files VALUES(?,?,?,?,?,?)").run(id,user.id,assignmentId,Date.now(),Date.now()+ttl,buffer);
        return present(lookup(id));
      }finally{pending.delete(user.id)}
    },
    // Called in the same SQLite transaction as the coursework write.
    attach(user,assignment,input,submit,previous) {
      if(input?.fileId!=null && typeof input.fileId!=="string")fail(422,"Mã tệp chưa hợp lệ.");
      const row=input?.fileId&&lookup(input.fileId);
      if(input?.fileId&&(!row||row.owner_id!==user.id||row.assignment_id!==assignment.id||
        assignment.type!=="speaking"||(row.expires_at&&row.expires_at<=Date.now())))missing();
      if(submit){
        if(previous?.fileId && previous.fileId!==row?.id)
          db.prepare("UPDATE speech_files SET expires_at=? WHERE id=? AND owner_id=? AND assignment_id=?").run(Date.now()+ttl,previous.fileId,user.id,assignment.id);
        if(row){
          db.prepare("UPDATE speech_files SET expires_at=NULL WHERE id=?").run(row.id);
          row.expires_at=null;
        }
      }
      if(row)return present(row);
      return input && typeof input.name==="string"?{name:input.name.slice(0,100),metadataOnly:true}:null;
    },
    serve(req,res,user,id) {
      trim();
      const row=lookup(id);
      if(!row)missing();
      const s=state(), owner=user.role==="student"&&row.owner_id===user.id;
      const instructor=user.role==="teacher" && !row.expires_at && canTeach(user.id,row.owner_id) &&
        s.assignments.some(a=>a.id===row.assignment_id&&a.teacherId===user.id&&a.studentIds.includes(row.owner_id))&&
        s.submissions.some(r=>r.assignmentId===row.assignment_id&&r.studentId===row.owner_id&&r.audioMeta?.fileId===id);
      if(!owner&&!instructor)missing();
      if(req.method==="DELETE"){
        if(!owner||!row.expires_at||s.drafts.some(d=>d.audioMeta?.fileId===id))fail(409,"Tệp còn gắn với nháp hoặc bài đã nộp.");
        db.prepare("DELETE FROM speech_files WHERE id=?").run(id);
        res.writeHead(204);return res.end();
      }
      let start=0,end=row.size-1;
      const range=req.headers.range;
      if(range){
        // "bytes=-500" là 500 byte cuối, trình phát dùng để đọc đuôi tệp.
        const m=/^bytes=(\d*)-(\d*)$/.exec(range), suffix=m&&!m[1];
        if(m)start=suffix?Math.max(0,row.size-Number(m[2])):Number(m[1]);
        if(!m||suffix&&!Number(m[2])||start>end||!suffix&&m[2]&&Number(m[2])<start){res.writeHead(416,{"Content-Range":"bytes */"+row.size});return res.end();}
        if(!suffix&&m[2])end=Math.min(end,Number(m[2]));
        res.setHeader("Content-Range",`bytes ${start}-${end}/${row.size}`);
      }
      res.writeHead(range?206:200,{"Content-Type":"audio/wav","Content-Length":end-start+1,
        "Cache-Control":"private, no-store","Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff"});
      res.end(req.method==="HEAD"?undefined:db.prepare("SELECT substr(content,?,?) AS data FROM speech_files WHERE id=?").get(start+1,end-start+1,id).data);
    }
  };
}
