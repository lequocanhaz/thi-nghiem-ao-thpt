# Quanh Lab — Venturi v197

Ngày kiểm tra: 21/12/2026

## Phạm vi

`#lab/venturi` dùng bàn precision 3D ngay trong trang bài. Khung tên 3D cũ
được bỏ khỏi Venturi. Bàn mới đặt trực tiếp trên mặt bàn phòng thí nghiệm,
giữ đế trắng, chân cao su và nhãn Quanh Lab của chính dụng cụ.

## Chi tiết hiển thị

- Ống acrylic Venturi có đoạn rộng, cổ hẹp, vòng nối, kẹp tách, bu-lông và van
  điều tiết.
- Bình mồi nước, mũi tên dòng, cổng A/B/C và hai dây áp kế đỏ/xanh nối tới đúng
  vị trí cổng trong không gian 3D.
- Áp kế vi sai có hai cột, vạch chia dày, số âm/dương, mốc 0, nút mồi và bơm.
- Đồ thị Bernoulli nằm trên bảng đọc phía sau, nhãn tiếng Việt và tiếng Anh có
  backing 1024 px để giữ dấu tiếng Việt khi zoom.
- Vật liệu dùng `MeshPhysicalMaterial`, acrylic trong, kim loại phủ bóng và ánh
  sáng phòng thí nghiệm sáng. Hình học ống dùng 48 phân đoạn để giảm cạnh gãy.

## Kiểm thử riêng

- `node --check` cho renderer, precision view, runner và app đạt.
- `node checks/venturi-v196.mjs` đạt cổng lắp, mồi, nối sai, zero, đổi dấu,
  đo lặp và round-trip phiên.
- `npm run check -- venturi` đạt model, entry 3D, CSS, dữ liệu ban đầu và sổ tay.
- Chromium local đạt 1366, 390 và 320 px, không có `pageerror`. Ở desktop đã
  lắp ống, mồi, nối `+ → A`, `− → B`, zero, bật bơm, đọc `1,5 kPa`.
- Khi chọn `Ultra 4K`, backing WebGL là đúng `3840×2160`.

Hai cỡ nhỏ là viewport cảm ứng mô phỏng. Chưa tuyên bố nghiệm thu Safari,
iPhone, Android hoặc GPU thiết bị thật.
