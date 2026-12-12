# Bàn 3D đo điện trường, con lắc, quang học và mạch điện

Đợt v115 thêm 14 bài sau [179 bài v114](./level3-v114-review.md), nâng tổng số lên **193/300 bàn 3D** đã qua kiểm tra phần mềm. Năm bài điện trường có mẫu vật hình học riêng, giá đặt, đầu dò kéo được, nút đặt mốc và đồng hồ đơn vị N/C ngay tại đường dẫn bài. Mỗi lần thay mẫu phải tắt nạp điện. Bàn chặn ghi khi đầu dò ở ngoài thanh hoặc mốc đo chưa đặt.

| Đường dẫn bài | Phép đo đối chiếu |
| --- | --- |
| `#lab/charged_ring` | Hai tọa độ đối xứng cho E trái dấu, V bằng nhau. Ở tâm, E bằng 0 và V vẫn khác 0. |
| `#lab/charged_rod` | Dời đầu dò trên đường trung trực. Tỉ số giữa trường thực và mô hình điện tích điểm tiến gần 1 ở xa thanh. |
| `#lab/charged_disk` | Ở 0,01 m với đĩa bán kính 0,40 m, số chỉ vượt 97% trường của mặt phẳng vô hạn cùng mật độ điện mặt. |
| `#lab/charged_solid_sphere` | Đo trong, tại mặt và ở tâm cầu cách điện. Phần điện tích bao trong tăng theo lập phương bán kính mặt Gauss. |
| `#lab/charged_plane` | Điện trường đổi dấu ở hai phía. Ngay tại lớp điện, sổ tay khóa ghi và giải thích nguyên nhân. |

Kiểm tra tích phân số độc lập cho thanh và đĩa, kiểm tra công thức cho các hình còn lại. Tổng cộng 1.470 số đo đối chiếu và 7 trường hợp mặt phẳng không có số đo hợp lệ. [Kiểm tra mô hình](../checks/electric-field-scan-practice-v115.mjs) · [Thao tác Chrome](../checks/browser-electric-field-scan-v115.py)

Cả năm bàn qua các lượt thao tác ở 1280, 390 và 320 px, gồm kéo mẫu vào giá, thử sai, đo ở giá trị biên, thao tác bàn phím, đổi từ 3D sang 2D, tải lại số đo và xuất CSV/JSON. Đồng hồ ở 320 px hiển thị số cùng đơn vị N/C. Các lượt 390 và 320 px dùng Chrome mô phỏng cảm ứng.

| Nhóm | Bài và phép đo | Bằng chứng |
| --- | --- | --- |
| Con lắc | Kéo quả nặng lên góc lớn (`large_pendulum`), dời chốt trục trên con lắc vật lí (`physical_pendulum`) và đổi thiết lập sợi xoắn (`torsion_pendulum`). Đo sau khi đầu dò nhận các lần đi qua cùng chiều trong một lượt. | [458 ca mô hình](../checks/pendulum-bench-practice-v115.mjs) · [Chrome](../checks/browser-pendulum-bench-main-v115.py) |
| Ánh sáng và sóng điện từ | Chỉnh hai kính phân cực và kẹp mẫu (`photoelasticity`). Gắn và xoay hai đầu dò E/B (`em_plane_wave`). Căn đầu thu rồi lấy mẫu tức thời hoặc trung bình một chu kì (`poynting_energy`). | [1.469 ca mô hình](../checks/field-optical-measurements-practice-v115.mjs) · [Chrome](../checks/browser-field-optical-measurements-v115.py) |
| Mạch đo chính xác | Dò điểm dòng điện kế bằng 0 (`emf_compensation`), so dây đo điện thế và dây cấp dòng (`kelvin_four_wire`), rồi lắp mạch sao hoặc tam giác để đối chiếu điện trở tương đương (`star_delta`). | [489 ca mô hình](../checks/precision-circuit-practice-v115.mjs) · [Chrome](../checks/browser-precision-circuit-v115.py) |

Tổng cộng 42 lượt Chrome trực tiếp cho 14 bài ở 1280, 390 và 320 px. Các lượt cảm ứng là mô phỏng trình duyệt. Hồ sơ theo từng bài ghi tiếp 107 bài chưa qua kiểm tra thao tác 3D và trạng thái đánh giá trên điện thoại thật, bởi giáo viên. [Hồ sơ 300 bài](./level3-v84/catalog-audit.csv)
