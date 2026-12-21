# Bàn giao Quanh Lab sang Codex

Ngày bàn giao: 19/10/2026. Chủ dự án: Lê Quốc Anh. Giao tiếp bằng tiếng Việt.

## Năm bàn điện từ và quang học v193

- Bàn 3D chính cho `bridge`, `induction`, `solenoid`, `young`, `prism`. Xem [thiết bị, phương pháp đo, bộ kiểm tra và giới hạn](docs/PRECISION_LABS_V193.md).
- Bài cảm ứng dùng sổ tay riêng cho nam châm rơi. Giữ nguyên chức năng tải dữ liệu mô hình khung quay cũ. Không xóa các mô hình gốc được dùng để xác thực dữ liệu.
- Ảnh xem trước nằm trong `dist/previews/v193/`. Lệnh kiểm tra cục bộ là `npm run check -- bridge induction solenoid young prism`.

## Đường vòng nghiêng lí tưởng v184

- Thẻ công khai v184 đã được kiểm tra ảnh xem trước, tìm kiếm không dấu và route 3D.


- Bài `#lab/banked_turn` mở bàn đường vòng nghiêng 3D theo bộ đường vòng không ma sát có lan can, vạch làn, xe thí nghiệm, gia tốc kế và bảng đo góc nghiêng. Đối chiếu [Vernier Dynamics Cart](https://www.vernier.com/product/dynamics-cart/) và quan hệ lực hướng tâm trong tài liệu OpenStax về chuyển động tròn đều.
- Lắp theo thứ tự đường vòng, xe rồi gia tốc kế. Chạm **Chỉnh điểm không**, chọn tốc độ thử bằng thanh trượt hoặc ô số rồi **Thả xe**. Chỉ ghi khi gia tốc dọc mặt đường có độ lớn không quá 0,015 m/s². Bảng hiển thị `v₀=√(rg tan θ)`, gia tốc dọc dốc, gia tốc hướng tâm và số chỉ N/mg.
- Giữ ID, khóa phiên, cột số đo và dữ liệu cũ. Bổ sung bàn tâm quay, mặt đường phân dải, lan can, cọc đỡ, xe có bánh, gia tốc kế `a ↔`, bảng góc/bán kính và thanh chọn tốc độ. Bảng điều khiển chỉ dẫn từng bước lắp, đánh dấu bộ phận đã đặt và giữ nút nhanh/chậm theo tốc độ thiết kế. Cache-busting mô-đun 3D, runner và view được đồng bộ. Test riêng `checks/browser-banked-turn-v184.py` đạt 1366, 390 và 320 px với Chrome cảm ứng mô phỏng. Test đa bài v110 còn selector 2D cũ nên không dùng làm bằng chứng phát hành cho bàn 3D này. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thật.

- Thẻ công khai có ảnh lấy từ khung hình WebGL 3840 × 2160. Tìm “duong vong nghien” để mở bài. Thư viện v184 gồm 127 bài (43 lớp 10, 61 lớp 11, 23 lớp 12).

## Bàn rơi có lực cản tuyến tính v183

- Bài `#lab/drag_fall` mở bàn rơi có lực cản tuyến tính 3D theo mô hình tháp rơi với cuộn nhả điện từ, thanh cảm biến tốc độ có vạch chia, quả rơi và bộ thu dữ liệu. Đối chiếu [Vernier Photogate](https://www.vernier.com/product/photogate/) và [OpenStax Drag Forces](https://openstax.org/books/college-physics-2e/pages/5-2-drag-forces).
- Chạm lần lượt quả rơi, phanh/đầu đo và bộ thu, chọn về 0 rồi bắt đầu. Đặt `m`, `b`, `t`; hệ thống tính `v(t)=mg/b(1-e^(-bt/m))`, `v_terminal=mg/b`, hợp lực `mg-bv`. Đợi dừng và ghi số đo. Giữ ID, khóa phiên, các cột số đo và dữ liệu cũ.
- Bổ sung test Node năm ca độc lập và test trình duyệt ở 1366, 390, 320 px với lắp thiết bị bằng cảm ứng, nhả vật, ghi sổ, xuất JSON và tải lại. Hai cỡ nhỏ là Chrome cảm ứng mô phỏng. Chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thật.

## Bàn rơi có lực cản tuyến tính v185

- Bài `#lab/drag_fall` đã có thẻ công khai với ảnh WebGL 3840 × 2160 và ảnh xem trước 640 × 400. Bàn 3D mô phỏng tháp rơi, cuộn nhả điện từ, quả rơi, bộ hãm, thanh cảm biến vận tốc, màn hình số và đồ thị quãng đường.
- Lắp quả rơi, bộ hãm và đầu dò vận tốc bằng kéo/chạm. Đặt mốc rồi thả vật, ghi số đo, xuất JSON và tải lại. Kiểm tra `checks/browser-drag-fall-v182.py` đạt 1366, 390 và 320 px. Ảnh UHD dùng Chrome WebGL với buffer 3840 × 2160. Hai cỡ nhỏ là Chrome cảm ứng mô phỏng, chưa phải nghiệm thu Safari, iPhone, Android hoặc thiết bị thật.
- Thư viện công khai v185 gồm 128 bài (44 lớp 10, 61 lớp 11, 23 lớp 12).

## Vòng tròn đứng v186

- Bài #lab/vertical_circle được nâng cấp theo PASCO ME-8088 và bộ quả cầu-dây của University of Colorado. Bàn có giá thép, puli, dây, quả nặng, cảm biến lực, thang bán kính, thang lực, thanh tốc độ, màn hình số và phòng thí nghiệm xung quanh.
- Test riêng checks/browser-vertical-circle-v186.py đạt 1366, 390 và 320 px với lắp chạm/kéo, trạng thái dây căng/chùng, JSON và tải lại. UHD WebGL 3840 × 2160 đạt. Hai cỡ nhỏ là Chrome cảm ứng mô phỏng, chưa phải Safari, iPhone, Android hoặc thiết bị thật.
- Thư viện công khai v186 gồm 129 bài (45 lớp 10, 61 lớp 11, 23 lớp 12).

## Máy ép thủy lực v181

- `#lab/hydraulic_press` mở thẳng máy ép 3D. Tham khảo [thiết bị Eisco PH0215](https://www.eiscolabs.com/products/ph0215) với hai xi lanh trong suốt và đĩa ép. Mô hình dùng dầu, thêm cụm van, cảm biến và màn hình hiển thị quan hệ lực theo tiết diện đã đặt. Các kích thước thân máy và đường kính xi lanh chỉ minh họa.
- Chạm lần lượt pít-tông vào, pít-tông ra, ống dẫn, áp kế, nạp dầu và mở van. Có thể dùng nút theo số hoặc phím cách trên bàn. Chạm tay ép để ép 60 mm, kéo tay ép, dùng thanh trượt hoặc phím mũi tên để chọn hành trình khác. Đợi máy đứng yên, chọn Đọc đồng hồ rồi Ghi số đo. Trả về 0 trước khi đổi thông số. Mốc 0 là trạng thái chưa đặt lực. Khi ép, tải cản tự điều chỉnh để cân bằng lực nâng. Bỏ qua ma sát, chênh cao và độ nén của dầu. Với 4 và 12 cm², 20 N và 60 mm, kiểm tra 50 kPa, 60 N và 20 mm. Tăng tiết diện ra lên 24 cm², kiểm tra 50 kPa, 120 N và 10 mm.
- Giữ ID bài, khóa phiên và tám cột v100. Đọc nguyên số đo cũ. Khi mở thiết lập cũ lắp dở, giữ chuỗi các bộ phận đã nối đúng thứ tự và coi như đã nối ống nếu có cả hai pít-tông. Trả tay ép về 0 nếu chưa đủ bộ hoặc chưa đặt lực.
- Chạy `npm run check -- hydraulic_press`, `node checks/hydraulic-press-practice-v100.mjs` và `python -B checks/browser-pascal-v181.py local CHROME_PATH 1366 390 320`. Thay local bằng https://physicslab.tech để thử bản xuất. Hai cỡ nhỏ dùng Chrome mô phỏng cảm ứng. Đặt LAB_SCREENSHOTS và dùng `--preview` thay dãy chiều rộng để tạo ảnh 3840 × 2160, 1920 × 1080 và WebP 640 × 400.

## Cân bằng đòn bẩy v180

- Bài `#lab/lever` mở thẳng bàn cân 3D. Tham khảo [cân đòn TESCA 32139](https://www.tescaglobal.com/assets/photo/product/file/TESCA-32139.pdf#page=1) và [bài 4 của PASCO ME-9502](https://cdn.pasco.com/product_document/Statics-System-ME-9502.pdf#page=25). Chọn quả cân, chạm móc ở 30, 60, 90 hoặc 120 cm mỗi bên để treo. Chạm lại để thêm quả, kéo đổi móc hoặc chạm quả đang treo để gỡ. Có nút tương ứng cho bàn phím. Cho tối đa 3 quả mỗi móc và 12 quả trên đòn. Khối lượng tùy chỉnh từ 0,2 đến 3 kg theo bước 0,1 kg.
- Dùng mô hình tĩnh, đòn nhẹ và g = 9,81 m/s². Khi tổng moment của các quả bằng 0, đòn được đưa về ngang. Nếu lệch, đòn tựa vào chốt ở ±12°. Chuyển động chỉ minh họa quá trình chuyển trạng thái. Ghi số đo khi đã treo ít nhất một quả và thanh dừng. Tính cánh tay đòn theo phương ngang, trái dương, phải âm. Giữ khóa lưu và sáu cột v94. A, B, C lưu cánh tay đòn của ba quả đầu, mỗi lần đo lưu nguyên danh sách và tính tổng đủ mọi quả. Thử treo bên trái 0,5 kg ở 120 cm và 1 kg ở 60 cm, bên phải 2 kg ở 60 cm. Hai moment là +11,772 và −11,772 N·m.
- Chạy `npm run check -- lever` và `python -B checks/browser-balance-beam-v180.py local CHROME_PATH 1366 390 320`. Thay local bằng https://physicslab.tech để kiểm tra sau khi triển khai. Hai cỡ nhỏ dùng Chrome mô phỏng cảm ứng. Đặt LAB_SCREENSHOTS tới thư mục đầu ra, dùng `--preview` thay các chiều rộng để chụp 3840 × 2160, 1920 × 1080 và ảnh danh mục 640 × 400.

## Moment lực v179

- `#lab/torque_angle` mở bảng tĩnh học 3D. Đối chiếu [bài 6 của PASCO ME-9502](https://cdn.pasco.com/product_document/Statics-System-ME-9502.pdf#page=37). Mô hình dùng đầu đo giữ trục O để thay cho việc cân bằng bằng tải treo. Cảm biến đổi dấu moment giữ để hiển thị độ lớn moment lực kéo. Bỏ qua trọng lượng thanh và ma sát, không mô phỏng thanh quay tự do. Mũi tên cong chỉ chiều tác dụng. Thang khoảng cách là quy đổi mô phỏng. Giữ nguyên ID, sáu cột và số đo v105.
- Chạm theo số, chạm đích cam, kéo tới đích hoặc nhấn Space/Enter để lắp thanh, lực kế rồi đầu đo. Trượt vòng để đổi r từ 0,20 đến 3,00 m, kéo lực kế để đổi góc α từ 0 đến 90° và lực F từ 0 đến 30 N. Chọn chính diện để so sánh d với r. Đường nét đứt nằm trên giá của lực, d vuông góc với đường này. Đồ thị trên đồng hồ giữ F và r cố định. Chọn Đọc cảm biến rồi Ghi số đo trước khi thay đổi thiết lập nếu muốn lưu một điểm. Với r = 1 m, F = 10 N và α = 30° phải có d = 0,500 m và M = 5,000 N·m.
- Chạy `npm run check -- torque_angle` và `python -B checks/browser-moment-v179.py local CHROME_PATH 1366 390 320`. Thay local bằng https://physicslab.tech để xác minh sau triển khai. Dùng LAB_SCREENSHOTS và `--preview` thay dãy chiều rộng để chụp ảnh 3840 × 2160, 1920 × 1080 và WebP 640 × 400. Hai cỡ nhỏ dùng Chrome mô phỏng cảm ứng.

## Tổng hợp hai lực v178

- Đổi riêng bàn `vector_sum` sang nền trắng, bạc và xanh ngọc sáng. Màu cam, xanh da trời, xanh lá và tím giúp phân biệt A, B, C và R. Các nhãn và số trên thước dùng chữ đậm. Đã cập nhật ảnh thư viện `previews/v178/vector_sum.webp`. Giữ quy trình kiểm tra và mô hình v177 bên dưới.

## Tổng hợp hai lực v177

- Bài `#lab/vector_sum` dùng bàn lực tròn 3D dựa trên [bàn lực PASCO](https://www.pasco.com/products/lab-apparatus/mechanics/statics-materials-and-strain/me-9447) và [thí nghiệm của Đại học Andrews](https://www.andrews.edu/~kingman/research/aapt98/forcetable/forcetable.html). Chạm theo số hoặc nhấn Space/Enter để lần lượt lắp vòng tâm, ròng rọc A, ròng rọc B và cảm biến C. Kéo tải treo lên xuống để đổi lực. Kéo B và C quanh vành hoặc dùng các ô số. Góc tính ngược chiều kim đồng hồ từ A. Có thể cân chỉnh thủ công hoặc dùng nút Cân chỉnh.
- Mô hình tĩnh lí tưởng lấy g = 10 m/s², bỏ qua ma sát, khối lượng vòng và dây. Thang mô phỏng A, B từ 0 đến 30 N, C đến 60 N. Độ lệch vị trí vòng chỉ minh họa tình trạng mất cân bằng. Ở góc rất nhỏ, giá phụ và các mũi tên có độ lệch hiển thị để dễ phân biệt. Đồ thị trên bàn biểu diễn R theo α với A, B đang đặt. Đọc cảm biến và Ghi số đo khi độ lớn tổng ba lực không quá 0,06 N. Lưu R lí thuyết trong sáu cột tương thích v105, lưu C và β trong thiết lập của lượt đo. Giữ mã và khóa lưu cũ.
- Kiểm tra 3 N và 4 N vuông góc cho R = 5 N, hướng 53,1°, đặt C = 5 N tại 233,1°. Chạy `npm run check -- vector_sum` và `python -B checks/browser-vector-sum-v177.py local CHROME_PATH 1366 390 320`. Thay local bằng https://physicslab.tech để thử bản đã xuất. Hai cỡ nhỏ dùng Chrome mô phỏng cảm ứng. Đặt LAB_SCREENSHOTS tới thư mục đầu ra và dùng `--preview` thay dãy chiều rộng để chụp Full HD, 4K và WebP 640 × 400.

## Phân tích vectơ lực v176

- Bài `#lab/vector_components` mở trực tiếp bảng tĩnh học 3D. Đối chiếu [PASCO ME-9502](https://www.pasco.com/products/lab-apparatus/mechanics/statics-materials-and-strain/statics-system) và [bài 3 trong sách hướng dẫn](https://cdn.pasco.com/product_document/Statics-System-ME-9502.pdf#page=21). Bản mô phỏng Quanh Lab giữ thang 0–30 N của bài trước, dùng hai cảm biến lí tưởng trên các trục âm để giữ vòng cân bằng. Bỏ qua khối lượng của vòng và dây. Không mô phỏng quá trình chuyển động của vòng trước khi cân bằng.
- Chạm dụng cụ trên khay, đích màu cam hoặc phím Space/Enter theo thứ tự lực kế, cảm biến X, cảm biến Y. Chạm thước góc để giữ lực, kéo tay cầm để chỉnh cả hai thông số. Hình chiếu và phản lực dùng cùng tỉ lệ được ghi trên bảng. Màn hình cho biết Fₓ và Fᵧ theo góc, hai đường tính từ cùng một độ lớn lực. Chọn Đọc cảm biến rồi Ghi số đo để đưa điểm vào sổ tay. Giữ khóa lưu và các cột của v105, không thay đổi bài Tổng hợp lực.
- Đối chiếu F = 10 N tại 30° cho Fₓ = 8,660 N và Fᵧ = 5,000 N. Chạy `npm run check -- vector_components` và `python -B checks/browser-vector-components-v176.py local CHROME_PATH 1366 390 320`. Đổi local thành https://physicslab.tech để kiểm tra sau triển khai. Hai cỡ nhỏ mô phỏng cảm ứng bằng Chrome. Đặt LAB_SCREENSHOTS tới thư mục đầu ra và dùng `--preview` thay danh sách chiều rộng để chụp Full HD, 4K và ảnh danh mục WebP 640 × 400.

## Chuyển động tròn v175

- Bài `#lab/circular` dùng một bàn 3D ngay trên trang chính. Chạm theo số, chạm vòng cam, kéo đến vòng, chọn bước hoặc nhấn Space/Enter để lắp tay quay có đối trọng xanh, quả nặng cam và cổng quang. Giữ mã bài, cấu trúc cột, bản ghi và đường dẫn cũ. Tùy chọn hiệu ứng lắp dùng `quanh-circular-motion-v1`.
- Đối chiếu [PASCO ME-8088](https://www.pasco.com/products/lab-apparatus/mechanics/centripetal-force-and-rotation/me-8088) và [Vernier CFA](https://www.vernier.com/product/centripetal-force-apparatus/). Đây là mô hình lí tưởng dùng cổng phản xạ bên dưới tay quay, với một dấu phản xạ trên con trượt cam. Tốc độ đặt cố định, không mô phỏng khởi động, ma sát hay cảm biến lực. Thang 0,5 m dùng mặc định, 3 m và 15 m là quy đổi trên cùng đĩa. Nhấn Từ trên để xem hướng v và F, Đồng hồ để xem đồ thị hình chiếu x(t). Mũi tên chỉ hướng. Thời gian phát được điều chỉnh để nhìn rõ, tỉ lệ hiện bên nút tốc độ.
- Đặt r = 0,30 m, v = 1,20 m/s và m = 0,20 kg. Bỏ qua vị trí xuất phát, ghi xung ở lần trở lại thứ nhất và thứ hai. T = t₂ − t₁ ≈ 1,571 s. Mô hình tính ω = v/r = 4 rad/s, a = v²/r = 4,8 m/s² và F = ma = 0,96 N. Tăng v lên 2,40 m/s thì F = 3,84 N. Dời cổng sang 0,32 m vượt ngưỡng ±0,015 m sẽ không thu được xung. Chọn Căn cổng để đo lại. Mỗi lần thu đủ hai xung chỉ ghi được một lần.
- Kiểm riêng `npm run check -- circular`, `python -B checks/browser-circular-lab-v175.py local CHROME_PATH 1366 390 320`. Thay `local` bằng `https://physicslab.tech` để kiểm tra bản phát hành. Hai khổ nhỏ mô phỏng cảm ứng trên Chrome. Đặt LAB_SCREENSHOTS tới thư mục đầu ra và thay danh sách chiều rộng bằng `--preview` để chụp ảnh WebGL 3840 × 2160 và ảnh thư viện 640 × 400.

## Cỡ chữ trang chủ và thư viện v174

- `dist/library-v172.css?v=174` tăng cỡ chữ ở trang chủ, thanh điều hướng trang chủ, bộ lọc và thẻ thí nghiệm. Dùng rem theo tùy chọn cỡ chữ. Ở mức mặc định, mô tả và tìm kiếm hiển thị 16–17 px, tên thí nghiệm 23–24 px. Giữ logo v173 và chữ trong bàn thí nghiệm.
- Chạy `python -B checks/browser-readability-v174.py local CHROME_PATH` cho 1366, 1024, 768, 390 và 320 px. Thay `local` bằng `https://physicslab.tech` để kiểm tra sau xuất bản. Kích thước điện thoại được mô phỏng bằng Chrome.

## Logo hố đen v173

- Chủ dự án chọn mẫu 01, chữ Q và vành cam. `dist/brand/quanh-mark.svg` là biểu tượng chung và favicon. `quanh-logo.svg` có thêm chữ QUANH LAB dưới dạng đường vector. Cả hai dùng `prefers-color-scheme` theo nền của ảnh. Thanh đầu trang chủ luôn dùng bản sáng trên nền đen. Giữ đường dẫn cũ để các trang giới thiệu thí nghiệm dùng cùng biểu tượng.
- `dist/brand/quanh-type.woff2` chỉ chứa các chữ cần cho logo từ `dist/fonts/InterVariable.woff2` (giấy phép `dist/fonts/INTER-LICENSE.txt`). Hai độ đậm là 800 và 450. Chỉ kiểm tra nhận diện bằng `python -B checks/browser-brand-v173.py local CHROME_PATH 1366 390 320`. Dùng `https://physicslab.tech` thay cho `local` sau triển khai. Chiều rộng 390 và 320 px là mô phỏng.

## Thư viện hợp nhất v172

- Hố đen và thanh điều hướng dùng chung màn hình đầu tiên. Chỉ trang chủ dùng kiểu trình bày trong `library-v172.css`. Giữ video, ảnh chờ và nút toàn màn hình. Thay ba ô chọn lớp bằng một bộ lọc dạng danh sách. Khung bài gần nhất nằm cạnh khung sách với các liên kết trực tiếp trên ảnh bìa. Mục bài gần nhất hiện ảnh của bài đã mở, hoặc gợi ý Chuyển động thẳng đều khi chưa có lịch sử.
- Trang chủ, tìm kiếm, đổi bài, tiến độ và trợ lý dùng chung 126 bài công khai từ `collectionEntries(experiments,'all')` của danh mục lớp học. Lớp 10 có 42 bài, lớp 11 có 61 bài, lớp 12 có 23 bài. Các liên kết cũ có tham số `collection` mở danh mục chung và giữ từ khóa, lớp cùng đường dẫn. Bỏ Tuyến khảo sát và nhãn phân bộ. Giữ danh sách bài ẩn, dữ liệu và liên kết trực tiếp. Danh mục tĩnh có 125 liên kết HTML và một liên kết đến `#lab/vaporization`.
- Kiểm tra riêng với `node checks/startup-library-v49.mjs`, `node checks/banner-preservation-v51.mjs`, `node checks/library-selection-v77.mjs` và `python -B checks/browser-library-v172.py local CHROME_PATH 1366 390 320`. Hai khổ nhỏ dùng cảm ứng mô phỏng. Thay `local` bằng `https://physicslab.tech` để kiểm tra sau khi phát hành.

## Ròng rọc cố định và ròng rọc động v171

- Mở `#lab/pulley`. Giữ ID và các số đo cũ, kể cả bộ dây ba hoặc bốn nhánh. Đổi kiểu ròng rọc sẽ đưa cả sáu bộ phận về vị trí chờ và giữ khối lượng để so sánh. Chạm theo số xanh, chạm vòng cam, chọn bước hoặc nhấn phím cách để lắp. Cũng có thể kéo từng bộ phận vào vòng. Tùy chọn chuyển động dùng khóa `quanh-pulley-motion-v1`.
- Mẫu tham khảo gồm [khung PASCO SE-8685](https://d2n0lz049icia2.cloudfront.net/product_document/Pulley-Demonstration-System-Manual-SE-8685.pdf) và [bộ ròng rọc ở Đại học Tennessee](https://labs.phys.utk.edu/ccheney/demos/Pulleys.pdf). Mô phỏng dùng lực kế số, thước chia 1 cm và cùng tỉ lệ hình học cho tải và dây. Mũi tên F chỉ hướng kéo. Cố định kéo xuống, động kéo lên. Kéo lực kế hoặc tải, dùng phím mũi tên hoặc chọn **Tới mốc 20 cm**. Muốn thay khối lượng, chọn **Hạ về 0**. Chọn **Ghi số đo** khi đã nâng và dừng kéo.
- Mô hình kéo đều, bỏ qua ma sát và độ dãn dây. Lấy g = 9,81 m/s², F = (m + M)g/n, s = nh. M chỉ tính khối lượng bánh đi lên cùng tải. Mặc định M = 0, m = 500 g. Nâng tải 20 cm thì bộ cố định cần 4,905 N và 20 cm dây, bộ động cần 2,4525 N và 40 cm dây. Cùng công 0,981 J. Bảng trên bàn vẽ h theo s, sổ mặc định vẽ F theo m. Thẻ thư viện chụp từ bộ động ở mốc này.
- Chạy riêng `npm run check -- pulley` và `python -B checks/browser-pulley-lab-v171.py local CHROME_PATH 1366 390 320`. Hai khổ nhỏ dùng cảm ứng mô phỏng. Kiểm lại bản phát hành bằng cách đổi `local` thành `https://physicslab.tech`.

## Mặt phẳng nghiêng v170

- Bài chính `#lab/incline` dùng bàn 3D, ảnh thẻ và Xem trước chụp từ chính mô hình. Giữ đường dẫn, sổ và cách đọc số đo cũ. Các phiên dùng xe trượt cũ mở bộ dụng cụ mới ở bước lắp đầu tiên. Chọn **Lắp lại từ đầu** để tháo bộ đã lắp và giữ nguyên các hàng đã ghi.
- Tham khảo [máng và khối trượt PASCO](https://cdn.pasco.com/product_document/Statics-System-ME-9502.pdf#page=49) và [cổng quang Đại học Iowa](https://instructional-resources.physics.uiowa.edu/1c2030-inclined-air-track-timed-intervals). Mô phỏng ghép hai cách khảo sát. Đặt đế, gắn máng, lắp hai cổng, đặt vật, ghép đồng hồ. Chạm vào dụng cụ có số xanh hoặc vòng cam, kéo vào vị trí hoặc dùng phím cách. Chọn **Hiện chuyển động lắp** để xem đường đi của dụng cụ. Sau khi lắp, kéo núm cam hoặc dùng phím mũi tên để chỉnh góc, kéo A và B hoặc giữ Shift hoặc Alt cùng phím mũi tên để dời cổng. Chạm khối gỗ để thả. Chọn **Qua cổng** để dừng tại từng mốc.
- Khối 100–500 g, góc 0–45°, g = 9,81 m/s², không có lực cản không khí. Chỉ thả khi tan α > μₛ, μₖ ≤ μₛ và xB − xA ≥ 10 cm. Vật xuất phát từ nghỉ tại vạch 12 cm. Đồ thị s(t) lấy gốc tại điểm thả. Mốc thế năng ở vạch 105 cm ngay trước chốt. Độ dài các vectơ lực dùng chung tỉ lệ cho mọi khối lượng ở cùng góc nghiêng. Hai cổng đo từ lúc thả, làm tròn tới 0,001 s. Tính a = 2(xB − xA)/(tB² − tA²) theo SI, đối chiếu với g(sin α − μₖ cos α).
- Kiểm tra riêng bằng `npm run check -- incline` và `python -B checks/browser-incline-lab-v170.py local CHROME_PATH 1366 390 320`. Đổi `local` thành `https://physicslab.tech` sau triển khai. Hai khổ nhỏ dùng cảm ứng mô phỏng trên Chrome. Độ phân giải 4K được kiểm tra trên vùng vẽ WebGL tỉ lệ 16∶9 ở máy tính.

## Chạm để lắp con lắc lò xo v169

- Ở `#lab/spring_period`, khi trang khôi phục một lượt đã lắp, dùng **Lắp lại từ đầu** ngay dưới bàn để đưa dụng cụ về vị trí chờ. Giữ các hàng số đo đã ghi. Khi lắp, chạm theo thứ tự vào thân dụng cụ, số xanh, vòng cam hoặc bước trong danh sách. Số xanh đi theo vật. Bảng và hướng dẫn chỉ đổi bước sau khi vật hạ xuống.
- Tùy chọn **Hiện chuyển động lắp** nằm cạnh nút lắp. Dùng khóa riêng `quanh-spring-motion-v1` để bài khác không vô tình tắt chuyển động. Vẫn theo thiết lập giảm chuyển động của hệ thống cho tới khi người dùng tự chọn.
- Chạy `npm run check -- spring_period` và `python -B checks/browser-spring-lab-v168.py local CHROME_PATH 1366 390 320`. Kịch bản bổ sung cho v169 kiểm tra dụng cụ đi qua nhiều vị trí, khoảng dịch trên màn hình, thao tác trên thân ray và vòng cam, bật tắt chuyển động và lắp lại sau khi tải trang.

## Con lắc lò xo v168

- Mở `#lab/spring_period` trong thư viện chính. Giữ ID và phiên cũ của bài Chu kì con lắc theo khối lượng. Ảnh thẻ và Xem trước lấy từ chính mô hình. Chọn Nằm ngang hoặc Thẳng đứng, chạm dụng cụ có số xanh, kéo vào vòng cam hoặc dùng phím cách để lắp sáu bước. Khi đổi bộ, giữ khối lượng, độ cứng hiệu dụng và số chu kì. Màn hình nhỏ tự chuyển cận cảnh sau khi lắp xong.
- Tham khảo [xe và hai lò xo PASCO](https://cdn.pasco.com/product_document/_UI-5831_Manual.pdf#page=176) và [giá treo của Prairie View A&M](https://www.pvamu.edu/physics/wp-content/uploads/sites/55/Physics%202111%20Lab%20Manual%208.3E.pdf#page=36). Mô hình ngang dùng hai lò xo k/2, dãn trước 15 cm mỗi bên. Mô hình đứng dùng một lò xo k, chiều dài tự nhiên 30 cm. Hệ lí tưởng, g = 9,81 m/s². Gốc li độ và thế năng tại cân bằng. Chiều dương sang phải hoặc xuống dưới.
- Kéo núm cam để chỉnh cổng. Kéo xe hoặc quả cân rồi buông, hoặc chỉnh li độ và chọn Thả vật. Trên bàn phím, các phím mũi tên chỉnh li độ, giữ Shift để chỉnh cổng. Không cho đo khi lò xo có thể chùng hoặc cổng nằm ngoài khoảng mở giữa hai biên. Thời gian giữa N + 1 lần cắt tia cùng chiều chia cho N, độ chia 0,001 s. Đồ thị trên bàn vẽ x(t), sổ vẽ T² theo m và dùng T khi xem phiên cũ thiếu T².
- Kiểm tra riêng `npm run check -- spring_period` và `python -B checks/browser-spring-lab-v168.py local CHROME_PATH 1366 390 320`. Kiểm tra thêm tiếng Anh, giảm chuyển động, phát lặp và kích thước bộ đệm WebGL ở Full HD và 4K. Cảm ứng được mô phỏng bằng Chrome. Chưa thử điện thoại thật hoặc Safari.

## Con lắc đơn và con lắc kép v167

- Trang chính `#lab/pendulum` có hai bộ chung đế và giá. Chạm số xanh để dụng cụ bay về chỗ lắp, kéo vào vòng cam hoặc dùng phím cách. Khi lắp xong, kéo quả rồi buông hoặc chỉnh góc bằng thanh trượt rồi bấm Thả vật. Mũi tên trái và phải chỉnh góc đầu. Mũi tên lên và xuống chỉnh cổng hoặc góc thanh thứ hai.
- Đơn dùng dây dài 30–100 cm và cổng quang dịch theo cung. Đo ba lần qua cùng chiều với độ chia 0,001 s. Lấy hiệu mốc cuối và đầu chia hai. Tính chu kì góc hữu hạn, bỏ qua ma sát. Kép dùng hai thanh nhẹ, mỗi thanh dài 20–50 cm, hai chất điểm quay tự do ở hai khớp. Cả hai góc tính từ phương thẳng đứng xuống. Tích phân RK4 với bước cố định, đo tốc độ lớn nhất của quả dưới trong 10 s. Xem góc, tốc độ, quỹ đạo và năng lượng. Không gán chu kì cho chuyển động kép.
- Tham khảo [bài cổng quang PASCO](https://www.pasco.com/resources/lab-experiments/98), [thiết bị Harvard](https://sciencedemonstrations.fas.harvard.edu/presentations/chaotic-pendulum) và [hệ phương trình hai chất điểm](https://myphysicslab.com/pendulum/double-pendulum-en.html). Bỏ qua quán tính thanh và kích thước hữu hạn của quả trong phép tính.
- Sổ tay đọc lại dữ liệu bộ cũ. Chỉ cột được khai báo cho phép trống mới nhận giá trị trống, với kiểm tra lại từng hàng theo mô hình. Đồ thị sổ mặc định vẽ T² theo chiều dài ở bộ đơn và tốc độ cực đại theo góc thả thứ hai ở bộ kép. Học sinh chọn trục khác được.
- Kiểm tra riêng với `npm run check -- pendulum` và `python -B checks/browser-pendulum-v167.py local CHROME_PATH 1366 390 320`. Đã thử thêm tiếng Anh, kéo cổng thực, lặp, bật giảm chuyển động và hoàn tất 10 s đo kép. Cảm ứng là mô phỏng trong Chrome, chưa xác nhận trên điện thoại thật hoặc Safari.

## Dãy bi Newton v166

- Trang chính `#lab/newton_cradle` dùng đế gỗ, hai khung và năm bi treo dây đôi. Chạm dụng cụ có số, bấm bước hoặc kéo vào vòng cam. Kéo bi rồi thả để chạy ngay. Chạm bi để chọn nhóm gần đầu dãy, dùng phím mũi tên để đổi bên và góc, bấm phím cách để thả.
- Mô hình con lắc góc hữu hạn dài 18 cm, bi thép 45,6 g và đường kính 22,3 mm. Hình bi được phóng to cho cảm ứng. Va chạm đàn hồi lí tưởng, không hao phí. Kéo viên ở giữa kéo theo các viên chắn phía đó. Cả năm bi cùng nâng thì không có va chạm để ghi. Mỗi lượt qua đáy sáu lần, có thể tua về đáy lần đầu, xem vận tốc, độ cao, động lượng và năng lượng. Phiên cũ giữ các hàng đo, lắp lại bộ mới khi bắt đầu thao tác.
- Xem cấu tạo [United Scientific NWDM01](https://selectumllc.com/attachments/united-scientific-supplies/NWDM01_Newtonian_Demo_NWDM01.pdf) và [Đại học Iowa](https://instructional-resources.physics.uiowa.edu/sites/instructional-resources.physics.uiowa.edu/files/field/demos/documents/1n30.10%20-%20Newton%27s%20Cradle.pdf). Các thông số của mô hình nằm trong `cradleSpec`.
- Hai bàn dãy bi và đo động lượng giữ chuyển động lắp cho đến khi hạ xong, kể cả khi bấm nhanh. Chọn “Hiện chuyển động lắp” để ghi đè tùy chọn giảm chuyển động của hệ thống. Thiết lập lưu cục bộ. Với dãy bi, chỉ tái sử dụng phần cảnh đứng yên khi đã lắp xong và ở góc toàn bàn hoặc cận bi. Xoay và thu phóng vẫn vẽ lại toàn cảnh 3D.
- Chạy `npm run check -- newton_cradle,collision`, `python -B checks/browser-cradle-v166.py local CHROME_PATH 1366 390 320` và `python -B checks/browser-collision-v165.py local CHROME_PATH 1366`. Đã thử riêng tiếng Anh, lặp, giảm chuyển động và đổi lại hiệu ứng. Chrome mô phỏng cảm ứng, chưa có xác nhận trên điện thoại thật hoặc Safari.

## Đo động lượng trước và sau va chạm v165

- Trang chính `#lab/collision` dùng ray ngang 2,20 m với hai xe dài 18 cm. Chạm hoặc kéo lần lượt ray, xe A, xe B, hai đầu va chạm và bộ cảm biến. Khi lắp xong, kéo xe trên ray, chọn gia trọng, đổi vận tốc hoặc chọn một trong ba loại đệm. Đồ thị v(t) và hai cột động lượng trên màn hình dùng chung trạng thái với xe và sổ tay.
- Nút “Lúc chạm” dừng ở va chạm đầu tiên. Bấm “Tiếp tục” để hoàn tất lượt. Khi xe đã chạm chặn trước lúc gặp nhau hoặc không đủ 0,12 s đo ở mỗi phía thì chỉnh lại thiết lập. Chỉ ghi số đo hợp lệ một lần cho mỗi lượt. Đọc và xuất được số đo của bộ cũ, lắp lại dụng cụ khi mở thiết lập kiểu cũ.
- Chạy `npm run check -- collision` và `python -B checks/browser-collision-v165.py local CHROME_PATH 1366 390 320`. Kiểm tra riêng Chrome cho 4 góc nhìn, Full HD, 4K, thao tác lắp, đo lại, lưu sau tải lại và ảnh xem trước. Đã thử thêm tiếng Anh, lặp, lắp nhanh và giảm chuyển động. Cảm ứng là giả lập, chưa xác nhận trên điện thoại thật hay Safari.

## Chạm để lắp dụng cụ trên 18 bàn 3D v164

- Với các bộ có dụng cụ rời, chạm từng món theo hướng dẫn để đưa món đó vào vị trí. Vẫn có thể kéo thủ công. Học sinh tự chọn các đầu nối điện ở bàn Ohm và Sóng dừng, chọn đúng ổ A/B trên máng. Không tự hoàn tất mạch hoặc ghi số đo.
- Chuyển động chỉ tác động lên phần hiển thị. Tệp `dist/l3/assembly-flight.js` dùng vòng vẽ sẵn có của từng bàn, tôn trọng tùy chọn giảm chuyển động và tránh bỏ qua cả hành trình khi khung đầu tải chậm. Bàn Khí lí tưởng giữ riêng đường lắp để tránh va chạm với xi lanh và mặt bàn.
- Khi thay đổi bước từ một điều khiển khác, hủy lần kéo còn dở trước khi bố trí lại. Giữ riêng vùng chạm cho viên bi và phích B ở hai bàn chuyển động thẳng. Ở ống Newton, thả bi hoặc nắp gần miệng ống, thả đầu ống hút gần đầu nối ở đế.
- Đã chạy `npm run check` theo phạm vi 18 bài và `node checks/assembly-flight-v164.mjs`. Dùng `python -B checks/browser-assembly-v164.py local CHROME_PATH 1366` hoặc đổi chiều rộng thành 390 và thêm ID bài cần kiểm tra. Kịch bản dùng điểm chiếu trên bàn của 15 bài và điều khiển hướng dẫn ở Ohm, Sóng dừng, Giao thoa. Đã kiểm tra ở hai chiều rộng bằng Chrome. Lượt thử riêng Khí lí tưởng còn kiểm tra kéo, đổi góc nhìn, đồ thị, lưu và tải lại. Kiểm tra cảm ứng dùng giả lập, chưa xác minh trên máy thật hoặc Safari.

## Kéo trực tiếp dụng cụ Khí lí tưởng v163

- Khi kéo, điểm cầm đi theo chuột hoặc ngón tay. Giới hạn ở mép bàn, mặt bàn và bệ. Vòng cam chuyển xanh khi có thể thả, kể cả khi cầm lệch tâm. Chạm hoặc dùng phím cách vẫn dùng đường lắp có sẵn. Xem lại các ca di chuyển ngược hướng, kéo sai, đổi góc và thả vào đích trong kiểm thử trình duyệt riêng của bài.
- Giữ ảnh và các mô hình v161. Số đo và công thức không đổi.

## Giới hạn kéo dụng cụ Khí lí tưởng v162

- Các món đi từ chỗ đặt trên bàn qua đường nâng, dịch và hạ vào vị trí có sẵn. Đường đi giữ chân áp kế trên mặt bàn và đưa nó lên cao trước khi qua đế. Kéo trượt khỏi vòng cam thì trả dụng cụ về chỗ. Dùng lại ảnh v161 vì bố cục sau lắp giữ nguyên.
- Dùng kiểm thử trình duyệt của v161. Đã bổ sung kéo áp kế sát mép dưới ở góc Phòng, kiểm tra độ cao lúc qua đế ở góc Toàn bàn, thử lại trước khi lắp đúng.

## Bàn và đồ thị Khí lí tưởng v161

- Bài `#lab/gas` dùng chung phòng và mặt bàn của Boyle, Charles. Dựng ở độ phân giải của canvas, lưu khung tĩnh trên GPU khi chỉ hạt chuyển động. Chọn Toàn bàn, Cận cảnh, Đồ thị hoặc Phòng. Kéo nền để xoay. Chạm màn hình đồ thị để phóng to, chạm lại để trở về bàn. Màn hình đặt bên phải trên máy tính, phía trên bình trên khung hẹp.
- Khóa T xem p–V, khóa V xem p–T, khóa p xem V–T. Đường xanh lam là mô hình, chấm cam chỉ trạng thái hiện tại khi đã lắp và khóa van. Vòng xanh lục là số đo trong sổ cùng lượng khí và cùng điều kiện giữ cố định theo độ chia. Vẫn có biểu đồ tốc độ phân tử. Ảnh thẻ `previews/v161/gas.webp` lấy từ cảnh 3D.
- Chạy `npm run check -- gas` và `python -B checks/browser-ideal-gas-practice-v160.py local CHROME_PATH 1366 320 390`. Kiểm thử trình duyệt đã bổ sung bốn góc nhìn, chuyển đồ thị, thao tác trên màn hình và đọc điểm từ sổ.

## Khí lí tưởng v160

- Mở `#lab/gas`. Lắp xi lanh, pít-tông, áp kế, bộ điều nhiệt rồi ống dẫn khí. Kéo số xanh vào vòng cam, bấm trực tiếp dụng cụ hoặc dùng phím cách. Xoay bằng cách kéo nền. Bấm Vừa bàn để đưa máy về góc nhìn ban đầu.
- Phiên mới dùng Ar, 0,24 mol, 300 K. Giữ T rồi nén từ 6 L xuống 3 L, áp suất tăng từ 99,8 lên 199,5 kPa. Giữ V và tăng T lên 350 K, áp suất đạt 232,8 kPa. Giữ p và tăng T lên 450 K, V đạt 3,86 L. Mở van để nạp hoặc xả từng 0,04 mol ở V và T cố định. Khóa lại trước khi ghi. Phiên cũ giữ khối lượng mol 28 g/mol và các cột số liệu cũ.
- Mỗi hạt hiển thị đại diện cho một phần khí. Kích thước và nhịp chuyển động được điều chỉnh để quan sát. Số đo lấy từ pV = nRT ở trạng thái cân bằng, tốc độ căn quân phương tính bằng √(3RT/M). Thanh tạm dừng và tốc độ phát chỉ điều khiển hoạt ảnh.
- Kiểm tra riêng bằng `npm run check -- gas` và `python -B checks/browser-ideal-gas-practice-v160.py local CHROME_PATH 1366 320 390`. Thay local bằng https://physicslab.tech sau khi Pages phát hành. Ảnh thẻ và cửa sổ xem trước dùng `dist/previews/v160/gas.webp` chụp từ bàn 3D đã lắp.

## Tự mắc LED vào nhánh phóng của tụ từ v159

- Trên `#lab/capacitor`, lắp bốn cụm như v157. Chọn Mở, nối cam R₁ → K, xanh R₂ → C+ và que tím → C+. Kéo dây đỏ D từ tiếp điểm phóng tới LED+, dây đen từ C− tới LED−. Có thể chọn tên dây rồi bấm cọc. Khi hở, ngược cực hoặc trùng chân, bàn chặn Phóng và Lặp, vẫn cho nạp qua R. Cần chọn Mở trước khi sửa dây. Chọn Nạp, mốc 3τ, Soi LED rồi Phóng.
- Khi phóng qua LED, lấy điện áp thuận Vf ≈ 1,9 V, bỏ qua dòng rò. U₀ > Vf thì Uc = Vf + (U₀ − Vf) exp(−t/RC) và I = (Vf − Uc)/R. U₀ ≤ Vf thì giữ nguyên Uc và I = 0. LED chỉ sáng từ dòng phóng đi qua đèn, dưới 1 µA coi như tắt. Tụ còn điện khi đèn tắt. Để so sánh hoặc thay tụ, chuyển dây đỏ D vào C− khi Mở, chọn Phóng rồi chọn 10τ để xả qua riêng R.
- Đối chiếu với [đặc tuyến LED đỏ](https://www.vishay.com/docs/83010/tlhk5100.pdf#page=3). Mức 1,9 V là xấp xỉ cho bài học. Nguồn 6 V, R = 2 kΩ, C = 1.000 µF, nạp 1τ từ 0 V rồi phóng 1τ qua LED cho 2,596 V và −0,348 mA. Sổ giữ nguyên 8 cột. Giá trị pha +1 là nạp, −1 là phóng qua R, −2 là phóng qua R và LED. Phiên cũ thiếu cả hai dây mới giữ cách phóng qua R và hiện dây D → C− có thể tháo ra.
- Kiểm tra riêng `npm run check -- capacitor` và `python -B checks/browser-capacitor-practice-v159.py local CHROME_PATH 1366 320 390`. Ảnh xem trước `dist/previews/v159/capacitor.webp` chụp ở 1τ sau khi nạp 3τ, rồi phóng qua LED. Dùng script v159 cho các lần thử trình duyệt sau.

## LED báo dòng trong bài nạp và phóng tụ điện từ v158 (đã thay ở v159)

- Khi lắp điện trở R, học sinh lắp cả cụm cảm biến dòng và LED. Sau khi lắp đủ bốn dụng cụ, bấm bóng đèn hoặc chọn **Soi LED** để phóng to. Bấm lại để xem toàn cảnh. LED xanh khi dòng đi vào cực dương của tụ, cam khi đi ra. Thử nạp đến τ rồi gạt Mở để quan sát đèn tắt trong khi vôn kế vẫn chỉ 3,793 V. Gạt Phóng để đổi màu.
- Cảm biến lí tưởng có nguồn riêng. Màu đèn theo dấu dòng điện thực tế, kể cả khi điện áp ban đầu trên tụ cao hơn điện áp nguồn. Độ sáng minh họa theo thang lôgarit của |I| và tắt dưới 1 µA. Không dùng đèn để kết luận tụ đã hết điện. Giữ nguyên phương trình RC, điều kiện ghi, khóa và cấu trúc phiên.
- `capacitor-optics.js` dựng thấu kính, chân, chíp LED và bảng ký tự dùng chung cho các đồng hồ. Ảnh thẻ và xem trước `dist/previews/v158/capacitor.webp` chụp khi nạp đến τ. Bài kiểm tra trình duyệt v159 thay cho v158. Hai khổ nhỏ dùng cảm ứng mô phỏng.

## Nạp và phóng tụ điện từ v157

- Vào `#lab/capacitor` và lắp K, R, C, vôn kế. Kéo dây cam đến K, dây xanh đến C+ rồi cắm que tím vào C+. Có thể chọn tên dây rồi chọn cọc. Hai đầu R đổi chỗ được. COM đã nối sẵn. Gạt Mở trước khi đổi dây hay thông số. Chỉ thay tụ khi điện áp dưới 0,001 V. Nút Làm lại khởi tạo lượt đo với tụ chưa tích điện, giữ thông số và cách nối. Nút Tháo bộ trả toàn bộ dụng cụ về trạng thái ban đầu. Cả hai giữ sổ tay.
- Tham khảo [bộ RC SE-9791](https://cdn.pasco.com/product_document/Resistor-Capacitor-Circuit-Manual-SE-9791.pdf) và [mạch nạp và phóng PASCO EM-8678](https://www.pasco.com/products/lab-apparatus/electricity-and-magnetism/circuit-boards-and-kits/em-8678). Nguồn DC 1–12 V, R từ 1 đến 10 kΩ và C từ 100 đến 2.000 µF. Bàn dùng công tắc ba vị trí và cảm biến dòng lí tưởng trong nhánh R. Lấy chiều dương đi vào cực dương của tụ. Uc liên tục khi chuyển pha, mốc thời gian tính từ lúc gạt. Biểu đồ trên màn hình chuyển giữa Uc và I. Nhấn phím cách khi bàn có tiêu điểm để lắp hoặc chạy hay tạm dừng. N, M, P chọn Nạp, Mở, Phóng.
- Tạm dừng hoặc chọn mốc trước khi ghi số đo. Vòng lặp chuyển pha mỗi 5τ, chỉ chốt lịch sử khi thao tác. Phiên v98 không có `kit` được hiểu là đã lắp xong. Giữ khóa `quanh-practice-capacitor-v1`, các cọc, tám cột, số liệu và ghi chú cũ. Ở 6 V, 2 kΩ và 1.000 µF, nạp từ 0 V trong 2 s cho 3,793 V. Phóng ngay từ đó trong 2 s còn 1,395 V.
- Ảnh thẻ phiên bản trước ở `dist/previews/v157/capacitor.webp` được chụp từ WebGL sau 3τ. Dùng kịch bản trình duyệt v159 ở trên để kiểm tra cả quy trình lắp và đo.

## Đo tốc độ truyền âm trong không khí từ v156

- Vào `#lab/closed_pipe` từ thư viện chính. Bài đo mới lưu tại `quanh-practice-air-column-v1`. Trong Bài học, mở `#lab/closed_pipe?measure=modes` để xem lại bài ống khí một đầu kín và sổ `quanh-practice-closed_pipe-v1`.
- Dựng theo [Bài 15 Vật lí 11](https://sach-giao-khoa.com/sach/sgk-vat-li-11-4701093133/bai/bai-15-thuc-hanh-do-toc-do-truyen-am) và đối chiếu với [ống cộng hưởng PASCO](https://www.pasco.com/products/lab-apparatus/waves-and-sound/resonance-air-column). Lắp giá, ống và thước, pít-tông, ròng rọc, loa, máy phát rồi kéo từng dây vào cọc cùng màu. Cũng có thể chạm nhãn hoặc dùng phím cách. Bật máy rồi kéo tay cầm xuống để nâng pít-tông. Có thể soi thước, dò chậm và chỉnh từng mm bằng ↑ ↓. Giữ Shift để dịch 10 mm. Nghe âm là tùy chọn, tự tắt sau 30 giây.
- Mô hình không khí khô dùng [quan hệ tốc độ với nhiệt độ](https://cdn.pasco.com/product_document/Resonance-Tube-Manual-WA-9612.pdf#page=15) và [hiệu chỉnh miệng ống](https://www.hyperphysics.phy-astr.gsu.edu/hbase/Class/PhSciLab/restubei.html) 0,6r = 12 mm. Đường đáp ứng biểu diễn biên độ tương đối theo chiều dài, không phải thang dB. Lấy hai cực đại liên tiếp, sai lệch tối đa mỗi mốc 2 mm. Chế độ ba lần dùng trung bình từng nhóm và yêu cầu rời mốc ít nhất 8 mm trước khi đo lại. Ở 20 °C và 500 Hz, hai số đọc 160 và 503 mm cho λ = 686 mm, v = 343 m/s. Chỉ ghi vào sổ khi học sinh bấm ghi.
- Chỉ kiểm tra bài này bằng `npm run check -- closed_pipe` và `python -B checks/browser-air-column-practice-v156.py local CHROME_PATH 1366 320 390`. Hai màn hình hẹp mô phỏng cảm ứng. Chrome kiểm tra tần số của bộ dao động Web Audio khi tắt tiếng đầu ra. Ảnh thư viện `dist/previews/v156/closed_pipe.webp` chụp từ bàn WebGL.

## Hiệu ứng Doppler từ v155

- Hai đường dẫn `#lab/doppler_source` và `#lab/doppler_observer` dùng chung bàn đo Doppler với loa hoặc micrô đặt trên xe. Dùng nút đổi thiết bị để chuyển đường dẫn. Mỗi cấu hình lưu riêng ở `quanh-practice-<id>-lab-v1`. Bài sáu xung và sổ cũ vẫn mở được khi thêm `?measure=pulses` vào đường dẫn.
- Dựa trên [bộ dụng cụ PHYWE P2150405](https://www.phywe.com/experiments-sets/university-experiments/acoustic-doppler-effect-with-universal-counter_9506_10437/) và [hướng dẫn thực hành, trang 7–9](https://phywe-itemservice.s3.eu-central-1.amazonaws.com/sites/DMS-Phywe/PROD/de-DE/item/phy_itemtestinstruction/P2/P2150405/P2150405_en.pdf#page=7). Xe chạy đều 1,20 m, cờ 50 mm chắn cổng quang ở giữa ray. Loa và micrô ngang tầm. Dải khảo sát mở rộng từ 500 đến 10.000 Hz và từ 6 đến 60 cm/s. Bộ đếm lí tưởng chia 0,01 Hz và 0,01 ms. Âm so sánh chỉ phát khi bấm nghe sau lượt đo. Vệt sóng minh họa pha chậm. Xe và đồng hồ dùng chung thời gian mô phỏng.
- Lắp ray, xe, loa, micrô và cổng quang, sau đó nối dây đỏ, xanh và vàng. Chạm nhãn, kéo đến vòng vàng hoặc nhấn phím cách trên bàn. Sau khi lắp, dùng trái và phải để chỉnh tốc độ, lên và xuống để chỉnh tần số, hoặc kéo các núm. Bấm vào cổng quang để quan sát cờ và đèn báo. Đặt tốc độ phát 0,125× để xem rõ thời điểm chắn tia. Ghi từng lượt vào sổ, rồi so sánh Δf theo tốc độ xe.
- Không khí đứng yên, c = 343 m/s. Với u dương khi tiến lại gần và âm khi rời xa, loa chạy cho f′ = fc/(c − u), micrô chạy cho f′ = f(c + u)/c. Ở 6.000 Hz và 30 cm/s, cả hai cùng hiển thị 6.005,25 Hz khi tiến lại gần, Δt = 166,67 ms. Khi ra xa ở 10.000 Hz và 60 cm/s, loa chạy cho 9.982,54 Hz và micrô chạy cho 9.982,51 Hz.
- Kiểm tra riêng bằng `npm run check -- doppler_source doppler_observer` và `python -B checks/browser-doppler-lab-v155.py local CHROME_PATH 1366 320 390`. Màn hình hẹp dùng cảm ứng mô phỏng. Ảnh thư viện ở `dist/previews/v155/` lấy từ WebGL của chính hai bàn.

## Kiểm tra theo bài từ v154

- Mặc định chỉ kiểm tra bài đang sửa, kể cả khi kiểm thử trên trình duyệt và sau phát hành. Các báo cáo từ v153 trở về trước dùng tên lệnh cũ. Bộ kiểm tra toàn dự án chuyển sang `npm run check:all` và chỉ chạy khi chủ dự án yêu cầu.
- `npm run check -- --list` liệt kê ID và tệp kiểm thử. `npm run check` đọc các thay đổi đã và chưa đưa vào Git, gồm cả tệp mới. Khi thư mục sạch, lệnh dùng commit gần nhất. GitHub so sánh toàn bộ lần đẩy hoặc pull request. Tệp riêng của từng bài tự bổ sung ID vào phạm vi.
- Với mã dùng chung, chạy `npm run check -- wave` cho Sóng cơ hoặc thay bằng ID đang sửa. Thêm một đoạn cuối commit như `Labs: wave` hoặc `Labs: uniform,acceleration`. Nếu thiếu ID phù hợp cho tệp chung, xem thông báo rồi chỉ định bài. Khi chạy thủ công trên GitHub, điền ID vào `labs`. Nhánh chính sẽ xuất bản sau khi đạt.
- `scripts/lab-scope.mjs` đọc bảng đường dẫn, tệp phụ thuộc, ảnh, âm thanh và dòng danh mục thay đổi. Mỗi bài được kiểm tra điểm vào 3D, CSS, trạng thái đầu, cột số đo và khôi phục sổ. Đặt kiểm thử chuyên biệt ở `checks/<id>-vNN.mjs` hoặc theo tên mô-đun riêng của bài. Khi nhiều bài dùng chung tệp kiểm thử, lọc theo đối số ID và đăng ký trong bộ chọn. Dùng `--list` xác nhận tệp kiểm thử thực sự được chọn.
- Khi sửa giao diện, kiểm tra thao tác và số đo trong trình duyệt trên chính bài đó. Kiểm tra Node cơ bản chưa chứng minh đồ họa, tương tác hay độ đúng của công thức. GitHub vẫn kiểm tra tài nguyên công khai và chính sách bảo mật, đóng gói một lần rồi chuyển gói sang bước triển khai.

## Sóng cơ từ v153

- Tìm “sóng cơ”, “sóng dọc” hoặc “sóng ngang” và mở `#lab/wave`. Chọn dây căng hoặc lò xo, lắp ray, nguồn rung, bộ hấp thụ, môi trường, dây nối và hai đầu dò. Có thể chạm, kéo thả hoặc dùng phím cách. Dùng ←/→ chỉnh A, giữ Shift chỉnh B và dùng ↑/↓ chỉnh tần số. Phiên mới dùng `quanh-practice-travel-v1`. Bài hai đỉnh sóng cùng sổ cũ vẫn ở `#lab/wave?measure=crests`.
- Tham khảo [mô hình sóng dọc ở Colorado Boulder](https://physicslabs.colorado.edu/demos/oscillations-and-waves/wave-motion/) và [thực hành trên dây, lò xo của Virginia Tech](https://www1.phys.vt.edu/~demo/references/teaching%20resources/Demo_book.pdf#page=161). Bàn ảo bổ sung hai kênh đo và một đầu hấp thụ hoàn toàn. Sóng lan theo chiều dương trong môi trường tuyến tính 3 m. Không tính độ võng, tán sắc, suy hao hoặc phản xạ. Chỉ phóng đại li độ hiển thị trên dây 6 lần. Với lò xo, vùng nén nhất có li độ bằng 0.
- Chọn A và B theo vị trí cân bằng, bước 1 cm, cách nhau ít nhất 20 cm. Đồ thị u(t) ghi li độ thật. Hai đồng hồ chia 0,001 s đo độ trễ giữa hai cực đại dương đầu tiên ở A và B và chu kì tại B. Mũi tên λ trên bàn chỉ khoảng cách giữa hai đỉnh liên tiếp hoặc hai tâm nén. Sổ tay tính v = AB/Δt và λ = vT từ số đo nên có sai số do làm tròn thời gian.
- Mặc định, A ở 50 cm, B ở 200 cm, nguồn 2 Hz và lực căng 160 mN. Kết quả Δt = 0,750 s, T = 0,500 s, v = 2,000 m/s và λ = 1,000 m. Khi chuyển sang lò xo 30 mN/m và chỉnh 2,5 Hz, giữ nguyên A và B, kết quả Δt = 1,000 s, T = 0,400 s, v = 1,500 m/s và λ = 0,600 m.
- Chạy `node checks/travel-model-v153.mjs` và `python -B checks/browser-travel-v153.py local CHROME_PATH 1366 320 390`. Chrome mô phỏng cảm ứng ở hai khổ nhỏ. Ảnh thư viện `dist/previews/v153/wave.webp` lấy từ khung 4K sau lượt đo mặc định.

## Định luật Charles và ảnh thư viện từ v152

- Mở `#lab/isobaric` từ kết quả “Charles”, “Sác lơ” hoặc “đẳng áp”. `#lab/charles` chuyển đến cùng bài. Bàn pít-tông có quả tải và sổ tay cũ giữ ở `#lab/isobaric?measure=weights`. Phiên mới lưu bằng `quanh-practice-charles-lab-v1`.
- Tham khảo [bộ dụng cụ VinaMTSC](https://vinamtsc.com/product/thiet-bi-chung-minh-dinh-luat-charles/) và [hướng dẫn thực hành, mục IV–V](https://vinamtsc.com/wp-content/uploads/2024/11/THI%E1%BA%BET-B%E1%BB%8A-CH%E1%BB%A8NG-MINH-%C4%90%E1%BB%8ANH-LU%E1%BA%ACT-CHARLES.pdf#page=1). Lắp đế, bể, xi lanh đứng, pít-tông, áp kế, ống, nhiệt kế, rót nước rồi đóng van. Thể tích khí ban đầu bằng 40 mL trong xi lanh cộng 3 mL trong ống. Giả định khí lí tưởng cùng nhiệt độ, không rò, ban đầu 27 °C và 100 kPa.
- Các nút nhiệt độ và núm trên đế thay cho thao tác pha nước ở từng lần đo. Chọn 0–95 °C, chờ nhiệt độ ổn định rồi kéo tay quay hoặc pít-tông để đưa áp suất tuyệt đối về 100 kPa. Dùng 16 nấc cho một vòng 0,825 mL. Có nút hỗ trợ đưa về nấc gần nhất. Thời gian trao đổi nhiệt được rút ngắn. Mô hình so sánh các trạng thái cuối đẳng áp, áp suất trong khi chỉnh có thể khác nhau.
- Chỉ ghi khi áp suất chưa làm tròn lệch không quá 0,10 kPa và đã cân bằng nhiệt. Đồ thị trên bàn phân biệt chấm cam tức thời và vòng xanh đã ghi. Sổ tay dùng T theo kelvin, V tổng theo mL. Ví dụ ở 60 °C, nâng 92 nấc cho 47,744 mL và 99,97 kPa.
- Chạy `node checks/charles-lab-v152.mjs` và `python -B checks/browser-charles-lab-v152.py local CHROME_PATH 1366 320 390`. Các chiều rộng di động dùng cảm ứng mô phỏng.
- Thẻ và cửa sổ xem trước cùng dùng ảnh WebP 640 × 400. 17 ảnh mới tại `dist/previews/v152` lấy từ khung hình các bàn 3D. Giữ ảnh Boyle v151 và hóa hơi v150. Kiểm tra cả 19 ảnh bằng `python -B checks/browser-bench-previews-v152.py local CHROME_PATH`. Khi nâng cấp tiếp, cập nhật ảnh từ bàn đã lắp và kiểm tra ở cả hai vị trí.

## Định luật Boyle từ v151

- Tìm “Boyle”, “Bôi lơ” hoặc “áp kế”, mở `#lab/boyle`. Bàn 3D dùng bố trí và thang đo theo [bộ Boyle của ETEK](https://etek.edu.vn/product/thiet-bi-chung-minh-dinh-luat-boyle/). Đồ thị và các ô số trên đế bổ sung để dễ đối chiếu. Mô hình được dựng trực tiếp bằng Three.js.
- Bấm từng dụng cụ hoặc kéo vào vị trí có vòng vàng, cũng có thể dùng phím cách. Lắp đế, xi lanh, pít-tông, áp kế, ống nối và nhiệt kế. Chọn thể tích rồi đóng van. Di chuyển pít-tông bằng chuột, tay quay, thanh trượt hoặc phím mũi tên. Đợi cân bằng nhiệt rồi bấm **Ghi số đo**. Mở van để lấy mẫu khác.
- Mô hình khí lí tưởng ở 100 kPa và 27 °C, bỏ qua thể tích ống nối. Giai đoạn nén và giãn minh họa bằng số mũ đa biến 1,12, thời gian chờ được rút ngắn. Xi lanh 65 mL giới hạn hành trình 20–65 mL. Đóng van ở 60 mL, đo lần lượt 60, 50, 40, 30, 20 mL thì áp suất tuyệt đối sau cân bằng là 100, 120, 150, 200, 300 kPa.
- Bảng trên đế vẽ đường đẳng nhiệt p(V) cùng chấm cam tức thời và các điểm đã ghi trong lượt có cùng lượng khí. Đồ thị trong sổ tay mặc định là p theo 1/V. Khóa lưu mới `quanh-practice-boyle-lab-v1`. Phiên xi lanh 2–10 L giữ nguyên ở `#lab/boyle?measure=litre` trong mục đọc thêm.
- Chạy `node checks/boyle-lab-v151.mjs` và `python -B checks/browser-boyle-lab-v151.py local CHROME_PATH 1366 320 390`. Các kích thước di động dùng mô phỏng cảm ứng trong Chromium.

## Đo nhiệt hóa hơi riêng của nước từ v150

- Mở `#lab/vaporization` hoặc tìm “nhiệt hóa hơi riêng”. Bàn này có trong danh mục lớp học tại `dist/practice-catalog.js`. Thư viện có 71 bài chính và 54 bài bổ trợ. Giữ nguyên 300 mã mô phỏng gốc và các liên kết cũ.
- Lắp bộ đo khô trên cân, trừ bì, rót nước nóng 80 °C, nối nguồn qua oát kế tới dây nung. Ở 1 atm, mô phỏng tạm dừng khi nước đạt 100 °C để đọc m₀. Bấm **Bắt đầu đo**, đọc m mỗi 120 s và nhấn **Ghi số đo**. Chỉ tính điện năng từ lúc nước sôi. Đường m(t) trên màn hình 3D theo dõi số cân, còn sổ tay chỉ chứa những điểm đã chủ động ghi.
- Mô hình lý tưởng và các giới hạn nằm trong `dist/l3/vaporization-model.js`, khóa phiên riêng `quanh-practice-vaporization-heat-v1`. Xem ảnh dụng cụ và cách đo trong SGK Vật lí 12 Kết nối tri thức trang 21, 28–29. Vỏ bình trong mô phỏng có cửa sổ để nhìn dây nung và mực nước.
- Chạy `node checks/vaporization-v150.mjs` và `python checks/browser-vaporization-v150.py local CHROME_PATH`. Vì dùng chung bộ dụng cụ và điều khiển, kiểm tra thêm hai bài v149 bên dưới khi sửa mã chung.

## Hai phép đo nhiệt từ v149

- Mở `#lab/calorimetry` để đo nhiệt dung riêng của nước. Bài `#lab/phasechange` có phương pháp hai phễu và bình khuấy. Chọn từng dụng cụ theo ghim, chạm hoặc kéo dây từ nguồn qua oát kế tới dây nung. Dùng phím cách trên bàn để lắp và đóng ngắt nguồn.
- Mỗi lần dừng ở mốc 120 s cho phép đọc số chỉ. Chỉ ghi khi bấm **Ghi số đo**. Với bình khuấy, hãy chờ đá tan hết. Từng số đo lưu cả cấu hình, phương pháp và số đọc theo độ chia. Bản cũ còn ở `#lab/calorimetry?measure=balance` và `#lab/phasechange?measure=curve`. Các khóa lưu cũ được giữ riêng.
- Mô hình và điều kiện đo ở `dist/l3/heat-lab-model.js`. Chạy `node checks/heat-lab-v149.mjs` cho kiểm tra công thức và phiên. Chạy `python checks/browser-heat-lab-v149.py local CHROME_PATH` cho cả ba quy trình ở 1366, 320 và 390 px. Dùng địa chỉ website thay cho `local` để kiểm tra sau triển khai.

## Thư viện và góc nhìn từ v148

- Bàn chính của từng bài chỉ dùng 3D. Bỏ qua lựa chọn 2D cũ khi mở bài. Nếu WebGL 2 không chạy, báo lỗi cho học sinh. Giữ đồ thị, mặt đồng hồ, thao tác và sổ tay của mô hình.
- `dist/library-selection-v77.js` chọn 70 bài chính và 54 bài bổ trợ. Bài có cờ `extra` chỉ xuất hiện trong thư viện nếu đã chọn vào nhóm chính. Danh mục HTML, sitemap và chính sách lập chỉ mục khi xuất bản dùng cùng danh sách. Giữ 300 ID nguồn và các liên kết cũ để đọc lại số đo.
- Kéo nền để xoay quanh ray Newton II hoặc chọn **Phía sau**. Nút **Vừa bàn** trả lại góc ban đầu. Bảng pha dao động điều hòa giữ phép chiếu chính diện.
- Kiểm tra trình duyệt với `checks/browser-3d-library-v148.py`, `checks/browser-newton-dynamics-v147.py` và `checks/browser-newton-tube-v146.py`. Các kịch bản lịch sử đòi nút 2D mô tả giao diện trước v148.

## Mở đúng dự án

- Kho: https://github.com/lequocanhaz/thi-nghiem-ao-thpt
- Web: https://lequocanhaz.github.io/thi-nghiem-ao-thpt/
- Nhánh chính: `main`. Luôn fetch và đọc HEAD hiện tại; nhiều cuộc trò chuyện đã cùng cập nhật kho này.
- Mốc mã khi chuẩn bị tài liệu: `7de7eb68d62f1331f6a90fa1ab0335554d3a8ec8` (v48). Đây là mốc tham chiếu, không phải yêu cầu quay lui.
- GitHub Actions của mốc này: https://github.com/lequocanhaz/thi-nghiem-ao-thpt/actions/runs/39233531587 — đã thành công cả kiểm tra và triển khai.
- Bản sửa zoom/sách/không gian trước đó: `965aa59ca1f669e7fc76c0aeadf75d1a442e9135`, workflow 39219250860 cũng đã thành công.
- v45 từng đổi ảnh xem trước 300 bài, sau đó người dùng yêu cầu trả lại. Commit `22ac5d4` đã hoàn tác v45. Không tự khôi phục bộ ảnh đó.

## Chạy trên máy hoặc môi trường Codex

Dự án dùng HTML/CSS/JavaScript ES modules và Three.js, không phải React/Vite. `dist/` chính là mã nguồn frontend đang phát hành, không phải thư mục build có thể xóa rồi sinh lại.

Dùng Node.js 24, giống CI:

```sh
npm ci --ignore-scripts
npm run bundle:auth
```

KaTeX không nằm sẵn trong mã nguồn. CI đóng gói JavaScript/CSS/font từ gói đã ghim vào `dist/vendor/katex/` khi triển khai. Khi cần xem giao diện trên môi trường riêng, chuẩn bị tương tự:

```sh
mkdir -p dist/vendor/katex/fonts
cp node_modules/katex/dist/katex.min.js dist/vendor/katex/katex.min.js
cp node_modules/katex/dist/katex.min.css dist/vendor/katex/katex.min.css
cp -R node_modules/katex/dist/fonts/. dist/vendor/katex/fonts/
```

Có thể phục vụ static `dist/` bằng HTTP, ví dụ `python3 -m http.server 4173 --directory dist`, nếu môi trường làm việc cho phép xem trước. Không mở ES modules bằng `file://`. Việc khởi động server không tự chứng minh đã kiểm tra trình duyệt.

Kiểm tra chính:

```sh
npm run check
```

Lệnh mặc định kiểm tra theo phạm vi của v154 ở đầu tài liệu. Xem `package.json` để chọn kiểm tra riêng cho sách, trợ lý hoặc backend khi sửa các phần đó.

## Các tệp cần biết

| Khu vực | Tệp |
| --- | --- |
| Khởi động và trạng thái app | `dist/index.html`, `dist/boot.js`, `dist/app.js` |
| Bố cục và giao diện | `dist/views.js`, `dist/app.css` |
| Danh mục 300 bài | `dist/experiments.js`, các catalog và model modules trong `dist/` |
| Công thức/số liệu | `dist/models.js`, `dist/physics.js`, `dist/measurements.js`, các catalog khoa học |
| Dựng mô hình/camera | `dist/scene3d.js`, `dist/software-scene.js`, `dist/camera-fit.js` |
| Không gian và ray xe | `dist/model-workspace.js`, `dist/simulation-space.js`, `dist/track-layout.js` |
| Trục/tỉ lệ đo | `dist/coordinates.js` |
| Mô hình mở rộng | `dist/extended-scenes.js`, `dist/discovery-scenes.js` và các module atlas |
| Đọc sách | `dist/books.html`, `dist/books.css`, `dist/book-reader.js`, `dist/book-touch.js`, `dist/book-model.js` |
| Dữ liệu/trang sách | `dist/books/catalog.json`, `dist/books/10/`, `11/`, `12/` |
| Nguồn mục lục | `sources/textbook-lessons-v44.json`, `scripts/build-books.py` |
| Công thức LaTeX | `dist/math.js`, `checks/latex-v48.mjs` |
| Trợ lý và cấu hình public | `dist/assistant.js`, `dist/ai-config.js` |
| Backend trợ lý riêng | `server/`, đọc `server/README.md` và các tài liệu trong đó trước khi thay đổi |
| Xuất bản | `.github/workflows/pages.yml` |

## Yêu cầu và trạng thái đã triển khai

1. **Banner:** hố đen chuyển động liên tục phủ kín màn hình đầu trang, tiêu đề “Thí nghiệm Vật Lí”. Không tự thêm lại ghi chú kỹ thuật, nguồn NASA, nút bật/tắt chuyển động vào giao diện. Nguồn/credit vẫn được giữ trong tài liệu tài nguyên.
2. **Toàn bộ 300 bài:** giữ chạy/dừng, tham số, 2D/3D, ghi số liệu, đồ thị và tương tác thực sự. Không sửa một vài ví dụ rồi kết luận cả danh mục đã đạt. Không tự đổi phương trình hoặc thang đo chỉ để hình trông vừa khung.
3. **Không gian:** studio rộng 10 lần ban đầu; có “Không gian ×10”, “Vừa mô hình” và zoom. Đã mở ray và trục theo toàn hành trình xe thay vì cuộn/wrap/clamp vị trí vật.
4. **Lỗi v43 và sửa v44:** camera từng tự căn lại trong lúc chạy, ghi đè zoom. Hiện thao tác zoom/pan/góc nhìn thủ công được giữ qua chạy/dừng; nút Vừa mô hình bật lại căn tự động. Không phục hồi điều kiện ép fit khi `playing` bất chấp `autoFrame=false`.
5. **Lỗi sóng xuyên mặt bàn:** người dùng gửi ảnh sóng có biên độ lớn, nửa âm đi xuyên mặt bàn nhỏ cũ. v44 thay mặt bàn trang trí cũ bằng mặt đỡ chung nằm dưới vùng mô hình/trục; sàn và lưới studio cũng nằm dưới đó. Áp dụng qua wrapper chung cho mọi thí nghiệm. Xem `docs/zoom-books-space-v44.md`. Đây là thay đổi dựng hình, không thay số liệu hoặc gốc vật lí.
6. **Sách:** đủ 388 trang gốc của ba sách Vật lí 10/11/12 Kết nối tri thức. Lớp 11/12 là bản mẫu theo tài liệu được cung cấp. Lật bằng kéo ngang, kéo ngắn trả lại, kéo dọc cuộn, nhiều ngón hủy lật, khi zoom thì pan. Có một/hai trang, nhớ vị trí, lỗi ảnh và thử lại.
7. **Mục lục:** có tên từng bài dưới nhóm chương, đủ 34 + 26 + 25 = 85 bài. Mỗi bài mở đúng trang đầu theo số trang file, hiển thị số trang in. Không thay bằng danh sách trang vô danh. Tránh mất dữ liệu bài học khi chạy lại script sinh sách.
8. **Tiêu đề:** các tiêu đề chính trang chủ dùng `.home-section-title` chung để bằng cỡ chữ ở cùng viewport; giữ cấp bậc riêng cho hero và tiêu đề thẻ.
9. **Nền mô hình v47:** người dùng yêu cầu tối hơn một chút để thấy dụng cụ; đã có ở main. Không đổi thành đen toàn bộ hoặc hoàn tác khi sửa vấn đề khác.
10. **LaTeX v48:** công thức trên web và trợ lý hiển thị dạng phân số xếp tầng, dùng KaTeX tự phục vụ. Giữ xử lí văn bản/HTML an toàn và kiểm tra đủ 300 công thức. Các tài nguyên KaTeX được tạo ở bước deploy, không tự coi là tệp nguồn bị thiếu rồi gỡ tính năng.

## Kiểm tra nào đã có và việc còn cần xác nhận

v44 đã qua `npm run check`: 61.200 khung chạy của 300 bài, 17.185 khung kiểm tra cả ray xe, cả 2D/3D, kiểm tra zoom giữ nguyên khi chạy, kiểm tra mặt đỡ không lấn mô hình, điều hướng 85 bài sách, thao tác cảm ứng giả lập và so sánh cỡ chữ qua 22 độ rộng. v48 tiếp tục có CI thành công, gồm kiểm tra LaTeX mới.

**Các phép thử Node/DOM/hình học CPU không chứng minh hiển thị WebGL trên trình duyệt hay iPhone/Safari thật.** Bản sửa gần đây chưa được xác nhận trực quan bởi người dùng sau triển khai. Ưu tiên tiếp theo nếu được yêu cầu tiếp tục sửa: kiểm tra thực tế zoom, model/axis clipping, sóng biên độ tối đa, xe chạy toàn hành trình, thanh công cụ/khung hiển thị, vuốt sách và xoay màn hình ở kích thước điện thoại. Ghi rõ trình duyệt/thiết bị và thao tác nào đã thử; không gọi viewport giả lập là iPhone thật.

Ảnh người dùng từng gửi:

- `image(9).png`: Chọn lớp học/Sách giáo khoa/Thư viện thí nghiệm có cỡ tiêu đề khác nhau.
- `image(10).png`: phần âm của sóng xuyên xuống mặt bàn cũ.

Hai ảnh gốc và các PDF tải lên không mặc định được chuyển sang checkout mới. Nội dung trang sách đã render và mục lục nằm trong git. Nếu cần đối chiếu tài liệu gốc/ảnh gốc, đề nghị người dùng đính kèm đúng tệp cần thiết; không dùng đường dẫn scratch cũ và không chèn thông báo “Codex could not read...” vào sản phẩm.

## Triển khai và giữ dữ liệu

- Giữ nguyên kho và GitHub Pages hiện tại. Đẩy main kích hoạt kiểm tra rồi deploy `dist/`; chờ trạng thái thành công trước khi báo đã lên web.
- Khi chỉ tạo tài liệu bàn giao có thể dùng commit `[skip ci]`; điều này không xuất bản runtime mới.
- Trước khi đẩy: fetch main, xem diff, không force-push ghi đè thay đổi từ phiên khác. Không reset cứng hoặc xóa tệp lạ khi chưa biết chủ sở hữu.
- Có query version trên module/CSS: cập nhật chuỗi import từ entrypoint đến module thay đổi để tránh cache cũ, đồng thời giữ URL tài nguyên ổn định nếu chúng không đổi.
- Dữ liệu tiến độ/phiên thí nghiệm lưu trong trình duyệt không nằm trong git. Giữ tương thích cơ chế xuất/nhập và localStorage; không xóa dữ liệu người dùng để chữa lỗi giao diện.
- Backend AI là dịch vụ riêng với endpoint public tại `dist/ai-config.js`; triển khai GitHub Pages không tự triển khai backend hay chuyển khóa API. Không đưa khóa vào frontend, git hoặc chat. Nếu thay backend, xác minh quyền truy cập và cấu hình hiện có trước.
- Người dùng ưu tiên làm trực tiếp, tránh hỏi xác nhận lặp lại cho việc đã được giao; báo trung thực phần đã làm, đã kiểm tra và phần còn chưa xác nhận. Khi bàn giao thay đổi, cung cấp link toàn bộ mã cuối trong kho.

## Prompt mở đầu để người dùng dán vào Codex

> Tiếp tục dự án Quanh Lab trong repository lequocanhaz/thi-nghiem-ao-thpt. Đọc AGENTS.md, CODEX_HANDOFF.md và trạng thái main mới nhất trước khi làm. Đây là website đang hoạt động; giữ toàn bộ 300 thí nghiệm, sách và các thay đổi hiện có. Trước tiên tóm tắt trạng thái và các giới hạn kiểm tra, xác nhận chạy được các kiểm tra phù hợp. Nếu tôi chưa giao lỗi mới, đừng tự thiết kế lại hoặc triển khai thay đổi giao diện. Khi tôi giao việc, sửa trực tiếp trong kho, kiểm tra phần liên quan và gửi link toàn bộ mã cuối.

## Bài soạn v50 (19/10/2026)

- Có lớp nội dung riêng cho toàn bộ 300 bài trong `dist/lessons/`, không ghi đè phương trình của các scientific catalog. Xem bảng 300 ID ở `docs/lessons-v50.md` và quy tắc mở rộng ở `docs/lesson-authoring.md`.
- Mỗi bài có mục tiêu, giải thích, quy trình, lỗi dễ nhầm, câu hỏi/lời giải riêng, biến thật và nguồn đối chiếu. Bài học chỉ tải khi mở lab; `lesson-loader.js` và `lesson-view.js` giữ nội dung độc lập với phiên đo.
- `references.js` lưu 144 nguồn OpenStax/MIT, ngày truy cập và hash bản đã tải. Nguồn nguyên lý nền không có nghĩa mọi biến thể nâng cao đã được phản biện. Chưa có giáo viên/chuyên gia độc lập ký duyệt toàn bộ hoặc thí điểm lớp học.
- `formulas.js` có LaTeX tường minh cho chín biểu thức cũ lỗi chuyển đổi và sửa ký hiệu hiển thị dãy bi Newton. Không sửa phép tính mô hình để chữa typography.
- `npm run check:lessons` kiểm tra đủ 300 bài, nguồn/biến, KaTeX thật, escape văn bản, lời giải đóng và ví dụ tính độc lập; đã được đưa vào `npm run check`. Bộ Playwright tùy chọn `checks/browser-lessons-v50.mjs` kiểm tra UI thật, ghi chép, lỗi tải và điều hướng.
- Giữ 301 tệp âm thanh cũ; đây là thuyết minh mô hình, chưa phải bản thu mới của toàn bộ bài soạn. Không xóa sách, banner, thương hiệu, LaTeX, accessibility hoặc dữ liệu người dùng khi biên tập tiếp.

## Độ mượt và phân số v52 (20/10/2026)

- Xem `docs/smooth-math-v52.md` và hai JSON benchmark trước/sau. Điện giữ model/buffer, đường sức chỉ tính lại khi nguồn đổi; giữ camera thủ công, thuật toán vật lí và Canvas fallback. Scene không cập nhật trùng mỗi refresh; giữ dư thời gian, mục tiêu high60/low30; high DPR giới hạn1.5.
- Readout/play cập nhật tại chỗ; SVG giữ nguyên khi chỉ điểm hiện tại đổi, vẫn invalidate khi dữ liệu/miền/layout/chế độ đổi. Giữ các nhãn và thao tác bàn phím cũ.
- `dist/formula-catalog.js` có TeX tường minh đủ300ID; công thức dùng phân số xếp tầng thay suy đoán từ slash. Giữ KaTeX tự phục vụ, `trust:false`, MathML và fallback; cache HTML tối đa128biểu thức.
- Thêm `checks/rendering-v52.mjs`, `checks/math-cache-v52.mjs` vào `npm run check`; mở rộng DOM và browser lesson test. Benchmark browser là phép đo SwiftShader trên máy chủ, chưa phải FPS thực tế trên điện thoại và chưa chứng minh60FPS cho cả300bài. Bản sau xử lý nhiều khung hơn nhưng CPU4 vẫn có longtask.

## Giao diện v53

- Xem `docs/interface-v53.md`: giữ nhận diện/banner, gọn thẻ bằng công thức thật khi chưa có ảnh mô hình, tên bài không ép hoa, menu công cụ/phiên và gợi ý trợ lý chỉ soạn nháp.
- `.controls-rail` chặn sticky che panel dữ liệu ở hàng sau; `placeControls` chuyển cùng node qua breakpoint. Không bỏ wrapper hoặc clone điều khiển để sửa responsive.
- Có hai bộ Chromium tùy chọn `checks/browser-interface-v53.py` và `checks/browser-catalog-math-v53.py`; ảnh/JSON ra `/tmp`, không ghi báo cáo audit cũ. Chưa xác minh Safari/thiết bị thật/FPS phần cứng. Không coi thay đổi giao diện là sửa các lỗi khoa học audit-300.

## V5.0 — đợt ưu tiên v54 (25/10/2026)

- Sửa độ lớn lực thành phần điện, điện thế hai nguồn (khoảng cách có độ lớn), convolution RC gần bằng, lớp điện tại x=0; thêm miền cyclotron phi tương đối tính và quỹ đạo ngoài Trái Đất. `checks/scientific-corrections-v54.json` ghi rõ hash gốc/hash sửa/lý do/kiểm chứng, không thay baseline cũ âm thầm.
- Cân đòn dùng mô hìnhB, khoảng cách vuông góc tuyệt đối, thanh luôn chứa điểm treo; dây/tải thẳng đứng. Hạt khí/Boyle và nắp/giá đỡ theo thể tích, bán kính chỉ đồ họa. Có helper và kiểm mesh độc lập.
- Ngoài miền: ẩn mô hình, cảnh báo, chặn ghi/chạy/step/ảnh/thanh thời điểm; quét tham số bỏ nghiệm ngoài miền và báo số bỏ qua, giữ bảng cũ. Nút Quét tham số có trong panelDữ liệu. Preset dùng originalDomain để không thay đổi khi import nhiều URL.
- VisualSettings có bốn chế độ và kế thừa nhãn/lưới/quỹ đạo; khóa quanh-visual-v1. Không có slider bán kính/nền/vectơ chung chưa hỗ trợ. Xem docs/VISUAL_SETTINGS.md.
- i18n mới là nền tảng chưa gắn UI:784 khóa đối ứng, tên300 bài,58 thuật ngữ. KHÔNG báo website đã đổi VI/EN; chưa có selector hoặc bản EN toàn bộ bài soạn. AI có seam locale và kiểmfixture; Pages không deploy backend.
- Kiểm số độc lập dùng checks/independent-v54 snapshot tracked, chạy node checks/audit-v54.mjs --independent; --write cập nhật báo cáo mới, không ghi đè checks/audit-300 lịch sử. Xem docs/AUDIT_REPORT.md cùng VISUAL_QA/I18N_REPORT/MOBILE_TEST_REPORT/REMAINING_ISSUES.
- Giữ nguyên banner/video, fonts/logo,300 bài soạn,388 trang sách và301 âm thanh; giữ dữ liệu phiên. Tiếp tục theo các phần chưa hoàn thành của V5.0, không gắn nhãn hoàn tất toàn bộ.


## Audit và nâng cấp v59 (26/10/2026)

- Bắt đầu từ `7e491e0`, không quay lại mốc v54. VI/EN và mục lục tiếng Anh đã có ở HEADv58; ghi chú i18n v54 bên trên là lịch sử.
- Xem `docs/REDESIGN_V59_REPORT.md`, `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, `COMMERCIAL_READINESS.md` và bằng chứng trong `docs/redesign-v59/`.
- Giữ nguyên banner/media/nhận diện,300ID/300bài soạn/388trang/85bài mục lục/301âm thanh. Cân đòn/điện/khí v54 được giữ; v59 sửa tiếp xúc xe bằng chassis đồng cao và tải riêng, cộng hưởng co giãn toàn chu kì thay vì cắt li độ. Không đổi phương trình.
- Xóa bảng và nhập đè phiên có xác nhận; giữ schema/localStorage. Search có index VI/EN/không dấu và một bộ alias dụng cụ; history không tạo một bước Back cho mỗi ký tự. EN observer chỉ duyệt subtree thay đổi.
- Mobile header hai hàng, locale44px, bộ lọc nâng cao native details; công cụ ngoài hình. Công thức dài trên thẻ là region focusable riêng với link mở bài, có ArrowLeft/Right/Home/End. Desktop đủ rộng dùng transport gọn.
- Sách sửa lostpointercapture bubble từ ảnh khi chuyển capture sang stage. Giữ scope phím trong vùng đọc, loading/error/retry, nhãn trang tệp/trang in và fullscreen focus/Tab/Escape. AI dùng copy VI/EN trực tiếp, cảm ứngEnter xuống dòng, giữ nháp/ảnh khi lỗi, phân biệt hủy/timeout; không deploybackend.
- Có300trang tĩnh `dist/experiments/<id>.html`, danh mục, sitemap305URL và giới thiệuVI/EN. Chạy `npm run build:discovery` sau khi đổi mô tả/công thức/giới hạn; không để trang tĩnh cũ lệch catalog. KaTeX phải được cài trước generator.
- Canonical vẫn GitHub Pages. Lúc rà soát, Pages `cname=physicslab.tech`, `https_enforced=false`; DNSGoogle không trảAnswerA/CNAME. Cần xác minh DNS/chứng chỉ/redirect trước chuyểncanonical; không tự đổi vì cnameđã có.
- V51 guard trước đây hash cả dòng clickhandler nên chặn cả workflowxóa/nhậpphiên không liên quan banner. V59giữ manifest v51, kiểm hash từng trách nhiệm banner với snapshot trướcđổi trong `checks/banner-lifecycle-v59.json`; chỉ loại cleanup xácnhận khỏi hashroute. Không đổi baseline media/CSS/markup/protectedtrees.
- Các kiểm mới đã đưa vào `npm run check`; các bộbrowser Python là tùy chọn và cần server4173/Chromium. Không commit `dist/vendor/katex/` sinhcục bộ hoặc thưmục `work/`.
-20mục khoa học PARTIAL, nghiệm thu giáo viên, bản quyền thương mại sách/âm thanh, iPhone/Safari/Android thật, virtualkeyboard thật và FPSGPU phần cứng vẫn chưa hoàn tất. Không coi fixtureAI là inference thật hoặc axetựđộng là chứng nhậnWCAG.

- Hợp nhất main mới đến `7d7b2be` trước phát hành: giữ banner “HỆ THỐNG THÍ NGHIỆM / VẬT LÍ ẢO”, stylesheet riêng v60, metadata/robots của các commit đồng thời. Entry/views/locale dùng v61 để tránh cache bản v60. Generator đọc canonical đã có trên main; không tự chuyển lại domain. Kiểm DNS/HTTPS chưa đạt, không suy ra từ metadata.

- **Kết thúc phát hành v59:** PR#28 đã merge tại `decfbb8555c4e43c7fe817a899297010696d23d6`, CI/Pages [https://github.com/lequocanhaz/thi-nghiem-ao-thpt/actions/runs/40246562448](https://github.com/lequocanhaz/thi-nghiem-ao-thpt/actions/runs/40246562448) đạt. Kiểm lại DNSGoogle/Cloudflare đủ bốnA, PagesEnforceHTTPS=true, HTTPS200.388/388tệp phát hành khớp byte; Chromium live tìmOhm/mởmodel/ghi một dòng/đổiEN đạt,0pageerror. DNSkhông còn chặn; không gỡcustomdomain. Các cảnh báoDNSở đầu đợt là lịch sử. Cập nhật này chỉ là tài liệu, không đổi runtime đã kiểm.

## Ảnh và typography v62

- Xem docs/CATALOG_TYPE_IMAGES_V62.md. User yêu cầu banner hai dòng đồng font/cỡ/giãn dòng và ảnh mô hình trên thư viện. CSS riêng banner-title.css và các entry dùngv62; giữ tên/video/bannerlayout.
- Cards dùng trực tiếp dist/previews/v62/<ID>.webp (300ảnh xuấtactualLabScene), loadinglazy, ảnhclick mởlab; không vẽ preview trong browserhome hoặc chờ mởlab. Thumbnails.js giờ chỉ quản lý lỗi/retry/focus và cleanup; không xóa IndexedDB hoặc dữ liệu phiên.
- manifest.json có nguồn/hash/state/camera và generator; không tải manifest trênhome. npmcheck cócatalog-previews-v62.mjs; khi sửa renderer/science cần tái xuất ảnh theo yêu cầu, không sửa hashbaseline âmthầm. Không commit KaTeX hoặcwork sinhcục bộ.
- Một số optionalbrowserchecks v53/v59 kỳvọng côngthức ởcard làharness lịch sử; v62 kiểmảnh qua checks/browser-catalog-v62.py. Côngthức đầyđủ vẫn ởlab/modal/info-pages.


## Mô phỏng rõ hiện tượng và tài khoản v64

- Xem `docs/EXPERIMENT_AUTH_V64.md` và `docs/experiments-v64/EXPERIMENTS.md`: cải tiến 121 ID (60 bài gốc +61 bài nền tảng khác);179 bài chưa thiết kế lại riêng. Không suy ra cả300 bài được giáo viên nghiệm thu.13 hash trong `checks/concept-preservation-v64.json` giữ phương trình, catalog và hợp đồng phiên.
- Các helper concept giữ tham số/đầu ra bất biến. Hai mạch tụ có topology đúng; diện tích bản cùng thang thể hiện tỉ lệ điện dung. Không tạo dòng DC xuyên điện môi. Bản này qua playback300/300; hình phản ứng với tham số.
- 95 quan hệ lý thuyết ở `observation-view.js`/`observation.css`, bên ngoài canvas. Các plot root3D giữ data/buffer nhưng ẩn; không bật lại billboard gây chữ chồng hoặc ép camera. Hàng bảng chỉ tạo khi mở; giữ SVG/focus khi chỉ điểm hiện tại thay đổi. Góc là liên tục; số lượng/mode rời rạc dùng scatter.
- Thư viện dùng `previews/v64`; v62 giữ lịch sử. Sau đổi nguồn renderer, chạy `scripts/generate-thumbnails-v64.py`, rồi check `catalog-previews-v64`. Entry/app/views/lab-loader và chuỗi scene dùng64; banner/style62 giữ nguyên. Không sửa hash manifest để né tái xuất.
- Chủ dự án xác nhận CHƯA có Firebase, chỉ chuẩn bị tích hợp/hướng dẫn. `auth-config.js` giữ `enabled:false` tới khi có Web config công khai và provider/domain đã bật. Xem `docs/AUTH_SETUP.md`. Không cần service account/client secret. Google OAuth/email thật CHƯA nghiệm thu; chưa cloudsync, không thay khóa thpt.
- SDK cục bộ sinh bằng `npm run bundle:auth` (Firebase13.1.0/esbuild0.28.2); vendor sinh bị gitignore. `npm ci` không tự tạo SDK; preview cần bundle và KaTeX theo workflow. CSP chỉ mở đúng Google helper origin khi auth bật. Scanner chỉ cho đúng Firebase Web key đã xác thực trong auth-config, không cho các khóa khác.
- Browser checks tùy chọn: `browser-concepts-auth-v64.py`, `browser-observation-v64.py`, `browser-catalog-v64.py`, `browser-auth-sdk-v64.py`. Chromium/SwiftShader, không iPhone/Safari thật. Giữ các audit JSON lịch sử khi npm check sinh số đếm; bằng chứng mới ở `docs/experiments-v64`.

## Quang học và độ rõ v65

- Xem `docs/OPTICS_V65_REPORT.md`, `OPTICS_SCIENCE_V65.md` và `docs/optics-v65/`. Thêm 11 ID quang học vào phạm vi cải tiến (cộng dồn 132; 168 chưa thiết kế lại riêng). Giữ 13 hash khoa học/catalog/phiên của baseline v64.
- `optics-geometry-v65.js` là hình học thuần; `optics-scenes-v65.js` giữ mesh/material/buffer khi cập nhật. Một tỉ lệ x/y; đường ảo nét đứt; không vẽ tiêu điểm hữu hạn ở D=0, không dựng ảnh cuối hữu hạn cho kính lúp/thiên văn/hiển vi đang ngắm vô cực. Xấp xỉ gần trục và giá đỡ/khe minh họa có chú thích.
- 95 biểu đồ HTML/SVG vẫn có; 11 bài quang học thêm chú giải native details ngoài canvas. `relation-sampling.js` chia đường đúng cực điện thế, phân biệt số lượng rời rạc với góc liên tục. `observation-labels.js` có 61 cặp tên trục EN; định dạng số không đổi số tính/phiên.
- Bỏ texture chữ của plot 3D đã ẩn. Rig quang học chỉ ẩn caption chồng ở mặt trước 2D, giữ handle và nhãn 3D. Locale pill đổi màu ngay, chỉ transition box-shadow; sách đã kiểm giữ trang/zoom/mục lục.
- Previews hiện hành `previews/v65` đủ300 ảnh actual LabScene, không xóa v62/v64. Generator `scripts/generate-thumbnails-v65.py`; manifest kiểm nguồn/hash qua `checks/catalog-previews-v65.mjs`. Renderer thay đổi phải xuất lại, không vá baselinehash.
- Chuỗi entry/app/views/scene và observation.css dùng65; banner/app.css/banner-title.css giữ62. `language-ui`, `language-pill`, `book-language` dùng65 để cập nhật dịch quang học/độ tương phản.
- Kiểm mới vào npmcheck: optics-science/visual/interface, relation-sampling, observation-hardening v65. Browser tùy chọn: browser-optics/catalog/observation-v65.py. Có review physics/UI/QA/textbook, chưa phần cứng iPhone/Safari/GPU hay phản biện toàn300 bài. Firebase vẫn tắt, chưa OAuth thật/cloudsync.

## Vòng tròn tương tác và ngày/đêm v67

- Xem `docs/PHASE_APPEARANCE_V67.md` và `docs/phase-appearance-v67/`. Vòng tròn main được tích hợp ngay `.stage-viewport`, cùng clock của mô hình; không thêm mô hình thứ hai. Desktop cạnh nhau, mobile xếp dưới trong cùng vùng tương tác.
- Chọn pha xử lý cuối chu kỳ không trọn; vận tốc chiếu đúng thành phần ngang của tiếp tuyến, không thêm độ dài giả. Kiểm243 trạng thái SVG và1.449 trạng thái engine trong npmcheck; review độc lập physics/UI/books/QA thực tế đã thực hiện.
- Ngày/đêm là `appearance-v67.js`/`lab-extras-v67.css`, khóa `quanh-appearance-v1`. Token đêm phải áp cảhtml/body do token gốc khai báo trênbody. Giữ màu ảnh gốc và số liệu; sách theo locale qua root.lang observer. Các nhãn EN đại lượng chung không được chèn đơn vị từ thí nghiệm khác.
- Các kiểm browser9width/pointer/keyboard/CDPtouch là Chromium/SwiftShader giả lập; không iPhone/Safari/Android thật. OAuth/email thật và nghiệm thu giáo viên toàn300bài chưa hoàn tất. Trạng thái triển khai xem PR43/Actions.

## Bố cục và biểu diễn dao động v69

- Xem `docs/STUDIO_V69_REPORT.md`. V67 bị chủ dự án phản hồi cả bố cục lẫn cách diễn tả; v69 chuyển sang một SVG thật có đường chiếu từM/H xuống vật lò xo cùngx/thang±A. Không coi kiểm contrast/chạy đúng là chứng minh thiết kế đẹp.
- Defaultdaođộng làLiênhệ; 2D/3D vẫn giữmodelcũ. KhóaUIriêng `quanh-shm-view-v69`, không thêm schema phiên. Linked không tải renderer lúc vào mới và không cập nhật/render model3D khi đã ẩn; PNG xuất SVG hiện hành.
- `studio-v69.css` tổ chức chrome chung và ordermobile bằngdisplay:contents, không clone/move các node trạng thái. Chạy/Ghi điểm trước phần mở rộng; ngày/đêm nằmheader. Header sách mobile2hàng; giữ font/brand/banner/media gốc.
- Kiểm mới `shm-linked-v69.mjs` nằmnpmcheck. Browser mới `checks/browser-studio-v69.py` thay phạm vi kiểm default3D của harnessv67; nó kiểm cảLiênhệ, 2D/3D, PNG, fullscreen/menu,9widths. Các scriptbrowserv67 là mốc lịch sử, không dùng kỳ vọngdefault3D của chúng để hoàn tácLiênhệ.
- Fullscreenfocus phải xét TẤT CẢ ancestor details đóng. Popupplayback/studymode đóng khi nhấn ngoài/Escape. Các báo cáo ghi rõ phạmvi kiểm độc lập và giả lập; chưa thiết bị thật/nghiệmthu toàn300bài/OAuththật.

## Trợ lý AI và màu đêm v70

- Xem `docs/NIGHT_AI_V70.md`. Lỗi ảnh người dùng là nền chat trắng cố định trong khi chữ kế thừa theme đêm; `assistant-theme-v70.css` ghép màu cho mọi trạng thái chat. Không sửa JS/khóa/provider.
- `lab-extras-v67.css?v=70` dùng xám trung tính thay xanh xám; giữ màu khoa học/ảnh/font/banner. Sách có token book riêng, loading/error/fullscreen cùng theme, scan giữ gốc.
- Browser checks `browser-assistant-v70.py` và `browser-night-v70.py` dùng transport giả lập; không coi là inference thật hay phần cứng iPhone/Safari.
- Backend Sites riêng đã sửa CORS cho physicslab.tech và origin GitHub cũ ở version8/source7bb4f333546e38d013718e1a20d31fcc09f52227. `/health` configured Gemini, inference thật đã trả I=0.5A trong phiên cấu hình. Bản sao `server/ai-handler.mjs` tại GitHub chưa được đồng bộ với Sites; không triển khai bản sao cũ đè lên backend hoặc suy ra Pages triển khai server.

## Thư viện trung tính v71

- `catalog-theme-v71.css` chỉ scope thư viện, ghép nền/chữ/focus cho search wrapper và input; dùng selected cho nhóm lớp, favorites/recent; chủ đề ghost với trạng thái chọn rõ. Không đảo màu ảnh preview.
- Các button lớp học trên home và catalog trùng data-grade; browser harness phải scope#library để tránh nhấn nhầm. Xem docs/CATALOG_V71.md và PR phát hành để biết nghiệm thu thực tế.

## Đặc tả 300 phiếu v72 — nền tảng A/B

- Nguồn Word người dùng được nhập đủ300ID vào sources/specification-v72, tracker docs/spec-v72/coverage.json. Xem docs/SPECIFICATION_V72_REPORT.md; yêu cầu đề xuất không phải bằng chứng mọi bài lỗi. Không đóng phiếu giáo viên/thiết bị khi chưa có xác nhận.
- Phiếu inquiry-v72 gắn sau mô hình, native details, trường do người học viết, khóa cục bộ riêng từngID, không gửi AI/cloud; xuấtJSONthô. Không thay schema phiên hoặc các ghi chép cũ.
- analytics?v72 nhóm điều kiện từ snapshot s/c, không khớp gộp khi khác/thiếu điều kiện; giữ mọiđiểm. Kiểm soát t khi trục khôngphảit, phân biệt initialparameters và dependentcolumns để không tạo hồi quy giả.
-208 đối chứng số học8bàilõi; khôngđổi solver/renderer/previews. C/D/E và thẩmđịnhsưphạm chưa hoàn tất. Browser mô phỏng khôngchứngnhận Safari/iPhone thật.

## Audit 52 bài gốc còn lại v73

- Xem docs/SPECIFICATION_V73_AUDIT.md; checks/spec-core-mechanics-v73.mjs và spec-core-discovery-v73.mjs bổ sung oracle cho 009–060, tổng60ID đã có đối chứng trong v72–v73. Không đổi solver/renderer/ảnh/runtime.
- Known issue mở: damped.envelope là hệ số suy giảm a exp(-beta t), không phải strict upper bound của nghiệm v0=0; x/v/energy kiểm đúng, trường chưa hiển thị. Không gọi mọi trường đã đúng chỉ vì numeric tests PASS. Tracker lưu rõ và giữ mọi giáo viên/thiết bị/chương trình pending.

## Sửa đường bao và nhãn quang học v74

- Xem docs/FIXES_V74_REPORT.md. Damped.envelope là |a|ω0/ωd exp(-βt); decayCoefficient giữ aexp(-βt) cũ. Không đổi x/v/acc/energy/table. Independentphysics review108108states,1719contacts,540540valuesbitwiseunchanged; tests28463assertions. MiềnUIvẫndướitớihạn.
- Nămnhãn lensEN cònthiếu và accessible names đượcghépcặp exact tronglanguage-ui. ClockvisualOnly syncvisible/aria-valuetext/aria-label ngaylocaleevent vàrefresh, khôngadvance/rebuild. Khôngdịch notes/AI/math.
- Previews/v74 actual300captures sourceStabletrue,300/300imagebytesgiốngv65. Giữoldsnapshots. Activeguard catalog-previews-v74; generatorv74. Modulecachegraph74; khôngresetbaselinev64, reviewedexactchanges trongconcept-corrections-v74 vàscientific-corrections-v54.
- UI4/4+ARIA2/2, QA8/8+ARIA2/2PASS Chromiumemulation. HaiP2khác cònmở: coordinatelegendVIvàsharedobservationnightcontrast, trackerghi rõ. KhôngcoilàfullEN/WCAG/hardwareacceptance.

## Chú giải và quan hệ nền tảng v75

- Xem docs/SPECIFICATION_V75_REPORT.md. observation-theme-v75.css ghép cặp màu theo ID để bỏ outerwhite trong night; theory/currentkey khớp curve/marker; bảngstickyheader/note/ticks/axes/focus đều theo theme. Exactcoordinatelegendtranslation chỉlanguage-ui, không sửa renderer/science/image. Cacheboot/app/language75, scientificmodules/previews74 giữ nguyên.
- Oracle nền tảng lấy đúng61ID sau60gốc với extra!==true, hai nhóm31/30 kiểm5489so sánh độc lập. Tracker121córeference; voltmeter_design PARTIAL miền vật lí: Umax<IgRg trả điện trở phụ âm chưa báo invalid. Không kẹp về0 hoặc coi numericPASS là validpassivedesign. 179ID cònchưađốichứngriêng, giáo viên/thiết bị/chương trình đều pending.

## Trải nghiệm sản phẩm v76

- Xem docs/PRODUCT_UX_V76.md. product-ux-v76.css/ books-ux-v76.css giữ brand/banner/font/photos/science nhưng compact header/cards/shelf/readingcontrols và sửa luồng mobile.
- Toolbar hiện có là destination Mô hình/Thông số/Dữ liệu ở<=620px; params/data phải mở rồi focus, không toggle khi bấm lại. Không tựcuộn mỗi lần ghi. Không bật bàn phím số trên coarsepointer chỉ vì mở params. Mobilecontrols co nội dung, dữliệu1row co theo bảng; nav không che chat/fullscreen/editing/toast, touchPresent cóExit.
- Nativeplaybackdetails mọi bài: desktop mở/summaryẩn, mobile đóng/summaryhiện. canDismissWorkspaceMenu phải SKIP desktop playback ởoutsideclick và cả2Escapehandlers; resize qua620 đồng bộ open. Teachingtools được chuyển node khi đổi kích thước, không clone.
- Desktopcontrols resize thật300–560px; đừng phục hồi clamp340 cũ. Kiểm Browser mới browser-product-ux-v76.py, books review nguồnstate riêng. Không thay schema/session hoặc solver/renderer/previews.

## Hồ sơ tài khoản v78 (10/11/2026)

- `docs/account-profile-v78.md`: profile card, avatar chữ cái, sửa tên bằng Firebase updateProfile, header tự nhận phiên sau reload; Google SVG không còn viền đen từ CSS chung.
- UI/SDK query v78, local Firebase bundle phải export updateProfile; không dùng SDK cache v64 cho tính năng sửa tên.
- Quản lý/xóa tài khoản thu gọn, giữ xác nhận và dữ liệu phiên thí nghiệm. Kiểm thử adapter/DOM mới nằm trong npm check; browser-account-profile-v78.py dùng SDK fixture và Chromium, không khẳng định Google OAuth hay Firebase production đã nghiệm thu.

## Hoàn thiện UI/UX Phase 01 v79 (10/11/2026)

- Đối chiếu Word chủ dự án và triển khai P0→P1→P2 trong docs/UI_UX_SPEC_V79.md; ui-foundation-v79.css giữ nhận diện/mô hình, tăng44px/cỡ nhãn/focus và bound data. Mobile placeReadouts chuyển cùng node sau controls, restore khi desktop/fullscreen/present.
- Sách hiện tên bài đang đọc/đọc tiếp theo trang đã lưu; getReadingContext() cung cấp metadata cho books-assistant-v79.js. AI không có OCR nội dung sách mặc định; không được bịa nội dung trang quét.
- AI giữ lỗi theo ngữ cảnh và vị trí cuộn; hồ sơ tải ảnh Google HTTPS allowlist với fallback chữ cái. Chat vẫn trong memory từng trang, không thêm storage/backend.
- Entry JS/CSS v79; SDK Firebase vẫn v78 vì export không đổi. Giữ40bài chính+260bổ trợ và đủ388trang. Checks mới book-ux-v79/assistant-ux-v79/profile-avatar-v79 nằm trong npm check; browser-ui-spec-v79.py kiểm ma trận sáu width và fixtures, không chứng nhận Safari/thiết bị thật.

## Tinh chỉnh thị giác v80 (10/11/2026)

- Header chung qua header-ui-v80.js/css: giữ node/listener, chờ locale/account/theme mount rồi gom tiện ích vào native details; Library/Books/AI hiện rõ, tài khoản truy cập trực tiếp. DOMorder đổi theo720px; dropdown nằm dưới toànheader mobile. Phải giữ reset specificity của reading-header cũ và clip-path avatar. Trình chiếu/in ẩnheader như cũ.
- workspace-polish-v80.css làm nhẹ khung/parameter, phân cấp Chạy–Ghiđiểm và thẻ; account-polish-v80.css chỉnh identity/form. Không đổi science/assets/session. Xem docs/VISUAL_V80.md và VISUAL_V80_UI.md.
- Bỏ append AI cũ ở books-assistant-v79.js, entryquery80 (tênfile giữv79). Headernormalize phụ trách thứtự; đừng khôi phục appendcũ gây race. Entrypoint mớiselfhost, không thêmSDK/backend.
- header-ui-v80.mjs thêm npmcheck; browser-visual-v80.py kiểm headerutility và workflow. Chỉ báo deployed sau Pages thành công, không đồng nhất browseremulation với thiết bị/Safari thật.
- QA v80:64/64 browsercasesPASS,0pageerror; includes utility action listeners/VIEN/theme/active nav, signedavatar clipping, numericcontrast andpresent/print. Fixture/emulation scope ghi docs/VISUAL_V80.md, không gọi là Safari/physical acceptance.

## Trạng thái dữ liệu và phục hồi UI v81 (11/11/2026)

- Xem docs/UI_UX_GAPS_V81.md: empty/othermode/nonfinite graph UI, nhãn trụcHTML ngoàiSVG và caption điểm thực. Không sửa analytics/plot-grid/science. #graphEmptyCTA dùng actionrecord cũ, focus sau thao tác tới điểm thực; helper giữ nút khi refresh cùng trạng thái.
- workspace-insets-v81.js đo toolbar thật, CSStextresize xếpicon trên chữ và reserve đáy/toast. Observer chỉ theo #main directreplacement/ResizeObserver, không theo từngtick/ảnhSVG; route/chart/chat giữ hành vi v79/v80.
- #bookError/#retryBook giữ cùngnode cạnh trang sách, lỗi không nằm dưới vùngtrống; ảnhthaythếlỗi giữ trang/zoom đã tải. Bookreader/helper/CSSentryquery81.
- AI kệ sách có nhãn/gợi ý đúng; localehelper microtask tránhdoc.lang cũ. Lỗi pending lưu sourcekey; offcontext dùng thông báo tạm, không ghi đè lỗi currentkey.
- assistant-navigation-v81.js chỉ cảnh báo link tải tài liệu mới khi có chat/pending/draft/ảnh; không persistence/backend. Currenttextarea authoritative thay stale draftMap; sameURLnopasthash brand/kệ sách reload phải guard, explicitfragment SPA không guard. Mởtabmới nativeanchor noopener giữ tài liệu nguồn; không tuyên bố chat chung hoặcBack/reload restore.

## Khả năng truy cập bảng và tương thích v82 (12/11/2026)

- Xem `docs/ACCESSIBILITY_V82.md`. `accessibility-v82.css` nạp cuối index, chỉ scope bảng trong lab: ghép nền/chữ sáng/tối cho header/cột đầu/nút/dòng chọn. Giữ các màu khoa học; tối header từ1,09 lên11,17:1, selected9,94:1 trong bảng24dòng đã đo.
- `#graphOptions.dataset.electricMode` là cache, không phải nút. Hai chỗ đồng bộ selected/aria-pressed trong app phải dùng `button[data-electric-mode]`; không mở rộng lại selector khiến div nhận trạng thái nút. Table-scroll có tên+tabindex+role region. DOM regression đã thêm vào checks/dom.mjs, có trong npmcheck.
- Entry boot/app query82; các module/model/previews không sửa. Banner hash gốc giữ nguyên, normalize chỉ bỏ đúng link stylesheet mới.
- Firefox tái hiện thêm chữ sáng/nền sáng ở rendererNotice và selectedState tối; CSS82 ghép cảnh báo/nút và thông báo khôi phục dòng. UI đo Firefox thực cảnh báo9,00/10,11:1 sáng/tối, selectednotice10,08/9,46:1. Không đổi hidden hoặc cách ghi/khôi phục số liệu.
- `browser-accessibility-v82.py` dùng axe-core4.10.3 cài ngoài nguồn, truyền `--axe-path`/AXE_CORE_PATH; hỗ trợ Chromium/Firefox/WebKit. Báo cáo giữ `incomplete` riêng, không coi axe0violations là WCAG certification. Các div có tên ở bookToolbar/bannerlinks và quan hệ tới accountdialog đóng cần rà soát thủ công; xem giới hạn trong báo cáo.
- Browser/axe/thư viện hệ điều hành dùng kiểm thử nằm ngoài git. Không suy từ WebKitheadless ra Safari/iPhone thật hoặc từ authfixture ra OAuthproduction.
- UI+QA đã review thật: 72trạng thái cuối trên Chromium156/Firefox153/WebKit26.5 không có axeviolation/JSerror. RawChrome6actionabilitytimeouts vàFF4contrastfindings giữ nguyên, chỉ thay kết quả từngca bằng targetedrecheck thành công; không nói lượt đầu tất cảPASS. 126incomplete làruleinstances lặp lại, không chứng nhận fullWCAG. Chi tiết/provenance/giới hạn trong báo cáo.
- Trước phát hành: npmcheck exit0 trên Node24.22.1, security/diffcheck đạt. Báo cáo audit sinh tạm đã restore; không commit KaTeX/work. Chỉ xác nhận cập nhật web sau Pages thành công.

## Trang chủ và logo v83 (12/11/2026)

- Xem `docs/HOME_NAVIGATION_V83.md`. Chủ dự án xác nhận hai vấn đề: logo về trang chủ làm lỗi giao diện và banner/chữ quá lớn. Wordmark home bị CSS overlay cũ ép trắng trên nền trắng của header mới (1:1); header-ui-v80.css ghép wordmark/b với --header-ink ở sáng/tối. Không xóa hoặc thay logo.
- HeaderUI đổi riêng logo app sang href="#" qua router hiện có, không tải lại tài liệu/tài khoản/AI. Logo reading-header giữ index.html/native navigation nên guard rời tài liệu vẫn hoạt động. Không đổi route/app.js hoặc schema storage. HeaderCSS/JS query83 trên index/books.
- home-layout-v83.css chỉ tải index, compact normalhero và title; hai semanticrows vẫn cùngfont/cỡ/giãn dòng. Headerheight đo thực bằng ResizeObserver với guard giá trị, cập nhật --quanh-header-height; không đo mỗi tick lab. Cleanup disconnect+resize listener có DOM regression. Hero autoheight cho text lớn, không cắt nội dung chỉ để ép vừa viewport; fullscreen tách bằng :not(:fullscreen).
- Giữ SHA gốc media/markup/lifecycle/app.css. V83 là geometry stylesheet mới theo yêu cầu người dùng, normalize đúng link mới trong check bảo toàn và không reset baselinehash. Banner không còn được mô tả là hình thức bất biến.
- Agent ui/qa/ai/textbook thực sự đã rà soát phạm vi liên quan. AI fixture chứng minh giữ pending/thread/draft/ảnh trong same-document app; sách vẫn crossdocument. Back từlogo sách giữ page25; zoom150%→100% là hành vi có sẵn, chưa đổi lưu trữ và không được tuyên bố đã giữzoom.
- Normalhero desktop680/mobile480 và title18–64px; autoheight cho chữ200, mobilefullscreenbutton ởgóctrên để tránhCTA. UI14VIENgeometry+stress đạt; QA18Chromecases+phone2, FF/WK8ca mỗi engine qua targetedrecheck. Lượt đầu FF/WK assertion nhầm CTAđộng và FFWebGLheadless thiếu, giữ báo cáo thô; không nói đã sửaGPU. Xem provenance/giới hạn trong report.
- npmcheck exit0, security484publicassets/headerDOM/bannerfreeze/diffcheck đạt. Restore auditJSONsinh trước commit; fetchmain, không forcepush, chỉ xác nhận web sauPages thành công và kiểm tra live.

## Mở rộng Level 3: P0 + pilot nhiệt v84 (12/11/2026)

- Nguồn mới được lưu có hash trong `docs/level3-v84/`; đọc IMPLEMENTATION_REPORT/ARCHITECTURE/PHYSICS/QA_REPORT trước tiếp tục. Không coi 300 entry là 300 lab L3. Audit snapshot6aba10b:300ID/300lessons/388pages/85TOC/301audio;221automaticparameter,63timeoutput,9visualOnly,7khôngthấyoutputđổi. Triage riêng299bài cònchưa làm.
- Hai hoạt động mở rộng trong CÙNGIDcalorimetry qua #lab/calorimetry?l3=ice vàsolid; routecũ khôngquery vẫntrộn2nước. Linklaunchởheadinglab. Boot/appquery84, assistant84; thermalmodules/CSSlazychỉvàopilot. Khôngsửaoldsolver/renderer/previews/AIbackend.
- Core `dist/l3/`: validatedthermalfinite2nodes, dụngcụ/geometrymetres,pointercapture+keyboard+2touchcamera, probeactualcontact/lag, manualentrytáchtruth, traces1s, trials/CSVJSON/schema/legacy,protocolVIEN. Water/ice placementandpourray không lấytemperature từpixel. Khuấy đổi tốcđộ khôngđổiTeq. CompoundphysicsstateCelsius làaffinecoordinate, differencesK/exportthermometerK.
- Storage riêngquanh-l3-calorimetry-{ice,solid}-v1; khôngclearoldkeys. ClassicJSONgiữriêng vàxuấtnguyênpayload, khôngmạođổiđá. Importvalidatekiểu/mode/mass/pose/camera trướcreplace. Undo chuẩn bịđánhundone vàrestoreconditions/positions; sốliệuđãghi khôngxóa. Setupchangedafterexchanges khôngtựđạtcontrolledrepeat.
- Contactđầu dò sync từactualtip/waterline/bath/solidgeometry, kểcảvậtdichuyển; JSONcontradictoryposebịtừchối. Tongsnhấcvậtsaucânclearscaleload; actualhandlepourfromABOVEmouthvẫnnhậnnước đúng. Palette/context chỉhiệnthao tácphùhợp, hitadapt45pxqua zoom.
- Audit trạngthái:0PASS/1PARTIAL(calorimetry)/299NOTTESTED/0BLOCKED. Gate01–08/F1–F4partial; F5/teacher/deviceNOTTESTED. Chỉmarkmanualreviewcóbằngchứng; generatorpreservesacceptance vàrejectPASSthiếugate. `npm run check:level3` làbộnhanh; fullcheckcó3checkmới. CIcheckfetch-depth0 đểđọcgitsnapshotbaseline; khôngresetbaselinevìCIcheckoutnông.
- Dashboardlocal/offline `dist/review/level3-v84.html` intentionallyremovedfromPagesbyexistinghardener. KhônghứaURLreviewlive. CuratedJSONCSV/images/verificationhashescommittedtheoyêucầuLevel3; legacygeneratedauditJSONsinhdo npmcheck vẫnrestore, khôngcommitKaTeX/work.
- Physics61503assertions residual~1.317e-9J/9.55e-15kg; N01Teq29.0996085°C,N02iceleft.04994012kg. Browser12caseaggregate+targetedcontactfollowup sourcehash riêng (khônggọi13samehash), UI/AI/pedagogysoftwaređãreview. ChưaCFD/calibratedrates/hardware/teacher/performanceP95/30FPS, pilotchưađạtL3đầyđủ.
- Fullnpmcheckexit0 vàtargetedfinalchecksđạt; xemCI/Pages+livesmoke saupush trước khẳngđịnhđãcậpnhậtweb. Khôngchuyểntrạngthái299bài bằngscript.

## Bàn thí nghiệm 3D v85 (13/11/2026)

- Chủ dự án yêu cầu 3D thật, SVG v84 chưa đúng ý. `thermal-three.js/css` dùng Three.js/vendor hiện có, WebGL mesh/camera/raycast; pilot mặc định3D, có lựa chọn2D và fallback khi thiếu/mấtWebGL. `thermal-pilot.js?v=85` lazy mount vớigenerationguard; destroy renderer/controls/listeners/geometry/textures khi rời trang hoặc rebuild. Không đổi300ID/legacy solvers/AI/auth/books.
- Giữ cùngphysics/action/notebookv84. Canonicaly làchiều cao mặt cắt, khôngphảiđộsâubàn: worldX=(x-400)/1000,Y=(348-y)/1000,Z0. Tooldragtrênmặtphẳngđứng; cameraorbitfronthemisphere. Probeorigin=tip, stir tip+10canonical, cup .z=-angle vàspout(+55,-50). Rimworld.192/canonical156, fullwater.176; sharedpourTargetAtnayrejectspoutdướivành. Khôngtuyênbố6DOF/fullsolidcollision/CFD hoặc hìnhSIđúngtỉlệ.
- Rendererreading lấyobserve(state), khônglấytexture/pixel. Waterfill/ice từmassmodel. Tùychọn`quanh-l3-view-v1` vàcamera`quanh-l3-camera-{activity}-v1` ngoài schema dữliệuvật lí; bỏ2Dcamera/sessioncũkhôngđược. Reload/import/switchviewgiữsốđo. Legacybrowserharnessv84chọnexplicit2D đểkiểmtươngthích.
- Xem `docs/level3-v85/IMPLEMENTATION_REPORT.md`, QA_REPORT/PHYSICS_REVIEW vàevidence. ChỉcalorimetryPARTIAL(2activities),0PASS/299NOTTESTED/0BLOCKED tổng300; 3Dkhôngtựnânggate. Giáoviên/thậtdevice/P95/30FPSchưađượcnghiệmthu; ChromiumSwiftShaderkhôngphảiGPUhardware/iPhoneSafari.
- KhiđónggóigiữKaTeX/workngoàigit, restorelegacygeneratedauditJSON; fetchmaintrướcpush; xácnhậnPages/CI+livesmoke thực tế trước khẳngđịnhwebđãcậpnhật. Báocáokiểmthửv84làhistoricalsnapshot, khôngghiđèhashcũbằngv85.
- V85 thực gọi ui/qa/physics; source3D đóngbăng b43a9eae…;8/8browsergroups đồngnhấthash,5ca2D compatibility,4UIviewports/modes;61503oracle/fullnpmcheck exit0. Security306HTML/496publictextassets. Giáoviên/device vẫnNOTTESTED. GitHubCI/Pages/live được kiểm riêng saucommit.

## Gia cố nhiệt lượng kế v86 (13/11/2026)

- Phạm vi mới nhất: chỉ hai hoạt động A/B thuộc `calorimetry`, không nhân rộng299ID. Đọc `docs/level3-v86/IMPLEMENTATION_REPORT.md`, `PHYSICS_REVIEW.md` và `QA_REPORT.md` trước khi sửa tiếp.
- `thermal-collision.js` kiểm hình bao thân/vòi cốc và sweep kéo/xoay đối với mặt bàn, thành/đáy/vành bình cố định. `thermal-pilot.js?v=86` dùng cùng ràng buộc cho2D/3D/keyboard/precise và trước rót; không tự sửa pose cũ. Nút khôi phục cốc chỉ dành cho pose sai và giữ vật chất/số đo. Cancel/visibility/pagehide không ép góc về0. Không gọi đây là collision3D tổng quát: khe hở theo bán kínhZ, dụng cụ khác và hình học/dung tích còn thiếu.
- `validateState` kiểm hữu hạn và đối chiếu `waterVolumeM3`, `energyResidualJ`, `massResidualKg` với ledger; không đổi equations/schema hoặc tự chữa import. Giới hạn5000events áp trước các tác động mới và trong appendEvent để tránh backup không đọc được.
- JSON xuất phiênRAM; `Sao lưu bản gốc` xuất nguyên byte bản lưu không đọc được. Chưa backup bản gốc thì chặn nhập thay bản lỗi; quota giữ bản trước, vẫn xuấtRAM được. Chương trình xác nhận yêu cầu download, không chứng minh người dùng đã lưu đĩa.
- `npm run check:thermal-v86`:7175ca geometry+16sweep và58valid/56invalid/62invalidimports. Browserharness mới kiểm sourcehash ổn định,4contexts collision A/B×mouse1440/CDPtouch390,5000event,malformedimport/recovery,3D journeys/lifecycle/fallback; companion storageharness4ca desktop/mobile. Xem kết quả cuối trong QA report và bằng chứng, không suy diễn từ mô tả harness.
- Agent thực gọi: `thermal_collision86` (geometry), `thermal_review86` (independentphysics/data), `thermal_qa86` (UI/browserQA); root tích hợp và kiểm storage. Giữ0L3PASS/1PARTIAL/299NOTTESTED/0BLOCKED. Thiết bị thật/giáo viên/P95/FPS chưa nghiệm thu.
- Cache index→boot→app→pilot/physics dùng86. Không đổi các renderer cũ hoặc preview300bài. Worktree lịch sử có circuit/deBroglie chưa commit phải được giữ riêng; không reset. Không commit vendorKaTeX,work,node_modules hoặc auditJSON sinh lại. Fetchmain trước xuất bản, chỉ xác nhận live sau CI/Pages và kiểm trực tiếp.


## Hiệu chuẩn nhiệt lượng kế v87 (14/11/2026 UTC+7)

- Đọc `docs/level3-v87/IMPLEMENTATION_REPORT.md`, `ARCHITECTURE.md`, `QA_REPORT.md` và evidence trước tiếp tục. Vẫn cùngIDcalorimetry,0PASS/1PARTIAL/299NOTTESTED/0BLOCKED; không nghiệm thu300 bài.
- GeometrySI64gon theo capacity, cupgravityclipping, watermesh trừ samplevoid; dùng chung2D/3D/contact. Newpuremodule thermal-geometry.js; registrylegacy không sửa. TooldragXY/camera3D, spatialenvelopes códepth/sweptpath; không6DOF/CFD/fullrigidbody.
- Newoptionalphysicalmarker thermal.geometry.v2 cho displacementcapacity và tràn theo Archimedes/grounding. Tràn xử lý cảaction và melting mỗi substep. Xả lấy tỉ lệ hai thermalnode vớienthalpy riêng, tránh emptynear gâyfreeze; đây xấp xỉ đại diện, không dòng tràn cục bộ phân tầng. Legacy marker vắng đọc theo semantics cũ, không tựsửa dữliệu.
- Phiêngeometrycũ: backup byteexact trước autosave bằngkeysession+timestamp không trùng, reconcilecontact đầu dò theo geometrymới nhưng không đổi pastreadings/pose; quota chặn ghi primary, currentRAMJSON và originaldownload giữ dùngđược. Lỗi compartment/ledger bị reject, khôngrepair.
- Sourceice cube theoρ917; phầntrongbình aggregate tươngđương. Input viên1–100g không épviênlớn cho vừa. Sample1g cókẹp đúnggeometry; emptytongs không cân/chuyển sampletừxa, heldsolid khôngrecoverriêng. Thảbàn cầnđường rơi trống; heatbutton khôngteleportvật vào bể.
- Stage cóCậncảnh bình/cân/nhiệtkế; kiểmkhuấy theoacceptedpath, framedtbacklogkhôngrơithờigian; conditionsSI đánhdấu spill/meltingSpillMassKg/setupChangedDuringExchange, không tựđạt controlledrepeat.
- QA cuối và linksCI/live ghi trong QA_REPORT/PR. Báo cáo cũ trong work/ có thể superseded do review phát hiện thêm bug; chỉ dùng manifest cuối đồng nhất. Không suy headless/CDPtouch ra iPhoneSafari thật/P95/FPS/giáoviên.

## Cầm que trong bình và bài Nhiệt dung riêng v88 (15/11/2026 UTC+7)

- Lỗi user là không GRIP/KHUẤY được, không chỉ che hình. `thermal-picking.js` tính khoảng cách CSS tới cả thân que/đầu dò;3D không ưu tiên bình/nước trong suốt;2D dùng pickTarget trước lựa chọn container. Chỉ lựa chọn palette tường minh phân biệt handheld chồngpixel, không xuyên vành/cân/mẫu đặc. Physics và schema/sessionkey không đổi.
- Bỏ floatingname labels/SVGname/ring lớn; giữ accessiblepalette và số đo. WaterFrontSideopacity.27/depthWritefalse/depthTesttrue; que có grip/vật liệu rõ,2Dstrokeaccent. Không fakealwaysontop hay nắn geometrySI để né lỗi.
- `#lab/specific-heat` alias→solid trong cùngIDcalorimetry. Bookgrade12lesson4pages22–25 cóCTA; sourcecatalog/scans/TOC khôngđổi. SearchaliasVIEN vàclassiclaunch dẫn đúngsolid. Cácoldroutes/data vẫnđọc nguyên, ice là mục tiêu riêng, không gắnnhầm csolid.
- Cache index→boot→app/pilot/view/core/three/picking88; books directreader vàassistantimportreader cùngv88 đểdedup. ChỉimportURL củabooks-assistant đổi, không đổiAIlogic.
- Xem docs/level3-v88/IMPLEMENTATION_REPORT.md vàevidence. Beforeprovenative khônggrip/khôngstir; after thựcchạmque trongnước khiđangchọnbình. Giữ0PASS/1PARTIAL/299NOTTESTED/0BLOCKED; chưahardware/teacher/P95/FPS/WCAG certification. Không dùng reporttrước sourcefixcuối đểgắnPASS toàn bộ.

## Kéo/khuấy và nhiều lần thả đá v89 (17/11/2026 UTC+7)

- Đọc `docs/level3-v89/IMPLEMENTATION_REPORT.md` và evidence trước sửa tiếp. Phạm vi vẫn hai hoạt động trong ID calorimetry; alias specific-heat là solid, không đổi thành bài đá. Giữ 0PASS/1PARTIAL/299NOTTESTED/0BLOCKED.
- `thermal-motion.js` giữ scientific sweep làm nguồn kiểm tra; lấy safe prefix + tối đa một tangent leg đã sweep, rotation bisection; không teleport pose cũ sai. Input/stir xử lý mọi mẫu đồng bộ, paint gom RAF, 3D không ghi SVG ẩn; refreshThermalReadouts tách khỏi render2D. Không suy CPU pointerburst thành P95/FPS thật.
- Autosave dirty/throttle, không serialize khi capture dụng cụ, finish/cancel/destroy flush rồi lưu. 2D và3D có callback true/false. Import thành công phải dirty=true trước build/save, kể cả phiên cũ đã sạch. Browser storage kiểm giữ1800ms zero writes, release1write, clean import/reload giữphysics/trials.
- UI ice mới 100g stock/10g piece, chips1/5/10/20g; core default20g không đổi. Phiên cũ giữ stock/piece/poses, explicit new100gtrial giữ notebook trước. Pickup570, tray495..750; fixture clearbench550 nay trêntray phải đổi475, khôngnới collision.
- Optional ledger `thermal.ice-portions.v1`: accepted addition lưu mass/time; proportional melting khôngregrowoldportion. Legacy firstadd tạo1legacy-aggregate, không giả sốviên hoặc timestamps lịch sử. Validate positive/zero presence + min(1e-10kg,scale*1e-9) remaining sum; import sai reject khôngrepair. Tiny5e-11kg regression và JSON reject đã được QA độc lập xem.
- Renderer chia touching cuboids union đúng aggregate SI, mỗi volume=m/917, không gaps. Giữ cùng water cavity/Archimedes/thermal equations; chưa independent floating cubes, rigidbody/CFD. Getter iceParts làactualmesh, iceAggregate ghi rõ envelopekhôngrender, không dùng envelope làm bằngchứng actualmesh. Đừng đổi sang free cubes nếu chưa đồngbộ hydro/contact/model/oracles.
- Agent thực gọi ice89_implement (physics/ledger), render89_implement (UI/mesh/cache), thermal89_qa_review (independent). QA phát hiện/fix2Dstartcallback, cleanimportdirty vàtinypositive-emptyledger. Full npm/security/browser cuối và CI/Pages/live ghi trong report/evidence/PR khi có chứng cứ; không dùng before-review hoặc accepted trước tinyedgefix làm kết quả cuối.
- Không commit KaTeX cục bộ/node_modules/work hoặc legacy generated audit JSON. Fetch main trước push, giữ thay đổi đồng thời. Chưa nghiệm thu Safari/thiết bị thật/giáo viên/FPS; không tự nâng gate300lab.

## Nước rõ và bàn thao tác đơn giản v90 (17/11/2026 UTC+7)

- Đọc docs/level3-v90/IMPLEMENTATION_REPORT.md/evidence trước sửa tiếp. Giữ 0PASS/1PARTIAL/299NOTTESTED/0BLOCKED. Bình mới vẫn rỗng, nước nằm trong cốc; không tự prefill/đổi số đo để làm hình.
- Water3D có body/surface material groups trên chính triangles SI (opacity.48/.64), không thêm disk/outline hoặc đổi volume/cavity. 2D waterline theo gravityplane, không vẽ khiempty. Giữ chọn que, depthTest và transparent.
- New thermal-assist.js chỉ lập kế hoạch; controller prevalidates everyleg rồi nội suy500ms và sweeps lại, pausedphysicalclock. Manualdrag vẫn có. Plans namedtargets ghi assisted-placement/methodnamed-target, không giả pointerevidence. Probe/stir vị trí và vòng tính từ actual waterlevel/miềnngập, không làm đúng ngầm nếu cạn/blocked/legacyinvalidpose.
- Mainflow Place→Align→Pour/Stop, togglepour qua existing finiteflow/stepTime. Empty auto-stop + unlock; Stop/Escape/Pause không bị eventlimit chặn. Import/renderer/locale/pagehide/destroy cancel trợgiúp và giữ thay đổi đã xảy ra; no implicitdatareset. Assessment cần prediction trước materialtransfer.
- Ice nhanh1/5/10/20g, probe vào nước, rod vào nước rồi vẽ vòng qua actualacceptedpath. Solid nhanhgrip→bath→heat→probe bath→grip→water; probe bath350285 xácthực placementbath tránh chạm mẫu nổi lớn. Quickhelper không bù physics hoặc gắn PASSL3.
- Fullwidthstage, source/vessel waterinventory ghi rõ làstatekhông phải sốcânHS, manualtool/context/mode/precision dưới Dụng cụ&điềuchỉnh; camera/renderer dưới Gócnhìn&hiểnthị; Fit và Pause luôn toolbar; tham sốlượtmới disclosure. VI/EN không đổi schema/sessionkey/SGK/AI/auth.
- Agents water90 (renderer) vàsimple90_review (science/QA) thựcđãgọi. 8corephysics/datafiles byteunchanged so v89. Unit742assertpaths +37mesh/40diagramcases. Finalbrowser/defaultsimplejourneys/advancedregression/nativegrip/viewport/fullnpm vàCI/Pages/live chỉ ghi khi córeportnguồnfrozen; các run-before-review chỉdiagnostic.
- Cacheentryboot/app/pilot/view/three90; vậtliệu/helpers không đổi các scientificcore87/89. Chưa hardware/Safari/teacher/P95/FPS/WCAG certification. Không commit localKaTeX/node_modules/work/generatedlegacy auditJSON.

## Nghiệm thu tự tìm lỗi v91 (17/11/2026 UTC+7)

- Đọc docs/level3-v91/ACCEPTANCE_RUBRIC.md và IMPLEMENTATION_REPORT.md/evidence trước sửa tiếp. Thang điểm chốt trước runtime:9mụcphầnmềm +1mục thựcđịa. Thiết bịthật/giáoviên/P95FPS chưa thử=0; điểm tối đa chứng minh hiện tại9/10 trong haihoạtđộngnhiệt, không là300PASSL3. Tổng L3 giữ0PASS/1PARTIAL/299NOTTESTED/0BLOCKED.
- Đã tái hiện/sửa:LCD bịcắt khi focusbình; cốc+bình rỗng thành ngõcụt; reducedmotion vẫn animate; calculator finiteinputs→Infinity/0 poisonJSON; restore cốcnghiêng vẫn rót nhưngStop/Escape sai;20trials khôngmởtiếp;autosave vượt giới hạn đọc;readonly vẫn sửaRAM khôngphảnánh snapshot. Không tự chấm9 chỉvìđãsửa; xemscore+CI/Pages/live cuối trongPR/báocáopháthành.
- canStopPour căn cứ thựcangle/running/quantity/pose, khôngchỉcờassistedPour. haltPour/Escape dừngcảmanual/restored; không ép thẳngpose khi load. Reducedmotion đi finalpose cùngpath/sweep, oracleđếmposevẽ thay120mswalltime vìtảimáykhôngổnđịnh.
- Camera fitcamera-space8corners inclprobe/rod đangđobình; optionalfocusId nằmtrongviewstorage ngoàiSI/schema. Namedfocus tựrefitresize/reload; manualorbit/zoomxóa focusIdgiữýđịnh. Unit2169 +browserframing/restore. Không sửa vertexSI đểnéclip.
- SESSION_MAX_CHARS2m/WARNING1.4m/FILE_MAX_BYTES6m trongdata-notebook (UTF8bytes≠UTF16chars). Same session/schema/modelversion; giữtype/depth/array/finiteguards. serializekhôngxuấttệpvượthardcap. Largeinputreadonlysnapshotrawexact, khôngprettyexpandminified;JSON/archive byteexact, ghi/chỉnhnotes/mass/calc/exclude/pose/controlsmutating bịkhóa;view/export/newtrialallowed. Growingsoftlimit snapshot antoàn rồipause. Không trim/dropnotes.
- session-archive.js:archiveđầyđủ+verify+index trướcprimaryreplacement;onlyactivateRAMnewsessionaftersuccess. Rollover khi20trials hoặcnearfull, cóconfirmcancel;quota/silentwrite/primaryfailure giữolddata,khôngevictarchive. DanhsáchphiênđãlưutảiJSONvàimportlạibìnhthường. Indexmetadata namespacevalidated,khôngthựcthifile. Storagequotalimit làblockcóthôngbáo vàexport,sẽkhôngtựxóadữliệu đểtiếptục.
-7corephysics/geometry/measurement/protocol byteunchanged; notebookchỉđổipolicy dunglượng+outputguard. Calcguardfinitepositive trướcassign,côngthứckhôngđổi. Agent acceptance91_science tìm4data/controlbugs+readonlyedge,viết6groupbrowser; acceptance91_ux sửacamera+unit. Rootintegration/sourcefreeze/tests/finaldeployment.
- Run-before-review/120ms-flake chỉdiagnostic. ChỉacceptedreportSHAmatchmớitínhnghiệmthu;fullnpmcheckrequired. GiữKaTeX/node_modules/work/generatedlegacy auditJSON ngoài commit;fetchmain+CIgreen+Pages/live proof trước nóiđãcậpnhậtweb.

## Quy trình nghiên cứu V92

- Đọc `docs/level3-v92/IMPLEMENTATION_REPORT.md` để xem phạm vi và bằng chứng. Hai hoạt động trong ID `calorimetry` có rót theo gam, cân hỗ trợ, đo mẫu đang kẹp, lặp cấu hình và so sánh các lượt.
- `pourDose` là trạng thái của thao tác hiện tại. Nó giới hạn lượng truyền ở từng bước theo khối lượng đã rời cốc và được xóa khi dừng, hủy hoặc chuyển phiên. Phần tràn vẫn do mô hình gốc hạch toán. Đường cân và đo mẫu đi qua bộ kiểm va chạm, sau đó mới gọi tác động vật lí.
- `thermal-analysis.js` tính từ dữ liệu nhập của học sinh, giữ cấu trúc kết quả nhiệt dung riêng cũ. Nhiệt nóng chảy riêng cần xác nhận tan hết và miền nước lỏng. Giao diện chặn phép tính khi lượt hiện tại còn đá trong bình.
- `thermal-comparison.js` đọc hai nguồn riêng từ sổ tay và chọn vị trí đầu dò. Mốc đưa mẫu chỉ lấy sự kiện được chấp nhận và chưa hoàn tác. Giới hạn điểm vẽ không ảnh hưởng CSV. Cập nhật chuỗi nhiệt kế theo lô khi bảng mở. Lựa chọn bảng được giữ trong cùng phiên khi đổi ngôn ngữ.
- Kiểm thử và phát hành theo quy trình Pages. Trạng thái vẫn 0 PASS, 1 PARTIAL, 299 NOT TESTED và 0 BLOCKED trong 300 ID. Bằng chứng Chromium và cảm ứng mô phỏng cần được phân biệt với nghiệm thu thực địa.

## Bàn nhiệt lượng kế V93

- Đọc `docs/level3-v93/IMPLEMENTATION_REPORT.md`. Trên desktop, cột thao tác ở bên phải bàn. Trên mobile, nó nằm giữa bàn và khu vực đo.
- `planAssistedStir` nối đường nhúng que hợp lệ với một vòng kín đã kiểm tra. Bộ điều khiển chỉ ghi hành động khuấy khi thực hiện hết đường đi. Escape dùng cơ chế hủy hiện hành.
- `refill-cup` thêm đúng khối lượng còn nhận được theo lượng nguồn đã cấu hình, ở nhiệt độ nước cấp. `massInKg` là trường tùy chọn. Nhiệt độ phần nước còn lại được tính theo cân bằng enthalpy. Dữ liệu phiên và số đo cũ được giữ. CSV thêm `mass_in_kg`.
- Màu và độ sáng mặt nước 2D/3D đọc trạng thái vật lí. Hiệu ứng khuấy là minh họa. Bump cache từ boot tới các module đã thay đổi.

## Thực hành trực tiếp V94

- `ohm`, `lens`, `oscillation`, `lever`, `gas` có bàn thực hành tải lười tại `#lab/<id>?practice=1`. Mở từ nút **Thực hành trực tiếp** trên bài gốc. Học liệu, mô hình gốc và hai hoạt động nhiệt lượng kế dùng đường dẫn hiện có.
- Hợp đồng module `practice` cấp mô hình, phép đo và điều khiển VI/EN. `practice-runner.js` và `practice-session.js` lưu phiên `quanh-practice-<id>-v1`, ghi bảng, vẽ điểm và xuất/nhập. State và số đo của từng bài tách khỏi phiên mô hình cũ.
- Đọc `docs/level3-v94/IMPLEMENTATION_REPORT.md` để xem giới hạn, ảnh, phép thử và danh sách file. Ma trận hiện 0 PASS, 6 PARTIAL, 294 NOT TESTED, 0 BLOCKED trên đúng 300 ID.

## Bàn thực hành 3D V95

- Đọc `docs/level3-v95/IMPLEMENTATION_REPORT.md`. Năm bàn V94 mở Three.js mặc định và có chế độ 2D, cũng là dự phòng khi mất WebGL.
- `practice-view.js` nối giao diện và lựa chọn góc nhìn. `practice-three.js` quản lý camera, raycast, Pointer Events, hủy và thu hồi tài nguyên. Cảnh `*-practice-three.js` gọi hành động đã có; oscillator chia sẻ đồng hồ qua adapter của apparatus.
- Phiên theo từng bài vẫn dùng `quanh-practice-<id>-v1`. Chọn 2D/3D lưu riêng. Chạy bộ kiểm trình duyệt V95 và V94. Các thiết bị thật và giáo viên vẫn ngoài phạm vi kiểm thử phần mềm của lô.

## Tia nước từ lỗ nhỏ v182

- Đã hoàn thiện và rà soát riêng `#lab/torricelli`. Bàn 3D mô phỏng bình rộng, đầu phun ngang, van, ray chia khoảng cách và cốc hứng theo bộ orifice/free-jet flow giáo dục. Học sinh chạm để lắp từng bộ phận, kéo cốc trên ray hoặc dùng phím, mở van và hứng trong 1 s.
- Giữ nguyên `v = √(2gh)`, `Q = Sv`, khóa phiên và bảy cột số đo. `pressureHeadKPa` là áp suất dư tương đương của nước. Miền nhập lớn hơn thiết bị thật chỉ là miền toán học của mô hình lý tưởng.
- Sơ đồ 2D dự phòng đã có backing store theo DPR tối đa 3, tỉ lệ responsive, lưới tương phản và mô tả ẩn cho trình đọc màn hình. Bổ sung `checks/browser-torricelli-v182.py`.
- Đối chiếu thiết bị: [Armfield F1-17 Orifice and Free Jet Flow](https://armfield.co.uk/product/f1-17-orifice-and-free-jet-flow/). Đối chiếu công thức: [OpenStax University Physics, Fluid Dynamics](https://openstax.org/books/university-physics-volume-1/pages/14-5-fluid-dynamics). Chi tiết và giới hạn ở `docs/level3-v182-review.md`.
- Đã kiểm tra Node 63 ca, Chromium WebGL ở 1366, 390, 320 px và viewport 3840×2160. Hai cỡ nhỏ là cảm ứng mô phỏng. Chưa xác minh Safari, thiết bị di động thật hay thiết bị phòng thí nghiệm thật.

## Bàn đo v195 và hàng đợi v196

- Nhóm v195 gồm `photoelectric`, `planck_led`, `torricelli`, `pressure`, `wire_field`. Mã bàn 3D và loader riêng nằm trong `dist/l3/`, test riêng trong `checks/*-v195.mjs`, tài liệu kiểm tra tại `docs/PRECISION_LABS_V195.md`.
- Đã tạo hàng đợi 10 bài v196 tại `docs/UP_NEXT_LABS_V196.md` theo ảnh người dùng gửi. Các ID có sẵn được giữ nguyên. `bessel_focal`, `hysteresis_curve` và `solid_density_force` là ba ID dự kiến mới.
- Kiểm tra browser v195 dùng Chromium/Chrome automation ở 1366, 390 và 320 px, đạt 15/15 ca. Hai cỡ nhỏ là viewport cảm ứng mô phỏng, chưa nghiệm thu thiết bị thật hoặc Safari.

## Bàn Venturi v196

- `#lab/venturi` mở trực tiếp bàn 3D sáng với ống trong suốt, đoạn rộng, cổ hẹp, cổng A–B–C, dây áp kế đỏ/xanh, bơm, van mồi, áp kế vi sai và đồ thị Bernoulli trên bàn. Giữ nguyên ID, khóa phiên `quanh-practice-venturi-v1`, route cũ, Poiseuille và dữ liệu phiên.
- Học sinh lắp ống, mồi nước, kéo hai dây tới cổng. Đo bị chặn khi thiếu dây, nối cùng cổng hoặc không chọn cổ hẹp. Zero chỉ được chấp nhận khi bơm tắt và hai cửa hợp lệ. Đổi tốc độ, tỉ số tiết diện hoặc dây tự hủy mốc 0, buộc hiệu chỉnh lại.
- Công thức dùng `S₁v₁=S₂v₂`, `p₁−p₂=ρ(v₂²−v₁²)/2`, số đọc giữ dấu `p₊−p₋`. Đồ thị trên bàn dùng cùng state với áp kế.
- `node checks/venturi-v196.mjs`, `node checks/pipe-flow-practice-v101.mjs` và `npm run check -- venturi,poiseuille` đạt. Chrome local đã chạy trực tiếp ở 1366, 390 và 320 px, mỗi cỡ lắp–đo–đảo dây–đổi tốc độ–ghi 3 lượt và tải lại còn đủ 3 dòng. Hai cỡ nhỏ là viewport cảm ứng mô phỏng.
- Preview mới ở `dist/previews/v196/venturi.webp`, WebP 640×400. Static page `dist/experiments/venturi.html` dùng preview và stylesheet hiện hành.

## Bàn Venturi v197

- Venturi được đánh bóng lại theo chuẩn precision bench sáng. Khung tên 3D cũ
  không còn được gắn vào bàn Venturi. Đế trắng, chân cao su, ống acrylic,
  vòng kẹp, bu-lông, van và bình mồi nằm trực tiếp trên mặt bàn phòng thí
  nghiệm.
- Dây áp kế dùng vị trí cổng trong không gian 3D để bám đúng đầu A/B/C. Nhãn
  canvas tăng backing lên 1024 px. Hình học ống dùng 48 phân đoạn và vật liệu
  trong/kim loại có phản xạ sáng.
- Chế độ `Ultra 4K` của Venturi dùng backing đúng `3840×2160`. Preview mới ở
  `dist/previews/v197/venturi.webp`. Giữ route, ID và khóa phiên v1.
- Đã chạy `node checks/venturi-v196.mjs`, `npm run check -- venturi`, Node
  syntax checks và Chromium local ở 1366, 390, 320 px. Chưa nghiệm thu Safari,
  iPhone, Android hoặc GPU thiết bị thật.
