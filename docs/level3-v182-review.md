# Rà soát bàn Tia nước từ lỗ nhỏ v182

## Phạm vi

`torricelli` giữ nguyên ID, đường dẫn `#lab/torricelli`, khóa phiên và bảy cột số đo. Bàn 3D mô phỏng một bộ **orifice and free-jet flow** giáo dục gồm bình chứa rộng, đầu phun ngang, van, ray chia khoảng cách và cốc hứng. Cấu hình thiết bị được đối chiếu với mô tả thiết bị Armfield [F1-17 Orifice and Free Jet Flow](https://armfield.co.uk/product/f1-17-orifice-and-free-jet-flow/) và quan hệ Torricelli trong [OpenStax University Physics, Fluid Dynamics](https://openstax.org/books/university-physics-volume-1/pages/14-5-fluid-dynamics).

## Thay đổi v182

- Bản 3D giữ thao tác chạm vào từng bộ phận, kéo cốc trên ray, phím tắt, nhãn vị trí và tia nước chuyển động.
- Sơ đồ dự phòng 2D dùng backing store theo kích thước CSS và mật độ điểm ảnh, tối đa DPR 3. Điều này giữ nét khi phóng lớn và không làm biến dạng ở 320–390 px.
- Ray và tia có tương phản cao hơn. Hai trường thông số xếp hai cột ở màn hình hẹp vừa và một cột ở màn hình rất hẹp.
- Thêm mô tả ẩn cập nhật theo trạng thái để trình đọc màn hình biết cột nước, vận tốc tia, tầm bay và vị trí cốc.
- Bổ sung kiểm tra trình duyệt riêng cho bàn 3D, kéo cảm ứng, ghi sổ, xuất CSV/JSON và không tràn ngang.

## Mô hình và giới hạn

Với nước, `g = 9,81 m/s²`, bình đủ rộng, hai đầu ở cùng áp suất khí quyển, dòng ổn định, hệ số xả bằng 1, bỏ qua nhớt, cản không khí, co dòng và tụt mực nước. Mô hình dùng

`v = √(2gh)`, `Q = Sv`, `V₁s = Q × 1 s`, và tầm bay ngang `x = v√(2Δy/g)` với `Δy = 0,5 m`.

`pressureHeadKPa` là áp suất dư tương đương `ρgh` của nước, không phải áp suất tuyệt đối. Kích thước 3D chỉ dùng để quan sát. Miền nhập rộng hơn thiết bị thực tế là miền toán học của mô hình lý tưởng, không phải thông số khuyến nghị để chế tạo.

## Bằng chứng kiểm tra

```text
npm run check -- torricelli
PASS model and 63 independent measurement cases

python -B checks/browser-torricelli-v182.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366 px, 390 px, 320 px
PASS assembly, touch/drag, measurement, notebook, CSV/JSON and no horizontal overflow
3840×2160 viewport with Ultra 4K selection: PASS, no horizontal overflow
```

Kiểm tra dùng Chromium với cảm ứng mô phỏng ở hai cỡ nhỏ. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.
