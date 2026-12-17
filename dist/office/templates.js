import {t} from './common.js';
import {plain} from './document.js';

// Each new document owns its rows and blocks, even when created twice from one card.
const item=(name,kind,data)=>({name,kind,create:()=>structuredClone(data)});
const block=(tag,...kids)=>({tag,kids});
const heading=text=>block('h2',text);
function table(rows){
  return block('table',block('tbody',...rows.map((row,i)=>
    block('tr',...row.map(value=>block(i?'td':'th',value||{tag:'br'})))
  )));
}
function doc(name,...sections){
  const content=plain();
  content.blocks=[block('h1',name),...sections.map(s=>typeof s==='string'?block('p',s):s)];
  return item(name,'docx',content);
}
function sheet(name,...rows){
  return item(name,'xlsx',{rows:rows.map(row=>row.concat(Array(rows[0].length-row.length).fill('')))});
}

export function templates(){
  const student=t('Họ tên …      Lớp …      Ngày …','Name …      Class …      Date …');
  const group=t('Nhóm …      Thành viên …      Ngày …','Group …      Members …      Date …');
  const draft=t('Mẫu tham khảo · Điều chỉnh câu hỏi, thời gian và thang điểm trước khi dùng.',
    'Editable example · Review questions, timing and marks before use.');
  const exam=t('Thời gian … phút      Tổng điểm …','Time … minutes      Total marks …');
  const evidence=t('Minh chứng','Evidence'), notes=t('Nhận xét','Feedback'), marks=t('Điểm','Marks');
  const topic=t('Chủ đề','Topic'), goal=t('Yêu cầu cần đạt','Learning objective');
  const question=t('Câu','Question'), skill=t('Kĩ năng','Skill');
  const speed=t('Tốc độ trung bình','Average speed'), distance=t('Quãng đường','Distance');
  const time=t('Thời gian','Time'), units=t('Đơn vị','Units');
  const prediction=t('Dự đoán và giải thích','Prediction and reasoning');
  const analysis=t('Xử lí số liệu','Data analysis');
  const next=t('Việc cần làm tiếp','Next step');
  const ohm=t('Định luật Ohm','Ohm’s law');
  const reading=t('Lần đo','Trial');
  const blanks=()=>[['1','','',''],['2','','',''],['3','','','']];
  const stage=t('Hoạt động','Activity'), owner=t('Phụ trách','Owner');
  return [
    doc(t('Giáo án','Lesson outline'),
      t('Môn …      Lớp …      Bài …      Ngày dạy …','Subject …      Class …      Topic …      Date …'),
      heading(goal),t('Sau bài học, học sinh có thể … Minh chứng cần thu …',
        'By the end, students can … Evidence to collect …'),
      heading(t('Chuẩn bị','Preparation')),
      t('Kiến thức nền … Dụng cụ … Kiểm tra an toàn …','Prior knowledge … Equipment … Safety checks …'),
      heading(t('Tiến trình','Teaching sequence')),
      t('Nêu hiện tượng → Ghi dự đoán → Kiểm chứng → Giải thích kết quả.',
        'Introduce the phenomenon → Predict → Test → Explain the result.'),
      t('Câu hỏi cuối giờ … Điều chỉnh cho lần dạy sau …','Exit question … Changes for next time …')),
    doc(t('Kế hoạch bài dạy','Lesson plan'),
      t('Bài …      Lớp …      Số tiết …      Mục tiêu …','Topic …      Class …      Periods …      Goal …'),
      table([[stage,t('Nhiệm vụ','Task'),evidence,time],
        [t('Mở đầu','Starter'),t('Nêu dự đoán','Predict'),t('Lí do','Reason'),''],
        [t('Khảo sát','Investigation'),t('Đo và ghi lại','Measure and record'),t('Bảng đo','Data table'),''],
        [t('Vận dụng','Application'),t('Đổi một điều kiện','Change one condition'),t('Lời giải thích','Explanation'),'']]),
      t('Cách hỗ trợ học sinh … Nhiệm vụ mở rộng …','Support for learners … Extension task …')),
    doc(t('Phiếu học tập','Student worksheet'),student,
      heading(ohm),t('Giữ điện trở và nhiệt độ không đổi. Nếu tăng gấp đôi hiệu điện thế thì cường độ dòng điện thay đổi thế nào?',
        'Keep resistance and temperature constant. How does the current change if the voltage doubles?'),
      heading(prediction),'…',
      table([[reading,'U (V)','I (A)','U/I (Ω)'],...blanks()]),
      t('Chọn ba mức điện áp khác 0. So sánh các tỉ số và đối chiếu với dự đoán.',
        'Choose three nonzero voltages. Compare the ratios with your prediction.')),
    doc(t('Đề kiểm tra thường xuyên','Short quiz'),draft,student,exam,
      heading(speed),
      t('1. Cần đo những đại lượng nào để tính tốc độ trung bình của một xe trên đoạn đường đã chọn?',
        '1. What must you measure to find a cart’s average speed over a chosen path?'),
      t('2. Viết biểu thức tính và nêu đơn vị SI của từng đại lượng.',
        '2. Give the equation and the SI unit of each quantity.')),
    doc(t('Đề kiểm tra giữa kì','Midterm assessment'),draft,student,exam,
      heading(t('Khảo sát chuyển động','Investigating motion')),
      t('1. Phân biệt quãng đường và độ dịch chuyển bằng ví dụ một người đi rồi quay về điểm xuất phát.',
        '1. Contrast distance and displacement for someone who returns to the starting point.'),
      t('2. Mô tả cách đo tốc độ trung bình của xe trên máng. Giải thích cách giảm sai số bấm giờ.',
        '2. Describe how to measure a cart’s average speed on a track. Explain how to reduce timing error.')),
    doc(t('Đề kiểm tra cuối kì','End-of-term assessment'),draft,student,exam,
      heading(t('Từ chuyển động đến năng lượng','From motion to energy')),
      t('1. Thả một vật từ trạng thái nghỉ. Bỏ qua sức cản. Giải thích sự chuyển hóa cơ năng khi vật rơi.',
        '1. Release an object from rest. Neglect drag. Explain the energy conversion as it falls.'),
      t('2. Đề xuất cách kiểm tra dự đoán về tốc độ ngay trước khi chạm đất. Nêu giả thiết và nguồn sai số.',
        '2. Design a test of the predicted speed just before impact. State assumptions and sources of error.')),
    sheet(t('Ma trận đề thi','Assessment blueprint'),
      [topic,skill,question,t('Dạng câu','Format'),marks],
      [distance,t('Phân biệt hai đại lượng','Distinguish quantities'),'1',t('Giải thích','Explanation')],
      [speed,t('Thiết kế phép đo','Design a measurement'),'2',t('Tự luận','Written response')],
      [t('Tổng','Total')]),
    sheet(t('Bản đặc tả','Assessment specification'),
      [question,topic,goal,evidence,marks],
      ['1',distance,t('Phân biệt quãng đường và độ dịch chuyển','Distinguish distance from displacement'),
        t('Giải thích hành trình khứ hồi','Explain a round trip')],
      ['2',speed,t('Chọn dụng cụ và quy trình đo','Select equipment and method'),
        t('Nêu cách giảm sai số','Describe how to reduce error')]),
    sheet(t('Đáp án và hướng dẫn chấm','Answer key and marking guide'),
      [question,t('Ý cần đạt','Expected response'),marks,t('Cách trả lời khác','Alternative answers')],
      ['1',t('Đo tổng quãng đường đi được và thời gian tương ứng.','Measure total distance and elapsed time.')],
      ['2',t('Chia tổng quãng đường cho thời gian.','Divide total distance by elapsed time.')],
      ['2',t('Đơn vị tương ứng là m, s và m/s.','Use m, s and m/s respectively.')]),
    doc(t('Báo cáo thực hành','Practical report'),group,
      t('Nhiệm vụ … Dụng cụ và độ chia nhỏ nhất …','Task … Equipment and smallest scale division …'),
      heading(t('Nhật kí thực hành','Practical log')),
      table([[t('Bước','Step'),t('Thao tác','Action'),owner,t('Quan sát','Observation')],...blanks()]),
      t('Khó khăn gặp phải … Cách khắc phục … Kĩ năng cần luyện thêm …',
        'Difficulties … How we resolved them … Skills to practise …')),
    doc(t('Báo cáo thí nghiệm','Experiment report'),group,
      t('Câu hỏi nghiên cứu … Giả thuyết …','Research question … Hypothesis …'),
      t('Biến độc lập … Biến phụ thuộc … Đại lượng giữ cố định …',
        'Independent variable … Dependent variable … Controlled quantities …'),
      t('Sơ đồ lắp đặt … Dụng cụ … Quy trình …','Setup diagram … Equipment … Method …'),
      table([[reading,t('Giá trị đặt','Input'),t('Giá trị đo','Measurement'),units],...blanks()]),
      heading(analysis),t('Đồ thị … Xu hướng … Độ không đảm bảo …','Graph … Trend … Uncertainty …'),
      t('Kết luận nào được dữ liệu ủng hộ? Nên cải tiến điều gì?',
        'What conclusion does the data support? What could be improved?')),
    doc(t('Báo cáo nghiên cứu khoa học','Research report'),
      t('Tên đề tài … Tác giả … Đơn vị …','Project … Authors … Institution …'),
      heading(t('Tóm tắt','Abstract')),
      t('Vấn đề … Phương pháp … Phát hiện chính …','Problem … Method … Main finding …'),
      heading(t('Bối cảnh và phương pháp','Background and methods')),
      t('Khoảng trống nghiên cứu … Mẫu khảo sát … Cách thu thập và xử lí dữ liệu …',
        'Research gap … Sample … Data collection and analysis …'),
      heading(t('Kết quả và thảo luận','Results and discussion')),
      t('Bằng chứng … Cách giải thích khác … Hạn chế … Kết luận …',
        'Evidence … Alternative explanations … Limitations … Conclusion …'),
      heading(t('Tài liệu tham khảo','References')),
      t('Tác giả · Năm · Tên tài liệu · Nguồn · DOI hoặc URL','Author · Year · Title · Source · DOI or URL')),
    item(t('Bài giảng PowerPoint','PowerPoint lesson'),'pptx',{slides:[
      {title:ohm,body:t('Điện áp thay đổi thì dòng điện thay đổi ra sao?',
        'How does voltage affect current?')},
      {title:prediction,body:t('Giữ nhiệt độ và điện trở không đổi. Hãy phác đồ thị I theo U.',
        'Keep temperature and resistance constant. Sketch I against U.')},
      {title:t('Thử nghiệm','Investigation'),body:t('Trong mô phỏng, đặt ba mức điện áp khác 0. Ghi U và I ở mỗi lần đo.',
        'In the simulation, set three nonzero voltages. Record U and I for each trial.')},
      {title:analysis,body:t('So sánh các giá trị U/I. Đồ thị có phù hợp với dự đoán ban đầu?',
        'Compare the U/I values. Does the graph support your prediction?')},
      {title:t('Vận dụng','Apply'),body:t('Nếu tăng gấp đôi điện trở và giữ nguyên điện áp thì cường độ dòng điện thay đổi thế nào?',
        'What happens to the current if resistance doubles at the same voltage?')}
    ]}),
    sheet(t('Bảng điểm','Gradebook'),
      [t('Mã học sinh','Student ID'),t('Họ tên','Name'),t('Bài tập','Assignment'),
        t('Thực hành','Practical'),t('Kiểm tra','Test'),notes],[],[],[]),
    doc(t('Phiếu đánh giá','Feedback form'),
      t('Sản phẩm … Người đánh giá … Ngày …','Work reviewed … Reviewer … Date …'),
      table([[t('Tiêu chí','Criterion'),evidence,notes],
        [t('Độ chính xác','Accuracy'),'',''],[t('Lập luận','Reasoning'),'',''],
        [t('Trình bày','Presentation'),'','']]),
      heading(next),t('Ưu tiên cải thiện … Cách kiểm tra lại …','Priority for improvement … How to check progress …')),
    sheet(t('Rubric','Assessment rubric'),
      [t('Tiêu chí','Criterion'),t('Cần hỗ trợ','Needs support'),t('Đạt','Meets expectations'),
        t('Thành thạo','Proficient'),notes],
      [t('Đo đạc','Measurement'),t('Thiếu đơn vị','Units missing'),t('Ghi đủ giá trị và đơn vị','Values and units recorded'),
        t('Đo lặp và đánh giá sai số','Trials repeated and error discussed')],
      [t('Lập luận','Reasoning'),t('Kết luận thiếu căn cứ','Unsupported claim'),
        t('Trích số liệu phù hợp','Relevant data cited'),t('Xét cả giới hạn của kết luận','Limitations considered')]),
    sheet(t('Bảng kiểm','Checklist'),
      [t('Công việc','Task'),owner,t('Đã kiểm tra','Checked'),notes],
      [t('Kiểm tra dụng cụ trước khi dùng','Inspect equipment before use')],
      [t('Ghi đại lượng và đơn vị','Record quantities and units')],
      [t('Đo lặp và đối chiếu kết quả','Repeat and compare measurements')],
      [t('Lưu dữ liệu và thu dọn','Save data and tidy up')]),
    sheet(t('Kế hoạch nghiên cứu','Research plan'),
      [stage,owner,t('Hạn hoàn thành','Deadline'),t('Sản phẩm','Deliverable'),t('Rủi ro','Risks')],
      [t('Xác định vấn đề','Define the problem'),'','',t('Câu hỏi nghiên cứu','Research question')],
      [t('Thiết kế và thử quy trình','Design and pilot'),'','',t('Quy trình đo','Measurement protocol')],
      [t('Thu thập dữ liệu','Collect data'),'','',t('Bảng số liệu','Data table')],
      [analysis,'','',t('Đồ thị và diễn giải','Graph and interpretation')],
      [t('Báo cáo','Report'),'','',t('Bản thảo và nguồn trích dẫn','Draft and references')])
  ];
}
