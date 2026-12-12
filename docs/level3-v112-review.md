# Bàn bản tụ, quỹ đạo, giao thoa kế và chất lỏng

Đợt này chuyển thêm 14 bài từ [mốc 135 bài ở v111](./level3-v111-review.md), nâng tổng số lên 149/300. Các thí nghiệm mở bàn 3D ngay tại đường dẫn gốc và dùng chung dữ liệu với góc nhìn 2D. Trong khối lượng 211 bài giao diện cũ, đã chuyển 60 bài và còn 151.

## Bản tụ và điện môi

| Bài | Thao tác và ví dụ |
| --- | --- |
| Tụ phẳng (`capacitor_plate`) | Lắp hai bản, kéo bản phải trên ray và đọc điện dung. Khe 1 mm cho khoảng 88,542 pF với diện tích 100 cm². Giảm khe còn 0,5 mm làm điện dung gấp đôi. |
| Lực hút giữa bản tụ (`capacitor_force`) | Gắn cảm biến và đặt mốc lúc ngắt nguồn. Ở 12 V, giảm khe 1 mm còn 0,5 mm làm lực tăng từ khoảng 6,375 lên 25,500 µN. |
| Điện môi nối nguồn (`dielectric`) | Đo với không khí, chèn tấm điện môi và giữ điện áp nguồn. Với 100 pF ban đầu và 12 V, tấm có hằng số 3 làm điện tích tăng từ 1,2 lên 3,6 nC. |
| Điện môi khi tụ cô lập (`isolated_dielectric`) | Nạp trước rồi ngắt nguồn. Giữ 1 nC trên tụ ban đầu 50 pF, khi chèn tấm có hằng số 3 thì điện áp giảm từ 20 xuống khoảng 6,667 V. |
| Hai lớp điện môi (`layered_dielectric`) | Gắn đủ hai lớp và đo hai trường. Với hai lớp dày 1 mm, hằng số 2 và 4, nguồn 12 V cho số đo 8 và 4 V/mm. |

Đã đối chiếu 320 thiết lập theo công thức điện dung, trường, lực và năng lượng. Cả năm bài qua ca thao tác Chrome ở 1280, 390 và 320 px, gồm kéo bản tụ hoặc chèn điện môi, chặn thiết lập sai, số đo biên, đo lại, lưu và xuất CSV/JSON. [Mô hình](../checks/plate-cell-practice-v112.mjs) · [Trình duyệt](../checks/browser-plate-cell-v112.py)

## Giao thoa kế

| Bài | Thao tác và ví dụ |
| --- | --- |
| Michelson (`michelson`) | Lắp gương và bộ tách chùm, cân hai nhánh rồi đặt mốc. Dịch gương 0,25 µm tại bước sóng 500 nm làm hiệu đường quang đổi 0,5 µm và đếm được một vân. |
| Fabry–Pérot (`fabry_perot`) | Gắn buồng hai gương, căn thẳng và dịch khe. Với khe 0,25 µm và bước sóng 500 nm, độ truyền tại cộng hưởng bằng 1. |
| Độ tương phản vân (`fringe_visibility`) | Quét đầu dò tìm cực đại và cực tiểu trước khi ghi. Cùng đường đi, đổi tỉ số cường độ từ 1 sang 4 làm độ tương phản giảm từ 1 xuống 0,8. |

[Mô hình](../checks/interferometer-lab-practice-v112.mjs) · [Trình duyệt](../checks/browser-interferometer-lab-three-v112.py)

## Quỹ đạo và phóng vật

| Bài | Thao tác và ví dụ |
| --- | --- |
| Vệ tinh quỹ đạo tròn (`orbit`) | Gắn vệ tinh và cổng quang, chỉnh tốc độ tiếp tuyến khớp bán kính rồi đo chu kì. Ở cùng hành tinh, thử quỹ đạo lớn hơn để thấy tốc độ quỹ đạo giảm. |
| Định luật Kepler III (`kepler`) | Chỉnh bán trục và độ lệch tâm của quỹ đạo elip, đo thời gian quay lại cổng. Với bán trục 2 AU, (T²) bằng (a³) và cùng bằng 8 theo hệ đơn vị của bài. |
| Tốc độ thoát (`escape_speed`) | Đặt vật và cảm biến, thay tốc độ phóng để quan sát ba trường hợp liên kết, ngưỡng và thoát. Đúng mức ngưỡng thì cơ năng bằng 0. |

[Mô hình](../checks/kepler-flight-practice-v112.mjs) · [Trình duyệt](../checks/browser-kepler-flight-main-v112.py)

## Chất lỏng

| Bài | Thao tác và ví dụ |
| --- | --- |
| Xi phông (`siphon`) | Lắp ống, mồi đầy nước, dịch đỉnh ống rồi đo. Nâng đỉnh trong cùng lượt khảo sát làm áp suất tại đỉnh giảm trong khi tốc độ thoát giữ theo chênh cao. |
| Bi lắng trong chất lỏng (`stokes_settling`) | Thả bi qua hai cổng, đổi khoảng cách cổng rồi đọc thời gian và tốc độ. Với thiết lập đầu, khoảng cách 40 mm cho tốc độ 0,1635 mm/s. Bàn từ chối đọc ngoài miền Stokes. |
| Cân bằng nổi (`metacentric`) | Lắp mô hình nổi và chỉnh tải. Khi trọng tâm đi qua giới hạn ổn định, mômen chuyển từ kéo mô hình về vị trí cũ sang làm nghiêng thêm. |

[Mô hình](../checks/fluid-vessels-practice-v112.mjs) · [Trình duyệt](../checks/browser-fluid-vessels-main-v112.py)

## Phạm vi kiểm tra

Cả 14 bài có ca thao tác trực tiếp riêng, đo lặp, chặn điều kiện sai, bàn phím, tải lại và xuất CSV/JSON trên Chrome ở 1280, 390 và 320 px. Ba tác vụ Codex phụ trách kiểm tra giao thoa, quỹ đạo và chất lỏng. Codex chính kiểm tra năm bàn bản tụ, tích hợp và đối chiếu danh mục. Các ảnh 320 px dùng mô phỏng cảm ứng. Điện thoại thật và đánh giá của giáo viên chưa có nghiệm thu riêng.
