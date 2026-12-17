import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {sourceCover} from "../js/components/video-cover.js";
import {sources} from "../js/domain/youtube-sources.js";
import {youtubeVideoId} from "../js/domain/video.js";

test("YouTube cover always comes from the exact video, never a search result or a generic illustration",()=>{
  for(const url of ["https://youtu.be/f2FlKi3GNvQ?t=69","https://www.youtube.com/watch?v=f2FlKi3GNvQ&list=xyz","https://www.youtube.com/embed/f2FlKi3GNvQ"]){
    const html=sourceCover(url,'BBC "English" <img>');
    assert.ok(html.includes('src="https://i.ytimg.com/vi/f2FlKi3GNvQ/hqdefault.jpg"'));
    assert.ok(!html.includes('<img>'));
  }
  assert.equal(sourceCover("https://other.example/watch?v=f2FlKi3GNvQ","BBC"),"");
  assert.equal(sourceCover("https://www.youtube.com/results?search_query=BBC","BBC"),"");
  assert.equal(sourceCover("","BBC"),"");
});

test("linked recommendations preserve the source ID and each offline sample has its own frame",()=>{
  const catalog=JSON.parse(readFileSync(new URL("../assets/data/studee-video-recommendations.json",import.meta.url)));
  const ids=new Set();
  for(const {videos} of catalog.channels)for(const [,title,url] of videos){
    if(!url&&!Object.hasOwn(sources,title))continue;
    const original=url||"https://www.youtube.com/watch?v="+sources[title];
    const id=youtubeVideoId(original);
    assert.ok(id);
    assert.ok(sourceCover(original,title).includes('data-youtube-cover="'+id+'"'));
    ids.add(id);
  }
  assert.ok(ids.has("f2FlKi3GNvQ")&&ids.size>=78);
  for(const number of [1,2,3]){
    const file="lesson-"+number+"-frame.jpg";
    const tag=sourceCover("assets/video/lesson-"+number+".mp4","LinguaFlow");
    assert.ok(tag.includes(file)&&!tag.includes("ytimg"));
    assert.ok(existsSync(new URL("../assets/images/home/"+file,import.meta.url)));
  }
});
