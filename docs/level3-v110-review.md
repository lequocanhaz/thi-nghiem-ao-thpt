# Chuyển thêm mười bài sang bàn 3D

Mốc [122 bài ở v108 và v109](./level3-v108-v109-review.md) tăng lên 132/300. Mỗi bài dưới đây mở tại đường dẫn chính và dùng chung thiết lập, sổ tay giữa 2D và 3D.

| Bài | Thao tác và số đo đối chiếu | Bằng chứng |
| --- | --- | --- |
| Định vị âm (`sound_tdoa`) | Lắp hai micrô trên cùng ray, kéo loa, đặt mốc và phát xung. Đặt loa ở hai phía đối xứng cho chênh thời gian +2,41524 và −2,41524 ms. | [Mô hình](../checks/acoustic-flight-practice-v110.mjs) · [Chrome](../checks/browser-acoustic-flight-v110.py) |
| Thời gian vang (`room_reverberation`) | Lắp lớp hấp thụ, loa và micrô. Tăng hệ số hấp thụ từ 0,20 lên 0,40 trong cùng buồng làm T60 giảm từ 0,53667 xuống 0,26833 s. | [Mô hình](../checks/acoustic-flight-practice-v110.mjs) · [Chrome](../checks/browser-acoustic-flight-v110.py) |
| Áp suất hơi (`vapor_pressure`) | Gắn mẫu lỏng, đuổi không khí, chỉnh áo nhiệt và đợi cân bằng. Với 40,7 kJ/mol, đo khoảng 18,229 kPa ở 330 K và 1,289 kPa ở 280 K. | [Mô hình](../checks/pressure-cell-practice-v110.mjs) · [Chrome](../checks/browser-pressure-cell-main-v110.py) |
| Đẳng nhiệt Van der Waals (`van_der_waals`) | Khoá buồng, kéo pít-tông rồi đọc hai áp kế. Tại 500 K và 2 L/mol, áp suất thật khoảng 20,329 bar. Bàn chặn đọc nhánh không ổn định ở 250 K và 0,15 L/mol. | [Mô hình](../checks/pressure-cell-practice-v110.mjs) · [Chrome](../checks/browser-pressure-cell-main-v110.py) |
| Tiến động con quay (`gyroscope`) | Gắn rôto và tay đòn rồi chỉnh tốc độ quay. Tăng từ 80 lên 160 rad/s làm tốc độ tiến động giảm từ 0,545 xuống 0,2725 rad/s. | [Mô hình](../checks/orbit-mechanics-practice-v110.mjs) · [Chrome](../checks/browser-orbit-mechanics-main-v110.py) |
| Trọng trường hành tinh quay (`rotating_planet`) | Đặt cân và dịch tới vĩ độ cần đo. Với tải 1 kg và chu kì 24 giờ, số chỉ tăng từ 9,78628041 lên 9,81997343 N khi chuyển từ xích đạo đến cực. | [Mô hình](../checks/orbit-mechanics-practice-v110.mjs) · [Chrome](../checks/browser-orbit-mechanics-main-v110.py) |
| Đường vòng nghiêng (`banked_turn`) | Lắp xe, cảm biến rồi thả trên vòng. Với bán kính 30 m và góc 30°, tốc độ khoảng 13,035 m/s làm số chỉ gia tốc ngang gần 0. Bàn báo khi xe trượt vì quá nhanh hoặc quá chậm. | [Mô hình](../checks/orbit-mechanics-practice-v110.mjs) · [Chrome](../checks/browser-orbit-mechanics-main-v110.py) |
| Giao thoa màng mỏng (`thin_film`) | Lắp màng, lọc bước sóng, chỉnh rồi đọc quang kế. Với dày 100 nm, chiết suất 1,4 và bước sóng 560 nm, cường độ chuẩn hoá bằng 1. | [Mô hình](../checks/interference-ring-practice-v110.mjs) · [Chrome](../checks/browser-interference-ring-three-v110.py) |
| Vân Newton (`newton_rings`) | Đặt thấu kính lên tấm phẳng và dịch đầu dò. Với bán kính cong 0,5 m và bước sóng 500 nm, vân tối ở bán kính 0,5 mm và 1 mm lần lượt thuộc bậc 1 và 4. | [Mô hình](../checks/interference-ring-practice-v110.mjs) · [Chrome](../checks/browser-interference-ring-three-v110.py) |
| Vân Airy (`airy_pattern`) | Lắp khẩu tròn và kéo cảm biến tìm vòng tối. Tăng đường kính khẩu từ 1 lên 2 mm làm bán kính vòng tối đầu giảm từ 0,671 xuống 0,3355 mm trong cùng thiết lập. | [Mô hình](../checks/interference-ring-practice-v110.mjs) · [Chrome](../checks/browser-interference-ring-three-v110.py) |

Mười bài có ca Chrome tại 1280, 390 và 320 px, gồm thao tác trực tiếp, trường hợp sai, giá trị biên, đo lặp, bàn phím, lưu sau tải lại và xuất dữ liệu. Nhãn thiết bị được kiểm tra ở 320 px bằng cảm ứng mô phỏng. Nghiệm thu giáo viên và điện thoại thật chưa có bằng chứng riêng.

Ba tác vụ Codex kiểm tra các nhóm áp suất, cơ học quay và giao thoa. Codex chính thực hiện hai bàn âm và tích hợp.
