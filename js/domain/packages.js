export const example={
  "schemaVersion": 1,
  "packageId": "lumi_cloud_reader",
  "version": 1,
  "items": [
    {
      "id": "scene_cloud_library",
      "type": "theme",
      "title": "Thư viện trên mây",
      "slot": "scene",
      "price": 180,
      "assetId": "cloud_library_bg_v1",
      "light": {"surface": "#F6FAFF", "text": "#142549", "accent": "#224BB4"},
      "dark": {"surface": "#18243C", "text": "#F3F6FF", "accent": "#B6C9FF"},
      "motionPreset": "slow_clouds",
      "staticAssetId": "cloud_library_still_v1"
    },
    {
      "id": "lumi_cloud_cape",
      "type": "skin",
      "title": "Áo choàng Mây",
      "slot": "body",
      "price": 120,
      "assetId": "cloud_cape_v1",
      "anchor": "torso",
      "layer": "behind_wings",
      "excludes": [],
      "fallbackAssetId": "cloud_cape_idle_v1"
    },
    {
      "id": "badge_cloud_reader",
      "type": "badge",
      "title": "Bạn đọc trên mây",
      "assetId": "cloud_book_v1",
      "rule": {"event": "reading.completed", "distinctBy": "lessonId", "threshold": 3, "period": "lifetime"}
    }
  ]
};
export const templates={
  theme:example.items[0],skin:example.items[1],badge:example.items[2],
  background:{id:"background_lake",type:"background",slot:"scene",title:"Hồ mây",price:80,assetId:"cloud_library_still_v1"},
  frame:{id:"frame_sky",type:"frame",slot:"frame",title:"Khung trời",price:35,assetId:"sky_frame_v1"},
  mission:{id:"read_daily",type:"mission",title:"Đọc mỗi ngày",coins:20,rule:{event:"reading.completed",distinctBy:"lessonId",threshold:1,period:"daily"}},
  bundle:{id:"set_cloud",type:"bundle",title:"Bộ sưu tập Mây",members:["scene_cloud_library","lumi_cloud_cape"]}
};
export const assets={cloud_library_bg_v1:"scene",cloud_library_still_v1:"scene",cloud_cape_v1:"body",cloud_cape_idle_v1:"body",sky_frame_v1:"frame",cloud_book_v1:"badge"};
const ident={type:"string",pattern:"^[a-z][a-z0-9_]{2,50}$"};
const palette={type:"object",additionalProperties:false,required:["surface","accent","text"],properties:Object.fromEntries(["surface","accent","text"].map(k=>[k,{type:"string",pattern:"^#[a-fA-F0-9]{6}$"}]))};
const props={
  id:ident,title:{type:"string",pattern:"^[^<>\"&]{2,64}$"},price:{type:"integer",minimum:0,maximum:100000},coins:{type:"integer",minimum:1,maximum:200},
  light:palette,dark:palette,excludes:{type:"array",maxItems:0},members:{type:"array",items:ident,minItems:2,uniqueItems:true}
};
export const schema={
  $schema:"https://json-schema.org/draft/2020-12/schema",type:"object",additionalProperties:false,
  required:["schemaVersion","packageId","version","items"],properties:{
    schemaVersion:{const:1},packageId:ident,version:{type:"integer",minimum:1,maximum:1000000},
    items:{type:"array",minItems:1,maxItems:25,items:{oneOf:Object.values(templates).map(t=>({
      type:"object",additionalProperties:false,required:Object.keys(t),
      properties:Object.fromEntries(Object.entries(t).map(([k,v])=>[k,props[k]||(k==="rule"?{
        type:"object",additionalProperties:false,required:Object.keys(v),properties:{
          event:{const:"reading.completed"},distinctBy:{const:"lessonId"},period:{const:v.period},threshold:{type:"integer",minimum:1,maximum:50}
        }
      }:{const:v})]))
    }))}}
  }
};
const bad=(path,msg)=>{throw Object.assign(Error(path+" · "+msg),{status:400})};
function check(v,s,path){
  if("const" in s){
    if(v!==s.const)bad(path,"Cần dùng "+s.const);
  }else if(s.oneOf){
    const t=s.oneOf.find(r=>r.properties.type.const===v?.type);
    if(!t)bad(path+".type","Loại chưa hỗ trợ.");
    check(v,t,path);
  }else if(s.type==="object"){
    if(!v||typeof v!=="object"||Array.isArray(v))bad(path,"Cần một đối tượng.");
    for(const k of Object.keys(v))if(!Object.hasOwn(s.properties,k))bad(path+"."+k,"Thuộc tính không hỗ trợ.");
    for(const k of s.required){
      if(!Object.hasOwn(v,k))bad(path+"."+k,"Đang thiếu trường này.");
      check(v[k],s.properties[k],path?path+"."+k:k);
    }
  }else if(s.type==="array"){
    if(!Array.isArray(v)||v.length<(s.minItems||0)||v.length>(s.maxItems??25)||
      (s.uniqueItems&&new Set(v).size!==v.length))bad(path,"Kiểm tra số lượng và phần tử trùng.");
    v.forEach((item,i)=>check(item,s.items,path+"["+i+"]"));
  }else if(s.type==="integer"){
    if(!Number.isSafeInteger(v)||v<s.minimum||v>s.maximum)bad(path,`Cần số nguyên từ ${s.minimum} đến ${s.maximum}.`);
  }else if(typeof v!=="string"||!new RegExp(s.pattern,"u").test(v)||/[\u0000-\u001f]/u.test(v))bad(path,"Chuỗi không hợp lệ.");
}
const lum=hex=>[.2126,.7152,.0722].reduce((n,w,i)=>{
  const c=parseInt(hex.slice(1+2*i,3+2*i),16)/255;
  return n+w*(c<=.04045?c/12.92:((c+.055)/1.055)**2.4);
},0);
export function validate(pack){
  if(JSON.stringify(pack||{}).length>48000)bad("Gói","Tối đa 48.000 ký tự.");
  check(pack,schema,"");
  const ids=new Set();
  pack.items.forEach((row,i)=>{
    const loc="items["+i+"]";
    if(ids.has(row.id))bad(loc+".id","Trùng mã.");
    ids.add(row.id);
    if(row.type==="bundle")for(const key of row.members){
      if(!pack.items.some(r=>r.id===key&&r.slot))bad(loc+".members","Chỉ nhóm các vật phẩm trong cùng gói.");
    }
    for(const mode of ["dark","light"])if(row[mode]){
      const [a,b]=[row[mode].text,row[mode].surface].map(lum).sort((a,b)=>a-b);
      if((b+.05)/(a+.05)<4.5)bad(loc+"."+mode,"Chọn màu chữ tương phản hơn.");
    }
  });
  return pack;
}
