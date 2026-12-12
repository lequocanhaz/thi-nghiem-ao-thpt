import {station} from './measurement-station.js?v=120';

const magnet=['Nam châm','Magnet'],detector=['Màn đo','Detector'];
const action=['Thả hạt','Release'];
const magnetic={min:.01,max:.5,step:.005};
export const lorentzPractice=station('lorentz',{
  parts:{left:['Bộ thả hạt','Emitter'],right:magnet},action,axis:'charge',
  labels:['Charge','Mass','Initial speed','Field','Time','Orbit radius','Lorentz force','Speed'],
  scale:{t:{min:0,max:5,step:.01,value:2},charge:{min:-5,max:5,step:.1}},
  guard:s=>s.charge===0?['Hạt trung hòa đi thẳng, không có bán kính hữu hạn. Chọn điện tích khác 0.',
    'A neutral particle moves straight. Set a nonzero charge to measure a finite radius.']:null,
  convert:q=>({force:q.force*1e6}),
  task:['Thả hạt vuông góc với từ trường, đổi dấu điện tích để so chiều cong. Đo bán kính khi thay tốc độ.',
    'Release perpendicular to the field. Reverse the charge to compare curvature and vary speed to measure the radius.'],
  limit:['Không xét lực cản. Hình tự đổi tỉ lệ theo bán kính.','No drag. The view rescales to the orbit radius.']});
export const velocity_selectorPractice=station('velocity_selector',{
  parts:{left:['Cặp bản điện','Plate pair'],right:magnet},action:['Chọn tốc độ','Select'],axis:'speed',
  labels:['Proton speed','Electric field','Magnetic field','Selected speed','Transverse force','Balanced'],
  scale:{speed:{min:.05,max:5,step:.05},magnetic},
  task:['Đặt hai trường vuông góc. Dời thanh tốc độ đến khi vệt qua tâm khe. Kiểm tra lực ngang và tốc độ E/B.',
    'Cross the fields. Slide the speed until the trace centres on the slit. Check the transverse force and E/B.'],
  limit:['Vệt đánh dấu xu hướng lệch ban đầu của proton. Khi cân bằng, hai lực triệt tiêu.',
    'The trace shows the initial deflection of a proton. The two forces cancel at balance.']});
export const mass_spectrometerPractice=station('mass_spectrometer',{
  parts:{left:['Mẫu ion','Ion sample'],right:detector},action:['Tách ion','Separate'],axis:'massNumber',
  labels:['Mass number','Voltage','Field','Orbit radius','Trace spacing','Ion speed'],
  scale:{magnetic},
  task:['Gắn mẫu ion và màn thu. Thay khối lượng hoặc điện áp để đo khoảng cách hai vết sau nửa vòng.',
    'Fit the ion sample and screen. Vary mass or voltage and measure the separation after half a revolution.'],
  limit:['Hai ion điện tích +e có khối lượng A u và (A+1) u. Đọc độ tách bằng đồng hồ.',
    'Two singly charged positive ions have masses A u and (A+1) u. Read the separation on the meter.']});
export const cyclotronPractice=station('cyclotron',{
  parts:{left:['Điện cực D₁','Electrode D₁'],right:['Điện cực D₂','Electrode D₂']},action:['Cộng hưởng','Resonate'],axis:'magnetic',
  labels:['Field','Final radius','Gap voltage','Resonant frequency','Kinetic energy','Turns'],
  scale:{magnetic:{min:.01,max:2,step:.01},radius:{min:1,max:50,step:1}},
  guard:s=>s.magnetic*s.radius*.01*1.602176634e-19/1.672621924e-27>.1*299792458?
    ['Vượt 0,1c. Giảm bán kính hoặc từ trường để áp dụng mô hình cổ điển.',
      'Above 0.1c. Lower the field or radius to stay in the classical regime.']:null,
  task:['Đặt hai điện cực đối diện. Đổi B và bán kính cuối rồi so tần số cộng hưởng và động năng của proton.',
    'Face the electrodes across the gap. Compare resonance frequency and proton energy as field and exit radius change.'],
  limit:['Xấp xỉ phi tương đối tính. Hình thu gọn số vòng, số đo dùng năng lượng liên tục.',
    'Nonrelativistic approximation. The display abbreviates turns. Measurements use continuous energy gain.']});
export const magnetic_helixPractice=station('magnetic_helix',{
  parts:{left:['Bộ chỉnh góc','Angle mount'],right:detector},action,axis:'angle',
  labels:['Pitch angle','Speed','Field','Helix radius','Pitch','Period'],
  convert:(_,s)=>s.angle===90?{pitch:0}:{},
  scale:{angle:{min:0,max:90,step:1},magnetic},
  task:['Chỉnh góc vận tốc với trục từ trường. So vệt thẳng ở 0°, đường xoắn và đường tròn ở 90°.',
    'Tilt the velocity to the field axis. Compare a straight path at 0°, a helix and a circle at 90°.'],
  limit:['Proton trong từ trường đều. Dùng số đo để so độ dài khi hình tự đổi tỉ lệ.',
    'A proton in a uniform field. Use the readings to compare lengths as the view rescales.']});
