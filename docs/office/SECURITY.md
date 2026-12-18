# An toàn và quyền riêng tư trong Quanh Office

## Dữ liệu nằm ở đâu?

Quanh Office xử lý tài liệu trong trình duyệt. Ứng dụng lưu tài liệu, tệp gốc và thư mục vào IndexedDB của địa chỉ web hiện tại. Giao diện chỉ lưu lựa chọn ngôn ngữ và chủ đề trong `localStorage`. Xem [mô hình dữ liệu](DATA_MODEL.md) để biết từng kho và vòng đời tệp.

**Dùng máy chung.** Ai mở được cùng hồ sơ trình duyệt đều có thể mở tài liệu ở đó, kể cả bản gốc, đề và đáp án. Chưa có phân vùng theo tài khoản, mật khẩu riêng cho tài liệu hoặc mã hóa do Office quản lý. Đăng xuất khỏi Quanh Lab không xóa kho Office. Nên sử dụng hồ sơ trình duyệt riêng cho từng người và tránh lưu thông tin nhận dạng học sinh trên máy dùng chung.

**Kết nối.** Office tải mã, phông chữ và tài nguyên tĩnh cùng nguồn. Luồng nhập, chỉnh sửa và xuất tệp hiện không tải nội dung lên máy chủ, không gọi Firebase, AI, API chuyển đổi hoặc dịch vụ lưu trữ đám mây. Khi người dùng bấm liên kết trong tài liệu, trình duyệt có thể kết nối đến trang đích. Tệp tải xuống, thư mục đồng bộ của hệ điều hành, trình xem PDF, máy in, tiện ích trình duyệt và ứng dụng mở tệp bên ngoài nằm ngoài phạm vi kiểm soát của Office.

**Dùng ngoại tuyến.** Nút lưu ứng dụng đăng ký [sw.js](../../dist/office/sw.js) theo phạm vi thư mục Office. Service Worker chỉ xử lý `GET` tới danh sách tài nguyên tĩnh xác định sẵn, gồm KaTeX và phông chữ. Dữ liệu tài liệu không nằm trong danh sách này. Khi đổi phiên bản, chỉ dọn cache cũ có tiền tố `quanh-office-static-`. Bản cache ứng dụng không phải bản sao lưu tài liệu.

## Lưu, phục hồi và xóa

| Tình huống | Cách ứng dụng xử lý và thao tác nên làm |
| --- | --- |
| Sửa cùng tệp ở hai thẻ | [storage.js](../../dist/office/storage.js) kiểm tra `rev` trong chính giao dịch ghi. Thẻ có phiên bản cũ nhận `ConflictError`, không ghi đè thay đổi đã lưu. Chọn **Lưu bản riêng** để giữ nội dung thẻ này trong một tệp mới, hoặc tải bản sao xuống. Đối chiếu hai bản thủ công |
| Hết dung lượng hoặc ghi thất bại | Thông báo chưa lưu. **Lưu bản riêng** vẫn cần dung lượng IndexedDB. Nếu bộ nhớ đầy, tải bản đang sửa xuống trước khi đóng. Với Docs, ưu tiên thêm bản JSON. Tải bản gốc chỉ lấy tệp đã nhập, không gồm chỉnh sửa mới |
| Chuyển trang hoặc đóng thẻ | Ứng dụng chờ lưu khi chuyển trang nội bộ, yêu cầu lưu khi ẩn thẻ và yêu cầu cảnh báo nếu rời trang còn thay đổi. Khi thiết bị tắt đột ngột, thao tác gần nhất có thể chưa ghi xong |
| Xóa nhầm | Khôi phục trong thùng rác. Chuyển vào thùng rác vẫn giữ bản gốc và nội dung. Sau xác nhận xóa vĩnh viễn, một giao dịch xóa cả siêu dữ liệu, nội dung và bản gốc |
| Trả máy dùng chung | Tải và kiểm tra bản sao ở nơi riêng, xóa vĩnh viễn các tài liệu của mình, kể cả bản nhân, đề và đáp án. Kiểm tra riêng tệp tải xuống. Không tự xóa toàn bộ dữ liệu trang vì có thể ảnh hưởng bài thí nghiệm và dữ liệu khác cùng nguồn |

Việc xóa trong Office chỉ tác động đến bản ghi được chọn. Tệp đã tải, bản nhân và bản đã chia sẻ tồn tại độc lập. Ứng dụng không có khôi phục từ máy chủ. Dữ liệu có thể mất nếu xóa dữ liệu duyệt web, dùng chế độ riêng tư hoặc trình duyệt thu hồi dung lượng.

## Ranh giới khi nhận tệp

Mọi nội dung do người dùng cung cấp đều được coi là dữ liệu chưa tin cậy. Chữ trong nội dung không được dùng làm lệnh, mã thực thi, chỉ dẫn cho AI hoặc quyền truy cập. Giới hạn dung lượng và kiểm tra cấu trúc giúp giảm rủi ro khi đọc. Chúng không chứng minh tệp gốc an toàn để mở bằng chương trình khác.

### Tệp văn phòng nén

[office.js](../../dist/office/office.js) chọn bộ đọc theo phần mở rộng và từ chối tệp rỗng hoặc lớn hơn 16 MiB. Với DOCX, XLSX, PPTX, [ooxml.js](../../dist/office/ooxml.js) gửi tệp cho [archive-worker.js](../../dist/office/archive-worker.js). Mỗi tác vụ dùng Worker riêng, hỗ trợ hủy và có giới hạn chờ 30 giây. Worker xử lý ZIP và các phần được chọn. Trình duyệt phân tích XML đã giới hạn bằng `DOMParser` trên luồng chính. Giới hạn thời gian Worker không bao gồm mọi thao tác trên luồng chính.

| Kiểm tra của [zip.js](../../dist/office/zip.js) và bộ đọc | Giới hạn hoặc hành vi |
| --- | --- |
| Gói ZIP | Tối đa 1.024 mục, tổng kích thước khai báo sau giải nén tối đa 64 MiB. Chỉ đọc dạng lưu trực tiếp hoặc Deflate thông thường. Không nhận gói mã hóa |
| Tên và đường dẫn | Từ chối tên trùng, đường dẫn tuyệt đối, thành phần rỗng, `.`, `..`, dấu gạch ngược và một số ký tự đặc biệt. Không ghi tệp con ra hệ thống tệp |
| Kích thước thực | Tối đa 4 MiB cho từng phần được đọc, 12 MiB cho tổng XML được chọn, 10 MiB cho ảnh được chọn. Kiểm tra dữ liệu giải nén theo luồng so với kích thước khai báo và xác minh CRC của từng phần được dùng |
| XML | UTF-8, tối đa 200.000 dấu `<` trong mỗi phần được đọc. Loại khai báo DTD, thực thể, chỉ thị stylesheet và ký tự điều khiển không hợp lệ. Trình duyệt kiểm tra gốc và lỗi phân tích trong các phần dùng để đọc nội dung |
| Nội dung động | Loại tên và chỉ dấu macro, VBA, ActiveX đã biết. Chỉ đọc các phần cần thiết theo định dạng. Không chạy mã, nhúng đối tượng hoặc tự tải tài nguyên từ quan hệ ngoài trong tệp |
| Tái xuất | Tạo gói mới từ dữ liệu đã chuẩn hóa. XLSX lưu ô bằng `inlineStr`, kể cả chuỗi giống công thức. Khi nhập, chỉ dùng giá trị lưu sẵn và không tính lại công thức của tệp gốc |

Các giới hạn áp dụng cho phần được ứng dụng xử lý. Dữ liệu ngoài phần đó có thể vẫn còn nguyên trong bản gốc ở `sources`. Không dùng chức năng tải bản gốc như một cách làm sạch tệp. Hãy giữ trình duyệt cập nhật và chỉ mở tệp nguồn đáng tin cậy bằng chương trình ngoài.

### EPUB, Office cũ và PDF

- EPUB chỉ nhận ZIP không mã hóa, `mimetype` đúng, `container.xml` và OPF không có DTD/thực thể. Đường dẫn tuyệt đối, `..`, percent-encoded slash/backslash và URI percent sai bị từ chối. `META-INF/encryption.xml` và `META-INF/rights.xml` bị từ chối. XHTML được chiếu thành cây Docs, script, CSS và URL ngoài không được thực thi.
- DOC/XLS/PPT cũ đi qua bộ đọc CFB/OLE có giới hạn. Macro, VBA, ActiveX, stream mã hóa, directory chu kỳ và kích thước bất thường bị từ chối. XLS chỉ hiển thị giá trị lưu sẵn, không chạy công thức. Bản gốc không bị thay đổi.
- PDF.js chạy cục bộ với worker và tài sản đã ghim. PDF có mật khẩu chỉ hiện hộp nhập tạm thời, không lưu mật khẩu. OCR và suy công thức từ ảnh chưa bật. Ghi chú và bản Docs là dữ liệu riêng, không ghi lại PDF gốc.
- Nhập nhiều tệp xử lý tuần tự, giữ nguồn riêng và giới hạn tổng lượt. Một tệp lỗi được ghi trạng thái lỗi để người dùng bỏ qua hoặc thử lại, không làm mất các tệp đã nhập trước đó.

### Docs, công thức và liên kết

- **Tệp JSON và bản nhúng DOCX.** [document.js](../../dist/office/document.js) dựng lại cây riêng với loại nút, phông chữ và thuộc tính trình bày cho phép. Tối đa 25.000 nút, độ sâu dưới 40, 200.000 ký tự văn bản, 2.000 ô bảng và 200 công thức khi kiểm tra cây. Bản nhúng DOCX tối đa 1 MiB UTF-8. CRC giúp nhận ra bản nhúng cũ sau khi tệp thay đổi. CRC không xác nhận người gửi, tính xác thực hoặc mức độ tin cậy. Dữ liệu nhúng vẫn phải qua kiểm tra như tệp nhập khác.
- **Văn bản và bảng tạm.** Tên và nội dung chữ được gắn bằng nút văn bản hoặc thuộc tính giá trị. Docs lấy văn bản thuần khi dán, chặn thả nội dung trực tiếp và chỉ chèn HTML do ứng dụng tạo. Ứng dụng không gắn nguyên cây XML hay HTML nhập vào trang. TXT và HTML phải là UTF-8, không chứa ký tự NUL và tối đa 1 MiB. HTML được đọc qua một phần tử template tách rời. Chỉ trích chữ và dấu ngắt, không đưa nút nhập vào trang. Có cảnh báo trước khi tải lại HTML gốc vì mở tệp gốc có thể chạy mã.
- **Công thức.** [math.js](../../dist/office/math.js) dùng KaTeX cục bộ với `trust:false`, `maxExpand:256`, `maxSize:10`. Mỗi biểu thức tối đa 2.048 ký tự. Chặn các nhóm lệnh chèn HTML, tải ảnh, mở URL và định nghĩa macro tùy ý. Chỉ dùng kết quả của bộ kết xuất đã cấu hình để hiển thị. Nếu công thức hợp lệ chưa chuyển được thành OMML, Docs cảnh báo trước khi xuất mã LaTeX dạng chữ.
- **Liên kết người dùng chèn.** Chỉ nhận URL HTTPS có độ dài tối đa 2.048 ký tự trước và sau chuẩn hóa, không chứa tên người dùng hoặc mật khẩu trong phần máy chủ. Liên kết trong Docs có `rel="noopener noreferrer"` khi mở thẻ mới. DOCX xuất tối đa 500 quan hệ `hyperlink` với `TargetMode="External"`. Office không tự gọi các URL này. Hãy kiểm tra tên miền và tham số trước khi bấm hoặc chia sẻ. Đừng đưa mã truy cập hoặc thông tin học sinh vào URL.
- **Ảnh.** [editors.js](../../dist/office/editors.js) đọc tiêu đề PNG, JPEG hoặc WebP để giới hạn 8.192 px mỗi cạnh và 16 triệu điểm ảnh trước khi giải mã. Đối với ảnh nhúng JSON, bản chỉnh sửa DOCX và ảnh xuất DOCX, Worker kiểm tra PNG tĩnh hoặc JPEG với cùng giới hạn kích thước, tối đa 4 MiB mỗi ảnh, 10 MiB và 48 triệu điểm ảnh cộng dồn. DOCX có tối đa 100 ảnh. Đây là kiểm tra định dạng và tài nguyên, không thay thế bộ giải mã của trình duyệt.

### PDF, đề kiểm tra và bản tải xuống

- Với PDF, ứng dụng kiểm tra dấu đầu `%PDF-` kèm phiên bản và `%%EOF` trong 2.048 byte cuối. Khi người dùng chọn mở, ứng dụng tạo URL `blob:` cho trình đọc của thiết bị. Kiểm tra này không phân tích toàn bộ PDF, không loại bỏ liên kết hay mã nhúng. Không mở PDF lạ. Ghi chú lưu riêng, không ghi vào tệp gốc.
- JSON Exam chứa cả câu hỏi, đáp án và lời giải. Chỉ gửi bản đề Docs cho học sinh. Kiểm tra đúng mã đề và mở thử bản xuất trước khi gửi. Tạo đề và đáp án là hai lần lưu độc lập. Không sử dụng cặp thiếu một bản hoặc lệch mã.
- Trước khi chia sẻ, kiểm tra cả phần dữ liệu có thể không hiện trên trang in. DOCX Quanh Docs có thể chứa JSON để sửa tiếp, ảnh và URL. Bản gốc có thể chứa siêu dữ liệu, nhận xét, trang tính khác hoặc thành phần mà trình nhập không hiện. Bản JSON của Docs có thể chứa ảnh đầy đủ.
- [common.js](../../dist/office/common.js) thay các ký tự không phù hợp trong tên tải xuống, giới hạn tên 210 ký tự và thu hồi URL tạm sau 30 giây. URL xem PDF được thu hồi khi đóng trình soạn ghi chú. Việc thu hồi URL không xóa bản đã tải.

## Giới hạn bảo vệ và yêu cầu bảo trì

[index.html](../../dist/office/index.html) đặt Content Security Policy cho trang, giới hạn mã, Worker, kết nối và phông chữ ở cùng nguồn. Ảnh có thể dùng cùng nguồn, `blob:` hoặc `data:`. Trang chặn đối tượng nhúng, khung con, thay đổi URL cơ sở và gửi biểu mẫu. Kiểu nội tuyến vẫn được phép để trình bày tài liệu và công thức. Phạm vi thư mục Office và tên IndexedDB riêng không cách ly mã khác chạy cùng nguồn. Không xem UUID, URL hay giao diện ẩn là cơ chế phân quyền.

Trước khi thay đổi luồng dữ liệu, cần thực hiện các việc sau.

1. Kiểm tra lại giới hạn nhập, tệp lỗi, đường dẫn, CRC, XML, Unicode, ảnh, công thức và các định dạng xuất. Không chuyển tên, nội dung, ảnh, đáp án hoặc thông tin nhận dạng thành dữ liệu đo lường hay nhật ký chẩn đoán.
2. Thử đồng thời hai thẻ, khôi phục thùng rác, hết dung lượng và thao tác ngoại tuyến. Dùng hồ sơ kiểm thử riêng và tệp thử tự tạo. Không xóa dữ liệu thật để kiểm thử.
3. Nếu thay tài nguyên tĩnh, cập nhật danh sách và phiên bản cache của Office. Kiểm tra ngoại tuyến và yêu cầu mạng trong trạng thái cài mới lẫn cập nhật.
4. Trước bất kỳ tính năng đồng bộ, chia sẻ hoặc AI nào, thiết kế xác thực, kiểm tra quyền phía máy chủ, cách thu hồi quyền, xóa dữ liệu và sự đồng ý cho từng loại dữ liệu gửi đi. Giữ tắt tính năng có rủi ro tính phí khi chưa được chủ dự án phê duyệt. Xem [phân tích chi phí](COST_ANALYSIS.md).

Các ca kiểm tra hiện có nằm trong [thư viện và lưu nhiều thẻ](../../checks/browser-office.py), [đọc ghi gói Office](../../checks/browser-office-io.py), [công thức](../../checks/browser-office-math.py), [trình chỉnh sửa](../../checks/browser-office-editors.py) và [đề kiểm tra](../../checks/browser-office-exam.py). Danh sách này là hướng dẫn chạy lại khi thay đổi mã. Các ca kiểm thử chức năng không thay thế kiểm toán bảo mật độc lập.
