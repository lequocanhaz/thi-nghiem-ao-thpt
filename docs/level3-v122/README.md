# Kiểm tra thao tác trên 300 bàn 3D trong quá trình phát triển v122

Ngày 13/12/2026, nhóm QA chạy [bộ thử trình duyệt](../../checks/browser-workbench-audit-v122.py) trên máy cục bộ với Chrome, WebGL 2, giao diện tiếng Việt và vùng nhìn 390 × 900 px. Chrome giả lập thao tác chạm. [Bảng kết quả](workbench-390.csv) tổng hợp 300 ID duy nhất theo thứ tự danh mục, gồm 290 bài từ lượt chính và 10 bài chạy lại.

## Kết quả

- Cả 300 bài mở được bàn 3D ngay trên đường dẫn chính. Mỗi bài có ít nhất một thao tác được mô hình chấp nhận và ảnh bàn thay đổi sau thao tác. Kịch bản thành công ngay ở thao tác đầu tiên trong 274 bài. Trong 135 bài, thao tác thành công là kéo dụng cụ.
- Cả 300 bài chuyển sang 2D bằng phím Enter. Sau khi tải lại, trạng thái dụng cụ và sự kiện cuối trong phiên vẫn trùng với dữ liệu ngay sau thao tác. Ví dụ, bài Ohm giữ kết nối từ nguồn tới cực dương của ampe kế.
- Tại thời điểm mở bài, 272 bài có nhãn số đọc HTML hiện trên màn hình và 28 bài chưa hiện nhãn. Không phát hiện nội dung tràn khung ở các nhãn đang hiện. Phép kiểm tra này chưa đo độ dễ đọc của chữ vẽ trên bề mặt 3D.

## Kiểm tra bổ sung ở 320 px

[Bảng 320 × 900 px](workbench-320.csv) ghi kết quả dùng giao diện tiếng Anh, Chrome và cảm ứng giả lập. Mỗi dòng có thao tác được chấp nhận, kích thước vùng vẽ WebGL, mã băm hai ảnh, kết quả chuyển sang 2D bằng bàn phím và kiểm tra dữ liệu sau khi tải lại.

- Lượt đầu đạt 297/300. Một nút tiếng Anh dài ở mỗi bài `refraction` và `bead_scattering` làm khung nhìn rộng hơn màn hình. Sau khi cho nút xuống dòng, cả hai bài nhận đúng lần chạm đầu tiên. Giao diện con lắc bắt bi cũng được sửa để phân biệt vị trí cất và vị trí đã lắp.
- Bảng tổng hợp giữ 294 kết quả `final320`, ba kết quả `retest320` cho `pendulum`, `hooke`, `ohm` và ba kết quả `wraptest` cho `refraction`, `bead_scattering`, `ballistic_pendulum`. Cả 300 ảnh sau thao tác có mã băm khác ảnh đầu. Bài `ballistic_pendulum` dùng thao tác lắp máng.
- Trong đợt này, tất cả các bàn đều dùng chế độ tự động với bộ đệm rộng từ 500 đến 552 pixel. Ở bàn Ohm, các bài kiểm tra riêng xác nhận mạch hở và nối tắt chặn ghi, học sinh có thể sửa năm dây và đọc 0,600 A ở 6 V và 0,900 A ở 9 V với nhánh 10 Ω. Kiểm tra riêng hai nhánh gồm cả quá thang, đổi góc nhìn, ghi lặp, tải lại và xuất CSV/JSON.
- Kiểm tra `browser-laboratory-quality-v122.py` đã đo vùng vẽ thật của năm chế độ, kiểm tra bố cục ở mười kích thước và xuất PNG Ohm 3840 × 2160. Ở tỉ lệ màn hình khác 16∶9, độ phân giải khi xem giữ tỉ lệ của bàn và bị giới hạn bởi số điểm ảnh, cạnh dài và khả năng WebGL của thiết bị. Chế độ tự động giảm tải khi di chuyển mô hình lớn.
- Kiểm tra `browser-closeups-v122.py` xác nhận trên `energy` và `young` rằng xem gần bằng phím hay chạm không lắp dụng cụ hoặc sinh số đo, sau đó lắp, hoàn tác, làm lại và tải lại được.

Chạy lại từ thư mục gốc với máy chủ cục bộ đang hoạt động.

```powershell
python checks/browser-workbench-audit-v122.py --chromium "C:/Program Files/Google/Chrome/Application/chrome.exe" --url http://127.0.0.1:4194 --width 320 --locale en-US --out "$env:TEMP/quanh-lab-320"
```

## Nguồn số liệu ở 390 px

| Lượt trong cột `run` | Số bài dùng kết quả | Thao tác được xác nhận |
| --- | ---: | --- |
| `post` | 290 | Thao tác trên bàn, đổi góc nhìn và tải lại |
| `retry` | 6 | Kéo linh kiện đến đúng vị trí ở năm bài từ trường, gồm `compass_coil`, và treo quả nặng trong bài con lắc |
| `retry2` | 3 | Gắn linh kiện vào mạch ở `star_delta`, `kelvin_four_wire` và `emf_compensation` |
| `retry4` | 1 | Lắp máng trước khi đặt bi trong `ballistic_pendulum` |

Lượt đầu chưa tìm được vị trí lắp ở `compass_coil`. Kịch bản sau đó dùng điểm gắn chuyên biệt. Nhóm QA cũng loại thao tác giữ con lắc đứng yên và rút dây khi chưa nối. Khi thử gắn cốc ở `ballistic_pendulum`, mô hình nhận thao tác nhưng ảnh vẫn giống nhau. Kết quả của bài này trong bảng chỉ xác nhận thao tác lắp máng.

Mã hiển thị được chỉnh trong quá trình thử. Cột `webgl2_buffer` ghi kích thước bộ đệm thực tế của từng lượt. Có 113 bài dùng 346 × 315 px và 187 bài dùng bộ đệm rộng 640–692 px, trong đó 181 bài dùng 692 × 630 px. Cột `stage_ready_ms` phụ thuộc tải máy. Hai cột SHA-256 giúp đối chiếu ảnh ban đầu và ảnh sau thao tác được lưu cục bộ.

## Phạm vi

Bảng này phản ánh nhiều lượt thử trong quá trình phát triển. Việc xác nhận bản phát hành cuối, phép đo đúng và sai theo từng mô hình, xuất dữ liệu, độ nét 4K, tốc độ khung hình, điện thoại thật, Safari và đánh giá của giáo viên cần bằng chứng riêng.

Để chạy lại trên một bản cố định, khởi động máy chủ thử nghiệm rồi chạy từ thư mục gốc của kho với Python và Playwright.

```powershell
python checks/browser-workbench-audit-v122.py --chromium "C:/Program Files/Google/Chrome/Application/chrome.exe" --url http://127.0.0.1:4194 --width 390 --out "$env:TEMP/quanh-lab-v122-390"
```
