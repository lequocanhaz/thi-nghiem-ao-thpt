# Bàn cơ học, điện và vật lí hiện đại

V120 thêm 41 bài sau [237 bài ở v119](./level3-v119-review.md). Từng ID có phép đối chiếu khác với hàm tính của bàn, thử thao tác sai, giá trị biên và phép đo lặp. Trên Chrome đã thử tương tác từ trang chính ở 1280 px bằng chuột, 390 và 320 px bằng cảm ứng mô phỏng. Các ca kiểm tra gồm bàn phím, đổi 2D/3D, ghi số đo, tải lại và xuất CSV/JSON. Lũy kế có 278 bài có bằng chứng phần mềm.

## Cơ học

| Bài | Thao tác và phép đo |
| --- | --- |
| `double_incline`, `free_wedge` | Lắp hai nhánh nghiêng hoặc đặt vật trên nêm di động. Đo gia tốc và lực căng hoặc phản lực. |
| `ladder_balance`, `beam_supports` | Tựa thang hoặc đặt dầm lên hai gối. Dịch tải, kiểm tra điều kiện trượt và phản lực. |
| `three_strings`, `slide_tip` | Đặt nút dây và lực kế, hoặc chọn độ cao điểm đẩy. Đo lực căng hoặc ngưỡng trượt và lật. |
| `accelerating_pendulum`, `atwood_inertia` | Đo góc lệch của dây dọi trên xe và gia tốc hệ ròng rọc có quán tính. |

Đã thử 1.572 lượt đúng, 5.016 trường hợp bị chặn và 24 lượt giao diện. Đã dời nhãn ra khỏi mặt dốc. [Kiểm tra mô hình](../checks/mechanics-rig-practice-v120.mjs) · [Chrome](../checks/browser-mechanics-rig-v120.py)

## Mạch xoay chiều và phép đo

| Bài | Thao tác và kết quả mẫu |
| --- | --- |
| `ac`, `rlc_resonance`, `rlc_bandwidth` | Dời mốc thời gian, quét tần số và đổi điểm đo. Điện áp 12 V ở 0 s và 0 V ở 0,25 s. Băng thông mẫu 100/π Hz. |
| `ac_capacitance_bridge` | Cầu mất cân bằng chặn ghi. Cân bằng lại với hai mẫu thu được 0,1 và 0,2 µF. |
| `transformer`, `meter_loading` | Đổi cuộn để đo 6, 12 và 30 V. Vôn kế 1 kΩ cho 7,5 V so với 8 V khi chưa mắc tải. |

Đã thử 1.614 trường hợp đối chiếu và 18 lượt giao diện. [Kiểm tra mô hình](../checks/ac-instruments-practice-v120.mjs) · [Chrome](../checks/browser-ac-instruments-v120.py)

## Quang điện và lượng tử

Học sinh chạm vào các dụng cụ mờ để lắp và di chuyển đầu dò. Tám bài khảo sát điện áp hãm (`photoelectric`), bước sóng vật chất (`debroglie`), vạch phát xạ (`hydrogen_lines`), năng lượng còn lại sau va chạm (`franck_hertz`), độ dịch bước sóng (`compton_scattering`), góc tán xạ (`electron_bragg`), mật độ xác suất (`quantum_box`) và lực bức xạ (`radiation_pressure`). Đã kiểm 2.603 giá trị độc lập, 1.607 điều kiện chặn và 24 lượt giao diện, gồm tiếng Anh ở hai chiều rộng nhỏ. [Kiểm tra mô hình](../checks/quantum-bench-practice-v120.mjs) · [Chrome](../checks/browser-quantum-bench-v120.py)

## Điện trường và dòng điện

| Bài | Thao tác và phép đo |
| --- | --- |
| `connected_spheres`, `conducting_shell` | Nối hai cầu, kiểm tra chia điện tích. Quét đầu dò qua khoang và kim loại. Điện trường trong kim loại bằng 0. |
| `coaxial_capacitor`, `spherical_capacitor` | Đặt hai bản, đổi bán kính và đo 40,13 pF hoặc 4,7685 pF ở cấu hình ban đầu. Bàn chặn bản chạm nhau. |
| `uniform_field`, `dipole_torque` | Đặt và nối hai cực, thả hạt hoặc xoay lưỡng cực. Đo lực có dấu hoặc mômen. |
| `electric_turning`, `charge_quantization`, `drift` | Thay vận tốc đầu để tìm điểm quay, cấp một số nguyên electron hoặc đổi dòng qua dây đồng để đo tốc độ trôi. |

Đã đối chiếu 928 phép đo lặp hợp lệ và thử 27 lượt giao diện. [Kiểm tra mô hình](../checks/charge-station-practice-v120.mjs) · [Chrome](../checks/browser-measurement-stations-v120.py)

## Từ trường và cảm ứng

| Bài | Thao tác và phép đo |
| --- | --- |
| `magnetic`, `induction` | Lắp nam châm và dây hoặc vòng quay. Xoay dây để đo lực. Quét thời điểm để so pha của từ thông và suất điện động. |
| `wire_pair`, `ampere_loop`, `hall_voltage` | Dời hai dây, quét một vòng hoặc đảo chiều từ trường qua bản Hall. Kiểm tra dấu và đơn vị của từng kết quả. |
| `sliding_rod`, `magnetic_braking` | Kéo thanh với tốc độ có dấu hoặc thả cho chuyển động chậm dần. Đo lực, vận tốc và nhiệt. |
| `coil_entering_field`, `mutual_induction`, `faraday_disk` | Dịch khung qua mép trường, điều chỉnh ghép từ hoặc đổi tốc độ đĩa. Đo điện áp và dòng theo từng mạch. |

Đã đối chiếu 1.056 phép đo và thử 30 lượt giao diện. Đã sửa hướng ban đầu của cuộn quay và phía tích tụ hạt tải của bản Hall. [Kiểm tra mô hình](../checks/magnetic-station-practice-v120.mjs) · [Chrome](../checks/browser-measurement-stations-v120.py)

Các hình động mô phỏng tiến trình thu số liệu. Một số hình thu gọn tỉ lệ không gian, số hạt hoặc thời gian. Dùng thang chia và số đọc để định lượng. Kiểm tra thiết bị thật và đánh giá giáo viên có mục riêng trong [hồ sơ 300 bài](./level3-v84/catalog-audit.csv).
