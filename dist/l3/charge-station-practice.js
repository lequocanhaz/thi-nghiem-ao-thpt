import {station} from './measurement-station.js?v=123';
const sweep=(min,max,step)=>({min,max,step});
const charge=sweep(-5,5,.1),voltage=sweep(1,24,.5);
const sleeve=['Vỏ ngoài','Outer shell'],meter=['Đầu dò','Probe'],plate=['Bản dương','Positive plate'];
const energize=['Đóng điện','Energize'];
export const connected_spheresPractice=station('connected_spheres',{
  axis:'radius1',parts:{left:['Cầu 1','Sphere 1'],right:['Cầu 2','Sphere 2']},leads:true,action:['Nối cầu','Connect'],
  scale:{radius1:sweep(1,10,.5),radius2:sweep(1,10,.5),charge},
  labels:['Radius 1','Radius 2','Total charge','Charge 1','Charge 2','Common potential'],
  task:['Chọn bán kính, nối hai cầu và chờ cân bằng. Kiểm tra tổng điện tích và tỉ số q₁/q₂.',
    'Set the radii, connect the spheres and wait for equilibrium. Check total charge and q₁/q₂.'],
  limit:['Hai cầu cách xa nhau. Bỏ qua điện dung dây nối.','Wide separation and negligible wire capacitance.']});
export const conducting_shellPractice=station('conducting_shell',{
  axis:'distance',parts:{left:['Cầu rỗng','Hollow sphere'],right:meter},action:['Quét trường','Scan'],
  scale:{distance:sweep(.05,1,.01),central:charge,shell:charge},
  labels:['Radial distance','Centre charge','Shell charge','Radial field','Potential','Induced charge'],
  task:['Dời đầu dò qua khoang, lớp kim loại và miền ngoài. So sánh điện trường và điện thế tại mỗi điểm.',
    'Slide the probe across the cavity, the metal and the exterior. Compare field and potential.'],
  limit:['Vỏ đồng tâm từ 0,25 đến 0,50 m. Tại hai mặt lấy giới hạn từ phía kim loại.',
    'Concentric shell from 0.25 to 0.50 m. Surface readings use the metal-side limit.']});
export const coaxial_capacitorPractice=station('coaxial_capacitor',{
  axis:'outer',parts:{left:['Trụ trong','Inner cylinder'],right:['Ống ngoài','Outer tube']},leads:true,action:['Nạp tụ','Charge'],
  scale:{outer:sweep(1,10,.1),length:sweep(.2,2,.1),voltage},
  guard:s=>s.outer<=1?['Hai trụ chạm nhau. Tăng bán kính ngoài quá 1 cm.','Cylinders touch. Increase the outer radius above 1 cm.']:null,
  labels:['Outer radius','Overlap','Voltage','Capacitance','Mid-gap field','Stored energy'],
  task:['Lồng hai trụ và nối nguồn. Đổi bán kính ngoài, đo điện dung rồi thử thay chiều dài phần chồng nhau.',
    'Nest the electrodes and wire the source. Compare capacitance as outer radius and overlap change.'],
  limit:['Trụ trong bán kính 1 cm. Chân không, bỏ qua hiệu ứng đầu.','The inner radius is 1 cm. Vacuum gap, fringing neglected.']});
export const spherical_capacitorPractice=station('spherical_capacitor',{
  axis:'outer',parts:{left:['Cầu trong','Inner sphere'],right:sleeve},leads:true,action:['Nạp tụ','Charge'],
  scale:{outer:sweep(.05,.30,.005),inner:sweep(.01,.05,.005),voltage},
  guard:s=>s.inner>=s.outer?['Hai bản chạm nhau. Tăng khe giữa hai cầu.','The electrodes touch. Increase the gap.']:null,
  labels:['Outer radius','Inner radius','Voltage','Capacitance','Charge','Inner field'],
  task:['Lắp hai cầu đồng tâm, nối nguồn và đổi khe. Ghi điện dung và trường ngay bên ngoài mặt cầu trong.',
    'Mount the concentric electrodes and vary the gap. Record capacitance and field at the inner surface.'],
  limit:['Hai cầu trong chân không. Hình cắt để thấy bản trong.','Vacuum gap. A cutaway reveals the inner electrode.']});
export const uniform_fieldPractice=station('uniform_field',{
  axis:'field',parts:{left:plate,right:['Bản âm','Negative plate']},leads:true,action:['Thả hạt','Release'],
  scale:{field:sweep(0,1000,10),charge,mass:sweep(1,10,.1)},
  labels:['Field','Particle charge','Particle mass','Signed force','Acceleration','Work over 10 cm'],
  task:['Đặt hai bản rồi thả hạt. Đảo dấu điện tích và so hướng lực. Khảo sát công khi dịch chuyển 10 cm dọc chiều trường.',
    'Fit both plates and release the particle. Reverse its charge and compare force directions and work over 10 cm along the field.'],
  limit:['Điện trường đều, không xét trọng lực. Hình biểu diễn chiều gia tốc.','Uniform field, gravity neglected. Motion illustrates acceleration direction.']});
export const dipole_torquePractice=station('dipole_torque',{
  convert:(_,s)=>s.angle===90?{energy:0}:s.angle===0||s.angle===180?{torque:0}:{},
  axis:'angle',parts:{left:plate,right:['Bản âm','Negative plate']},leads:true,action:energize,
  scale:{moment:sweep(1,20,.5),field:sweep(10,1000,10),angle:sweep(0,180,1)},
  labels:['Dipole moment','Field','Angle','Torque magnitude','Potential energy','Net force'],
  task:['Xoay lưỡng cực giữa hai bản. Tìm góc có mômen lớn nhất và kiểm tra hợp lực ở từng góc.',
    'Rotate the dipole between the plates. Locate maximum torque and check the net force at each angle.'],
  limit:['Giữ trục ở góc đã đặt, đo độ lớn mômen.','Measure torque magnitude at a fixed angle.']});
export const electric_turningPractice=station('electric_turning',{
  axis:'speed',parts:{left:['Nguồn dương','Positive source'],right:['Giá thả hạt','Release stage']},action:['Thả hạt','Release'],
  scale:{speed:sweep(.1,3,.1),charge:sweep(.1,5,.1),initial:sweep(.1,1,.01)},
  labels:['Initial speed','Source charge','Start distance','Closest approach','Initial kinetic energy','Total energy'],
  task:['Đặt nguồn và giá thả. Tăng vận tốc ban đầu, tìm điểm gần nhất trước khi hạt đổi chiều.',
    'Fit the source and release stage. Increase approach speed and measure the turning distance.'],
  limit:['Hạt +1 nC, khối lượng 1 mg. Chuyển động hướng tâm, hình minh họa vị trí đầu và điểm quay.',
    'A 1 mg, +1 nC particle approaches radially. The display illustrates the start and turning positions.']});
export const charge_quantizationPractice=station('charge_quantization',{
  axis:'electrons',parts:{left:['Bộ cấp hạt','Injector'],right:['Điện kế','Electrometer']},action:['Chuyển hạt','Transfer'],
  labels:['Excess electrons','Net charge','Electron count','Elementary charge'],
  task:['Chuyển một số nguyên electron vào cốc thu. So sánh điện tích khi thêm đúng một electron.',
    'Transfer whole electrons to the collector. Compare charge after adding one electron.'],
  limit:['Các chấm minh họa dòng hạt. Đọc số electron trên bộ cấp.','Dots illustrate the transfer. Read the electron count on the injector.']});
export const driftPractice=station('drift',{
  axis:'current',parts:{left:['Nguồn dòng','Current source'],right:['Cảm biến','Sensor']},leads:true,action:energize,
  scale:{current:sweep(.1,10,.1),area:sweep(.2,5,.1)},
  labels:['Current','Wire area','Drift speed','Current density','Charge in 1 s'],
  task:['Kẹp hai đầu dây đồng và đóng điện. So tốc độ trôi khi đổi dòng điện hoặc tiết diện dây.',
    'Connect the copper specimen. Compare drift speeds when changing current or cross section.'],
  limit:['Mật độ hạt 8,5 × 10²⁸ m⁻³. Hình phóng đại chuyển động ngược dòng quy ước.',
    'Carrier density 8.5 × 10²⁸ m⁻³. Electron motion opposite conventional current is magnified.']});
