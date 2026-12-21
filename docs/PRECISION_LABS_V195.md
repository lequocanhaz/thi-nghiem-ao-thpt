# Quanh Lab — bàn đo v195

Ngày kiểm tra: 21/12/2026

## Phạm vi

Lượt này thay bàn thực hành chính cho năm bài `photoelectric`, `planck_led`, `torricelli`, `pressure` và `wire_field`. Mỗi bài mở trực tiếp trong trang bài, dùng chung trạng thái lắp ráp, đồ thị và sổ tay với phần đo. Không mở một tab “Thực hành trực tiếp” riêng.

## Mô hình và điều kiện đo

| ID | Mô hình | Mốc kiểm tra độc lập |
|---|---|---|
| `photoelectric` | Đèn đơn sắc, tế bào quang điện, vôn kế hãm, cọc P/N | λ = 400 nm, A = 2 eV → Kmax = Us = 1,0996 V |
| `planck_led` | Bảng LED, nguồn DC, vôn kế, cọc P/N | λ = 590 nm, U = 2,10 V → h = 6,6216 × 10⁻³⁴ J·s |
| `torricelli` | Bình cột áp, vòi, thước, cốc 500 mL | h = 0,30 m → v = 2,426 m/s, Q = S·v |
| `pressure` | Bể, ray đầu dò, áp kế số | nước, h = 0,20 m → Δp = 1,962 kPa, p_abs = 103,262 kPa |
| `wire_field` | Nguồn dòng, dây thẳng, đầu dò Hall, từ kế | I = 5 A, r = 5 cm, α = 0° → B = 20 µT |

## Đã kiểm tra

- `npm run check -- photoelectric,planck_led,torricelli,pressure,wire_field` PASS.
- Năm test Node riêng trong `checks/*-v195.mjs` PASS, gồm mốc vật lí, điều kiện biên, trạng thái sai, reset và serialize/parse phiên.
- Browser cục bộ bằng Chromium/Chrome automation. Đã chạy đủ 15/15 ca ở 1366, 390 và 320 px, gồm mở route, lắp dụng cụ, nối cọc, đo, ghi sổ và tải lại. Canvas 3D hiện diện, không có lỗi console ở phiên sạch.
- Các cỡ 390 và 320 px là viewport cảm ứng mô phỏng, chưa phải điện thoại thật hoặc Safari. Chưa nghiệm thu GPU thật, Android/iPhone, giáo viên hoặc thiết bị phòng thí nghiệm.

## Lưu ý triển khai

- Đồ họa 3D dùng vật liệu và hình học tái sử dụng. Độ nét Ultra 4K vẫn là lựa chọn của người dùng, không ép buffer 4K trên màn hình nhỏ.
- Hai bàn chất lưu lấy đồ thị từ `pressure(s)` và `jet(s)`, không đọc các biến rời khiến số chỉ lệch state. Đầu dò và áp kế được giữ nhìn thấy trước khi lắp, jet dùng đúng gán vòi–bình–thước–cốc và parabol bắt đầu tại miệng vòi.
- `photoelectric`, `planck_led` bắt buộc dây đỏ vào P và dây đen vào N. `wire_field` bắt buộc dây đỏ vào A và dây đen vào B.
- Không tuyên bố đã kiểm tra GPU thật, iPhone, Android hoặc Safari.
