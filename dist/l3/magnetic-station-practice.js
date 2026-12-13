import {station} from './measurement-station.js?v=123';

const range=(min,max,step,value)=>({min,max,step,...(value===undefined?{}:{value})});
const magnetic=range(.01,2,.01),resistance=range(.1,50,.1),t=range(0,10,.01,1);
const poles=['Nam châm','Magnet'],probe=['Đầu dò Hall','Hall probe'];
const energize=['Đóng điện','Switch on'],spin=['Quay','Spin'],move=['Kéo thanh','Pull rod'];
// Only exact quarter-cycle crossings represent mathematical zeros.
// Do not discard genuinely small but nonzero measurements.
function quadrant(f,t){
  const x=4*f*t, n=Math.round(x);
  return Math.abs(x-n)<=1e-12?n%4:null;
}
const output=(key,label,unit)=>({key,label,unit});
const rig=(id,left,right,action,axis,labels,task,limit,settings={})=>station(id,{
  parts:{left,right},action,axis,leads:true,labels:labels.split('|'),task,limit,...settings
});
export const magneticPractice=rig('magnetic',poles,['Dây dẫn','Wire'],energize,'angle',
  'Field|Current|Wire length|Field angle|Signed force|Force magnitude',
  ['Xoay đoạn dây trong khe từ, đổi chiều dòng điện và đo lực từ. So sánh góc 0°, 90° và 180°.',
   'Rotate the wire in the gap and reverse the current. Compare the force at 0°, 90° and 180°.'],
  ['Đo lực trên đoạn dây thẳng nằm trọn trong từ trường đều.','A straight active wire segment lies entirely inside a uniform field.'],
  {convert:(_,s)=>s.angle===0||s.angle===180?{fy:0,force:0}:{},
   readouts:[output('fy','Lực từ có dấu','N'),output('force','Độ lớn lực','N')]});
export const inductionPractice=rig('induction',poles,['Cuộn quay','Rotor coil'],spin,'t',
  'Field|Turns|Area per turn|Frequency|Resistance|Time|Induced emf|Flux per turn|Current|Peak emf',
  ['Gắn cuộn quay, nối tải và đổi thời điểm lấy mẫu. So thời điểm cực đại của từ thông với suất điện động.',
   'Fit the coil and load. Move the sampling time and compare the flux peak with the emf peak.'],
  ['Cuộn quay đều. Lúc đầu pháp tuyến song song với từ trường.','Constant rotation. The coil normal starts parallel to the field.'],
  {convert:(_,s)=>{
     const phase=quadrant(s.f,s.t);
     return phase===null?{}:phase%2?{flux:0}:{emf:0,i:0};
   },scale:{t:range(0,2,.01,.25),f:range(.1,5,.1)},readouts:[output('emf','Suất điện động','V'),output('flux','Từ thông mỗi vòng','Wb'),output('i','Dòng điện','A'),output('emax','Biên độ','V')]});
export const wire_pairPractice=rig('wire_pair',['Dây thứ nhất','First wire'],['Dây thứ hai','Second wire'],energize,'distance',
  'Current 1|Current 2|Separation|Force per metre|Field at wire 2|Attract +1, repel −1',
  ['Đặt hai dây song song. Đổi khoảng cách và đảo dòng một dây để phân biệt lực hút và lực đẩy.',
   'Space the parallel wires. Reverse one current to distinguish attraction from repulsion.'],
  ['Hai dây dài. Quy ước lực hút dương, đẩy âm.','Long wires. Positive force denotes attraction.'],
  {scale:{current1:range(-10,10,.5),current2:range(-10,10,.5),distance:range(.01,.2,.005)}});
export const ampere_loopPractice=rig('ampere_loop',['Dây trục','Axial wire'],probe,['Quét vòng','Trace loop'],'radius',
  'Path radius|Enclosed current|Circulation|Field|Circumference',
  ['Quét đầu dò theo vòng tròn quanh dây. Đổi bán kính và so tích B với chu vi ở cùng dòng điện.',
   'Trace the field around the wire. Vary the radius and compare field times circumference at fixed current.'],
  ['Dây thẳng dài đi qua tâm, vuông góc với mặt vòng.','A long straight wire passes normally through the centre.'],
  {scale:{radius:range(.01,.3,.01),current:range(0,10,.5)}});
export const hall_voltagePractice=rig('hall_voltage',['Bản Hall','Hall plate'],poles,energize,'magnetic',
  'Signed field|Current|Carrier density|Carrier type 0 negative, 1 positive|Hall voltage|Hall coefficient|Carrier sign',
  ['Đặt bản Hall trong từ trường và nối hai cực đo ngang. Đảo từ trường hoặc đổi loại hạt tải rồi so dấu điện áp.',
   'Place the Hall plate and connect its transverse leads. Reverse the field or change carrier type and compare signs.'],
  ['Bản dày 1 mm. Một loại hạt tải, dòng dọc chiều +x.','A 1 mm plate with one carrier species. Conventional current along +x.']);
export const sliding_rodPractice=rig('sliding_rod',['Thanh trượt','Sliding rod'],['Điện trở','Load'],move,'speed',
  'Rod velocity|Field|Length|Resistance|Motional emf|Current|Magnetic force',
  ['Khép mạch qua hai ray rồi kéo thanh. Đổi chiều kéo và kiểm tra chiều dòng, lực cản.',
   'Close the rails through a load and pull the rod. Reverse motion and compare current and drag.'],
  ['Thanh chạy đều, từ trường vuông góc mặt ray. Bỏ qua tự cảm.','Constant velocity perpendicular to the field. Self-induction neglected.'],
  {scale:{speed:range(-5,5,.1),magnetic,length:range(.1,1,.01),resistance}});
export const magnetic_brakingPractice=rig('magnetic_braking',['Thanh dẫn','Conductor'],['Tải hãm','Brake load'],['Thả thanh','Release'],'t',
  'Field|Rod mass|Resistance|Time|Speed|Heat|Distance',
  ['Thả thanh rồi thay đổi thời gian ghi. Kiểm tra phần động năng mất đi có bằng nhiệt tỏa ra hay không.',
   'Release the rod and sample at different times. Compare lost kinetic energy with the heat released.'],
  ['Thanh dài 0,5 m, tốc độ đầu 3 m/s, không ma sát cơ.','Rod length 0.5 m, starting speed 3 m/s, no mechanical friction.'],
  {scale:{magnetic,mass:range(.1,2,.01),resistance,t}});
export const coil_entering_fieldPractice=rig('coil_entering_field',['Khung dây','Wire loop'],poles,['Đưa khung','Move loop'],'t',
  'Field|Turns|Resistance|Time|Induced emf|Flux linkage|Current',
  ['Kéo khung qua vùng từ trường. So số chỉ khi đi vào, nằm trọn trong vùng và đi ra.',
   'Move the loop across a field. Compare entrance, full immersion and exit.'],
  ['Khung 0,8 × 1 m, vùng từ rộng 2 m. Tốc độ 1 m/s. Tránh lấy mẫu đúng tại mép lí tưởng.',
   'A 0.8 × 1 m loop moves at 1 m/s across a 2 m field. Avoid the ideal discontinuities.'],
  {scale:{magnetic,resistance,t:range(0,4,.01,.6)},
   guard:s=>[.2,1,2.2,3].includes(s.t)?['Khung đúng mép, đạo hàm từ thông không xác định. Dời thời điểm đo.',
    'Flux has no derivative at this edge. Shift the sampling time.']:null});
export const mutual_inductionPractice=rig('mutual_induction',['Sơ cấp','Primary'],['Thứ cấp','Secondary'],['Kích cuộn','Excite'],'coupling',
  'Coupling|Frequency|Inductance|Time|Secondary emf|Primary current|Mutual inductance',
  ['Đặt hai cuộn gần nhau, cấp dòng xoay chiều rồi thay hệ số ghép. So dòng sơ cấp và suất điện động thứ cấp.',
   'Bring the coils together and drive the primary. Vary coupling and compare primary current and secondary emf.'],
  ['Hai cuộn cùng độ tự cảm, biên độ dòng 1 A. Vôn kế lí tưởng ở thứ cấp.','Equal inductances, 1 A peak current and an ideal open-circuit voltmeter.'],
  {convert:(_,s)=>{
     const phase=quadrant(s.frequency,s.t);
     return phase===null?{}:phase%2?{emf:0}:{current:0};
   },scale:{frequency:range(.1,5,.1),inductance:range(.01,1,.01),t:range(0,2,.01,.5)}});
export const faraday_diskPractice=rig('faraday_disk',['Đĩa đồng','Copper disk'],['Chổi quét','Brushes'],spin,'omega',
  'Angular speed|Disk radius|Field|Time|Rim voltage|Load current|Braking torque',
  ['Gắn chổi vào trục và mép đĩa, quay đĩa rồi thay tốc độ. So hiệu điện thế và mômen cản.',
   'Fit the axle and rim brushes. Vary angular speed and compare the voltage and braking torque.'],
  ['Tiếp xúc lí tưởng, tải 10 Ω. Tốc độ góc không đổi.','Ideal contacts, 10 Ω load and constant angular speed.'],
  {scale:{omega:range(1,200,1),radius:range(.05,.4,.01),magnetic,t:range(0,1,.01,.1)}});
