# Bàn thí nghiệm 3D v104

Đã dựng 3D cho 31 bài còn lại trong nhóm 68 bài có bàn tương tác từ trước. Bốn bài đầu tiên từ giao diện cũ dùng bàn mới. Tổng cộng có 72 bài mở bàn 3D ở đường dẫn chính và còn 228 bài cần thay giao diện cũ.

## Nhãn trên điện thoại

Ở màn hình đến 620 px, bàn hiển thị tên hoặc số chỉ cạnh dụng cụ, giữ chữ ngang khi xoay bàn. Nhãn dùng chữ đậm cỡ 13 px trên nền tương phản, nằm trong khung và chừa chỗ cho nhau. Khi nhãn dài, tên được rút gọn để giữ phần số chỉ và đơn vị. Lớp chữ cho phép thao tác chạm xuyên qua. Bàn Ohm hiển thị nguồn, ampe kế, vôn kế và điện trở bằng chữ lớn. Các đồng hồ, áp kế, thước và cảm biến quan trọng của những nhóm đã dựng cũng dùng cùng cách hiển thị. [Kiểm tra nhãn ở 320, 390 và 1280 px](../checks/browser-mobile-apparatus-labels-v104.py)

## 31 bài được dựng 3D từ bàn tương tác có sẵn

| Bài | Thao tác được kiểm tra trên trang chính |
| --- | --- |
| Rơi tự do (`freefall`), Con lắc đơn (`pendulum`), Định luật Hooke (`hooke`), Ma sát (`friction`), Ném ngang (`horizontal`), Ném xiên (`projectile`) | Đặt hoặc chỉnh cổng đo, lắp vật, thả, chỉnh hướng phóng và đặt khay tại điểm rơi. Các bài dùng số đo thời gian, lực hay vị trí từ mô hình riêng. [Ca trình duyệt cơ học](../checks/browser-motion-benches-three-v104.py) |
| Phản xạ (`reflection`), Khúc xạ (`refraction`), Phản xạ toàn phần (`tir`), Gương cầu (`mirror`), Lăng kính (`prism`), Cường độ sáng (`inverse_square_light`), Cường độ âm theo khoảng cách (`intensity_distance`), Sóng cơ (`wave`) | Lắp quang cụ và đặt đầu dò, xoay nguồn hoặc gương, tìm ảnh trên ray, thay khoảng cách hoặc kích sóng. [Ca trình duyệt quang học và sóng](../checks/browser-ray-source-wave-three-v104.py) |
| Đẳng tích (`isochoric`), Đẳng áp (`isobaric`), Nguyên lí I (`firstlaw`), Nhiệt lượng kế (`calorimetry`), Nở dài (`thermalexpansion`), Dẫn nhiệt (`heattransfer`), Chuyển thể (`phasechange`), Nguội Newton (`newton_cooling`), Torricelli (`torricelli`) | Gắn bể và tải, khóa van, nén pít-tông, lắp đầu đo, đặt mẫu hoặc dịch khay để nhận tia nước. [Ca trình duyệt nhiệt và chất lỏng](../checks/browser-thermal-and-jet-three-v104.py) |
| Điện trường (`electric`), Từ trường của dây (`wire_field`), Ống dây (`solenoid`), Mạch RC (`capacitor`), Góc và từ thông (`flux_angle`), Hai bài Doppler (`doppler_source`, `doppler_observer`), Mức cường độ âm (`sound_level`) | Kéo điện tích và đầu dò, tự nối dây, đo từ trường có dấu, nạp/xả tụ, xoay vòng dây, lắp loa và micrô, phát xung hoặc hiệu chuẩn máy đo âm. [Ca trình duyệt điện, từ và âm](../checks/browser-field-acoustic-three-v104.py) |

## Bài bắt đầu chuyển từ giao diện cũ

- **Máy Atwood** (`atwood`). Móc hai quả cân, đặt cổng quang về phía vật đi xuống, đặt mốc rồi thả. Bàn chặn ghi khi thiếu tải, đặt cổng sai phía, chưa đặt mốc hoặc hai vật cân bằng. Với 1,0 kg và 1,5 kg, cổng ở 0,4 m đọc 0,6386 s và gia tốc +1,962 m/s². Đổi hai khối lượng cho gia tốc −1,962 m/s². [Đối chiếu công thức](../checks/atwood-practice-v104.mjs) · [Thao tác trình duyệt](../checks/browser-atwood-three-v104.py)
- **Ròng rọc động** (`pulley`). Móc tải, lắp số nhánh đỡ rồi kéo đầu dây. Cùng nâng 1 kg lên 0,5 m, đổi từ hai sang bốn nhánh làm lực giảm từ 4,905 N xuống 2,4525 N và quãng dây tăng từ 1 m lên 2 m. Cả hai lượt cho công 4,905 J. [Thao tác trình duyệt](../checks/browser-pulley-three-v104.py)
- **Chuyển động tròn đều** (`circular`). Lắp tay quay và khối lượng, đặt cổng quang trùng quỹ đạo rồi đợi hai lần vật cắt tia. Tăng gấp đôi vận tốc ở cùng bán kính làm lực hướng tâm tăng từ 3 N lên 12 N. [Đối chiếu công thức](../checks/circular-practice-v104.mjs) · [Thao tác trình duyệt](../checks/browser-circular-main-v104.py)
- **Phân giải hai vạch bằng cách tử** (`grating_resolution`). Mở khẩu độ để thay số khe chiếu sáng rồi đưa đầu dò tới đúng bậc. Bậc 1 với 500 khe ở 550 nm cho ngưỡng 1,1 nm. Bậc 3 với 2.000 khe cho ngưỡng khoảng 0,0917 nm. [Đối chiếu công thức](../checks/grating-resolution-practice-v104.mjs) · [Thao tác trình duyệt](../checks/browser-ray-source-wave-three-v104.py)

Cả 72 bàn mở được bằng WebGL ở 320, 390 và 1280 px. Các ca thao tác của 35 bài mới dùng cùng ba độ rộng để đối chiếu kết quả vật lí, trường hợp sai, giá trị biên, đo lặp, chuyển góc, lưu sau tải lại và xuất CSV/JSON. Cảm ứng trên màn hình hẹp dùng mô phỏng Chrome. Nghiệm thu giáo viên và điện thoại thật còn chờ. [Kiểm tra đường dẫn chính](../checks/browser-spatial-catalog-v102.py)

Ba tác vụ Codex hiệu chỉnh và thử riêng cơ học, quang học cùng sóng, và nhiệt cùng chất lỏng. Codex chính phụ trách nhãn điện thoại, nhóm điện từ và âm, các bàn Atwood và ròng rọc, rồi thử ghép các nhóm qua trang bài chính.
