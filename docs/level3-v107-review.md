# Bàn 3D cho lò xo, thấu kính, tủ lạnh và chuyển động tròn đứng

Năm bài ở v107 có bàn 3D ngay trên đường dẫn chính và dùng cùng sổ tay giữa hai góc nhìn. Mốc [84 bàn ở v106](./level3-v106-review.md) tăng lên 89/300. Trong khối lượng đợt này, hoàn tất 31 bài đang chờ bàn 3D và thay 21 bài trong nhóm 232 giao diện cũ. Còn 211 bài cần chuyển.

| Bài | Thao tác và số đo đối chiếu | Bằng chứng |
| --- | --- | --- |
| Công biến dạng lò xo (`spring_energy`) | Móc lò xo giữa chốt và xe, gắn lực kế, đặt mốc thư giãn rồi kéo xe. Với 50 N/m, tăng biến dạng từ 0,10 lên 0,20 m làm lực tăng từ 5 lên 10 N và công tăng từ 0,25 lên 1 J. Đặt mốc khi lò xo đang dãn bị chặn. | [Mô hình](../checks/spring-energy-practice-v107.mjs) · [Trình duyệt](../checks/browser-spring-energy-v107.py) |
| Độ tụ thấu kính (`lens_power`) | Lắp kính và trượt màn tìm tiêu điểm thật. Đo độ mở chùm tia tại hai vị trí để suy ra tiêu điểm ảo khi dùng kính phân kì. Với tiêu cự +25 cm, +5 cm và −25 cm, độ tụ tương ứng +4 D, +20 D và −4 D. | [Mô hình](../checks/focal-rail-practice-v107.mjs) · [Trình duyệt](../checks/browser-focal-rail-three-v107.py) |
| Hai thấu kính ghép sát (`lenses_contact`) | Lắp hai kính, khóa kẹp, đặt màn hoặc đầu dò. Kính +4 D ghép với +1 D cho +5 D, ghép với −4 D cho chùm song song, ghép với −8 D cho hệ phân kì −4 D. | [Mô hình](../checks/focal-rail-practice-v107.mjs) · [Trình duyệt](../checks/browser-focal-rail-three-v107.py) |
| Hệ số làm lạnh tủ lạnh (`refrigerator`) | Nối dàn bay hơi với bể lạnh, dàn ngưng với bể nóng, gắn đồng hồ năng lượng và chạy một lượt. COP 3,375 với nhiệt lấy từ bể lạnh 500 J, điện năng 148,15 J và nhiệt thải 648,15 J. | [Mô hình](../checks/refrigerator-practice-v107.mjs) · [Trình duyệt](../checks/browser-refrigerator-main-v107.py) |
| Vật ở đỉnh vòng tròn thẳng đứng (`vertical_circle`) | Gắn dây giữ, vật và đầu đo lực căng, đặt mốc rồi phóng. Bàn cho thấy vật rời quỹ đạo khi dây chùng. Ở bán kính 4,36 m và tốc độ tại đỉnh 6,54 m/s, dây đạt ngưỡng với lực căng 0 N. | [Mô hình](../checks/vertical-circle-practice-v107.mjs) · [Trình duyệt](../checks/browser-vertical-circle-main-v107.py) |

Tìm kiếm có thêm từ khóa tiếng Việt và tiếng Anh theo dụng cụ của các bài đã chuyển, gồm cân xoắn, cổng quang, thanh ngang, kính phân tích tròn, kẹp thấu kính và áo cách nhiệt. Đã thử tìm `cân xoắn`, `can xoan` và mở đúng bài Ohm từ kết quả tìm kiếm. [Ca tìm kiếm và bàn Ohm](../checks/browser-lab-main-v98.py)

## Nghiệm thu trên trình duyệt

Cả năm bài trong bảng có ca kiểm tra chuột hoặc cảm ứng mô phỏng ở 1280, 390 và 320 px. Các ca kiểm tra bàn phím, chặn phép đo sai, giá trị biên, đo lặp, tải lại và xuất CSV/JSON. Mức độ nghiệm thu giáo viên và thiết bị thật được để riêng trong [hồ sơ 300 bài](./level3-v84/catalog-audit.csv).

Cả 89 đường dẫn chính mở bàn WebGL trên Chrome ở ba độ rộng trên, và ở 320 và 390 px với giao diện tiếng Anh. Ca kiểm tra chung còn xác nhận bàn 2D hoạt động khi WebGL không khả dụng và có thể mở lại 3D sau mất ngữ cảnh. [Kiểm tra đường dẫn và góc nhìn](../checks/browser-spatial-catalog-v102.py)

`npm run check`, `npm run check:level3` và kiểm tra chênh lệch Git đều đạt trên bản làm việc.

Các tác vụ Codex chuyên trách lần lượt dựng hai bàn quang học, tủ lạnh và vòng tròn đứng. Codex chính dựng bàn công biến dạng, mở rộng tìm kiếm, tích hợp và chạy kiểm tra chung.
