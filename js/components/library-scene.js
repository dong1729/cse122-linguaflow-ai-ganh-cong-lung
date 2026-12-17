// A small, locally rendered reading desk. No motion loop while idle.
import * as T from "../vendor/three/three.module.js";

export function libraryScene(host){
  const canvas=document.createElement("canvas");
  const context=canvas.getContext("webgl2",{alpha:true,antialias:true});
  if(!context)throw Error("WebGL 2 unavailable");
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,2,-2,.1,40);
  camera.position.set(0,2.4,12);
  camera.lookAt(0,1.65,0);
  const light=new T.DirectionalLight(0xffedca,2.6);
  light.position.set(-4,7,5);
  scene.add(light,new T.HemisphereLight(0xffffff,0xb1b8fc,1.95));
  const mats=new Map(),geos=new Map();
  function material(color){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.54}));
    return mats.get(color);
  }
  function group(parent,x,y,z){
    const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g;
  }
  function shape(parent,name,color,x,y,z,w,h,d){
    if(!geos.has(name))geos.set(name,name==="ball"?new T.SphereGeometry(1,32,20):name==="box"?new T.BoxGeometry(1,1,1):
      name==="disc"?new T.CylinderGeometry(1,1,1,48):new T.TorusGeometry(1,.1,10,48,Math.PI));
    const m=new T.Mesh(geos.get(name),material(color));
    m.position.set(x,y,z);m.scale.set(w,h,d);
    parent.add(m);return m;
  }
  const ball=(p,...a)=>shape(p,"ball",...a),box=(p,...a)=>shape(p,"box",...a);
  function disc(p,...a){const m=shape(p,"disc",...a);m.rotation.x=Math.PI/2;return m}
  const white=0xfff8ec,indigo=0x4242bd,lilac=0x9486ef,gold=0xffad17,navy=0x202154;
  box(scene,0xd59463,0,.18,.25,14,.32,3.5);
  box(scene,0xffcb92,0,.35,.25,14,.08,3.5);
  // Wall, window and layered bookcases behind the character.
  box(scene,0x9dd6f3,0,2,-2.9,16,6,.2);
  for(const side of [-1,1]){
    box(scene,white,1.23*side,2.3,-2.5,.14,4.8,.3);
    box(scene,0x745d97,3.4*side,2,-2.6,3.95,4.8,.24);
    for(let j=0;j<4;j++){
      box(scene,0xba885a,side*3.3,j*1.22+.2,-2,3.8,.12,1);
      for(let i=0;i<10;i++){
        const height=.54+.105*((i*3+j)%5);
        const book=box(scene,[0x72b9bf,0xf0a652,0x705cae,0xfab599,0x4181bd][(i+j)%5],side*(1.65+i*.34),j*1.22+.26+height/2,-2,.29,height,.8);
        if(i===9)book.rotation.z=side*.24;
      }
    }
  }
  box(scene,white,0,2.45,-2.2,2.65,.1,.16);
  ball(scene,0xffe09a,-.65,3.1,-2.4,.35,.35,.15);
  const cloud=group(scene,.52,2.85,-2.35);
  for(let i=-1;i<2;i++)ball(cloud,white,i*.26,i===0?.1:0,0,.34,.18,.09);
  // Lumi has separate head, cheeks, eyelids, headphones, articulated wings and feet.
  const body=group(scene,0,1.12,.12);
  ball(body,0x7768dc,0,0,0,.72,.77,.56);
  ball(body,white,0,-.08,.24,.61,.65,.45);
  const head=group(body,0,.95,0);
  ball(head,white,0,0,0,.98,.9,.85);
  shape(head,"band",indigo,0,.02,-.03,1.04,1.04,1.04);
  const eyes=[];
  for(const side of [-1,1]){
    const feather=ball(head,0xfffbf8,side*.52,.58,.03,.23,.45,.18);
    feather.rotation.z=-side*.72;
    ball(head,indigo,side*.98,-.09,.01,.22,.38,.36);
    ball(head,lilac,side*1.08,-.09,.07,.13,.31,.32);
    ball(head,0xe5dbff,side*.35,.03,.66,.38,.4,.16);
    const eye=group(head,side*.345,.02,.78);eyes.push(eye);
    ball(eye,navy,0,0,.02,.246,.286,.09);
    ball(eye,0x7764db,0,-.105,.065,.18,.135,.054);
    ball(eye,0x151038,0,.007,.082,.157,.193,.055);
    ball(eye,0xffffff,-.07,.105,.137,.071,.068,.02);
    ball(eye,0xffffff,.063,-.08,.134,.031,.032,.015);
    ball(head,0xffb3a6,side*.565,-.264,.69,.134,.08,.045);
    ball(body,gold,side*.328,-.626,.46,.2,.124,.255);
    const wing=ball(body,indigo,side*.64,-.03,.29,.228,.42,.2);
    wing.rotation.z=side*.47;
  }
  const tuft=ball(head,white,0,.78,.54,.33,.118,.15);tuft.rotation.z=.3;
  ball(head,0xff8421,0,-.29,.81,.13,.13,.18);
  ball(head,gold,0,-.225,.86,.175,.087,.18);
  const open=group(body,0,-.04,.77);open.rotation.x=-.18;
  for(const side of [-1,1]){
    const cover=group(open,0,0,0);cover.rotation.z=side*.18;cover.rotation.y=side*.24;
    box(cover,0xf7e2b4,side*.341,.05,0,.69,.71,.11);
    box(cover,0x038585,side*.344,.005,.068,.71,.735,.076);
    for(let i=0;i<2;i++)box(cover,0xffcf5c,side*.33,.14-i*.1,.112,.34-i*.1,.025,.018);
    ball(body,0x7566e3,side*.67,-.018,.82,.115,.186,.108);
  }
  const stack=group(scene,-1.64,.43,.36);
  const books=[];
  for(let i=0;i<3;i++){
    const book=group(stack,0,i*.226,0);books.push(book);
    book.rotation.y=(i-1)*.14;
    const color=[0x3255c6,0xe87321,0x03968d][i];
    box(book,0xfff4c5,0,.095,0,1.12,.165,.85);
    box(book,color,-.55,.095,0,.11,.19,.9);
    for(const y of [0,.19])box(book,color,0,y,0,1.2,.04,.9);
  }
  const dial=group(scene,1.64,2.09,-.5);
  disc(dial,indigo,0,0,0,.56,.18,.56);
  disc(dial,white,0,0,.095,.485,.06,.485);
  for(let n=0;n<12;n++){
    const k=n*Math.PI/6;
    box(dial,navy,.404*Math.sin(k),.404*Math.cos(k),.14,.032,.077,.022).rotation.z=-k;
  }
  const hour=group(dial,0,0,.162);
  box(hour,navy,0,.117,0,.052,.265,.024);
  box(dial,0xe2663d,0,.18,.185,.036,.38,.025);
  disc(dial,gold,0,0,.21,.062,.03,.062);
  const shadow=ball(scene,0xaf7151,0,.398,.34,.85,.009,.58);
  let frame,timer,disposed=false;
  const narrow=()=>host.clientWidth<390;
  function resize(){
    if(disposed)return;
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    const ratio=w/h,half=Math.max(1.91,2.42/ratio);
    camera.left=-half*ratio;camera.right=half*ratio;camera.top=half;camera.bottom=-half;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    renderer.render(scene,camera);
  }
  const watcher=new ResizeObserver(resize);
  function destroy(){
    if(disposed)return;disposed=true;
    cancelAnimationFrame(frame);clearTimeout(timer);watcher.disconnect();
    for(const mesh of geos.values())mesh.dispose();
    for(const mat of mats.values())mat.dispose();
    renderer.dispose();canvas.remove();host.classList.remove("webgl");
  }
  function set(kind){
    const initial=hour.rotation.z;
    const target=-(kind==="past"?5:kind==="process"?4:kind==="future"?6:4)*Math.PI/6;
    const dir=kind==="result"||kind==="habit"?-1:1;
    const start=performance.now();
    function animate(time){
      if(disposed)return;
      const t=Math.min(1,(time-start)/900),wave=Math.sin(t*Math.PI);
      const eased=t*t*(3-2*t);
      hour.rotation.z=initial+(target-initial)*eased;
      head.rotation.y=dir*.31*wave;head.rotation.x=.045+.08*wave;
      eyes.forEach(e=>e.scale.y=1-.92*Math.max(0,1-Math.abs(t-.38)*11));
      open.rotation.x=-.18+wave*.08;
      books.forEach((b,i)=>b.position.y=i*.226+(dir<0?wave*(i+1)*.112:0));
      const size=1+(dir>0?wave*.18:0);dial.scale.setScalar(size);
      light.intensity=kind==="past"?1.8:2.55;
      shadow.visible=!narrow();
      renderer.render(scene,camera);
      if(t<1)frame=requestAnimationFrame(animate);
    }
    cancelAnimationFrame(frame);frame=requestAnimationFrame(animate);
  }
  canvas.setAttribute("aria-hidden","true");
  canvas.addEventListener("webglcontextlost",destroy,{once:true});
  host.prepend(canvas);host.classList.add("webgl");watcher.observe(host);resize();set("process");
  return {set,destroy};
}
