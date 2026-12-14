# Sóng dừng trên dây và lò xo

[Mở bàn Sóng dừng](https://physicslab.tech/index.html#lab/standing)

## Tự làm thí nghiệm

1. Chọn **Dây** để quan sát sóng ngang trên dây vàng hoặc **Lò xo** để quan sát sóng dọc. Hình tĩnh có nhãn **Xem trước** giúp dự đoán vị trí các nút, bụng. Chưa thể ghi số đo khi máy tắt.
2. Nối cọc đỏ của máy phát với cọc đỏ của bộ rung. Nối tương tự cho hai cọc đen. Kéo dây hoặc chọn lần lượt hai cọc. Trên điện thoại hoặc khi dùng bàn phím, có thể dùng các nút cùng tên dưới bàn. Chọn lại một cọc đã nối để tháo dây.
3. Bật công tắc máy phát hoặc chọn **Chạy**. Nút tạm dừng giữ nguyên nguồn. Tắt công tắc hoặc tháo dây sẽ ngắt nguồn và hủy số vừa đọc chưa ghi. Chọn **Lặp** để theo dõi liên tục.
4. Kéo vòng cam hoặc chọn vị trí trên thước hay trên đồ thị. So sánh li độ tức thời với biên độ tại cùng một điểm. Chọn **Đọc số** rồi **Ghi số đo**. Di chuyển đầu dò từ một nút đến bụng gần nhất và đo lại.
5. Xoay núm máy phát hoặc chọn bậc từ 1 đến 6. Thay đổi chiều dài từ 50 đến 200 cm. Kiểm tra khoảng cách giữa hai nút liên tiếp. Khi đổi môi trường, bộ dụng cụ trở về cấu hình ban đầu của môi trường mới và cần nối lại dây. Sổ tay giữ các hàng đã ghi.

## Mô hình và phép đối chiếu

Hai đầu là nút. L là chiều dài khi cân bằng, x tính từ trên xuống, n là bậc dao động. Đồ thị biểu diễn li độ u theo x tại cùng thời điểm với dụng cụ. Chiều dương của u hướng sang trái trên dây và hướng xuống trên lò xo. Vùng nén có đạo hàm ∂u/∂x âm, vùng giãn có đạo hàm dương.

- λ = 2L/n, f = v/λ. Có n + 1 nút và n bụng.
- u(x,t) = (1,2 cm) sin(nπx/L) cos(2πft). Đầu dò đọc A(x) = (1,2 cm) |sin(nπx/L)|.
- Bỏ qua hao phí. Độ lệch được phóng đại. Ở mức 1×, mỗi chu kì kéo dài 2 giây trên màn hình để dễ theo dõi. Đồng hồ tần số hiển thị tần số vật lí.

| Môi trường | L | n | v | f | λ | Bụng đầu tiên | Nút kế tiếp |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Dây | 1 m | 2 | 50 m/s | 50 Hz | 1 m | 25 cm | 50 cm |
| Lò xo | 1 m | 4 | 6 m/s | 12 Hz | 0,5 m | 12,5 cm | 25 cm |

## Dữ liệu và kiểm tra

- Hai góc nhìn 2D và 3D dùng chung phiên `quanh-practice-standing-v1`. Khi đọc phiên cũ, chỉ bổ sung tốc độ 1,2 m/s vào các hàng đã xác nhận hợp lệ bằng mô hình cũ. Lượt cũ giữ mạch nối sẵn. Chọn **Dây** để tự lắp lại. Có thể xuất CSV và JSON.
- `npm run check` gồm `checks/standing-model-v126.mjs` với 600 cấu hình, trạng thái mạch, điều kiện đọc, vị trí biên và tương thích phiên cũ.
- `checks/browser-standing-v126.py` kiểm tra trang chính bằng Chrome ở 320, 390, 1366 và 3840 px. Dùng các tham số `--url`, `--chromium`, `--out` để chọn máy chủ, trình duyệt và thư mục ảnh. Kiểm tra gồm nối sai, sửa mạch, đọc và ghi lặp, chuyển góc nhìn, tải lại, nhập phiên cũ và xuất dữ liệu. Hai kích thước nhỏ dùng cảm ứng mô phỏng của Chrome. Safari, điện thoại thật và đánh giá của giáo viên cần kiểm tra riêng.
