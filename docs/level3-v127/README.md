# Sóng dừng và Dao động điều hòa · v127

## Thử ngay trên bàn

- [Sóng dừng](https://physicslab.tech/index.html#lab/standing) mở ở trạng thái nghỉ. Chọn **Dây** hoặc **Lò xo**, nối đỏ với đỏ và đen với đen giữa hai thiết bị rồi chọn **Chạy**. Tháo dây sẽ ngắt nguồn. Có thể chọn hai cọc liên tiếp thay cho kéo. Một lượt dừng sau ba chu kì. Bật **Lặp** để quan sát liên tục.
- Kéo đầu dò cam hoặc chọn trên thước hay trên đồ thị. Quan sát li độ đổi dấu ở bụng trong khi biên độ giữ nguyên. Chọn **Đọc số**, sau đó **Ghi số đo**. Với dây dài 100 cm và bậc 2, kiểm tra 50 Hz, nút ở 50 cm, bụng ở 25 cm và 75 cm. Với lò xo dài 100 cm và bậc 4, kiểm tra 12 Hz và khoảng cách giữa hai nút là 25 cm.
- [Dao động điều hòa](https://physicslab.tech/index.html#lab/oscillation) cho phép kéo M trên vòng tròn pha và thả vật. Theo dõi hình chiếu, lò xo và đồ thị. Đường kính ngang từ −A đến A dài 2A. Góc tính bằng radian. Khi bật vận tốc hoặc gia tốc, các đường được chia cho biên độ tương ứng để cùng dùng thang từ −1 đến 1.

## Mô hình và hiển thị

Vị trí x đo từ đầu cố định phía trên dọc theo chiều dài cân bằng L. Chuyển động của dây vàng theo phương ngang, dương sang trái. Các vòng lò xo dịch dọc theo trục, dương xuống dưới. Hình vẽ phóng đại li độ. Mô hình xét cộng hưởng lí tưởng với hai đầu là nút, bỏ qua chuyển động rất nhỏ của bộ rung và tổn hao.

Với bậc n từ 1 đến 6, λ = 2L/n, f = v/λ và k = nπ/L. Sóng tới và sóng phản xạ có li độ 0,6 sin(kx + φ) cm và 0,6 sin(kx − φ) cm. Tổng là 1,2 sin(kx) cos(φ) cm. Pha φ bắt đầu từ −π/2 khi cấp nguồn. Tại x = 0 hai thành phần luôn triệt tiêu. Đầu dò ghi biên độ 1,2 |sin(kx)| cm. Điểm bắt dính giữ nguyên phân số chiều dài, kể cả khi n = 3 hoặc 6. Các số đo cũ giữ nguyên vị trí đã lưu.

Ở tốc độ giao diện 1×, dây có v = 50 m/s và thời gian hiển thị chậm 100 lần. Lò xo có v = 6 m/s và hiển thị chậm 12 lần. Hệ số thay đổi khi chọn tốc độ khác. Giá trị tần số và số đo vẫn tính theo thời gian vật lí.

Mặt bàn căn theo đế đỡ thực của thiết bị. Vùng kéo vô hình không quyết định cao độ. Ở góc nhìn vừa bàn có độ phân giải cao, cảnh tĩnh của Sóng dừng được lưu trên GPU và vẽ lại khi thay đổi bố cục, góc nhìn hoặc thiết lập. Khi xoay, cảnh dùng lại phép thử độ sâu đầy đủ. Đường cong, kim pha và các chi tiết chuyển động của hai bài cập nhật độc lập với nền và chữ.

## Kiểm tra

- `npm run check` bao gồm kiểm tra mô hình, tiếp xúc chân đế và hồi quy danh mục. `checks/standing-model-v126.mjs` kiểm tra 600 cấu hình và 144 điểm bắt dính. `checks/standing-geometry-v127.mjs` kiểm tra 151 chiều dài × 2 môi trường × 2 bố cục.
- Chạy riêng `checks/browser-standing-v126.py` và `checks/browser-oscillation-v125.py` bằng Python có Playwright, với `--url <địa chỉ> --chromium <đường dẫn Chrome> --out <thư mục> --widths 1366 390 320 3840`. Thử các thao tác sai và đúng, đọc lặp, đổi góc nhìn 2D/3D, lưu, tải lại và xuất dữ liệu.
- Chạy `python checks/browser-motion-v127.py --url <địa chỉ> --chromium <đường dẫn Chrome> --out <thư mục>` ở 1366 × 768. Thêm `--ultra` và đổi thư mục đầu ra cho 3840 × 2160. Trình duyệt chạy riêng từng cảnh, chờ 1,8 giây rồi đo trong 5 giây. Mỗi mốc thời gian có vẽ vào canvas WebGL chính được tính một lần. Tệp `motion.json` ghi tốc độ, phân vị 95% của khoảng cách giữa các khung, số khoảng trên 50 ms, kích thước vùng vẽ và GPU. Ảnh được chụp sau lúc đo.
- Kết quả phản ánh khung hình trình duyệt gửi vẽ trong cấu hình được đo. Tần số quét màn hình, trải nghiệm trên điện thoại thật, Safari và nghiệm thu của giáo viên cần kiểm tra riêng.
