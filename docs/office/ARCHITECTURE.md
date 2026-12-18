# Quanh Office v1 · Kiến trúc

## Phạm vi tích hợp

Kho là một website tĩnh dùng JavaScript module gốc, nhiều trang HTML, dữ liệu thí nghiệm trong `dist/`. Bộ kiểm thử Node sử dụng esbuild, linkedom và các bộ kiểm tra theo bài. [Quy trình Pages](../../.github/workflows/pages.yml) cài từ lockfile, đóng gói xác thực, kiểm tra thay đổi, sao chép KaTeX và áp dụng CSP. Nhánh Office thêm đúng một liên kết vào chân [trang thư viện](../../dist/index.html). Bài học, ID, hash cũ, sách, âm thanh, mô hình và khóa phiên không thay đổi. Trang thí nghiệm không tải CSS, trình soạn thảo hay worker Office.

`/office/` là một trang độc lập. Dùng đường dẫn tương đối cho cả miền riêng và Pages có tiền tố kho. Các hash `#home`, `#drive`, `#star`, `#folder/<id>`, `#templates` và `#trash` điều hướng thư viện. `#docs`, `#sheets`, `#slides`, `#exam` tạo mới. `#image` và `#pdf` chọn tệp. Thêm `/<id>` vào hash của công cụ để mở bản làm việc. Quanh Math nằm trong Docs. Draw và Graph chưa có trang riêng.

## Thành phần

| Tệp trong [dist/office](../../dist/office/) | Trách nhiệm |
|---|---|
| index.html, office.css, common.js | Trang gốc, kiểu cục bộ, hộp thoại, nút, thông báo và tải tệp |
| settings.js | Dùng chung chủ đề và cỡ chữ với Quanh Lab, theo dõi thay đổi ở thẻ khác, chọn ngôn ngữ Office và hiển thị trạng thái ngoại tuyến |
| office.js, storage.js | Điều hướng, thư viện, giao dịch IndexedDB, tự lưu, bản riêng khi xung đột, ghi chú PDF |
| app-icons.js, workspace.js, workspace.css | Tìm kiếm, lọc, sắp xếp, kéo thả và xem trước bằng văn bản thuần khi thẻ vào gần vùng nhìn thấy |
| templates.js, template-cards.js, template-cards.css | 18 mẫu tạo bản độc lập theo ngôn ngữ và hình xem trước dựng cục bộ |
| doc-view.js, doc-tools.css | Dàn ý, đếm từ và thu phóng tách khỏi dữ liệu trang in |
| docs.js, document.js | Vùng soạn thảo, lựa chọn văn bản, trang in, cây dữ liệu có giới hạn, dựng lại DOM, sinh WordprocessingML |
| math.js | LaTeX qua KaTeX cục bộ, MathML, chuyển một phần sang OMML |
| ooxml.js, archive-worker.js, zip.js | Gửi từng tác vụ đến worker, kiểm tra tài nguyên, đọc/ghi OOXML và ODF, EPUB, Office cũ, giải nén giới hạn, tạo gói, dừng khi xong hoặc hủy |
| word-import.js | Chuyển các phần tử Word đã nhận diện thành cây dữ liệu có giới hạn. Kiểm tra khả năng hiện và xuất lại từng công thức bằng bộ chuyển đổi nội bộ |
| ribbon.js, ribbon.css | Dải lệnh dùng chung cho Docs, Sheets và Slides |
| editors.js, editors.css, editor-controls.js | Vòng đời trình chỉnh sửa, điều khiển và canvas ảnh |
| sheets.js, sheets.css | Trang tính có phân trang và các ô trống chỉ lưu khi nhập |
| slides.js, slides.css, slide-themes.js | Chỉnh sửa và trình chiếu với bảng màu dùng chung khi xuất PPTX |
| exam.js, exam.css | Câu hỏi, ma trận thống kê, ánh xạ đáp án, hai bản Docs |
| sw.js | Lưu trước tài sản tĩnh theo danh sách khi người dùng chọn dùng ngoại tuyến |
| `pdf.js`, `pdf-search.js`, `pdf-tools.js`, `pdf-docs.js` | PDF.js cục bộ, text layer, tìm kiếm, crop, tách/ghép và chuyển PDF sang Docs |
| `web-text.js` | Chiếu HTML/XHTML/EPUB sang cây Docs an toàn, có giới hạn bảng và công thức |
| `compound.js`, `legacy-office.js` | CFB/OLE bounded và trích dữ liệu DOC/XLS/PPT cũ, chặn macro/mã hóa |
| `batch.js`, `formats.js`, `text-import.js` | Nhập nhiều tệp và các bộ đọc văn bản, bảng, ODF, EPUB, ảnh và JSON |

Các màn hình nhập qua `import()`. Bộ hiển thị KaTeX chỉ tải khi vào Docs hoặc nhập tài liệu cần kiểm tra công thức. Trang mẫu có thể nạp hàm dựng cây Docs nhưng không chạy bộ hiển thị. Tách siêu dữ liệu để tránh nạp toàn bộ ảnh và nội dung khi mở thư viện. Chỉ lưu lựa chọn giao diện trong `localStorage`, dùng `IndexedDB` cho dữ liệu. [Sơ đồ dữ liệu và đề xuất chuyển số đo](DATA_MODEL.md).

## Đường đi của tài liệu

1. Xác định loại, giới hạn dung lượng và kiểm tra dữ liệu. Worker đọc các phần được phép của OOXML, ODF, EPUB, CFB/OLE và PDF.js. Bộ phân tích XML trên luồng giao diện chỉ nhận phần đã giới hạn. Ảnh được kiểm tra trước khi dùng. TXT, HTML và XHTML đi qua phép chiếu sang văn bản.
2. Lưu bản gốc riêng với bản làm việc. Giao diện dùng mô hình theo từng loại. Docs lấy phần văn bản thuần khi dán và giữ LaTeX tách khỏi phần trình bày.
3. Sau sửa đổi, đánh dấu chưa lưu. Sau 550 ms yên lặng, sao chép dữ liệu và bắt đầu giao dịch. Nếu có chỉnh sửa mới trong lúc ghi thì ghi tiếp. Từ chối ghi khi phiên bản đã thay đổi ở thẻ khác. Chuyển trang đợi ghi thành công. Việc đóng đột ngột vẫn có thể làm mất thay đổi cuối.
4. Xuất từ mô hình đang sửa. Tệp Word có thể chứa bản JSON phục vụ mở lại. Đối chiếu CRC giúp tránh dùng bản nhúng cũ sau khi Word sửa tệp. Giữ JSON riêng nếu cần phục hồi nội dung.
5. Khi đổi tài liệu, hủy các bộ nghe sự kiện gắn với phiên, bỏ URL tạm và vùng vẽ. Worker ZIP có thời hạn 30 giây. Không dùng WASM vì công việc hiện tại đã có bộ giải nén gốc và worker. Thử WASM trong worker riêng nếu OCR được duyệt sau đo tải.

## Dịch vụ có sẵn

Trang chính dùng [auth-client.js](../../dist/auth-client.js) và cấu hình Firebase của dự án. Office không nhập SDK, không xem đăng nhập Quanh Lab là quyền truy cập kho trên máy. [Cấu hình AI](../../dist/ai-config.js) và relay có sẵn không chứng minh còn hạn mức miễn phí. Office chưa gọi AI. Nếu triển khai sau này cần xác minh hạn mức, quyền truy cập và cách chặn tuyệt đối chi phí trước khi bật. [Bảo mật](SECURITY.md) và [chi phí](COST_ANALYSIS.md) nêu phạm vi.

Giới hạn quan trọng là hỗ trợ soạn thảo phụ thuộc trình duyệt, đặc biệt `contenteditable` và `execCommand`. Việc chuyển lệnh định dạng sang mô hình giao dịch riêng cần kiểm thử bộ gõ tiếng Việt, thao tác hoàn tác và xuất Word trước khi thay thế.
