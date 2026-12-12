# Bàn 3D khảo sát mẫu dây, mạch điốt, lực và sóng

Đợt v118 tiếp tục sau [215 bài v117](./level3-v117-review.md). Bàn dây cho phép lắp mẫu, gắn dụng cụ, thay đổi tải hoặc độ dài, rồi đọc và ghi kết quả trong cùng trang bài.

| Bài | Thao tác và phép đo |
| --- | --- |
| `elastic_modulus` | Gắn mẫu và đầu đo, đặt mốc không tải, kéo đến 30 N. Với mẫu dài 1 m, tiết diện 0,50 mm² và môđun Young 100 GPa, đồng hồ ghi độ dãn 0,60 mm. |
| `resistivity` | Nối hai que ở hai đầu mẫu, bật nguồn, đo U và I. Mẫu dài 5 m trong thiết lập thử có điện trở 0,425 Ω. Bàn chặn phép đo U/I khi điện áp bằng 0. |
| `wire_stretch` | Kéo tay cầm, khóa kẹp và đo lại. Khi dây dài gấp bốn và giữ thể tích, tiết diện còn một phần tư và điện trở tăng từ 5 Ω lên 80 Ω. |

Kiểm tra 362 số đo, 488 thao tác sai hoặc điều kiện chưa đủ, cùng chín lượt Chrome trên 1280, 390 và 320 px. Các lượt kiểm tra có kéo lắp dụng cụ, đo lặp, dùng bàn phím, tải lại sổ tay, đổi 2D/3D và xuất CSV/JSON. Đồng hồ giữ cả số và đơn vị. Hai kích thước nhỏ dùng mô phỏng cảm ứng. [Kiểm tra mô hình](../checks/wire-specimen-practice-v118.mjs) · [Chrome](../checks/browser-wire-specimen-v118.py)

Bàn điốt có cọc lắp linh kiện và đầu dò. Học sinh đảo cực để đọc chỉnh lưu nửa chu kì (`half_rectifier`), lắp cặp điốt luân phiên của cầu (`bridge_rectifier`), thử tụ lọc để đo gợn (`rectifier_filter`), hoặc đo điện áp ổn định và quan sát khi điốt vượt công suất 0,5 W (`zener_regulator`). Nhóm đạt 715 ca đối chiếu mô hình và 12 lượt thao tác Chrome ở đủ ba kích thước. [Kiểm tra mô hình](../checks/diode-bench-practice-v118.mjs) · [Chrome](../checks/browser-diode-bench-v118.py)

## Đường ray đo lực

Học sinh lắp xe và cảm biến để khảo sát công của lực theo hướng dịch chuyển (`work`), xung lượng có dấu (`impulse`), gia tốc của xe nối vật treo qua ròng rọc (`table_hanging`) và lực giữa hai xe tiếp xúc (`contact_carts`). Đồng hồ gia tốc đã dời ra khỏi ròng rọc.

Đối chiếu lần lượt 182, 194, 216 và 199 trường hợp. Cả bốn bài qua thao tác lắp, chặn ghi sai, đo biên, đo lặp, đổi góc nhìn, xuất tệp và tải lại ở 1280, 390 và 320 px. Đã thử lại bài vật treo ở 1280 px sau khi dời đồng hồ. Hai chiều rộng nhỏ dùng mô phỏng cảm ứng. [Kiểm tra mô hình](../checks/force-rail-practice-v118.mjs) · [Chrome](../checks/browser-force-rail-main-v118.py)

## Sóng và nón Mach

Với `standing_phase`, học sinh đặt nguồn và dò pha sóng dừng. Với `wave_packet`, học sinh tìm đỉnh bao và thời gian truyền. Với `mach_cone`, học sinh đo góc nón khi nguồn vượt tốc độ truyền sóng. Kết quả đối chiếu riêng lần lượt là 1.050, 665 và 180 trường hợp. Trên cả ba bài đã thử lắp sai, đọc sớm, kéo đầu dò, ghi năm số đo, đổi góc nhìn, tải lại và xuất CSV/JSON. Chín lượt Chrome gồm tiếng Việt ở 1280 px, tiếng Anh với mô phỏng cảm ứng ở 390 và 320 px. [Kiểm tra mô hình](../checks/wave-phenomena-practice-v118.mjs) · [Chrome](../checks/browser-wave-phenomena-three-v118.py)

Sau v118 có tổng cộng 229 bài có bằng chứng phần mềm. Kiểm tra thiết bị thật và đánh giá của giáo viên cần bằng chứng riêng.
