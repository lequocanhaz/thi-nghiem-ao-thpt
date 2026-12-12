# Bàn 3D trên 300 trang bài học

Sau [278 bài ở v120](./level3-v120-review.md), 22 bài dưới đây đã được đưa vào trang chính. Đường dẫn cũ có `?practice=1` hoặc `?view=model` được chuẩn hóa về cùng bài. Sổ tay dùng chung cho hai góc nhìn. Trang bài có tùy chọn tải dữ liệu mô phỏng cũ, thiết lập liên kết cũ và phiếu khảo sát v72 nếu có lưu trên cùng trình duyệt.

## Dao động

Học sinh lắp bộ ghép để đo hai li độ (`coupled_pendulums`), rót chất lỏng và đo chu kì (`u_tube_oscillation`), đo biên độ hệ có bộ hấp thụ (`vibration_absorber`) và hệ số truyền qua đế rung (`base_isolation`). Với `parametric_oscillation`, `duffing` và `van_der_pol`, học sinh điều chỉnh độ cứng, lực cưỡng bức hoặc hồi tiếp rồi đo li độ theo thời điểm.

Đã kiểm 677 trường hợp hợp lệ và 2.114 điều kiện chặn. Có 21 lượt Chrome đủ thao tác sai, lắp, đo lặp, biên, chuyển 2D/3D, đồ thị, ghi chú, xuất tệp và tải lại. Các bài phi tuyến dùng lời giải số độc lập. Tiến trình thử bị chậm khi đóng Chrome sau khi đã ghi đủ 21 kết quả. [Mô hình](../checks/vibration-bench-practice-v121.mjs) · [Chrome](../checks/browser-vibration-bench-v121.py)

## Nhiệt và dòng điện

| Bài | Thao tác và phép đo |
| --- | --- |
| `skin_depth` | Lắp mẫu và đầu quét, đo độ thấm 660,85 µm ở 10 kHz. Chỉ dùng xấp xỉ điện trở khi đủ điều kiện lớp mỏng. |
| `seebeck` | Đặt hai mối nhiệt điện và đổi chênh nhiệt. Hai số đo mẫu là 1,5 mV ở 50 K và −3 mV ở −100 K. |
| `brayton_cycle` | Nối máy nén và tuabin, thay tỉ số áp suất. Ở tỉ số 5 và 1300 K, hiệu suất đạt 36,861% và công thu được 884,8147 J. |

Đã kiểm 310 phép tính độc lập và chín lượt giao diện. [Mô hình](../checks/transport-station-practice-v121.mjs) · [Chrome](../checks/browser-transport-stations-v121.py)

## Quỹ đạo hạt

| Bài | Thao tác và phép đo |
| --- | --- |
| `lorentz` | Đổi dấu điện tích, thả hạt và đo bán kính. Hạt trung hòa không có bán kính quỹ đạo hữu hạn. |
| `velocity_selector` | Lắp cặp bản điện và nam châm, chỉnh tốc độ. Ở 400 km/s, hai lực cân bằng với trường 20.000 V/m và 0,05 T. |
| `mass_spectrometer` | Lắp mẫu và màn, đổi khối lượng rồi so vị trí hai vết đồng vị. Bán kính mẫu xấp xỉ 11,152 cm. |
| `cyclotron` | Lắp hai điện cực rồi thay đổi trường và bán kính. Mô hình cổ điển chặn lấy số khi tốc độ vượt 0,1c. |
| `magnetic_helix` | Đổi góc vào, đo bán kính và bước xoắn. Ở 90° bước xoắn bằng 0. |

Đã đối chiếu 492 lượt đúng và 32 trạng thái ngoài miền. Đã thử đủ 15 ca trình duyệt, gồm một lần chạy lại `lorentz` ở 1280 px sau khi tải thư viện quá thời gian. [Mô hình](../checks/particle-path-practice-v121.mjs) · [Chrome](../checks/browser-measurement-stations-v120.py)

## Hạt nhân và thống kê

Bảy bài gồm đếm số hạt còn lại (`decay`), đo năng lượng liên kết (`binding_energy`), theo dõi đồng thời hạt mẹ và con (`decay_chain`), phân chia động năng (`alpha_recoil`), kiểm tra điều kiện năng lượng (`reaction_threshold`), đổi bề dày tấm hấp thụ (`gamma_attenuation`) và so mẫu đếm với kì vọng (`poisson_counting`). Các thiết lập đều là mô phỏng.

Đã kiểm 2.771 đối chiếu và 5.718 điều kiện chặn, 21 lượt trình duyệt gồm lắp sai rồi sửa, lấy mẫu, biên, lặp lại, hai góc nhìn, xuất tệp và tải lại. [Mô hình](../checks/nuclear-station-practice-v121.mjs) · [Chrome](../checks/browser-nuclear-station-v121.py)

## Phạm vi kiểm tra chung

- [Kiểm tra danh mục](../checks/primary-catalog-v121.mjs) so 300 ID với mô hình, trạng thái ban đầu, cột số liệu song ngữ, tệp giao diện và hàm dựng 3D.
- [Kiểm tra Chrome](../checks/browser-spatial-catalog-v102.py) với `--require-all` mở đủ 300 bàn WebGL ở 1280, 390, 320 px với tiếng Việt và ở 320 px với tiếng Anh. Kiểm tra cả trường hợp WebGL không khả dụng và khôi phục sau khi mất ngữ cảnh. Tùy chọn `--navigation` chỉ kiểm tra URL và tiêu đề. Các lượt thử thao tác từng bài được ghi riêng theo phiên bản trong [bảng 300 bài](./level3-v84/catalog-audit.csv).
- [Tìm và đo Ohm](../checks/browser-ohm-3d-primary-v97.py) đã qua 1440, 390, 320 px. Có kiểm tra bỏ lọc, tìm có và không dấu, tìm theo dụng cụ, đường dẫn, mạch hở, nối tắt, hủy kéo, nối năm dây, đóng công tắc, ghi 0,600 A và 0,900 A ở 6 V và 9 V với 10 Ω, tải lại và xuất phiếu cũ.
- [Kiểm tra sổ tay và phiên cũ](../checks/browser-practice-v94.py) đã mở 3D trước khi chuyển sang 2D ở chín bài. Kiểm tra xuất và nhập lại phiên, tải lại dữ liệu, phục hồi ghi chú, liên kết cũ và bàn phím.
- Các bài mới đã thử với chuột trên máy tính và cảm ứng mô phỏng ở 390 và 320 px. Chưa có bằng chứng trên điện thoại thật, Safari hoặc đánh giá độc lập của giáo viên. Trạng thái kiểm tra phần mềm trong bảng là `PARTIAL` để giữ riêng các bước đó.
