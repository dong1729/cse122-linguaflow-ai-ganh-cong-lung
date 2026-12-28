// Private playback only. No free text, file names, voice names or commands from the client.
import {existsSync} from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { lines } from "../js/domain/plans.js";
const run=promisify(execFile);
const linux=process.platform==="linux"&&existsSync("/usr/bin/espeak-ng");
export const engine=linux?"eSpeak NG":"macOS";
const voices=linux?{US:"en-us",GB:"en-gb"}:{US:"Samantha",GB:"Daniel"};
const cache=new Map();
export const available=(linux||process.platform==="darwin") && process.env.LF_DEVICE_TTS!=="off";
let active=0;
async function render(voice,text){
  if(active>=2)throw Object.assign(Error("Giọng đọc đang bận."),{status:429});
  active++;
  let folder;
  try{
    folder=await mkdtemp(join(tmpdir(),"lf-voice-"));
    const a=join(folder,"clip.aiff"), b=join(folder,"clip.wav");
    if(linux)await run("/usr/bin/espeak-ng",["-v",voice,"-s","147","-w",b,text],{timeout:8000});
    else {
      await run("/usr/bin/say",["-v",voice,"-o",a,text],{timeout:8000});
      await run("/usr/bin/afconvert",["-f","WAVE","-d","LEI16",a,b],{timeout:4000});
    }
    const data=await readFile(b);
    if(data.length<4096||data.length>2000000)throw Error();
    return data;
  }catch{
    throw Object.assign(Error("Giọng này chưa sẵn sàng trên máy chủ."),{status:503});
  }finally{
    active--;
    if(folder)await rm(folder,{recursive:true,force:true});
  }
}
export function clip(index,accent){
  if(!available||!Object.hasOwn(voices,accent)||!Number.isInteger(index)||!lines[index])
    throw Object.assign(Error("Mẫu không khả dụng."),{status:400});
  const key=accent+index;
  if(!cache.has(key))cache.set(key,render(voices[accent],lines[index]).catch(e=>{cache.delete(key);throw e;}));
  return cache.get(key);
}

// Only pass a line selected from the fixed placement bank by the server.
export function placementClip(id,line){
  if(!available||!line)throw Object.assign(Error("Chưa có giọng đọc."),{status:503});
  const key="placement:"+id;
  if(!cache.has(key))cache.set(key,render(voices.US,line).catch(e=>{cache.delete(key);throw e}));
  return cache.get(key);
}
