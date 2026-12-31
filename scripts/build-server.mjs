// Export an isolated Node service. Never use the developer checkout as a Docker build context.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
if(!process.argv[2])throw Error("Chỉ định thư mục xuất máy chủ mới.");
const out=path.resolve(process.argv[2]);
if(out.startsWith(root))throw Error("Xuất sang thư mục riêng bên ngoài mã nguồn.");
fs.mkdirSync(out,{mode:0o700});
function src(name){
  const full=path.join(root,name);
  if(fs.realpathSync(full)!==full||fs.lstatSync(full).isSymbolicLink())throw Error("Có liên kết trong "+name);
  return full;
}
function dest(name){
  const full=path.join(out,name);
  fs.mkdirSync(path.dirname(full),{recursive:true});
  return full;
}
function publish(name){
  const file=src(name);
  if(fs.statSync(file).isDirectory()){
    for(const entry of fs.readdirSync(file))if(!entry.startsWith("."))publish(name+"/"+entry);
    return;
  }
  if(!/(?:\.(?:css|js|html|svg|png|jpg|webp|woff2|wav|mp4|json\.gz)|\/LICENSE|\/ATTRIBUTION\.md)$/.test(name)
     &&name!=="assets/data/studee-video-recommendations.json")return;
  fs.copyFileSync(file,dest(name));
}
for(const item of ["index.html","404.html","pages","css","js","assets/audio","assets/fonts","assets/icons","assets/images",
  "assets/video","assets/lexicon","assets/member-experience/css","assets/member-experience/js","assets/member-experience/img",
  "assets/member-experience/integration.css","assets/member-experience/integration.js","assets/data/studee-video-recommendations.json"])publish(item);
const seed="assets/data/db.json",db=JSON.parse(fs.readFileSync(src(seed),"utf8"));
const clean={};
for(const key of ["schemaVersion","extensionVersion","curriculumVersion","metadata","topics","vocabSets","flashcards","listeningLessons","quizzes","config","videoLessons","videoCatalogVersion","videoRecommendations"])clean[key]=db[key];
for(const key of ["users","assignments","submissions","quizResults","progressLogs","cardReviews","reviewPlans","personalWords","drafts","videoProgress"])clean[key]=[];
clean.revision=0;
for(const group of ["topics","vocabSets","flashcards","listeningLessons","quizzes","videoLessons"]){
  for(const row of clean[group]){
    if(Object.hasOwn(row,"ownerId"))row.ownerId=0;
    if(Object.hasOwn(row,"teacherId"))row.teacherId=0;
  }
}
const initial=JSON.stringify(clean);
if(db.users.some(user=>initial.includes(user.email)))throw Error("Kiểm tra lại học liệu có email mẫu.");
fs.writeFileSync(dest(seed),initial);
const modules=["static-files","lesson-vi","tour-editor","course-access","reader","packages","grammar","grammar-cms","journey","admission-stats","entry","admissions","placement","ai-provider","ai-usage","ai-routes","ai-store","ai-tasks","exams","coach","coursework","device-voice","learning","operations","preferences","recordings","shared","studio-ai","studio","wallet"];
for(const name of [...modules.map(name=>"backend/"+name+".js"),"backend/youtube_feed.py","backend/captions.py","backend/vietnamese.py","server.js",
 "scripts/setup-video.sh","scripts/setup-vietnamese.sh","scripts/create-admin.mjs","scripts/backup.mjs","deploy/start.sh","deploy/Dockerfile","docs/host-server.md"]){
  fs.copyFileSync(src(name),dest(name==="deploy/Dockerfile"?"Dockerfile":name));
}
const manifest={name:"linguaflow-server",private:true,type:"module",engines:{node:">=24"},
  scripts:{start:"node server.js","create-admin":"node scripts/create-admin.mjs",backup:"node scripts/backup.mjs"}};
fs.writeFileSync(dest("package.json"),JSON.stringify(manifest,null,2)+"\n");
for(const ignore of [".dockerignore",".gitignore",".railwayignore"]){
  fs.writeFileSync(dest(ignore),".git\n**/.env*\n.env*\nlocal-data\n**/*.sqlite*\n*.tar.gz\nnode_modules\nbackups\noutput\n");
}
console.log("Gói máy chủ sạch đã xuất ở "+out);
