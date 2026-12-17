# Quanh Lab Office · Chi phí và hạn mức

Đối chiếu ngày 17/12/2026 · Phạm vi `feature/quanh-office-v1` · Đơn vị VNĐ.

**Trần chi phí phát sinh là 0 VNĐ/tháng.** Phương án chạy cục bộ cần 0 VNĐ mua công cụ phát triển và 0 VNĐ dịch vụ mới mỗi tháng. Giá này áp dụng cho phạm vi bên dưới trên hạ tầng tĩnh hiện có. Không có bước đăng ký dùng thử, thêm thẻ, mua khóa, thuê VPS, nâng hạng Firebase, gọi API tính phí hoặc gửi tài liệu đi chuyển đổi.

## Cách tính

- **Phát triển** là tiền phải trả thêm một lần cho công cụ, giấy phép, dịch vụ hoặc máy mới. Dùng máy sẵn có, mã dự án, công cụ nguồn mở và API trình duyệt. Công sức được mô tả theo việc cần làm. Chưa có bảng công và đơn giá để quy đổi thành tiền lương. Khi có số liệu, chi phí nhân công của mỗi mục bằng giờ thực tế nhân đơn giá tương ứng.
- **Vận hành** là phí mỗi tháng tăng thêm do Office. Không tính lại tiền tên miền, thiết bị, điện, mạng và hợp đồng đã có. Chưa kiểm toán hóa đơn hoặc hạn mức còn trống của các tài khoản. Tệp của người dùng chiếm đĩa và RAM cục bộ.
- **Dự kiến** là chức năng chưa bật. Số 0 ở các dòng này là khoản chi hiện tại. Cần lập dự toán riêng nếu thay đổi cách làm. Xem [nghiên cứu công nghệ và giấy phép](TECHNOLOGY_RESEARCH.md).

## Theo module

| Module | Phát triển | Vận hành/tháng | Công việc và giấy phép | Hạn mức, rủi ro và cách xử lý |
|---|---:|---:|---|---|
| Quanh Office và mẫu | 0 | 0 | Trang tĩnh, tìm kiếm, ngoại tuyến và 18 mẫu giáo dục Việt/Anh. Mã dự án và Web API. | Dùng chung Pages. Chỉ lưu tài sản tĩnh cần thiết, không tải thư viện từ CDN khi mở tài liệu. Thiếu bộ nhớ đệm thì cần kết nối lại. |
| Quanh Drive cục bộ | 0 | 0 | Giao dịch IndexedDB, thư mục, bản gốc và bản chỉnh sửa. API có sẵn. | Dung lượng tùy máy. Thùng rác vẫn chiếm chỗ. Xuất bản sao trước khi xóa hẳn hoặc đổi máy. Không có phí lưu trữ đám mây. |
| Đọc và ghi OOXML | 0 | 0 | Mã dự án, Web Worker, ZIP, XML, `DecompressionStream`. | 16 MiB/tệp, 1.024 mục ZIP, tổng kích thước khai báo sau giải nén tối đa 64 MiB. Phần được chọn tối đa 4 MiB/mục, 12 MiB cho XML và 10 MiB cho dữ liệu nhị phân. Từ chối tệp quá lớn, không chuyển sang máy chủ. |
| Quanh Docs | 0 | 0 | Soạn văn bản, đọc TXT UTF-8 tối đa 1 MiB và DOCX, xuất DOCX, in. Dùng chung mã OOXML và Math. | Ngưỡng 200.000 ký tự văn bản. Ảnh nhúng khi xuất DOCX tối đa 4 MiB/ảnh, tổng 10 MiB. Chia tài liệu hoặc giảm ảnh khi vượt. Giữ bản gốc để tránh mất bố cục phức tạp. |
| Quanh Math | 0 | 0 | KaTeX 0.16.45 MIT, phông OFL-1.1, mã chuyển MathML sang tập con OMML của dự án. | Không có lượt tính phí. Giới hạn `maxExpand=256` và `maxSize=10`. Giữ nguồn LaTeX để sửa khi không chuyển được. Hiển thị được không bảo đảm xuất Word đúng. |
| Quanh Sheets | 0 | 0 | Đọc, sửa và xuất giá trị bảng bằng mã dự án. | Trang đầu, tối đa 500 hàng × 52 cột, 4.096 ký tự/ô. Không tính lại công thức. Phải kiểm tra giá trị lưu sẵn, giữ tệp gốc nhiều trang. |
| Quanh Slides | 0 | 0 | Nhập và tạo PPTX dạng tiêu đề và nội dung bằng mã dự án. | Tối đa 80 trang, 250 ký tự tiêu đề và 4.000 ký tự nội dung mỗi trang. Hiệu ứng và dàn trang phức tạp cần bản gốc. |
| Quanh PDF | 0 | 0 | Trình đọc của thiết bị, ghi chú riêng, tải bản gốc. Dùng hộp thoại in khi tạo tài liệu. | Xem phụ thuộc trình duyệt. Có thể tải về nếu thiếu trình xem. Lưu thành PDF phụ thuộc hệ điều hành. Không có dịch vụ sửa PDF hoặc OCR chạy nền. |
| Hình ảnh | 0 | 0 | Đọc PNG, JPEG, WebP và xử lý bằng Canvas. | Tối đa 16 MiB, 16 triệu điểm ảnh và 8.192 px mỗi cạnh. Ảnh RGBA 16 triệu điểm cần khoảng 64 MB cho một bộ đệm. Giảm kích thước trên máy yếu. |
| Quanh Exam | 0 | 0 | Soạn trắc nghiệm, ma trận, trộn câu và đáp án bằng mã cục bộ. | Tối đa 60 câu, 4 lựa chọn và 1 đáp án đúng mỗi câu. Mỗi mã đề tạo hai tài liệu cục bộ. Tệp JSON sao lưu chứa đáp án, chỉ chia sẻ bản đề cho học sinh. |
| Quanh Graph · dự kiến | 0 | 0 | Vẽ và hồi quy từ dữ liệu đo bằng SVG hoặc Canvas. | Chưa có hạn mức dịch vụ. Giới hạn số điểm theo thử nghiệm RAM, lưu đơn vị và nguồn đo cục bộ. |
| Quanh Draw · dự kiến | 0 | 0 | Sơ đồ bằng API trình duyệt. Konva và Fabric đều MIT, chưa tích hợp. | Chưa có dịch vụ xử lý ảnh. Giới hạn số lớp và điểm ảnh trước khi bật chỉnh sửa nâng cao. |
| Quanh AI | 0 | 0 | Không nạp SDK hoặc gọi trợ lý từ Office. | Ngân sách Office **0 lượt** khi chưa xác nhận miễn phí. Không chuyển sang mô hình tính phí khi hết hạn mức. |
| Quanh Physics và Library | 0 | 0 | Tái sử dụng trang hiện có. Chưa thêm dịch vụ sao chép dữ liệu hay chia sẻ tệp. | Chung dung lượng Pages và bộ nhớ theo origin. Không dùng tài nguyên mẫu chưa rõ quyền phân phối. |
| Đồng bộ, chia sẻ và cộng tác · dự kiến | 0 | 0 | Chưa gắn Firebase hoặc Yjs vào Office. | Phân bổ 0 lượt đọc, 0 lượt ghi và 0 byte lưu trữ máy chủ. Dùng trao đổi tệp do người dùng chủ động xuất. |
| Hosting, triển khai và kiểm thử | 0 | 0 | GitHub Pages, runner chuẩn của kho công khai và kiểm thử tại máy. | Giữ trong hạn mức chung bên dưới. Dừng trước khi cần runner trả phí, thêm dung lượng hoặc mua gói. |
| **Tổng phát sinh** | **0** | **0** | Không có gói dùng thử hoặc khóa thương mại. | Mọi thay đổi có thể phát sinh tiền phải được chủ dự án phê duyệt trước. |

## Hạn mức dùng chung và điểm dừng

### Trang tĩnh và quy trình phát hành

[GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) giới hạn trang xuất bản ở 1 GB, băng thông mềm 100 GB/tháng cho cả website, triển khai tối đa 10 phút. Mốc mềm 10 lần dựng/giờ có ngoại lệ cho quy trình Actions tùy chỉnh như [Pages của kho này](../../.github/workflows/pages.yml). Duy trì mục đích giáo dục, rà lại điều khoản nếu đổi sang cung cấp SaaS thương mại.

Tại commit `ac1e118`, tổng kích thước 2.978 tệp Git trong `dist/` là 147.815.866 byte, tính từ `git ls-tree -r -l ac1e118 dist`. Bản phát hành còn có bước chép thư viện, phông và tài sản tạo tự động. Cần đo thư mục sau dựng. Không lấy chênh lệch với 1 GB làm hạn mức sẵn có.

Ước lượng băng thông tăng thêm bằng số lượt tải mới nhân số byte thực truyền, cộng cập nhật bộ đệm và tài sản mở theo nhu cầu. Ví dụ giả định 10.000 lượt × 500 kB = 5 GB/tháng. Người dùng mở tệp cục bộ 16 MiB không làm tăng thêm 16 MiB lưu lượng Pages mỗi lần. Khi tiệm cận giới hạn, giảm tài sản và tần suất phát hành, hoãn gói OCR và kiểm tra lỗi 429. Không tự chuyển sang dịch vụ tính phí.

[GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) miễn phí thời gian runner chuẩn cho kho công khai. Runner lớn, lưu trữ artifact hoặc tăng dung lượng cache có thể có quy tắc khác. Không tạo job dịch vụ mới, không mua thêm dung lượng. Nếu kho chuyển riêng tư hoặc quy tắc thay đổi, kiểm tra lại ngân sách trước khi chạy. Có thể tiếp tục dựng và kiểm thử trên máy.

### Dữ liệu trên máy

[IndexedDB và Cache API](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria) dùng chung hạn mức theo origin với các trang khác của Quanh Lab. `/office/` và tên cơ sở dữ liệu `quanh-office-1` tách cấu trúc lưu trữ, không tạo vùng bảo mật độc lập. Người khác dùng chung hồ sơ trình duyệt hoặc mã chạy cùng origin có thể truy cập. Dùng hồ sơ riêng khi xử lý tài liệu nhạy cảm.

Không ấn định số GB miễn phí cho mỗi học sinh. [StorageManager.estimate()](https://developer.mozilla.org/en-US/docs/Web/API/StorageManager/estimate) chỉ báo ước tính. Dự trù bản gốc, dữ liệu sửa, bản sao trong thùng rác và cache. Khi gặp `QuotaExceededError`, giữ trang mở, tải bản sao rồi giải phóng chỗ. Dữ liệu có thể mất khi xóa dữ liệu trang, đóng phiên riêng tư hoặc thiết bị thiếu chỗ. Cache [Service Worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API) cần HTTPS hoặc localhost và lần tải đầu thành công. Cache không thay thế sao lưu.

[DecompressionStream](https://developer.mozilla.org/en-US/docs/Web/API/DecompressionStream/DecompressionStream) cần hỗ trợ `deflate-raw` cho tệp ZIP nén. Trên thiết bị thiếu hỗ trợ, giữ tệp gốc và dùng trình duyệt tương thích hoặc nhập văn bản đơn giản. Worker giúp tách xử lý khỏi giao diện, vẫn dùng tài nguyên máy. Chưa cần thêm WebAssembly cho luồng này.

### Firebase và AI

- Không đổi cấu hình thanh toán. [Firebase Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) không yêu cầu thông tin thanh toán. Chưa xác minh gói thực tế hay số dư dự án. [Cloud Storage for Firebase](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024) có yêu cầu Blaze cho quyền truy cập bucket, nên loại khỏi phương án.
- [Firestore](https://firebase.google.com/docs/firestore/quotas) công bố cho một cơ sở dữ liệu miễn phí mỗi dự án mức 1 GiB dữ liệu, 50.000 lượt đọc, 20.000 ghi và 20.000 xóa mỗi ngày, 10 GiB truyền ra mỗi tháng. Các số này dùng để tham khảo, không dành riêng cho Office. Không bật đồng bộ nền.
- Hệ thống trợ lý hiện có chưa chứng minh được hạn mức miễn phí còn lại. [Hạn mức Gemini](https://ai.google.dev/gemini-api/docs/rate-limits) phụ thuộc dự án, mô hình và hạng sử dụng. Chỉ xem xét tích hợp khi xác nhận cả đường gọi không thể tự tính phí, có kiểm soát hạn mức và người dùng chọn rõ nội dung cho phép gửi. Nếu thiếu một điều kiện thì giữ tắt.

## Lộ trình khi cần khả năng cao hơn

1. Ưu tiên PDF.js và pdf-lib cho thao tác từng trang ngay trên máy. Thử Tesseract.js trong Worker với WASM và gói tiếng Việt tự phục vụ sau khi kiểm giấy phép và đo bộ nhớ. Trước mắt dùng trình đọc cục bộ, tải bản gốc và in qua hệ thống.
2. Thử cải thiện ánh xạ DOCX, XLSX và PPTX bằng thư viện độc lập nếu nhu cầu vượt bộ nhập giới hạn. So sánh kết quả với bản gốc và rà giấy phép từng phụ thuộc trước khi chọn.
3. Để riêng các đề xuất cần máy chủ Office, OCR thương mại, chuyển đổi độ trung thực cao qua API, đồng bộ tệp đám mây, cộng tác có máy chủ hoặc AI tính phí. Chưa cấp ngân sách hoặc triển khai. Trước khi xem xét lại cần xác định đơn giá, hạn mức, chi phí tối đa, điểm dừng, cách bảo vệ dữ liệu và có phê duyệt rõ ràng của chủ dự án.
