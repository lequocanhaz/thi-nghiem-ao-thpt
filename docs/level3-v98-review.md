# Dụng cụ trên trang thí nghiệm chính v98

Đường dẫn chính trong danh mục mở trang có tiêu đề, bộ chọn thí nghiệm và nút lưu dùng chung. Dụng cụ xuất hiện ngay dưới tiêu đề. Số chỉ, sổ tay, đồ thị và tài liệu nằm cùng trang. Liên kết đã lưu có tham số mở bàn được chuyển về đường dẫn chính và giữ các tham số khác. Kho lưu số đo vẫn dùng khóa cũ của từng bài.

## Kiểm tra trên trình duyệt

- [Kiểm tra trang thí nghiệm chính](../checks/browser-lab-main-v98.py) mở Ohm từ kết quả tìm kiếm, nối tắt rồi lắp lại mạch bằng dụng cụ 3D và đo 0,600 A ở 6 V và 0,900 A ở 9 V. Kịch bản kiểm tra điều hướng trong trang, chuyển sang Cân bằng nhiệt bằng bộ chọn bài, lưu số đo, ghi chú và đánh dấu yêu thích sau khi tải lại. Đã chạy Chrome Windows ở 1440 px và cảm ứng mô phỏng 390 px.
- Từ trường dây thẳng và ống dây cùng dùng nguồn, dây nối và đầu dò Hall. Người học tự nối dây, đóng công tắc, đặt và xoay đầu dò. Mạch nối tắt, hở hoặc đầu dò ngoài vùng đo chặn ghi. Kiểm thử [mô hình từ trường](../checks/magnetic-field-practice-v98.mjs) kiểm tra 456 trường hợp dây thẳng và 270 trường hợp ống dây. [Kiểm thử trên Chrome](../checks/browser-magnetic-main-v98.py) ghi ±10,0 µT ở 4 cm với dây dẫn 2 A và ghi 0,0 µT khi xoay đầu dò vuông góc trong ống dây.
- Giao thoa Young và nhiễu xạ một khe dùng bản khe, màn và đầu dò di động. [Kiểm thử mô hình quang học](../checks/slit-optics-practice-v98.mjs) kiểm tra 137 phép đo bằng hai mốc và 13 trường hợp nằm ngoài phạm vi màn. [Kiểm thử trên Chrome](../checks/browser-slit-main-v98.py) ghi khoảng vân Young 2,75 mm và bề rộng vân giữa trong phép thử một khe 11 mm. Thao tác kéo đầu dò được kiểm tra bằng chuột và cảm ứng mô phỏng.
- Tụ điện dùng điện trở, công tắc và que đo. [Kiểm thử mô hình RC](../checks/capacitor-practice-v98.mjs) đạt 2.214 mẫu, gồm liên tục điện áp khi chuyển pha và bảo vệ khi nối sai. [Kiểm thử trên Chrome](../checks/browser-capacitor-main-v98.py) giữ điện áp 3,793 V khi gạt sang Phóng rồi đo 1,395 V sau một hằng số thời gian. Ba mẫu được giữ sau khi tải lại ở cả hai độ rộng.
- Từ thông theo góc pháp tuyến dùng cặp cực và vòng dây xoay. [Kiểm thử mô hình từ thông](../checks/flux-angle-practice-v98.mjs) đạt 10.860 mẫu từ thông có dấu và diện tích chiếu. [Kiểm thử Chrome](../checks/browser-flux-main-v98.py) giữ nguyên vòng, đảo cực và đọc +5.000 rồi −5.000 µWb. Xoay vòng đến 90° cho số đo 0 µWb.
- Ma sát trên mặt ngang cho học sinh đặt hộp lên mặt tiếp xúc, gắn lực kế rồi kéo. [Kiểm thử mô hình ma sát](../checks/friction-practice-v98.mjs) đạt 250 trường hợp. [Kiểm thử Chrome](../checks/browser-friction-main-v98.py) ghi hộp đứng yên ở 3,5 N. Ở 7 N, hộp chuyển động với lực ma sát 5,886 N và gia tốc 0,557 m/s². Các thao tác kéo được thử với chuột ở 1280 px và cảm ứng mô phỏng ở 390 px.

Rà soát độc lập gồm kiểm thử giao diện chính, kiểm thử quang học và cơ học, và kiểm thử từ trường. Các phép quang học cũng được tác vụ từ trường đối chiếu với mô hình gốc.

Ngoài kiểm thử phần mềm, hồ sơ nghiệm thu còn yêu cầu giáo viên và thiết bị đại diện.
