import {esc} from "../ui.js";
import {youtubeVideoId} from "../domain/video.js";

// Only use the linked video's image, or an actual frame of the original MP4.
export function sourceCover(url,title,priority=false){
  const id=youtubeVideoId(url);
  if(id)return `<img class="source-cover" data-youtube-cover="${id}" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="${esc(title)}" loading="${priority?"eager":"lazy"}" referrerpolicy="no-referrer" decoding="async">`;
  const sample=/^assets\/video\/lesson-([1-3])\.mp4$/.exec(url);
  if(sample){
    const frame=new URL("../../assets/images/home/lesson-"+sample[1]+"-frame.jpg",import.meta.url);
    return `<img class="source-cover local-frame" src="${esc(frame.href)}" alt="${esc(title)}" loading="lazy">`;
  }
  const local=/^\/api\/studio\/media\/[a-f0-9-]{36}\.(mp4|webm)$/.test(url)?url:"";
  return local?`<video class="source-cover" src="${esc(local)}#t=0.4" aria-hidden="true" muted playsinline preload="metadata"></video>`:"";
}
globalThis.document?.addEventListener("error",e=>{
  const img=e.target;
  if(!img.matches?.("img[data-youtube-cover]"))return;
  if(!img.dataset.retry){
    img.dataset.retry="1";
    img.src=img.src.replace("hqdefault.jpg","mqdefault.jpg");
  }else img.hidden=true;
},true);
