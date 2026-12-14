# Bài 001 · Cơ năng và sự chuyển hóa

Ngày 14/12/2026. [Mở bài Cơ năng](https://physicslab.tech/index.html#lab/energy).

## Cách khảo sát

Chọn **Trượt** hoặc chạm người trượt. Chọn một mốc 1–5, kéo người hoặc dùng thanh vị trí để dừng ở nơi cần đo. **Ghi số đo** lưu một hàng vào sổ tay. Tiếp tục từ vị trí đang dừng hoặc trượt lại từ mốc 1 khi đã đến mốc 5. Bật **Lặp** để quan sát lại lượt vừa chạy. Tắt lặp để trở lại lượt thật. Bấm **Dừng** trong khi phát lại để khảo sát vị trí đang nhìn thấy.

Hai góc nhìn dùng chung trạng thái, thời gian và sổ tay. Nút mốc dùng được với Tab và Enter. Thanh vị trí hỗ trợ phím mũi tên, Home và End. Trên màn hình hẹp, đồ thị chuyển từ mặt sàn lên một vùng phẳng dưới thanh vị trí. Nút ghi được rút gọn thành **Ghi** và giữ tên đầy đủ cho trình đọc màn hình.

## Mô hình

Người và ván được xem là một chất điểm trượt từ nghỉ trên nửa elip, không ma sát. Bỏ qua quán tính quay của bánh xe và chuyển động tương đối của người so với ván. Vị trí đo là điểm trên máng dưới ván. Tư thế của nhân vật chỉ dùng để minh họa.

Với độ cao thả H và góc θ chạy từ 0 đến π, x = −2H cos θ và h = H(1 − sin θ). Năm mốc chia đều góc θ. Trục ngang đồ thị biểu diễn các mốc này. Tốc độ v = √(2g(H − h)). Thời gian được tính bằng tích phân ds/v dọc máng với g = 9,81 m/s². Hệ số phát mặc định 0,5× làm chậm hình, đồng hồ vẫn hiển thị giây vật lí. Vận tốc, độ cao, các thanh năng lượng, con trỏ đồ thị và sổ tay dùng chung mẫu tính.

Với 40 kg và 5 m, có thể kiểm tra nhanh bằng bảng sau.

| Mốc | Độ cao (m) | Động năng (J) | Thế năng (J) | Cơ năng (J) |
| --- | ---: | ---: | ---: | ---: |
| 1 và 5 | 5 | 0 | 1 962 | 1 962 |
| 2 và 4 | 1,464 | 1 387,344 | 574,656 | 1 962 |
| 3 | 0 | 1 962 | 0 | 1 962 |

Các hàng cũ từ bàn thả vật giữ số đo, thời gian rơi, thông số cổng quang và cách xác minh gốc. Trạng thái cũ của lượt hiện tại được giữ trong `previousDrop`. Dùng JSON để xem lại đầy đủ thiết lập từng hàng. CSV giữ tám cột số liệu như trước. Khi so sánh thời gian, hãy tách các lượt rơi thẳng khỏi các lượt trượt trên máng.

## Kiểm tra

- `checks/energy-sample-v124.mjs` đối chiếu 1.028 vị trí, kiểm tra vận tốc, gia tốc, thời gian tích phân độc lập, đối xứng, bảo toàn cơ năng và giới hạn đầu vào.
- `checks/energy-skate-practice-v124.mjs` kiểm tra chọn mốc, dừng, lặp, chặn ghi sai, phát hiện sửa số liệu và giữ dữ liệu cũ qua JSON và CSV. Cả hai tệp chạy trong `npm run check`.
- `checks/browser-energy-v124.py` dùng Playwright mở thẻ đầu của danh mục trong Chrome, thao tác trên bàn, kéo thanh vị trí, kiểm tra năm mốc, biên, đo lặp, đổi 2D/3D, điều khiển bằng bàn phím, sổ tay, đồ thị, xuất tệp và tải lại. Các kích thước là 1366 × 768, 320 × 568 và 390 × 844.
- `checks/browser-workbench-audit-v122.py` kiểm tra một thao tác 3D được chấp nhận, hình ảnh thay đổi, chuyển 2D qua bàn phím và khôi phục trạng thái sau tải lại từng bài. Phạm vi thiết kế riêng trong bản này là bài 001. Các bài còn lại được kiểm tra hồi quy.
- Full HD và 4K là kích thước màn hình thử. Canvas WebGL giữ đúng tỉ lệ vùng trống giữa thanh công cụ và thanh vị trí. Chọn độ nét trong **Tùy chọn**. Mặc định tự điều chỉnh theo thiết bị.
- Kiểm thử cảm ứng dùng Chrome giả lập. Chưa có kết quả từ điện thoại thật, Safari hoặc giáo viên.

## Chạy lại trên máy có Playwright

Phục vụ thư mục `dist` cùng các tài nguyên theo `CODEX_HANDOFF.md`, rồi truyền địa chỉ máy chủ và đường dẫn Chrome cho các lệnh sau.

```powershell
npm run check
python checks/browser-energy-v124.py --url $url --chromium $chrome --out $out
python checks/browser-workbench-audit-v122.py --width 390 --url $url --chromium $chrome --out $audit
```
