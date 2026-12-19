import {constants} from "node:fs";
import {access, statfs, stat} from "node:fs/promises";
import {execFile} from "node:child_process";
import {randomUUID,createHash,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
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
  if(hosted)res.setHeader("X-Robots-Tag","noindex, nofollow");
}
const groups=new Set(["admin","auth","coach","coursework","health","library","me","preferences","rewards","sources","studio","video","voice","youtube","recordings"]);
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
  const python=join(tools,"bin/python");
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
