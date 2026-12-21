# Nhật ký Quanh Office

## 22/12/2026 · Đồ thị hồi quy trong Sheets

- Thêm lệnh **Đồ thị số liệu** vào dải **Dữ liệu** của Sheets. Người dùng chọn cột X và Y để dựng đồ thị SVG hoàn toàn cục bộ.
- Bỏ qua ô trống, chữ và số không hợp lệ, xử lý dấu phẩy thập phân và hiển thị đường dữ liệu cùng fit tuyến tính.
- Hiển thị hệ số góc, hệ số chặn, R² và số điểm. Khi nhãn cột là **Độ dãn** và **Lực**, kết quả ghi rõ hệ số góc là độ cứng k theo định luật Hooke.
- Thêm kiểm thử dữ liệu, hồi quy và trình duyệt ở 1280 và 390 px. Bổ sung mô-đun đồ thị vào service worker để dùng ngoại tuyến.

## 22/12/2026 · Thống kê số trong Sheets

- Sheets hiển thị số ô hợp lệ, tổng, trung bình, nhỏ nhất và lớn nhất của cột đang chọn.
- Bộ phân tích dùng chung nhận số thập phân dấu phẩy, dấu chấm và dạng mũ, bỏ qua ô trống, chữ và giá trị không hữu hạn.
- Office nhận JSON `quanh.measurements/1` cùng phiên `quanh.practice.v1` và `thpt.session.v1`, tạo bản Sheets mới và giữ JSON gốc.
- Kiểm thử trình duyệt đã chạy ở 1280, 320 và 390 px. Cổng `check:office` có thêm kiểm thử số liệu độc lập.
- Service worker tăng cache từ `v23` lên `v24` để nhận module thống kê mới.

## 19/12/2026 · Kho đề, sổ tay, Excel và PDF

- Kho đề hỗ trợ câu trắc nghiệm bốn lựa chọn, Đúng/Sai theo từng mệnh đề và trả lời ngắn có đáp án chấp nhận, dung sai, đơn vị, chấm điểm và nhận xét.
- Thêm Sổ tay công thức Vật lí lớp 10–12 với lọc chương, tìm kiếm, KaTeX, điều kiện áp dụng, ví dụ, tạo Docs và tạo đề luyện tập.
- Excel giữ công thức gốc để đối chiếu, chuyển ô ngày theo `styles.xml` và hệ ngày 1900/1904, đọc ô lỗi và boolean, giữ Unicode, ô rỗng, nhiều trang tính và bỏ qua trang tính ẩn.
- PDF cho phép nhập thứ tự trang tùy ý như `3, 1`, loại trừ một dải trang và chặn trùng trang. Vẫn xử lý hoàn toàn cục bộ.
- Tăng phiên bản bộ đệm Office lên v23 để các tài sản mới được nạp khi dùng ngoại tuyến.

## 19/12/2026 · Mở rộng định dạng và kiểm thử toàn bộ

- Bổ sung bộ đọc cục bộ cho PDF.js, EPUB, ODT/ODS/ODP và FODT/FODS/FODP, TXT/CSV/TSV, Markdown, TeX/LaTeX, MathML, RTF, ảnh PNG/JPEG/WebP/GIF/BMP và JSON Docs/Exam.
- Bổ sung đọc an toàn Word `.doc`, Excel `.xls` và PowerPoint `.ppt` đời cũ ở mức văn bản, giá trị lưu sẵn và thứ tự trang chiếu. Macro, VBA, ActiveX, mã hóa và cấu trúc hỏng bị từ chối.
- PDF có lớp chữ, tìm kiếm không dấu, xoay, thu phóng, ghi chú, crop, tách/ghép và chuyển sang Docs bằng chữ hoặc ảnh trang. EPUB đọc spine, bảng và công thức cơ bản, có chọn chương.
- Nhập nhiều tệp theo lượt, giữ từng bản gốc, xử lý lỗi độc lập và giới hạn 30 tệp hoặc 128 MiB mỗi lượt. DOCX dài được chia phần theo đoạn/bảng và giữ marker công thức chưa đọc được.
- Công thức Word hiện có 90 mẫu, 16 đầu vào không hợp lệ và 4 trường hợp fallback. Đã kiểm DOCX 202 công thức, ảnh nhúng, Symbol và OMML từ Word thật.
- Rà lại parser EPUB để không phụ thuộc thứ tự thuộc tính XML, từ chối đường dẫn mã hóa sai và EPUB có `encryption.xml` hoặc `rights.xml`.
- Giao diện áp dụng các nguyên tắc Lucian UX/UI đã tải, gồm tìm kiếm nhanh, dải lệnh cuộn ngang, sáng/tối, danh sách/lưới, hoàn tác và hiệu ứng chuyển động giới hạn.

## 18/12/2026 · Sửa công thức trong Quanh Docs

- Giữ số mũ của hàm lượng giác, cơ số logarit, dấu đạo hàm và vị trí gạch dưới khi đọc lại công thức Word. Đọc thêm ký hiệu tập hợp, mũi tên phản ứng, một số hệ nhiều dòng và nhãn tiếng Việt.
- Chia 20 mẫu thành bốn nhóm. Khi sửa, con trỏ bắt đầu ở cuối biểu thức. Có thể khôi phục trước khi áp dụng, cuộn ngang bản xem trước và nhấn Ctrl/Cmd + Enter để xác nhận.
- Chặn áp dụng khi cú pháp sai. Giữ cảnh báo khi Word chỉ nhận được mã LaTeX. Không thêm thư viện, dịch vụ hay chi phí vận hành.

## 18/12/2026 · Bảng và công thức Word

- Đọc các công thức OMML được hỗ trợ trong đoạn và ô bảng. Dừng nhập nếu phát hiện công thức không chuyển được. Cho phép khôi phục từ bản gốc mà vẫn giữ phần người dùng sửa.
- Thêm dải lệnh, thước và mẫu công thức trong Docs. Thêm tìm kiếm, sắp xếp và chọn ô theo địa chỉ trong Sheets. Slides có bốn chủ đề, điều khiển thứ tự và điểm bắt đầu trình chiếu.
- Các thay đổi xử lý trên thiết bị, dùng thư viện sẵn có và giữ định dạng dữ liệu cũ.

## 18/12/2026 · Không gian làm việc và Docs

- Đưa tìm kiếm lên đầu trang, hỗ trợ lọc, sắp xếp và chuyển giữa danh sách và lưới. Cho phép kéo từng tệp vào thư viện.
- Thêm bản xem trước cho 18 mẫu giáo dục và gợi ý tạo giáo án, báo cáo thí nghiệm, bài giảng, bảng điểm.
- Nhóm lại thanh công cụ Docs, thêm dàn ý theo tiêu đề, bộ đếm từ và thu phóng độc lập với trang in.
- Cho phép thu gọn thanh bên. Đồng bộ biểu tượng, tên tệp, lưu và tải xuống giữa sáu ứng dụng. Nút di chuyển tệp chỉ sáng khi chọn thư mục khác.
- Sheets có thanh nhập nội dung và đánh dấu hàng, cột đang chọn. Slides có ảnh thu nhỏ, phím mũi tên và nhân bản trang. Tách phần thiết lập, câu hỏi và đáp án trong Exam.
- Giữ tệp trong IndexedDB. Bổ sung tài sản ngoại tuyến cục bộ, không thêm phụ thuộc hay chi phí vận hành.

## 18/12/2026 · Cài đặt và giao diện

- Đồng bộ phông, cỡ chữ, giao diện sáng và tối với thư viện Quanh Lab. Dùng lại tài sản có sẵn trên máy chủ.
- Thêm bảng cài đặt có hình xem trước, đổi ngôn ngữ Office và xem trạng thái ngoại tuyến ngay trong trình soạn thảo. Thu gọn điều hướng trên màn hình nhỏ.
- Cập nhật bộ đệm ngoại tuyến và kiểm tra giao diện với hai ngôn ngữ trên Chrome.

## 17/12/2026 · Bản thử trên nhánh tính năng

- Thêm trang Office độc lập, liên kết chân trang, điều hướng, quản lý tài liệu, lưu bản nháp, bảo vệ xung đột và chế độ ngoại tuyến tự chọn.
- Thêm Docs, trang in, cấu trúc công thức, chuyển một phần sang OMML, nhập xuất tài liệu và 18 mẫu Việt–Anh.
- Thêm công cụ giới hạn cho bảng tính, trình chiếu, đề trắc nghiệm, ghi chú PDF và ảnh.
- Kiểm tra gói tài liệu trong worker, chặn macro, giới hạn tài nguyên và tránh gắn nguyên HTML nhập vào trang. Giữ riêng chính sách nội dung Office.
- Bổ sung lệnh chuẩn bị tài sản, kiểm thử Node và Chrome, thông báo giấy phép, phân tích 23 công nghệ và ngân sách phát sinh 0 VNĐ/tháng.
- Giữ nguyên mã thí nghiệm, dịch vụ xác thực, AI và workflow. Các phần chưa triển khai ghi ở [lộ trình](ROADMAP.md). Chưa có bản phát hành chính thức.
## Chưa phát hành

- Bổ sung mục Kho đề thi trong điều hướng Office, nút tạo đề mới và hướng dẫn phạm vi dữ liệu hiện tại.
