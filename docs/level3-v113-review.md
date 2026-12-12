# Bàn RC, nguồn điện, chuyển động và quang học

Đợt v113 thay giao diện của 14 bài sau [149 bài ở v112](./level3-v112-review.md), nâng tổng số lên **163/300 bàn 3D** đã qua kiểm tra phần mềm. Từ mốc 89 bàn, 74 trong 211 bài cần chuyển đã qua ca kiểm tra riêng. Học sinh mở dụng cụ 3D ngay tại đường dẫn bài và dùng chung sổ tay với góc nhìn 2D.

| Nhóm | Bài và phép đo được đối chiếu | Bằng chứng |
| --- | --- | --- |
| Bộ lọc RC | Thông thấp (`rc_lowpass`) lấy điện áp trên tụ. Thông cao (`rc_highpass`) lấy trên điện trở. Sau khi nối que mốc và đặt mốc máy hiện sóng, hai bài cho tỉ số biên độ xấp xỉ 0,707 ở tần số cắt. | [Mô hình](../checks/rc-scope-practice-v113.mjs) · [Chrome](../checks/browser-rc-scope-v113.py) |
| Điện áp theo thời gian trong RC | Xung vuông (`rc_square`) đo gợn đỉnh–đỉnh. Bộ đệm hai tầng (`two_stage_rc`) đo hai điện áp ở vị trí con trỏ. Vôn kế hữu hạn (`rc_meter_loading`) phân biệt điện áp cuối và hằng số thời gian khi giảm điện trở vào. | [Mô hình](../checks/rc-scope-practice-v113.mjs) · [Chrome](../checks/browser-rc-scope-v113.py) |
| Ghép nguồn và tải | Nối tiếp (`battery_series`) và song song (`battery_parallel`) cần đúng bộ ghép, số pin và hai dây tải. Bài công suất cực đại (`max_power`) đo 12 W và hiệu suất 50% khi nguồn 12 V có điện trở trong 3 Ω và tải cũng là 3 Ω. | [Mô hình](../checks/power-board-practice-v113.mjs) · [Chrome](../checks/browser-power-board-v113.py) |
| Chuyển động | Chuyển động tương đối (`relative_motion`) dùng hai xe và mốc đồng hồ chung. Bài tốc độ trung bình (`average_speed`) có hai chặng qua các cổng quang. Rơi có lực cản (`drag_fall`) đo tốc độ tức thời, tốc độ giới hạn và hợp lực. | [Mô hình](../checks/motion-observatory-practice-v113.mjs) · [Chrome](../checks/browser-motion-observatory-main-v113.py) |
| Khẩu độ và dẫn sáng | Hai khe hữu hạn (`finite_double_slit`) dùng đầu dò trên màn. Bài phân giải (`resolving_power`) khảo sát hai nguồn điểm qua khẩu tròn. Bài sợi quang (`fiber_acceptance`) thay góc tới rồi kiểm tra tia được dẫn hay thoát ra. | [Mô hình](../checks/aperture-lab-practice-v113.mjs) · [Chrome](../checks/browser-aperture-lab-three-v113.py) |

Các ca kiểm tra giữ bằng chứng riêng cho việc gắn và kéo dụng cụ, chặn số đo sai, giá trị biên, đo lặp, tải lại và xuất CSV/JSON. Cả 14 bài qua thử nghiệm trên Chrome ở 1280, 390 và 320 px. Môi trường Chrome mô phỏng cảm ứng ở hai kích thước nhỏ. Kiểm tra định tuyến 3D của cả 163 bài ở 320 px xác nhận giao diện tiếng Việt và tiếng Anh. [Kịch bản danh mục](../checks/browser-spatial-catalog-v102.py)

Hồ sơ ghi riêng 137 bài còn cần chuyển, đánh giá của giáo viên và kiểm tra trên điện thoại thật. [Hồ sơ 300 bài](./level3-v84/catalog-audit.csv)
