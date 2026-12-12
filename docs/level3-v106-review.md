# Lò xo ghép và cân lực hấp dẫn 3D

Bản v106 có 84 trong 300 bài mở bàn tương tác 3D ngay trên đường dẫn chính. Sau [81 bài ở v105](./level3-v105-review.md), hai bài lò xo và bài lực hấp dẫn đã thay giao diện cũ. Trong đợt này, 31 bài đã có bàn tương tác được chuyển sang 3D và 16 bài đến từ nhóm 232 bài giao diện cũ. Còn 216 bài giao diện cũ.

## Lò xo ghép

Bàn thể hiện hai lò xo mắc từ cùng thanh đỡ hoặc nối đầu này với đầu kia, cùng bộ gá phù hợp, móc tải, vạch mốc và đồng hồ đọc độ dãn.

| Bài | Số đo và điều kiện kiểm tra |
| --- | --- |
| Hai lò xo ghép nối tiếp (`spring_series`) | Với 30 và 50 N/m, tải 1 kg cho tổng độ dãn 0,523 m, tải 2 kg cho 1,046 m. Thang 0,5 m báo quá giới hạn. Thang dài đo được 9,810 m ở biên 5 kg với hai lò xo 10 N/m. |
| Hai lò xo ghép song song (`spring_parallel`) | Hai lò xo 30 và 50 N/m cùng dãn 0,123 m ở 1 kg và 0,245 m ở 2 kg. Ở biên 5 kg với hai lò xo 10 N/m, đồng hồ đo khoảng 2,453 m. |

Học sinh gắn lò xo và bộ nối, đặt mốc trước khi có tải, thả quả cân vào móc trên cảnh 3D rồi đọc đồng hồ. Bàn chặn đặt mốc dưới tải, gắn thiếu dụng cụ và số chỉ vượt thang. Đã đối chiếu độc lập 300 thiết lập và 116 trường hợp vượt thang ngắn. Cả hai bài đều qua kiểm tra Chrome ở 1280, 390 và 320 px, bao gồm thao tác cảm ứng mô phỏng, bàn phím, đo lặp, 2D/3D, lưu sau khi tải lại và xuất CSV/JSON. [Mô hình](../checks/paired-springs-practice-v106.mjs) · [Trình duyệt](../checks/browser-paired-springs-v106.py)

## Hấp dẫn giữa hai quả cầu

Hai quả cầu được lắp vào cân xoắn và xe dịch chuyển. Học sinh đưa xe ra khỏi vị trí đo để đặt mốc, đưa xe vào lại rồi thay khoảng cách tâm. Bàn chặn đo khi hai quả cầu chạm nhau, có vật lạ gần cân hoặc vượt dải đo. Với hai cầu 20 và 30 kg, lực giảm từ 0,04005 xuống 0,01001 µN khi tăng khoảng cách tâm từ 1 lên 2 m. Đã đối chiếu 1.500 cấu hình. Chrome ở 1280, 390 và 320 px kiểm tra thao tác, chuyển 2D/3D, đo lại, tải lại, CSV/JSON và tệp dữ liệu phiên cũ. [Mô hình](../checks/gravity-balance-practice-v106.mjs) · [Trình duyệt](../checks/browser-gravity-balance-main-v106.py)

## Phạm vi nghiệm thu

Danh mục kiểm tra ghi bằng chứng theo từng ID. Giáo viên và điện thoại thật cần kết quả nghiệm thu riêng. Bản trên GitHub Pages sẽ được phát hành khi đủ phạm vi đã giao và qua các kiểm tra tương ứng.

Một tác vụ Codex dựng và kiểm thử cân lực hấp dẫn. Codex chính dựng và thử hai bàn lò xo, rà soát nhãn dụng cụ và kiểm thử đường dẫn chính.
