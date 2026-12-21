# Mô hình dữ liệu Quanh Office

## Phạm vi

Các mục 1–4 mô tả mã trong [dist/office](../../dist/office/). Mục 5 mô tả định dạng trao đổi số đo và bộ nhập cục bộ hiện có. Office vẫn không tự gửi dữ liệu hoặc tự đồng bộ với bài thí nghiệm.

## 1. Tệp và thư mục trên thiết bị

[storage.js](../../dist/office/storage.js) mở IndexedDB `quanh-office-1`, phiên bản 1. Mỗi kho dùng khóa ngoài do ứng dụng truyền vào. Kho không có chỉ mục phụ. Các giá trị là đối tượng JavaScript do IndexedDB sao chép, có thể chứa `File` hoặc `Blob`.

| Kho | Khóa | Giá trị |
| --- | --- | --- |
| `files` | `id` của tệp | Siêu dữ liệu, phục vụ tìm kiếm và danh sách gần đây |
| `bodies` | Cùng `id` | Bản làm việc theo `kind` ở mục 3 |
| `sources` | Cùng `id` | `File` gốc nếu người dùng nhập tệp. Tài liệu tạo mới không có mục này |
| `folders` | `id` của thư mục | `{id, name}`, một cấp |

`crypto.randomUUID()` tạo khóa mới cho từng tệp và thư mục. Tên có thể trùng. Khi mở tài liệu, `get(id)` trả về `{meta, content, source}` trong cùng một giao dịch đọc, hoặc `null` nếu thiếu siêu dữ liệu. Trang thư viện chỉ tải `files` và `folders`. Tìm kiếm theo tên hoặc loại tài liệu, có bỏ dấu tiếng Việt. Không lập chỉ mục nội dung.

| Thuộc tính của `meta` | Kiểu, giá trị ban đầu và ý nghĩa |
| --- | --- |
| `id` | UUID cố định trong vòng đời tệp |
| `name` | Tên hiển thị. Ô đặt tên và đổi tên có giới hạn 140 ký tự |
| `kind` | `docx`, `xlsx`, `pptx`, `exam`, `pdf` hoặc `image`. EPUB, ODF, văn bản và Office cũ được chiếu vào một trong các mô hình này |
| `created`, `updated`, `opened` | Số mili giây từ mốc Unix, khởi tạo cùng lúc bằng `Date.now()`. Trang chủ xếp theo `opened`, danh sách khác theo `updated` |
| `rev` | Số nguyên, bắt đầu ở 1. Dùng phát hiện xung đột ghi |
| `folder` | ID thư mục, hoặc chuỗi rỗng cho thư mục gốc |
| `star`, `trash` | Hai cờ độc lập, ban đầu đều `false` |

[office.js](../../dist/office/office.js) dùng đường dẫn `#docs/<id>`, `#sheets/<id>`, `#slides/<id>`, `#exam/<id>`, `#pdf/<id>` và `#image/<id>`. Khi mở, ứng dụng kiểm tra loại và trạng thái thùng rác. ID trong URL chỉ định một bản ghi cục bộ. Gửi URL cho người khác không chuyển tệp. `localStorage` lưu ngôn ngữ riêng của Office trong `qo-lang`. Office đọc và ghi giao diện qua `quanh-appearance-v1` của Quanh Lab, bỏ qua khóa cũ `qo-theme`. Khi đổi cỡ chữ, Office chỉ cập nhật thuộc tính `textSize` của `thpt-ui-v3` (1 hoặc 1.15), giữ các thuộc tính khác. Nếu dữ liệu tùy chọn bị lỗi, Office áp dụng lựa chọn cho phiên hiện tại và báo lỗi lưu.

Khóa `qo-sidebar` lưu trạng thái thanh bên trên máy tính (`open` hoặc `compact`). Khóa `qo-library-view` lưu `list` hoặc `grid` trên thiết bị. Khi không đọc được lựa chọn này, thư viện dùng danh sách. Các đoạn xem trước được dựng từ bản làm việc, không lưu thêm bản sao. Dàn ý và mức thu phóng của Docs chỉ tồn tại trong phiên soạn hiện tại.

## 2. Vòng đời và nhiều thẻ

- **Tạo và nhập.** Ứng dụng tạo siêu dữ liệu, nội dung và bản gốc nếu có trong một giao dịch. Nhân bản dùng ID mới và sao chép cả bản gốc nếu có. Sửa bản làm việc không ghi đè bản gốc.
- **Lưu.** Sau khoảng 550 ms ngừng nhập, bộ lưu chụp `structuredClone(content)` trước khi chờ IndexedDB. Nếu có thao tác mới trong lúc ghi, bộ lưu tiếp tục với bản mới. Nút Lưu, Ctrl/Cmd+S, chuyển trang Office và ẩn thẻ cũng yêu cầu ghi. Chỉ cập nhật trạng thái đã lưu khi giao dịch hoàn tất.
- **Xung đột.** `save(meta, body)` đọc lại `rev` trong giao dịch ghi rồi so với bản đang mở. Nếu hai thẻ cùng mở phiên bản 3 và thẻ A ghi thành 4, thao tác ghi từ thẻ B với phiên bản 3 bị hủy bằng `ConflictError`. Việc đã xóa tệp ở thẻ khác cũng làm bản ghi cũ thất bại. Chọn **Lưu bản riêng** ở thẻ B để tạo một tệp mới trong thư mục gốc, kèm bản gốc nếu có. Nếu không còn chỗ, tải bản đang sửa xuống trước khi tải lại. Chưa có tự hợp nhất, truyền thay đổi trực tiếp hoặc lịch sử phiên bản.
- **Thay đổi thuộc tính.** `save(meta)` chỉ ghi siêu dữ liệu. `save(meta, body)` với nội dung mới còn cập nhật `updated`. Cả hai tăng `rev`. `visit(id)` chỉ ghi `opened`, không tăng `rev`. Vì lần lưu sau có thể dùng siêu dữ liệu cũ, thứ tự gần đây chỉ có tính tham khảo.
- **Xóa.** Đưa vào thùng rác hoặc khôi phục chỉ đổi cờ. Sau xác nhận, `save(meta, null)` chỉ chấp nhận tệp đã ở thùng rác và xóa đồng thời ba bản ghi của tệp. Xóa thư mục chuyển các tệp trực thuộc về gốc, tăng `rev` của từng tệp và giữ nguyên cờ thùng rác.
- **Dung lượng.** Hạn mức do trình duyệt quyết định. Tệp nhập có thể chiếm chỗ cho cả bản gốc, nội dung đã chuyển và ảnh. Khi hết chỗ, tải bản sao đang sửa trước khi đóng. Việc ẩn hoặc đóng thẻ đột ngột không bảo đảm kịp ghi. Xem thêm [an toàn dữ liệu](SECURITY.md).

## 3. Bản làm việc

### Docs

[document.js](../../dist/office/document.js) định nghĩa cây `schema: 1`. Ví dụ JSON có thể nhập qua mục Mở từ thiết bị.

```json
{
  "schema": 1,
  "page": {
    "paper": "A4",
    "landscape": false,
    "margin": 20,
    "header": "Quanh Lab",
    "footer": "",
    "numbers": true
  },
  "blocks": [
    {"tag": "h1", "kids": ["Con lắc đơn"]},
    {"tag": "p", "kids": ["Chu kì đo được ", {"tag": "math", "tex": "T=\\frac{\\Delta t}{2}"}]}
  ]
}
```

- Khổ A4, A5 hoặc Letter. Lề chung tính bằng mm, số nguyên 8–40. Đầu và chân trang mỗi phần tối đa 240 ký tự. `numbers` điều khiển đánh số trang khi xuất DOCX.
- Mỗi phần tử của `blocks` hoặc `kids` là chuỗi hoặc nút. Nút định dạng có `tag`, `kids` và `style` tùy chọn. Cho phép đoạn, tiêu đề h1–h3, định dạng chữ, danh sách, trích dẫn, bảng, xuống dòng và ngắt trang `hr`. Thuộc tính kiểu được lọc, gồm phông, cỡ, màu, căn lề, khoảng cách và một số định dạng chữ.
- Nút liên kết `{tag:"a",label,href}` chỉ nhận URL HTTPS không kèm thông tin đăng nhập. Mỗi nhãn và URL tối đa 2.048 ký tự. Khi xuất DOCX, tối đa 500 liên kết được ghi thành quan hệ `rIdLinkN` với `TargetMode="External"`.
- Nút toán `{tag:"math",tex}` chứa mã LaTeX. Nút ảnh `{tag:"img",src,w,h}` chứa dữ liệu PNG/JPEG base64 và kích thước hiển thị nguyên từ 1 đến 2.400 px. Khi chèn từ trình soạn thảo, ảnh được vẽ lại với cạnh dài tối đa 1.800 px.
- Khi chuẩn hóa cây, mỗi tài liệu tối đa 25.000 nút kể cả chuỗi, độ sâu tính từ 0 nhỏ hơn 40, 200.000 ký tự văn bản, 2.000 ô bảng, 200 công thức và 2.048 ký tự mỗi công thức. Các giới hạn ký tự dựa trên độ dài chuỗi JavaScript. Nhập hoặc xuất có thể bị từ chối nếu bản đang soạn vượt giới hạn.

### Sheets, Slides, ảnh và PDF

| Loại | Cấu trúc | Ý nghĩa |
| --- | --- | --- |
| `xlsx` | `{rows: string[][]}` | Trang tính đầu, tối đa 500 hàng × 52 cột, 4.096 ký tự/ô. Ô trống là `""`. Bảng giữ khoảng trống giữa các ô có dữ liệu. Tổng cột tính khi hiển thị, không thêm công thức |
| `pptx` | `{slides: [{title, body}], theme?}` | Chủ đề tùy chọn `sunrise`, `lagoon`, `orbit` hoặc `paper`. Có 1–80 trang theo thứ tự trình chiếu, tiêu đề 250 và nội dung 4.000 ký tự mỗi trang |
| `image` | `{blob, rotation, width, height}` | `blob` chứa ảnh nhập. Xoay theo bước 90°, kích thước tính bằng px, ban đầu 0 nghĩa là dùng kích thước ảnh gốc |
| `pdf` | `{notes: string}` | Ghi chú riêng tối đa 200.000 ký tự. Tệp PDF nằm ở `sources`, giữ nguyên byte |

Giới hạn tổng cho mỗi bảng tính hoặc bài trình chiếu là 200.000 ký tự. Xem [editors.js](../../dist/office/editors.js) và [ooxml.js](../../dist/office/ooxml.js).

### Exam

[exam.js](../../dist/office/exam.js) bắt đầu với `{questions: []}`. Khi mở, trình soạn bổ sung tên đề `name`, thời lượng `duration` (1–300 phút, mặc định 45), tổng điểm `points` (1–100, mặc định 10), `shuffleQuestions` và `shuffleChoices` (mặc định bật). Tên đề độc lập với tên tệp.

Mỗi đề chứa tối đa 60 câu. Mỗi câu có `id`, `subject`, `topic`, `level` từ 0 đến 3, `prompt`, bốn `choices` dạng `{id,text}`, `answer` là ID phương án đúng hoặc `null` khi soạn dở và `explanation`. Việc đảo phương án dùng ID để xác định lại chữ cái đúng. Khi tạo đề, ứng dụng lưu hai tài liệu Docs riêng cùng mã đề. Hai lần tạo là hai giao dịch. Nếu thiếu một bản, tạo lại cả cặp và kiểm tra mã trước khi dùng.

## 4. Định dạng nhập và xuất

Giới hạn tệp nhập là 16 MiB và không chấp nhận tệp rỗng. Hệ thống giữ bản gốc để tải lại. Khi cần giữ đầy đủ dữ liệu của tệp ngoài, nên tải cả bản gốc và bản chỉnh sửa.

| Tệp vào | Dữ liệu nhập | Tệp ra |
| --- | --- | --- |
| DOCX | Khôi phục bản chỉnh sửa Quanh Docs khi có bản nhúng hợp lệ. Với DOCX bên ngoài, đọc đoạn, một số kiểu chữ, bảng đơn giản và một phần OMML trong thân bài | DOCX tạo mới, JSON Quanh Docs, TXT, HTML hoặc hộp thoại in để lưu PDF nếu thiết bị hỗ trợ |
| TXT, HTML, JSON | TXT và HTML dùng UTF-8 tối đa 1 MiB. HTML chỉ trích chữ. JSON nhận cây Docs phiên bản 1 | Như Docs |
| XLSX | Chuỗi và giá trị đã lưu của trang đầu. Công thức thiếu kết quả lưu sẵn có thể thành ô trống | XLSX một trang, giá trị đều là chữ, kể cả chuỗi bắt đầu bằng `=` |
| PPTX | Chữ trong các hình và bảng được hỗ trợ. Nếu thiếu khung tiêu đề, dùng khối chữ đầu tiên làm tiêu đề | PPTX bố cục chữ đơn giản với màu nền và chữ theo chủ đề đã chọn |
| PNG, JPEG, WebP | Dữ liệu ảnh và thao tác chỉnh kích thước, xoay | PNG |
| PDF | PDF.js cục bộ, text layer, trang ảnh và ghi chú riêng. Có thể tạo Docs theo chữ hoặc ảnh trang | TXT ghi chú, PDF gốc, Docs, PNG crop |
| EPUB | Spine XHTML/XML, chữ, bảng và công thức cơ bản. Giữ gói gốc | Docs theo chương, gói EPUB gốc |
| DOC/XLS/PPT | CFB/OLE bounded, Word main story, BIFF8 cached values và PowerPoint text/order | Docs/Sheets/Slides đơn giản và tệp gốc |
| TXT/CSV/TSV/Markdown/TeX/MathML/RTF/ODF/FODF/ảnh/JSON | Bộ đọc cục bộ theo loại, không chạy mã và giữ tệp gốc | Docs/Sheets/Slides/Image theo loại |
| JSON Docs/Exam | Khôi phục cây Docs hoặc đề Exam có `questions`, giữ ID đáp án và cảnh báo nếu có lời giải | JSON sao lưu Docs hoặc JSON Exam kèm đáp án, cùng hai tài liệu Docs tách đề/đáp án |

**Bản nhúng DOCX.** Khi xuất, `forWord` tạo WordprocessingML từ cây đã chuẩn hóa, chuyển công thức tương thích sang OMML và báo trước nếu phải dùng mã LaTeX. Ảnh được tách vào `word/media/imageN.png` hoặc `.jpeg`. Nút ảnh trong bản nhúng thay `src` bằng chỉ số `idx` từ 0. Nếu JSON này không quá 1 MiB UTF-8, nó được mã hóa thành văn bản trong `customXml/item1.xml` với không gian tên `urn:quanhlab:office:1`. Đây là bản nội dung có thể chỉnh sửa, không chứa lịch sử thao tác. Khi chia sẻ DOCX, người nhận có thể đọc cả phần này.

[archive-worker.js](../../dist/office/archive-worker.js) so CRC của XML thân bài, đầu trang, chân trang, quan hệ của thân bài và ảnh. Thiếu bản nhúng hoặc sai tổng kiểm tra thì đọc lại các phần tử được hỗ trợ trong thân bài bằng [word-import.js](../../dist/office/word-import.js). Thay đổi ở các phần khác của gói có thể không được phát hiện. Nội dung sai cấu trúc, ảnh lỗi hoặc vượt giới hạn có thể khiến việc nhập dừng. Để tiếp tục sửa trong Docs, nên lưu thêm JSON có ảnh ngay trong cây. Quá trình tái tạo DOCX, XLSX, PPTX không bảo toàn toàn bộ định dạng Office gốc.

## 5. Trao đổi số liệu thí nghiệm · `quanh.measurements/1`

Office nhận JSON có schema `quanh.measurements/1` và hai schema phiên cũ `quanh.practice.v1`, `thpt.session.v1` qua **Mở từ thiết bị**. Bộ chuyển đổi chỉ tạo một bản Sheets mới, giữ tệp JSON gốc riêng, không thay đổi ID thí nghiệm, bản ghi cũ hay dữ liệu IndexedDB hiện tại. Khi nhập, Office hiển thị số dòng, loại nguồn và đơn vị. Điều kiện, trạng thái thiết bị và phép tính chi tiết vẫn nằm trong JSON gốc, còn Sheets nhận bảng giá trị để lọc, thống kê và xuất.

### Ví dụ con lắc đơn

Ba hàng dưới đây lấy từ `pendulumModel.measure` trong [pendulum-lab-model.js](../../dist/l3/pendulum-lab-model.js) khi `mode="single"`, `step=5`, `phase="done"`, `a1=5`, `m1=150`, `gate=0` và `L1` lần lượt bằng 40, 60, 80 cm. Đây là **số liệu mô phỏng**. ID bộ dữ liệu và các ID lượt đo chỉ minh họa. Bảng chỉ chọn ba cột. Khối lượng, góc thả và vị trí cổng được giữ trong điều kiện chung.

```json
{
  "schema": "quanh.measurements/1",
  "datasetId": "pendulum-example-01",
  "source": {
    "type": "simulation",
    "labId": "pendulum",
    "mode": "single",
    "model": "pendulum-lab-model.js",
    "revision": null
  },
  "conditions": {
    "massKg": {"value": "0.150", "unit": "kg"},
    "launchDeg": {"value": "5", "unit": "°"},
    "gateDeg": {"value": "0", "unit": "°"},
    "gravity": {"value": "9.81", "unit": "m/s²"},
    "timedCycles": {"value": "2", "unit": "1"}
  },
  "columns": [
    {"key": "lengthM", "label": "Chiều dài", "unit": "m", "role": "set", "step": "0.01"},
    {"key": "durationS", "label": "Thời gian hai chu kì", "unit": "s", "role": "measured", "step": "0.001"},
    {"key": "periodS", "label": "Chu kì", "unit": "s", "role": "derived", "step": "0.0005"}
  ],
  "rows": [
    {"id": "r1", "recordedAt": null, "values": {"lengthM": "0.40", "durationS": "2.539", "periodS": "1.2695"}},
    {"id": "r2", "recordedAt": null, "values": {"lengthM": "0.60", "durationS": "3.109", "periodS": "1.5545"}},
    {"id": "r3", "recordedAt": null, "values": {"lengthM": "0.80", "durationS": "3.590", "periodS": "1.7950"}}
  ],
  "derivations": [
    {"output": "periodS", "operation": "divide", "inputs": ["durationS", "timedCycles"]}
  ]
}
```

### Quy tắc của bộ chuyển đổi

1. **Nguồn.** Một bộ chỉ có một `source.type`, nhận `simulation`, `experiment` (thiết bị thực) hoặc `unknown`. Tệp nhập thủ công thiếu bằng chứng được xếp `unknown`. Lưu phiên bản mô hình hoặc thông tin thiết bị khi có. Không giả định giá trị thiếu, thời gian hay danh tính người đo. Mỗi hàng có ID duy nhất, thời gian UTC dạng ISO 8601 hoặc `null`. Giữ riêng các lần lặp dù giá trị trùng.
2. **Đại lượng.** Mỗi khóa cột là duy nhất, cố định qua các ngôn ngữ. `label` để hiển thị, `unit` bắt buộc, đại lượng không thứ nguyên dùng `"1"`. Giá trị là chuỗi số thập phân hữu hạn dùng dấu chấm để giữ số chữ số có nghĩa hoặc `null` khi thiếu. `step` là bước đặt hoặc độ phân giải. Độ không đảm bảo đo cần trường riêng kèm đơn vị và phương pháp ước tính, không suy trực tiếp từ chữ số hiển thị.
3. **Điều kiện.** Chỉ đưa đại lượng giống nhau ở tất cả lượt đo vào `conditions`. Nếu khác nhau, đưa thành cột cho từng hàng hoặc chia bộ. Kiểm tra lượt đo theo `validateReading` của mô hình tương ứng nếu có đủ trạng thái gốc. Bản ghi cũ thiếu điều kiện vẫn có thể trình bày, nhưng không tự động gộp hồi quy. Tham khảo cách nhóm trong [data-session-v72.js](../../dist/data-session-v72.js).
4. **Tính toán.** Chỉ chạy phép biến đổi được lập trình trước, kiểm tra tên đầu vào, đơn vị, mẫu số và chu trình phụ thuộc. Không đánh giá mã hoặc công thức lấy từ tệp. Khi sửa số liệu, tạo bản dẫn xuất có ID mới, liên kết `datasetId` và ID hàng nguồn. Không sửa sổ thí nghiệm gốc.
5. **Phân tích.** Với con lắc đơn, từ ba lần qua cổng cùng chiều lấy khoảng thời gian hai chu kì rồi chia hai. Dùng `T²` theo `L` khi điều kiện kiểm soát tương thích. Trong gần đúng góc nhỏ, nếu hệ số góc là `a` theo s²/m thì `g ≈ 4π²/a`. Cần nêu rõ cách hồi quy, hệ số chặn, số điểm, phạm vi góc và sai số nếu có cơ sở. Mô hình hiện tại có tính đến biên độ. Chế độ con lắc kép trả `periodS = null`, không đưa các hàng này vào phép tính trên.
6. **Chuyển sang Office.** Khi nhập, hiển thị nguồn, các đơn vị, số dòng và phần chỉ giữ trong bản gốc. Từ chối phiên bản chưa hiểu hoặc dữ liệu vượt giới hạn đích, không tự cắt hàng. Office hiện tạo bản Sheets mới và giữ tệp JSON gốc. Đồ thị, báo cáo và bài trình chiếu trong tương lai phải ghi loại nguồn, ID bộ, đơn vị trục và các bước biến đổi. Chưa gửi tài liệu hay số đo đi khỏi thiết bị.
