# Bàn ghép tụ và chia sẻ điện tích

Sau [132 bài ở v110](./level3-v110-review.md), ba bàn tụ điện đưa tổng số lên 135/300. Đợt này đã thay 46 trong 211 bài giao diện cũ. Học sinh lắp tụ, tự kéo dây tới các cọc và bật đúng công tắc trước khi đọc. 2D giữ cùng thiết lập, trạng thái và sổ tay.

| Bài | Ví dụ đã đối chiếu |
| --- | --- |
| Tụ điện ghép nối tiếp (`capacitor_series`) | Hai tụ 20 µF và 30 µF mắc qua nút giữa M cho điện dung 12 µF. Nguồn 12 V chia thành 7,2 V và 4,8 V. |
| Tụ điện ghép song song (`capacitor_parallel`) | Hai tụ trên cùng hai thanh góp cho tổng 50 µF. Ở 12 V, hai tụ tích 240 µC và 360 µC. |
| Nối hai tụ đã tích điện khác nhau (`charge_sharing`) | Với 100 µF ở 9 V và 200 µF ở 3 V, sau khi ngắt hai nguồn nạp và ghép đúng cực, điện áp chung là 5 V. Tổng điện tích còn 1.500 µC, năng lượng điện trường giảm 1.200 µJ. |

Hai bài ghép tụ chặn cấp nguồn khi thiếu dây hoặc hai bản tụ nối chung một nút. Bài chia điện tích chặn nối dây khi hai nguồn nạp còn bật. Các ca đối chiếu cũng gồm nguồn 0 V, hai tụ có cùng điện áp ban đầu và thao tác ngắt hoặc sửa dây trước lượt đo mới. [375 ca đối chiếu](../checks/capacitor-board-practice-v111.mjs) · [Ca thao tác trình duyệt](../checks/browser-capacitor-board-v111.py)

Cả ba bài qua kiểm tra thao tác trên Chrome tại 1280, 390 và 320 px. Kiểm thử gồm kéo dây vào cọc, sửa cấu hình sai, giá trị biên, lượt đo lặp, bàn phím, tải lại và xuất CSV/JSON. Cảm ứng dùng mô phỏng Chrome.

Ca kiểm tra đường dẫn có thêm cờ `--require-all` để đối chiếu đủ 300 ID gốc trước khi mở trình duyệt. Kiểm tra đường dẫn được ghi riêng với ca thao tác và đối chiếu số đo của từng bài. [Hồ sơ theo từng ID](./level3-v84/catalog-audit.csv) · [Ca kiểm tra đường dẫn](../checks/browser-spatial-catalog-v102.py)
