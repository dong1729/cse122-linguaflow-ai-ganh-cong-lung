// Install only the public YouTube reader. SRT/VTT needs no Python.
import {spawnSync} from "node:child_process";
import {existsSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

process.chdir(fileURLToPath(new URL("../",import.meta.url)));
const windows=process.platform==="win32";
const dir=process.env.LF_VIDEO_TOOLS||join("local-data","video-tools");
const python=join(dir,windows?"Scripts/python.exe":"bin/python");
function run(bin,args){
  const result=spawnSync(bin,args,{stdio:"inherit"});
  if(result.error)throw result.error;
  if(result.status!==0)process.exit(result.status||1);
}
if(!existsSync(python)){
  const candidates=process.env.PYTHON?[[process.env.PYTHON]]:windows?[["py","-3"],["python"]]:[["python3.13"],["python3"]];
  const chosen=candidates.find(([bin,...args])=>spawnSync(bin,[...args,"-c","import sys; sys.exit(sys.version_info < (3,10))"]).status===0);
  if(!chosen)throw Error("Cài Python 3.13 và mở lại Terminal rồi chạy npm run setup:captions.");
  run(chosen[0],[...chosen.slice(1),"-m","venv",dir]);
}
run(python,["-m","pip","install","--only-binary=:all:","youtube-transcript-api==1.2.6"]);
run(python,["-I","-c","from youtube_transcript_api import YouTubeTranscriptApi"]);
console.log("Đã cài bộ đọc YouTube. Mở lại trang Video để kiểm tra.");
