import {t,node,button,notice} from './common.js';
import {plain,sanitize} from './document.js';
import {ready} from './docs.js';
import {equation} from './math.js';

// Chapter names follow books/catalog.json. The first response is the correct
// worked result. Practice rotates choices and keeps the key by ID.
export const handbook=[
  {
    grade:'10',scope:'core',chapter:"Mở đầu",enChapter:"Introduction",
    title:"Sai số tỉ đối",enTitle:"Relative uncertainty",keywords:"",
    formula:"\\delta A=\\frac{\\Delta A}{|\\bar A|}\\times100\\%",units:"%",enUnits:"%",
    conditions:"Dùng sai số tuyệt đối và giá trị trung bình khác 0, cùng đơn vị.",
    enConditions:"Use a nonzero mean and an absolute uncertainty in the same unit.",
    problem:"Chiều dài đo được là (50 ± 1) cm.",enProblem:"A length is measured as (50 ± 1) cm.",
    solution:"δ = 1/50 × 100% = 2%.",enSolution:"The relative uncertainty is 1/50 × 100% = 2%.",
    target:"δ (%)",answers:["2","1","0.02","50"]
  },
  {
    grade:'10',scope:'core',chapter:"Động học",enChapter:"Kinematics",
    title:"Độ dịch chuyển và vận tốc",enTitle:"Displacement and velocity",keywords:"chuyển động thẳng vận tốc",
    formula:"v=\\frac{\\Delta x}{\\Delta t}",units:"m, s, m/s",enUnits:"m, s, m/s",
    conditions:"Chuyển động thẳng, khoảng thời gian không bằng 0.",
    enConditions:"Use signed displacement along one axis over a positive time interval.",
    problem:"Xe dịch chuyển 30 m theo chiều dương trong 5 s. Tính vận tốc trung bình.",enProblem:"A car moves 30 m in the positive direction in 5 s. Find its average velocity.",
    solution:"v = Δx/Δt = 30/5 = 6 m/s.",enSolution:"Choose the positive direction: v = 30/5 = 6 m/s.",
    target:"v (m/s)",answers:["6","5","25","150"]
  },
  {
    grade:'10',scope:'core',chapter:"Động học",enChapter:"Kinematics",
    title:"Chuyển động thẳng đều",enTitle:"Uniform motion",keywords:"đồ thị x t",
    formula:"x=x_0+vt",units:"m, s, m/s",enUnits:"m, s, m/s",
    conditions:"Vận tốc không đổi, gia tốc bằng 0.",
    enConditions:"The velocity is constant and the initial position is measured at t = 0.",
    problem:"Xe ở x₀ = 2 m, v = 3 m/s sau 4 s ở đâu?",enProblem:"A car starts at x₀ = 2 m and moves at 3 m/s. Where is it after 4 s?",
    solution:"x = 2 + 3·4 = 14 m.",enSolution:"x = 2 + 3·4 = 14 m.",
    target:"x (m)",answers:["14","12","10","20"]
  },
  {
    grade:'10',scope:'core',chapter:"Động học",enChapter:"Kinematics",
    title:"Chuyển động biến đổi đều",enTitle:"Uniformly accelerated motion",keywords:"gia tốc",
    formula:"v=v_0+at,\\quad x=x_0+v_0t+\\frac12at^2",units:"m, s, m/s, m/s²",enUnits:"m, s, m/s, m/s²",
    conditions:"Gia tốc không đổi theo thời gian.",
    enConditions:"Acceleration is constant along the chosen axis.",
    problem:"Vật từ nghỉ tăng tốc 2 m/s² trong 3 s.",enProblem:"An object starts from rest and accelerates at 2 m/s² for 3 s.",
    solution:"v = 6 m/s và Δx = 9 m.",enSolution:"Its final speed is 6 m/s and its displacement is 9 m.",
    target:"v (m/s)",answers:["6","9","3","1.5"]
  },
  {
    grade:'10',scope:'core',chapter:"Động học",enChapter:"Kinematics",
    title:"Rơi tự do",enTitle:"Free fall",keywords:"rơi tự do",
    formula:"v=gt,\\quad h=\\frac12gt^2",units:"m, s, m/s",enUnits:"m, s, m/s",
    conditions:"Thả từ nghỉ gần mặt đất, bỏ qua lực cản, lấy g = 9,81 m/s².",
    enConditions:"Release from rest near Earth, neglect air resistance and take g = 9.81 m/s².",
    problem:"Thả vật từ độ cao 19,62 m.",enProblem:"An object is released from a height of 19.62 m.",
    solution:"t = √(2h/g) = 2 s, vận tốc ngay trước chạm đất là 19,62 m/s.",enSolution:"The fall takes 2 s and the speed just before impact is 19.62 m/s.",
    target:"t (s)",answers:["2","4","1","0.5"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lực học",enChapter:"Dynamics",
    title:"Định luật II Newton",enTitle:"Newton’s second law",keywords:"Newton lực",
    formula:"\\vec F_{net}=m\\vec a",units:"N, kg, m/s²",enUnits:"N, kg, m/s²",
    conditions:"Trong hệ quy chiếu quán tính, lấy tổng vectơ các lực tác dụng lên vật có khối lượng không đổi.",
    enConditions:"Use the vector sum of all forces in an inertial frame for a constant mass.",
    problem:"Tổng lực 12 N tác dụng lên vật 3 kg.",enProblem:"A net force of 12 N acts on a 3 kg object.",
    solution:"a = F/m = 4 m/s² cùng hướng tổng lực.",enSolution:"a = F/m = 4 m/s² in the direction of the net force.",
    target:"a (m/s²)",answers:["4","36","9","0.25"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lực học",enChapter:"Dynamics",
    title:"Trọng lực và lực căng",enTitle:"Weight and tension",keywords:"trọng lực dây",
    formula:"P=mg",units:"N, kg",enUnits:"N, kg",
    conditions:"Vật đứng yên trên một dây thẳng đứng, lực căng cân bằng trọng lực. Lấy g = 9,81 m/s².",
    enConditions:"For a mass at rest on one vertical string, tension balances weight. Take g = 9.81 m/s².",
    problem:"Vật 2 kg treo đứng yên.",enProblem:"A 2 kg object hangs at rest.",
    solution:"P = 19,62 N và lực căng dây bằng 19,62 N.",enSolution:"Its weight and the rope tension are both 19.62 N.",
    target:"P (N)",answers:["19.62","9.81","4.905","2"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lực học",enChapter:"Dynamics",
    title:"Ma sát trượt",enTitle:"Kinetic friction",keywords:"ma sát",
    formula:"F_{ms}=\\mu N",units:"N",enUnits:"N",
    conditions:"Hai bề mặt trượt tương đối, hệ số ma sát trượt không đổi.",
    enConditions:"Use the kinetic coefficient for sliding surfaces. Friction opposes relative slip.",
    problem:"N = 50 N, μ = 0,2.",enProblem:"The normal force is 50 N and μ = 0.2.",
    solution:"Fms = 0,2 × 50 = 10 N, ngược chiều trượt tương đối.",enSolution:"Friction is 0.2 × 50 = 10 N, opposite to the relative slip.",
    target:"Fms (N)",answers:["10","250","50","25"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lực học",enChapter:"Dynamics",
    title:"Moment lực",enTitle:"Torque",keywords:"moment cân bằng",
    formula:"M=Fd=Fr\\sin\\alpha",units:"N·m",enUnits:"N·m",
    conditions:"Cánh tay đòn d là khoảng cách từ trục quay đến giá của lực.",
    enConditions:"Use the perpendicular distance from the pivot to the line of action of the force.",
    problem:"F = 10 N, cánh tay đòn 0,5 m.",enProblem:"A 10 N force has a 0.5 m lever arm.",
    solution:"M = 5 N·m.",enSolution:"The torque magnitude is 5 N·m.",
    target:"M (N·m)",answers:["5","20","10","2.5"]
  },
  {
    grade:'10',scope:'core',chapter:"Năng lượng, công, công suất",enChapter:"Energy, work and power",
    title:"Công của lực",enTitle:"Work done by a force",keywords:"công lực",
    formula:"A=Fs\\cos\\alpha",units:"J, N, m",enUnits:"J, N, m",
    conditions:"Lực không đổi, độ dời thẳng.",
    enConditions:"The force is constant. Measure the angle from the displacement vector.",
    problem:"F = 10 N kéo 4 m hợp góc 60°.",enProblem:"A 10 N force pulls an object 4 m at 60°.",
    solution:"A = 10·4·cos60° = 20 J.",enSolution:"A = 10·4·cos 60° = 20 J.",
    target:"A (J)",answers:["20","40","34.64","10"]
  },
  {
    grade:'10',scope:'core',chapter:"Năng lượng, công, công suất",enChapter:"Energy, work and power",
    title:"Động năng",enTitle:"Kinetic energy",keywords:"động năng",
    formula:"K=\\frac12mv^2",units:"J, kg, m/s",enUnits:"J, kg, m/s",
    conditions:"Vật được xem như chất điểm, vận tốc tính theo SI.",
    enConditions:"Use translational motion at speeds well below the speed of light.",
    problem:"m = 2 kg, v = 3 m/s.",enProblem:"A 2 kg object moves at 3 m/s.",
    solution:"K = ½ × 2 × 3² = 9 J.",enSolution:"Kinetic energy is 9 J.",
    target:"K (J)",answers:["9","18","6","3"]
  },
  {
    grade:'10',scope:'core',chapter:"Năng lượng, công, công suất",enChapter:"Energy, work and power",
    title:"Thế năng trọng trường",enTitle:"Gravitational potential energy",keywords:"thế năng",
    formula:"U=mgh",units:"J, kg, m",enUnits:"J, kg, m",
    conditions:"Chọn mốc thế năng, gần mặt đất lấy g = 9,81 m/s².",
    enConditions:"Choose a reference height near Earth and take g = 9.81 m/s².",
    problem:"m = 1 kg ở h = 5 m so với mốc.",enProblem:"A 1 kg object is 5 m above the reference level.",
    solution:"U = 1 × 9,81 × 5 = 49,05 J.",enSolution:"Gravitational potential energy is 49.05 J.",
    target:"U (J)",answers:["49.05","9.81","5","24.53"]
  },
  {
    grade:'10',scope:'core',chapter:"Năng lượng, công, công suất",enChapter:"Energy, work and power",
    title:"Bảo toàn cơ năng",enTitle:"Conservation of mechanical energy",keywords:"cơ năng",
    formula:"K+U=\\mathrm{const}",units:"J",enUnits:"J",
    conditions:"Chỉ có lực thế sinh công, ma sát và lực cản bỏ qua.",
    enConditions:"Only conservative forces do work. Ignore friction and drag.",
    problem:"Vật rơi từ nghỉ ở độ cao h. Tìm tốc độ ngay trước khi chạm đất.",enProblem:"An object falls from rest through height h. Find the speed just before impact.",
    solution:"mgh = ½mv² nên v = √(2gh).",enSolution:"mgh = ½mv², so v = √(2gh).",
    target:"v",answers:["√(2gh)","√(gh)","2√(gh)","√(gh/2)"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lượng",enChapter:"Momentum",
    title:"Động lượng và xung lượng",enTitle:"Momentum and impulse",keywords:"động lượng xung lượng",
    formula:"\\vec p=m\\vec v,\\quad \\vec F_{net}\\Delta t=\\Delta\\vec p",units:"kg·m/s, N·s",enUnits:"kg·m/s, N·s",
    conditions:"Hợp lực không đổi trong khoảng thời gian xét.",
    enConditions:"The net force is constant over the time interval.",
    problem:"Hợp lực 5 N tác dụng trong 0,2 s. Tính xung lượng.",enProblem:"A 5 N force acts for 0.2 s.",
    solution:"Xung lượng J = 1 N·s.",enSolution:"The impulse is J = 1 N·s.",
    target:"J (N·s)",answers:["1","25","0.2","5"]
  },
  {
    grade:'10',scope:'core',chapter:"Động lượng",enChapter:"Momentum",
    title:"Va chạm mềm",enTitle:"Perfectly inelastic collision",keywords:"va chạm",
    formula:"m_1v_1+m_2v_2=(m_1+m_2)v",units:"kg, m/s",enUnits:"kg, m/s",
    conditions:"Hai vật dính nhau, chọn chiều dương và bỏ qua xung lực ngoài.",
    enConditions:"The carts stick together. Neglect external impulse and use signed velocities.",
    problem:"1 kg chạy 2 m/s đâm 1 kg đứng yên.",enProblem:"A 1 kg cart moving at 2 m/s hits an identical stationary cart and they stick.",
    solution:"v = 1 m/s theo chiều ban đầu.",enSolution:"The joined carts move at 1 m/s in the original direction.",
    target:"v (m/s)",answers:["1","2","0","4"]
  },
  {
    grade:'10',scope:'core',chapter:"Chuyển động tròn",enChapter:"Circular motion",
    title:"Tốc độ góc và gia tốc hướng tâm",enTitle:"Angular speed and centripetal acceleration",keywords:"hướng tâm",
    formula:"v=\\omega r,\\quad a_{ht}=\\frac{v^2}{r}",units:"rad/s, m/s²",enUnits:"rad/s, m/s²",
    conditions:"Chuyển động tròn bán kính không đổi.",
    enConditions:"Use circular motion with constant radius and angular speed in radians per second.",
    problem:"v = 4 m/s, r = 2 m.",enProblem:"An object moves at 4 m/s on a circle of radius 2 m.",
    solution:"ω = 2 rad/s, aht = 8 m/s².",enSolution:"ω = 2 rad/s and ac = 8 m/s².",
    target:"a (m/s²)",answers:["8","2","4","16"]
  },
  {
    grade:'10',scope:'core',chapter:"Biến dạng của vật rắn. Áp suất chất lỏng",enChapter:"Deformation and liquid pressure",
    title:"Định luật Hooke",enTitle:"Hooke’s law",keywords:"Hooke lò xo đàn hồi",
    formula:"F_{\\mathrm{dh}}=k|\\Delta l|",units:"N, m, N/m",enUnits:"N, m, N/m",
    conditions:"Lò xo biến dạng trong giới hạn đàn hồi, k không đổi.",
    enConditions:"Use a spring with constant stiffness within its linear elastic range.",
    problem:"k = 200 N/m, Δl = 0,03 m.",enProblem:"A spring has k = 200 N/m and extension Δl = 0.03 m.",
    solution:"Fđh = 6 N, hướng chống lại biến dạng.",enSolution:"The elastic force is 6 N and opposes the deformation.",
    target:"F (N)",answers:["6","60","0.6","600"]
  },
  {
    grade:'10',scope:'core',chapter:"Biến dạng của vật rắn. Áp suất chất lỏng",enChapter:"Deformation and liquid pressure",
    title:"Áp suất chất lỏng",enTitle:"Hydrostatic pressure",keywords:"",
    formula:"\\Delta p=\\rho gh",units:"Pa, kg/m³, m",enUnits:"Pa, kg/m³, m",
    conditions:"Chất lỏng đứng yên có khối lượng riêng không đổi, h là độ sâu.",
    enConditions:"Use a stationary liquid of constant density at depth h.",
    problem:"Nước có ρ = 1000 kg/m³, h = 2 m, g = 10 m/s².",enProblem:"Water has density 1000 kg/m³. Take h = 2 m and g = 10 m/s².",
    solution:"Áp suất tăng 1000 × 10 × 2 = 20 000 Pa.",enSolution:"Pressure increases by 1000 × 10 × 2 = 20 000 Pa.",
    target:"Δp (Pa)",answers:["20000","10000","2000","5000"]
  },
  {
    grade:'10',scope:'extended',chapter:"Biến dạng của vật rắn. Áp suất chất lỏng",enChapter:"Deformation and liquid pressure",
    title:"Ứng suất và độ biến dạng",enTitle:"Stress and strain",keywords:"ứng suất biến dạng",
    formula:"\\sigma=\\frac{F}{S},\\quad \\varepsilon=\\frac{|\\Delta l|}{l_0}",units:"Pa, không thứ nguyên",enUnits:"Pa, dimensionless",
    conditions:"Thanh chịu lực dọc, biến dạng nhỏ và đồng đều.",
    enConditions:"Use a uniform bar with a small axial deformation.",
    problem:"F = 100 N tác dụng lên S = 2 mm².",enProblem:"A 100 N force acts on a 2 mm² cross-section.",
    solution:"σ = 100/(2 × 10⁻⁶) = 50 MPa.",enSolution:"The stress is 100/(2 × 10⁻⁶) = 50 MPa.",
    target:"σ (MPa)",answers:["50","5","0.05","200"]
  },
  {
    grade:'11',scope:'core',chapter:"Dao động",enChapter:"Oscillations",
    title:"Dao động điều hòa",enTitle:"Simple harmonic motion",keywords:"dao động điều hòa",
    formula:"x=A\\cos(\\omega t+\\varphi),\\quad T=\\frac{2\\pi}{\\omega}",units:"m, s, rad/s",enUnits:"m, s, rad/s",
    conditions:"Li độ biến thiên hình sin, biên độ và ω không đổi.",
    enConditions:"The amplitude and angular frequency are constant.",
    problem:"A = 0,04 m, ω = 5 rad/s.",enProblem:"An oscillator has A = 0.04 m and ω = 5 rad/s.",
    solution:"T = 2π/ω ≈ 1,257 s.",enSolution:"Its period is T = 2π/ω ≈ 1.257 s.",
    target:"T (s)",answers:["1.257","0.2","0.796","6.283"]
  },
  {
    grade:'11',scope:'core',chapter:"Dao động",enChapter:"Oscillations",
    title:"Con lắc lò xo",enTitle:"Mass–spring oscillator",keywords:"lò xo chu kì",
    formula:"T=2\\pi\\sqrt{\\frac{m}{k}}",units:"s, kg, N/m",enUnits:"s, kg, N/m",
    conditions:"Dao động nhỏ, lò xo lí tưởng, bỏ qua ma sát.",
    enConditions:"Assume a linear spring of negligible mass without friction.",
    problem:"m = 0,25 kg, k = 100 N/m.",enProblem:"A 0.25 kg mass is attached to a 100 N/m spring.",
    solution:"T = 2π√(0,25/100) = 0,314 s.",enSolution:"T = 2π√(0.25/100) = 0.314 s.",
    target:"T (s)",answers:["0.314","0.05","0.628","3.142"]
  },
  {
    grade:'11',scope:'core',chapter:"Dao động",enChapter:"Oscillations",
    title:"Con lắc đơn",enTitle:"Simple pendulum",keywords:"con lắc đơn",
    formula:"T=2\\pi\\sqrt{\\frac{l}{g}}",units:"s, m, m/s²",enUnits:"s, m, m/s²",
    conditions:"Góc nhỏ, dây nhẹ không dãn, vật nặng điểm.",
    enConditions:"Use small angles, a massless inextensible string and a point mass.",
    problem:"l = 1 m, g = 9,81 m/s².",enProblem:"A simple pendulum has length 1 m.",
    solution:"T ≈ 2,006 s.",enSolution:"With g = 9.81 m/s², T ≈ 2.006 s.",
    target:"T (s)",answers:["2.006","0.319","1.003","6.283"]
  },
  {
    grade:'11',scope:'core',chapter:"Dao động",enChapter:"Oscillations",
    title:"Gia tốc trong dao động điều hòa",enTitle:"Acceleration in simple harmonic motion",keywords:"",
    formula:"a=-\\omega^2x",units:"m/s², rad/s, m",enUnits:"m/s², rad/s, m",
    conditions:"Đo li độ từ vị trí cân bằng. Gia tốc luôn hướng về vị trí cân bằng khi vật lệch khỏi đó.",
    enConditions:"Measure displacement from equilibrium. Acceleration opposes any nonzero displacement.",
    problem:"ω = 5 rad/s, x = 4 cm.",enProblem:"Take ω = 5 rad/s and x = 4 cm.",
    solution:"Đổi 4 cm = 0,04 m. Suy ra a = −25 × 0,04 = −1 m/s².",enSolution:"Convert 4 cm to 0.04 m. Then a = −25 × 0.04 = −1 m/s².",
    target:"a (m/s²)",answers:["-1","1","-0.2","-100"]
  },
  {
    grade:'11',scope:'core',chapter:"Sóng",enChapter:"Waves",
    title:"Sóng cơ",enTitle:"Mechanical waves",keywords:"sóng cơ",
    formula:"v=\\lambda f=\\frac{\\lambda}{T}",units:"m, Hz, m/s",enUnits:"m, Hz, m/s",
    conditions:"Môi trường đàn hồi, sóng truyền năng lượng không truyền vật chất theo phương truyền.",
    enConditions:"Use the wavelength and frequency in the same medium.",
    problem:"λ = 0,8 m, f = 2 Hz.",enProblem:"A wave has λ = 0.8 m and f = 2 Hz.",
    solution:"v = 1,6 m/s.",enSolution:"Its speed is v = 1.6 m/s.",
    target:"v (m/s)",answers:["1.6","0.4","2.5","0.8"]
  },
  {
    grade:'11',scope:'core',chapter:"Sóng",enChapter:"Waves",
    title:"Giao thoa sóng",enTitle:"Wave interference",keywords:"giao thoa",
    formula:"\\Delta d_{max}=k\\lambda,\\quad \\Delta d_{min}=(k+\\tfrac12)\\lambda",units:"m",enUnits:"m",
    conditions:"Hai nguồn kết hợp cùng pha. Hiệu đường đi bằng số nguyên lần bước sóng cho cực đại.",
    enConditions:"The two coherent sources are in phase. An integer path difference in wavelengths gives a maximum.",
    problem:"λ = 0,2 m, Δd = 0,4 m.",enProblem:"The wavelength is 0.2 m and the path difference is 0.4 m.",
    solution:"Δd = 2λ nên là cực đại bậc 2.",enSolution:"Δd = 2λ, so the point is a second-order maximum.",
    target:"Δd/λ",answers:["2","0.5","4","1"]
  },
  {
    grade:'11',scope:'core',chapter:"Sóng",enChapter:"Waves",
    title:"Sóng dừng",enTitle:"Standing waves",keywords:"sóng dừng",
    formula:"l=n\\frac{\\lambda}{2}",units:"m",enUnits:"m",
    conditions:"Dây cố định hai đầu. Mỗi bụng sóng ứng với nửa bước sóng.",
    enConditions:"The string is fixed at both ends. Count each antinode as half a wavelength.",
    problem:"Dây dài 1,2 m có 3 bụng.",enProblem:"A 1.2 m string has three antinodes.",
    solution:"λ = 2l/3 = 0,8 m.",enSolution:"λ = 2l/3 = 0.8 m.",
    target:"λ (m)",answers:["0.8","0.4","1.2","2.4"]
  },
  {
    grade:'11',scope:'core',chapter:"Điện trường",enChapter:"Electric fields",
    title:"Định luật Coulomb",enTitle:"Coulomb’s law",keywords:"Coulomb",
    formula:"F=k\\frac{|q_1q_2|}{r^2}",units:"N, C, m",enUnits:"N, C, m",
    conditions:"Điện tích điểm, chân không hoặc môi trường đồng nhất.",
    enConditions:"Use point charges in a vacuum. The force is attractive for opposite charges.",
    problem:"Giữ nguyên hai điện tích, tăng khoảng cách gấp đôi.",enProblem:"The separation of two point charges is doubled.",
    solution:"Độ lớn lực giảm 4 lần.",enSolution:"The force magnitude becomes four times smaller.",
    target:"F₂/F₁",answers:["0.25","0.5","2","4"]
  },
  {
    grade:'11',scope:'core',chapter:"Điện trường",enChapter:"Electric fields",
    title:"Cường độ điện trường",enTitle:"Electric field strength",keywords:"cường độ điện trường",
    formula:"\\vec E=\\frac{\\vec F}{q},\\quad E=k\\frac{|Q|}{r^2}",units:"N/C, V/m",enUnits:"N/C, V/m",
    conditions:"Điện tích thử dương đủ nhỏ, điện trường tĩnh.",
    enConditions:"For a point charge in a vacuum, use a test charge small enough to leave the field unchanged.",
    problem:"Tăng gấp đôi độ lớn điện tích nguồn Q, giữ nguyên khoảng cách r.",enProblem:"The source charge doubles while distance stays fixed.",
    solution:"E tăng gấp đôi.",enSolution:"The electric-field magnitude doubles.",
    target:"E₂/E₁",answers:["2","4","0.5","1"]
  },
  {
    grade:'11',scope:'core',chapter:"Điện trường",enChapter:"Electric fields",
    title:"Điện thế và hiệu điện thế",enTitle:"Electric potential and voltage",keywords:"điện thế",
    formula:"U_{AB}=V_A-V_B,\\quad A=qU",units:"V, J, C",enUnits:"V, J, C",
    conditions:"Điện trường tĩnh, q xét theo dấu.",
    enConditions:"In a static electric field, use the signed charge and the potential difference from A to B.",
    problem:"q = 2 C qua U = 5 V.",enProblem:"A 2 C charge moves through 5 V.",
    solution:"Công điện trường A = 10 J.",enSolution:"The electric-field work is A = 10 J.",
    target:"A (J)",answers:["10","2.5","0.4","7"]
  },
  {
    grade:'11',scope:'core',chapter:"Điện trường",enChapter:"Electric fields",
    title:"Tụ điện",enTitle:"Capacitor",keywords:"",
    formula:"Q=CU",units:"C, F, V",enUnits:"C, F, V",
    conditions:"Tụ điện có điện dung không đổi, Q là độ lớn điện tích trên một bản.",
    enConditions:"For constant capacitance, Q is the magnitude of the charge on one plate.",
    problem:"C = 10 μF, U = 12 V.",enProblem:"A 10 μF capacitor is charged to 12 V.",
    solution:"Q = 10 × 12 = 120 μC.",enSolution:"The charge is 10 × 12 = 120 μC.",
    target:"Q (μC)",answers:["120","1.2","0.12","12"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Định luật Ohm",enTitle:"Ohm’s law",keywords:"Ohm",
    formula:"I=\\frac{U}{R}",units:"A, V, Ω",enUnits:"A, V, Ω",
    conditions:"Vật dẫn kim loại ở nhiệt độ gần như không đổi.",
    enConditions:"Use an ohmic conductor at constant temperature.",
    problem:"U = 12 V, R = 6 Ω.",enProblem:"A 12 V source is connected to a 6 Ω resistor.",
    solution:"I = 2 A.",enSolution:"The current is I = 2 A.",
    target:"I (A)",answers:["2","72","6","0.5"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Công suất điện",enTitle:"Electric power",keywords:"công suất điện",
    formula:"P=UI=I^2R=\\frac{U^2}{R}",units:"W, V, A",enUnits:"W, V, A",
    conditions:"Dòng điện không đổi qua điện trở thuần.",
    enConditions:"Use a steady current through an ohmic resistor.",
    problem:"Thiết bị 12 V, 2 A.",enProblem:"A device operates at 12 V and 2 A.",
    solution:"P = 24 W.",enSolution:"Its power is P = 24 W.",
    target:"P (W)",answers:["24","6","48","12"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Ghép điện trở",enTitle:"Resistor combinations",keywords:"mạch nối tiếp song song",
    formula:"R_{nt}=\\sum R_i,\\quad \\frac1{R_{ss}}=\\sum\\frac1{R_i}",units:"Ω",enUnits:"Ω",
    conditions:"Điện trở thuần, nối đúng sơ đồ.",
    enConditions:"Series resistors carry the same current. Parallel resistors share the same voltage.",
    problem:"Hai điện trở 6 Ω song song.",enProblem:"Two 6 Ω resistors are connected in parallel.",
    solution:"Rss = 3 Ω.",enSolution:"Their equivalent resistance is 3 Ω.",
    target:"R (Ω)",answers:["3","12","6","36"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Nguồn điện và suất điện động",enTitle:"Sources and emf",keywords:"suất điện động điện trở trong",
    formula:"U=\\mathcal E-Ir",units:"V, A, Ω",enUnits:"V, A, Ω",
    conditions:"Nguồn có điện trở trong r, mạch một chiều ổn định.",
    enConditions:"The source supplies a steady current through its internal resistance r.",
    problem:"ℰ = 12 V, r = 1 Ω, I = 2 A.",enProblem:"A source has emf 12 V, internal resistance 1 Ω and current 2 A.",
    solution:"Hiệu điện thế mạch ngoài U = 10 V.",enSolution:"The terminal voltage is U = 10 V.",
    target:"U (V)",answers:["10","14","12","6"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Năng lượng điện tiêu thụ",enTitle:"Electrical energy consumption",keywords:"điện năng công suất",
    formula:"A=UIt=Pt",units:"J, V, A, s",enUnits:"J, V, A, s",
    conditions:"U và I không đổi trong khoảng thời gian xét.",
    enConditions:"The power is constant throughout the interval.",
    problem:"Thiết bị 100 W hoạt động 2 giờ.",enProblem:"A 100 W appliance runs for 2 hours.",
    solution:"A = 720 kJ.",enSolution:"It consumes A = 720 kJ.",
    target:"A (kJ)",answers:["720","200","360","0.72"]
  },
  {
    grade:'11',scope:'core',chapter:"Dòng điện. Mạch điện",enChapter:"Current and circuits",
    title:"Cường độ dòng điện",enTitle:"Electric current",keywords:"",
    formula:"I=\\frac{\\Delta q}{\\Delta t}",units:"A, C, s",enUnits:"A, C, s",
    conditions:"Dòng điện không đổi trong khoảng thời gian xét.",
    enConditions:"The current is constant over the interval.",
    problem:"Điện lượng 6 C qua tiết diện trong 2 s.",enProblem:"A charge of 6 C crosses a section in 2 s.",
    solution:"I = 6/2 = 3 A.",enSolution:"The current is 6/2 = 3 A.",
    target:"I (A)",answers:["3","12","6","0.33"]
  },
  {
    grade:'11',scope:'extended',chapter:"Quang học",enChapter:"Optics",
    title:"Khúc xạ ánh sáng",enTitle:"Refraction",keywords:"khúc xạ",
    formula:"n_1\\sin i=n_2\\sin r",units:"rad hoặc °",enUnits:"rad or °",
    conditions:"Mặt phân cách phẳng, môi trường trong suốt, góc đo từ pháp tuyến.",
    enConditions:"Measure both angles from the normal to the interface between two transparent media.",
    problem:"n₁=1, n₂=1,5, i=30°.",enProblem:"Light goes from n₁ = 1 into n₂ = 1.5 at i = 30°.",
    solution:"sin r = 1/3 nên r ≈ 19,5°.",enSolution:"sin r = 1/3, so r ≈ 19.5°.",
    target:"r (°)",answers:["19.5","30","48.6","60"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí nhiệt",enChapter:"Thermal physics",
    title:"Nguyên lí I nhiệt động lực học",enTitle:"First law of thermodynamics",keywords:"nguyên lí một",
    formula:"\\Delta U=Q+A",units:"J",enUnits:"J",
    conditions:"Quy ước A là công ngoại lực thực hiện lên hệ.",
    enConditions:"Work done on the system and heat received by it are both positive.",
    problem:"Hệ nhận Q = 500 J và bị nén, A = 200 J.",enProblem:"A system receives Q = 500 J and is compressed by A = 200 J.",
    solution:"ΔU = 700 J.",enSolution:"ΔU = 700 J using the stated sign convention.",
    target:"ΔU (J)",answers:["700","300","-300","-700"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí nhiệt",enChapter:"Thermal physics",
    title:"Nhiệt lượng",enTitle:"Heat",keywords:"nhiệt dung",
    formula:"Q=mc\\Delta t",units:"J, kg, J/(kg·K)",enUnits:"J, kg, J/(kg·K)",
    conditions:"Không chuyển pha, c gần như không đổi.",
    enConditions:"Keep specific heat capacity constant with no phase change.",
    problem:"m=0,2 kg nước tăng 10 K, c=4200.",enProblem:"0.2 kg of water warms by 10 K, with c = 4200 J/(kg·K).",
    solution:"Q = 8400 J.",enSolution:"Q = 8400 J.",
    target:"Q (J)",answers:["8400","840","42000","4200"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí nhiệt",enChapter:"Thermal physics",
    title:"Nhiệt nóng chảy riêng",enTitle:"Specific latent heat of fusion",keywords:"nóng chảy",
    formula:"Q=\\lambda m",units:"J/kg",enUnits:"J/kg",
    conditions:"Chất tinh khiết tại nhiệt độ nóng chảy.",
    enConditions:"The sample is at its melting point under constant pressure.",
    problem:"m=0,1 kg, λ=334 kJ/kg.",enProblem:"A 0.1 kg sample has λ = 334 kJ/kg.",
    solution:"Q = 33,4 kJ.",enSolution:"The melting heat is 33.4 kJ.",
    target:"Q (kJ)",answers:["33.4","334","3.34","3340"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí nhiệt",enChapter:"Thermal physics",
    title:"Nhiệt hóa hơi riêng",enTitle:"Specific latent heat of vaporization",keywords:"hóa hơi",
    formula:"Q=Lm",units:"J/kg",enUnits:"J/kg",
    conditions:"Chất lỏng sôi ở áp suất xác định.",
    enConditions:"The liquid is at its boiling point under constant pressure.",
    problem:"m=0,05 kg, L=2,26 MJ/kg.",enProblem:"A 0.05 kg liquid has L = 2.26 MJ/kg.",
    solution:"Q = 113 kJ.",enSolution:"The vaporisation heat is 113 kJ.",
    target:"Q (kJ)",answers:["113","11.3","226","1130"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí nhiệt",enChapter:"Thermal physics",
    title:"Thang nhiệt độ Kelvin",enTitle:"Kelvin temperature scale",keywords:"",
    formula:"T=t+273.15",units:"K, °C",enUnits:"K, °C",
    conditions:"t là số đo theo °C, T là số đo theo K.",
    enConditions:"Use t in degrees Celsius and T in kelvin.",
    problem:"Nước ở 25 °C.",enProblem:"Water is at 25 °C.",
    solution:"T = 25 + 273,15 = 298,15 K.",enSolution:"The temperature is 25 + 273.15 = 298.15 K.",
    target:"T (K)",answers:["298.15","248.15","273.15","25"]
  },
  {
    grade:'12',scope:'core',chapter:"Khí lí tưởng",enChapter:"Ideal gases",
    title:"Phương trình trạng thái",enTitle:"Ideal gas equation",keywords:"khí lí tưởng",
    formula:"pV=nRT",units:"Pa, m³, mol, K",enUnits:"Pa, m³, mol, K",
    conditions:"Khí gần lí tưởng, T tính theo kelvin.",
    enConditions:"Use an ideal gas, absolute pressure and temperature in kelvin.",
    problem:"Giữ p và n không đổi, tăng nhiệt độ tuyệt đối từ T₁ lên T₂.",enProblem:"At constant pressure and amount, raise the absolute temperature from T₁ to T₂.",
    solution:"V tăng tỉ lệ thuận với T.",enSolution:"Volume increases in direct proportion to absolute temperature.",
    target:"V₂/V₁",answers:["T₂/T₁","T₁/T₂","(T₂/T₁)²","1"]
  },
  {
    grade:'12',scope:'core',chapter:"Khí lí tưởng",enChapter:"Ideal gases",
    title:"Định luật Boyle",enTitle:"Boyle’s law",keywords:"Boyle",
    formula:"p_1V_1=p_2V_2",units:"Pa, m³",enUnits:"Pa, m³",
    conditions:"Nhiệt độ và lượng khí không đổi.",
    enConditions:"Keep the amount of gas and its temperature constant.",
    problem:"p₁=100 kPa, V₁=2 L, V₂=1 L.",enProblem:"p₁ = 100 kPa, V₁ = 2 L and V₂ = 1 L at constant temperature.",
    solution:"p₂ = 200 kPa.",enSolution:"p₂ = 200 kPa.",
    target:"p₂ (kPa)",answers:["200","50","100","400"]
  },
  {
    grade:'12',scope:'core',chapter:"Khí lí tưởng",enChapter:"Ideal gases",
    title:"Định luật Charles",enTitle:"Charles’s law",keywords:"",
    formula:"\\frac{V_1}{T_1}=\\frac{V_2}{T_2}",units:"m³, K",enUnits:"m³, K",
    conditions:"Giữ áp suất và lượng khí không đổi, dùng nhiệt độ tuyệt đối.",
    enConditions:"For a fixed amount of gas at constant pressure, use absolute temperatures.",
    problem:"Khí chiếm 3 L ở 300 K, sau đó được đun đến 400 K.",enProblem:"A gas occupies 3 L at 300 K. Heat it to 400 K.",
    solution:"V₂ = 3 × 400/300 = 4 L.",enSolution:"The final volume is 3 × 400/300 = 4 L.",
    target:"V₂ (L)",answers:["4","2.25","3","1.33"]
  },
  {
    grade:'12',scope:'core',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Suất điện động cảm ứng",enTitle:"Induced emf",keywords:"Faraday Lenz",
    formula:"|\\mathcal E|=\\left|\\frac{\\Delta\\Phi}{\\Delta t}\\right|",units:"V, Wb, s",enUnits:"V, Wb, s",
    conditions:"Một vòng dây, lấy độ lớn suất điện động cảm ứng trung bình trong khoảng thời gian xét.",
    enConditions:"For a single turn, divide the magnitude of the flux change by the elapsed time to find the mean emf.",
    problem:"Từ thông đổi 0,2 Wb trong 0,1 s.",enProblem:"Flux changes by 0.2 Wb in 0.1 s.",
    solution:"|E| = 2 V.",enSolution:"The induced-emf magnitude is 2 V.",
    target:"|ℰ| (V)",answers:["2","0.02","0.5","20"]
  },
  {
    grade:'12',scope:'core',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Giá trị hiệu dụng",enTitle:"RMS value",keywords:"hiệu dụng",
    formula:"U=\\frac{U_0}{\\sqrt2},\\quad I=\\frac{I_0}{\\sqrt2}",units:"V, A",enUnits:"V, A",
    conditions:"Dòng hình sin.",
    enConditions:"Use sinusoidal voltage and current with zero mean.",
    problem:"U₀=311 V.",enProblem:"A sinusoidal source has peak voltage U₀ = 311 V.",
    solution:"U ≈ 220 V.",enSolution:"Its RMS voltage is approximately 220 V.",
    target:"U (V)",answers:["220","311","155.5","440"]
  },
  {
    grade:'12',scope:'core',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Lực từ lên dây dẫn",enTitle:"Magnetic force on a wire",keywords:"lực từ dòng điện",
    formula:"F=BIl\\sin\\alpha",units:"N, T, A, m",enUnits:"N, T, A, m",
    conditions:"Dây dẫn thẳng đặt trong từ trường đều, dòng điện ổn định.",
    enConditions:"Measure the angle between the current and a uniform magnetic field along a straight wire.",
    problem:"B = 0,5 T, I = 4 A, l = 0,2 m vuông góc B.",enProblem:"A 0.2 m wire carries 4 A perpendicular to a 0.5 T field.",
    solution:"F = 0,4 N.",enSolution:"The magnetic force is 0.4 N.",
    target:"F (N)",answers:["0.4","4","0","1.6"]
  },
  {
    grade:'12',scope:'core',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Từ thông",enTitle:"Magnetic flux",keywords:"từ thông",
    formula:"\\Phi=BS\\cos\\alpha",units:"Wb, T, m²",enUnits:"Wb, T, m²",
    conditions:"Từ trường đều, mặt phẳng diện tích S xác định, α là góc giữa B và pháp tuyến.",
    enConditions:"Measure the angle from the surface normal in a uniform field.",
    problem:"B = 0,2 T, S = 0,5 m², B vuông góc mặt phẳng.",enProblem:"A 0.2 T field is perpendicular to an area of 0.5 m².",
    solution:"Φ = 0,1 Wb.",enSolution:"The magnetic flux is 0.1 Wb.",
    target:"Φ (Wb)",answers:["0.1","0","0.4","0.7"]
  },
  {
    grade:'12',scope:'core',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Định luật Lenz",enTitle:"Lenz’s law",keywords:"Lenxơ chiều dòng cảm ứng",
    formula:"\\mathcal E=-\\frac{\\Delta\\Phi}{\\Delta t}",units:"V, Wb, s",enUnits:"V, Wb, s",
    conditions:"Mạch kín và chiều dương đã chọn, dấu âm biểu thị chống lại biến thiên từ thông.",
    enConditions:"Use a closed loop with a chosen orientation. Induction opposes the change in flux.",
    problem:"Từ thông hướng vào mặt giấy đang tăng. Từ trường cảm ứng hướng nào?",enProblem:"Flux into the page is increasing. Which way does the induced field point?",
    solution:"Từ trường cảm ứng hướng ra khỏi mặt giấy để chống lại sự tăng từ thông.",enSolution:"It points out of the page to oppose the increase.",
    target:"",answers:["Ra khỏi mặt giấy","Vào mặt giấy","Sang trái","Sang phải"],enAnswers:["Out of the page","Into the page","To the left","To the right"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí hạt nhân",enChapter:"Nuclear physics",
    title:"Phóng xạ",enTitle:"Radioactivity",keywords:"phóng xạ",
    formula:"N=N_0 2^{-t/T_{1/2}}",units:"s",enUnits:"s",
    conditions:"Hạt nhân phân rã tự phát, chu kì bán rã không đổi.",
    enConditions:"Use the same time unit for elapsed time and half-life. No new nuclei are added.",
    problem:"Sau 3 chu kì bán rã.",enProblem:"Three half-lives elapse.",
    solution:"Còn N₀/8.",enSolution:"N = N₀/8 remains.",
    target:"N/N₀",answers:["1/8","1/4","1/3","7/8"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí hạt nhân",enChapter:"Nuclear physics",
    title:"Năng lượng liên kết",enTitle:"Binding energy",keywords:"năng lượng liên kết",
    formula:"E_b=\\Delta mc^2",units:"J, kg, MeV",enUnits:"J, kg, MeV",
    conditions:"Khối lượng dùng cùng hệ đơn vị, xét hạt nhân liên kết.",
    enConditions:"Use the mass defect of the bound nucleus. Use kilograms to obtain joules.",
    problem:"Hạt nhân thứ hai có độ hụt khối gấp đôi hạt nhân thứ nhất.",enProblem:"The second nucleus has twice the mass defect of the first.",
    solution:"Do E tỉ lệ với Δm, năng lượng liên kết tăng gấp đôi.",enSolution:"Binding energy is proportional to the mass defect, so it doubles.",
    target:"E₂/E₁",answers:["2","0.5","4","1"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí hạt nhân",enChapter:"Nuclear physics",
    title:"Năng lượng nghỉ",enTitle:"Rest energy",keywords:"Einstein",
    formula:"E_0=mc^2",units:"J, kg",enUnits:"J, kg",
    conditions:"Hệ thức tương đối tính, c là tốc độ ánh sáng.",
    enConditions:"Use the invariant mass and the speed of light in vacuum.",
    problem:"Tìm năng lượng nghỉ của vật có khối lượng 1 g.",enProblem:"Find the rest energy of a mass of 1 g.",
    solution:"E₀ ≈ 9·10¹³ J.",enSolution:"E₀ ≈ 9·10¹³ J.",
    target:"E₀ (J)",answers:["9×10¹³","9×10¹⁶","3×10⁵","9×10¹⁰"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí hạt nhân",enChapter:"Nuclear physics",
    title:"Độ phóng xạ",enTitle:"Activity",keywords:"",
    formula:"H=\\frac{N\\ln 2}{T_{1/2}}",units:"Bq, s",enUnits:"Bq, s",
    conditions:"N là số hạt nhân chưa phân rã, chu kì bán rã tính bằng giây.",
    enConditions:"Count only undecayed nuclei and express the half-life in seconds.",
    problem:"Có 1000 hạt nhân, chu kì bán rã 10 s.",enProblem:"There are 1000 nuclei with a half-life of 10 s.",
    solution:"H = 1000 × ln 2 / 10 ≈ 69,3 Bq.",enSolution:"Activity is 1000 × ln 2 / 10 ≈ 69.3 Bq.",
    target:"H (Bq)",answers:["69.3","100","693","144.3"]
  },
  {
    grade:'12',scope:'core',chapter:"Vật lí hạt nhân",enChapter:"Nuclear physics",
    title:"Số neutron",enTitle:"Neutron count",keywords:"",
    formula:"N=A-Z",units:"1",enUnits:"1",
    conditions:"Với một hạt nhân, A là số nucleon và Z là số proton.",
    enConditions:"For one nucleus, A is the nucleon count and Z is the number of protons.",
    problem:"Carbon-14 có 6 proton.",enProblem:"Carbon-14 has 6 protons.",
    solution:"Số neutron là 14 − 6 = 8.",enSolution:"There are 14 − 6 = 8 neutrons.",
    target:"N",answers:["8","6","14","20"]
  },
  {
    grade:'12',scope:'extended',chapter:"Dao động",enChapter:"Oscillations",
    title:"Mạch LC",enTitle:"LC circuit",keywords:"LC",
    formula:"T=2\\pi\\sqrt{LC}",units:"s, H, F",enUnits:"s, H, F",
    conditions:"Mạch LC lí tưởng, điện trở bỏ qua.",
    enConditions:"Assume an ideal inductor and capacitor with no resistance.",
    problem:"L=1 mH, C=1 μF.",enProblem:"An ideal circuit has L = 1 mH and C = 1 μF.",
    solution:"T ≈ 199 μs.",enSolution:"The period is about 199 μs.",
    target:"T (μs)",answers:["199","31.6","628","99.3"]
  },
  {
    grade:'12',scope:'extended',chapter:"Từ trường",enChapter:"Magnetic fields",
    title:"Lực Lorentz",enTitle:"Lorentz force",keywords:"Lorentz",
    formula:"F=|q|vB\\sin\\alpha",units:"N, C, m/s, T",enUnits:"N, C, m/s, T",
    conditions:"Hạt mang điện chuyển động trong từ trường đều.",
    enConditions:"Use the magnetic component of the force. Measure the angle between the velocity and the field.",
    problem:"v vuông góc B, tăng v gấp đôi.",enProblem:"Double the speed of a charged particle moving perpendicular to a fixed magnetic field.",
    solution:"Lực Lorentz tăng gấp đôi.",enSolution:"Doubling its speed doubles the Lorentz-force magnitude.",
    target:"F₂/F₁",answers:["2","0.5","4","1"]
  },
  {
    grade:'12',scope:'extended',chapter:"Quang học",enChapter:"Optics",
    title:"Thấu kính mỏng",enTitle:"Thin lens",keywords:"thấu kính",
    formula:"\\frac1f=\\frac1d+\\frac1{d'}",units:"m",enUnits:"m",
    conditions:"Thấu kính mỏng, quy ước dấu nhất quán.",
    enConditions:"For a thin converging lens, take real object and image distances as positive.",
    problem:"f=0,1 m, d=0,2 m.",enProblem:"A thin lens has f = 0.1 m and object distance d = 0.2 m.",
    solution:"d′ = 0,2 m.",enSolution:"The image distance is d′ = 0.2 m.",
    target:"d′ (m)",answers:["0.2","0.1","0.067","0.4"]
  },
  {
    grade:'12',scope:'extended',chapter:"Lượng tử",enChapter:"Quantum physics",
    title:"Photon",enTitle:"Photon",keywords:"photon",
    formula:"E=hf=\\frac{hc}{\\lambda}",units:"J, Hz, m",enUnits:"J, Hz, m",
    conditions:"Bức xạ điện từ đơn sắc.",
    enConditions:"Use a photon in a vacuum, with c denoting the speed of light.",
    problem:"λ giảm một nửa.",enProblem:"The wavelength is reduced by half.",
    solution:"Năng lượng photon tăng gấp đôi.",enSolution:"Photon energy doubles.",
    target:"E₂/E₁",answers:["2","0.5","4","1"]
  }
];

for(const item of handbook){item.type=item.target?'Tính '+item.target:'Xác định chiều';item.enType=item.target?'Find '+item.target:'Find the direction'}
const grades=['10','11','12'];
const normalize=value=>value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/đ/g,'d').trim();
const label=item=>t(item.title,item.enTitle);
const chapterName=item=>t(item.chapter,item.enChapter);
const condition=item=>t(item.conditions,item.enConditions);
const units=item=>t(item.units,item.enUnits);
const problem=item=>t(item.problem,item.enProblem)+(item.target?' '+t('Tìm ','Find ')+item.target+'.':'');
const solution=item=>t(item.solution,item.enSolution);

export function handbookDoc(item){
  const content=plain();
  const block=(tag,...kids)=>({tag,kids});
  content.blocks=[
    block('h1',label(item)),block('p',chapterName(item)),block('p',{tag:'math',tex:item.formula}),
    block('p',condition(item)),block('p',t('Đơn vị · ','Units · ')+units(item)),
    block('h2',t('Ví dụ','Example')),block('p',problem(item)),
    block('h2',t('Lời giải','Solution')),block('p',solution(item))
  ];
  return sanitize(content);
}

export function handbookExam(item){
  const pool=handbook.filter(x=>x.grade===item.grade&&x!==item&&(item.scope==='extended'||x.scope==='core'));
  const selected=[item,...pool.filter(x=>x.chapter===item.chapter),...pool.filter(x=>x.chapter!==item.chapter)].slice(0,5);
  const name=t('Luyện tập · ','Practice · ')+label(item);
  const questions=selected.map((x,i)=>{
    const options=t(x.answers,x.enAnswers||x.answers);
    const choices=options.map(value=>({id:crypto.randomUUID(),text:t(value.replace('.',','),value)}));
    const answer=choices[0].id;
    return {id:crypto.randomUUID(),type:'choice',subject:t('Vật lí','Physics'),grade:x.grade,topic:chapterName(x),
      level:2,prompt:condition(x)+' '+problem(x),choices,answer,points:1,explanation:solution(x)};
  });
  return {name,title:name,grade:item.grade,examPeriod:'practice',educationLevel:'THPT',duration:15,points:5,
    shuffleQuestions:true,shuffleChoices:true,questions};
}

async function copyFormula(tex){
  if(!navigator.clipboard?.writeText)throw Error(t('Trình duyệt không hỗ trợ sao chép.','Clipboard unavailable.'));
  await navigator.clipboard.writeText(tex);
  notice(t('Đã sao chép mã LaTeX.','LaTeX copied.'));
}

export async function mountHandbook(area,{create,search}={}){
  await ready();
  const panel=node('section','qh-handbook'),toolbar=node('div','qh-toolbar'),title=node('h1','',t('Sổ tay công thức Vật lí','Physics formula handbook'));
  const intro=node('p','qh-intro',t('Vật lí 10–12 · Tra cứu công thức, xem ví dụ có lời giải hoặc luyện 5 câu cùng lớp.',
    'Physics 10–12 · Find a formula, work through an example or try five questions from your grade.'));
  function control(title,options){
    const label=node('label','qh-control',title),select=node('select');
    select.setAttribute('aria-label',title);
    for(const [value,text] of options)select.add(new Option(text,value));
    label.append(select);toolbar.append(label);
    return select;
  }
  const input=node('input');input.type='search';input.className='qh-search';
  input.placeholder=t('Tìm công thức, dạng bài…','Search formulas and problems…');
  input.setAttribute('aria-label',t('Tìm trong sổ tay','Search handbook'));toolbar.append(input);
  const grade=control(t('Lớp','Grade'),grades.map(g=>[g,t('Lớp ','Grade ')+g]));
  const scope=control(t('Phạm vi','Scope'),[['core',t('Kết nối tri thức','Core curriculum')],['extended',t('Mở rộng','Extension')],['all',t('Tất cả','All topics')]]);
  const chapter=control(t('Chương','Chapter'),[]);
  const list=node('div','qh-list'),status=node('p','qh-status');
  status.setAttribute('role','status');panel.append(title,intro,toolbar,status,list);area.append(panel);
  const inScope=x=>x.grade===grade.value&&(scope.value==='all'||scope.value===x.scope);
  function chapters(){
    const names=new Map(handbook.filter(inScope).map(x=>[x.chapter,chapterName(x)]));
    chapter.replaceChildren(new Option(t('Tất cả chương','All chapters'),'all'),...[...names].map(([v,s])=>new Option(s,v)));
    filter();
  }
  function filter(){
    const words=normalize(input.value).split(/\s+/);
    const results=handbook.filter(x=>inScope(x)&&(chapter.value==='all'||chapter.value===x.chapter)&&words.every(word=>
      normalize([x.title,x.enTitle,x.chapter,x.enChapter,x.formula,x.units,x.keywords,x.target].join(' ')).includes(word)));
    status.textContent=results.length?results.length+t(' mục',' entries'):t('Không có kết quả. Thử đổi lớp, chương hoặc từ khóa.','No results. Change the grade, chapter or search terms.');
    list.replaceChildren(...results.map(card));
  }
  function card(item){
    const card=node('article','qh-card'),bar=node('div','qh-card-bar');
    bar.append(node('span','qh-badge',chapterName(item)));
    if(item.scope==='extended')bar.append(node('span','qh-type',t('Mở rộng','Extension')));
    const formula=node('div','qh-formula');formula.innerHTML=equation(item.formula).html;
    const example=node('details','qh-example');
    example.append(node('summary','',t('Ví dụ và lời giải','Worked example')),
      node('p','qh-problem',problem(item)),node('p','qh-solution',solution(item)));
    const actions=node('div','qh-actions');
    actions.append(button(t('Sao chép','Copy'),()=>copyFormula(item.formula)),
      button(t('Tạo Docs','Create Docs'),()=>create(label(item),'docx',handbookDoc(item))),
      button(t('Luyện tập','Practice'),()=>{const exam=handbookExam(item);return create(exam.name,'exam',exam)},'primary'));
    card.append(bar,node('h2','',label(item)),formula,node('p','qh-conditions',condition(item)),
      node('p','qh-units',t('Đơn vị · ','Units · ')+units(item)),example,actions);
    return card;
  }
  grade.onchange=scope.onchange=chapters;chapter.onchange=filter;
  input.oninput=()=>{if(search)search.value=input.value;filter()};
  search?.addEventListener('input',()=>{input.value=search.value;filter()});
  chapters();return panel;
}
