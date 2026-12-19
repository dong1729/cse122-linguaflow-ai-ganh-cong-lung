// Rebuild into a new staging directory. Nothing in the active lesson bank is overwritten.
import {execFileSync} from "node:child_process";
import {createRequire} from "node:module";
import {pathToFileURL} from "node:url";
import {dirname, join, resolve} from "node:path";
import {mkdirSync, readFileSync, writeFileSync} from "node:fs";
import {course} from "../js/domain/ipa-course.js";

if(!process.argv[2]||!process.argv[3])throw Error("Dùng node scripts/build-ipa-audio.mjs <thư mục công cụ> <thư mục kết quả mới>");
const require=createRequire(join(resolve(process.argv[2]),"package.json"));
const file=require.resolve("espeak-ng");
const {default:espeak}=await import(pathToFileURL(file).href);
globalThis.require=require;
globalThis.__dirname=dirname(file);
const wasmBinary=readFileSync(join(dirname(file),"espeak-ng.wasm"));
const out=resolve(process.argv[3]);
mkdirSync(out,{mode:0o700});
const audio=join(out,"assets/video/trial-ipa");
mkdirSync(audio,{recursive:true});
mkdirSync(join(out,"js/domain"),{recursive:true});
const timing={};
for(const unit of course){
  const clocks=[0],chunks=[];
  for(const [text] of [...unit.words,...unit.contrasts,...unit.lines]){
    const phrase=text==="read"?"reed":text==="live"?"[[lIv]]":text;
    const e=await espeak({arguments:["-w","target.wav","-s","143","-v","en-gb",phrase],wasmBinary});
    const wav=Buffer.from(e.FS.readFile("target.wav"));
    if(wav.readUInt32LE(24)!==22050||wav.length<4000||wav.toString("ascii",36,40)!=="data")throw Error(text);
    const data=wav.subarray(44);
    chunks.push(data);
    clocks.push(clocks.at(-1)+data.length/2);
  }
  timing[unit.id]=clocks.map(sample=>+(sample/22050).toFixed(4));
  execFileSync("ffmpeg",["-nostdin","-loglevel","error","-f","s16le","-ar","22050","-ac","1","-i","pipe:0","-c:a","aac","-b:a","56k","-movflags","+faststart",join(audio,unit.id+".mp4")],{input:Buffer.concat(chunks)});
  console.log(unit.id,clocks.length-1,"mẫu");
}
const comment="// English fallback samples generated locally with eSpeak NG. Seconds in each AAC audio file, in the order words, contrasts, sentences.\n";
writeFileSync(join(out,"js/domain/ipa-clips.js"),comment+"export const boundaries = "+JSON.stringify(timing).replaceAll('],"','],\n  "')+";\n");
