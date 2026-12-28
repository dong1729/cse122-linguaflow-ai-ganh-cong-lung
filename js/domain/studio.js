import { parseSubtitles } from "./subtitles.js";

const stop = new Set("with your from that this have just they what when there like would could should about because then will some only very been these into more their them know think want well it's that's i've don't you're here really".split(" "));
const words = text => text.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) || [];
const round = n => Math.round(n * 1000) / 1000;
const clean = text => text.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g,
  s => ({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'","&apos;":"'","&nbsp;":" "})[s])
  .replace(/\[(?:music|applause|laughter|silence|inaudible|blank_audio)\]/ig, "")
  .replace(/[’‘]/g,"'").replace(/\s+/g," ").trim();

export function readCaptions(raw, duration) {
  if (!raw?.trim() || raw.length > 300000) throw Error("Nhập phụ đề SRT hoặc VTT, tối đa 300.000 ký tự.");
  // Pasted YouTube transcripts mark only starts. Never invent a start or
  // silently discard text that arrives before the first timestamp.
  if(!raw.includes("-->") && /^\d{1,2}:\d{2}/.test(raw.trim())){
    const rows=[];
    for(const line of raw.trim().split(/\r?\n/)){
      const match=line.trim().match(/^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\s+(.*))?$/);
      if(!match){
        if(!rows.length)throw Error("Thiếu mốc thời gian đầu tiên.");
        rows.at(-1).text+=" "+line.trim();
        continue;
      }
      const [,h,m,s,text=""]=match;
      const start=Number(h||0)*3600+Number(m)*60+Number(s);
      if(+s>=60||(h&&+m>=60)||start<=(rows.at(-1)?.start??-1))throw Error("Các mốc phải hợp lệ và tăng dần.");
      if(rows.length)rows.at(-1).end=start;
      rows.push({start,end:duration||start+4,text});
    }
    if(rows.some(row=>!row.text.trim()))throw Error("Có mốc chưa có lời thoại.");
    return normalizeCues(rows,duration||7200,true);
  }
  return normalizeCues(parseSubtitles(raw.trim(), duration || 7200, {overlap:true, limit:1000}), duration || 7200, true);
}

// YouTube rolls the end of one cue into the start of the next. Keep each word once.
export function normalizeCues(rows, duration, automatic=false) {
  if (!Number.isFinite(duration) || duration <= 0 || duration > 7200) throw Error("Thời lượng phải từ 1 giây đến 2 giờ.");
  if (!Array.isArray(rows) || rows.length > 1000) throw Error("Quá nhiều dòng phụ đề. Hãy chia nhỏ video.");
  const result = [];
  for (const [i,row] of rows.entries()) {
    if(typeof row?.start!=="number" || typeof row?.end!=="number")throw Error(`Kiểm tra lại mốc giây của câu ${i+1}.`);
    const start = round(row.start), end = round(row.end);
    let text = typeof row?.text === "string" ? clean(row.text) : "";
    if (automatic && !text) continue;
    const prev = result.at(-1);
    if (!Number.isFinite(start+end) || start < 0 || start >= end || start >= duration ||
        end > duration + (automatic ? 0.5 : 0) || !text || text.length > 600 ||
        (prev && start < (automatic ? prev.start : prev.end))) {
      throw Error(`Câu ${i+1} chưa hợp lệ. Kiểm tra nội dung, thời lượng và các mốc trùng nhau.`);
    }
    if (automatic && prev && start < prev.end) {
      const a = prev.text.split(" "), b = text.split(" ");
      for (let n = Math.min(a.length, b.length); n > 0; n--) {
        if (a.slice(-n).join(" ") === b.slice(0,n).join(" ")) {
          text = b.slice(n).join(" ");
          break;
        }
      }
      if (!text || start === prev.start) {
        if (text) prev.text += " " + text;
        prev.end = Math.min(duration, Math.max(end, prev.end));
        continue;
      }
      prev.end = start;
    }
    if (automatic && prev && start - prev.end < .45 && !/[.?!]$/.test(prev.text)
        && prev.text.length + text.length < 102 && end - prev.start < 8) {
      prev.text += " " + text;
      prev.end = Math.min(duration,end);
      continue;
    }
    result.push({ id: result.length+1, start, end:Math.min(duration,end), text,
      translation:typeof row.translation === "string" ? row.translation.trim().slice(0,600) : "" });
  }
  if (!result.length || result.length > 500) throw Error("Cần 1–500 câu có lời thoại. Hãy chọn đoạn ngắn hơn hoặc nhập phụ đề.");
  return result;
}

export function buildLesson(cues, duration) {
  const segments = normalizeCues(cues,duration);
  const vocab = new Map();
  let count = 0, seconds = 0, long = 0;
  const lines = segments.map((cue,index) => {
    const line = words(cue.text);
    seconds += cue.end-cue.start;
    count += line.length;
    for (const word of line) {
      if (word.length >= 7) long++;
      if (word.length < 4 || stop.has(word)) continue;
      if (!vocab.has(word)) vocab.set(word,{word,count:0,index});
      vocab.get(word).count++;
    }
    return [...new Set(line)];
  });
  if (!count) throw Error("Chưa tìm thấy lời thoại tiếng Anh để tạo bài.");
  const wpm = Math.round(60*count/seconds);
  const level = (wpm > 175 || long/count > .24) ? "B2" : (wpm > 125 || long/count > .13) ? "B1" : "A2";
  const ranked = [...vocab.values()].sort((a,b) => b.count-a.count || b.word.length-a.word.length);
  const keywords = ranked.slice(0,10);
  const used = new Set(), questions = [];
  // Sample across the whole lesson and alternate recall with recognition.
  const size = Math.max(1,Math.ceil(lines.length/8));
  for (let base=0; base<lines.length; base+=size) {
    const choices = lines.slice(base,base+size).flatMap((line,i)=>line.map(word=>({word,i:i+base})))
      .filter(x=>!used.has(x.word)).sort((a,b)=>Number(vocab.has(b.word))-Number(vocab.has(a.word)) || b.word.length-a.word.length);
    if (!choices.length) continue;
    const {word,i} = choices[0], cue = segments[i];
    const question = cue.text.replace(/_{5,}/g,"…").replace(new RegExp("\\b"+word+"\\b","i"),"_____");
    if (!question.includes("_____")) continue;
    used.add(word);
    const q = {id:questions.length+1,type:"gap",question,answer:word,explain:`Câu ${i+1} · ${cue.text}`,segment:i};
    const distractors = ranked.filter(v=>!lines[i].includes(v.word)).slice(0,3).map(v=>v.word);
    if (questions.length%2 && distractors.length===3) {
      q.type = "mcq";
      q.answer = (word.length+i)%4;
      q.options = distractors;
      q.options.splice(q.answer,0,word);
    }
    questions.push(q);
  }
  if (!questions.length) throw Error("Cần ít nhất một câu tiếng Anh có thể luyện tập.");
  return {segments,questions,level,analysis:{wpm,keywords,count,seconds:Math.round(seconds)}};
}

export function toSrt(rows,duration) {
  const stamp=t=>new Date(Math.round(t*1000)).toISOString().slice(11,23).replace(".",",");
  return normalizeCues(rows,duration).map((s,i)=>
    `${i+1}\n${stamp(s.start)} --> ${stamp(s.end)}\n${s.text}`).join("\n\n")+"\n";
}

// Each translation belongs to at most one cue. Leave unrelated timestamps blank.
export function alignTranslations(segments,subtitles,duration){
  if(typeof subtitles!=="string"||subtitles.length>300000)throw Error("Tệp tiếng Việt vượt giới hạn.");
  const translations=parseSubtitles(subtitles.trim(),duration,{overlap:true,limit:1000});
  const result=segments.map(row=>({...row})),parts=result.map(()=>[]);
  let matched=0;
  for(const line of translations){
    let best=-1,overlap=0;
    for(const [i,cue] of result.entries()){
      if(cue.start>=line.end)break;
      const common=Math.min(cue.end,line.end)-Math.max(cue.start,line.start);
      if(common>overlap){best=i;overlap=common}
    }
    if(best<0||overlap<.4*Math.min(line.end-line.start,result[best].end-result[best].start))continue;
    const text=clean(line.text);
    if(text){parts[best].push(text);matched++}
  }
  if(!matched)throw Error("Không ghép được câu nào. Kiểm tra thời gian và đúng phiên bản video.");
  for(const [i,lines] of parts.entries()){
    if(!lines.length)continue;
    const translation=lines.join(" ");
    if(translation.length>600)throw Error("Bản dịch quá dài tại câu "+(i+1)+".");
    result[i].translation=translation;
  }
  return {segments:result,matched,total:translations.length};
}
