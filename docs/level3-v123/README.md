# Quanh Lab v123 · Bàn sáng, xem chậm và phát lại

Ngày 14/12/2026. Kết quả kiểm tra trên Chrome chạy cục bộ bằng Playwright, WebGL 2 và bộ kiểm thử Node.js 24.

## Thao tác trên trang chính

- Bàn Ohm mở với hướng dẫn nối dây. Bấm đầu dây trong vòng vàng, sau đó bấm cọc tương ứng. Có thể kéo dây như trước hoặc thao tác bằng bàn phím. Sau năm dây, đóng K2.
- Dùng **Lặp** trước khi bắt đầu hoặc sau khi hoàn thành một lần thử trong lượt hiện tại. Các bài đo tĩnh phát lại tối đa 32 trạng thái gần nhất khi đã có phép đo hợp lệ. Dừng phát lại để trở về thiết lập thật. Phát lại không ghi thêm số đo.
- Tốc độ xem gồm ⅛, ¼, ½ và 1 lần. Bài rơi tự do mặc định ở ⅛, một số bài chuyển động nhanh ở ¼, các bài khác ở ½. Chọn **Tạm dừng** để quan sát. Thay đổi tốc độ hiển thị không đổi đơn vị thời gian của bài.
- **Đồ thị** đặt tấm đồ thị ngang trên bàn 3D và dùng cùng dữ liệu khi chuyển qua 2D. 15 bài chuyển động mở sẵn đồ thị. Có 88 bài có thể lấy cặp giá trị trực tiếp khi mô hình chạy. Bài đo tĩnh dùng hai cột đang chọn trong sổ, với các điểm của lượt hiện tại. Chỉ **Ghi số đo** mới thêm dòng vào sổ.
- Trong **Tùy chọn**, có thể nới thang đồ thị hoặc chỉnh độ nét WebGL. Bản này bỏ nút tải ảnh 4K. Chín bài cơ học mở rộng khoảng nhập. Ví dụ xe chuyển động đều và biến đổi đều cho phép vận tốc ban đầu từ −25 đến 25 m/s và chọn thời gian tối đa 30 s. Xe vẫn dừng khi chạm giới hạn đường ray.

## Phạm vi kiểm thử

| Kiểm tra | Kết quả | Giới hạn |
| --- | --- | --- |
| [320 px, tiếng Anh](workbench-320.csv) | 300/300 bài | Chạy trong quá trình phát triển, trước lần chỉnh màu cuối |
| [390 px, tiếng Việt](workbench-390.csv) | 300/300 bài | Đã áp dụng bảng màu mới và kiểm tra nhóm nút phát lại |
| [Bàn Ohm](../../checks/browser-ohm-3d-primary-v97.py) | 1440, 390 và 320 px | Tìm kiếm, mạch hở, nối tắt, sửa dây, 0,600 A ở 6 V và 0,900 A ở 9 V với 10 Ω, tải lại |
| [Hai nhánh K1, K2](../../checks/browser-ohm-branches-v122.py) | 1440, 390 và 320 px | Bàn phím, hướng dẫn, hoàn tác, quá thang, lặp phép đo, xuất CSV và JSON |
| [Rơi tự do và Ohm](../../checks/browser-playback-v123.py) | Rơi từ 1 m được 0,452 s ở 1366, 320 và 390 px. Mạch Ohm hoàn thành bằng 11 lần bấm ở 1366 × 768 | Thử tạm dừng, đổi tốc độ, lặp, chuyển góc nhìn và đối chiếu sổ |
| [Dữ liệu chuyển động](../../checks/live-motion-v123.mjs) | 399 mẫu song ngữ, 88 bài | Kiểm tra các hàm chuyển đổi số liệu của mô hình |
| [Điều khiển](../../checks/practice-playback-v123.mjs) và [miền đo](../../checks/motion-ranges-v123.mjs) | 11 mô hình được ngắt giữa chừng và chạy lại, 9 bài được thử các giá trị biên | Node và DOM mô phỏng |

Mỗi dòng đạt trong hai bảng 300 bài xác nhận có thao tác thật qua trình duyệt được mô hình chấp nhận, ảnh bàn thay đổi, chuyển sang 2D bằng Enter và khôi phục đúng trạng thái cùng sự kiện cuối sau tải lại. Không có nhãn HTML hiển thị nào bị cắt trong phép kiểm tra lúc mở bài. Đây là kiểm tra thao tác tối thiểu. Chưa thực hiện trọn quy trình đo trên trình duyệt cho từng bài, nghiệm thu giáo viên hay thử trên điện thoại thật và Safari.

## Chạy lại

Cài phụ thuộc và phục vụ thư mục `dist` cùng tài nguyên KaTeX theo hướng dẫn của kho. Với máy chủ ở cổng 4195, chạy từ thư mục gốc.

```powershell
$chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe"
$url = "http://127.0.0.1:4195"
npm run check
python checks/browser-workbench-audit-v122.py --chromium $chrome --url $url --width 390 --locale vi-VN --out "$env:TEMP/quanh-lab-v123-390"
python checks/browser-workbench-audit-v122.py --chromium $chrome --url $url --width 320 --locale en-US --out "$env:TEMP/quanh-lab-v123-320"
python checks/browser-playback-v123.py --chromium $chrome --url $url --out "$env:TEMP/quanh-lab-playback"
```
