# Thiết kế giao diện và thao tác

- Quanh Office dùng biểu trưng Quanh Lab hiện có. Giao diện dùng Manrope và chữ thương hiệu Inter như thư viện Quanh Lab. Màu chữ, nền, đường phân cách, nét tiêu điểm và màu hành động được đặt trong [office.css](../../dist/office/office.css). Ưu tiên các chức năng đã dùng được. Không hiển thị công cụ AI giả.
- Trên máy tính, thanh tên và tùy chọn nằm trên cùng. Cột trái chứa mở tệp, bộ lọc, mẫu và thư mục. Ô tìm kiếm nằm ở thanh trên cùng. Khu vực chính ưu tiên tạo nhanh, tiếp đó là tệp gần đây hoặc mẫu nếu chưa có tệp. Thẻ nhóm có tên và biểu tượng để nhận diện độc lập với màu. Docs xanh dương, Sheets xanh lá, Slides cam, Exam xanh ngọc, PDF đỏ và ảnh tím.
- Trong trình soạn thảo, dùng mũi tên quay lại, tên có thể sửa, trạng thái lưu, lưu ngay và tải xuống. Thanh công cụ luôn ở phía trên vùng giấy. Docs giữ nền giấy trắng và màu văn bản kể cả khi giao diện tối. Không đưa nút điều khiển ra bản in.
- Khi chiều ngang giảm, lưới chuyển từ sáu sang ba rồi hai cột. Ở chiều rộng từ 900 px trở xuống, nút **Danh mục** mở các mục điều hướng. Thanh công cụ có thể cuộn ngang. Trên điện thoại, giấy thu lại để đọc, khi in dùng lại kích thước vật lí. Kích thước thật của trang, vị trí ngắt và font phụ thuộc trình in.
- Hộp thoại có nhãn, nút đóng và hỗ trợ Escape. Vị trí chèn công thức được ghi trước khi mở hộp thoại. Chọn công thức để sửa, nhấn Alt + = để chèn, Ctrl/Cmd + S để lưu. Thông báo có vùng đọc cho công cụ hỗ trợ.
- Tiếng Việt mặc định. Có thể chuyển sang tiếng Anh trong **Cài đặt** ở thư viện hoặc khi đang soạn. Hai hình xem trước cho phép chọn giao diện sáng và tối. Cỡ chữ giao diện dùng chung với Quanh Lab. Nội dung đã soạn không dịch tự động. Một số lỗi ở tầng đọc tệp còn dùng tiếng Việt. Phông trong Word phụ thuộc máy mở tệp.

## Cách tổ chức trang làm việc

Tham khảo bộ lọc theo loại tệp của [Google Drive](https://support.google.com/drive/answer/2375114), quy trình tạo từ mẫu của [Microsoft Word](https://support.microsoft.com/en-us/word/training/create-a-document-in-word) và tìm nhanh bằng bàn phím của [Notion](https://www.notion.com/help/search). Cách đặt tìm kiếm chung cho thư mục, mẫu và tệp được đối chiếu với [Canva](https://www.canva.com/help/find-designs-and-folders/). Office dùng biểu tượng SVG cục bộ và bản xem trước dựng từ nội dung của từng mẫu. Giao diện giữ chữ và màu thương hiệu Quanh Lab. Các liên kết tham khảo chỉ nằm trong tài liệu.

Trong Docs, hàng đầu dành cho định dạng thường dùng, hàng thứ hai dành cho chèn đối tượng, dàn trang và tìm kiếm. Thanh dưới chứa dàn ý, số từ, khổ giấy và thu phóng. Ở chiều ngang dưới 1160 px, dàn ý mở trong hộp thoại để dành chiều rộng cho giấy.

Thanh bên thu gọn được trên máy tính. Trình chỉnh sửa dùng cùng thứ tự từ quay lại, biểu tượng, tên tệp, trạng thái đến các lệnh lưu. Trong Sheets, chọn một ô sẽ cập nhật tiêu đề hàng, cột và thanh nội dung. Slides hiển thị ảnh thu nhỏ theo nội dung đang soạn. Hình minh họa trên thẻ mẫu và màu trang chiếu là thành phần giao diện. Tệp PPTX xuất ra chỉ giữ tiêu đề và nội dung văn bản.

## Giới hạn nghiệm thu

Đã kiểm tra trình duyệt Chrome trên máy tính và viewport thu hẹp. Chưa nghiệm thu với TalkBack, VoiceOver, bút, bàn phím ảo trên máy thật hoặc Safari. Bảng rộng và công thức dài có thể cần cuộn hoặc đổi khổ ngang. Trước khi phát hành, rà lại tiêu điểm sau khi đóng hộp thoại, màu chữ tự chọn, vị trí con trỏ với bộ gõ tiếng Việt, bố cục bản in và thao tác cảm ứng. Chưa có thanh AI bên phải vì chưa có nguồn miễn phí đã xác minh.
