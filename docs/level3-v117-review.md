# Bàn 3D khảo sát điện thế, cuộn cảm, truyền sóng và quỹ đạo

Đợt v117 thêm 16 bài sau [199 bài v116](./level3-v116-review.md), nâng tổng số lên **215/300 bàn 3D** đã qua kiểm tra phần mềm. Học sinh lắp và đo trên bàn 3D ngay ở đường dẫn bài. Góc 2D và bàn phím dùng cùng trạng thái, số đo và sổ tay.

| Nhóm | Bài và thao tác | Bằng chứng |
| --- | --- | --- |
| Điện thế | Lắp nguồn điểm (`potential_point`), lưỡng cực (`potential_pair`) hoặc hai nguồn của bản đồ (`equipotential_map`). Dời đầu dò và so điện thế với vectơ điện trường. Lắp ba điện tích theo thứ tự (`three_charge_energy`) hoặc kéo điện tích thử đi hai đường từ A đến B (`electric_work_paths`). | [600 ca mô hình, 5 phép đo trùng nguồn bị từ chối](../checks/potential-bench-practice-v117.mjs) · [Chrome](../checks/browser-potential-bench-v117.py) |
| Cuộn cảm | Nối mạch và đo đáp ứng RL (`rl_response`), dao động LC (`lc_oscillator`), ba chế độ tắt dần RLC (`rlc_free`) và năng lượng cuộn cảm theo dòng điện (`inductor_energy`). | [710 ca mô hình, có tích phân Runge–Kutta độc lập cho RLC](../checks/coil-response-practice-v117.mjs) · [Chrome](../checks/browser-coil-response-v117.py) |
| Truyền sóng | Lắp đầu cố định và gửi xung (`reflection_wave`), đặt hai cổng đo trên bể nước nông (`dispersive_packet`), rồi chọn tải và đo xung đi, xung về trên đường truyền (`transmission_reflection`). | [1.767 ca mô hình](../checks/propagation-practice-v117.mjs) · [Chrome](../checks/browser-propagation-three-v117.py) |
| Quỹ đạo | Dời cổng đo theo quỹ đạo elip (`elliptic_orbit`), đặt hai vật trong hệ song tinh (`binary_orbit`), thực hiện hai lần đốt để chuyển quỹ đạo (`hohmann`), và gắn hai đầu dò đo chênh gia tốc (`tidal_gradient`). | [741 ca mô hình, 35 quỹ đạo cắt Trái Đất bị từ chối](../checks/orbital-survey-practice-v117.mjs) · [Chrome](../checks/browser-orbital-survey-main-v117.py) |

Cả 48 lượt Chrome ở 1280, 390 và 320 px đều đã qua kiểm tra trên trang chính. Các lượt thử bao gồm thiết lập đúng và sai, cận đo, đọc lặp, dùng chung 2D/3D, lưu sau khi tải lại và xuất sổ tay. Hai kích thước nhỏ dùng mô phỏng cảm ứng. [Hồ sơ 300 bài](./level3-v84/catalog-audit.csv)
