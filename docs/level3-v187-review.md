# Rà soát cân xoắn Cavendish v187

## Thiết bị thực tế đã đối chiếu

- [PASCO Cavendish Gravitational Torsion Balance AP-8215A](https://www.pasco.com/products/lab-apparatus/fundamental-constants/cavendish-gravitational-torsion-balance) mô tả dây xoắn, tay cân ngang, hai cầu thử, hai cầu nguồn trên xe trượt, ray khoảng cách, chỉnh điểm không và quang kế.
- [PASCO Centripetal Force Apparatus ME-8088](https://www.pasco.com/products/lab-apparatus/mechanics/centripetal-force-and-rotation/centripetal-force-apparatus) được dùng để đối chiếu cách bố trí giá, ray và cụm cảm biến trong bàn phòng thí nghiệm.

## Bàn mô phỏng

`gravitational_force` giữ ID, phiên, dữ liệu notebook và JSON phiên cũ. Bàn 3D có phòng thí nghiệm sáng, bàn thao tác, vỏ che cân xoắn, dây xoắn, tay cân, hai cầu thử, hai cầu nguồn trên xe trượt, ray có thước, núm chỉnh không, quang kế và màn hình số. Học sinh kéo/chạm lắp từng cụm theo thứ tự, chỉnh điểm không khi xe ở ngoài ray rồi đưa xe vào ray để đo.

Mô hình dùng `F = G M m / r²`, trong đó `r` là khoảng cách tâm hai cầu. Dữ liệu đo có nhiễu nhỏ để học sinh ghi bảng và kiểm tra tỉ lệ nghịch bình phương. Mô hình lí tưởng bỏ qua rung nền, ma sát ray, độ cứng hữu hạn của dây và sai số hiệu chuẩn thiết bị thật.

## Kiểm tra riêng

```text
npm run check -- gravitational_force
PASS model, 3D entry, CSS, initial data and notebook
PASS inverse-square oracle, calibrated range, repeat and persistence

node checks/gravity-balance-practice-v106.mjs
PASS gravity balance oracle and persistence

python -B checks/browser-gravity-balance-v187.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366, 390 and 320 px
PASS assembly, zero adjustment, two distances, JSON export and reload

WebGL UHD
PASS 3840×2160
```

Các cỡ nhỏ dùng Chrome với cảm ứng mô phỏng. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.
