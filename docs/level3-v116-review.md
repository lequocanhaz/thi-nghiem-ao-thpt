# Bàn 3D khảo sát dao động

Đợt v116 thêm sáu bài sau [193 bài v115](./level3-v115-review.md), nâng tổng số lên **199/300 bàn 3D** đã qua kiểm tra phần mềm. Học sinh kéo lắp các bộ phận vào giá, khởi động một lượt, chờ hoàn thành và chủ động đọc rồi ghi số đo. Giao diện bàn phím và góc 2D dùng chung trạng thái với bàn 3D.

| Bài | Thao tác và phép đo |
| --- | --- |
| `damped` | Lắp bộ cản, kéo xe và thả. Dời con trỏ thời gian để đối chiếu li độ, bao biên độ và cơ năng khi thay hệ số cản. |
| `resonance` | Lắp bộ kích và cảm biến. Đo biên độ và góc trễ dưới, tại và trên tần số riêng. |
| `spring_period` | Gắn cổng quang ở vị trí cân bằng, kéo và thả xe. Đo giữa các lần qua cổng cùng chiều, so chu kì khi đổi khối lượng và số vòng đo. |
| `oscillator_energy` | Kéo xe, thả rồi khảo sát động năng và thế năng khi dời con trỏ qua biên và vị trí cân bằng. |
| `phase_difference` | Gắn hai xe lên hai ray. So hai li độ và li độ tổng khi đổi pha, gồm trường hợp triệt tiêu ở 180°. |
| `resonance_power` | Gắn bộ kích, bộ cản và hai kênh đo. So công suất hấp thụ trung bình theo tần số và hệ số cản. |

Đối chiếu 726 ca mô hình với biểu thức độc lập, thời gian qua cổng và tích phân trung bình một chu kì. [Kiểm tra mô hình](../checks/oscillator-station-practice-v116.mjs) · [Thao tác trên Chrome](../checks/browser-oscillator-station-v116.py)

Cả 18 lượt trên Chrome ở 1280, 390 và 320 px đều kiểm tra thao tác thật trên trang chính, thiết lập sai, đọc ở biên, đo lặp, trạng thái 2D/3D, tải lại và xuất sổ tay. Hai kích thước nhỏ dùng mô phỏng cảm ứng. [Hồ sơ 300 bài](./level3-v84/catalog-audit.csv)
