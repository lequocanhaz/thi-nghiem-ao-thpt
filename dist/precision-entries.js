// The classroom rigs have different equipment from the historic simulations.
// Keep the older scientific catalog intact for links, audio and saved work.
import {measurementEntries} from './measurement-entries.js?v=196';
export const precisionEntries={
  ...measurementEntries,
  bridge:{
    intro:['Nối nguồn, đặt hai que đo và chỉnh R₄ để cân bằng cầu Wheatstone.',
      'Connect the supply, place both probes and adjust R₄ to balance the Wheatstone bridge.'],
    goal:['Dự đoán R₄ từ ba điện trở còn lại rồi kiểm tra bằng số chỉ của vôn kế.',
      'Predict R₄ from the other three resistances and check the voltmeter.'],
    limit:['Vôn kế lí tưởng có điện trở vô hạn. Số chỉ 0,000 V trong độ chia 1 mV chưa đủ để kết luận hai tỉ số bằng nhau chính xác.',
      'The ideal voltmeter has infinite resistance. A 0.000 V reading at 1 mV resolution does not prove exact equality of the two ratios.'],
    theory:['Mỗi nhánh là một bộ chia điện áp. Nối đỏ ở A và đen ở B để đo hiệu điện thế giữa hai nút giữa. Khi R₁R₄ = R₂R₃, hai nút có cùng điện thế.',
      'Each arm is a voltage divider. Connect red to A and black to B to measure the voltage between the two midpoints. Both are at the same potential when R₁R₄ = R₂R₃.'],
    steps:[
      ['Lắp bốn điện trở theo số. Nối nguồn đúng cực và đặt hai que đo.','Match all four resistors to their sockets. Connect the supply and probes.'],
      ['Đóng nguồn ở 6 V. Thử R₄ = 45 Ω, 60 Ω và 75 Ω. Đọc và ghi từng giá trị UAB.','Switch on at 6 V. Set R₄ to 45 Ω, 60 Ω and 75 Ω. Read and record each UAB.'],
      ['Đổi R₃ rồi tìm lại giá trị R₄ làm kim về giữa.','Change R₃ and find the new R₄ that centres the needle.']
    ],
    latex:String.raw`U_{AB}=U\left(\frac{R_2}{R_1+R_2}-\frac{R_4}{R_3+R_4}\right)`,
    formula:'UAB = U[R₂/(R₁ + R₂) − R₄/(R₃ + R₄)]',
    sample:['Nguồn 6 V · R₁ = 20 Ω, R₂ = 40 Ω, R₃ = 30 Ω','6 V supply · R₁ = 20 Ω, R₂ = 40 Ω, R₃ = 30 Ω'],
    readings:[['R₄','45','Ω'],['UA','4.000','V'],['UAB','0.400','V']]
  },
  induction:{
    intro:['Thả nam châm qua cuộn dây để đo hai xung điện áp trái dấu.',
      'Drop a magnet through the coil to measure two voltage pulses of opposite signs.'],
    goal:['So sánh hai đỉnh khi nam châm đi vào và đi ra, sau đó đảo cực để kiểm tra chiều suất điện động.',
      'Compare the entry and exit peaks, then reverse the poles to test the sign of the induced voltage.'],
    limit:['Lưỡng cực điểm rơi tự do dọc trục cuộn dây mỏng bán kính 3,5 cm. Bỏ qua lực cản và ảnh hưởng của dòng cảm ứng. Lấy mẫu mỗi 1 ms.',
      'A point dipole falls freely along the axis of a thin coil of radius 3.5 cm. Drag and magnetic braking are neglected. The sample interval is 1 ms.'],
    theory:['Suất điện động tỉ lệ với tốc độ biến thiên từ thông qua một vòng. Ở tâm cuộn, từ thông đạt cực trị nên điện áp tức thời bằng 0. Nam châm đi ra nhanh hơn lúc đi vào nên đỉnh sau lớn hơn về độ lớn. Chiều dương của x hướng xuống.',
      'Induced voltage depends on the rate of change of flux per turn. At the centre the flux is at an extremum and instantaneous voltage is zero. The magnet travels faster on exit, so the second peak is larger in magnitude. Positive x points downwards.'],
    steps:[
      ['Lắp ống, cuộn dây và nam châm. Nối que đỏ vào A và que đen vào B.','Fit the tube, coil and magnet. Connect red to A and black to B.'],
      ['Thả từ 20 cm. Chọn từng đỉnh, đọc vôn kế và ghi riêng hai số đo.','Release from 20 cm. Select each peak, read the meter and record the two readings separately.'],
      ['Đảo cực rồi thả lại từ cùng độ cao. Giải thích dấu của hai xung.','Reverse the poles and drop again from the same height. Explain the signs of both pulses.']
    ],
    latex:String.raw`e=-N\frac{\mathrm d\Phi}{\mathrm dt},\qquad \Phi(x)=\frac{\pm\Phi_0}{[1+(x/r)^2]^{3/2}}`,
    formula:'e = −N dΦ/dt',
    sample:['Đỉnh ra · Cực N hướng xuống, đỏ ở A','Exit peak · North down, red on A'],
    readings:[['h','20','cm'],['N','500',''],['e','1.140','V']]
  },
  solenoid:{
    intro:['Lắp ống dây, nối nguồn và trượt đầu dò Hall để đo cảm ứng từ.',
      'Fit the solenoid, wire the supply and slide the Hall probe to measure magnetic flux density.'],
    goal:['Khảo sát số chỉ của đầu dò khi đổi cường độ dòng điện, số vòng và góc của cảm biến.',
      'Investigate the effects of current, turn count and sensor orientation on the measured field.'],
    limit:['Ống dây dài lí tưởng, lõi không khí, L = 0,50 m. Chỉ đo trong vùng giữa từ −12 đến +12 cm. Cửa sổ quan sát và mật độ vòng dây trên mô hình chỉ dùng để minh họa.',
      'Ideal long air-core solenoid, L = 0.50 m. Measurements are limited to the central region from −12 to +12 cm. The cutaway and winding density are illustrative.'],
    theory:['Đầu dò Hall đo thành phần cảm ứng từ dọc theo trục nhạy của nó. Xoay 90° cho số chỉ bằng 0 dù từ trường vẫn tồn tại. Đảo hai dây nguồn làm đổi chiều từ trường.',
      'A Hall probe measures the field component along its sensitive axis. Turning it through 90° gives zero even if a field is present. Swapping the supply leads reverses the field.'],
    steps:[
      ['Lắp ống dây và đầu dò, nối hai cọc A và B với nguồn.','Fit the coil and probe and wire posts A and B to the supply.'],
      ['Đặt đầu dò ở tâm. Tăng dòng điện từ 0 đến 5 A và ghi B theo I.','Centre the probe. Increase current from 0 to 5 A and record B against I.'],
      ['Giữ dòng điện ở 2 A. So sánh các góc 0°, 90° và 180°.','Keep the current at 2 A. Compare the readings at 0°, 90° and 180°.']
    ],
    latex:String.raw`B_{\parallel}=\mu_0\frac{NI}{L}\cos\alpha`,formula:'B∥ = μ₀NI cos α / L',
    sample:['Đầu dò đặt tại tâm · α = 0°','Probe at the centre · α = 0°'],
    readings:[['I','2','A'],['N','500',''],['B','2513.3','µT']]
  },
  young:{
    intro:['Lắp laser và khe đôi, dịch màn để đo khoảng cách giữa hai vân sáng liền kề.',
      'Set up the laser and double slit, then move the screen to measure adjacent bright fringes.'],
    goal:['Giữ nguyên bước sóng và khoảng cách hai khe để kiểm tra khoảng vân thay đổi theo khoảng cách đến màn.',
      'Keep the wavelength and slit separation fixed to investigate the effect of screen distance on fringe spacing.'],
    limit:['Hai khe hẹp kết hợp cùng pha, góc nhỏ, bỏ qua bao nhiễu xạ. Thước đọc tới 0,01 mm. Khe và vân được phóng đại để dễ quan sát.',
      'Two narrow coherent slits in phase, small angles, no diffraction envelope. Read to 0.01 mm. Slits and fringes are enlarged for visibility.'],
    theory:['Vân sáng xuất hiện khi hiệu đường đi bằng một số nguyên lần bước sóng. Khoảng vân bằng khoảng cách giữa hai cực đại liền nhau. Màn mờ có thể đọc từ cả hai phía, chiều dương theo mũi tên trên thước.',
      'A bright fringe occurs when the path difference is a whole number of wavelengths. Spacing is the distance between adjacent maxima. Read the translucent screen from either side, following the positive direction on the scale.'],
    steps:[
      ['Đặt laser, bản hai khe và màn vào ray. Bật laser.','Fit the laser, slit plate and screen to the rail. Turn on the laser.'],
      ['Chọn Vân sáng để xem gần. Đánh dấu vân giữa và một vân kề rồi ghi khoảng vân.','Inspect Fringes. Mark the central maximum and a neighbouring maximum, then record the spacing.'],
      ['Thay D bằng cách kéo chân màn, giữ a và λ không đổi. Đo lại và so sánh i/D.','Drag the screen base to change D while holding a and λ fixed. Measure again and compare i/D.']
    ],
    latex:String.raw`i=\frac{\lambda D}{a},\qquad \frac{I}{I_0}=\cos^2\left(\frac{\pi x}{i}\right)`,formula:'i = λD/a',
    sample:['Laser 550 nm · Hai khe cách nhau 0,40 mm','550 nm laser · Slit separation 0.40 mm'],
    readings:[['D','1.50','m'],['x₁','0.00','mm'],['i','2.06','mm']]
  },
  prism:{
    intro:['Xoay lăng kính và ống ngắm để đo góc lệch cực tiểu riêng của tia đỏ và tia tím.',
      'Rotate the prism and telescope to measure minimum deviation separately for red and violet light.'],
    goal:['Quan sát phổ dưới cùng góc tới và phân biệt góc tách phổ đó với chênh lệch hai cực tiểu.',
      'Observe a spectrum at one incidence angle and distinguish its angular width from the difference between the two minima.'],
    limit:['Khúc xạ theo Snell ở hai mặt. Chiết suất đỏ và tím là n̄ ∓ Δn/2, các màu giữa nội suy. Thang đọc 0,1°. Khi phản xạ toàn phần, tia phản xạ chỉ được vẽ tới mặt kế tiếp.',
      'Snell refraction at both interfaces. Red and violet have indices n̄ ∓ Δn/2 with intermediate colours interpolated. Read to 0.1°. A totally reflected ray is traced to the next face only.'],
    theory:['Tại cực tiểu, hai góc khúc xạ trong lăng kính bằng nhau. Từng màu có chiết suất riêng nên phải căn lại cả lăng kính và ống ngắm. Tâm ô phổ tương ứng với trục ống ngắm.',
      'At minimum deviation, the two internal angles are equal. Each colour has its own refractive index, so realign both prism and telescope. The centre of the spectral display follows the telescope axis.'],
    steps:[
      ['Lắp đèn chuẩn trực, lăng kính và ống ngắm. Bật đèn và chọn đỏ.','Mount the collimator, prism and telescope. Turn on the lamp and select red.'],
      ['Xoay tới khi r₁ = r₂ rồi căn tia đỏ vào giữa ô phổ. Đọc góc.','Rotate until r₁ = r₂, then centre the red ray in the spectral display. Read the angle.'],
      ['Chọn tím, căn lại và đọc lần hai. Ghi chênh lệch rồi thay Δn.','Select violet, realign and read again. Record the difference and vary Δn.']
    ],
    latex:String.raw`\delta_{\min}=2\arcsin[n\sin(A/2)]-A`,formula:'δmin = 2 arcsin[n sin(A/2)] − A',
    sample:['A = 50° · n̄ = 1,50 · Δn = 0,040','A = 50° · n̄ = 1.50 · Δn = 0.040'],
    readings:[['δᵣ','27.4','°'],['δᵥ','29.9','°'],['Δδ','2.5','°']]
  }
};
export function precisionPreview(item,lang){
  const entry=precisionEntries[item.id];
  if(!entry)return null;
  return {...item,description:entry.intro[lang],extra:false,
    learning:{goal:entry.goal[lang]},limit:entry.limit[lang],previewStateLabel:entry.sample[lang],
    formula:entry.formula,lesson:null,previewLatex:entry.latex,
    previewReadings:entry.readings.map(([label,value,unit])=>({label,value:lang?value:value.replace('.',','),unit}))};
}

precisionEntries.venturi={
  intro:["Lắp ống Venturi và áp kế vi sai.","Fit the Venturi tube and differential manometer."],
  goal:["Đo chênh áp có dấu giữa đoạn rộng và cổ hẹp.","Measure signed pressure difference between the wide section and throat."],
  limit:["Ống ngang, nước không nén được, bỏ qua tổn hao.","Horizontal tube, incompressible water, losses neglected."],
  theory:["p rộng−p cổ = ½ρ(v cổ²−v rộng²).","p wide−p throat = ½ρ(v throat²−v wide²)."],
  steps:[
    ["Đặt ống Venturi lên ray, gắn van điều tiết và nối ba ống áp kế vào cửa A, B, C.","Place the Venturi tube on the rail, fit the control valve and connect the three manometer tubes to ports A, B and C."],
    ["Mồi đầy nước, kiểm tra không còn bọt khí rồi chỉnh cặp cửa rộng–cổ hẹp cần đo.","Prime the water column, remove air bubbles and select the wide-section–throat pair to measure."],
    ["Bật bơm, chỉnh lưu lượng bằng van, đặt điểm không và đọc chênh áp khi dòng chảy ổn định.","Switch on the pump, set the flow with the valve, zero the gauge and read the pressure difference after the flow settles."],
    ["Đổi lưu lượng hoặc đảo hai dây áp kế, đo lại và so sánh dấu của Δp với phương trình Bernoulli.","Change the flow or swap the two pressure leads, measure again and compare the sign of Δp with Bernoulli's equation."]
  ],
  latex:String.raw`\Delta p=\frac12\rho(v_2^2-v_1^2)`,
  formula:"Δp = ½ρ(v₂² − v₁²)",
  sample:["Nước · A rộng 20 mm, B cổ 10 mm · Q = 0,60 L/s","Water · 20 mm wide A, 10 mm throat B · Q = 0.60 L/s"],
  readings:[["Q","0,60","L/s"],["v rộng","1,91","m/s"],["v cổ","7,64","m/s"],["Δp","27 300","Pa"]],
  standalone:true
};
