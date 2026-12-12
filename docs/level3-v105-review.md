# Chuyển tiếp các bài giao diện cũ sang bàn 3D

Chín bài dưới đây đã thay giao diện cũ bằng bàn WebGL ngay trên đường dẫn bài. Cộng với [72 bài ở đợt v104](./level3-v104-review.md), bản v105 có 81 trong 300 bài dùng bàn thao tác 3D. Mỗi bài dùng chung thiết lập và sổ tay giữa hai góc nhìn 2D và 3D.

| Bài | Thao tác và số đo đối chiếu | Kiểm tra |
| --- | --- | --- |
| Tổng hợp hai lực (`vector_sum`) | Móc hai lực kế vào vòng, kéo theo hai hướng và gắn đầu dò. Hai lực vuông góc 3 N và 4 N cho hợp lực 5 N. | [Công thức](../checks/force-table-practice-v105.mjs) · [Trình duyệt](../checks/browser-force-table-three-v105.py) |
| Phân tích lực theo hai trục (`vector_components`) | Lắp từng đầu dò rồi kéo lực kế. Với lực 3 N, xoay từ 0° đến 90° chuyển số chỉ từ cặp 3 N, 0 N sang 0 N, 3 N. | [Công thức](../checks/force-table-practice-v105.mjs) · [Trình duyệt](../checks/browser-force-table-three-v105.py) |
| Mômen lực theo góc đặt lực (`torque_angle`) | Gắn thanh, trượt vòng đặt lực rồi kéo lực kế. Lực 30 N ở mốc 3 m cho 0 N·m khi song song và 90 N·m khi vuông góc. | [Công thức](../checks/torque-angle-practice-v105.mjs) · [Trình duyệt](../checks/browser-torque-angle-three-v105.py) |
| Cân trong thang máy (`elevator`) | Đặt tải lên cân, đóng cửa, chạy cabin và đọc trong lượt chuyển động. Tải 2 kg tại gia tốc +2 và −2 m/s² cho 23,62 và 15,62 N. Cân về 0 N tại giới hạn rơi tự do. | [Công thức](../checks/elevator-practice-v105.mjs) · [Trình duyệt](../checks/browser-elevator-main-v105.py) |
| Phanh xe (`braking`) | Gắn phanh, đặt cổng quang và thả xe. Khi giữ 5 m/s², tăng tốc độ đầu từ 10 lên 20 m/s đổi quãng dừng từ 10 lên 40 m. Bàn báo nếu đường thử ngắn hoặc xe dừng trước cổng. | [Công thức](../checks/braking-practice-v105.mjs) · [Trình duyệt](../checks/browser-braking-main-v105.py) |
| Cách tử nhiễu xạ (`grating`) | Lắp bản cách tử, bật nguồn và xoay đầu dò tìm cực đại. Với 1.000 vạch/mm và 500 nm, cực đại bậc 2 đạt giới hạn 90° và không có bậc 3. | [Công thức](../checks/grating-practice-v105.mjs) · [Trình duyệt](../checks/browser-grating-three-v105.py) |
| Bản trễ pha và phân cực elip (`wave_plate`) | Xoay bản trễ và đo sáu kênh. Với góc 45°, trễ 90° cho phân cực tròn một chiều, trễ 270° đảo chiều. Tháo bản phân tích tròn thì hai kênh R/L chưa hợp lệ. | [Công thức](../checks/wave-plate-practice-v105.mjs) · [Trình duyệt](../checks/browser-wave-plate-three-v105.py) |
| Chu trình Carnot (`carnot`) | Ghép đúng bể nhiệt hoặc áo cách nhiệt rồi thực hiện lần lượt bốn hành trình pít-tông. Hai cặp nhiệt độ nóng/lạnh 600/300 K và 1.000/200 K lần lượt cho hiệu suất 50% và 80%. | [Công thức](../checks/carnot-practice-v105.mjs) · [Trình duyệt](../checks/browser-carnot-main-v105.py) |
| Nén khí đoạn nhiệt (`adiabatic`) | Lắp áo cách nhiệt, khóa van, gắn cảm biến rồi kéo pít-tông. Nén khí 300 K xuống ¼ thể tích cho 522,3 K và 579,05 kPa. | [Công thức](../checks/adiabatic-practice-v105.mjs) · [Trình duyệt](../checks/browser-adiabatic-main-v105.py) |

## Phạm vi kiểm tra

Các bài trong bảng qua kiểm tra công thức độc lập, thiết lập sai, giá trị biên và đo lặp. Ca trình duyệt thực hiện thao tác trên đúng đường dẫn bài ở 320, 390 và 1280 px. Cảm ứng màn hình hẹp dùng mô phỏng Chrome. Các ca kiểm tra lưu sau tải lại và tệp CSV/JSON. Giáo viên, điện thoại thật và Safari chưa có kết quả nghiệm thu riêng.

Ba tác vụ Codex phụ trách các nhóm cơ học chuyển động, quang học và nhiệt động lực học. Codex chính tích hợp các nhóm, dựng ba bàn lực, kiểm tra lại Ohm và chạy kiểm tra toàn danh mục bàn 3D.
