# Năm bàn thí nghiệm đo lường v194

Phạm vi của bản này gồm năm bài mở trực tiếp trong trang bài học bằng ID cũ. Mỗi bàn dùng mô hình 3D trên mặt bàn, khay lắp ráp, thao tác kéo/chạm, đo lặp, đồ thị, sổ tay và dữ liệu phiên tương thích.

## Các bài và thiết bị

| ID | Bàn và thiết bị mô phỏng | Đối chiếu độc lập |
| --- | --- | --- |
| `laser_time` | Bộ phát/thu laser 650 nm, gương hồi quy trên ray cm, module CH1/CH2, BNC và dao động kí | PASCO Complete Speed of Light Apparatus OS-9261 và PHYWE Speed of Light Meter. Xung đi hai chiều, `v = 2(d-d₀)/(t-t₀)`, `n = 1,00027`. |
| `spectrometer` | Ống phóng điện, nguồn cao áp, sợi quang SMA, CCD 380–760 nm, màn phổ | Vernier Go Direct Emissions Spectrometer và Spectrum Tubes. Dùng vạch NIST chọn lọc, trừ nền tối, ADC 12-bit, FWHM 3 nm. |
| `rutherford` | Buồng chân không trong suốt, lá Au/Al ở tâm, nguồn α, đầu dò trên tay quay và màn phân bố góc | PHYWE Rutherford MCA và Eisco Alpha Scattering. Tán xạ Coulomb một lần, `R ∝ Z²/[E² sin⁴(θ/2)]`, Poisson seeded. |
| `surface_tension` | Cân lực, vòng Du Noüy, cốc mẫu, giá hai cột, màng và màn giữ đỉnh | PHYWE Du Noüy Ring Method và IAPWS Release on Surface Tension of Water. `γ = (Fmax-Fkhô)/(2πD)`, có nước/etanol và 10–40 °C. |
| `reynolds` | Bể ổn áp, ống thủy tinh Ø10 mm, bình màu/kim, van, ống đong 500 mL, đồng hồ và đồ thị | Armfield F1-20 và TecQuipment Osborne Reynolds Apparatus. `Q=V/t`, `v=4Q/(πD²)`, `Re=vD/ν`, vùng 2 300 và 4 000. |

## Tương tác và giới hạn

- Bộ phận được đặt từ khay bằng chạm hoặc kéo vào đúng đế. Mô hình dùng chuyển động bay có gia tốc mượt. Các núm và thanh chỉnh dùng kéo trên mặt phẳng vật thể, có bước số rõ ràng.
- Mạch, bộ dò, nắp buồng, màng và bình hứng có điều kiện khóa. Thao tác sai hiển thị nguyên nhân và không cho ghi số đo. Dừng, lặp, xem lại, CSV/JSON, tải lại và ghi chú được giữ qua IndexedDB/localStorage theo cơ chế phiên hiện có.
- Canvas hỗ trợ `auto`, HD, FHD, QHD và 4K. Chế độ 4K được kiểm tra bằng bộ đệm WebGL 3840 × 2160 và PNG cùng kích thước. Ảnh xem trước thư viện là WebP 640 × 400 trong `dist/previews/v194/`.
- Các phép đo là mô hình số có đơn vị, độ chia và điều kiện được ghi trong bài. Chuyển động xung, đếm hạt và vệt màu được chiếu chậm để theo dõi.

## Kiểm thử v194

```text
npm run check -- laser_time spectrometer rutherford surface_tension reynolds
python -B checks/browser-precision-v194.py http://127.0.0.1:8794 --challenge --labs laser_time spectrometer rutherford surface_tension reynolds --widths 1366
python -B checks/browser-precision-v194.py http://127.0.0.1:8794 --quick --extras --labs laser_time spectrometer rutherford surface_tension reynolds --widths 1366 390 320
python -B checks/browser-precision-v194.py http://127.0.0.1:8794 --hands-on --labs laser_time spectrometer rutherford surface_tension reynolds --widths 1366 390 320
python -B checks/browser-precision-v194.py http://127.0.0.1:8794 --search --labs laser_time spectrometer rutherford surface_tension reynolds --widths 1366
```

Kết quả trước phát hành

- Sáu kiểm tra Node riêng đạt, gồm 27 cấu hình laser, 320 cấu hình Reynolds, 24 ca Rutherford với 2 000 hạt Poisson seeded, CCD/đỉnh phổ và 328 ca vòng Du Noüy.
- Browser challenge đạt ở 1366 px. Quick/extras đạt ở 1366, 390 và 320 px, gồm lắp bằng cảm ứng mô phỏng, ca sai, dừng/lặp, ghi sổ, xuất CSV/JSON và tải lại.
- Hands-on đạt ở 1366, 390 và 320 px. Lượt này kéo/chạm dây, thanh chỉnh, đầu dò, núm van, núm nhiệt độ và các phím đo trên bàn 3D, sau đó ghi một số đo hợp lệ cho từng bài.
- Tìm kiếm tiếng Việt, đường dẫn bài độc lập, VI/EN, KaTeX và ảnh preview 640 × 400 được kiểm tra. Năm ảnh 4K có buffer/PNG 3840 × 2160.

Các cỡ 390 và 320 px là mô phỏng cảm ứng trong Chromium. Đây chưa phải kiểm thử trên điện thoại thật, Safari, GPU riêng hoặc nghiệm thu của giáo viên. Ảnh 4K xác nhận kích thước kết xuất, không phải tốc độ khung hình.

## Nguồn tham khảo

- https://www.pasco.com/products/lab-apparatus/fundamental-constants/complete-speed-of-light-apparatus
- https://www.phywe.com/experiments-sets/university-experiments/measuring-the-velocity-of-light_10175_11106/
- https://www.vernier.com/product/go-direct-emissions-spectrometer/
- https://www.vernier.com/product/spectrum-tubes/
- https://www.phywe.com/experiments-sets/nobel-prize-experiments/rutherford-experiment-with-mca_10194_11125/
- https://www.eiscolabs.com/products/alpha-scattering
- https://www.phywe.com/experiments-sets/university-experiments/surface-tension-with-the-ring-method-du-nouy-method_10172_11103/
- https://iapws.org/technical-guidance/release/Surf-H2O
- https://armfield.com/product/f1-20-osborne-reynolds-demonstration/
- https://www.tecquipment.com/osborne-reynolds-apparatus
