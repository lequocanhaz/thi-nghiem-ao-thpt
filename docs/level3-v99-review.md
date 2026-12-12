# Dụng cụ trên trang thí nghiệm chính v99

Chrome mở 44 đường dẫn bài gốc ở 1280, 390 và 320 px để kiểm tra tiêu đề, bộ chọn bài, vị trí thanh điều hướng và độ tràn ngang. Một lượt bổ sung ở 390 px chuyển sang tiếng Anh trong giao diện rồi xác nhận cả 44 tiêu đề và sổ tay. [Kiểm tra đường dẫn danh mục](../checks/browser-primary-catalog-v99.py)

## Tìm kiếm và bàn Ohm 3D

Các truy vấn “định luật ohm”, “dinh luat ohm”, “ampe ke” và “ohm” đều tìm được đúng bài. Thư viện có thêm từ khóa theo dụng cụ, như đầu dò Hall, cổng quang, bản khe, đồng hồ so, kính phân cực và micrô. Từ trùng chính xác với tên dụng cụ được xếp trước từ chỉ trùng một phần tiêu đề. [Kiểm thử tìm kiếm](../checks/catalog-search-v59.mjs)

Mạch hở và nối tắt chặn ghi. Sau khi nối dây trên bàn 3D, điện trở 10 Ω cho 0,600 A ở 6 V và 0,900 A ở 9 V. Hai số đo, sơ đồ nối dây và ghi chú được giữ khi đổi góc nhìn và tải lại. Luồng đi từ tìm kiếm đến đo được kiểm tra bằng chuột 1440 px và cảm ứng mô phỏng ở 390 và 320 px. [Kiểm thử Ohm và sổ tay](../checks/browser-lab-main-v98.py)

Kiểm tra hồi quy trên trình duyệt xác nhận số đo được giữ sau tải lại ở chín bài đã có. Ca Ohm xuất được phiên mô phỏng cũ. Ca Khí lí tưởng xuất CSV và JSON, giữ dữ liệu khi gặp tệp sai rồi nhập lại phiên đúng. [Kiểm tra hồi quy sổ tay](../checks/browser-practice-v94.py)

## Các nhóm mới

- **Xe trượt.** Chuyển động thẳng đều, Chuyển động biến đổi đều, Định luật II Newton và Mặt phẳng nghiêng dùng ray, cổng quang và đồng hồ chung. Bộ thả, bộ kéo hoặc mặt nghiêng được lắp theo từng bài. Kiểm tra 441 số đo và chín ca cổng quang. Chrome xác nhận xe thẳng đều tới 3,5 m sau 1,75 s, xe có thể đổi chiều, lực −4 N lên xe 2 kg cho gia tốc −2 m/s², và mặt nghiêng 40° với hệ số ma sát 0 cho gia tốc 6,31 m/s². Các ca thử dùng chuột, bàn phím và cảm ứng mô phỏng ở 320, 390 px. [Kiểm thử mô hình](../checks/cart-track-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-cart-track-main-v99.py)
- **Thanh kim loại.** Sự nở dài vì nhiệt dùng đồng hồ so và mốc 20 °C. Dẫn nhiệt qua thanh dùng hai môi trường nhiệt và phép đo trong cửa thời gian đã chọn. Kiểm tra 180 cấu hình nở dài và 3.072 mẫu dẫn nhiệt. Chrome ở 1120, 390 và 320 px chặn đọc trước thời điểm phù hợp, ghi độ nở 0,960 mm ở 100 °C, đo 12,80 W ở hai đầu 100 °C và 20 °C, rồi xác nhận tải lại và tải tệp CSV/JSON. [Kiểm thử mô hình](../checks/thermal-bars-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-thermal-bars-main-v99.py)
- **Quang học.** Phân cực ánh sáng đo 80, 40 và 0 W/m² ở 0°, 45° và 90°. Xoay gương yêu cầu đặt mốc và hứng tia trước khi ghi. Góc xoay 15° và 30° cho độ lệch tia 30° và 60°. Kiểm tra chuột và bàn phím ở 1152 px, cảm ứng mô phỏng ở 390 và 320 px. [Mô hình và số đo](../checks/optical-instruments-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-optical-instruments-main-v99.py)
- **Doppler.** Lắp loa, dời micrô rồi chờ đầu thu nhận đủ sáu xung. Với nguồn 440 Hz, khi loa tiến ở 30 m/s, micrô ghi 482,2 Hz. Khi loa đứng yên và micrô đi xa hoặc tiến lại ở 30 m/s, micrô ghi 401,5 Hz hoặc 478,5 Hz. Ở ca biên 48 m, đầu thu lùi 100 m/s vẫn bắt đủ xung từ nguồn 100 Hz trong vùng quan sát và ghi 70,8 Hz. Kiểm tra 135 cấu hình vật lí, kéo micrô, chặn ghi sớm, xuất CSV/JSON và tải lại. [Mô hình và số đo](../checks/doppler-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-doppler-main-v99.py)
- **Mức cường độ âm.** Lắp bộ phát, đưa micrô vào vùng đo và đặt mốc bằng tín hiệu chuẩn. Chrome dùng chuột ở 1280 px và cảm ứng mô phỏng ở 390 và 320 px để đặt micrô, từ chối đọc ngoài vùng, đo 0, 60 và 70 dB, xuất CSV/JSON và tải lại. Kiểm tra 303 cấu hình trên dải cường độ của danh mục. [Mô hình và số đo](../checks/sound-level-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-sound-level-main-v99.py)
- **Ném ngang và ném xiên.** Lắp bộ phóng và dịch khay hứng đến điểm rơi. Khay đặt lệch hoặc thang đo vượt giới hạn chặn ghi. Ném ngang từ 5 m với 4 và 8 m/s cho tầm xa 4,04 và 8,08 m, cùng thời gian 1,01 s. Ném xiên ở 8 m/s cho tầm xa bằng nhau 5,65 m ở 30° và 60°, còn 45° đạt 6,52 m. Đối chiếu độc lập 88 lần phóng. Kiểm tra chuột, bàn phím, kéo bằng cảm ứng mô phỏng, xuất CSV/JSON và tải lại ở 1280, 390 và 320 px. [Mô hình và số đo](../checks/ball-flight-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-ball-flight-main-v99.py)
- **Nóng chảy của nước đá và sự nguội theo Newton.** Lắp cốc, đặt mẫu và đầu dò vào mẫu. Với 20 g nước đá ban đầu ở −10 °C, nguồn 500 W cho 0 °C sau 5 s với 31,1% đã tan, rồi 4,78 °C sau 15 s. Mẫu 80 °C trong phòng 25 °C với hệ số 0,1 s⁻¹ còn 70,03 °C ở 2 s và 61,87 °C ở 4 s. Đầu dò ngoài cốc hoặc sát thành chặn ghi. Đối chiếu 1.196 số đo nóng chảy và 1.494 số đo nguội. Chrome kiểm tra thao tác, dự đoán, kết luận, tải lại và xuất CSV/JSON ở 1120, 390 và 320 px. [Mô hình và số đo](../checks/temperature-process-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-temperature-process-main-v99.py)
- **Gương cầu và lăng kính.** Bàn gương dùng màn để tìm ảnh thật và kim thị sai để xác định ảnh ảo. Chrome xác nhận +40 cm với gương lõm khi vật ở 40 cm, −20 cm khi vật ở 10 cm và −10 cm với gương lồi ở ca đối chiếu. Vật ở tiêu điểm chặn ghi. Bàn lăng kính yêu cầu tự xoay và đọc từng màu. Lăng kính 50° với chiết suất trung tâm 1,50 và độ chênh 0,04 cho lệch cực tiểu 27,4° và 29,9°. Ghi một màu, đầu dò lệch hoặc phản xạ toàn phần đều chặn ghi. Đối chiếu 120 cấu hình gương và 60 cấu hình lăng kính. Chrome ở 1280, 390 và 320 px xác nhận kéo tay đo, nhập bằng bàn phím, tải lại và xuất CSV/JSON. [Mô hình và số đo](../checks/image-optics-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-image-optics-main-v99.py)

- **Áp suất theo độ sâu.** Lắp bể và đầu dò, rót chất lỏng rồi đặt mốc tại mặt thoáng. Áp kế chặn đọc khi chưa đặt mốc hoặc đầu dò nằm trong không khí. Ở độ sâu 2 m, nước cho áp suất dư 19,62 kPa và chất lỏng 1.200 kg/m³ cho 23,54 kPa. Ở giới hạn 5 m, nước cho 49,05 kPa. Đối chiếu 6.324 số đo bằng công thức thủy tĩnh. Chrome ở 1280, 390 và 320 px kiểm tra chuột, bàn phím, cảm ứng mô phỏng, dữ liệu sau tải lại và hai tệp xuất. [Mô hình và số đo](../checks/pressure-practice-v99.mjs) · [Kiểm thử trình duyệt](../checks/browser-pressure-main-v99.py)

Các tác vụ cơ học, nhiệt học và quang học kiểm tra các nhóm riêng. Tác vụ quang học cũng đối chiếu độc lập thời điểm xung đến và quãng đường đầu thu trong hai bài Doppler. Nghiệm thu giáo viên và thiết bị thật còn chờ.

## Nhóm dụng cụ cho 256 bài còn lại

Mỗi mã xuất hiện trong một nhóm. Các bài trong cùng nhóm có thể dùng chung cách thao tác và bộ đọc, với điều kiện lắp và phép đo riêng theo hiện tượng.

| Dụng cụ dùng chung | Mã bài |
| --- | --- |
| Ray xe, khay va chạm và cảm biến lực | `energy`, `collision`, `work`, `impulse`, `average_speed`, `braking`, `contact_carts`, `collision_2d`, `newton_cradle`, `moving_wall`, `collision_spring` |
| Bàn véc-tơ, lực kế và giá treo | `vector_sum`, `vector_components`, `relative_motion`, `drag_fall`, `atwood`, `pulley`, `elevator`, `table_hanging`, `free_wedge` |
| Máng nghiêng, vật lăn và bàn mômen | `banked_turn`, `torque_angle`, `rolling`, `double_incline`, `ladder_balance`, `beam_supports`, `three_strings`, `slide_tip`, `rolling_race`, `elastic_modulus` |
| Bàn quay, dây cuốn và cổng quang | `circular`, `vertical_circle`, `rotational_inertia`, `angular_accel`, `ballistic_pendulum`, `yoyo_drop`, `angular_momentum`, `atwood_inertia`, `gyroscope`, `accelerating_pendulum` |
| Bàn quỹ đạo, mốc vị trí và đồng hồ | `gravitational_force`, `orbit`, `escape_speed`, `kepler`, `rotating_planet`, `elliptic_orbit`, `binary_orbit`, `hohmann`, `tidal_gradient` |
| Giá lò xo, bộ kích và cảm biến chuyển vị | `damped`, `resonance`, `spring_period`, `oscillator_energy`, `phase_difference`, `spring_parallel`, `spring_series`, `resonance_power`, `vibration_absorber`, `base_isolation`, `parametric_oscillation`, `duffing`, `van_der_pol`, `spring_energy` |
| Giá con lắc và cổng quang | `coupled_pendulums`, `large_pendulum`, `physical_pendulum`, `torsion_pendulum` |
| Ống thủy tinh, bình chất lỏng và thước mức | `u_tube_oscillation`, `communicating`, `capillary_rise` |
| Máy phát sóng, dây và đầu dò | `standing`, `string_speed`, `string_resonance`, `standing_phase`, `reflection_wave`, `wave_packet`, `string_boundary`, `bead_scattering`, `string_power`, `dispersive_packet` |
| Bể sóng, bộ phát và lưới sóng | `interference`, `water_refraction`, `mach_cone` |
| Loa, ống cộng hưởng và micrô | `sound`, `beat`, `open_pipe`, `closed_pipe`, `intensity_distance`, `helmholtz`, `harmonic_timbre`, `room_reverberation`, `sound_tdoa` |
| Nguồn DC, dây nối, vôn kế và ampe kế | `internalresistance`, `bridge`, `potentiometer`, `voltage_divider`, `kirchhoff_loop`, `meter_loading`, `max_power`, `battery_series`, `battery_parallel`, `two_meshes`, `star_delta`, `resistor_ladder`, `unbalanced_bridge`, `thevenin_norton`, `emf_compensation` |
| Mẫu dây, kẹp Kelvin và nguồn dòng | `joule`, `resistivity`, `drift`, `wire_stretch`, `kelvin_four_wire` |
| Điện kế, hộp điện trở và chuẩn điện áp | `ammeter_shunt`, `voltmeter_design` |
| Máy phát tín hiệu, diode và máy hiện sóng | `diode_model`, `half_rectifier`, `bridge_rectifier`, `rectifier_filter`, `zener_regulator`, `diode_clipper`, `flyback_diode` |
| Bộ linh kiện RC/RL/RLC và máy hiện sóng | `rc_meter_loading`, `two_stage_rc`, `rc_square`, `rc_lowpass`, `rc_highpass`, `ac_capacitance_bridge`, `ac`, `inductor_energy`, `rl_response`, `lc_oscillator`, `rlc_resonance`, `rlc_free`, `rlc_bandwidth`, `power_factor` |
| Nam châm, cuộn dây, la bàn và đầu dò Hall | `magnetic`, `wire_pair`, `ampere_loop`, `loop_axis`, `helmholtz_coils`, `finite_solenoid`, `toroid`, `compass_coil`, `hall_voltage` |
| Mạch cảm ứng, nam châm và cuộn thu | `induction`, `transformer`, `sliding_rod`, `magnetic_braking`, `coil_entering_field`, `mutual_induction`, `faraday_disk` |
| Súng hạt, bộ tạo trường và màn ghi quỹ đạo | `lorentz`, `velocity_selector`, `mass_spectrometer`, `cyclotron`, `magnetic_helix`, `electric_turning`, `franck_hertz` |
| Bộ phát sóng điện từ, tấm vật liệu và đầu thu | `em_plane_wave`, `poynting_energy`, `transmission_reflection`, `skin_depth`, `radiation_pressure` |
| Buồng hạt, đầu đếm và lá hấp thụ | `decay`, `decay_chain`, `gamma_attenuation`, `poisson_counting` |
| Bàn va chạm hạt và máy phân tích năng lượng | `binding_energy`, `alpha_recoil`, `reaction_threshold`, `compton_scattering` |
| Xi lanh khí, pít-tông và cảm biến p/V/T | `isobaric`, `adiabatic`, `van_der_waals`, `firstlaw`, `carnot`, `otto_cycle`, `diesel_cycle`, `stirling_regenerator`, `refrigerator`, `brayton_cycle`, `vapor_pressure` |
| Buồng phân tử, camera và bộ lấy mẫu vận tốc | `kinetic`, `maxwell_distribution`, `two_level_boltzmann`, `brownian_motion` |
| Bàn trao đổi nhiệt, nhiệt kế và công tơ | `convection_radiation`, `radiative_balance`, `layered_wall`, `transient_heat_bar`, `seebeck` |
| Bơm, ống dòng và đồng hồ áp suất/lưu lượng | `hydraulic_press`, `torricelli`, `venturi`, `siphon`, `poiseuille` |
| Bể chất lỏng, vật nổi, bi và cổng đo | `metacentric`, `stokes_settling` |
| Nguồn sáng, điện kế và tế bào quang điện | `photoelectric` |
| Máy quang phổ, mẫu đèn và đầu đếm vạch | `hydrogen_lines` |
| Nguồn sóng hạt, màn và đầu đếm vị trí | `debroglie`, `electron_bragg`, `quantum_box` |
| Ray quang, bản môi trường và đầu dò góc | `ray_slab`, `apparent_depth`, `brewster`, `fiber_acceptance` |
| Ray ảnh, vật sáng, bộ thấu kính và màn | `lens_power`, `lenses_contact`, `magnifier`, `telescope`, `microscope`, `pinhole`, `separated_lenses`, `camera_defocus`, `eye_correction`, `spherical_aberration`, `chromatic_lens` |
| Nguồn sáng, cách tử/khe và màn vân | `grating`, `resolving_power`, `airy_pattern`, `finite_double_slit`, `grating_resolution` |
| Ray giao thoa, gương, bản mỏng và đầu dò | `thin_film`, `newton_rings`, `michelson`, `fabry_perot`, `fringe_visibility` |
| Bản phân cực, bản làm lệch pha và quang kế | `wave_plate`, `photoelasticity`, `inverse_square_light` |
| Bàn điện trường, điện tích mẫu và đầu dò thế | `uniform_field`, `potential_point`, `potential_pair`, `dipole_torque`, `charged_ring`, `charged_rod`, `charged_disk`, `charged_solid_sphere`, `charged_plane`, `equipotential_map`, `three_charge_energy`, `electric_work_paths` |
| Bản dẫn, tụ điện, điện môi và điện kế | `capacitor_plate`, `dielectric`, `capacitor_series`, `capacitor_parallel`, `capacitor_force`, `charge_quantization`, `connected_spheres`, `conducting_shell`, `coaxial_capacitor`, `spherical_capacitor`, `isolated_dielectric`, `layered_dielectric`, `charge_sharing` |
