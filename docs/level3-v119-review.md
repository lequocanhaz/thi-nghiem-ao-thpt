# Buồng mẫu phân tử và dụng cụ điện

## Bốn bài về chuyển động nhiệt

| Bài | Thao tác và kết quả thử |
| --- | --- |
| `kinetic` | Lắp ống khí, bộ gia nhiệt và bộ đo. Động năng trung bình là 6,2129205 zJ ở 300 K, tăng gấp hai ở 600 K và gấp ba ở 900 K. |
| `maxwell_distribution` | Chờ cân bằng, kéo đầu dò trên phổ. Mật độ bằng 0 tại 0 m/s và xấp xỉ 0,0019678 s/m tại 420 m/s với khí 28 g/mol ở 300 K. |
| `two_level_boltzmann` | Lắp mẫu hai mức, đổi nhiệt độ từ 10 K đến 1000 K. Tỉ phần mức trên khoảng 0,238585 tại 300 K khi chênh năng lượng 30 meV và tỉ số độ suy biến bằng 1. |
| `brownian_motion` | Lắp lam mẫu, kính hiển vi và bộ theo dõi, đặt gốc rồi dời con trỏ thời gian. Hai đường đi khác nhau có cùng giá trị kì vọng 12 µm² tại D = 1 µm²/s và t = 2 s. |

Đã đối chiếu 484 trường hợp, 973 điều kiện chặn và một tập 100 đường Brown. Đã thao tác trên bốn trang chính ở 1280, 390 và 320 px bằng Chrome. Mỗi lượt kéo lắp, thử lỗi, đo ba lần, đổi 2D/3D, kiểm tra CSV, JSON và sổ sau khi tải lại. Ảnh 320 px hiển thị số đo cỡ chữ từ 13 px. Hai chiều rộng nhỏ dùng mô phỏng cảm ứng. Kiểm tra trên thiết bị thật và đánh giá của giáo viên còn để trống.

[Kiểm tra mô hình](../checks/molecular-cell-practice-v119.mjs) · [Chrome](../checks/browser-molecular-cell-v119.py)

## Bốn bài đo điện

Học sinh lắp điốt dập xung vào cuộn cảm (`flyback_diode`), khảo sát đặc tuyến điốt (`diode_model`), kiểm tra mức cắt dạng sóng (`diode_clipper`) và kẹp đầu đo dòng, thử bù bằng tụ (`power_factor`). Đã đối chiếu lần lượt 240, 1.515, 1.168 và 288 trường hợp. Cả bốn bàn đã qua 12 lượt thử Chrome trên 1280, 390, 320 px, gồm đặt đầu đo sai, thử biên, ghi lặp, tải lại và xuất dữ liệu.

[Kiểm tra mô hình](../checks/electric-measurement-practice-v119.mjs) · [Chrome](../checks/browser-electric-measurement-v119.py)

Lũy kế 237 bài có bằng chứng kiểm tra phần mềm. Đánh giá giáo viên và điện thoại thật vẫn chưa được xác minh.
