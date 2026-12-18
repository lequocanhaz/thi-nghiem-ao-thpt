# Quanh Lab Office · Khảo sát công nghệ

Ngày đối chiếu 17/12/2026 · Nhánh `feature/quanh-office-v1` · Trần phát sinh 0 VNĐ/tháng.

## Quyết định

Dùng trang tĩnh `/office/`, JavaScript của dự án, API trình duyệt và KaTeX đang có. Lưu bản gốc và bản làm việc trên máy. Đọc, tạo tệp có giới hạn. Không gửi tệp lên máy chủ để đổi định dạng. Ưu tiên bảo toàn công thức có thể sửa và cảnh báo phần không hỗ trợ. Xem [chi phí, hạn mức và phương án khi vượt ngưỡng](COST_ANALYSIS.md).

| Tiêu chí | Bộ Office chạy trên máy chủ | Công cụ giáo dục chạy tại máy |
|---|---|---|
| Khớp hạ tầng | Cần tiến trình lâu dài, lưu trữ, kết nối dịch vụ tài liệu và vận hành riêng. GitHub Pages chỉ phục vụ nội dung tĩnh. | Phục vụ từ thư mục `dist/office` trong [workflow hiện có](../../.github/workflows/pages.yml). |
| Chức năng | Dàn trang và cộng tác phong phú hơn. Chất lượng nhập, xuất công thức vẫn cần đối chiếu. | Giao diện và mô hình dữ liệu chủ động theo bài học. Đánh đổi về độ trung thực OOXML, cộng tác và khả năng xử lý tài liệu lớn. |
| Chi phí và dữ liệu | Có bản mã nguồn mở nhưng vẫn cần máy, cập nhật, chống lạm dụng, sao lưu và kiểm soát quyền. Chưa có tài nguyên miễn phí được xác nhận. | 0 VNĐ phí mới trong phạm vi tĩnh. CPU, RAM, dung lượng do thiết bị cung cấp. Người dùng cần xuất bản sao. |

## Kiểm kê 23 phương án

Số đo là **byte gốc / byte gzip** của tệp phát hành ghi trong từng dòng, chưa cộng các tệp phụ trừ khi nêu rõ. Gzip dùng `node:zlib.gzipSync` mức 9. Tệp ESM chưa thu gọn có thể nhỏ đi sau khi đóng gói, ngược lại phụ thuộc ngoài có thể làm tổng tăng. Đây là số liệu so sánh đầu vào, không dự báo toàn bộ dung lượng tải trên mạng. Các phiên bản là mốc khảo sát, không có lệnh cài đặt hay tự cập nhật.

Trong cột chi phí, **0 tại máy** nghĩa là không có phí bắt buộc theo lượt cho phần được nêu khi thực thi trong trình duyệt và tự phục vụ tài sản tĩnh trong hạn mức. Cần đánh giá lại giấy phép các phụ thuộc, tài sản và dịch vụ đi kèm trước khi chọn thêm thư viện. Chỉ những dòng đánh dấu **Dùng** mới thuộc kiến trúc Office lần này.

### Bộ công cụ và trình soạn thảo

| # | Công nghệ, phiên bản, nguồn | Giấy phép và kích thước | Tương thích, giới hạn và chi phí |
|---|---|---|---|
| 1 | [ONLYOFFICE Docs Community 10.0.0](https://github.com/ONLYOFFICE/DocumentServer/releases) | [AGPL-3.0 và điều kiện bổ sung](https://helpcenter.onlyoffice.com/docs/installation/community/faq). [Ảnh Docker](https://hub.docker.com/v2/repositories/onlyoffice/documentserver/tags/10.0.0) 943 360 187 B. | Loại. Cần dịch vụ riêng. [Hướng dẫn Docker](https://helpcenter.onlyoffice.com/docs/installation/docs-community-install-docker.aspx) nêu 4 GB RAM, 40 GB đĩa và 4 GB swap. Phải xem xét cả nghĩa vụ công bố mã và thương hiệu. Không mua giấy phép. |
| 2 | [Collabora Online, CODE 26.04](https://www.collaboraonline.com/blog/code-26-04-release/) | Lõi [MPL-2.0](https://github.com/CollaboraOnline/online/blob/master/COPYING), thành phần khác cần kiểm riêng. [Ảnh CODE 26.04.6.2.1](https://hub.docker.com/v2/repositories/collabora/code/tags/26.04.6.2.1) 499 225 304 B. | Loại. Bản phát triển, cần máy chủ xử lý, tích hợp lưu trữ WOPI, TLS và bảo trì. Chưa bảo đảm chi phí 0. |
| 3 | [Univer](https://github.com/dream-num/univer) `@univerjs/core` 1.6.3 | Apache-2.0, `lib/es/index.js` 1 056 752 / 234 257 | 0 tại máy với lõi. Cần thêm giao diện và plugin cho bảng tính hoàn chỉnh. Chưa chọn, loại phần Pro cần khóa. |
| 4 | [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview) `@tiptap/core` 3.35.2 | MIT, `dist/index.js` 305 197 / 71 478 | 0 tại máy với lõi dựa trên ProseMirror. Cần thêm mô hình, giao diện và extension. Không dùng dịch vụ hoặc extension tính phí. |
| 5 | [Lexical](https://lexical.dev/docs/intro) 0.54.0 | MIT, `dist/Lexical.prod.js` 234 491 / 73 676 | 0 tại máy. Lõi độc lập framework. Cần tự xây nút công thức, bảng, thao tác dán và ánh xạ Word. Ứng viên nếu phải thay trình soạn thảo. |
| 6 | [ProseMirror](https://github.com/ProseMirror/prosemirror-model) `prosemirror-model` 1.25.13 | MIT, `dist/index.js` 125 435 / 29 997 | 0 tại máy. Mô hình có lược đồ phù hợp tài liệu cấu trúc. Chưa bao gồm view, state, history hoặc bộ chuyển đổi DOCX. |

### Toán và vật lí

| # | Công nghệ, phiên bản, nguồn | Giấy phép và kích thước | Tương thích, giới hạn và chi phí |
|---|---|---|---|
| 7 | [MathLive](https://mathlive.io/mathfield/guides/getting-started/) 0.111.4 | MIT, `mathlive.min.mjs` 846 701 / 228 855 | 0 tại máy. Web component nhập công thức có bàn phím ảo. Xem xét khi cần soạn trực quan trên điện thoại. Phải tự phục vụ và kiểm giấy phép phông, âm thanh. |
| 8 | [KaTeX](https://katex.org/docs/options.html) 0.16.45 | MIT, `dist/katex.min.js` 270 325 / 75 221 và `dist/katex.min.css` 23 804 / 3 468. WOFF2 thêm 259 792 B, OFL-1.1. | **Dùng**, 0 tại máy. Tạo HTML và MathML từ LaTeX. Không đảm nhiệm soạn thảo hay chuyển đổi Word. Khóa `trust:false`, giới hạn macro và kích thước theo [hướng dẫn an toàn](https://katex.org/docs/security.html). |
| 9 | [OMML](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.math.officemath?view=openxml-3.0.1), [ECMA-376](https://ecma-international.org/publications-and-standards/standards/ecma-376/) phần 1 ấn bản 5 năm 2016, phần 2 ấn bản 5 năm 2021 | Chuẩn XML và đóng gói OOXML. Không có gói thư viện, 0 B phụ thuộc. | **Dùng**, 0 tại máy. Ghi các cấu trúc hỗ trợ dưới dạng `m:oMath` để Word có thể sửa. Không đòi hỏi .NET SDK. Cần kiểm thử trực tiếp trong Word trước khi khẳng định tương thích. |
| 10 | [MathML 3.0, ấn bản 2](https://www.w3.org/TR/MathML3/) và [MathML Core](https://www.w3.org/TR/mathml-core/) | Chuẩn W3C, 0 B phụ thuộc riêng. | **Dùng**, 0 tại máy. Làm cầu nối từ cây do KaTeX tạo sang tập con OMML. Khác biệt về phông, trình duyệt và ngữ nghĩa có thể làm mất bố cục. Không thực thi XML tùy ý của người dùng. |

### PDF, OCR và trao đổi tài liệu

PDF.js `6.5.438` đã được ghim và đóng gói cục bộ trong `dist/vendor/pdfjs/`. Các chức năng đang bật gồm đọc trang, text layer, tìm kiếm, xoay, crop, tách/ghép và chuyển PDF sang Docs bằng chữ hoặc ảnh trang. Tesseract.js và PaddleOCR vẫn chỉ là lựa chọn nghiên cứu, chưa được tải hoặc chạy. EPUB, ODF và Office cũ dùng bộ đọc giới hạn tự viết để giữ phạm vi tải và kiểm soát dữ liệu.

| # | Công nghệ, phiên bản, nguồn | Giấy phép và kích thước | Tương thích, giới hạn và chi phí |
|---|---|---|---|
| 11 | [PDF.js](https://mozilla.github.io/pdf.js/getting_started/) `pdfjs-dist` 6.5.438 | Apache-2.0, `build/pdf.min.mjs` 474 284 / 136 672 và `build/pdf.worker.min.mjs` 1 271 915 / 379 243 | 0 tại máy. Đọc lớp văn bản và vẽ trang bằng worker đúng phiên bản. Cần xem thêm CMap, phông, WASM và bản cho trình duyệt cũ. Dự phòng cho xem từng trang và trích xuất. |
| 12 | [pdf-lib](https://pdf-lib.js.org/) 1.17.1 | MIT, `dist/pdf-lib.min.js` 525 099 / 206 363 | 0 tại máy. Ghép, tách và xoay trang. Cần xử lý phông nhúng cho tiếng Việt, bộ nhớ khi sao chép tài liệu và chữ ký số. Không tự nhận dạng chữ. |
| 13 | [Tesseract.js](https://github.com/naptha/tesseract.js/blob/master/docs/faq.md) 7.0.0 | Apache-2.0, `dist/tesseract.min.js` 62 961 / 10 489 và `dist/worker.min.js` 111 307 / 33 805 | 0 tại máy nếu tự phục vụ WASM và dữ liệu ngôn ngữ đã kiểm giấy phép. Chưa cộng hai phần này. Cần ảnh từng trang, giới hạn RAM và soát lại công thức sau OCR. |
| 14 | [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) [3.8.0](https://pypi.org/project/paddleocr/3.8.0/) | Apache-2.0, wheel Python 147 595 B, chưa tính máy suy luận và trọng số. | Không tích hợp gói Python vào trình duyệt. Tự chạy trên máy riêng tốn tài nguyên và công bảo trì. Muốn chạy trong trình duyệt phải đánh giá độc lập từng mô hình, định dạng và runtime. |
| 15 | [Docx.js](https://docx.js.org/) `docx` 9.17.0 | MIT, `dist/index.mjs` 1 056 102 / 237 397 | 0 tại máy. Ứng viên tạo Word phức tạp hơn, có cấu trúc toán. Cần ánh xạ mô hình soạn thảo và đánh giá lại size sau đóng gói. |
| 16 | [Mammoth.js](https://github.com/mwilliamson/mammoth.js) 1.13.1 | BSD-2-Clause, `mammoth.browser.min.js` 405 200 / 101 083 | 0 tại máy. Ưu tiên ngữ nghĩa DOCX sang HTML. Đầu ra cần lọc nội dung không tin cậy. Không bảo toàn chính xác dàn trang. |
| 17 | [SheetJS CE](https://docs.sheetjs.com/docs/getting-started/installation/nodejs/) 0.20.3 | [Apache-2.0](https://cdn.sheetjs.com/xlsx-0.20.3/package/LICENSE), [xlsx.full.min.js](https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js) 951 904 / 335 014 | 0 tại máy cho CE. Hữu ích khi cần thêm định dạng. Bản npm `xlsx` 0.18.5 khác bản phân phối chính thức được đo. Không dựa vào Pro hoặc coi đọc công thức là tính lại ô. |
| 18 | [ExcelJS](https://github.com/exceljs/exceljs) 4.4.0 | MIT, `dist/exceljs.min.js` 947 702 / 256 134 | 0 tại máy. Có định dạng XLSX, bản trình duyệt dùng mô hình trong bộ nhớ. Không có streaming như Node, tệp lớn tăng RAM. |
| 19 | [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) 4.0.1 | MIT, `dist/pptxgen.bundle.js` 460 889 / 157 726 | 0 tại máy. Dùng để tạo slide có hình và đồ thị khi cần. Phải có đường nhập PPTX riêng. |

### Hình vẽ, cộng tác và lưu trữ

| # | Công nghệ, phiên bản, nguồn | Giấy phép và kích thước | Tương thích, giới hạn và chi phí |
|---|---|---|---|
| 20 | [Konva.js](https://konvajs.org/docs/overview.html) 10.14.0 | MIT, `konva.min.js` 197 225 / 59 694 | 0 tại máy. Canvas nhiều lớp, cảm ứng và biến đổi hình. Mỗi lớp tăng bộ nhớ. Cần thêm điều khiển bàn phím và mô tả hình. |
| 21 | [Fabric.js](https://fabricjs.com/docs/getting-started/installing/) 7.4.0 | MIT, `dist/index.min.mjs` 298 818 / 91 862 | 0 tại máy. Tốt cho chọn, sửa đối tượng và trao đổi SVG. Cần lọc SVG và URL ngoài. Chỉ xem xét một thư viện vẽ sau khi đo nhu cầu. |
| 22 | [Yjs](https://docs.yjs.dev/) 13.6.33 | MIT, `dist/yjs.mjs` 300 059 / 62 729 | 0 tại máy cho thuật toán CRDT. Đồng bộ nhiều người cần phương tiện truyền, phân quyền, lưu trạng thái và chống lạm dụng. Chưa có ngân sách cho dịch vụ ấy. |
| 23 | [IndexedDB 2.0](https://www.w3.org/TR/IndexedDB-2/) và [bản dự thảo 3.0](https://www.w3.org/TR/IndexedDB-3/) | API trình duyệt, 0 B thư viện. | **Dùng**, 0 tại máy. Lưu Blob và dữ liệu cấu trúc theo origin trong giao dịch. Có thể bị xóa, hết dung lượng hoặc bị trình duyệt chặn. Không yêu cầu riêng các tính năng thử nghiệm 3.0. |

## Cách kiểm tra lại số liệu và giấy phép

1. Với mỗi gói npm lấy `https://registry.npmjs.org/<tên-gói>/<phiên-bản>`, kiểm tra `license`, tải `dist.tarball` và đối chiếu SHA-512 với `dist.integrity`. Đọc tệp giấy phép trong gói. Đo đúng tệp dưới `package/` như trong bảng với `bytes.length` và `gzipSync(bytes, {level: 9}).length` của Node.js. Không thực thi mã của gói. SheetJS CE dùng tệp trên CDN của dự án chỉ để khảo sát. Cộng kích thước toàn bộ tệp `.woff2` trong `katex/dist/fonts` riêng.
2. Với phần mềm máy chủ dùng trường `full_size` trên Docker Hub theo tag. Với PaddleOCR dùng `size` của wheel trong [siêu dữ liệu PyPI](https://pypi.org/pypi/paddleocr/3.8.0/json). Hai loại này không phải bundle JavaScript. Chưa tải hoặc chạy máy chủ, mô hình OCR hay dịch vụ ngoài.
3. Kiểm tra [khóa phiên bản](../../package-lock.json) và mã thực sự nạp từ `dist/office`. Phiên bản này dùng lại KaTeX 0.16.45. Để tái tạo [thông báo bản quyền](../../dist/office/THIRD_PARTY_NOTICES.txt), lấy `node_modules/katex/LICENSE` cho mã nguồn và bảng `name` của 20 tệp TTF trong `node_modules/katex/dist/fonts`. Đọc bản ghi Windows `nameID=13` theo UTF-16BE, giữ 12 thông báo tên phông dành riêng duy nhất cùng tác giả. Đính kèm [SIL OFL 1.1](https://openfontlicense.org/open-font-license-official-text/) nguyên văn từ dòng phân cách trước tiêu đề giấy phép trong [bản lưu của dự án](../../dist/fonts/INTER-LICENSE.txt). Giữ thông báo khi phân phối lại JS, CSS và phông.
4. Trước khi đổi phiên bản hoặc thêm thư viện, kiểm tiếp phụ thuộc bắc cầu, phông, dữ liệu, giấy phép từng mô hình và điều khoản dịch vụ. Kiểm thử không mạng, đo tổng tài nguyên trên trình duyệt đích rồi mới xem xét tích hợp. Không suy ra giấy phép toàn bộ dự án từ giấy phép của một gói.
