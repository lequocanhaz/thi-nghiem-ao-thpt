# Kiểm tra Quanh Office

## Cách chạy

Từ thư mục gốc, chuẩn bị theo [hướng dẫn chạy](DEPLOYMENT.md). Các bài Python tự phục vụ thư mục dist trên loopback, dùng hồ sơ trình duyệt tạm. Cần Chrome, Python 3 có Playwright. Thay đường dẫn trình duyệt cho đúng máy. Dùng `OFFICE_OUT` trỏ đến thư mục ngoài kho nếu muốn giữ ảnh và tệp do kiểm thử giao diện tạo.

```powershell
$chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
npm run office:prepare
npm run check:office
python -B checks/browser-office-sheets-graph.py "$chrome" 1280 390
python -B checks/browser-office.py "$chrome"
python -B checks/browser-office-settings.py "$chrome"
python -B checks/browser-office-workspace.py "$chrome"
python -B checks/browser-office-math.py "$chrome"
python -B checks/browser-office-ribbon.py "$chrome"
python -B checks/browser-office-editors.py "$chrome"
python -B checks/browser-office-exam.py "$chrome"
python -B checks/browser-office-io.py "$chrome"
npm run check
node checks/site-security-v63.mjs
node scripts/check-public-assets.mjs
node checks/banner-preservation-v51.mjs
```

Với bộ đọc có sẵn trên máy, có thể thêm `--readers` cho bài IO. `--word` chỉ dành cho Windows có Word hoạt động và không có phiên Word khác đang mở. Bài kiểm thử dùng tệp tự tạo, mở chỉ đọc, đóng phiên riêng. Hai tùy chọn này không phải phụ thuộc của sản phẩm.

## Công thức Word ngày 18/12/2026

- [Bộ kiểm tra toán](../../checks/browser-office-math.py) chạy hai chiều với 90 mẫu tự tạo. Mỗi mẫu đi từ LaTeX sang OMML, qua bộ đọc Word rồi trở lại OMML. So sánh cấu trúc và ký hiệu, bỏ qua cách tách đoạn ký tự, định dạng chữ và khoảng trắng. Kiểm tra riêng ký hiệu Word, dấu đạo hàm, chữ Việt, hệ nhiều dòng và mã lệnh lạ. Kiểm tra thêm 16 đầu vào sai và 4 cách trình bày chỉ xuất được mã.
- Thử riêng trên Windows với Microsoft Word 16.0. Đã đọc các tài liệu thật có 153 và 104 công thức, cùng DOCX tổng hợp 202 công thức, rồi kiểm tra equation #20/#21, bảng, ảnh, Symbol, OMML native XML và byte gốc. Word bỏ thông tin vị trí khi gạch nằm dưới ký tự, theo [quy ước của Word](https://learn.microsoft.com/en-us/openspecs/office_standards/ms-oi29500/36d53a31-5670-44a1-b0d7-6b9e8a79b3f0).
- [Bộ kiểm tra giao diện](../../checks/browser-office-ribbon.py) thử nhóm mẫu và hai đầu bản xem trước dài ở 320, 390, 905 và 1366 px. Có ca khôi phục, từ chối cú pháp sai, áp dụng bằng phím tắt, sửa liên tiếp trong bảng và kiểm tra văn bản xung quanh. Màn hình nhỏ được mô phỏng bằng Chrome.
- Phép đối chiếu không xác nhận phông chữ hoặc ngắt trang trùng với Word. KaTeX báo thiếu thông số của một số ký tự tiếng Việt trong mẫu văn bản. Với cấu trúc Word chưa chuyển được, bộ đọc tiếp tục từ chối nhập và giữ nguyên bản gốc.

## Bảng Word, dải lệnh và định dạng mở rộng ngày 19/12/2026

[Kiểm thử dải lệnh](../../checks/browser-office-ribbon.py) tạo DOCX mẫu trong bộ nhớ, không cần tài liệu của người dùng. Đã kiểm tra nhập bảng và công thức OMML, sửa trong ô, lưu, mở lại và đọc trực tiếp cấu trúc toán trong XML xuất ra. Kiểm tra cả trường hợp công thức không hỗ trợ, bản nhập cũ chưa chỉnh sửa và bản đã chỉnh sửa. Đã thử bố cục ở 320, 390, 905 và 1366 px trên Chrome. Ca Sheets kiểm tra sắp xếp, thống kê số theo cột và đi tới AZ500 mà không lưu thêm ô trống. Ca Slides đổi thứ tự, trình chiếu, lưu chủ đề và kiểm tra màu sau khi xuất nhập PPTX.

[Kiểm thử đồ thị Sheets](../../checks/browser-office-sheets-graph.py) tạo bảng Hooke, chọn trục X/Y, kiểm tra ba điểm, hồi quy R² và nhãn định luật Hooke, rồi đổi một ô thành chữ để xác nhận ô đó bị bỏ qua khi dựng lại. Đã đạt ở viewport 1280 và 390 px trên Chrome. Kiểm thử Node tương ứng bao phủ số thập phân dấu phẩy, hàng lỗi, hàng tiêu đề và hồi quy tuyến tính.

[Bộ định dạng](../../checks/browser-office-formats.py) đạt TXT/UTF-16, CSV/TSV quoted multiline, Markdown, TeX, MathML, RTF, ODT/ODS/ODP/FOD*, EPUB spine, DOC/XLS/PPT cũ, ảnh và JSON. Bộ kiểm tra cũng xác nhận batch nhiều tệp, DOCX 202 công thức và marker khi vượt ngân sách công thức. EPUB có `encryption.xml` hoặc `rights.xml` được kiểm tra và từ chối.

[Bộ PDF](../../checks/browser-office-pdf.py) đạt text layer, tìm không dấu, xoay, zoom, bookmark, ghi chú, crop PNG, password retry/cancel, PDF → Docs theo chữ hoặc ảnh trang, tách/ghép và offline reopen. OCR tiếng Việt và suy LaTeX từ ảnh chưa có.

## Kho đề, Sổ tay, Excel và sắp xếp PDF

- [Exam](../../checks/browser-office-exam-practice.py) kiểm tra thi thử trắc nghiệm, Đúng/Sai, trả lời ngắn, chấm điểm, dung sai, nhận xét sau khi nộp và tự nộp khi hết giờ. Bộ nhập đề chữ/TeX có nhận diện câu hỏi và đáp án.
- [Sổ tay](../../checks/browser-office-handbook.py) kiểm tra lọc lớp, chương, phạm vi cốt lõi/mở rộng, tìm kiếm không dấu, responsive 320/390 px, tạo Docs và tạo đề luyện tập. `node checks/office-handbook.mjs` kiểm tra 59 mục, công thức, đơn vị, điều kiện, dữ kiện, lời giải song ngữ và chủ đề không trùng.
- [Excel](../../checks/browser-office-xlsx.py) tạo gói XLSX độc lập có Unicode, ngày giờ, công thức không có cached value, ô lỗi, boolean, ô thưa và trang tính ẩn. Kiểm tra xác nhận chỉ nhập trang tính hiện và giữ mã công thức để đối chiếu.
- PDF có kiểm thử thao tác chọn dải, nhập thứ tự trang và loại trừ trang. Chưa tuyên bố có OCR, nén PDF nhị phân, ký số, bảo vệ mật khẩu khi xuất hoặc chuyển PDF thành Excel giữ bố cục.

## Giao diện ngày 18/12/2026

Chrome đạt đối chiếu kiểu chữ, màu và khung thẻ với thư viện Quanh Lab ở chế độ sáng cỡ lớn và tối cỡ rất lớn. Đã kiểm tra thay đổi từ thẻ khác, giữ bài yêu thích, tiến độ, định dạng giấy và nội dung khi chuyển ngôn ngữ. Đã kiểm tra trang chủ, Docs và hộp cài đặt ở chiều rộng 320, 390, 768 và 1366 px với tiếng Việt và tiếng Anh. Đây là kích thước mô phỏng trên Chrome máy tính. Chưa kiểm tra điện thoại thật.

Bài kiểm tra không gian làm việc dùng hồ sơ Chrome tạm để tạo tệp từ mẫu, kiểm tra dàn ý, vị trí con trỏ, đếm từ, thu phóng và ẩn điều khiển trong chế độ in. Bài còn kiểm tra phím tắt theo ngữ cảnh, tìm không dấu, chọn thư mục, lọc và sắp xếp, chế độ xem sau tải lại, đánh dấu yêu thích, thả tệp TXT và 18 thẻ mẫu ở hai giao diện. Đã thử thu gọn, mở lại thanh bên sau tải lại và di chuyển tệp vào thư mục. Thao tác chạm và thả tệp được mô phỏng. Bài kiểm tra trình chỉnh sửa còn đối chiếu địa chỉ ô, thanh nhập, tổng cột, ảnh thu nhỏ, phím mũi tên và nhân bản trang chiếu.

## Kết quả ngày 17/12/2026

| Bộ kiểm tra | Kết quả quan sát |
|---|---|
| Node Office | Đạt kiểm tra cấu trúc module, CSP, KaTeX, bộ đệm, bản quyền. Đạt 18 mẫu tiếng Việt và 18 bản tiếng Anh. |
| Math | Node và Chrome đạt 90 công thức Toán, Vật lí, Hóa học. Đối chiếu cấu trúc và nội dung MathML, OMML trong trình duyệt. Từ chối 16 đầu vào không hợp lệ. Bốn mẫu ngoài tập OMML được xác định để cảnh báo. KaTeX có cảnh báo metrics ở một số ký tự tiếng Việt, dữ liệu nguồn và OMML vẫn còn. |
| Docs và Drive trong Chrome | Tạo và sửa, hoàn tác và làm lại, chỉ số, tiếng Việt, công thức chọn lại được, chèn bảng và ảnh, chú thích, liên kết HTTPS, ngắt trang, tải và nhập lại DOCX, JSON, xuất TXT và HTML. Đạt tìm không dấu, sao chép, sao, khôi phục, chuyển từ thư mục đã xóa, lưu bản riêng khi xung đột hai thẻ. |
| Dữ liệu bất thường | Chặn JSON chứa thẻ lạ, ảnh giả, URL script, gói hỏng, DTD, macro, CRC sai, mục quá lớn và đường dẫn không hợp lệ trong mẫu. HTML chỉ lấy chữ, không chạy mã hoặc tải URL thử. Đã thử hủy worker và phát hiện bản nhúng cũ. Không có bước đưa tệp người dùng lên mạng. |
| Đọc độc lập | ZIP và các phần XML mở lại được. python-docx, openpyxl và python-pptx đọc được mẫu xuất. Microsoft Word 16.0 trực tiếp mở tệp từ giao diện, 2 trang, 1 phương trình OMML, 1 bảng, 1 ảnh, 1 liên kết và tiêu đề tiếng Việt. Không suy rộng sang mọi công thức và mọi tài liệu Word. |
| PDF | Chrome/Edge đạt canvas, text layer, tìm kiếm, ảnh, crop, xoay, zoom, ghi chú, password retry/cancel, tách/ghép, PDF → Docs chữ/ảnh và offline reopen. Chưa OCR ảnh hoặc tự suy LaTeX từ công thức raster. |
| Định dạng mở rộng | Đạt EPUB spine, ODT/ODS/ODP/FOD*, TXT/CSV/TSV, Markdown, TeX, MathML, RTF, DOC/XLS/PPT cũ, ảnh và JSON. EPUB có chọn chapter, inert script, table và math. |
| Sheets, Slides, ảnh | Đạt 1280, 320 và 390 px, hai kích thước nhỏ giả lập cảm ứng. Đồ thị Sheets đạt 1280 và 390 px. Tải rồi nhập lại XLSX, PPTX. Kiểm tra lưu chuỗi công thức, bảng dán, phân trang, trình chiếu, xoay và thay cỡ PNG, JPEG, WebP, tải PNG và giữ bản gốc. |
| Exam | Đạt kiểm tra tạo, sửa, xóa, giới hạn 60 câu, bắt trùng, thống kê ma trận, sáu lượt tạo cặp đề và đáp án có đảo, giữ thứ tự khi tắt đảo. Kiểm tra tích hợp qua hai bản Docs độc lập và lời giải chỉ xuất hiện trong khóa đáp án. |
| Thiết bị, chủ đề, dữ liệu mạng | Chrome desktop, viewport 320, 390, 768, 1280 và 1366 px tùy bài. Đã chuyển Việt–Anh, sáng–tối, tải lại sau khi ngắt mạng và lưu khi ngoại tuyến. Sáu lượt rời và mở lại không tích lũy vùng giấy và thẻ kiểu theo trang. Đây chưa phải phép đo rò bộ nhớ dài hạn. |
| Tách ứng dụng | Không yêu cầu khóa AI. Không phát hiện yêu cầu HTTP ngoài máy trong ca tích hợp Office. Không mô phỏng hết hạn mức nhà cung cấp vì chưa có đường gọi AI. Không có backend Office để kiểm tra phân quyền máy chủ. |
| Trang công khai | `npm run check` đạt phần dùng chung. Kiểm tra an toàn đạt 307 HTML và 1.048 tài sản văn bản. SHA-256 banner đạt sau khi ràng buộc đúng một liên kết Office ở chân trang. Không thay hash gốc. |

## Đo tải trang thí nghiệm

Đo `/index.html#library` bằng Chrome cục bộ, ba hồ sơ mới mỗi đợt ở 1366 × 850. Chặn HTTP khác nguồn, chờ ô tìm kiếm và lấy Navigation Timing cùng tổng decodedBodySize các tệp JS sau 500 ms. Đơn vị thời gian là ms.

| Đợt | DOMContentLoaded trung vị | load trung vị | JS | HTML | Yêu cầu đến Office |
|---|---:|---:|---:|---:|---:|
| Trước | 371 | 376 | 1.480.183 B | 7.202 B | 0 |
| Trong khi đang chạy kiểm thử khác | 522 | 527 | 1.480.183 B | 7.236 B | 0 |
| Đo lại | 303 | 306 | 1.480.183 B | 7.236 B | 0 |

Trang chủ tăng 34 byte cho liên kết. JS nạp giữ nguyên. Thời gian dao động giữa các lần chạy nên chưa kết luận ứng dụng nhanh hơn. Các tệp Office chiếm khoảng 174 KiB ngoài KaTeX có sẵn, không phải tải ban đầu của thư viện. Chưa đo máy yếu, kết nối mạng thật hay độ trễ tại production.

## Hồi quy và phần còn mở

- `npm run check:models` trước và sau đều qua 300 mô hình, 9.776 trạng thái và 9.776 kiểm tra hình học.
- `npm run check:all` đã đạt toàn bộ bộ kiểm tra hiện hành. Một số cảnh báo font KaTeX tiếng Việt chỉ là warning về metrics, không làm mất nội dung công thức.
- Chạy riêng 38 script dùng chung. Sau khi cập nhật kiểm tra chính xác liên kết Office, 30 đạt. Bảy lỗi đối chiếu lại với mã gốc `ac1e118` nằm ở vaporization-v150, book-thermal-link-v88, catalog-previews-v74, discovery-pages-v59, english-ui-voice, workspace và brand-style-v35. Các lỗi liên quan số lượng, phiên bản, sitemap, nhãn tiếng Anh hoặc kiểu hiển thị đã có.
- `node checks/dom.mjs` khi chạy lại đủ thời gian ghi nhận 300 dòng PASS DOM, sau đó dừng ở [kiểm tra xem trước](../../checks/dom.mjs#L226) với công thức mặt phẳng nghiêng `a = g(sin α − μₖ cos α)` khác `a = g(sinα − μcosα)`. Mã mô hình và kiểm tra đó không đổi trong nhánh này. Không tính script này là đạt.
- Chưa nghiệm thu toàn bộ luồng trên điện thoại thật, Safari, Firefox, Excel hay PowerPoint bản desktop trong lượt này. Chưa kiểm hết quota đĩa, mất điện, nâng cấp schema, bộ gõ theo từng hệ, mọi tình huống IME, kiểm toán bảo mật độc lập, cộng tác và đánh giá giáo viên. Chưa kiểm thử production. Không dùng kết quả Node để thay cho các bước này.
