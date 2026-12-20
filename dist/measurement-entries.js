// Independent classroom additions. The archived 300-entry catalogue, audio
// and book references keep their original IDs and definitions.
export const measurementEntries={
  laser_time:{
    grade:11,topic:'Quang học',
    name:['Đo tốc độ ánh sáng bằng xung laser','Measuring the speed of light with laser pulses'],
    intro:['Căn gương phản hồi và đo độ trễ giữa hai xung trên dao động kí.','Align a retroreflector and measure the delay between two pulses on an oscilloscope.'],
    tools:'laser laze xung tốc độ ánh sáng thời gian bay dao động ký máy hiện sóng gương phản xạ hồi quy đầu thu quang photodiode BNC speed of light time of flight tof pulse delay oscilloscope retroreflector',
    goal:['Đo tốc độ ánh sáng trong không khí từ độ dời của gương và độ trễ giữa hai lần thu xung.',
      'Measure the speed of light in air from the change in reflector distance and return time.'],
    theory:['Xung đi tới gương rồi quay lại. Dời gương thêm Δd làm quãng đường truyền tăng 2Δd. Lấy hiệu hai thời điểm thu để loại độ trễ cố định của mạch.',
      'Light goes to the reflector and back. Moving it by Δd changes the round trip by 2Δd. Subtracting a reference time removes the fixed electronic delay.'],
    steps:[
      ['Gắn đầu phát thu và gương. Cắm hai dây vào đúng kênh của dao động kí. Căn tâm gương.','Fit the transceiver and reflector. Connect the two scope channels and centre the reflector.'],
      ['Lấy mốc ở 30 cm. Trượt gương đến 150 cm rồi phát một xung.','Store a reference at 30 cm. Slide the reflector to 150 cm and send a pulse.'],
      ['Đặt con trỏ vào đỉnh phản hồi mới. Đọc Δt, ghi tốc độ và thử lại ở 180 cm.','Move the cursor to the new return peak. Read Δt, record the speed and repeat at 180 cm.']
    ],
    latex:String.raw`v=\frac{2(d-d_0)}{t-t_0},\qquad v_{\rm air}=\frac{c}{n_g}`,
    formula:'v = 2(d − d₀)/(t − t₀)',
    limit:['Không khí đồng nhất, chiết suất nhóm giả định 1,00027 và c = 299 792 458 m/s. Độ chia 1 cm và 0,01 ns. Tính tốc độ từ thời gian đã làm tròn. Chuyển động xung được chiếu chậm.',
      'Uniform air with assumed group index 1.00027 and c = 299,792,458 m/s. Resolution 1 cm and 0.01 ns. Speed uses the rounded times. Pulse travel is shown in slow motion.'],
    sample:['Mốc 30 cm · Gương tại 150 cm','Reference 30 cm · Reflector at 150 cm'],
    readings:[['Δd','1.20','m'],['Δt','8.01','ns'],['v','299625','km/s']]
  },
  spectrometer:{
    grade:11,topic:'Quang học',
    name:['Phân tích quang phổ bằng máy quang phổ số','Emission spectra with a digital spectrometer'],
    intro:['Lắp ống khí, thu ánh sáng qua sợi quang và đo bước sóng từng vạch phát xạ.','Fit a gas tube, collect its light through a fibre and measure emission wavelengths.'],
    tools:'máy đo phổ quang phổ vạch phát xạ ống phóng điện sợi quang bước sóng đèn khí hydro hydrogen hiđrô heli helium neon thuỷ ngân mercury CCD Balmer emission spectrum spectra spectrometer wavelength optical fiber',
    goal:['Xác định các vạch đặc trưng và nhận ra hai vạch gần nhau có thể nhập thành một đỉnh.',
      'Identify characteristic lines and investigate how limited resolution blends nearby lines.'],
    theory:['Khi nguyên tử chuyển từ mức năng lượng cao xuống mức thấp, nó phát photon có năng lượng hc/λ. Sau khi tán sắc, dãy cảm biến ghi cường độ theo bước sóng. Tín hiệu tối được trừ khỏi từng kênh.',
      'An atom dropping to a lower energy level emits a photon of energy hc/λ. A detector array records intensity by wavelength after dispersion. Dark counts are subtracted from each channel.'],
    steps:[
      ['Gắn ống khí, máy đo và sợi quang. Khi đèn tắt, đo tín hiệu tối.','Fit the gas tube, instrument and fibre. Record the dark signal with the lamp off.'],
      ['Bật đèn, quét phổ rồi kéo con trỏ đến đỉnh một vạch hoặc chọn vạch kế tiếp.','Turn on the lamp, scan the spectrum and drag the cursor onto a peak or select the next line.'],
      ['Ghi vài vạch, tắt đèn và đổi khí. Khi bão hòa, giảm thời gian tích phân rồi đo tối lại.','Record several lines, turn off the lamp and switch gases. If saturated, reduce integration time and repeat the dark measurement.']
    ],
    latex:String.raw`\Delta E=h\nu=\frac{hc}{\lambda}`,formula:'ΔE = hν = hc/λ',
    limit:['Phổ 380–760 nm gồm một số vạch trong không khí theo NIST. Cường độ tương đối mô phỏng, độ rộng nửa cực đại 3 nm, lấy mẫu 1 nm. Năng lượng gần đúng theo bước sóng đọc trên máy.',
      'Selected NIST air wavelengths between 380 and 760 nm. Illustrative relative intensities, 3 nm full width at half maximum, 1 nm sampling. Energy is approximated from the instrument wavelength.'],
    sample:['Hiđrô · Vạch đỏ','Hydrogen · Red line'],
    readings:[['λ','656','nm'],['ΔE','1.890','eV'],['FWHM','3','nm']]
  },
  rutherford:{
    grade:12,topic:'Hạt nhân',
    name:['Tán xạ hạt α – Thí nghiệm Rutherford','Alpha scattering – Rutherford experiment'],
    intro:['Xoay đầu dò quanh lá kim loại để đếm số hạt α lệch hướng.','Rotate the detector around a metal foil and count deflected alpha particles.'],
    tools:'Rutherford Geiger Marsden tán xạ alpha anpha hạt α lá vàng lá nhôm hạt nhân nguyên tử màn huỳnh quang detector scattering gold foil aluminium atom Coulomb',
    goal:['Đối chiếu tốc độ đếm với góc tán xạ và giải thích vì sao hạt bật ngược hiếm gặp.',
      'Compare angular count rates and explain why backscattering is rare.'],
    theory:['Hạt nhân đẩy hạt α do cả hai tích điện dương. Ở cùng năng lượng và cùng số hạt nhân trên một đơn vị diện tích, tốc độ đếm kì vọng tỉ lệ với Z² và giảm mạnh khi góc tán xạ tăng. Số đếm từng lần dao động quanh giá trị trung bình.',
      'Positive nuclei repel alpha particles. At fixed energy and areal number density, the expected rate scales as Z² and falls steeply with scattering angle. Individual counts fluctuate around the mean.'],
    steps:[
      ['Gắn cụm phát ảo, lá kim loại và đầu dò. Đóng nắp buồng đo.','Mount the simulated emitter, metal foil and detector. Close the chamber.'],
      ['Chọn vàng, đặt 60° và đo trong 10 s mô phỏng. Đọc số đếm rồi lặp lại ở 90°.','Select gold, set 60° and count for 10 simulated seconds. Read the count and repeat at 90°.'],
      ['Tăng thời gian đếm hoặc đổi lá nhôm. So sánh tốc độ đếm giữa các lần đo.','Increase the counting time or try aluminium. Compare the count rates between trials.']
    ],
    latex:String.raw`\frac{d\sigma}{d\Omega}=\left(\frac{zZke^2}{4E}\right)^2\frac{1}{\sin^4(\theta/2)}`,
    formula:'R ∝ Z² / [E² sin⁴(θ/2)]',
    limit:['Tán xạ Coulomb một lần, lá mỏng, hạt nhân đứng yên. Đầu dò nhỏ, hiệu suất 100%, bỏ qua nền. Các vệt là minh họa chọn lọc. Số đếm lấy mẫu Poisson, có thể bằng 0.',
      'Single Coulomb scattering by a thin foil with fixed nuclei. Small ideal detector, no background. Tracks are selected illustrations. A Poisson count can be zero.'],
    sample:['Vàng · 5 MeV · Tốc độ đếm kì vọng','Gold · 5 MeV · Expected count rate'],
    readings:[['θ','60','°'],['Z','79',''],['R','20.71','s⁻¹']]
  },
  surface_tension:{
    grade:10,topic:'Chất lưu',
    name:['Đo sức căng bề mặt bằng vòng kim loại','Measuring surface tension with a ring'],
    intro:['Nhúng vòng, kéo màng chất lỏng và đọc lực cực đại ngay trước khi màng đứt.','Immerse the ring, stretch the film and measure peak force just before rupture.'],
    tools:'du nouy du noüy lực căng mặt ngoài sức căng bề mặt màng nước vòng kim loại lực kế căng kế nước ethanol cồn meniscus tensiometer surface tension film metal ring',
    goal:['Từ lực kéo cực đại và đường kính vòng, xác định hệ số căng bề mặt của chất lỏng.',
      'Determine surface tension from the maximum pull and the ring diameter.'],
    theory:['Trừ trọng lượng vòng khô trước khi nhúng. Khi màng gần thẳng đứng, chất lỏng kéo dọc cả chu vi trong và ngoài của vòng. Với vòng mảnh thấm ướt hoàn toàn, tổng chiều dài tiếp xúc xấp xỉ 2πD.',
      'Tare the dry ring. A nearly vertical film pulls along both the inner and outer circumferences. For a thin, completely wetted ring, their combined length is approximately 2πD.'],
    steps:[
      ['Gắn lực kế và vòng, đặt cốc lên đế. Chỉnh về 0 khi vòng còn khô.','Mount the force gauge and ring, and seat the dish. Tare with the ring dry.'],
      ['Hạ vòng vào chất lỏng rồi nâng từ từ. Quan sát màng và mốc cực đại trên đồ thị.','Lower the ring into the liquid, then lift it slowly. Observe the film and peak on the graph.'],
      ['Khi màng đứt, đọc lực cực đại đã giữ lại và ghi kết quả. Thử đổi đường kính hoặc nhiệt độ.','After rupture, read the held peak and record the result. Vary diameter or temperature.']
    ],
    latex:String.raw`\gamma \simeq \frac{F_{\max}-F_{\rm dry}}{2\pi D}`,formula:'γ ≈ (Fmax − Fkhô)/(2πD)',
    limit:['Phương pháp vòng du Noüy lí tưởng. Vòng mảnh, bỏ qua hiệu chỉnh hình dạng và lực đẩy nổi. Đường biến thiên lực và màng được minh họa. Tính từ lực cực đại sau trừ bì, độ chia 0,01 mN.',
      'Ideal du Noüy ring. Thin wire, neglecting buoyancy and shape corrections. Film and force progression are illustrative. The calculation uses the tared peak at 0.01 mN resolution.'],
    sample:['Nước ở 20 °C · Vòng 40 mm','Water at 20 °C · 40 mm ring'],
    readings:[['D','40','mm'],['F','18.28','mN'],['γ','72.73','mN/m']]
  },
  reynolds:{
    grade:10,topic:'Chất lưu',
    name:['Thí nghiệm Reynolds – Dòng chảy tầng và dòng chảy rối','Reynolds experiment – Laminar and turbulent flow'],
    intro:['Chỉnh van, quan sát vệt màu và đo lưu lượng bằng ống đong.','Adjust the valve, follow the dye and measure flow with a graduated cylinder.'],
    tools:'osborne reynolds số re dòng chảy tầng rối chuyển tiếp nhớt động học bình ổn áp kim tiêm chất màu ống thủy tinh lưu lượng nước van laminar turbulent flow viscosity dye injector graduated cylinder',
    goal:['Từ thể tích hứng được trong một khoảng thời gian, tính tốc độ trung bình và số Reynolds. Đối chiếu với vệt màu.',
      'Find mean speed and Reynolds number from the collected volume and elapsed time, then compare with the dye streak.'],
    theory:['Với đường kính trong D và độ nhớt động học ν, số Reynolds là Re = vD/ν. Cùng một ống, khi tăng lưu lượng, vệt màu mảnh có thể dao động rồi trộn lẫn với nước. Độ nhớt thay đổi theo nhiệt độ.',
      'For bore D and kinematic viscosity ν, Re = vD/ν. As flow increases, a thin dye filament may waver and mix with the water. Viscosity changes with temperature.'],
    steps:[
      ['Lắp ống thử, bình màu và ống đong. Mở nước và bật màu.','Fit the test pipe, dye reservoir and measuring cylinder. Start the water and inject dye.'],
      ['Chỉnh van và quan sát vệt màu. Hứng nước trong thời gian đã chọn rồi đọc thể tích.','Adjust the valve and inspect the dye. Collect water for the selected interval and read its volume.'],
      ['Ghi Re và đặc điểm vệt màu. Đổi lưu lượng hoặc nhiệt độ rồi đo lại.','Record Re and the dye behaviour. Change the flow rate or temperature and repeat.']
    ],
    latex:String.raw`Q=\frac{V}{t},\quad v=\frac{4Q}{\pi D^2},\quad \mathrm{Re}=\frac{vD}{\nu}`,
    formula:'Q = V/t · v = 4Q/(πD²) · Re = vD/ν',
    limit:['Dòng nước trong ống tròn. Ngưỡng minh họa 2 300 và 4 000 thay đổi theo nhiễu đầu vào và độ nhám. Vệt màu minh họa chế độ chảy. Dung tích ống đong 500 mL.',
      'Water in a round pipe. Indicative thresholds 2,300 and 4,000 depend on inlet disturbance and roughness. Dye illustrates the flow regime. Cylinder capacity 500 mL.'],
    sample:['Nước 20 °C · Ống 10 mm · Thu trong 5 s','Water at 20 °C · 10 mm pipe · 5 s collection'],
    readings:[['V','100','mL'],['Q','20','mL/s'],['Re','2536','']]
  }
};
