# Lộ trình theo thứ tự nghiệm thu

| Giai đoạn | Bản hiện tại | Điều kiện tiếp theo |
|---|---|---|
| 0. Nghiên cứu | Đối chiếu kho, thư viện, chi phí, giấy phép, tải trang và kiểm thử nền | Tách lỗi nền trong bộ kiểm tra cũ thành việc bảo trì riêng. |
| 1. Nền tảng | Trang riêng, thư viện cục bộ, mẫu, nhập xuất, tự lưu, phục hồi, xung đột, ngoại tuyến tự chọn | Kiểm tra trên máy thật, quota, nâng schema và phục hồi sự cố khi đóng cưỡng bức. |
| 2. Docs và Math | Soạn thảo, công thức, xuất Word, in, mở lại bản Quanh Docs, bảng/ảnh và khôi phục equation từ Word | Tiếp tục đối chiếu công thức nhiều dòng, đánh số nhiều cấp, phân trang và dàn trang phức tạp. |
| 3. PDF | PDF.js cục bộ, text layer, ghi chú, crop, tách/ghép, tìm kiếm và PDF → Docs chữ/ảnh | OCR tiếng Việt, suy LaTeX từ ảnh và chỉnh sửa nội dung PDF cần mô hình/worker riêng, giấy phép rõ và đánh giá tải. |
| 3b. EPUB và Office cũ | EPUB spine, ODF/FODF, DOC/XLS/PPT cũ, batch nhiều tệp và ảnh mở rộng | Bổ sung parser XML đầy đủ hơn, bố cục/ảnh EPUB và định dạng Office cũ nâng cao nếu có thư viện cục bộ phù hợp. |
| 4. Exam | Đề bốn lựa chọn, Đúng/Sai, trả lời ngắn, ma trận thống kê, xáo mã đề, hai bản Docs, kho câu hỏi CRUD/JSON, thi thử hẹn giờ và xuất LaTeX | Đồng bộ liên tài liệu, ma trận thiết kế kéo-thả, chấm tự luận và chống chia sẻ nhầm đáp án. |
| 5. Sheets và Graph | Giá trị, thống kê số theo cột, nhập JSON số đo, đồ thị SVG cục bộ với chọn trục X/Y, hồi quy tuyến tính, hệ số góc, hệ số chặn và R², nhập xuất bảng tính đầu | Hoàn thiện [trao đổi số đo](DATA_MODEL.md) với lựa chọn cột, điều kiện và bản dẫn xuất. Tiếp theo là quy trình T² theo chiều dài, sai số và xuất báo cáo. Chỉ tích hợp bộ máy tính bảng sau kiểm kê giấy phép và kiểm thử công thức. |
| 6. Slides và Draw | Soạn, trình chiếu và trao đổi trang chữ | Hình, công thức, ảnh xem trước kèm liên kết bài, trình vẽ và xuất tương thích. |
| 7. Đồng bộ và hợp tác | Chưa bật | Cần xác minh quyền, quy tắc máy chủ, quota, xung đột và xóa dữ liệu. Không đồng bộ ngầm. |

## Quyết định chi phí

Giữ ngân sách phát sinh bằng 0. Ưu tiên worker cục bộ và tài nguyên tự lưu trữ cho PDF, OCR, tài liệu và mô hình. Không có bước mặc định đăng ký dùng thử. Bộ Office cần máy chủ, VPS, dịch vụ OCR hoặc chuyển đổi trả phí, lưu trữ theo lượt, Blaze và API AI có thể phát sinh phí đều ngoài phạm vi đang bật. Chỉ xem xét khi có phân tích mới và chủ dự án phê duyệt rõ ràng. AI miễn phí cũng phải có cơ chế đồng ý, xem trước và từ chối thay đổi.
