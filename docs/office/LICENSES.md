# Giấy phép và nguồn tài sản

Không thêm phụ thuộc npm mới, gói thương mại, mô hình từ dịch vụ bên ngoài hay khóa kích hoạt cho Office. Xem [bảng khảo sát 23 công nghệ](TECHNOLOGY_RESEARCH.md) để phân biệt những công nghệ chỉ được nghiên cứu.

| Thành phần dùng thực tế | Giấy phép và cách xử lý |
|---|---|
| KaTeX 0.16.45, JavaScript và CSS | MIT. Phiên bản ghim trong [package.json](../../package.json) và [khóa dự án](../../package-lock.json). Bản sao cục bộ phải khớp bản đã khóa. |
| Bộ phông KaTeX | SIL Open Font License 1.1. Giữ nguyên tệp và tên dành riêng. Ghi nguồn, thông báo và toàn văn trong [THIRD_PARTY_NOTICES.txt](../../dist/office/THIRD_PARTY_NOTICES.txt). |
| Biểu trưng Quanh Lab | Tài sản [có sẵn của dự án](../../dist/brand/quanh-mark.svg). Không cấp lại quyền phân phối độc lập. |
| Phông giao diện | Dùng lại [Manrope](../../dist/fonts/MANROPE-LICENSE.txt) và chữ thương hiệu từ [Inter](../../dist/fonts/INTER-LICENSE.txt) của Quanh Lab, cùng giấy phép SIL OFL 1.1. Phông và giấy phép đều có trong bộ đệm ngoại tuyến. |
| Chuyển động và phản hồi | [Lucian UX/UI Prompt](https://lucianlabs.dev/uxui-prompt/) của Seokwoooo, mục 046, 048, 219, 308 và 435. Viền thẻ tham khảo [Meng To](https://github.com/MengTo/skills). Giấy phép MIT và thông báo tác giả nằm trong [THIRD_PARTY_NOTICES.txt](../../dist/office/THIRD_PARTY_NOTICES.txt). Mã ứng dụng chạy cục bộ, không gọi các trang mẫu. |
| Phông soạn thảo | Tên phông hệ thống và tên phông trong Word. Không đóng gói Times New Roman, Arial, Calibri hoặc phông thương mại mới. |
| IndexedDB, canvas, Web Workers, Compression Streams, in và hiển thị PDF | API của thiết bị. Không phân phối phần mềm Office hay trình xem kèm theo. |
| Lược đồ OOXML, MathML, OMML | Mã đọc ghi do dự án triển khai. Không sao chép SDK Office hay tệp chuyển đổi của Microsoft. |
| Công cụ kiểm tra | Dùng môi trường sẵn có. Node và esbuild theo dự án, Playwright Python (Apache-2.0), python-docx, openpyxl và python-pptx (MIT) chỉ đọc mẫu kiểm thử. Word có sẵn trên máy chỉ dùng đối chiếu, không phải điều kiện sử dụng. |

`npm run office:prepare` kiểm tra phiên bản và MIT trước khi sao chép tệp cục bộ. `npm run check:office` kiểm tra JS, CSS, thông báo và danh sách tài sản. Không đưa thư mục sinh `dist/vendor/katex/` vào Git. Nếu nâng phiên bản, kiểm lại toàn bộ giấy phép và thông báo phông, đo dung lượng, chạy kiểm thử và đổi phiên bản bộ nhớ đệm. Không suy diễn giấy phép của mã chủ từ giấy phép thư viện.
