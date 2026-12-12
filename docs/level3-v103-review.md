# Bàn 3D trên trang thí nghiệm v103

Thêm 18 bàn WebGL vào trang chính, nâng tổng lên 37 trong 68 bài đã có bàn tương tác trên đường dẫn gốc. Các bàn dùng dụng cụ có hình khối, vật liệu, màu tương phản và ánh sáng vừa. Khi có WebGL, bài mở ở góc 3D. Góc 2D dùng chung thiết lập, số đo và sổ tay. Các phép đo dưới đây dùng lại mô hình, đơn vị, mã bài và định dạng phiên đã có.

## Cơ học

| Bài | Thao tác trên bàn và điểm đối chiếu |
| --- | --- |
| Chuyển động thẳng đều (`uniform`) | Gắn xe và bệ thả, kéo cổng quang rồi cho xe qua. Vận tốc 2 m/s cho vị trí 2 m sau 1 s và 3,5 m sau 1,75 s. |
| Chuyển động biến đổi đều (`acceleration`) | Gắn xe, kéo cổng đến vùng xe có thể tới và kiểm tra lúc xe đổi chiều. Ở ca đảo chiều, xe tới −3 m với vận tốc −4 m/s sau 3 s. |
| Định luật II Newton (`newton`) | Gắn bộ kéo và nối vào xe. Lực −4 N tác dụng lên 2 kg cho gia tốc −2 m/s². Với lực bằng 0 và xe đứng yên lúc đầu, xe không dịch chuyển. |
| Mặt phẳng nghiêng (`incline`) | Lắp mặt dốc, chỉnh góc và chọn mặt tiếp xúc. Ca 5° và hệ số ma sát 0,70 giữ xe đứng yên. Ca 40° không ma sát cho 6,31 m/s². |

[Kiểm tra ray xe](../checks/browser-cart-track-three-v103.py)

## Quang học

| Bài | Thao tác trên bàn và điểm đối chiếu |
| --- | --- |
| Giao thoa Young (`young`) | Lắp khe và kéo màn. Với bước sóng 550 nm và hai khe cách 0,400 mm, khoảng vân là 2,75 mm ở 2 m và 4,13 mm ở 3 m. |
| Nhiễu xạ qua khe (`diffraction`) | Lắp khe đơn, kéo màn rồi đọc độ rộng nửa vân trung tâm. Với khe 0,150 mm, số đo là 7,33 và 11,00 mm tại hai khoảng cách trên. |
| Phân cực (`polarization`) | Lắp bản phân tích, xoay bản và đọc cảm biến. Ánh sáng 80 W/m² cho 80, 40 và 0 W/m² ở 0°, 45° và 90°. |
| Xoay gương (`mirror_rotation`) | Lắp gương và xoay tay quay. Xoay gương 0°, 15° và 30° làm tia phản xạ đổi hướng 0°, 30° và 60°. |

[Kiểm tra quang học](../checks/browser-wave-optics-three-v103.py)

## Chất lỏng

| Bài | Thao tác trên bàn và điểm đối chiếu |
| --- | --- |
| Áp suất theo độ sâu (`pressure`) | Rót nước, đặt đầu dò và lấy mốc ở mặt thoáng. Ở độ sâu 5 m, áp suất dư là 49,05 kPa. |
| Lực đẩy Archimedes (`buoyancy`) | Móc mẫu vào lực kế và hạ xuống bể. Ca chiếm chỗ 50 cm³ cho lực đẩy 0,49 N. |
| Máy ép thủy lực (`hydraulic_press`) | Lắp hai pít-tông, nạp dầu và gắn cảm biến. Ca đẩy pít-tông vào 90 mm cho đầu ra dịch 6 mm với lực 150 N. |
| Bình thông nhau (`communicating`) | Rót vào hai nhánh, mở van và đặt mốc thước. Hai cột cao 0,5 và 0,4 m cho cùng áp suất dư 3,924 kPa khi hệ cân bằng. |

[Kiểm tra chất lỏng](../checks/browser-hydrostatics-three-v103.py)

## Mạch điện

| Bài | Thao tác trên bàn và điểm đối chiếu |
| --- | --- |
| Điện trở nối tiếp (`series`) | Nối hai điện trở 10 và 20 Ω thành một vòng. Nguồn 6 V cho 0,200 A qua cả hai và sụt áp 2 V, 4 V. |
| Điện trở song song (`parallel`) | Dựng hai nhánh độc lập. Nguồn 6 V cho hai nhánh 0,600 A và 0,300 A, tổng 0,900 A. |
| Vôn kế từ điện kế (`voltmeter_design`) | Mắc điện trở phụ nối tiếp, kéo mức nguồn và xác nhận kim toàn thang. Thang 10 V và cuộn 100 Ω, 1 mA dùng điện trở phụ 9.900 Ω. |
| Ampe kế dùng shunt (`ammeter_shunt`) | Mắc điện trở shunt song song và hiệu chuẩn kim. Dòng 0,500 A phân thành 1 mA qua cuộn và 0,499 A qua shunt. |
| Cầu Wheatstone (`bridge`) | Kéo điện trở lên ổ cắm và đặt hai que đúng nút. Với bộ điện trở mặc định, tăng R₄ từ 45 đến 60 Ω làm hiệu điện thế A−B đổi từ +0,400 V đến 0. |
| Cầu điện lệch cân bằng (`unbalanced_bridge`) | Lắp điện kế hữu hạn vào nhánh giữa. Đo khi cầu lệch, chỉnh đến 0 rồi đổi chiều dòng qua điện kế. |

[Kiểm tra mạch điện](../checks/browser-circuit-wiring-three-v103.py)

## Kiểm thử và phạm vi còn lại

Cả 37 đường dẫn 3D mở được bằng WebGL ở 320, 390 và 1280 px. Cả 54 tổ hợp bài mới và kích thước màn hình đạt kiểm tra thao tác, công thức đối chiếu, tình huống sai hoặc giá trị biên, đo lặp, chuyển góc nhìn, tải lại và xuất CSV/JSON. Đã kiểm tra thêm 68 đường dẫn ở 390 px với giao diện tiếng Anh. Tương tác trên màn hình hẹp dùng cảm ứng mô phỏng Chrome. Nghiệm thu của giáo viên và điện thoại thật vẫn còn chờ. [Kiểm tra mở cảnh](../checks/browser-spatial-catalog-v102.py) · [Kiểm tra giao diện tiếng Anh](../checks/browser-primary-catalog-v99.py)

Ba tác vụ Codex phụ trách riêng ray xe, quang học và thủy tĩnh đã đối chiếu mô hình và trình duyệt cho từng nhóm. Tác vụ quang học rà thêm việc khôi phục điều khiển bàn phím khi chuyển góc nhìn. Codex chính kiểm tra mạch điện, đường dẫn chính và tìm kiếm Ohm.

Trong 68 bài dùng bàn tương tác trên đường dẫn gốc còn 31 bài cần dựng 3D. Còn 232 bài cần thay giao diện cũ. Bản này nằm trong bản làm việc cục bộ.
