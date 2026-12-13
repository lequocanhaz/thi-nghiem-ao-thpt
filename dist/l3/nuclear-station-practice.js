import {station} from './measurement-station.js?v=123';

const sample=['Mẫu mô phỏng','Model sample'];
const timeGate=['Cổng thời gian','Time gate'];
const parts=(left,right)=>({left,right});
const range=(min,max,step,value)=>({min,max,step,value});

export const decayPractice=station('decay',{
  axis:'t',parts:parts(sample,timeGate),action:['Bấm giờ','Time'],
  scale:{half:range(1,10,.1,4),t:range(0,50,.1,4)},
  labels:['Initial count','Half-life','Elapsed time','Remaining','Decayed','Activity','Survival fraction'],
  readouts:[{key:'N',label:'Còn lại'},{key:'decayed',label:'Đã phân rã'},{key:'activity',label:'Hoạt độ',unit:'Bq'},
    {key:'remaining',label:'Tỉ phần còn lại'}],
  task:['Chọn thời điểm bằng con trượt rồi bấm giờ. Đo lượng còn lại sau một, hai và ba chu kì bán rã.',
    'Set elapsed time with the slider and start the timer. Measure surviving populations after one, two and three half-lives.'],
  limit:['Các chấm minh họa tỉ phần. Đồng hồ cho số hạt kì vọng, có thể không nguyên. Mỗi lượt bắt đầu từ cùng mẫu ban đầu.',
    'Dots represent fractions. The readout gives the expected population, which may be fractional. Each run starts with the initial sample.']
});

export const binding_energyPractice=station('binding_energy',{
  axis:'defect',parts:parts(['Các hạt rời','Separate particles'],['Hệ liên kết','Bound system']),action:['So khối','Compare'],
  scale:{defect:range(.001,1,.001,.05)},labels:['Mass difference','Nucleon count','Binding energy','Per nucleon','Energy'],
  task:['Cân hai bộ mẫu rồi thay độ hụt khối. Giữ nguyên độ hụt khối, thay số nucleon và so sánh năng lượng trên mỗi hạt.',
    'Compare both samples and change the mass difference. Then hold it fixed, vary the nucleon count and compare energy per particle.'],
  limit:['Thông số giả định để khảo sát Δmc². Con trượt chỉnh độ hụt khối theo u. Góc nghiêng cân chỉ minh họa chiều chênh lệch.',
    'Hypothetical inputs for exploring Δmc². Adjust mass difference in u. Balance tilt depicts only the direction of the difference.']
});

export const decay_chainPractice=station('decay_chain',{
  axis:'t',primary:'daughter',parts:parts(['Mẫu mẹ','Parent sample'],['Máy phân loại','Classifier']),action:['Theo dõi','Track'],
  scale:{parentHalf:range(.2,5,.1,2),daughterHalf:range(.2,5,.1,1),t:range(0,10,.01,2)},
  labels:['Parent half-life','Daughter half-life','Time','Parents','Daughters','Stable'],
  readouts:[{key:'parent',label:'Hạt mẹ'},{key:'daughter',label:'Hạt con'},{key:'stable',label:'Hạt bền'}],
  task:['Dời mốc dừng để tìm lúc số hạt con đạt cực đại. So sánh ba cột mẹ, con và bền rồi đặt hai chu kì bán rã bằng nhau.',
    'Move the time gate to locate the peak daughter count. Compare the parent, daughter and stable columns, then match the half-lives.'],
  limit:['Ban đầu có 1000 hạt mẹ, mỗi bước chỉ có một nhánh. Ba cột biểu diễn số hạt kì vọng.',
    'Initially 1000 parents, with a single branch at each step. Each column shows an expected population.']
});

export const alpha_recoilPractice=station('alpha_recoil',{
  axis:'energy',primary:'daughter',parts:parts(['Đầu thu con','Daughter detector'],['Đầu thu α','Alpha detector']),action:['Tách hạt','Separate'],
  labels:['Mass number','Energy release','Alpha energy','Recoil','Momentum magnitude'],
  readouts:[{key:'alpha',label:'Động năng α',unit:'MeV'},{key:'daughter',label:'Giật lùi',unit:'MeV'},{key:'momentum',label:'Độ lớn động lượng',unit:'MeV/c'}],
  task:['Đặt hai đầu thu ở hai phía của hạt mẹ. Thay Q, tách hạt rồi kiểm tra tổng động năng và tỉ số hai động năng.',
    'Place the detectors on opposite sides of the parent. Change Q, separate the particles and check the sum and ratio of the kinetic energies.'],
  limit:['Phân rã hai vật, hạt mẹ đứng yên và không có photon. Khối lượng xấp xỉ theo số khối. Đường đi được phóng đại để quan sát.',
    'Two products, stationary parent and no photon. Masses scale with mass number. Tracks are enlarged for visibility.']
});

export const reaction_thresholdPractice=station('reaction_threshold',{
  axis:'incident',primary:'available',parts:parts(['Hạt tới','Incoming particle'],['Bia đứng yên','Stationary target']),action:['Va chạm','Collide'],
  labels:['Mass difference','Mass ratio','Incident energy','Q value','Threshold','Final kinetic energy'],
  readouts:[{key:'qValue',label:'Năng lượng Q',unit:'MeV'},{key:'threshold',label:'Ngưỡng',unit:'MeV'},
    {key:'available',label:'Động năng sau',unit:'MeV'}],
  guard:s=>s.incident<Math.max(0,-s.defect*931.494102*(1+1/s.target))?
    ['Chưa đạt ngưỡng. Cần tính cả động năng chuyển động của khối tâm.','Below threshold. Include the kinetic energy of the centre of mass.']:null,
  task:['Tăng động năng hạt tới từ 0 đến khi đo được động năng sau va chạm. Đổi tỉ số khối lượng rồi tìm lại ngưỡng.',
    'Increase incident energy from zero until the final kinetic energy can be measured. Change the mass ratio and locate the new threshold.'],
  limit:['Bài toán hai vật giả định, xấp xỉ phi tương đối tính. Chỉ khảo sát điều kiện năng lượng, bỏ qua xác suất phản ứng.',
    'Hypothetical two-body problem in the nonrelativistic approximation. Tests energy balance only, ignoring reaction probabilities.']
});

export const gamma_attenuationPractice=station('gamma_attenuation',{
  axis:'thickness',primary:'fraction',parts:parts(['Chùm mô phỏng','Model beam'],['Máy đếm','Counter']),action:['Đo truyền','Transmit'],
  scale:{thickness:range(0,20,.5,5),attenuation:range(.01,2,.01,.2)},
  labels:['Thickness','Attenuation coefficient','Incident count','Transmitted','Transmission','Half-value layer'],
  readouts:[{key:'transmitted',label:'Số truyền qua'},{key:'fraction',label:'Truyền qua',unit:'%'},
    {key:'halfLayer',label:'Bề dày giảm nửa',unit:'cm'}],
  task:['Đo mốc khi chưa có lớp mẫu. Kéo con trượt tăng bề dày từng khoảng bằng nhau và so sánh tỉ số hai số đếm liên tiếp.',
    'Record a baseline with zero thickness. Increase thickness in equal increments and compare successive count ratios.'],
  limit:['Chùm hẹp đơn năng và lớp mẫu giả định. Chỉ tính kì vọng photon sơ cấp. Không áp dụng cho tính liều hay che chắn thực tế.',
    'Monoenergetic narrow beam and hypothetical sample. Only expected primary counts are considered. Unsuitable for dosimetry or shielding.']
});

export const poisson_countingPractice=station('poisson_counting',{
  axis:'seed',parts:parts(['Bộ phát xung','Pulse train'],timeGate),action:['Đếm xung','Count'],
  scale:{rate:range(.1,20,.1,5),interval:range(.1,2,.1,1)},
  labels:['Sample index','Expected rate','Gate duration','Pulse count','Expected count','Standard deviation'],
  readouts:[{key:'count',label:'Số xung'},{key:'expected',label:'Số đếm kì vọng'},{key:'sigma',label:'Độ lệch chuẩn'}],
  task:['Chọn các lần lấy mẫu khác nhau với cùng cửa sổ. So sánh trung bình và độ phân tán rồi tăng thời gian đếm.',
    'Choose different samples at a fixed gate duration. Compare the mean and spread, then increase the counting time.'],
  limit:['Quá trình Poisson tốc độ không đổi, bỏ qua phông. Cùng chỉ số và cài đặt sẽ tái hiện cùng mẫu đếm. Đèn hiển thị số xung tích lũy.',
    'Constant-rate Poisson process without background. The same index and settings replay the same count. Indicators show cumulative pulses.']
});
