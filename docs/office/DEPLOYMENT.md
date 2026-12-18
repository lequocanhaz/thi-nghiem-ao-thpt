# Chạy và kiểm tra tại máy

Office đã được kiểm tra và xuất bản qua nhánh `main`. Worktree `feature/quanh-office-v1` vẫn dùng để phát triển tiếp, còn Pages là bản đã đóng gói từ `main`.

## Chuẩn bị

Bản thử hiện có bộ đọc cục bộ cho DOCX/XLSX/PPTX, DOC/XLS/PPT, PDF, EPUB, ODF/FODF, TXT/CSV/TSV, Markdown, TeX/MathML/RTF và ảnh. Các bộ đọc không tải tệp lên mạng. OCR và chuyển đổi độ trung thực tuyệt đối chưa được bật.

Chạy từ gốc kho với Node 24, npm và Python 3. Nếu đã có node_modules khớp khóa thì bỏ qua bước npm ci. Không cần đăng nhập hoặc API key.

```sh
npm ci --ignore-scripts --prefer-offline --no-audit --no-fund
npm run office:prepare
npm run check:office
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

Mở [Quanh Office cục bộ](http://127.0.0.1:8765/office/). Không dùng file://. Giữ cùng địa chỉ nếu muốn mở lại IndexedDB. Dùng hồ sơ riêng cho kiểm thử. Ctrl + C dừng máy chủ chạy trong terminal. Xem [cách kiểm thử](TESTING.md).

## Quản lý bộ nhớ đệm

Người dùng chọn lưu ứng dụng trong **Cài đặt**. Service worker có phạm vi `/office/`. Cập nhật danh sách tài sản và đổi `cacheName` trong [sw.js](../../dist/office/sw.js) khi thay tệp tĩnh. Mở trực tuyến và tải lại để nhận phiên bản mới. Khi gỡ thử nghiệm, hủy đăng ký riêng worker này và xóa bộ đệm tiền tố `quanh-office-static-` nếu cần. Đừng xóa IndexedDB nếu chưa sao lưu. Nếu cập nhật cấu trúc dữ liệu, phải có phương án đọc cả bản cũ.

## Quy trình xuất bản

[Workflow](../../.github/workflows/pages.yml) hiện giới hạn push ở main, PR nhắm main và thao tác thủ công. Đẩy nhánh riêng không chạy bước Pages. Bản thử giữ nguyên workflow và các tài nguyên Firebase. Quy trình hiện sao chép KaTeX, kiểm tra tài sản công khai, áp dụng CSP và xác minh lại trước khi đóng gói dist. Kiểm tra lại giấy phép, hạn mức Pages, đường dẫn tương đối, URL thử, CSP, bản in và ngoại tuyến. Không chạy lệnh ghi của bộ hardening trên cây mã làm việc vì nó chỉnh HTML hàng loạt và loại bỏ thư mục QA trong bản đóng gói.

Nếu có lỗi khi triển khai trong tương lai, ưu tiên rút liên kết vào Office, giữ nguyên dữ liệu cục bộ và cung cấp đường xuất bản sao. Không điều chỉnh gói Firebase, hạ tầng hoặc dịch vụ thanh toán.
