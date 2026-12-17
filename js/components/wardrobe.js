// Anchors in each original sprite cell. Crop at the card, book, map, microphone and wings.
const anchors=[
  [133,145,7,.90,"M-9 -14H50V66H25L21 20H-9Z"],
  [145,152,12,.92,"M-42 -15H36V17L12 19L6 56H-40Z"],
  [112,135,11,.89],[115,148,6,.89,"M-32 -15H41V26L18 27L14 56H-34Z"],
  [119,145,1,.99,"M-42 -15H46V19L10 19L0 26L-42 14Z"],
  [116,142,8,.93,"M-2 -13H50V21L16 22L10 43H-2Z"],
  [124,154,-6,.87,"M-39 -12H35V16L14 34L-17 34Z"],
  [121,154,2,.9],[142,132,10,.91],
  [120,138,9,.98,"M-50 -15H48V15L0 16L-49 11Z"],
  [117,139,12,.92,"M13 -14H50V25H23Z"],
  [114,144,8,.96],[174,160,9,1.29,"M-47 -14H46V24L22 25L17 50H-42Z"]
];
if(typeof document!=="undefined"){
  const styles=document.createElement("link");
  styles.rel="stylesheet";styles.href=new URL("../../css/cloud-library.css",import.meta.url);
  document.head.append(styles);
}
let seq=0;
const custom=new Map();
export function assetsFor(items){
  for(const g of items)if(g.assetId)custom.set(g.id,g.assetId);
}
export function decorate(e){
  return Object.fromEntries(Object.entries(e).map(([slot,id])=>[slot,custom.get(id)||id]));
}
export function layers(pose,e={}){
  const [x,y,angle,k,mask]=anchors[pose];
  const id="wear"+(++seq);
  const cape=custom.get(e.body)==="cloud_cape_v1";
  const jacket=e.body==="jacket_pilot",space=e.body==="suit_orbit";
  const [light,mid,deep]=cape?["#e2fbff","#78c8ff","#3860ad"]:jacket?["#558ffd","#214fcd","#122875"]:space?["white","#d6f1ff","#586799"]:["#fff9dc","#f4cd97","#41674b"];
  const crop=mask?`clip-path="url(#${id}mask)"`:"";
  const scarf=e.neck==="scarf_sunrise"&&!space;
  const pinX=pose===0||pose===5||pose===10?30:-23;
  return `<defs>
    <linearGradient id="${id}body" x2=".25" y2="1"><stop stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
    <linearGradient id="${id}silk" x2=".08" y2="1"><stop stop-color="#ffef93"/><stop offset=".45" stop-color="#ffbf15"/><stop offset="1" stop-color="#f57810"/></linearGradient>
    ${mask?`<clipPath id="${id}mask"><path d="${mask}"/></clipPath>`:""}
  </defs>
  <g transform="translate(${x} ${y}) rotate(${angle}) scale(${k})" stroke-linecap="round" stroke-linejoin="round">
    ${e.body?`<g ${crop}>
      <path d="M-38 0Q-51 19 -35 43Q-6 64 30 46Q38 34 39 5Q15 12 -38 0" fill="url(#${id}body)" stroke="${deep}" stroke-width="2"/>
      <path d="M-5 11Q-10 25 -6 51 M-36 40Q-11 57 32 43" fill="none" stroke="${jacket?"#ffdb66":deep}" stroke-width="4"/>
      <path d="M-39 0Q-39 19 -10 20L-5 9 4 20Q32 20 40 4L31 -2Q-4 9 -39 0" fill="${space?"#859ee1":jacket?"#fff1cf":deep}" stroke="${deep}" stroke-width="2"/>
      <path d="M10 28h13v8H10z" fill="${space?"#ff6847":"#ffdc59"}"/>
    </g>`:""}
    ${cape?`<g ${crop}><path fill="#d5f5ff" stroke="#3151a0" stroke-width="2" d="M-40 2Q-28 6 -14 11Q-7 4 1 12Q13 1 20 10Q30 4 39 2L33 28Q19 23 15 34Q5 27 -3 37Q-15 27 -23 34L-35 25Z"/><path fill="#ffbf28" d="M0 7L4 15L13 16L6 22L7 31L0 27L-7 31L-6 22L-13 16L-4 15Z"/></g>`:""}
    ${scarf?`<g stroke="#da6805" stroke-width="1.4" fill="url(#${id}silk)">
      <path d="M26 11Q41 12 54 36L42 33L37 41Q32 27 19 14Z"/>
      <path d="M-41 -6Q-13 6 38 -3Q46 2 39 12Q-3 27 -42 9Q-48 4 -41 -6Z" ${crop}/>
      <path d="M-36 0Q-7 10 21 5" stroke="#fff4ae" stroke-width="3" fill="none" ${crop}/>
      <path d="M22 0Q43 -6 37 14Q32 21 19 14Q13 7 22 0Z"/>
      <path d="M24 4l7 -1" stroke="#fff3a5" stroke-width="3"/>
    </g>`:""}
    ${e.pin?`<g transform="translate(${pinX} ${[4,9].includes(pose)?11:22}) rotate(-12)"><circle r="12" fill="#116e88" stroke="#ffce56" stroke-width="3"/><path d="M-8 -5L-1 -3V6L-8 4ZM8 -5L1 -3V6L8 4Z" fill="#fff"/></g>`:""}
  </g>`;
}
export function figure(pose=8,e={},size=220){
  const flight=pose===12;
  const src=flight?"lumi-flight":"lumi-skills";
  // Inset the sprite window to exclude fragments from neighbouring rows at small scales.
  const windowId="pose"+(++seq);
  const inset=flight?"":`<clipPath id="${windowId}"><rect y="4" width="250" height="238"/></clipPath>`;
  return `<svg class="lf-figure" style="width:${size}px" role="img" aria-label="Lumi" viewBox="0 0 ${flight?"420 336":"250 250"}" overflow="hidden">${inset}<image ${flight?"":`clip-path="url(#${windowId})"`} href="../assets/images/home/${src}.webp" x="${flight?0:-(pose%4)*250}" y="${flight?0:-Math.floor(pose/4)*250}" width="${flight?420:1000}" height="${flight?336:750}" preserveAspectRatio="none"/>${layers(pose,e)}</svg>`;
}
export function dress(target,pose,e){
  if(!target)return;
  target.innerHTML=e?`<svg class="lf-layers" viewBox="0 0 ${pose===12?"420 336":"250 250"}" aria-hidden="true">${layers(pose,e)}</svg>`:"";
}
