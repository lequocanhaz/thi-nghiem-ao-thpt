# Bài 002 · Dao động điều hòa

Ngày 14/12/2026. [Mở bài Dao động điều hòa](https://physicslab.tech/index.html#lab/oscillation).

## Cách khảo sát

- Kéo điểm M quanh vòng tròn hoặc kéo băng giấy để dừng ở pha cần xem. Các mốc 0, π/2, π, 3π/2 và 2π bên dưới bàn cho phép chọn nhanh. Khi bàn 3D nhận tiêu điểm, phím mũi tên dịch π/12, giữ thêm Shift để dịch π/2. Phím cách chạy hoặc tạm dừng.
- Đường kính −A đến +A nằm ngang. Đường dóng nét đứt từ M đến P cho biết hình chiếu lên trục thẳng đứng. Đọc li độ ở vật và trên băng giấy tại cùng thời điểm.
- Khi chỉ quan sát li độ, trục tung dùng cm. Chọn **Vận tốc v** hoặc **Gia tốc a** trên băng giấy để chuyển sang thang −1 đến +1 và xem pha tương ứng. Ba đường chia lần lượt cho A, ωA và ω²A. Các số chỉ dưới bàn vẫn có đơn vị vật lí. Tắt cả hai đường so sánh để trở về cm.
- Kéo vật và thả ra hoặc đặt li độ, rồi chọn **Thả vật**. Chọn **Bấm giờ**. Sau ít nhất một vòng trọn, chọn **Chốt số đo** rồi **Ghi số đo**. Đổi biên độ và đo lại với cùng m, k để kiểm tra xem chu kì có thay đổi hay không.
- Trong lúc bấm giờ, thao tác thay đổi pha hoặc thiết lập bị khóa cả khi tạm dừng. Đồng hồ tính số vòng trọn từ khi bấm đến lần gần nhất vật trở lại cùng pha, rồi làm tròn thời lượng đến 0,01 s. Chu kì đo được bằng thời lượng chia số vòng trọn.
- Bản 2D và 3D dùng chung thiết lập, đồng hồ và sổ tay. Dữ liệu cũ giữ khóa `quanh-practice-oscillation-v1`. Có thể tải lại trang và xuất CSV hoặc JSON.

## Mô hình

Chọn gốc tại vị trí cân bằng và chiều dương hướng lên. Bỏ qua ma sát và khối lượng lò xo. Với ω = √(k/m), T = 2π/ω và φ = ωt + φ₀, ta có x = A sin φ, v = ωA cos φ, a = −ω²x. Thả từ nghỉ tại +A ứng với φ₀ = π/2, tại −A ứng với φ₀ = 3π/2. Khi A = 0, không xác định được pha và không thể bấm giờ đo chu kì.

Ví dụ với m = 0,5 kg, k = 10 N/m và A = 8 cm, T ≈ 1,405 s và cơ năng bằng 32 mJ. Mọi pha trên bàn dùng radian.

| φ (rad) | x (cm) | v (cm/s) | a (cm/s²) |
| --- | ---: | ---: | ---: |
| 0 | 0 | 35,78 | 0 |
| π/4 | 5,66 | 25,30 | −113,14 |
| π/2 | 8 | 0 | −160 |
| π | 0 | −35,78 | 0 |
| 3π/2 | −8 | 0 | 160 |

## Kiểm tra

- `npm run check` bao gồm `checks/oscillation-phase-v125.mjs` và `checks/oscillation-practice-v94.mjs`. Kiểm tra 882 lần chọn pha, 25 mốc radian, nhãn Việt và Anh, đổi đơn vị, bảo toàn cơ năng và 2.830 kiểm tra mô hình, đồng hồ và phiên đo.
- `checks/browser-oscillation-v125.py` dùng Playwright mở đường dẫn chính trong Chrome, kiểm tra WebGL2, độ rộng đường chuẩn hóa trên ảnh, bật tắt từng đường, kéo M, thay đổi li độ thả, chặn dừng sớm, đo lặp, chuyển 2D/3D, tải lại, đối chiếu CSV và JSON.
- `checks/browser-workbench-audit-v122.py` kiểm tra thao tác chung của các bài oscillation, energy, ohm, lens, lever và gas. Bản này thiết kế riêng cho oscillation.
- Trong **Tùy chọn**, chọn 4K để ưu tiên độ nét. Thử ở 3840 × 2160 với bộ đệm WebGL rộng ít nhất 3840 px. Chiều cao bám theo tỉ lệ bàn. Trên màn hình hẹp, băng giấy chuyển xuống dưới để dễ đọc. Kích thước 320 và 390 px dùng giả lập cảm ứng. Chưa có kết quả trên điện thoại thật, Safari hoặc từ giáo viên.

Chạy lại trên máy có Python, Playwright và Chrome với máy chủ đang phục vụ `dist/` ở cổng 4196.

```sh
python checks/browser-oscillation-v125.py --url http://127.0.0.1:4196 --chromium "/path/to/chrome" --out /tmp/oscillation-v125 --widths 3840 1366 320 390
```
