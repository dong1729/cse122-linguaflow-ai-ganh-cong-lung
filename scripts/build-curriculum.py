"""Build the complete editorial seed. Source examples are original LinguaFlow content."""
import json, re, math
from pathlib import Path
from datetime import datetime, timedelta, timezone
ROOT=Path(__file__).resolve().parents[1]
STAMP='2026-12-02T08:00:00+07:00'
VERSION='2026.12.university.v1'
def record(id,**fields):return dict(id=id,createdAt=STAMP,updatedAt=STAMP,**fields)
def context(kind,en,vi,level):return dict(context=kind,level=level,example_en=en,example_vi=vi)
# word, IPA (UK), type, Vietnamese meaning, main example + translation,
# study example + translation, workplace example + translation, synonyms,
# antonyms, common mistake. Near-synonyms are contextual, not interchangeable.
CARD_ROWS=[
('routine','/ruːˈtiːn/','noun','thói quen hoặc trình tự việc làm thường ngày',
'I review five English words as part of my morning routine.','Tôi ôn năm từ tiếng Anh trong thói quen buổi sáng.',
'My study routine includes a short break every hour.','Lịch học thường ngày của tôi có một lần nghỉ ngắn mỗi giờ.',
'Checking the shared calendar is part of our daily routine.','Kiểm tra lịch chung là một phần công việc hằng ngày của chúng tôi.',
['habit','regular practice'],[], 'Dùng a daily routine. Habit thường chỉ một thói quen riêng; routine có thể là cả chuỗi hoạt động.'),
('available','/əˈveɪ.lə.bəl/','adj','rảnh; có sẵn để sử dụng',
'Are you available for a group meeting after class?','Bạn có rảnh họp nhóm sau giờ học không?',
'The tutor is available on Tuesday afternoon.','Gia sư rảnh vào chiều thứ Ba.',
'The meeting room is available from two to three.','Phòng họp còn trống từ hai đến ba giờ.',
['free','accessible'],['unavailable'],'Dùng be available, không dùng be availability. Accessible nhấn mạnh khả năng tiếp cận, không luôn có nghĩa là rảnh.'),
('on time','/ɒn ˈtaɪm/','phrase','đúng giờ đã hẹn hoặc quy định',
'Please arrive on time for the presentation.','Hãy đến đúng giờ cho buổi thuyết trình.',
'I set an alarm so I can get to class on time.','Tôi đặt báo thức để đến lớp đúng giờ.',
'Our team submitted the report on time.','Nhóm chúng tôi đã nộp báo cáo đúng hạn.',
['punctually'],['late'],'On time là đúng giờ hẹn; in time là kịp trước khi quá muộn. Không dùng at time để diễn đạt đúng giờ.'),
('clarify','/ˈklær.ɪ.faɪ/','verb','làm rõ điều chưa hiểu hoặc dễ gây nhầm lẫn',
'Could you clarify the instructions for this task?','Bạn có thể làm rõ hướng dẫn của nhiệm vụ này không?',
'I asked the lecturer to clarify the essay question.','Tôi nhờ giảng viên giải thích rõ câu hỏi của bài luận.',
'Let me clarify which tasks I will complete this week.','Để tôi làm rõ những việc tôi sẽ hoàn thành trong tuần này.',
['explain','make clear'],['confuse','obscure'],'Dùng clarify something hoặc clarify what you mean; không dùng clarify about something khi clarify có tân ngữ trực tiếp.'),
('deadline','/ˈded.laɪn/','noun','hạn chót phải hoàn thành hoặc nộp việc',
'The deadline for our research proposal is Friday.','Hạn nộp đề cương nghiên cứu của chúng tôi là thứ Sáu.',
'We divided the work so everyone could meet the deadline.','Chúng tôi chia việc để mọi người có thể hoàn thành đúng hạn.',
'Please tell your manager early if you might miss a deadline.','Hãy báo sớm cho quản lý nếu bạn có thể trễ hạn.',
['due date','time limit'],[],'Dùng meet a deadline, miss a deadline hoặc extend a deadline; không dùng do a deadline.'),
('assignment','/əˈsaɪn.mənt/','noun','bài tập hoặc nhiệm vụ được giao',
'This assignment asks us to compare two study methods.','Bài tập này yêu cầu chúng tôi so sánh hai phương pháp học.',
'I uploaded my assignment before the online portal closed.','Tôi tải bài lên trước khi cổng nộp bài đóng.',
'My first assignment at the company is to prepare a short survey.','Nhiệm vụ đầu tiên của tôi ở công ty là chuẩn bị một khảo sát ngắn.',
['task','piece of coursework'],[],'Assignment đếm được: an assignment, two assignments. Homework thường không đếm được; không viết two homeworks.'),
('feedback','/ˈfiːd.bæk/','noun','nhận xét giúp đánh giá hoặc cải thiện công việc',
'The lecturer gave me useful feedback on my first draft.','Giảng viên đưa ra nhận xét hữu ích về bản nháp đầu tiên của tôi.',
'I revised my introduction after reading my partner\'s feedback.','Tôi sửa phần mở bài sau khi đọc nhận xét của bạn cùng nhóm.',
'We ask customers for feedback before changing the app.','Chúng tôi xin phản hồi của khách hàng trước khi sửa ứng dụng.',
['comments','response'],[],'Feedback thường không đếm được: some feedback, a piece of feedback; tránh a feedback hoặc feedbacks trong ngữ cảnh học tập thông thường.'),
('collaborate','/kəˈlæb.ə.reɪt/','verb','hợp tác để cùng hoàn thành công việc',
'We collaborate on a project about student wellbeing.','Chúng tôi hợp tác trong dự án về sức khỏe thể chất và tinh thần của sinh viên.',
'Students from two classes collaborate on the campus survey.','Sinh viên hai lớp hợp tác thực hiện khảo sát trong trường.',
'I collaborate with the design team on the new website.','Tôi hợp tác với nhóm thiết kế để làm website mới.',
['cooperate','work together'],[],'Dùng collaborate with someone on a project. Compete không phải trái nghĩa trực tiếp trong mọi ngữ cảnh.'),
('internship','/ˈɪn.tɜːn.ʃɪp/','noun','kỳ thực tập để học kinh nghiệm nghề nghiệp',
'I applied for a summer internship at a software company.','Tôi nộp đơn xin thực tập hè tại một công ty phần mềm.',
'My internship helped me connect classroom knowledge with real tasks.','Kỳ thực tập giúp tôi liên hệ kiến thức trên lớp với công việc thực tế.',
'During her internship, Mai helped test the company website.','Trong kỳ thực tập, Mai hỗ trợ kiểm thử website của công ty.',
['work placement'],[],'Intern là người thực tập; internship là kỳ/vị trí thực tập. Dùng apply for an internship, không dùng apply an internship.'),
('qualification','/ˌkwɒl.ɪ.fɪˈkeɪ.ʃən/','noun','bằng cấp hoặc chứng chỉ phù hợp cho công việc',
'The job description lists the qualifications applicants need.','Mô tả công việc liệt kê bằng cấp mà ứng viên cần có.',
'A language qualification may support my scholarship application.','Chứng chỉ ngoại ngữ có thể hỗ trợ hồ sơ xin học bổng của tôi.',
'Her technical qualifications are relevant to the position.','Bằng cấp chuyên môn của cô ấy phù hợp với vị trí đó.',
['credential','certification'],[],'Qualification thường nói về bằng cấp/điều kiện đủ; quality là phẩm chất hoặc chất lượng, không thay thế tùy ý.'),
('responsibility','/rɪˌspɒn.səˈbɪl.ə.ti/','noun','trách nhiệm hoặc phần việc cần đảm nhận',
'My main responsibility is to keep the project schedule updated.','Trách nhiệm chính của tôi là cập nhật lịch dự án.',
'Each group member takes responsibility for one section of the report.','Mỗi thành viên chịu trách nhiệm về một phần báo cáo.',
'Customer support is one of my responsibilities during the internship.','Hỗ trợ khách hàng là một trong những trách nhiệm của tôi khi thực tập.',
['duty','obligation'],[],'Dùng take responsibility for hoặc be responsible for. Responsibility là danh từ, responsible là tính từ.'),
('adaptable','/əˈdæp.tə.bəl/','adj','có khả năng thích nghi với thay đổi',
'An adaptable team can respond to a new deadline.','Một nhóm linh hoạt có thể thích nghi với hạn chót mới.',
'I became more adaptable when our group changed its research topic.','Tôi trở nên linh hoạt hơn khi nhóm đổi đề tài nghiên cứu.',
'The interviewer asked for an example showing that I am adaptable.','Người phỏng vấn yêu cầu ví dụ cho thấy tôi có khả năng thích nghi.',
['flexible','versatile'],['inflexible','rigid'],'Adaptable là có khả năng thích nghi; adoptable là có thể được nhận nuôi. Dùng adapt to a change khi dùng động từ.'),
('algorithm','/ˈæl.ɡə.rɪ.ðəm/','noun','chuỗi bước hoặc quy tắc để giải quyết một vấn đề',
'The recommendation algorithm sorts courses by student interests.','Thuật toán gợi ý sắp xếp khóa học theo sở thích của sinh viên.',
'We explained the search algorithm using a simple flowchart.','Chúng tôi giải thích thuật toán tìm kiếm bằng lưu đồ đơn giản.',
'The team checked whether the algorithm produced consistent results.','Nhóm kiểm tra xem thuật toán có tạo kết quả nhất quán không.',
['procedure','step-by-step method'],[],'Algorithm không đồng nghĩa với AI. Một thuật toán có thể là quy trình đơn giản và không sử dụng học máy.'),
('dataset','/ˈdeɪ.tə.set/','noun','tập dữ liệu được tổ chức để phân tích hoặc huấn luyện',
'Our dataset contains survey responses from university students.','Tập dữ liệu của chúng tôi chứa câu trả lời khảo sát của sinh viên.',
'We removed duplicate rows before analysing the dataset.','Chúng tôi xóa các dòng trùng trước khi phân tích tập dữ liệu.',
'The team checked the dataset for missing values.','Nhóm kiểm tra các giá trị bị thiếu trong tập dữ liệu.',
['data collection'],[],'Dataset là một tập dữ liệu cụ thể, không phải mọi thông tin nói chung. Với dữ liệu nghiên cứu, ghi rõ nguồn và quyền sử dụng.'),
('privacy','/ˈprɪv.ə.si/','noun','quyền riêng tư; việc kiểm soát thông tin cá nhân',
'We removed student names to protect their privacy.','Chúng tôi xóa tên sinh viên để bảo vệ quyền riêng tư của họ.',
'Our survey explains how participants\' privacy will be protected.','Khảo sát của chúng tôi giải thích cách bảo vệ quyền riêng tư của người tham gia.',
'Do not upload private customer data to an AI tool without permission.','Không tải dữ liệu riêng tư của khách hàng lên công cụ AI khi chưa được phép.',
['confidentiality'],[],'Privacy là quyền riêng tư nói rộng; confidentiality là nghĩa vụ giữ kín thông tin. Private là tính từ, privacy là danh từ.'),
('verify','/ˈver.ɪ.faɪ/','verb','kiểm tra để xác nhận thông tin là đúng',
'Always verify an AI-generated reference before citing it.','Luôn kiểm tra tài liệu tham khảo do AI tạo trước khi trích dẫn.',
'I verified the publication date on the journal website.','Tôi kiểm tra ngày xuất bản trên website của tạp chí.',
'Please verify the customer\'s order number before issuing a refund.','Hãy xác minh mã đơn hàng trước khi hoàn tiền.',
['confirm','check'],[],'Verify là kiểm tra tính đúng; justify là đưa lý do bảo vệ một lựa chọn. Không dùng verify chỉ vì một câu nghe có vẻ thuyết phục.'),
('evidence','/ˈev.ɪ.dəns/','noun','bằng chứng hoặc dữ liệu hỗ trợ một nhận định',
'We need evidence to support the claim in our presentation.','Chúng tôi cần bằng chứng hỗ trợ nhận định trong bài thuyết trình.',
'The survey provides evidence that students want longer library hours.','Khảo sát cung cấp bằng chứng rằng sinh viên muốn thư viện mở lâu hơn.',
'The manager requested evidence before approving the proposed change.','Quản lý yêu cầu bằng chứng trước khi duyệt thay đổi được đề xuất.',
['supporting information'],[],'Evidence thường không đếm được: some evidence, a piece of evidence. Tránh an evidence hoặc evidences trong bài học thông thường.'),
('reliable','/rɪˈlaɪ.ə.bəl/','adj','đáng tin cậy; cho kết quả ổn định',
'Use reliable sources when writing an academic essay.','Hãy sử dụng nguồn đáng tin cậy khi viết bài luận học thuật.',
'A reliable group member tells the team early when there is a problem.','Thành viên đáng tin cậy báo sớm cho nhóm khi có vấn đề.',
'We need a reliable internet connection for the online interview.','Chúng tôi cần kết nối internet ổn định cho buổi phỏng vấn trực tuyến.',
['dependable','trustworthy'],['unreliable'],'Dùng a reliable source, không dùng a reliability source. Reliable là tính từ; reliability là danh từ.'),
('sustainable','/səˈsteɪ.nə.bəl/','adj','bền vững, có thể duy trì lâu dài mà hạn chế tác động xấu',
'Cycling is a more sustainable option for short journeys.','Đạp xe là lựa chọn bền vững hơn cho những quãng đường ngắn.',
'Our class proposed a sustainable plan to reduce single-use cups.','Lớp chúng tôi đề xuất kế hoạch bền vững nhằm giảm cốc dùng một lần.',
'The company is looking for sustainable packaging options.','Công ty đang tìm các lựa chọn bao bì bền vững.',
['long-term','environmentally responsible'],['unsustainable'],'Sustainable không đồng nghĩa tuyệt đối với environmentally friendly; còn liên quan khả năng duy trì. Sustainability là danh từ.'),
('trade-off','/ˈtreɪd.ɒf/','noun','sự đánh đổi: được lợi ở mặt này nhưng mất lợi ích ở mặt khác',
'There is a trade-off between a larger sample and a shorter research schedule.','Có sự đánh đổi giữa mẫu nghiên cứu lớn hơn và thời gian nghiên cứu ngắn hơn.',
'We discussed the trade-off between extra features and a simpler interface.','Chúng tôi thảo luận sự đánh đổi giữa nhiều tính năng và giao diện đơn giản hơn.',
'The cheaper supplier involves a trade-off between cost and delivery speed.','Chọn nhà cung cấp rẻ hơn kéo theo sự đánh đổi giữa chi phí và tốc độ giao.',
['compromise'],[],'Dùng a trade-off between A and B. Compromise chỉ gần nghĩa; trade-off nhấn mạnh lợi ích đạt được và phần phải đánh đổi.'),
('hypothesis','/haɪˈpɒθ.ə.sɪs/','noun','giả thuyết có thể được kiểm tra bằng nghiên cứu',
'Our hypothesis is that regular breaks improve concentration.','Giả thuyết của chúng tôi là nghỉ giải lao đều đặn giúp tăng khả năng tập trung.',
'We designed a small experiment to test our hypothesis.','Chúng tôi thiết kế thí nghiệm nhỏ để kiểm tra giả thuyết.',
'The product team tested the hypothesis with a short user study.','Nhóm sản phẩm kiểm tra giả thuyết bằng một nghiên cứu người dùng ngắn.',
['testable proposition'],[],'Số nhiều là hypotheses. Dùng evidence supports a hypothesis, không khẳng định một nghiên cứu nhỏ proves it completely.'),
('bias','/ˈbaɪ.əs/','noun','thiên lệch có thể làm sai lệch đánh giá hoặc kết quả',
'Asking only our friends may introduce bias into the survey.','Chỉ hỏi bạn bè có thể gây thiên lệch cho khảo sát.',
'We changed the wording to reduce bias in the questionnaire.','Chúng tôi sửa cách diễn đạt để giảm thiên lệch trong bảng hỏi.',
'The team reviewed the hiring process for possible bias.','Nhóm rà soát quy trình tuyển dụng để tìm thiên lệch có thể có.',
['partiality'],['impartiality'],'Bias là danh từ/động từ; biased là tính từ. Viết the sample is biased, không viết the sample is bias.'),
('nuance','/ˈnjuː.ɒns/','noun','sắc thái hoặc khác biệt nhỏ nhưng có ý nghĩa',
'The translation misses an important nuance in the speaker\'s opinion.','Bản dịch bỏ sót một sắc thái quan trọng trong ý kiến của người nói.',
'Our discussion explored the nuances of using AI in assessment.','Buổi thảo luận xem xét các sắc thái tinh tế của việc dùng AI để đánh giá.',
'A careful email preserves the nuance of the client\'s request.','Email được viết cẩn thận giữ được sắc thái trong yêu cầu của khách hàng.',
['subtlety','shade of meaning'],[],'Dùng a nuance hoặc the nuances of a topic. Nuance không chỉ là detail; nó nhấn mạnh khác biệt tinh tế về nghĩa hoặc cách nhìn.'),
('substantiate','/səbˈstæn.ʃi.eɪt/','verb','cung cấp bằng chứng để củng cố một nhận định',
'The authors use interview data to substantiate their argument.','Các tác giả dùng dữ liệu phỏng vấn để củng cố lập luận bằng bằng chứng.',
'You should substantiate each major claim with relevant evidence.','Bạn nên đưa bằng chứng phù hợp cho mỗi nhận định chính.',
'The analyst could not substantiate the sales forecast with available data.','Chuyên viên phân tích chưa thể dùng dữ liệu hiện có để chứng minh cơ sở của dự báo doanh số.',
['support','corroborate'],['refute'],'Dùng substantiate a claim with evidence; không dùng substantiate about a claim. Refute là bác bỏ bằng lý lẽ/bằng chứng, không chỉ không đồng ý.')
]
TOPIC_ROWS=[('Daily Communication','A2','Giao tiếp lịch sự, hỏi lại và quản lý nhịp học hằng ngày.'),('Academic & Campus Life','B1','Bài tập, hạn nộp và phối hợp trong dự án đại học.'),('Job Interview & Workplace','B1','Trình bày kinh nghiệm, bằng cấp và trách nhiệm khi thực tập.'),('Technology & AI Basics','B2','Giải thích dữ liệu, thuật toán và sử dụng công cụ AI có trách nhiệm.'),('Evidence & Sustainable Decisions','B2','Dùng nguồn tin cậy, cân nhắc bằng chứng và sự đánh đổi.'),('Critical & Academic Thinking','C1','Lập giả thuyết, nhận diện thiên lệch và diễn đạt lập luận có sắc thái.')]
topics=[record(101+i,name=n,level=l,description=d,status='active',curriculumId=VERSION) for i,(n,l,d) in enumerate(TOPIC_ROWS)]
sets=[record(201+i,topicId=t['id'],title=n,level=t['level'],description=t['description'],ownerId=5,cardCount=4,status='active',curriculumId=VERSION,learningObjectives=obj) for i,(t,n,obj) in enumerate(zip(topics,['Everyday study conversations','Campus teamwork essentials','Your first professional role','Working with data and AI','Evidence for better decisions','Making a careful academic argument'],[['Hỏi lịch và xác nhận thời gian','Xin làm rõ hướng dẫn lịch sự'],['Diễn đạt yêu cầu bài tập','Giao tiếp về tiến độ và phản hồi'],['Nói về thực tập và bằng cấp','Mô tả trách nhiệm bằng ví dụ'],['Giải thích khái niệm số cơ bản','Kiểm chứng thông tin và bảo vệ dữ liệu'],['Dùng bằng chứng hỗ trợ nhận định','Nêu sự đánh đổi trong quyết định'],['Trình bày giả thuyết có thể kiểm tra','Đánh giá thiên lệch và mức độ chắc chắn']]))]
cards=[]
for i,row in enumerate(CARD_ROWS):
 w,ipa,t,meaning,en,vi,study,study_vi,work,work_vi,syn,ant,mistake=row
 level=sets[i//4]['level']
 cards.append(record(1001+i,setId=201+i//4,level=level,word=w,phonetic=ipa,phonetic_variant='en-GB',type=t,meaning_vi=meaning,example_en=en,example_vi=vi,context_examples=[context('study',study,study_vi,level),context('work',work,work_vi,level)],synonyms=syn,antonyms=ant,synonym_note='Các từ gần nghĩa phụ thuộc ngữ cảnh và cấu trúc, không luôn thay thế trực tiếp.',antonym_note='Không có trái nghĩa trực tiếp thông dụng cho nghĩa đang học.' if not ant else 'Trái nghĩa theo nghĩa/ngữ cảnh đang học; cần đối chiếu cả câu.',common_mistake=mistake,easeFactor=2.5,intervalDays=0,repetitions=0,nextReviewDate=None,status='new',publicationStatus='active',curriculumId=VERSION))
# Original scripts. Segment timings are estimated from 130 wpm, not audio alignment.
LESSONS=[
('Planning a study session','A2',101,[
('Linh','Hi, Sam. Are you available after class today?'),('Sam','Yes, I am free after three.'),('Linh','Great. Let\'s meet at the library at half past three.'),('Sam','Is the group assignment due this week?'),('Linh','Yes, the deadline is Friday, so we need a clear plan.'),('Sam','I can bring my notes and check the instructions.'),('Linh','Thank you. Please arrive on time because I have work at five.'),('Sam','No problem. Could you clarify which chapter we should read?'),('Linh','Chapter four, especially the section about study routines.'),('Sam','Okay. I will read it before our meeting.')],
[(0,'available','Linh hỏi Sam có rảnh sau giờ học hay không; sau be cần tính từ available.'),(2,'library','Đây là địa điểm hẹn học, được nêu trực tiếp trong câu.'),(4,'deadline','Friday là hạn chót phải nộp bài, nên dùng danh từ deadline.'),(7,'clarify','Sam lịch sự đề nghị làm rõ chương cần đọc: Could you clarify which chapter.')]),
('Preparing for an internship interview','B1',103,[
('Adviser','Tell me about the internship you are applying for.'),('Student','It is a customer support role at a technology company.'),('Adviser','Which qualifications and experiences are relevant to the position?'),('Student','I have completed a communication course, and I helped organise our campus book fair.'),('Adviser','Good. What was your main responsibility at the event?'),('Student','I answered visitors\' questions and updated the team schedule.'),('Adviser','Can you describe a time when you had to be adaptable?'),('Student','Our room changed at the last minute, so I contacted the speakers and prepared new signs.'),('Adviser','That is a useful example. Explain what you did and what you learned.'),('Student','I learned to stay calm, collaborate with others, and check important details.')],
[(0,'internship','Adviser hỏi về vị trí thực tập mà sinh viên đang ứng tuyển.'),(2,'qualifications','Câu hỏi nói về bằng cấp; số nhiều phù hợp với nhiều yêu cầu tuyển dụng.'),(4,'responsibility','Main responsibility là trách nhiệm chính ở sự kiện.'),(6,'adaptable','Sau be cần tính từ; tình huống đổi phòng đòi hỏi khả năng thích nghi.')]),
('Checking an AI-assisted campus survey','B2',104,[
('Mai','Our team used an AI tool to draft questions for the campus transport survey.'),('David','Did you check whether the wording might introduce bias?'),('Mai','Yes. One question assumed that every student owned a motorbike, so we rewrote it.'),('David','We should also verify any statistics before including them in the report.'),('Mai','I agree. The tool suggested a source, but the link did not lead to a real study.'),('David','What about privacy? We do not need names or student identification numbers.'),('Mai','We will collect only the information needed for the project and explain how it will be used.'),('David','A smaller dataset may protect participants better, although it could limit our analysis.'),('Mai','That is a trade-off we should explain clearly rather than hide.'),('David','Then we can use reliable evidence to recommend more sustainable travel options.')],
[(1,'bias','Cách đặt câu hỏi có thể tạo thiên lệch; đây là rủi ro David yêu cầu kiểm tra.'),(3,'verify','Cần xác minh số liệu trước khi đưa vào báo cáo.'),(5,'privacy','Không thu tên hoặc mã sinh viên giúp bảo vệ quyền riêng tư.'),(7,'dataset','Một tập dữ liệu nhỏ hơn có thể giảm lượng thông tin cá nhân thu thập.'),(9,'reliable','Evidence cần nguồn đáng tin cậy; reliable là tính từ bổ nghĩa cho evidence.')]),
('From a promising result to a careful claim','C1',106,[
('Researcher','Our initial hypothesis was that short breaks would improve students\' concentration.'),('Supervisor','The average score increased, but how confidently can you interpret that result?'),('Researcher','Only twenty volunteers took part, and most were already interested in study techniques.'),('Supervisor','Then selection bias may limit how far the findings can be generalised.'),('Researcher','We should acknowledge that nuance instead of claiming that breaks help every learner.'),('Supervisor','Exactly. You can substantiate a cautious argument with the data without overstating its implications.'),('Researcher','I will also compare our results with larger studies and describe the differences in their methods.'),('Supervisor','Good. A reliable discussion explains both what the evidence supports and what remains uncertain.')],
[(0,'hypothesis','Nghiên cứu bắt đầu bằng giả thuyết về tác động của giờ nghỉ.'),(3,'bias','Người tự nguyện có sẵn hứng thú có thể tạo selection bias.'),(4,'nuance','Người nghiên cứu cần thừa nhận sắc thái và giới hạn của kết luận.'),(5,'substantiate','Dùng dữ liệu để củng cố lập luận thận trọng, không khẳng định quá mức.')])
]
lessons=[]
for i,(title,level,topic_id,sentences,blanks) in enumerate(LESSONS):
 segments=[];elapsed=0
 for j,(speaker,text) in enumerate(sentences):
  length=max(2,round(len(re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?",text))/130*60,1))
  segments.append(dict(id=j+1,speaker=speaker,text=text,start_sec=round(elapsed,1),end_sec=round(elapsed+length,1)))
  elapsed+=length
 script=' '.join(s['text'] for s in segments)
 gaps=[]
 for j,(si,answer,why) in enumerate(blanks):
  segment=segments[si];prompt=re.sub(r'\b'+re.escape(answer)+r'\b','_____',segment['text'],count=1)
  gaps.append(dict(id=j+1,segment_id=segment['id'],prompt=prompt,answer=answer,hint=answer[0],explanation_vi=why))
 lessons.append(record(301+i,title=title,level=level,topicId=topic_id,ownerId=5,duration_sec=round(elapsed),duration_is_estimate=True,timing_mode='estimated-at-130-wpm',script_text=script,transcript_segments=segments,dictation_blanks=gaps,audioMode='speech-synthesis',audioUrl='',learningObjectives=['Nghe ý chính và chi tiết theo ngữ cảnh','Điền từ và giải thích lựa chọn bằng transcript'],status='active',curriculumId=VERSION))
# Each tuple: question, four options, correct index, skill tag, correct rationale,
# four per-option explanations (None for the correct option), optional stimulus.
def question(id,text,opts,answer,tag,correct,wrong,stimulus=''):
 assert len(opts)==4 and len(wrong)==4 and wrong[answer] is None
 return dict(id=id,question=text,options=opts,answer=answer,skill_tag=tag,explain_correct=correct,explain_wrong=wrong,stimulus=stimulus)
quizzes=[]
quizzes.append(record(401,title='A2 · Everyday grammar and polite requests',level='A2',category='grammar',primarySkill='vocabulary',ownerId=5,status='active',curriculumId=VERSION,questions=[
 question(1,'My brother ___ English for twenty minutes every evening.',['study','studies','is study','studying'],1,'grammar','Every evening diễn tả thói quen. My brother là ngôi thứ ba số ít nên dùng studies.', ['Study thiếu -s/-ies với chủ ngữ ngôi thứ ba số ít.',None,'Is phải đi cùng studying trong tiếp diễn, không đi với study.','Studying đứng một mình chưa tạo thành động từ chia thì.']),
 question(2,'Choose the most polite request for clearer instructions.',['Clarify it right now!','You must explain me this.','Could you clarify the instructions, please?','Why you do not explain?'],2,'grammar','Could you + động từ nguyên mẫu + please là mẫu yêu cầu lịch sự.', ['Câu mệnh lệnh này quá trực tiếp trong tình huống xin hướng dẫn.','Explain something to someone, không dùng explain me this. Must cũng mang sắc thái ép buộc.',None,'Câu hỏi cần trợ động từ đúng vị trí: Why do you not hoặc Why don\'t you.']),
 question(3,'The presentation starts at nine. Please arrive ___.',['on time','in the time','at time','by time'],0,'vocabulary','On time nghĩa là đúng thời gian đã hẹn: chín giờ.', [None,'In the time không phải cụm diễn đạt đúng giờ hẹn.','At time không phải cụm cố định đúng trong câu.','By time cần cấu trúc khác, ví dụ by the time + mệnh đề.']),
 question(4,'A: Are you available after class? B: Yes, ___.',['I do','I available','I am availabled','I am'],3,'grammar','Câu hỏi dùng Are you nên câu trả lời ngắn dùng Yes, I am.', ['Do không tương ứng với động từ be trong câu hỏi.','Available là tính từ nên cần be trước nó.','Available không phải động từ để thêm -ed.',None]),
 question(5,'We ___ in the library yesterday afternoon.',['are','were','was','be'],1,'grammar','Yesterday afternoon chỉ thời gian quá khứ. We đi với were.', ['Are là hiện tại, không phù hợp mốc yesterday. ',None,'Was không đi với we ở quá khứ đơn thông thường.','Be là dạng nguyên mẫu, chưa chia theo chủ ngữ và thì.'])
]))
quizzes.append(record(402,title='B1 · Campus projects and your first internship',level='B1',category='vocabulary',primarySkill='vocabulary',ownerId=5,status='active',curriculumId=VERSION,questions=[
 question(1,'Our team worked late so that we could ___ the deadline.',['make','do','meet','take'],2,'vocabulary','Meet a deadline là hoàn thành hoặc nộp việc đúng hạn.', ['Make a deadline thường không diễn đạt hoàn thành đúng hạn trong câu này.','Do không kết hợp với deadline theo nghĩa cần dùng.',None,'Take không kết hợp với deadline theo nghĩa hoàn thành đúng hạn.']),
 question(2,'Which sentence uses feedback correctly in ordinary academic English?',['The tutor gave me useful feedback.','The tutor gave me an useful feedback.','The tutor gave me two feedbacks.','The tutor gave me a feedbacks.'],0,'grammar','Feedback thường không đếm được, dùng useful feedback mà không cần a/an.', [None,'Feedback không đếm được trong nghĩa này, nên không dùng an.','Dùng two pieces of feedback nếu muốn đếm các ý nhận xét.','A không đi với danh từ số nhiều; feedbacks cũng không phù hợp ngữ cảnh này.']),
 question(3,'I collaborate ___ the design team ___ our new website.',['to / in','for / at','at / with','with / on'],3,'vocabulary','Cấu trúc là collaborate with someone on a project.', ['Collaborate to someone không đúng; in không phải giới từ mục tiêu của cấu trúc này.','For và at không diễn đạt quan hệ cùng người nào làm dự án nào.','At không giới thiệu người cùng hợp tác; with không giới thiệu dự án ở đây.',None]),
 question(4,'Which word describes a student working temporarily to gain professional experience?',['interview','intern','internship','interviewer'],1,'vocabulary','Intern là người thực tập; internship là kỳ hoặc vị trí thực tập.', ['Interview là cuộc phỏng vấn, không phải người thực tập.',None,'Internship là kỳ/vị trí thực tập, không chỉ người.','Interviewer là người đặt câu hỏi phỏng vấn.']),
 question(5,'The meeting room changed suddenly, but Lan reorganised the session calmly. She was ___.',['adaptable','available','adaptation','qualification'],0,'vocabulary','Adaptable là tính từ chỉ khả năng thích nghi với thay đổi.', [None,'Available nghĩa là rảnh hoặc có sẵn, không mô tả khả năng thích nghi.','Adaptation là danh từ, không phù hợp sau was để mô tả người trong cấu trúc này.','Qualification là danh từ chỉ bằng cấp/điều kiện đủ, không phải phẩm chất đang được mô tả.'])
]))
READING='A student team used an AI tool to draft a campus transport survey. Before sharing it, they removed a question that assumed everyone owned a motorbike. They also chose not to collect names or student identification numbers. The smaller dataset limited some comparisons, but it reduced the amount of personal information they stored. In their report, the team explained this trade-off and verified every source suggested by the AI tool.'
quizzes.append(record(403,title='B2 · Read critically: an AI-assisted campus survey',level='B2',category='reading_comprehension',primarySkill='vocabulary',ownerId=5,reading_text=READING,status='active',curriculumId=VERSION,questions=[
 question(1,'Why did the team remove the question about owning a motorbike?',['It required an English translation.','It made an assumption that could introduce bias.','It asked for a university address.','It was too short to analyse.'],1,'vocabulary','Câu hỏi giả định mọi sinh viên có xe máy; giả định đó có thể tạo thiên lệch.', ['Đoạn văn không đề cập vấn đề dịch câu hỏi.',None,'Câu hỏi bị bỏ không được mô tả là hỏi địa chỉ trường.','Độ ngắn của câu hỏi không phải lý do được nêu.']),
 question(2,'What was the trade-off described in the passage?',['More names but fewer sources.','Lower costs but a longer interview.','More privacy but fewer possible comparisons.','More questions but less teamwork.'],2,'vocabulary','Không thu tên/mã sinh viên giảm thông tin cá nhân lưu trữ, nhưng tập dữ liệu nhỏ hơn hạn chế so sánh.', ['Nhóm không thu thêm tên; nguồn tham khảo cũng không phải hai mặt của sự đánh đổi.','Đoạn văn không bàn về chi phí hoặc độ dài phỏng vấn.',None,'Số câu hỏi và mức hợp tác không phải sự đánh đổi được nêu.']),
 question(3,'In this context, verify every source means ___.',['copy all AI suggestions into the report','ask the AI to repeat the same answer','remove all references from the report','check that each suggested source exists and is relevant'],3,'vocabulary','Verify là kiểm tra tính đúng và cơ sở của nguồn, không chỉ lặp lại gợi ý.', ['Sao chép chưa phải xác minh độ tin cậy.','Câu trả lời lặp lại vẫn có thể sai.','Bỏ toàn bộ nguồn không đồng nghĩa với kiểm tra từng nguồn.',None]),
 question(4,'Which conclusion is best supported by the passage?',['The team checked and revised the AI output before using it.','AI tools always produce reliable survey questions.','Collecting more personal data is always necessary.','The team proved that all students prefer motorbikes.'],0,'vocabulary','Nhóm đã bỏ câu hỏi có vấn đề, giảm thu dữ liệu cá nhân và kiểm tra nguồn trước khi sử dụng.', [None,'Từ always là khẳng định tuyệt đối không được đoạn văn hỗ trợ.','Nhóm chủ động không thu tên/mã sinh viên, nên nhận định này trái nội dung.','Đoạn văn không báo cáo kết quả về sở thích đi xe của toàn bộ sinh viên.']),
 question(5,'Choose the sentence with correct academic usage.',['We collected several evidences for the claim.','We found some evidence to support the claim.','We found an evidence to supporting the claim.','We found evidence for prove the claim.'],1,'grammar','Evidence thường không đếm được; some evidence và to support là cấu trúc đúng.', ['Trong nghĩa thông thường của bài học, evidence không dùng số nhiều evidences.',None,'Không dùng an với evidence; sau to ở đây cần support.','For prove sai cấu trúc; có thể dùng evidence to support hoặc evidence for a claim.'])
]))
quizzes.append(record(404,title='B1–B2 · Listening for interview details',level='B1',category='listening',primarySkill='listening',ownerId=5,listeningLessonId=302,status='active',curriculumId=VERSION,questions=[
 question(1,'Listen to lesson 302. What internship is the student applying for?',['Laboratory research','Customer support','Graphic design','Library management'],1,'listening','Sinh viên nói rõ: It is a customer support role at a technology company.', ['Đoạn nghe không nêu vị trí nghiên cứu trong phòng thí nghiệm.',None,'Thiết kế đồ họa không phải vị trí sinh viên nêu.','Sinh viên không ứng tuyển quản lý thư viện.']),
 question(2,'Which event did the student help organise?',['A company product launch','An international conference','A campus book fair','A sports competition'],2,'listening','Sinh viên nhắc đến our campus book fair khi trình bày kinh nghiệm.', ['Không có sự kiện ra mắt sản phẩm trong bài nghe.','Không có hội nghị quốc tế được nêu.',None,'Cuộc thi thể thao không được nhắc đến.']),
 question(3,'What changed at the last minute?',['The interview language','The event room','The internship salary','The book prices'],1,'listening','Sinh viên nói Our room changed at the last minute.', ['Ngôn ngữ phỏng vấn không thay đổi trong câu chuyện.',None,'Bài nghe không nêu mức lương thực tập.','Giá sách không phải chi tiết thay đổi được đề cập.']),
 question(4,'How did the student respond to the change?',['By cancelling the event immediately','By waiting for visitors to solve it','By refusing to contact the speakers','By contacting speakers and preparing new signs'],3,'listening','Sinh viên liên hệ diễn giả và chuẩn bị biển chỉ dẫn mới khi đổi phòng.', ['Sinh viên không nói rằng mình hủy sự kiện.','Sinh viên chủ động xử lý, không chờ khách giải quyết.','Sinh viên đã liên hệ diễn giả, không từ chối liên hệ.',None]),
 question(5,'What does the adviser recommend about the example?',['Explain what happened, what you did, and what you learned.','List every qualification without giving an example.','Avoid mentioning any difficulty.','Claim that the student solved everything alone.'],0,'listening','Adviser khuyên giải thích hành động và điều đã học; câu chuyện cần bối cảnh để người nghe hiểu.', [None,'Adviser yêu cầu ví dụ thực tế, không chỉ liệt kê bằng cấp.','Khó khăn đổi phòng chính là phần quan trọng của ví dụ.','Sinh viên nói về hợp tác, không khẳng định làm mọi việc một mình.'])
]))
users=[record(i+1,name=n,email=e,role=r,level=l,status='active') for i,(n,e,r,l) in enumerate([
('Nguyễn Hoà Đông','dong@linguaflow.demo','student','B1'),('Trần Minh Anh','anh@linguaflow.demo','student','A2'),('Lê Quang Huy','huy@linguaflow.demo','student','B2'),('Phạm Ngọc Linh','linh@linguaflow.demo','student','C1'),('Nguyễn Thu Hà','ha@linguaflow.demo','teacher','C1'),('Trần Đức Nam','nam@linguaflow.demo','admin','C1')])]
ASSIGNMENT_ROWS=[
('My weekly study routine','writing','A2','Viết một đoạn 60–90 từ về lịch học của bạn. Nêu khi nào bạn học tiếng Anh, cách ôn từ và một điều bạn muốn cải thiện.',80,['routine','on time'],'2026-11-30T23:59:00+07:00',True,None,None),
('Tell us about your campus','speaking','B1','Chuẩn bị bài nói 1–2 phút về một nơi bạn thường học ở trường. Nêu lý do bạn chọn nơi đó và một trách nhiệm của bạn khi làm việc nhóm.',70,['available','responsibility'],'2026-12-12T23:59:00+07:00',False,None,None),
('Apply for your first internship','writing','B1','Viết email 100–130 từ ứng tuyển thực tập. Giới thiệu khóa học, kinh nghiệm phù hợp và một ví dụ cho thấy khả năng thích nghi. Có lời chào và lời kết lịch sự.',110,['internship','qualification','adaptable'],'2026-12-15T23:59:00+07:00',False,None,None),
('A careful recommendation about AI','speaking','B2','Chuẩn bị bài nói 2 phút đề xuất cách dùng AI để hỗ trợ khảo sát sinh viên. Giải thích việc kiểm tra nguồn, bảo vệ thông tin cá nhân và ít nhất một giới hạn.',110,['verify','privacy','evidence'],'2026-12-18T23:59:00+07:00',False,None,None),
('Evidence for a greener campus','vocabulary','B2','Ôn bộ Evidence for better decisions, sau đó viết 80–110 từ đề xuất một thay đổi trong trường. Dùng từ khóa tự nhiên và nêu một sự đánh đổi.',90,['evidence','reliable','sustainable','trade-off'],'2026-12-20T23:59:00+07:00',False,205,'vocabSets'),
('Listen and reflect on a campus survey','listening','B2','Nghe Checking an AI-assisted campus survey. Viết tóm tắt 80–110 từ: nhóm đã sửa điều gì, bảo vệ người tham gia ra sao và tại sao cần kiểm chứng nguồn.',90,['bias','privacy','verify'],'2026-12-22T23:59:00+07:00',False,303,'listeningLessons')]
assignments=[]
for i,(title,kind,level,desc,target,keywords,due,late,res,res_type) in enumerate(ASSIGNMENT_ROWS):
 assignments.append(record(501+i,title=title,type=kind,level=level,description=desc,targetWords=target,keywords=keywords,dueAt=due,allowLate=late,resourceId=res,resourceType=res_type,teacherId=5,studentIds=[1,2,3,4],status='active',curriculumId=VERSION,rubric=[dict(criterion='Task fulfilment',maxScore=3,description_vi='Trả lời đủ yêu cầu và phát triển ý phù hợp.'),dict(criterion='Organisation',maxScore=2,description_vi='Sắp xếp ý rõ, liên kết tự nhiên.'),dict(criterion='Language use',maxScore=3,description_vi='Từ vựng và ngữ pháp phù hợp, không chỉ đếm lỗi.'),dict(criterion='Target vocabulary',maxScore=2,description_vi='Dùng từ khóa đúng nghĩa; không chèn từ gượng ép.')]))
SUB_ROWS=[
(501,1,'My weekly routine helps me balance classes and independent study. I review English words after breakfast and listen to a short lesson on the bus. On Monday and Thursday, I meet my project group in the library. I try to arrive on time and prepare my notes before each meeting. At the weekend, I read my lecturer\'s feedback and revise one paragraph. Next month, I want to practise speaking more regularly.',8,'Bố cục rõ, ví dụ cụ thể và dùng routine/on time tự nhiên. Có thể bổ sung một câu giải thích cách theo dõi tiến bộ.', '2026-12-01T19:00:00+07:00',''),
(502,2,'I often study in the campus library because it is quiet and has a reliable internet connection. When a meeting room is available, my group works there. My responsibility is to check the schedule and share our notes. I also ask my classmates to clarify instructions when we are not sure about a task.',None,'','2026-12-02T07:15:00+07:00','campus-introduction-mock.webm'),
(503,3,'Dear Hiring Team, I am applying for the internship in customer support. I am a second-year student and I have completed a communication qualification. I am adaptable and I helped at a campus event. I want to learn from your team. Thank you for reading my application. Best regards, Huy.',4.5,'Đã có lời chào và lời kết nhưng chưa đạt độ dài mục tiêu. Hãy mô tả một tình huống cụ thể thể hiện khả năng thích nghi; nêu rõ qualification là chứng chỉ nào. Tránh chỉ liệt kê tính từ.', '2026-12-02T07:20:00+07:00',''),
(504,4,'An AI tool can help us draft a campus survey, but we should not copy its output without checking it. First, we need to verify every source and remove questions based on unfair assumptions. Second, we should protect privacy by collecting only information needed for the project. Finally, we should explain the limits of our evidence. A small survey can suggest a useful direction, but it cannot represent every student. I recommend that our team reviews each question together and tells participants how their answers will be used.',9,'Lập luận cân bằng, có bước thực hiện và nêu giới hạn bằng chứng. Từ khóa đúng ngữ cảnh. Điểm mẫu dựa trên kịch bản; chưa đánh giá phát âm từ audio thực.', '2026-12-02T07:25:00+07:00','ai-survey-recommendation-mock.webm'),
(505,2,'Our campus should add more water refill stations. This is sustainable because students can use the same bottle. We need reliable evidence before choosing the locations. The trade-off is that installation costs money at first. We can ask students where they need the stations most.',4,'Ý phù hợp nhưng còn ngắn so với mục tiêu. Bổ sung nguồn evidence cụ thể và cách đánh giá hiệu quả. Sustainable không tự động có nghĩa là không tốn chi phí.', '2026-12-02T07:30:00+07:00',''),
(506,1,'The team used AI to draft questions for a campus transport survey. They noticed bias in a question that assumed every student owned a motorbike. To protect privacy, they decided not to collect names or identification numbers. They also agreed to verify the sources suggested by the tool. Their smaller dataset could limit comparisons, so they planned to explain this trade-off clearly in the report.',None,'','2026-12-02T07:35:00+07:00','')]
submissions=[]
for i,(aid,uid,text,score,feedback,submitted,file_name) in enumerate(SUB_ROWS):
 submissions.append(record(801+i,assignmentId=aid,studentId=uid,text=text,fileName=file_name,audioMeta=dict(name=file_name,duration=65,simulated=True) if file_name else None,score=score,feedback=feedback,submittedAt=submitted,gradedAt='2026-12-02T08:00:00+07:00' if score is not None else None,graderId=5 if score is not None else None,status='graded' if score is not None else 'pending',isDemo=True))
# Scores are derived from actual answers, never independent hard-coded numbers.
RESULT_ROWS=[(1,401,[0], '2026-11-27T19:00:00+07:00'),(1,402,[0,3],'2026-11-29T19:00:00+07:00'),(1,403,[1,2,4],'2026-12-01T19:30:00+07:00'),(1,404,[1,4],'2026-12-02T07:00:00+07:00'),(2,401,[0,2,4],'2026-12-01T18:00:00+07:00'),(2,402,[0,1,2,4],'2026-12-02T06:30:00+07:00'),(3,403,[2],'2026-11-30T20:00:00+07:00'),(4,403,[],'2026-12-01T20:00:00+07:00')]
quiz_results=[]
for i,(uid,qid,wrong,completed) in enumerate(RESULT_ROWS):
 quiz=next(q for q in quizzes if q['id']==qid);answers=[(q['answer']+1)%4 if j in wrong else q['answer'] for j,q in enumerate(quiz['questions'])];correct=sum(a==q['answer'] for a,q in zip(answers,quiz['questions']))
 quiz_results.append(record(601+i,studentId=uid,quizId=qid,answers=answers,correct=correct,total=5,score=correct*2,wrongQuestions=[q for j,q in enumerate(quiz['questions']) if j in wrong],questionSnapshot=quiz['questions'],completedAt=completed,status='completed',isDemo=True))
LOG_ROWS=[
(1,'flashcard',1001,8,'2026-11-23',[1001]),(1,'flashcard',1008,10,'2026-11-25',[1008]),(1,'quiz',401,6,'2026-11-27',[]),(1,'listening',301,9,'2026-11-28',[]),(1,'quiz',402,7,'2026-11-29',[]),(1,'flashcard',1005,5,'2026-11-30',[]),(1,'quiz',403,8,'2026-12-01',[]),(1,'flashcard',1006,6,'2026-12-01',[]),(1,'quiz',404,7,'2026-12-02',[]),(1,'listening',303,12,'2026-12-02',[]),(2,'flashcard',1001,6,'2026-12-01',[]),(2,'listening',301,8,'2026-12-02',[]),(3,'flashcard',1014,9,'2026-11-30',[1014]),(4,'listening',304,10,'2026-12-01',[])]
logs=[]
for i,(uid,kind,res,minutes,day,learned) in enumerate(LOG_ROWS):
 extra={}
 if kind=='listening':
  lesson=next(l for l in lessons if l['id']==res);extra=dict(mode='gap',correct=max(1,len(lesson['dictation_blanks'])-(2 if uid==2 else 1)),total=len(lesson['dictation_blanks']))
 logs.append(record(701+i,studentId=uid,kind=kind,resourceId=res,minutes=minutes,date=day,learnedCardIds=learned,status='completed',isDemo=True,**extra))
REVIEWS=[(1,1001,'mastered',2.6,7,5,'2026-12-05T08:00:00+07:00'),(1,1002,'learning',2.3,1,1,'2026-12-01T08:00:00+07:00'),(1,1005,'review',2.1,1,3,'2026-12-02T06:00:00+07:00'),(1,1006,'review',2.2,2,2,'2026-12-01T08:00:00+07:00'),(1,1008,'mastered',2.6,8,5,'2026-12-06T08:00:00+07:00'),(1,1016,'review',2.2,1,2,'2026-12-02T06:00:00+07:00'),(2,1001,'learning',2.4,1,1,'2026-12-02T06:00:00+07:00'),(3,1014,'mastered',2.6,7,4,'2026-12-05T08:00:00+07:00')]
reviews=[record(901+i,studentId=uid,cardId=cid,status=stage,easeFactor=ease,intervalDays=interval,repetitions=reps,nextReviewDate=due,reviewedAt='2026-12-01T08:00:00+07:00',lapses=1 if stage in ['learning','review'] else 0,isDemo=True) for i,(uid,cid,stage,ease,interval,reps,due) in enumerate(REVIEWS)]
for review in reviews:
 review['reviewedAt']=(datetime.fromisoformat(review['nextReviewDate'])-timedelta(days=review['intervalDays'])).isoformat()
plan_questions=quiz_results[1]['wrongQuestions'][:2]
plans=[record(10001,studentId=1,cardIds=[1002,1005,1006,1016],questions=plan_questions,steps=[dict(minutes=4,title='Ôn 4 thẻ còn khó nhớ',kind='cards'),dict(minutes=4,title='Sửa 2 câu quiz về hợp tác và thực tập',kind='quiz'),dict(minutes=2,title='Viết 2 câu dùng deadline và verify',kind='reflection')],note='Gói mẫu được dựng từ cardReviews và các câu quiz thật đã trả lời sai.',reflection='',date='2026-12-02',status='active',isDemo=True)]
config=[record(1+i,category='level',name=l,description=d,status='active') for i,(l,d) in enumerate([('A2','Giao tiếp cơ bản theo tình huống quen thuộc'),('B1','Trao đổi trong học tập và thực tập'),('B2','Giải thích, đánh giá và lập luận rõ ràng'),('C1','Lập luận học thuật có sắc thái và giới hạn')])]+[record(5+i,category='practice',name=kind,description=label,status='active') for i,(kind,label) in enumerate([('writing','Bài viết'),('speaking','Bài nói'),('vocabulary','Từ vựng'),('listening','Luyện nghe')])]
# Editorial objects precede the demo activity dates.
for table in [users,topics,sets,cards,lessons,quizzes,assignments,submissions,quiz_results,logs,reviews,plans,config]:
 for row in table:row['createdAt']='2026-11-20T08:00:00+07:00'
for result in quiz_results:
 result['createdAt']=result['completedAt'];result['updatedAt']=result['completedAt']
for submission in submissions:
 submission['createdAt']=submission['submittedAt'];submission['updatedAt']=submission['gradedAt'] or submission['submittedAt']
for review in reviews:review['updatedAt']=review['reviewedAt']
for plan in plans:plan['createdAt']=STAMP;plan['updatedAt']=STAMP
for log in logs:
 result=next((r for r in quiz_results if log['kind']=='quiz' and r['studentId']==log['studentId'] and r['quizId']==log['resourceId']),None)
 log['createdAt']=result['completedAt'] if result else log['date']+'T07:00:00+07:00'
 log['updatedAt']=log['createdAt']
db=dict(schemaVersion=1,extensionVersion=3,curriculumVersion=VERSION,revision=0,metadata=dict(title='LinguaFlow · University English Starter Curriculum',language='en',explanationLanguage='vi',phoneticVariant='en-GB',seedReferenceDate='2026-12-02',preparedAt=STAMP,contentOrigin='Original examples, scripts, questions and Vietnamese explanations authored for LinguaFlow.',cefrNote='Cấp độ là phân loại sư phạm tham khảo của bộ học liệu, không phải chứng nhận CEFR cho từng mục từ.',durationNote='Thời lượng và mốc đoạn nghe ước tính ở 130 từ/phút, không phải căn chỉnh audio thực.',srsNote='SRS trên flashcards là giá trị mặc định cho tài khoản mới. Trạng thái học thật thuộc cardReviews theo studentId/cardId.',demoNote='Điểm, bài nộp và tiến độ được ghi isDemo=true; chỉ để minh họa, không phải dữ liệu thành tích thật.',sources=[dict(title='Free Dictionary API documentation',url='https://dictionaryapi.dev/',usage='Kiểm tra cấu trúc endpoint và phản hồi, không dùng làm bản dịch tiếng Việt.'),dict(title='Cambridge pronunciation: nuance',url='https://dictionary.cambridge.org/pronunciation/english/nuance',usage='Đối chiếu biến thể IPA UK.'),dict(title='Cambridge pronunciation: dataset',url='https://dictionary.cambridge.org/pronunciation/english/dataset',usage='Đối chiếu IPA.'),dict(title='Cambridge pronunciation: algorithm',url='https://dictionary.cambridge.org/pronunciation/english/algorithm',usage='Đối chiếu IPA.')]),users=users,topics=topics,vocabSets=sets,flashcards=cards,listeningLessons=lessons,quizzes=quizzes,assignments=assignments,submissions=submissions,quizResults=quiz_results,progressLogs=logs,cardReviews=reviews,reviewPlans=plans,personalWords=[],drafts=[] ,config=config)
# Preserve the separately authored video curriculum when rebuilding base seed.
existing=json.loads((ROOT/'assets/data/db.json').read_text())
for key in ['videoLessons','videoProgress','videoCatalogVersion','videoRecommendations']:
 if key in existing:db[key]=existing[key]
for path in [ROOT/'db.json',ROOT/'assets/data/db.json']:
 path.write_text(json.dumps(db,ensure_ascii=False,indent=2)+'\n')
print({k:len(v) for k,v in db.items() if isinstance(v,list)})
