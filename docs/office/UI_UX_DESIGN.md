# Thiết kế giao diện và thao tác

- Quanh Office dùng biểu trưng Quanh Lab hiện có. Giao diện dùng Manrope và chữ thương hiệu Inter như thư viện Quanh Lab. Màu chữ, nền, đường phân cách, nét tiêu điểm và màu hành động được đặt trong [office.css](../../dist/office/office.css). Ưu tiên các chức năng đã dùng được. Không hiển thị công cụ AI giả.
- Trên máy tính, thanh tên và tùy chọn nằm trên cùng. Cột trái chứa mở tệp, bộ lọc, mẫu và thư mục. Khu vực chính ưu tiên tạo nhanh, rồi đến danh sách và tìm kiếm. Thẻ nhóm có tên và biểu tượng để nhận diện độc lập với màu. Docs xanh dương, Sheets xanh lá, Slides cam, Exam xanh ngọc, PDF đỏ và ảnh tím.
- Trong trình soạn thảo, dùng mũi tên quay lại, tên có thể sửa, trạng thái lưu, lưu ngay và tải xuống. Thanh công cụ luôn ở phía trên vùng giấy. Docs giữ nền giấy trắng và màu văn bản kể cả khi giao diện tối. Không đưa nút điều khiển ra bản in.
- Khi chiều ngang giảm, lưới chuyển từ sáu sang ba rồi hai cột. Ở chiều rộng từ 900 px trở xuống, nút **Danh mục** mở các mục điều hướng. Thanh công cụ có thể cuộn ngang. Trên điện thoại, giấy thu lại để đọc, khi in dùng lại kích thước vật lí. Kích thước thật của trang, vị trí ngắt và font phụ thuộc trình in.
- Hộp thoại có nhãn, nút đóng và hỗ trợ Escape. Vị trí chèn công thức được ghi trước khi mở hộp thoại. Chọn công thức để sửa, nhấn Alt + = để chèn, Ctrl/Cmd + S để lưu. Thông báo có vùng đọc cho công cụ hỗ trợ.
- Tiếng Việt mặc định. Có thể chuyển sang tiếng Anh trong **Cài đặt** ở thư viện hoặc khi đang soạn. Hai hình xem trước cho phép chọn giao diện sáng và tối. Cỡ chữ giao diện dùng chung với Quanh Lab. Nội dung đã soạn không dịch tự động. Một số lỗi ở tầng đọc tệp còn dùng tiếng Việt. Phông trong Word phụ thuộc máy mở tệp.

## Giới hạn nghiệm thu

Đã kiểm tra trình duyệt Chrome trên máy tính và viewport thu hẹp. Chưa nghiệm thu với TalkBack, VoiceOver, bút, bàn phím ảo trên máy thật hoặc Safari. Bảng rộng và công thức dài có thể cần cuộn hoặc đổi khổ ngang. Trước khi phát hành, rà lại tiêu điểm sau khi đóng hộp thoại, màu chữ tự chọn, vị trí con trỏ với bộ gõ tiếng Việt, bố cục bản in và thao tác cảm ứng. Chưa có thanh AI bên phải vì chưa có nguồn miễn phí đã xác minh.
