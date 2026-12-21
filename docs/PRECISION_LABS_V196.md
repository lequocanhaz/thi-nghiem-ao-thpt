# Quanh Lab — bàn Venturi v196

Ngày kiểm tra: 21/12/2026

## Phạm vi

`#lab/venturi` mở trực tiếp bàn 3D Ống Venturi và áp kế vi sai trên trang bài. Bàn có ống trong suốt, đoạn rộng, cổ hẹp, cổng A–B–C, hai dây áp kế màu đỏ/xanh, bơm mồi, van lắp ống và khung áp kế đọc số.

## Quy trình đo

1. Lắp ống vào giá.
2. Mồi đầy nước.
3. Kéo dây `+` đến một cửa đoạn rộng và dây `−` đến cửa cổ hẹp. Nối hai dây cùng một cửa hoặc thiếu cửa cổ sẽ bị chặn.
4. Đặt mốc 0 khi bơm tắt.
5. Bật bơm, chọn tỉ số tiết diện và tốc độ, đọc áp kế rồi ghi số.
6. Khi đổi tốc độ, tỉ số hoặc vị trí dây, bơm tắt và mốc 0 tự mất. Học sinh phải zero lại trước lượt đo mới.

## Mô hình vật lí

Với `S₁/S₂ = ratio`, `v₁ = speed` và nước `ρ = 1000 kg/m³`:

```text
S₁v₁ = S₂v₂
p₁ − p₂ = ρ(v₂² − v₁²)/2
h = (p₁ − p₂)/(ρg)
```

Dấu số đọc là `p₊ − p₋`. Đảo dây áp kế đổi dấu chênh áp và cột nước. Số đọc chỉ xuất hiện sau khi mạch chất lưu đã lắp, mồi, nối đúng, zero và bật bơm.

## Kiểm thử

- `node checks/pipe-flow-practice-v101.mjs` đạt 224 cấu hình Venturi và 384 mẫu Poiseuille, gồm biên, nối sai, đảo dấu, zero lại, lặp đo và xuất phiên.
- `node checks/venturi-v196.mjs` đạt lắp ráp, cản đo khi sai cửa, vô hiệu mốc 0 sau khi đổi cấu hình và round-trip IndexedDB/local session.
- `npm run check -- venturi` đạt mô hình, 3D entry, CSS, notebook và test riêng.
- Chrome local đã mở `#lab/venturi` ở 1366, 390 và 320 px. Đã lắp ống, mồi, kéo hai dây, zero, bật bơm, đọc `1,5 kPa` và không có lỗi trang. Hai cỡ nhỏ là viewport cảm ứng mô phỏng, chưa phải điện thoại thật, Safari hoặc GPU thật.
- Ảnh xem trước `dist/previews/v196/venturi.webp` là WebP 640×400 lấy từ canvas 3D sau khi lắp và đọc số.
