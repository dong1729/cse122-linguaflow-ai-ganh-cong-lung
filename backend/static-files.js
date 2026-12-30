// Static delivery: compression, ETag/304, long-lived caching for versioned files and byte ranges.
import {createHash} from "node:crypto";
import {createReadStream} from "node:fs";
import {readFile,readdir,stat} from "node:fs/promises";
import {pipeline} from "node:stream/promises";
import {promisify} from "node:util";
import path from "node:path";
import zlib from "node:zlib";

const gzip=promisify(zlib.gzip),brotli=promisify(zlib.brotliCompress);
const textual=/\.(?:html|js|css|json|svg|md|txt)$/i;
const digest=data=>createHash("sha256").update(data).digest("base64url").slice(0,16);
const YEAR="public, max-age=31536000, immutable";
const REVALIDATE="no-cache";
// Media keep their names between releases: reuse for an hour, then refresh in the background.
const MEDIA="public, max-age=3600, stale-while-revalidate=604800";

export function encodingFor(header=""){
  const accepted=new Set(String(header).toLowerCase().split(",").map(part=>part.trim().split(/\s*;\s*/))
    .filter(([,q])=>!q||Number(q.replace("q=",""))>0).map(([name])=>name));
  return accepted.has("br")?"br":accepted.has("gzip")?"gzip":null;
}
export const compress=(body,encoding,quality=4)=>encoding==="br"?
  brotli(body,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:quality,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:body.length}}):
  gzip(body,{level:Math.min(quality+2,9)});
const matches=(req,etag)=>(req.headers["if-none-match"]||"").split(",").some(v=>v.trim().replace(/^W\//,"")===etag);

// Files whose content depends on who is signed in never get a shared or permanent address.
const personal=new Set(["js/domain/grammar-course.js","js/domain/grammar-scenes.js"]);
const hidden=new Set(["js/domain/exam-bank.js","js/domain/placement-bank.js"]);

export function staticFiles(root,{fixed=false,mime={}}={}){
  const texts=new Map(),generated=new Map();
  // On a host the release never changes while running. In development check the file time.
  async function text(relative){
    const known=texts.get(relative);
    if(known&&fixed)return known;
    const file=path.join(root,relative),info=await stat(file);
    if(!info.isFile())throw Object.assign(Error("Not a file"),{code:"EISDIR"});
    if(known&&known.mtime===info.mtimeMs&&known.size===info.size)return known;
    const body=await readFile(file);
    const entry={body,hash:digest(body),mtime:info.mtimeMs,size:info.size,packed:{}};
    texts.set(relative,entry);
    return entry;
  }
  async function send(req,res,entry,{code=200,type,cache,vary="Accept-Encoding"}){
    const etag=`"${entry.hash}"`;
    const head={"Content-Type":type,"Cache-Control":cache,Vary:vary,"X-Content-Type-Options":"nosniff",ETag:etag};
    if(code===200&&matches(req,etag)){res.writeHead(304,head);return res.end();}
    const encoding=entry.body.length>1024?encodingFor(req.headers["accept-encoding"]):null;
    let body=entry.body;
    if(encoding){
      entry.packed[encoding]??=compress(body,encoding,entry.quality||9).catch(error=>{delete entry.packed[encoding];throw error});
      body=await entry.packed[encoding];
      head["Content-Encoding"]=encoding;
    }
    res.writeHead(code,{...head,"Content-Length":body.length});
    res.end(req.method==="HEAD"?undefined:body);
  }
  // Content the server filters per account, such as the lesson seed. Identical results share one packed copy.
  function sendGenerated(req,res,contents,type){
    const body=Buffer.from(contents),hash=digest(body);
    let entry=generated.get(hash);
    if(!entry){
      entry={body,hash,packed:{},quality:5};
      if(generated.size>=24)generated.delete(generated.keys().next().value);
      generated.set(hash,entry);
    }
    return send(req,res,entry,{type,cache:"private, no-cache",vary:"Accept-Encoding, Cookie"});
  }
  async function sendFile(req,res,relative,version){
    const type=mime[path.extname(relative).toLowerCase()]||"application/octet-stream";
    if(textual.test(relative)){
      const entry=await text(relative);
      return send(req,res,entry,{type,cache:version===entry.hash?YEAR:/\.svg$/i.test(relative)?MEDIA:REVALIDATE});
    }
    const file=path.join(root,relative),info=await stat(file);
    if(!info.isFile())throw Object.assign(Error("Not a file"),{code:"EISDIR"});
    const {size}=info,etag=`"${size.toString(36)}-${Math.floor(info.mtimeMs).toString(36)}"`;
    const head={"Content-Type":type,"Cache-Control":fixed?MEDIA:REVALIDATE,ETag:etag,"Accept-Ranges":"bytes","X-Content-Type-Options":"nosniff"};
    if(matches(req,etag)){res.writeHead(304,head);return res.end();}
    // Safari only plays video from servers that answer byte ranges.
    let start=0,end=size-1,code=200;
    const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||"");
    if(range&&(range[1]||range[2])&&(!req.headers["if-range"]||req.headers["if-range"]===etag)){
      start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
      if(range[1]&&range[2])end=Math.min(end,Number(range[2]));
      if(start>end){res.writeHead(416,{"Content-Range":"bytes */"+size});return res.end();}
      code=206;head["Content-Range"]=`bytes ${start}-${end}/${size}`;
    }
    res.writeHead(code,{...head,"Content-Length":Math.max(0,end-start+1)});
    if(req.method==="HEAD"||!size)return res.end();
    await pipeline(createReadStream(file,{start,end}),res).catch(()=>res.destroy());
  }

  // Modules keep their plain names in source. An import map gives each one an address with its
  // content hash, so browsers keep unchanged modules and fetch only those a release changed.
  // Entry scripts keep the plain address: browsers without import maps still load one copy of each.
  let modules;
  async function walk(folder){
    const found=[];
    for(const item of await readdir(path.join(root,folder),{withFileTypes:true}).catch(()=>[])){
      const name=folder+"/"+item.name;
      if(item.isDirectory())found.push(...await walk(name));
      else if(name.endsWith(".js"))found.push(name);
    }
    return found;
  }
  function graph(){
    if(!fixed)return scan();
    return modules??=scan().catch(error=>{modules=undefined;throw error});
  }
  async function scan(){
    const pages=["index.html","404.html",...(await readdir(path.join(root,"pages")).catch(()=>[])).filter(n=>n.endsWith(".html")).map(n=>"pages/"+n)];
    const entries=new Set(["js/announcement.js"]);
    for(const page of pages){
      const html=(await text(page).catch(()=>null))?.body.toString()||"";
      for(const [tag] of html.matchAll(/<script\b[^>]*>/g)){
        const src=/\btype="module"/.test(tag)&&/\bsrc="([^"?]+)"/.exec(tag)?.[1];
        if(src)entries.add(path.posix.join(path.posix.dirname(page),src));
      }
    }
    const names=[...await walk("js"),...await walk("assets/member-experience")].filter(n=>!personal.has(n)&&!hidden.has(n));
    const rows=new Map(await Promise.all(names.map(async name=>[name,await text(name)])));
    const version=name=>!entries.has(name)&&rows.has(name)?name+"?v="+rows.get(name).hash:name;
    // Static imports only. A page asks for lazily loaded modules when it needs them.
    const imports=name=>rows.get(name).imports??=[...rows.get(name).body.toString()
      .matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{][^"'`;()]*?from\s*)?["'](\.{1,2}\/[^"'?]+)["']/g)]
      .map(m=>path.posix.join(path.posix.dirname(name),m[1])).filter(n=>rows.has(n));
    const closure=name=>{
      const seen=new Set(),queue=[name];
      for(const next of queue)if(rows.has(next)&&!seen.has(next)){seen.add(next);queue.push(...imports(next));}
      seen.delete(name);
      return [...seen];
    };
    const mapped=names.filter(n=>!entries.has(n)).sort();
    return {version,closure,map:base=>JSON.stringify({imports:Object.fromEntries(mapped.map(n=>[base+"/"+n,base+"/"+version(n)]))})};
  }
  // Rewrite the addresses in one page: hashed styles and scripts, import map, module preloads.
  // The result depends only on the release, so a host prepares each page once. Keep the promise:
  // a class opening the site together then shares one build instead of starting forty.
  const prepared=new Map();
  function versionPage(html,relative,base=""){
    if(!fixed)return buildPage(html,relative,base);
    const key=base+"/"+relative;
    if(!prepared.has(key)){
      const page=buildPage(html,relative,base);
      prepared.set(key,page);
      page.catch(()=>prepared.delete(key));
    }
    return prepared.get(key);
  }
  async function buildPage(html,relative,base){
    const {version,closure,map}=await graph(),folder=path.posix.dirname(relative);
    const wanted=new Set();
    const local=address=>path.posix.join(folder,address);
    const styles=new Map();
    for(const [,address] of html.matchAll(/<link\b[^>]*\bhref="([^":?#]+\.css)"/g)){
      const entry=await text(local(address)).catch(()=>null);
      if(entry)styles.set(address,address+"?v="+entry.hash);
    }
    const out=html.replace(/<(script|link)\b[^>]*>/g,(tag,kind)=>{
      if(kind==="link")return tag.replace(/\bhref="([^":?#]+\.(?:css|js))"/,(all,address)=>
        `href="${styles.get(address)||address+version(local(address)).slice(local(address).length)}"`);
      return tag.replace(/\bsrc="([^":?#]+\.js)"/,(all,address)=>{
        const name=local(address);
        if(/\btype="module"/.test(tag))for(const next of closure(name))wanted.add(next);
        return `src="${address}${version(name).slice(name.length)}"`;
      });
    });
    const preload=[...wanted].filter(name=>version(name)!==name)
      .map(name=>`<link rel="modulepreload" href="${base}/${version(name)}">`).join("");
    // The map has to come before every module script, so the caller adds it to the head last.
    return {html:out,head:`<script type="importmap">${map(base)}</script>${preload}`};
  }
  // Personalized pages are never stored; they are only packed for the wire.
  async function sendPage(req,res,html,code=200){
    const encoding=encodingFor(req.headers["accept-encoding"]),raw=Buffer.from(html);
    const body=encoding?await compress(raw,encoding):raw;
    res.writeHead(code,{"Content-Type":mime[".html"],"Cache-Control":"no-store",Vary:"Accept-Encoding, Cookie","X-Content-Type-Options":"nosniff",
      "Content-Length":body.length,...(encoding?{"Content-Encoding":encoding}:{})});
    res.end(req.method==="HEAD"?undefined:body);
  }
  return {sendFile,sendGenerated,sendPage,versionPage};
}
