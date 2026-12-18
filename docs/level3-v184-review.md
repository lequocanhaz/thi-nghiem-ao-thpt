# Rà soát đường vòng nghiêng lí tưởng v184

## Phạm vi

`banked_turn` giữ nguyên ID, đường dẫn `#lab/banked_turn`, khóa phiên và cột số đo. Bàn 3D mô phỏng đường vòng nghiêng không ma sát với lan can, cọc đỡ, vạch làn, xe thí nghiệm, gia tốc kế và bảng đo góc. Thiết bị tham khảo [Vernier Dynamics Cart](https://www.vernier.com/product/dynamics-cart/).

## Thay đổi v184

- Thêm lan can hai mép, cọc đỡ theo bán kính, vạch làn và bảng inclinometer cập nhật góc nghiêng.
- Siết thứ tự lắp đường vòng → xe → gia tốc kế, giữ thao tác chạm/kéo, thanh tốc độ, đặt mốc, chạy và ghi dữ liệu.
- Đồng bộ cache-busting cho practice và 3D module.

## Mô hình và giới hạn

Với góc nghiêng `θ`, bán kính `r`, tốc độ thử `v`, dùng `v₀=√(rg tan θ)`, `a_dọc=v² cosθ/r−g sinθ`, `a_hướng_tâm=v²/r` và `N/(mg)=cosθ+(v²/r)sinθ/g`. Lấy `g=9,81 m/s²`, mặt đường bỏ qua ma sát, xe bắt đầu từ vạch chuẩn và không mô phỏng lực cản không khí, độ nảy, độ trượt dài hay hiệu chuẩn cảm biến thật. Ghi số đo khi `|a_dọc|≤0,015 m/s²`; nếu vượt ngưỡng, xe trượt lên mép cao hoặc xuống mép thấp và không tạo dòng số đo hợp lệ.

## Bằng chứng kiểm tra

```text
npm run check -- banked_turn
PASS #lab/banked_turn model, 3D entry, CSS, initial data and notebook
PASS banked_turn: ordered track/car/probe assembly and no-slip sample
PASS orbit-mechanics-practice-v110.mjs · 35 valid and 41 rejected configurations

python -B checks/browser-banked-turn-v184.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366 px, 390 px, 320 px
PASS ordered assembly, angle readout, no-slip measurement, JSON export and reload

checks/browser-orbit-mechanics-main-v110.py remains a historical multi-bench test. Its retired 2D-view selectors are not used as release evidence for this 3D-only bench.
```

Kiểm tra dùng Chromium với cảm ứng mô phỏng ở hai cỡ nhỏ. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.
