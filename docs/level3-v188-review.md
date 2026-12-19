# Rà soát bàn quỹ đạo tròn v188

## Thiết bị thực tế đã đối chiếu

- [Air Track Apparatus Complete](https://www.americanscientific.com/air-track-apparatus-complete.html) được dùng để đối chiếu ray đệm khí, xe trượt, thước và bộ đo quang.
- [Flinn Planetary Orbits Laboratory Kit](https://www.flinnsci.com/planetary-orbits---student-laboratory-kit/ap7326/) được dùng để đối chiếu ý tưởng bàn quỹ đạo, tiêu điểm và cách ghi hình quỹ đạo. Bài `orbit` dùng cấu hình tròn một tâm lực, nên không hiển thị hai chốt tiêu điểm của bài elip.

## Bàn mô phỏng

`orbit` giữ ID, cột số đo, phiên và các liên kết cũ. Bàn v188 có ray air-track, mặt bàn xanh, thước chia, xe trượt có bánh và bệ phóng tiếp tuyến, cổng quang, vòng quỹ đạo màu vàng, màn hình chu kì, tủ phòng thí nghiệm và bảng hướng dẫn. Học sinh kéo/chạm hành tinh, bệ phóng và cổng vào ngàm, đặt mốc, khớp tốc độ tròn rồi chạy lượt đo.

Mô hình dùng `v = √(GM/r)` và `T = 2πr/v`, bỏ qua lực cản và sai số quang kế. Tốc độ phóng lệch quá 0,01 km/s bị chặn khỏi phép đo quỹ đạo tròn.

## Kiểm tra riêng

```text
npm run check -- orbit
PASS model, 3D entry, CSS, initial data and notebook

node checks/kepler-flight-practice-v112.mjs
PASS orbit, kepler and escape_speed, 225 physical samples

python -B checks/browser-orbit-v188.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366, 390, 320 and 3840 px
PASS assembly, circular readings, JSON export, reload and overflow check
```

Ảnh preview `dist/previews/v188/orbit.webp` được lấy từ ảnh WebGL 3840 × 2160. Kích thước nhỏ dùng Chrome với cảm ứng mô phỏng. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thật.
