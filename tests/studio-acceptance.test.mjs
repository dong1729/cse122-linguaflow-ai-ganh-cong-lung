import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {createStudio} from '../backend/studio.js';
import {readCaptions,toSrt} from '../js/domain/studio.js';

const subtitles='1\n00:00:00,000 --> 00:00:01,500\nWelcome to campus.\n\n2\n00:00:01,500 --> 00:00:03,000\nHere is our library.';
function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'lf-studio-acceptance-'));
  const handler=createStudio(dir,{body:req=>req.data,json:(_,status,data)=>data});
  t.after(()=>{handler.close();rmSync(dir,{recursive:true,force:true});});
  const call=(path,data,owner=1)=>{
    const req=Buffer.isBuffer(data)?Object.assign(Readable.from([data]),{
      headers:{'content-type':'video/mp4','content-length':String(data.length)}
    }):{data};
    req.method=data?'POST':'GET';
    return handler(req,{},new URL('http://localhost/api/studio'+path),owner);
  };
  return {call,dir};
}

test('A lost save receipt must not duplicate a YouTube lesson or discard corrected translations',async t=>{
  const {call}=fixture(t);
  const segments=readCaptions(subtitles,3);
  segments[0].translation='Chào mừng đến trường!';
  const input={saveId:randomUUID(),title:'Campus',duration:3,url:'https://youtu.be/f2FlKi3GNvQ',segments};
  const first=await call('',input);
  assert.deepEqual((await call('',input)).lesson,first.lesson);
  assert.equal((await call('')).lessons.length,1);
  await assert.rejects(call('',{...input,title:'Different title'}),{status:409});
  assert.notEqual((await call('',input,2)).lesson.id,first.lesson.id);
  assert.equal((await call('')).lessons[0].segments[0].translation,segments[0].translation);
});

const available=['ffmpeg','ffprobe'].every(bin=>spawnSync(bin,['-version']).status===0);
test('Studio prefers embedded subtitles, exports readable SRT and falls back on silent clips',{skip:!available},async t=>{
  const {dir,call}=fixture(t);
  const src=join(dir,'campus.srt');
  writeFileSync(src,subtitles);
  function clip(name,...input){
    const file=join(dir,name+'.mp4');
    execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','color=blue:size=96x64:rate=8:duration=3',...input,'-c:v','mpeg4',file]);
    return readFileSync(file);
  }
  const embedded=await call('/upload',clip('embedded','-i',src,'-c:s','mov_text','-metadata:s:s:0','language=eng'));
  assert.equal(embedded.origin,'Phụ đề nhúng');
  assert.deepEqual(embedded.segments,readCaptions(subtitles,3));
  const input={saveId:randomUUID(),media:embedded.media,title:'Embedded',segments:embedded.segments};
  const saved=await call('',input);
  assert.deepEqual((await call('',input)).lesson,saved.lesson);
  const reopened=(await call('')).lessons[0];
  assert.deepEqual(readCaptions(toSrt(reopened.segments,3),3),embedded.segments);
  assert.equal((await call('',undefined,2)).lessons.length,0);
  await assert.rejects(call('/media/'+embedded.media,undefined,2),{status:404});
  const noAudio=await call('/upload',clip('no-track'));
  assert.match(noAudio.warning,/không có.*âm thanh/i);
  const silent=await call('/upload',clip('silent','-f','lavfi','-i','anullsrc=r=16000:cl=mono:d=3','-c:a','aac'));
  assert.deepEqual(silent.segments,[]);
  assert.match(silent.warning,/SRT\/VTT/);
  if((await call('/status')).whisper)assert.match(silent.warning,/im lặng/);
  else assert.match(silent.warning,/Whisper/);
});
