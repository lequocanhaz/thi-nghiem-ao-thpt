# Bàn 3D trên trang thí nghiệm v102

Bản này bổ sung 14 bàn 3D tương tác, nâng tổng lên 19 trong 68 bài đã chuyển dụng cụ lên đường dẫn chính. Máy có WebGL mở thẳng góc 3D. Góc 2D dự phòng dùng cùng trạng thái dụng cụ và sổ tay. Cảnh mới dùng nền xanh xám và ánh sáng vừa, phối màu riêng cho cọc nối, nút điều khiển, dụng cụ đo và bộ phận có thể kéo. Ánh sáng của các cảnh 3D cũ được điều chỉnh ở trang bài.

## Thao tác và số đo đã kiểm tra

- **Định luật Ohm** (`ohm`). Tìm `ohm`, mở đường dẫn chính, thử mạch hở và nối tắt, sửa dây ngay trên bàn, đóng khóa và ghi số đo. Điện trở 10 Ω cho 0,600 A ở 6 V và 0,900 A ở 9 V. Tải lại giữ hai số đo và liên kết thực hành cũ mở cùng bài. [Kiểm tra Ohm](../checks/browser-lab-main-v98.py) · [Kiểm tra tìm kiếm](../checks/catalog-search-v59.mjs)
- **Cơ năng, Va chạm, Con lắc hứng bi** (`energy`, `collision`, `ballistic_pendulum`). Lắp và dịch cổng quang, thử vị trí ngoài vùng đo, lắp máng và cốc rồi thả bi. Các kết quả đối chiếu gồm 98,1 J, động lượng bảo toàn 1 kg·m/s và độ dâng 4,8 mm. [Kiểm tra cơ học](../checks/browser-mechanical-three-v102.py)
- **Bản mặt song song, Độ sâu biểu kiến, Góc Brewster** (`ray_slab`, `apparent_depth`, `brewster`). Lắp mẫu, kéo đầu dò hoặc kính dịch chuyển, kiểm tra sai vị trí, ghi lặp và xem số đo ở cả hai góc. [Kiểm tra quang học](../checks/browser-refraction-rail-three-v102.py)
- **Venturi, Dòng tầng qua ống mao quản, Dâng mao dẫn** (`venturi`, `poiseuille`, `capillary_rise`). Gắn dây hoặc lắp cốc, kéo cơ cấu đo, hiệu chỉnh mốc và so sánh các lượt ghi. Vị trí sai hoặc thiếu dụng cụ cho phản hồi trước khi ghi. [Kiểm tra chất lưu](../checks/browser-fluid-instruments-three-v102.py)
- **Chia áp, Biến trở con chạy, Nguồn điện thực, Tác dụng nhiệt của dòng điện** (`voltage_divider`, `potentiometer`, `internalresistance`, `joule`). Gắn dây, đảo que đo, kéo con chạy và nhúng đầu nhiệt kế trên bàn. Mạch chia áp 12 V với 100 Ω và 200 Ω đọc 8 V khi hở tải. Khi đóng mạch 6 V qua điện trở 10 Ω, nhiệt lượng cấp trong 10 s là 36 J. [Kiểm tra điện và nhiệt](../checks/browser-electrical-three-v102.py)
- **Phương trình trạng thái khí lí tưởng** (`gas`). Kéo pít-tông, mở van, bơm hoặc xả, chọn bể ổn nhiệt và lấy số đo trên xi lanh. Van mở hoặc lệch nhiệt độ bể chặn thao tác lấy số đo. [Kiểm tra chất khí](../checks/browser-gas-three-v102.py)

## Mức kiểm tra

Các ca xuyên suốt dùng Chrome ở 1280, 390 và 320 px, với chuột, bàn phím hoặc cảm ứng mô phỏng. Các bài 3D đã có `lens`, `oscillation`, `lever` và `boyle` được kiểm tra mức mở cảnh cùng cả nhóm 3D. Ca Boyle còn kiểm thử kéo pít-tông và ghi số đo. Kiểm tra mở cảnh chứng minh đường dẫn, WebGL và bố cục. Phép đo, xuất dữ liệu và tải lại được kiểm riêng theo các ca thao tác. Ca giả lập mất WebGL kiểm tra cả việc đưa tiêu điểm bàn phím về nút mở lại 3D. Kiểm tra 68 URL ở 390 px xác nhận tiêu đề và sổ tay bằng tiếng Anh. [Kiểm tra mở cảnh và dự phòng WebGL](../checks/browser-spatial-catalog-v102.py) · [Kiểm tra đường dẫn và ngôn ngữ](../checks/browser-primary-catalog-v99.py)

Nghiệm thu của giáo viên và kiểm tra trên điện thoại thật còn chờ. Trong 68 bài đã đặt bàn tương tác trên trang chính, 49 bài còn cần dựng 3D. Còn 232 bài dùng giao diện trước đợt chuyển đổi này.
