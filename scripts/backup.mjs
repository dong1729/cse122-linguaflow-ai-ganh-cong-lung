// Run while writes are paused. Never overwrite an existing source or target.
import {DatabaseSync,backup} from "node:sqlite";
import fs from "node:fs";
import {createHash} from "node:crypto";
import path from "node:path";
import {isDeepStrictEqual} from "node:util";

const [mode,src,dest]=process.argv.slice(2);
if(!["save","restore"].includes(mode)||!src||!dest)throw Error("Dùng save hoặc restore, thư mục nguồn và thư mục đích mới.");
const from=fs.realpathSync(src), to=path.join(fs.realpathSync(path.dirname(path.resolve(dest))),path.basename(path.resolve(dest)));
if(fs.existsSync(to)||to.startsWith(from+path.sep))throw Error("Chọn thư mục mới bên ngoài nguồn, không ghi đè dữ liệu cũ.");
const stores=["shared.sqlite","studio.sqlite"], files=[...stores,"video-learning.json"];
if(fs.existsSync(path.join(from,".admission-key")))files.push(".admission-key");
function regular(dir,name){
  const file=path.join(dir,name);
  if(!fs.lstatSync(file).isFile()||fs.realpathSync(file)!==file)throw Error("Bản sao cần tệp thường tại "+name);
  return file;
}
async function digest(dir,name){
  const hash=createHash("sha256");
  for await(const chunk of fs.createReadStream(regular(dir,name)))hash.update(chunk);
  return hash.digest("hex");
}
function inventory(dir){
  const list=[...files],schema={};
  const data=JSON.parse(fs.readFileSync(regular(dir,"video-learning.json"),"utf8"));
  if(data.version!==1||!Array.isArray(data.library)||!Array.isArray(data.progress))throw Error("Dữ liệu video không hợp lệ.");
  for(const name of stores){
    const db=new DatabaseSync(regular(dir,name),{readOnly:true});
    try{
      if(db.prepare("PRAGMA quick_check").get().quick_check!=="ok")throw Error("Lỗi SQLite trong "+name);
      schema[name]=db.prepare("PRAGMA user_version").get().user_version;
      if(name===stores[0]){
        db.prepare("SELECT 1 FROM accounts").get();
        db.prepare("SELECT 1 FROM sessions").get();
      }else for(const {media} of db.prepare("SELECT media FROM studio WHERE media IS NOT NULL ORDER BY media").all()){
        if(!/^[a-f0-9-]{36}\.(mp4|webm)$/.test(media))throw Error("Tên tệp video không hợp lệ.");
        list.push("private-media/"+media);
      }
    }finally{db.close();}
  }
  return {list,schema};
}
async function verify(dir){
  const {list,schema}=inventory(dir),sha256={};
  for(const name of list)sha256[name]=await digest(dir,name);
  return {version:1,schema,sha256};
}
function inputs(){
  return [...files,...stores.flatMap(n=>[n+"-wal",n+"-journal"])].map(name=>{
    const st=fs.statSync(path.join(from,name),{throwIfNoEntry:false});
    return st?[st.ino,st.size,st.mtimeMs]:null;
  });
}
const before=inputs();
const manifest=mode==="restore"?JSON.parse(fs.readFileSync(regular(from,"manifest.json"),"utf8")):null;
if(mode==="restore"&&!isDeepStrictEqual(manifest,await verify(from)))throw Error("Bản sao thiếu tệp, sai lược đồ hoặc sai checksum.");
const {list}=inventory(from);
process.umask(0o077);
const temp=fs.mkdtempSync(to+".working-");
try{
  fs.mkdirSync(path.join(temp,"private-media"));
  for(const name of list){
    const source=regular(from,name),target=path.join(temp,name);
    if(mode==="save"&&stores.includes(name)){
      const db=new DatabaseSync(source,{readOnly:true});
      try{await backup(db,target);}finally{db.close();}
      if(name===stores[0]){
        const copy=new DatabaseSync(target);
        try{copy.exec("DELETE FROM sessions; VACUUM;");}finally{copy.close();}
      }
    }else fs.copyFileSync(source,target,fs.constants.COPYFILE_EXCL);
    fs.chmodSync(target,0o600);
  }
  const check=await verify(temp);
  if(mode==="restore"&&!isDeepStrictEqual(check,manifest))throw Error("Khôi phục không khớp bản sao.");
  if(mode==="save")fs.writeFileSync(path.join(temp,"manifest.json"),JSON.stringify(check,null,2));
  if(!isDeepStrictEqual(before,inputs()))throw Error("Dữ liệu đang thay đổi. Hãy tạm dừng ghi và thử lại.");
  if(fs.existsSync(to))throw Error("Đích đã tồn tại.");
  fs.renameSync(temp,to);
  console.log("Đã kiểm tra "+list.length+" tệp. "+(mode==="save"?"Bản sao":"Thư mục khôi phục")+" tại "+to);
}catch(error){
  fs.rmSync(temp,{recursive:true,force:true});
  throw error;
}
