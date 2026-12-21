# Quanh Lab — danh sách triển khai tiếp theo v196

Ngày lập danh sách: 20/12/2026 (hàng đợi triển khai)

Danh sách này bổ sung 10 bài người dùng yêu cầu vào hàng đợi thiết kế bàn 3D. Các ID đã có được giữ nguyên để bảo toàn đường dẫn, dữ liệu phiên và sách giáo khoa. Ba ID mới sẽ được tạo sau khi chốt mô hình vật lí và giao diện.

| # | Tên bài | ID hiện có / ID dự kiến | Tình trạng hàng đợi |
|---:|---|---|---|
| 1 | Ống Venturi và định luật Bernoulli | `venturi` | **Đã hoàn thiện v196** — bàn 3D sáng, ống trong suốt có cổ hẹp, hai dây áp kế, bơm, van, mốc 0, số đo chênh áp có dấu và ảnh xem trước. |
| 2 | Đo tốc độ ánh sáng bằng xung laser | `laser_time` | Đã có bàn chính v194, đưa vào lượt tinh chỉnh và QA tiếp. |
| 3 | Phương pháp Stokes đo độ nhớt | `stokes_settling` | Đã có cột lắng, sẽ nâng vật liệu, cổng quang và giới hạn Reynolds. |
| 4 | Phân cực ánh sáng và định luật Malus | `polarization` | Đã có bộ nguồn–bản phân tích–quang kế, sẽ đồng nhất với bàn 3D mới. |
| 5 | Đo tiêu cự thấu kính bằng phương pháp Bessel | `bessel_focal` | ID mới dự kiến, cần thêm ray, hai vị trí ảnh rõ nét và thước đo. |
| 6 | Nhiễu xạ laser qua khe đơn hoặc cách tử | `diffraction` / `grating` | Giữ hai ID hiện có, chọn bàn theo cấu hình khe đơn hoặc cách tử. |
| 7 | Đo hệ số ma sát trượt bằng mặt phẳng nghiêng | `incline` | Đã có mô hình mặt phẳng nghiêng, sẽ nâng xe, cảm biến lực và thao tác zero. |
| 8 | Cân xoắn Cavendish đo hằng số hấp dẫn | `gravitational_force` | Đã có bàn Cavendish, giữ route cũ và đưa lại vào lượt đánh bóng/QA. |
| 9 | Khảo sát đường cong từ trễ của vật liệu sắt từ | `hysteresis_curve` | ID mới dự kiến, cần lõi sắt từ, cuộn kích, cảm biến B và đồ thị vòng trễ. |
| 10 | Xác định khối lượng riêng vật rắn bằng cảm biến lực | `solid_density_force` | ID mới dự kiến, cần cân lực, móc treo, bình chất lỏng và phép đo nổi. |

## Tiêu chuẩn chung của lượt triển khai

- Mở trực tiếp trên trang bài, dùng bàn 3D sáng và có thể xoay quanh vật.
- Học sinh chạm hoặc kéo để lắp từng dụng cụ. Trạng thái chưa lắp, sai cọc, chưa zero hoặc chưa căn thẳng sẽ chặn phép đo và báo nguyên nhân.
- Số liệu lấy từ trạng thái mô hình, có đơn vị, độ chia và điều kiện đo. Mỗi bài có lặp phép đo, so sánh, đồ thị, sổ tay và xuất CSV/JSON.
- Dùng vật liệu Three.js tái sử dụng, hình học có phân giải vừa đủ, không tạo đối tượng mới trong vòng lặp dựng hình. Chế độ Ultra 4K chỉ tăng buffer khi người dùng chọn, không ép thiết bị di động chạy 4K.
- Kiểm tra riêng từng bài bằng Node và Chromium ở 1366, 390 và 320 px. Hai cỡ nhỏ là mô phỏng cảm ứng, không tuyên bố đã kiểm tra điện thoại thật hoặc Safari.

## Thứ tự ưu tiên sau nhóm hiện tại

1. Hoàn thiện và phát hành nhóm `photoelectric`, `planck_led`, `torricelli`, `pressure`, `wire_field`.
2. Nâng `venturi`, `stokes_settling`, `polarization`, `diffraction/grating` theo cùng khung lắp ráp.
3. Thiết kế mới `bessel_focal`, `hysteresis_curve`, `solid_density_force`.
4. Đánh bóng lại `laser_time`, `incline`, `gravitational_force` và chạy QA riêng từng bài.
