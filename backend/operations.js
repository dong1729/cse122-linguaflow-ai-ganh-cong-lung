import {constants} from "node:fs";
import {access, statfs, stat} from "node:fs/promises";
import {execFile} from "node:child_process";
import {randomUUID,createHash,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {isIP} from "node:net";
import {join} from "node:path";
import {ai} from "./ai-provider.js";
import {available,engine} from "./device-voice.js";

const run=promisify(execFile);
export const hosted=process.env.LF_HOSTED==="1";
export const secure=hosted || process.env.COOKIE_SECURE==="1";
const invitation=process.env.LF_SIGNUP_CODE?.trim();
export const gated=Boolean(invitation);
if(gated && (invitation.length<8||invitation.length>128))
  throw Error("LF_SIGNUP_CODE cần từ 8 đến 128 ký tự.");
const digest=value=>createHash("sha256").update(value).digest();
export function allowed(value){
  return !gated || (typeof value==="string" && timingSafeEqual(digest(value.trim()),digest(invitation)));
}

export function headers(res){
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("X-Frame-Options","SAMEORIGIN");
  res.setHeader("Content-Security-Policy","frame-ancestors 'self'; object-src 'none'; base-uri 'self'");
  res.setHeader("Referrer-Policy","strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy","camera=(), geolocation=(), microphone=(self)");
  if(hosted){
    res.setHeader("X-Robots-Tag","noindex, nofollow");
    res.setHeader("Strict-Transport-Security","max-age=15552000");
  }
}
// Behind HTTPS every request reaches Node from the proxy, so one shared address would put the
// whole class under one login limit. Count hops from the right: visitors can forge the left part.
const hops=Number(process.env.LF_PROXY_HOPS??(hosted?1:0));
if(!Number.isInteger(hops)||hops<0||hops>5)throw Error("LF_PROXY_HOPS cần là số nguyên từ 0 đến 5.");
export function clientAddress(req,trusted=hops){
  const direct=req.socket.remoteAddress||"";
  if(!trusted)return direct;
  const chain=String(req.headers["x-forwarded-for"]||"").split(",").map(v=>v.trim());
  const found=chain[chain.length-trusted];
  return found&&isIP(found)?found:direct;
}
// Fixed windows in memory. take() counts an attempt, refund() returns it after a success.
export function limiter(now=Date.now){
  const rows=new Map();
  return {
    take(key,max,window){
      let row=rows.get(key);
      if(!row||row.until<=now()){row={count:0,until:now()+window};rows.set(key,row);}
      if(row.count>=max)return false;
      row.count++;
      return true;
    },
    refund(key){const row=rows.get(key);if(row?.count)row.count--;},
    prune(){for(const [key,row] of rows)if(row.until<=now())rows.delete(key);},
    get size(){return rows.size;}
  };
}
// Unexpected errors only. Messages can quote learner text or SQL values, so keep the code and location.
export function report(error,res,write=console.error){
  const at=String(error?.stack||"").split("\n").filter(line=>/^\s+at /.test(line)).slice(0,6).map(line=>line.trim());
  write(JSON.stringify({id:res.getHeader("X-Request-Id")||null,level:"error",name:error?.name||"Error",code:error?.code||null,at}));
}
const groups=new Set(["admin","ai","auth","coach","coursework","health","library","me","preferences","rewards","sources","studio","video","voice","youtube","recordings"]);
export function measure(req,res,pathname){
  const id=randomUUID();
  res.setHeader("X-Request-Id",id);
  if(!hosted || pathname==="/api/health")return;
  const start=performance.now();
  const endpoint=pathname.split("/")[2];
  res.once("close",()=>{
    // No user id, query strings, cookies, credentials, request bodies or raw errors.
    console.info(JSON.stringify({id,version:1,service:groups.has(endpoint)?endpoint:"other",method:req.method,
      status:res.writableFinished?res.statusCode:499,ms:Math.round(performance.now()-start)}));
  });
}

export async function ready(dir,shared,studio){
  try{
    await access(dir,constants.R_OK|constants.W_OK);
    return Boolean(shared.ready() && studio.ready());
  }catch{return false;}
}
async function probe(tool,args){
  try{await run(tool,args,{timeout:6000,maxBuffer:128*1024});return true;}
  catch{return false;}
}
let pending;
export async function diagnostics(dir,shared,studio){
  if(pending)return pending;
  const tools=process.env.LF_VIDEO_TOOLS||join(dir,"video-tools");
  const python=join(tools,process.platform==="win32"?"Scripts/python.exe":"bin/python");
  pending=Promise.all([
    ready(dir,shared,studio),statfs(dir).catch(()=>null),probe("ffmpeg",["-version"]),
    probe("ffprobe",["-version"]),probe(python,["-c","from pywhispercpp.model import Model"]),
    stat(join(tools,"ggml-base.en.bin")).then(x=>x.size===147964211,()=>false),
    probe(python,["-c","from youtube_transcript_api import YouTubeTranscriptApi"])
  ]).then(([storage,disk,ffmpeg,ffprobe,whisper,model,captions])=>({
    storage,freeMiB:disk?Math.floor(disk.bavail*disk.bsize/1048576):null,
    ffmpeg,ffprobe,whisper,model,captions,voice:available?engine:null,
    provider:ai.credential()?ai.label:null,modelName:ai.credential()?ai.model:null,
    secure,gated,hosted
  })).finally(()=>{pending=null;});
  return pending;
}
