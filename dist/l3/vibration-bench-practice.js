import {makeRig} from './mechanics-rig-practice.js?v=120';
import {drawVibrations} from './vibration-bench-layout.js?v=121';

const c=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const measure=c('x','Li độ','Displacement','m');
const speed=c('v','Vận tốc','Velocity','m/s');
const energy=c('energy','Cơ năng','Mechanical energy','J');
const release=['Thả chốt','Release'],start=['Bật bộ kích','Start drive'];
const sensor=['Gắn đầu dò vị trí','Fit position sensor'];
const sampleTime={value:1};
const signal={
  axis:'t',scales:{t:sampleTime},meter:['Li độ','Position'],
  duration:p=>Math.min(9000,Math.max(1000,p.t*1000))
};
const bench=(id,spec)=>makeRig(id,{draw:drawVibrations,...spec});

export const coupled_pendulumsPractice=bench('coupled_pendulums',{
  ...signal,name:['Hai xe và lò xo ghép','Two carts with a coupling spring'],
  parts:[['Lắp xe trái','Fit left cart'],['Lắp xe phải','Fit right cart'],['Gắn bộ ghép','Fit coupler']],
  arm:['Kéo xe trái 10 cm','Pull cart 10 cm'],run:release,
  fields:{coupling:'Coupling stiffness',stiffness:'End spring stiffness',mass:'Each cart mass',t:'Sample time'},
  primary:['Độ cứng','Coupling'],meter:['Xe trái','Left cart'],
  outputs:[c('x1','Li độ xe trái','Left displacement','m'),c('x2','Li độ xe phải','Right displacement','m'),energy],
  adjust:'probe',drag:(p,dx)=>p.coupling+dx*12,
  task:['Kéo xe trái, thả và ghi hai li độ ở nhiều thời điểm. Tăng độ cứng ghép rồi so sánh sự trao đổi năng lượng.',
    'Pull and release the left cart. Record both positions at different times and compare energy transfer with a stiffer coupling.'],
  limitations:['Hai xe giống nhau trên ray nhẵn. Thả từ nghỉ với x₁ = 0,10 m và x₂ = 0. Lò xo tuyến tính.',
    'Equal carts on a smooth track, released from rest at x₁ = 0.10 m and x₂ = 0. All springs are linear.'],
});
export const u_tube_oscillationPractice=bench('u_tube_oscillation',{
  name:['Dao động trong ống chữ U','Oscillating U-tube'],
  parts:[['Gắn vòi rót','Fit filler'],['Gắn pít-tông','Fit piston'],['Gắn thước mực nước','Fit level gauge']],
  arm:['Rót và ép nước','Fill and press'],run:['Nhả pít-tông','Release piston'],
  fields:{liquidLength:'Liquid length',amplitude:'Amplitude on each side',t:'Sample time'},
  scales:{t:sampleTime},duration:signal.duration,primary:['Cột lỏng','Column'],meter:['Chu kì','Period'],
  outputs:[c('period','Chu kì','Period','s'),c('displacement','Li độ bên trái','Left level displacement','m'),
    c('difference','Chênh cao','Level difference','m')],
  adjust:'first',drag:(p,dx,dy)=>p.liquidLength+dy*.96,
  guard:p=>p.liquidLength<=.12+2*p.amplitude+1e-10?
    ['Mặt nước chạm đoạn cong. Rót thêm nước hoặc giảm biên độ.','A level reaches the bend. Add liquid or reduce the amplitude.']:null,
  task:['Đổi lượng nước và so sánh chu kì. Giữ chiều dài cố định rồi thay biên độ để đối chiếu chênh cao với li độ.',
    'Vary the fill length and compare periods. At a fixed length vary amplitude and compare the level difference with displacement.'],
  limitations:['Ống đều, phần cong dài 0,12 m. Hai mặt thoáng phải nằm trong nhánh thẳng. Bỏ qua nhớt.',
    'Uniform cross-section with a 0.12 m bend. Both surfaces must remain in the straight arms. Viscosity is neglected.'],
});
export const vibration_absorberPractice=bench('vibration_absorber',{
  name:['Bộ hấp thụ rung hai khối','Two-mass vibration absorber'],
  parts:[['Lắp khối chính','Fit primary mass'],['Gắn khối phụ','Fit absorber mass'],['Gắn máy kích','Fit shaker']],
  arm:['Mắc lò xo phụ','Attach spring'],run:start,
  fields:{frequency:'Excitation frequency',absorberMass:'Absorber mass',coupling:'Coupling stiffness'},
  primary:['Tần số','Frequency'],meter:['Biên độ','Amplitude'],
  outputs:[c('amplitude1','Biên độ vật chính','Primary amplitude','m'),c('amplitude2','Biên độ vật phụ','Absorber amplitude','m'),
    c('ratio','Tỉ số có phụ / không phụ','Response ratio with / without absorber')],
  adjust:'probe',drag:(p,dx)=>p.frequency+dx*.9,duration:()=>2200,
  task:['Quét tần số qua vùng cộng hưởng. So sánh biên độ hai khối rồi đổi khối lượng phụ để dịch vùng giảm rung.',
    'Sweep through resonance. Compare both amplitudes and change absorber mass to shift the attenuation band.'],
  limitations:['Đáp ứng ổn định với lực 1 N. Khối chính 1 kg, lò xo chính 40 N/m. Hệ số cản 0,5 và 0,1 N·s/m. Hình biểu diễn hai chu kì.',
    'Steady response to 1 N. Primary mass 1 kg and spring 40 N/m. Damping constants 0.5 and 0.1 N·s/m. Two cycles are shown.'],
});
export const base_isolationPractice=bench('base_isolation',{
  name:['Cách rung cho đế máy','Vibration isolation on a driven base'],
  parts:[['Lắp đế rung','Fit moving base'],['Đặt khối máy','Fit machine mass'],['Lắp giảm chấn','Fit damper']],
  arm:['Căn hai mốc','Align markers'],run:['Rung đế','Drive base'],
  fields:{ratio:'Drive / natural frequency',damping:'Damping ratio'},
  primary:['Tỉ số r','Ratio r'],meter:['Độ truyền','Transfer'],
  outputs:[c('transmissibility','Tỉ số biên độ vật / đế','Mass to base response'),c('phase','Độ trễ pha','Phase lag','°'),
    c('relative','Biên độ tương đối / đế','Relative amplitude over base')],
  adjust:'first',drag:(p,dx)=>p.ratio+dx*1.8,duration:()=>2200,
  task:['Tăng tỉ số tần số từ dưới 1 qua cộng hưởng. Tìm miền mà khối máy rung ít hơn đế và xét ảnh hưởng của giảm chấn.',
    'Sweep the frequency ratio across resonance. Find where the machine moves less than the base and compare damping settings.'],
  limitations:['Dao động điều hòa xác lập. Hai biên độ cùng thang hình, tự thu nhỏ ở cộng hưởng. Hình biểu diễn hai chu kì.',
    'Steady sinusoidal response. Both amplitudes share one scale, reduced near resonance. Two cycles are shown.'],
});
export const parametric_oscillationPractice=bench('parametric_oscillation',{
  ...signal,name:['Bộ điều biến độ cứng','Modulated spring stiffness'],
  parts:[['Lắp lò xo chỉnh độ cứng','Fit tunable spring'],['Đặt xe lên ray','Fit oscillator'],sensor],
  arm:['Nạp điều biến','Set modulation'],run:['Bật điều biến','Modulate'],
  fields:{modulation:'Modulation depth',ratio:'Drive / natural frequency',t:'Sample time'},
  primary:['Độ sâu','Depth'],outputs:[measure,energy,c('stiffness','Độ cứng tức thời','Instantaneous stiffness','N/m')],
  adjust:'first',drag:(p,dx)=>p.modulation+dx*.18,
  task:['Đo li độ và năng lượng khi tắt điều biến. Bật điều biến ở tỉ số 2 rồi so sánh sau cùng khoảng thời gian.',
    'Record displacement and energy with modulation off. Repeat at twice the natural frequency over the same interval.'],
  limitations:['Khối 1 kg, tần số riêng 1 Hz, tỉ số cản 0,03. Thả từ nghỉ ở 0,05 m. Bộ biến đổi độ cứng trao đổi năng lượng với hệ.',
    'Mass 1 kg, natural frequency 1 Hz, damping ratio 0.03. Released from rest at 0.05 m. The controller exchanges energy with the oscillator.'],
});
export const duffingPractice=bench('duffing',{
  ...signal,name:['Lò xo cứng dần Duffing','Duffing hardening spring'],
  parts:[['Lắp lò xo phi tuyến','Fit nonlinear spring'],['Gắn xe dao động','Fit oscillator'],['Gắn cơ cấu cưỡng bức','Fit force actuator']],
  arm:['Căn lực kế','Zero force gauge'],run:start,
  fields:{cubic:'Cubic stiffness',frequency:'Drive frequency',force:'Drive amplitude',t:'Sample time'},
  scales:{cubic:{step:1},t:sampleTime},primary:['Hệ số α','Cubic α'],
  outputs:[measure,speed,c('elastic','Lực đàn hồi','Restoring force','N')],
  adjust:'first',drag:(p,dx)=>p.cubic+dx*18,
  task:['Đo lực đàn hồi và li độ tại nhiều thời điểm. Đặt α bằng 0 rồi tăng dần và so sánh độ cong của đồ thị lực theo li độ.',
    'Sample force and displacement over time. Compare the curvature of force versus displacement as you increase α from zero.'],
  limitations:['Khối 1 kg, k = 16 N/m, c = 0,4 N·s/m. Lực kích hình sin theo hàm cos. Thả từ nghỉ ở 0,05 m.',
    'Mass 1 kg, k = 16 N/m and c = 0.4 N·s/m. Cosine drive. Released from rest at 0.05 m.'],
});
export const van_der_polPractice=bench('van_der_pol',{
  ...signal,name:['Xe tự dao động Van der Pol','Van der Pol self-excited cart'],
  parts:[['Gắn bộ hồi tiếp','Fit feedback unit'],['Đặt xe tự dao động','Fit oscillator'],['Gắn cảm biến tốc độ','Fit speed sensor']],
  arm:['Đóng hồi tiếp','Close feedback'],run:release,
  fields:{gain:'Feedback gain',initial:'Initial displacement',t:'Sample time'},
  primary:['Độ tự kích','Gain'],outputs:[measure,speed,c('power','Công suất bơm năng lượng','Feedback power','W')],
  adjust:'first',drag:(p,dx)=>p.gain+dx*.62,
  task:['Chỉnh độ tự kích rồi lấy mẫu trong một chu kì. So sánh dấu công suất khi độ lớn li độ ở hai phía của 1 m.',
    'Set the feedback gain and sample a cycle. Compare the power sign below and above 1 m of absolute displacement.'],
  limitations:['Khối 1 kg, vận tốc ban đầu bằng 0. Nguồn ngoài cấp hoặc thu năng lượng. Li độ trong hệ số hồi tiếp chuẩn hóa theo 1 m.',
    'Mass 1 kg, initially at rest. An external source supplies or absorbs energy. Feedback uses displacement normalized to 1 m.'],
});
