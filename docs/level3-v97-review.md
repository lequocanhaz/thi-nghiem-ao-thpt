# Thay thế đường dẫn chính của các bàn thực hành v97

Các bài dưới đây mở bàn thao tác dụng cụ từ đường dẫn `#lab/<id>` trong danh mục. Sổ tay lưu trạng thái dụng cụ, các lượt, số đo, dự đoán và kết luận theo từng bài. Học sinh có thể xem đồ thị, xuất CSV và xuất hoặc nhập lại phiên JSON. Bài học, tài liệu tham khảo và lựa chọn nghe phần giới thiệu nằm trong bàn thực hành.

Phiên `thpt.session.v1` từ phiên bản trước có thể tải nguyên trạng. Đường dẫn chia sẻ cấu hình cũ và liên kết `?practice=1` đã phát hành vẫn mở được. Số đo từ hai loại phiên lưu riêng. Trong Cân bằng nhiệt, bài trộn hai phần nước là đường dẫn chính. Nước đá và nhiệt dung riêng của vật rắn là hai phép đo liên quan với đường dẫn riêng.

## Bằng chứng kiểm thử phần mềm

| Bài | Thao tác và kết quả đã kiểm tra |
| --- | --- |
| `ohm` | Mở từ kết quả tìm `ohm` và vào thẳng bàn. Trên WebGL2, hủy kéo đầu dây, tạo mạch nối tắt, nối lại năm đầu dây, đóng công tắc và ghi 0,600 A ở 6 V, 0,900 A ở 9 V. Lặp với chuột 1440 px và cảm ứng mô phỏng 390 px. |
| `lens` | Dịch màn hứng ảnh. Hai cặp số đo 0,24 m / 0,24 m và 0,30 m / 0,20 m cho cùng tiêu cự trong mô hình. |
| `oscillation` | Kéo và thả vật, bấm giờ và chốt ở lần qua cùng pha gần nhất. Đồng hồ tính thời gian của các vòng trọn. Hai vòng trong 2,81 s cho chu kì đo 1,405 s. |
| `lever` | Thử gắn tải vào móc đang có tải, sau đó đặt tải để cân bằng và làm lệch đòn. |
| `gas` | Dùng pít-tông, van nạp và bể nhiệt để thay đổi V, n và T trong cùng xi lanh. Khóa ghi khi van mở hoặc trước khi khí cân bằng. Phiên cũ ở 300 K và 0,24 mol giữ nguyên số đo. |
| `boyle` | Dịch pít-tông kín ở 300 K. Từ 6 L xuống 3,6 L, áp kế tăng từ 99,8 lên 166,3 kPa. Kiểm tra 17 vị trí và đồ thị p theo 1/V. |
| `reflection` | Dịch màn từ −45° đến +30° để hứng tia khi gương nghiêng +15°. Bàn chặn ghi khi lệch và ghi 15° / 15° khi đã hứng tia. Kiểm tra 61 thế gương. |
| `refraction`, `tir` | Kéo màn tới 22° khi chiếu 30° từ không khí vào nước. Đo qua thủy tinh–không khí cho công suất truyền qua 62% ở 41° và 0% ở 42°. Kiểm tra 774 tổ hợp góc và môi trường. |
| `wave` | Gắn đầu dò, phát xung, quan sát hai đỉnh tới lần lượt rồi ghi thời gian. Đầu dò ở 1,20 m ghi 0,800 s và 1,50 m/s. Kiểm tra 459 cấu hình. |
| `electric` | Đặt nguồn và đầu dò. Từ chối phép đo cách nguồn 1 cm trong vùng loại trừ. Di chuyển đến 6 cm và ghi 4,993 N/C. Kiểm tra 436 cấu hình gồm chồng chất, triệt tiêu và dấu của điện tích. |
| `series`, `parallel` | Tạo lỗi nối tắt, lắp lại mạch và đo từng điện trở. Mắc nối tiếp với nguồn 6 V, 10 Ω và 20 Ω cho 2 V và 4 V. Mắc song song cho 6 V mỗi nhánh và 0,600 A / 0,300 A. Kiểm tra 32.768 cách nối dây và 128 bộ số đo. |
| `freefall` | Chỉnh độ cao, lắp bộ đo, thả và chặn ghi lúc đang rơi. Ghi 0,639 s ở 2,00 m, 0,553 s ở 1,50 m và 0,202 s ở 0,20 m. Kiểm tra 37 độ cao. |
| `buoyancy` | Căn lực kế, cân mẫu khô, kéo vật xuống. Cùng 50 cm³ bị chiếm chỗ, ghi 0,49 N trong nước và 0,59 N trong nước muối. Thử mẫu nổi làm dây chùng và kiểm tra 604 vị trí. |
| `pendulum` | Treo quả nặng 500 g. Cổng đặt ngoài biên độ không bắt được tín hiệu. Sau khi di chuyển cổng về giữa và thả ở 8°, ghi chu kì 2,006 s với dây dài 1 m. Kiểm tra 3.552 lượt đo từ hai phía. |
| `isochoric` | Lắp cảm biến, đóng van và đổi bể nhiệt. Chặn lấy mẫu sớm. Ghi 73,4 kPa ở 353 K và 57,8 kPa ở 278 K trong cùng buồng kín. |
| `hooke` | Lắp lò xo, căn vạch 0 và treo từng quả cân. Từ chối số đo với thước lệch hoặc khi tải chạm cữ. Kiểm tra 816 tổ hợp tải và vị trí vạch 0. |
| `calorimetry` | Rót 50 mL ở 15 °C và 150 mL ở 70 °C, kéo đầu dò qua hai lớp, chờ rồi khuấy. Ghi 56,2 °C, gần mức 56,3 °C tính theo cân bằng. Kiểm tra 320 hỗn hợp và cả hai thứ tự rót. |

Phép thử Chrome trên Windows sử dụng chuột, bàn phím và cảm ứng mô phỏng tùy từng bài. Đối với các đường dẫn có bàn mới, kiểm tra máy tính xác nhận số liệu vẫn đọc được sau khi tải lại. Các tệp `checks/*practice-v97.mjs` chứa phép tính đối chiếu và kiểm tra trạng thái. Kịch bản Ohm 3D nằm ở `checks/browser-ohm-3d-primary-v97.py`. Có thể chạy các kịch bản trình duyệt với máy chủ tĩnh phục vụ thư mục `dist/` và KaTeX được cài theo cấu hình GitHub Pages.

Hồ sơ đánh dấu `PARTIAL` cho các bài có bằng chứng phần mềm. Cổng giáo viên, thiết bị thật và hiệu năng trên thiết bị đại diện vẫn cần kiểm tra. Các mã còn lại giữ trạng thái theo bằng chứng hiện có.
