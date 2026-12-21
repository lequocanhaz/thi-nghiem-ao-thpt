import {precisionEntries} from './precision-entries.js?v=198';
import {heatEntries} from './heat-entries.js?v=156';
import {i18n,dictionaries} from './i18n.js?v=54';
import {mountLanguagePill} from './language-pill.js?v=65';
import {experiments} from './experiments.js?v=59';
import {englishStudy,englishParameter,englishTopic} from './english-study.js?v=56';
import {messagePairs} from './locales/messages.js?v=54';
import {physicsGlossary} from './locales/glossary.js?v=54';

const translations=new Map();
function pair(vi,en){if(vi&&en&&vi!==en)translations.set(vi,en);}
for(const {name,intro} of Object.values(heatEntries)){pair(...name);pair(...intro)}
for(const e of Object.values(precisionEntries))for(const field of ['name','intro','goal','limit','sample','theory'])if(e[field])pair(...e[field]);
pair('Tất cả','All');
pair('Bài gợi ý','Try this first');
pair('Thấu kính','Lens');
pair('Tìm thí nghiệm','Find an experiment');
pair('Tìm tên bài, dụng cụ…','Find an experiment or tool…');
pair('Lọc theo lớp','Filter by grade');
pair('Vật lí THPT','High school physics');
pair('Bắt đầu khảo sát','Start exploring');
pair('Tiếp tục bài gần nhất','Continue last experiment');
pair('Tiến độ ↗','Progress ↗');
pair('Xem sổ tiến độ','View progress');
pair('Xem banner toàn màn hình','View banner in full screen');
for(const e of experiments)pair('Lớp '+e.grade+' · '+e.topic,'Grade '+e.grade+' · '+englishTopic(e.topic));
pair('Tìm theo tên bài, hiện tượng hoặc dụng cụ.','Search by experiment, phenomenon or equipment.');
for(const group of Object.values(messagePairs))for(const [vi,en] of Object.values(group))pair(vi,en);
for(const term of physicsGlossary)pair(term.vi,term.en);
for(const id of Object.keys(dictionaries['vi-VN'].experiments)){
 const vi=dictionaries['vi-VN'].experiments[id];
 const en=dictionaries['en-US'].experiments[id];
 pair(vi.title,en.title);pair(vi.shortTitle,en.shortTitle);
}
for(const e of experiments){const guide=englishStudy(e);if(!translations.has(e.topic))pair(e.topic,englishTopic(e.topic));pair(e.description,guide.explanation);pair(e.description.split(/(?<=[.!?])\s/)[0],guide.explanation);if(e.subtitle)pair(e.subtitle,guide.investigation);(e.params||[]).forEach((p,i)=>pair(p.label,englishParameter(p,i)));}
for(const [vi,en] of [
 ['Thêm bộ lọc','More filters'],['Mức độ','Level'],
 ['Tìm định luật Ohm, điện trường, con lắc…','Find Ohm’s law, electric fields, pendulums…'],
 ['Giới thiệu','About'],['Danh mục đầy đủ','Full catalog'],
 ['Không tải được ảnh mô hình.','The model preview could not be loaded.'],['Thử lại ảnh','Retry image'],
 ['Thí nghiệm','Experiments'],['Vật Lí','Physics'],['Vật lí','Physics'],['Thư viện thí nghiệm','Experiment library'],
 ['Vật lí 10','Physics 10'],['Vật lí 11','Physics 11'],['Vật lí 12','Physics 12'],
 ['Bìa Vật lí 10','Physics 10 book cover'],['Bìa Vật lí 11','Physics 11 book cover'],['Bìa Vật lí 12','Physics 12 book cover'],
 ['Kết nối tri thức','Connecting Knowledge'],['Đọc sách','Read textbook'],
 ['Xem tất cả ↗','View all ↗'],['Sách giáo khoa','Textbooks'],
 ['Môn học','Subject'],['Bộ sách','Textbook series'],['Xóa từ khóa','Clear search'],
 ['Phím tắt tìm kiếm','Search shortcut'],['Trang thí nghiệm','Experiment pages'],
 ['Lựa chọn nhanh','Quick navigation'],['Mở nhanh thí nghiệm','Open featured experiments'],
 ['Thư viện thí nghiệm ','Experiment library '],['Chọn thí nghiệm','Choose experiment'],
 ['Mở thí nghiệm','Open experiment'],['Xem trước','Preview'],['Chọn lớp học','Choose a grade'],
 ['Tất cả chủ đề','All topics'],['Mọi lớp','All grades'],['Mở rộng','Advanced'],['Nền tảng','Core'],
 ['Nền tảng THPT','High school core'],['Thí nghiệm gợi ý','Featured experiments'],
 ['Bài gần nhất','Recently viewed'],['Gần đây','Recent'],['Đã lưu','Saved'],
 ['Mục tiêu thí nghiệm','Experiment objectives'],['Các bước thực hiện','Procedure'],
 ['Kiến thức cần chuẩn bị','Prerequisites'],['Hiểu hiện tượng','Understand the phenomenon'],
 ['Thiết kế khảo sát','Plan an investigation'],['Biến khảo sát chính','Independent variable'],
 ['Ghi rõ các đại lượng giữ cố định','Controlled variables'],
 ['Đến biến khảo sát','Go to investigation variable'],['Điểm dễ nhầm','Common misconception'],
 ['Tự kiểm tra và vận dụng','Check your understanding'],['Đối chiếu lời giải','Check the solution'],
 ['Điều kiện mô hình','Model assumptions'],['Nguồn đối chiếu','References'],
 ['Quan hệ khảo sát','Investigated relationship'],['Ghi kết quả','Record results'],
 ['Thông số thí nghiệm','Experiment parameters'],['Tự điều chỉnh','Custom'],
 ['Mẫu thiết lập','Preset'],['Hiển thị','Display'],['Nhãn trong mô hình','Model labels'],
 ['Điểm kéo thông số','Parameter handles'],['Đường sức','Field lines'],
 ['Vectơ thành phần','Component vectors'],['Vectơ tổng','Resultant vector'],
 ['Đường nối','Connecting lines'],['Hình bình hành','Parallelogram'],
 ['Lưới tọa độ','Coordinate grid'],['Quan hệ đại lượng','Relationship between quantities'],
 ['Trạng thái đã ghi','Recorded states'],['Quét tham số','Parameter sweep'],
 ['Giọng tiếng Việt','Voice'],['Giọng đọc tiếng Việt','Speech voices'],['Tốc độ đọc','Speech rate'],
 ['Cài đặt','Settings'],['Nghe thử','Preview voice'],['Làm mới giọng','Refresh voices'],
 ['Dừng đọc','Stop speaking'],['Xong','Done'],['Đang chạy','Running'],['Sẵn sàng','Ready'],
 ['Đã kết thúc','Finished'],['Ngoài miền mô hình','Outside model domain'],
 ['Ghi điểm','Record point'],['Đồ thị','Graph'],['Bảng số liệu','Data table'],
 ['Số liệu','Measurements'],['Thuyết minh','Narration'],
 ['Chế độ tập trung','Focus mode'],['Trở về thư viện','Back to library'],
 ['Mô hình','Model'],['Nhiệm vụ','Tasks'],['Lí thuyết','Theory'],
 ['Bật hoặc tắt lưới của hệ trục','Toggle coordinate grid'],
 ['Đặt lại mô hình','Reset model'],['Chế độ trình chiếu','Presentation mode'],
 ['Tất cả bộ sách','All textbook series'],['Tất cả môn học','All subjects'],
 ['Tất cả mạch kiến thức','All curriculum topics'],
 ['Theo lộ trình','Curriculum order'],['Theo lớp','By grade'],
 ['Mọi mức độ','All levels'],['Tìm hiện tượng, dụng cụ, chủ đề…','Find an experiment, device, or topic…'],
 ['Ghi một trạng thái để bắt đầu đối chiếu','Record a state to start comparing'],
 ['Nghe thuyết minh mô hình','Listen to model narration'],
 ['Nghe gợi ý','Listen to a hint'],['Nghe mô tả','Listen to description'],
 ['Lưu tự động trên thiết bị','Saved automatically on this device'],
 ['Thư viện','Library'],['Tiến độ','Progress'],['Tổng quan','Overview'],
 ['Phân tích','Analysis'],['Đọc bài học và tự kiểm tra','Read and self-check']
])pair(vi,en);

// Navigation, simulation panels, measurement workflows and accessibility labels.
for(const [vi,en] of [
 ['Đang mở không gian…','Opening the simulation…'],['Con lắc','Pendulum'],['Mạch điện','Electric circuit'],
 ['Lăng kính','Prism'],['Xem tất cả','View all'],['Chủ đề SGK','Textbook topic'],
 ['Sắp xếp','Sort'],['Tên A → Z','Name A → Z'],['Bỏ lọc','Clear filters'],
 ['3D · Tương tác','3D · Interactive'],['Đã khảo sát','Completed'],
 ['Đổi thí nghiệm','Change experiment'],['Phiên','Session'],
 ['Tải bản sao phiên','Download session backup'],['Mở phiên từ tệp','Open session file'],
 ['Khám phá','Explore'],['Phân tích','Analysis'],['Trình chiếu','Present'],
 ['Thông số','Parameters'],['Dữ liệu & ghi chép','Data and notes'],
 ['Dữ liệu','Data'],['Tùy chọn bố cục','Layout options'],['Hướng dẫn & giọng đọc','Help and speech'],
 ['Khôi phục bố cục','Restore layout'],['Nghe hướng dẫn','Listen to instructions'],
 ['Thoát trình chiếu','Exit presentation'],['Công cụ','Tools'],['Trục','Axes'],['Lưới','Grid'],
 ['Đồ họa nhẹ','Simplified graphics'],['Đang dựng mô hình…','Rendering model…'],
 ['Hướng dẫn thí nghiệm','Experiment guide'],['Bài học','Lesson'],
 ['Bật tương tác 3D','Enable 3D interaction'],
 ['Kéo nền để xoay · Kéo điểm màu để điều chỉnh','Drag to rotate · Drag handles to adjust'],
 ['Không gian ×10','Workspace ×10'],['Vừa mô hình','Fit model'],
 ['Biến tương tác','Interactive parameter'],['Nhập số','Enter value'],['Nhập số ↗','Enter value ↗'],['Thiết lập','Settings'],
 ['Phát tia','Trace rays'],['Minh họa chậm','Slow illustration'],
 ['Thông số điều chỉnh trực tiếp','Direct manipulation parameter'],['Mở ô nhập số của biến tương tác','Open numeric input for the interactive parameter'],['Thời điểm thí nghiệm','Experiment time'],
 ['Đọc số đo','Read measurements'],['Nghe âm','Play sound'],['Giọng đọc','Speech voice'],
 ['Thí nghiệm trước','Previous experiment'],['Thí nghiệm tiếp theo','Next experiment'],
 ['CÂU HỎI KHẢO SÁT','INVESTIGATION QUESTION'],['Giả thuyết của bạn','Your hypothesis'],
 ['Tự đánh dấu bước đã làm · lưu trên thiết bị này','Mark your completed steps · saved on this device'],
 ['Thử một thiết lập','Try a configuration'],['Viết giải thích','Write an explanation'],
 ['Chưa tải được mô hình','Unable to load the model'],
 ['Thông số và bảng đo vẫn được giữ.','Parameters and measurements were preserved.'],
 ['Đang tải công cụ 3D:','Loading 3D tools:'],['Thử lại 3D','Retry 3D'],
 ['Chi tiết','Details'],['Chọn bài để điều chỉnh và xem số liệu.','Choose an experiment to edit inputs and view data.'],
 ['Xem tất cả thí nghiệm','View all experiments'],['Khoảng thanh trượt','Slider range'],
 ['Áp dụng khoảng','Apply range'],['Toàn miền','Full domain'],
 ['Khung 3D đang bị gián đoạn. Bạn vẫn có thể điều chỉnh, xem đồ thị và ghi số liệu.','3D rendering was interrupted. You can still adjust inputs, inspect graphs and record measurements.'],
 ['A đã lưu ↔ B hiện tại','Saved A ↔ Current B'],['Về A','Restore A'],['Đổi A/B','Swap A/B'],
 ['Bảng trạng thái','State table'],['Các trạng thái đã ghi của','Recorded states for'],
 ['Nhấn Ghi điểm để lưu số liệu đang quan sát.','Press Record to save the current reading.'],
 ['Tải phiên','Download session'],['Mở phiên','Open session'],
 ['Từ dữ liệu đến kết luận','From data to conclusions'],['Nhận xét của bạn','Your interpretation'],
 ['Tải ghi chép','Download notes'],['Khớp mô hình','Fit model'],
 ['Dạng quan hệ','Relationship type'],['Khôi phục bảng vừa xóa','Restore deleted table'],
 ['Chưa có số liệu.','No measurements recorded.'],
 ['Ghi điểm đầu tiên','Record the first point'],['Hiệu ứng giao diện','Interface effects'],
 ['Chất lượng 3D','3D quality'],['Cao · bóng đổ mịn','High · smooth shadows'],
 ['Nhẹ · tiết kiệm máy','Light · reduced resource usage'],['Cỡ chữ','Text size'],
 ['Rất lớn','Extra large'],['Nguồn học liệu','Learning resources'],
 ['Nguồn giọng đọc tiếng Việt','Vietnamese speech sources'],
 ['Giáo trình & tài liệu quốc tế','International textbooks and readings'],
 ['Nguồn theo thí nghiệm','Sources by experiment'],['Biến quét','Sweep variable'],
 ['Số trạng thái','Number of states'],['Giữ cố định:','Hold constant:'],
 ['Thu số liệu','Collect data'],['Bắt đầu với chuyển động thẳng đều','Start with uniform linear motion'],
 ['Sao chép đường dẫn','Copy link'],['Tải thông tin lỗi','Download diagnostics'],
 ['Câu hỏi của bạn','Your question'],['Tối đa 2 ảnh/lượt','Up to 2 images per message'],
 ['Bạn muốn khám phá điều gì?','What would you like to explore?'],
 ['Gửi câu hỏi, ảnh bài tập hoặc đồ thị.','Ask a question, or send a problem or graph image.'],
 ['Gửi ↑','Send ↑'],['Dừng','Stop'],['Gần đây','Recently viewed'],
 ['Lớp','Grade'],['Toàn màn hình','Fullscreen'],['Nghe thuyết minh mô hình','Listen to the simulation narration'],
 ['Một trang','One page'],['Hai trang','Two pages'],
 ['Chưa có thí nghiệm đã lưu','No saved experiments'],
 ['Chưa tìm thấy thí nghiệm phù hợp','No matching experiments'],
 ['Những bài bạn mở sẽ xuất hiện ở đây.','Previously opened experiments will appear here.'],
 ['Bấm ngôi sao trên một thí nghiệm để lưu vào đây.','Select the star on an experiment to save it here.'],
 ['Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.','Try a shorter search or fewer filters.'],
 ['Số liệu được tính từ mô hình. Các giả định nằm trong tab Mô hình.','Readouts are calculated by the model. See its assumptions under the Model tab.']
])pair(vi,en);

// Explicit optical terminology replaces context-free “Variable”/ambiguous symbol fallbacks.
for(const [vi,en] of [
 ['Góc tới','Angle of incidence'],['Chiết suất bản','Slab refractive index'],['Bề dày bản','Slab thickness'],['Độ lệch ngang','Lateral displacement'],['Góc trong bản','Angle inside slab'],['Góc ló','Angle of emergence'],
 ['Độ sâu thật','Real depth'],['Chiết suất chất lỏng','Liquid refractive index'],['Độ sâu biểu kiến','Apparent depth'],['Độ nâng ảnh','Apparent rise'],['Độ sâu thật / biểu kiến','Real / apparent depth'],
 ['Chiết suất môi trường 2','Second medium refractive index'],['Chiết suất môi trường 1','First medium refractive index'],['Góc Brewster',"Brewster's angle"],['Góc khúc xạ','Angle of refraction'],['Tổng hai góc','Sum of angles'],
 ['Góc xoay gương','Mirror rotation'],['Độ quay tia phản xạ','Reflected-ray rotation'],['Độ quay pháp tuyến','Normal rotation'],['Tỉ số hai góc','Angle ratio'],
 ['Chiết suất lõi','Core refractive index'],['Chiết suất vỏ','Cladding refractive index'],['Khẩu độ số NA','Numerical aperture NA'],['Góc nhận cực đại','Maximum acceptance angle'],['Góc giới hạn lõi–vỏ','Core–cladding critical angle'],
 ['Tiêu cự','Focal length'],['Độ tụ','Optical power'],['Tia song song hội tụ','Parallel rays converge'],['Độ tụ kính 1','First lens power'],['Độ tụ kính 2','Second lens power'],['Độ tụ hệ','Combined power'],['Tiêu cự hệ','Combined focal length'],['Hội tụ: 1; phân kì: −1','Converging: 1; diverging: −1'],
 ['Tiêu cự kính','Lens focal length'],['Bội giác','Angular magnification'],['Khoảng vật–kính','Object–lens distance'],['Tiêu cự vật kính','Objective focal length'],['Tiêu cự thị kính','Eyepiece focal length'],['Bội giác góc có dấu','Signed angular magnification'],['Chiều dài ống','Tube length'],['Tỉ số tiêu cự','Focal-length ratio'],
 ['Độ dài quang học','Optical interval'],['Bội giác góc','Angular magnification'],['Phóng đại của vật kính','Objective linear magnification'],['Bội giác thị kính','Eyepiece angular magnification'],
 ['Khoảng cách vật','Object distance'],['Khoảng cách ảnh','Image distance'],['Khoảng cách màn','Screen distance'],['Chiều cao vật','Object height'],['Chiều cao ảnh','Image height'],['Chiều cao ảnh có dấu','Signed image height'],['Độ phóng đại','Linear magnification'],['Tỉ số khoảng cách','Distance ratio'],['Nửa khoảng cách hai điện tích','Half charge separation']
])pair(vi,en);

// Shared quantity names must not inherit one experiment's parameter unit.
// Each measurement/parameter renders its own catalog unit beside the value.
pair('Chỉnh góc nghiêng, khảo sát ma sát và đo gia tốc bằng hai cổng quang.','Tilt the track, explore friction and measure acceleration using two photogates.');
pair('Vật xuất phát từ nghỉ ở vạch 12 cm. Vật trượt khi tan α > μₛ. Bỏ qua sức cản không khí.','The block starts at rest at 12 cm. It slides if tan α > μₛ. Air drag is neglected.');
pair('Lắp máy ép, nạp dầu và so sánh lực với hành trình của hai pít-tông.','Assemble the press, fill it with oil and compare the forces and travel of both pistons.');
pair('Treo từng quả cân ở hai bên, đổi vị trí và so sánh moment lực để tìm điểm cân bằng.','Hang weights one at a time, move them and compare the moments to balance the lever.');
pair('Trượt vòng, kéo lực kế và đo moment lực theo góc kéo và khoảng cách đến trục.','Slide the ring, pull the spring scale and measure how torque varies with angle and distance from the pivot.');
pair('Lắp hai ròng rọc, chỉnh lực cân bằng và đo hợp lực bằng cảm biến.','Fit two pulleys, balance the ring and measure the resultant with a force sensor.');
pair('Lắp lực kế và hai cảm biến, kéo đổi hướng để đo các thành phần lực theo X và Y.','Mount the spring scale and two sensors, then drag the scale to measure the X and Y components.');
pair('Lắp bàn quay, đo chu kì và so sánh hướng vận tốc với lực hướng tâm.','Assemble the turntable, measure the period and compare the directions of velocity and centripetal force.');
pair('Ròng rọc cố định và ròng rọc động','Fixed and movable pulleys');
pair('Ròng rọc cố định và động','Fixed and movable pulleys');
pair('Lắp hai kiểu ròng rọc, kéo lực kế và so sánh lực, quãng đường kéo dây và công.','Assemble both pulleys, pull the gauge and compare force, rope travel and work.');
pair('Kéo đều, dây nhẹ và không dãn. Chỉ tính khối lượng M của ròng rọc đi lên cùng tải.','Pull steadily with a light, inextensible rope. Count the pulley mass only when it rises with the load.');
pair('Con lắc lò xo','Spring–mass oscillator');
pair('Lắp bộ nằm ngang hoặc thẳng đứng và đo chu kì bằng cổng quang.','Assemble the horizontal or vertical kit and measure the period with a photogate.');
pair('Mô hình','Model');pair('Thời gian & tùy chọn','Time and options');pair('Liên hệ','Linked view');pair('Vận tốc','Velocity');pair('Gia tốc','Acceleration');pair('Li độ','Displacement');

// Coordinate orientation guidance is interface copy, never a metric ruler.
pair('Trục định hướng · không dùng để đọc số đo','Orientation axes · not for taking measurements');
pair('Trục định hướng của hình minh họa; không dùng chiều dài trên hình để đọc số đo.','Illustration orientation axes; do not use lengths on the illustration to take measurements.');

export const getLocale=()=>i18n.getLocale();
export const englishTitle=id=>precisionEntries[id]?.name?.[1]||(id==='pulley'?'Fixed and movable pulleys':id==='spring_period'?'Spring–mass oscillator':id==='vaporization'?heatEntries.vaporization.name[1]:dictionaries['en-US'].experiments[id]?.shortTitle||id);
export function translateShort(source){
 if(typeof source!=='string')return source;
 const value=source.trim();
 if(translations.has(value))return source.replace(value,translations.get(value));
 if(/^Xem sổ tiến độ, \d+ bài đã khảo sát$/.test(value))return 'View progress, completed '+value.match(/\d+/)[0];
 if(/^Lớp (10|11|12)$/.test(value))return source.replace(value,'Grade '+value.slice(4));
 if(/^Lớp (10|11|12) · Mở rộng$/.test(value))return source.replace(value,'Grade '+value.slice(4,6)+' · Advanced');
 if(/^\d+ thí nghiệm(?: · \d+–\d+)?$/.test(value))return source.replace(value,value.replace('thí nghiệm','experiments'));
 if(/^← Thư viện$/.test(value))return source.replace(value,'← Library');
 return source;
}
const originals=new WeakMap();
let observer;
let scheduled=false;
const rootSelectors=['.header','#main','#dialog','#aiAssistant','#toast','footer'];
const blocked='script,style,noscript,textarea,code,pre,svg,canvas,.math-tex,.ai-messages,.ai-compose,.lesson-content p,.lesson-content li,.lesson-content dd,.lesson-content .lesson-scope,.notes-area,.source-cards p';
function eligible(element){
 return !!element&&!element.closest(blocked);
}
// Only the homepage headline uses this reordered English phrase.
const bannerSegments=new Map([['HỆ THỐNG THÍ NGHIỆM','VIRTUAL PHYSICS'],['VẬT LÍ ẢO','EXPERIMENT SYSTEM']]);
export function translateBannerHeading(source){
 const value=String(source).trim();
 return bannerSegments.has(value)?String(source).replace(value,bannerSegments.get(value)):translateShort(source);
}
function translateText(node,english){
 if(!eligible(node.parentElement))return;
 const current=node.nodeValue||'';
 const saved=originals.get(node);
 const source=saved&&current===saved.output?saved.source:current;
 let result=source;
 if(english){
  if(node.parentElement?.closest('#bannerTitle'))result=translateBannerHeading(source);
  else if(source.trim()&&node.parentElement?.matches('.topic-chips [data-topic]:not([data-topic="all"]),.card-topic'))result=englishTopic(source.trim());
  else result=translateShort(source);
 }
 if(result!==current)node.nodeValue=result;
 if(english&&result!==source)originals.set(node,{source,output:result});
 else originals.delete(node);
}
function translateElement(element,english){
 if(!element||element.nodeType!==1)return;
 if(!eligible(element))return;
 for(const attr of ['aria-label','title','placeholder','alt',...(element.tagName==='OPTGROUP'?['label']:[])]){
  if(!element.hasAttribute(attr))continue;
  const name='data-quanh-original-'+attr;
  const source=element.getAttribute(name)||element.getAttribute(attr);
  if(english){
   const value=translateShort(source);
   if(value!==source){element.setAttribute(name,source);element.setAttribute(attr,value);}
  }else if(element.hasAttribute(name)){
   element.setAttribute(attr,element.getAttribute(name));element.removeAttribute(name);
  }
 }
}
function visit(container,english){
 if(!container)return;
 const walker=document.createTreeWalker(container,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
 if(container.nodeType===1)translateElement(container,english);
 while(walker.nextNode()){
  const node=walker.currentNode;
  if(node.nodeType===3)translateText(node,english);
  else translateElement(node,english);
 }
}
function syncLocalePage(){
 const english=getLocale()==='en-US';
 document.documentElement.lang=english?'en-US':'vi';
 const labId=(location.hash.match(/^#lab\/([^?]+)/)||[])[1];const current=experiments.find(e=>e.id===labId);document.title=english?(current?englishStudy(current).title+' · Quanh Lab':'Quanh Lab · Experiment library'):(current?current.shortTitle+' · Quanh Lab':'Quanh Lab · Thư viện thí nghiệm');
 const description=document.querySelector('meta[name="description"]');if(description)description.content=current?(english?englishStudy(current).explanation:current.description):(english?'Explore high-school physics experiments, adjust equipment and record measurements.':'Khám phá thí nghiệm Vật lí lớp 10–12, điều chỉnh dụng cụ và ghi số liệu.');
 const standalone=precisionEntries[labId]?.name;
 if(standalone)document.title=standalone[english?1:0]+' · Quanh Lab';
 const heat=heatEntries[labId];
 if(description&&precisionEntries[labId])description.content=precisionEntries[labId].intro[english?1:0];
 if(heat && !location.hash.includes('?measure=') && !location.hash.includes('?l3=')){
  document.title=heat.name[english?1:0]+' · Quanh Lab';
  if(description)description.content=heat.intro[english?1:0];
 }
 const lab=document.querySelector('.lab:not(.lab-interactive)');
 let guidance=lab?.querySelector('.language-guidance');
 if(!english){guidance?.remove();return;}
 if(lab&&!guidance){
  guidance=document.createElement('p');
  guidance.className='language-guidance';
  guidance.setAttribute('lang','en-US');
  guidance.textContent='English study guides are provided for the entire library. These are original model-based explanations, not certified line-by-line translations of the Vietnamese lesson texts.';
  const heading=lab.querySelector('.lab-heading');
  heading?.insertAdjacentElement('afterend',guidance);
 }
}
function localizeAll(){
 syncLocalePage();
 const english=getLocale()==='en-US';
 for(const selector of rootSelectors)visit(document.querySelector(selector),english);
}
// Simulation readouts change often. Translate only changed subtrees rather than
// walking every control, card, lesson and chat panel on each animation update.
const pendingTranslations=new Set();
function observeUpdates(){
 observer?.disconnect();pendingTranslations.clear();
 if(getLocale()!=='en-US')return;
 observer=new MutationObserver(mutations=>{
  for(const mutation of mutations){
   if(mutation.type==='characterData'){
    const saved=originals.get(mutation.target);
    if(saved&&mutation.target.nodeValue===saved.output)continue;
    if(eligible(mutation.target.parentElement))pendingTranslations.add(mutation.target);
   }else{
    for(const node of mutation.addedNodes)if(node.nodeType===1?eligible(node):eligible(node.parentElement))pendingTranslations.add(node);
   }
  }
  if(scheduled||!pendingTranslations.size)return;
  scheduled=true;
  requestAnimationFrame(()=>{
   scheduled=false;
   if(getLocale()!=='en-US'){pendingTranslations.clear();return;}
   const nodes=[...pendingTranslations];pendingTranslations.clear();
   for(const node of nodes){
    if(!node.isConnected||nodes.some(parent=>parent!==node&&parent.nodeType===1&&parent.contains(node)))continue;
    if(node.nodeType===3)translateText(node,true);
    else if(node.nodeType===1)visit(node,true);
   }
   syncLocalePage();
  });
 });
 for(const selector of rootSelectors){const target=document.querySelector(selector);if(target)observer.observe(target,{subtree:true,childList:true,characterData:true});}
}
export function installLanguageUI(){
 const nav=document.querySelector('.header nav');
 if(!nav)return;
 mountLanguagePill(nav,{
  id:'quanhLanguage',
  before:nav.querySelector('[data-action="settings"]'),
  onChange(locale){
   document.documentElement.lang=locale;
   document.dispatchEvent(new CustomEvent('quanh-locale-change',{detail:{locale}}));
   localizeAll();
   observeUpdates();
  }
 });
 if(!document.getElementById('qlLanguageGuidanceStyles')){
  const style=document.createElement('style');
  style.id='qlLanguageGuidanceStyles';
  style.textContent='.language-guidance{margin:.4rem 1.25rem;padding:.45rem .7rem;border-left:3px solid #476b94;font-size:.82rem;line-height:1.4;color:inherit}';
  document.head.append(style);
 }
 localizeAll();
 observeUpdates();
}
