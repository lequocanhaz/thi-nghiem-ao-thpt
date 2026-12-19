# Năm bàn điện từ và quang học v193

Các bài `bridge`, `induction`, `solenoid`, `young` và `prism` mở thẳng bàn 3D qua `#lab/<id>`. Tìm theo tên, tên dụng cụ hoặc hiện tượng trong thư viện. Chạm từng chi tiết trên khay, kéo nó vào đế hoặc chọn bằng nút tương ứng. Khi bàn đang được chọn, Enter và phím cách thực hiện bước tiếp theo. Các phím số 1 đến 4 chọn chi tiết. Chọn Xem gần để đọc mặt số và Home để trở về toàn cảnh.

## Thiết bị và giới hạn

| Bài | Thiết bị tham khảo | Mô hình và phép đối chiếu |
| --- | --- | --- |
| Cầu Wheatstone | [PHYWE, Wheatstone bridge](https://www.phywe.com/experiments-sets/university-experiments/wheatstone-bridge_10188_11119/) | Hai bộ chia áp, vôn kế lí tưởng. Khi U = 6 V và ba nhánh lần lượt 20, 40, 30 Ω, đổi R₄ từ 45 đến 60 Ω đưa UAB từ 0,400 về 0,000 V. Kiểm tra cân bằng bằng tích chéo trước khi làm tròn. |
| Cảm ứng điện từ | [PHYWE, xung cảm ứng Faraday](https://www.phywe.com/experiments-sets/university-experiments/induced-voltage-pulse-and-faraday-s-law-of-induction-with-cobra-smartsense_27593_29606/) | Lưỡng cực điểm rơi dọc trục, cuộn mỏng, không tải, không ma sát. Nam châm N hướng xuống, đỏ nối A, h = 20 cm, N = 500. Đọc −1,045 V ở 193 ms và +1,140 V ở 211 ms. Tua chậm chuyển động, lấy mẫu theo thời gian vật lí. |
| Từ trường trong ống dây | [PASCO, ống dây lõi không khí](https://www.pasco.com/products/lab-apparatus/electricity-and-magnetism/magnetic-fields/air-core-solenoid-1-6a) và [Vernier, Solenoid](https://www.vernier.com/product/solenoid/) | Trường đều gần tâm ống dài 0,50 m. Đầu Hall đo thành phần theo trục nhạy, giới hạn vùng khảo sát ±12 cm. N = 500 và I = 2 A cho 2 513,3 µT ở 0° và −2 513,3 µT ở 180°. |
| Giao thoa khe Young | [PHYWE, thí nghiệm Young](https://www.phywe.com/experiments-sets/student-experiments/young-s-double-slit-experiment_9108_10039/) và [laser qua hai khe](https://www.phywe.com/experiments-sets/student-experiments/diffraction-at-a-double-slit-with-laser_30374_32387/) | Hai khe hẹp, góc nhỏ. Đọc hai vân sáng liền kề trên màn phóng đại, theo hướng x trên thước. Với λ = 550 nm, a = 0,40 mm và D = 1,50 m, khoảng vân 2,0625 mm được đọc là 2,06 mm. Tại D = 2 m, đọc 2,75 mm. |
| Tán sắc qua lăng kính | [PHYWE, máy quang phổ lăng kính](https://www.phywe.com/physics/light-optics/light-propagation/index-of-refraction-dispersion-and-resolving-power-of-a-prism-spectroscope_17520_19523/) | Khúc xạ Snell ở hai mặt, nội suy chiết suất giữa hai đầu phổ. A = 50°, n trung bình = 1,50, Δn = 0,040. Hai góc lệch cực tiểu riêng là 27,4° và 29,9°. Hiệu 2,5° khác khái niệm độ rộng phổ khi giữ nguyên góc tới. |

Các vật thể là hình học tự dựng. Màu tia, chiều dày dây, kích thước khe, số vòng vẽ và khoảng cách trên bàn được điều chỉnh để nhìn rõ. Đọc các đại lượng theo thang chia ghi trên dụng cụ. Các hãng nói trên cung cấp ví dụ về bố trí thực tế. Thông số mô phỏng do Quanh Lab chọn.

## Dữ liệu và kiểm tra

- Dữ liệu của bốn bài giữ mô hình cũ được bổ sung trạng thái lắp sau khi kiểm tra tính hợp lệ. Bài Cảm ứng điện từ thay máy phát khung quay bằng ống thả nam châm. Dữ liệu gốc `quanh-practice-induction-v1` tải được nguyên vẹn, bàn mới lưu riêng vào `quanh-practice-induction-drop-v1`.
- Dùng `npm run check -- bridge induction solenoid young prism`. Các phép đối chiếu độc lập bao gồm 324 cấu hình cầu, 552 đỉnh xung theo đạo hàm số, 324 số chỉ Hall, 238 cặp vân và 12 trường hợp ngoài màn, 100 cặp cực tiểu và 289 tia phản xạ toàn phần.
- Với máy chủ phục vụ thư mục `dist`, chạy `python checks/browser-precision-v193.py http://127.0.0.1:8794 --search --chrome <chrome.exe>`. Kiểm tra từng đường dẫn, thao tác sai, lắp, đọc, đo lặp, nhập JSON, tải CSV, ghi chú, khôi phục sau tải lại và đồ thị trong cảnh. Dùng `--keyboard --quick --widths 1366` để thử bàn phím, vòng lặp, tệp cũ và giới hạn sự kiện. Dùng `--covers --output <thư-mục>` để chụp từ WebGL.
- Đã kiểm tra trên Chrome 159 ở 1366 px và hai khung mô phỏng chạm 390, 320 px. Hai ca tải trang lỗi trong khi chạy đồng thời đã được kiểm tra lại tuần tự. Có lượt tiếng Anh và giảm chuyển động. Ảnh 3840 × 2160 được chụp ở chế độ 4K sau khi lắp, không phải phép đo tốc độ khung hình. Chưa kiểm tra điện thoại thật, Safari hoặc nghiệm thu giáo viên.
