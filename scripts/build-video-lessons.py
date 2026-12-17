"""Tao video bai giang slide + giong doc he thong; khong sao chep Studee/YouTube.
Chay tren macOS co say, ffmpeg va Pillow. Transcript lay moc tu audio that.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import subprocess, tempfile, json, textwrap
ROOT=Path(__file__).resolve().parents[1]
lessons=[
 ('Campus study routine','A2',101,[
 ('I study in the library after class.','Tôi học ở thư viện sau giờ học.'),
 ('A daily routine helps me prepare for lessons.','Một thói quen hằng ngày giúp tôi chuẩn bị bài.'),
 ('My friend is available on Friday afternoon.','Bạn tôi rảnh vào chiều thứ Sáu.'),
 ('We arrive on time and read our notes together.','Chúng tôi đến đúng giờ và cùng đọc ghi chú.')],
 'Where does the speaker study?', ['In the library','At the airport','In a restaurant','At a hotel'],0,
 'Câu đầu nói rõ địa điểm học là thư viện.', 'routine','A daily _____ helps me prepare for lessons.'),
 ('Planning a group assignment','B1',102,[
 ('Our assignment is to design a campus website.','Bài tập của chúng tôi là thiết kế một website cho trường.'),
 ('We collaborate by sharing ideas and dividing the work.','Chúng tôi hợp tác bằng cách chia sẻ ý tưởng và chia việc.'),
 ('The deadline is Friday, so we need a clear plan.','Hạn chót là thứ Sáu, vì vậy chúng tôi cần kế hoạch rõ ràng.'),
 ('Please clarify each task and ask for feedback before you submit.','Hãy làm rõ từng nhiệm vụ và xin nhận xét trước khi nộp.')],
 'When is the deadline?', ['Monday','Wednesday','Friday','Sunday'],2,
 'Câu thứ ba xác định hạn chót là Friday, không phải các ngày khác.', 'feedback','Please clarify each task and ask for _____ before you submit.'),
 ('Using AI responsibly','B2',104,[
 ('An algorithm can help us explore a large dataset.','Một thuật toán có thể giúp chúng ta khám phá tập dữ liệu lớn.'),
 ('However, we should verify important claims before sharing them.','Tuy nhiên, chúng ta nên kiểm chứng nhận định quan trọng trước khi chia sẻ.'),
 ('Reliable evidence matters more than confident language.','Bằng chứng đáng tin cậy quan trọng hơn cách diễn đạt tự tin.'),
 ('Protecting privacy is a responsibility that every team member shares.','Bảo vệ quyền riêng tư là trách nhiệm chung của mọi thành viên.')],
 'What should we do before sharing important claims?', ['Ignore the source','Verify the claims','Trust confident language','Remove the evidence'],1,
 'Câu thứ hai yêu cầu verify (kiểm chứng) trước khi chia sẻ; các cách còn lại trái với thông điệp.', 'evidence','Reliable _____ matters more than confident language.')]
font='/System/Library/Fonts/Supplemental/Arial.ttf'
rows=[]
with tempfile.TemporaryDirectory() as temp:
 temp=Path(temp)
 for n,(title,level,topic,pairs,q,opts,ans,ex,answer,prompt) in enumerate(lessons,1):
  segments=[]; clips=[]; start=0
  for i,(en,vi) in enumerate(pairs):
   audio=temp/f'{n}-{i}.aiff'
   subprocess.run(['say','-v','Samantha','-r','145','-o',str(audio),en],check=True)
   duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(audio)]))+.7
   img=Image.new('RGB',(960,540),'#171b38');d=ImageDraw.Draw(img)
   d.rounded_rectangle((42,38,260,76),radius=15,fill='#6759e8');d.text((60,46),f'LINGUAFLOW   /   {level}',font=ImageFont.truetype(font,20),fill='white')
   d.text((45,118),title,font=ImageFont.truetype(font,30),fill='#aeb8ff')
   for j,line in enumerate(textwrap.wrap(en,42)):
    d.text((45,210+j*52),line,font=ImageFont.truetype(font,36),fill='white')
   d.text((45,475),f'Lesson {n}  |  Sentence {i+1} of {len(pairs)}  |  Listen, notice, practise',font=ImageFont.truetype(font,20),fill='#b4bdd7')
   image=temp/f'{n}-{i}.png';img.save(image)
   clip=temp/f'{n}-{i}.mp4'
   subprocess.run(['ffmpeg','-loglevel','error','-y','-loop','1','-i',str(image),'-i',str(audio),'-af','apad','-t',str(duration),'-r','12','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-b:a','80k',str(clip)],check=True)
   segments.append(dict(id=i+1,start=round(start,3),end=round(start+duration,3),text=en,translation=vi));start+=duration;clips.append(clip)
  listing=temp/'clips.txt';listing.write_text(''.join(f"file '{p}'\n" for p in clips))
  out=ROOT/f'assets/video/lesson-{n}.mp4'
  subprocess.run(['ffmpeg','-loglevel','error','-y','-f','concat','-safe','0','-i',str(listing),'-c','copy','-movflags','+faststart',str(out)],check=True)
  now='2026-12-02T05:00:00.000Z'
  rows.append(dict(id=n,title=title,level=level,topicId=topic,ownerId=5,sourceUrl=f'assets/video/lesson-{n}.mp4',duration_sec=round(start,3),description='Bài giảng slide gốc LinguaFlow, giọng đọc tổng hợp. Nghe và luyện theo từng câu.',sourceCredit='LinguaFlow original script / macOS Samantha synthetic voice',segments=segments,questions=[dict(id=1,type='mcq',question=q,options=opts,answer=ans,explain=ex),dict(id=2,type='gap',question=prompt,answer=answer,explain=f'Đối chiếu câu trong transcript: {next(en for en,vi in pairs if answer in en)}')],status='active',createdAt=now,updatedAt=now))
# Mot nguon seed; module duoc bundle de nang cap LocalStorage cu ma khong can reset.
(ROOT/'js/domain/video-catalog.js').write_text('// Generated by scripts/build-video-lessons.py; original LinguaFlow curriculum.\nexport const VIDEO_CATALOG = '+json.dumps(rows,ensure_ascii=False,indent=2)+';\n')
recommendations=json.loads((ROOT/'assets/data/studee-video-recommendations.json').read_text())
for path in [ROOT/'db.json',ROOT/'assets/data/db.json']:
 db=json.loads(path.read_text());db['videoLessons']=rows;db['videoProgress']=[];db['videoCatalogVersion']=1;db['videoRecommendations']=recommendations;path.write_text(json.dumps(db,ensure_ascii=False,indent=2)+'\n')
print('Created',len(rows),'original local MP4 lessons and canonical JSON.')

# Refresh the documented runtime LocalStorage snapshot after regenerating media.
subprocess.run(['node','--input-type=module','-e',"import fs from 'node:fs';import {adaptCurriculum} from './js/domain/curriculum.js';const p='assets/data/localstorage.seed.json';const seed=JSON.parse(fs.readFileSync(p));seed.data=adaptCurriculum(JSON.parse(fs.readFileSync('assets/data/db.json')));fs.writeFileSync(p,JSON.stringify(seed,null,2)+'\\n');"],cwd=ROOT,check=True)
