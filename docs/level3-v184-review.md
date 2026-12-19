# Rà soát đường vòng nghiêng lí tưởng v184

Bản v184 đã được phát hành cùng thẻ thư viện và ảnh xem trước 640 × 400. Bài tiếp theo `drag_fall` đã được kiểm tra riêng ở v185, gồm dựng 3D UHD và route công khai.


## Phạm vi

`banked_turn` giữ nguyên ID, đường dẫn `#lab/banked_turn`, khóa phiên và cột số đo. Bàn 3D mô phỏng đường vòng nghiêng không ma sát với lan can, cọc đỡ, vạch làn, xe thí nghiệm, gia tốc kế và bảng đo góc. Thiết bị tham khảo [Vernier Dynamics Cart](https://www.vernier.com/product/dynamics-cart/).

## Thay đổi v184

- Thêm bàn đỡ có tâm quay, mặt đường phân dải, vạch giữa, lan can hai mép, cọc đỡ, xe có bánh và gia tốc kế `a ↔`. Bảng góc/bán kính trên bàn cập nhật theo tham số.
- Chia rõ các bước lắp đường vòng → xe → gia tốc kế → chỉnh mốc. Bảng điều khiển có thanh tốc độ, các nút chậm hơn/đúng tốc độ/nhanh hơn, số bước, trạng thái từng bộ phận và ba số đọc.
- Giữ thao tác chạm/kéo, đặt mốc, chạy, ghi sổ, xuất JSON/CSV và tải lại. Đồng bộ cache-busting cho practice, runner, view và 3D module.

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
PASS ordered assembly, angle readout, no-slip measurement, JSON/CSV export and reload
checks/browser-bench-uhd.py: PASS, Ultra 4K, WebGL buffer 3840×2160 at 16:9
checks/browser-library-v172.py: PASS 1366, 390, 320 px, 127 public entries (43/61/23)
PASS search “duong vong nghien” → 640×400 preview → 3D at 390 px
PASS both slip directions reject recording and all seven CSV columns match the JSON readings

checks/browser-orbit-mechanics-main-v110.py remains a historical multi-bench test. Its retired 2D-view selectors are not used as release evidence for this 3D-only bench.
```

Kiểm tra dùng Chromium với cảm ứng mô phỏng ở hai cỡ nhỏ. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.
