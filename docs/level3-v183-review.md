# Rà soát bàn Rơi có lực cản tuyến tính v183

## Phạm vi

`drag_fall` giữ nguyên ID, đường dẫn `#lab/drag_fall`, khóa phiên và các cột số đo. Bàn 3D mô phỏng một tháp rơi có cuộn nhả điện từ, xe mang vật, phanh/đầu đo và thanh cảm biến tốc độ có vạch chia. Thiết bị được đối chiếu với [Vernier Photogate](https://www.vernier.com/product/photogate/) và mô hình lực cản tuyến tính trong [OpenStax College Physics 2e, Drag Forces](https://openstax.org/books/college-physics-2e/pages/5-2-drag-forces).

## Thay đổi v183

- Bổ sung cuộn nhả điện từ trên đầu tháp và thanh cảm biến vận tốc có vạch chia, nhãn thiết bị thực tế.
- Giữ thao tác lắp thiết bị theo thứ tự, kéo/chạm, đặt mốc, nhả vật, ghi số đo và xuất dữ liệu.
- Mô hình dùng `v(t)=mg/b(1-e^(-bt/m))`, `v_terminal=mg/b` và `F_net=mg-bv`.
- Bổ sung kiểm tra trình duyệt riêng cho bàn 3D, thao tác chạm ở 390/320 px, đo, xuất JSON và tải lại.

## Giả định và giới hạn

Mô hình dùng lực cản tuyến tính `F_drag=bv`, gia tốc `g=9,81 m/s²`, vật bắt đầu từ trạng thái nghỉ và bỏ qua lực nổi, ma sát ray, rung, giới hạn hành trình và độ trễ cảm biến. Thanh cảm biến và kích thước 3D là minh họa, không phải thông số hiệu chuẩn của thiết bị thật.

## Bằng chứng kiểm tra

```text
npm run check -- drag_fall
PASS #lab/drag_fall model, 3D entry, CSS, initial data and notebook
PASS drag_fall: five independent terminal-speed, velocity and net-force samples with assembly gates
PASS scoped check · 1 lab(s), 1 test file(s)

python -B checks/browser-drag-fall-v182.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366 px, 390 px, 320 px
PASS assembly, release, terminal-speed measurement, export and reload
```

Kiểm tra dùng Chromium với cảm ứng mô phỏng ở hai cỡ nhỏ. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.
