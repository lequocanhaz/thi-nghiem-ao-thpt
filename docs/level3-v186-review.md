# Rà soát bàn vòng tròn đứng v186

## Thiết bị tham khảo

- [PASCO Centripetal Force Apparatus ME-8088](https://www.pasco.com/products/lab-apparatus/mechanics/centripetal-force-and-rotation/centripetal-force-apparatus) mô tả khung gắn giá, mô-tơ, rãnh trượt, khối cân bằng, puli trung tâm, dây qua puli, cảm biến lực và photogate.
- [University of Colorado Ball on String](https://physicslabs.colorado.edu/demos/mechanics/motion-in-two-dimensions/central-forces/ball-on-string/) mô tả quả cầu, dây cotton, nút buộc và tay cầm cho nhiều bán kính.

## Bàn mô phỏng

vertical_circle giữ ID, phiên và cột dữ liệu cũ. Bàn 3D có phòng thí nghiệm, bàn thao tác, giá thép, trục và puli trung tâm, dây, quả nặng, cảm biến lực, thanh bán kính, thanh tốc độ, màn hình số, nút chỉnh không, thang lực và nhả vật. Học sinh lắp từng bộ phận bằng kéo/chạm theo hướng dẫn.

Mô hình dùng v_min = sqrt(gr) và T_top = m(v²/r − g). Khi vận tốc dưới ngưỡng, dây chùng và quỹ đạo chuyển sang đoạn ném ngang. Bỏ qua khối lượng dây, ma sát, độ giãn dây và hiệu chuẩn cảm biến thật.

## Kiểm tra

npm run check -- vertical_circle
PASS model, 3D entry, CSS, initial data and notebook
PASS 896 slack, 28 threshold, 888 taut and 540 overload configurations

python -B checks/browser-vertical-circle-v186.py --url http://127.0.0.1:4176 --chromium CHROME
PASS 1366, 390 and 320 px
PASS real-bench guide, ordered assembly, taut/slack readings, JSON and reload

checks/browser-bench-uhd.py
PASS WebGL 3840×2160

Các cỡ nhỏ dùng Chrome cảm ứng mô phỏng. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thí nghiệm thật.

