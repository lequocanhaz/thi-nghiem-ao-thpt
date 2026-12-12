import {station} from './measurement-station.js?v=120';

export const skin_depthPractice=station('skin_depth',{
  axis:'frequency',leads:true,parts:{left:['Mẫu dây','Wire specimen'],right:['Đầu quét','Scanner']},
  action:['Quét tiết diện','Scan wire'],
  readouts:[
    {key:'depth',label:'Độ thấm δ',unit:'µm'},
    {key:'thin',label:'Đủ mỏng (1 = có)',unit:''},
    {key:'geometry',label:'Tỉ số hình học r/(2δ)',unit:''},
  ],
  labels:['Frequency','Wire radius','Relative permeability','Depth δ','Thin layer (1 = yes)','Geometry ratio r/(2δ)'],
  convert:(q,p)=>({geometry:p.radius*500/q.depth}),
  task:['Đặt mẫu dây và đầu quét. Đo độ sâu còn 1/e biên độ bề mặt. Tăng tần số lên bốn lần và so sánh hai độ sâu.',
    'Install the specimen and scanner. Measure where amplitude reaches 1/e of its surface value. Quadruple the frequency and compare depths.'],
  limit:['Độ dẫn điện 58 MS/m, µᵣ giả định không đổi. Chỉ khi cờ đủ mỏng bằng 1 (δ < r/3) mới dùng r/(2δ) để ước tính R_AC/R_DC. Các vành màu minh họa suy giảm liên tục.',
    'Conductivity 58 MS/m and constant relative permeability. Use r/(2δ) as an estimate of AC/DC resistance ratio only if the thin flag is 1 (δ < r/3). Rings illustrate continuous attenuation.']});

export const seebeckPractice=station('seebeck',{
  axis:'difference',leads:true,parts:{left:['Mối A','Junction A'],right:['Mối B','Junction B']},
  action:['Ổn nhiệt','Stabilize'],
  readouts:[{key:'emf',label:'Suất điện động',unit:'mV'},{key:'current',label:'Dòng trong vòng',unit:'mA'},
    {key:'power',label:'Công suất tỏa nhiệt',unit:'µW'}],
  labels:['Temperature difference','Seebeck coefficient','Total loop resistance','EMF','Loop current','Dissipated power'],
  task:['Đặt hai mối nối vào bể điều nhiệt A và B. Giữ vật liệu, đảo dấu chênh lệch nhiệt độ và so sánh chiều dòng, công suất.',
    'Place the junctions in baths A and B. Keep the materials fixed, reverse the temperature difference and compare current direction and heating power.'],
  limit:['ΔT = T_A − T_B. Hai bể đặt đối xứng quanh 300 K. Hệ số Seebeck cố định. Bỏ qua phản hồi nhiệt, hiệu ứng Peltier và Thomson.',
    'ΔT = T_A − T_B. The baths are set symmetrically about 300 K. The Seebeck coefficient is constant. Thermal feedback, Peltier and Thomson effects are omitted.']});

export const brayton_cyclePractice=station('brayton_cycle',{
  axis:'pressureRatio',parts:{left:['Máy nén','Compressor'],right:['Tuabin','Turbine']},
  action:['Chạy chu trình','Run cycle'],duration:1800,
  readouts:[
    {key:'efficiency',label:'Hiệu suất',unit:'%'},{key:'work',label:'Công thuần',unit:'J'},
    {key:'compressor',label:'Công nén',unit:'J'},{key:'turbine',label:'Công tuabin',unit:'J'},
    {key:'t2',label:'Nhiệt độ sau nén',unit:'K'},{key:'t4',label:'Nhiệt độ sau giãn',unit:'K'},
  ],
  convert:q=>({turbine:q.work+q.compressor}),
  labels:['Pressure ratio','Turbine inlet temperature','Efficiency','Net work','Compressor work','Turbine work',
    'Compressor outlet temperature','Turbine outlet temperature'],
  task:['Gắn máy nén và tuabin vào trục chung. Đổi tỉ số áp suất, đo công nén và công tuabin. Đối chiếu hiệu của chúng với công thuần.',
    'Mount compressor and turbine on the common shaft. Vary the pressure ratio, measure both component works and compare their difference with net work.'],
  limit:['0,1 mol khí lí tưởng, γ = 1,4, đầu vào 300 K. Nén và giãn đoạn nhiệt thuận nghịch. Cấp và thải nhiệt đẳng áp. Tốc độ quay minh họa chu trình.',
    'An ideal 0.1 mol gas with γ = 1.4 enters at 300 K. Compression and expansion are isentropic, heat addition and rejection are isobaric. Shaft speed is illustrative.']});
