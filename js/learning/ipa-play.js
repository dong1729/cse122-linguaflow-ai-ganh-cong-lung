import {boundaries} from "../domain/ipa-clips.js";
import {speakLines,stop} from "../services/speech.js";

// A short local English sample bank also works with no system voices. Only one
// decoded lesson is held in memory. Cancelling releases any pending playback.
export function samplePlayer(){
  let context,lastId,buffer,current,revision=0;
  function pause(){
    revision++;
    stop();
    if(current){current.stop();current=null}
  }
  async function packaged(unit,indices,speed,token,highlight){
    if(!context)context=new AudioContext();
    if(context.state!=="running")await context.resume();
    if(!buffer||lastId!==unit.id){
      const file=await fetch(new URL(`../../assets/video/trial-ipa/${unit.id}.mp4`,import.meta.url));
      if(!file.ok)return false;
      const decoded=await context.decodeAudioData(await file.arrayBuffer());
      if(token!==revision)return null;
      buffer=decoded;lastId=unit.id;
    }
    const times=boundaries[unit.id];
    for(const i of indices){
      if(token!==revision)return null;
      highlight?.(i);
      const node=current=context.createBufferSource();
      node.buffer=buffer;
      node.connect(context.destination);
      node.playbackRate.value=speed;
      await new Promise(resolve=>{
        node.onended=()=>{node.disconnect();resolve()};
        node.start(0,times[i],times[i+1]-times[i]);
      });
      if(current===node)current=null;
    }
    return token===revision;
  }
  async function play(unit,indices,speed=1,highlight){
    pause();
    const token=revision;
    document.querySelectorAll("audio,video").forEach(a=>a.pause());
    const samples=[...unit.words,...unit.contrasts,...unit.lines];

    const speak=()=>speakLines(indices.map(i=>samples[i][0]),{accent:"GB",voice:"",rate:speed,part:i=>highlight?.(indices[i])});
    try{
      if(await packaged(unit,indices,speed,token,highlight))return true;
    }catch{/* A browser without Web Audio may still have a local English voice. */}
    if(token!==revision)return null;
    try{return await speak()}catch{return false}
  }
  function dispose(){
    pause();void context?.close().catch(()=>{});context=null;buffer=null;
  }
  return {play,pause,dispose};
}
