# Bàn 3D về va chạm, sóng, mạch điện và từ trường

Đợt v114 thêm 16 bài sau [163 bài v113](./level3-v113-review.md), nâng tổng số lên **179/300 bàn 3D** đã qua kiểm tra phần mềm. Học sinh thao tác trên bàn 3D ngay tại đường dẫn bài và dùng chung sổ tay với góc nhìn 2D.

| Nhóm | Bài và thao tác kiểm tra | Bằng chứng |
| --- | --- | --- |
| Va chạm | Đặt hai quả cầu và chỉnh góc trong va chạm xiên (`collision_2d`). Kéo và thả quả cầu trong con lắc Newton (`newton_cradle`). Điều chỉnh vận tốc vách (`moving_wall`) và ghi độ nén cực đại của lò xo (`collision_spring`). | [672 ca mô hình](../checks/impact-lab-practice-v114.mjs) · [Chrome](../checks/browser-impact-lab-main-v114.py) |
| Sóng | Lắp tấm tạo độ sâu trong bể và dò hướng sóng (`water_refraction`). Gắn hai nguồn và dò cực đại, cực tiểu (`interference)). Kẹp dây ở hai đầu, bật bộ rung và dò nút (`standing`). | [346 phép đo, 29 thiết lập bị từ chối](../checks/wave-field-practice-v114.mjs) · [Chrome](../checks/browser-wave-field-three-v114.py) |
| Mạch điện | Tự lắp mạch một vòng (`kirchhoff_loop`) hoặc hai vòng (`two_meshes`). Đổi tải và kiểm tra hai mạch tương đương (`thevenin_norton`). Dời đầu dò tới các nút thang điện trở (`resistor_ladder`). | [840 ca mô hình](../checks/inline-network-practice-v114.mjs) · [Chrome](../checks/browser-inline-network-v114.py) |
| Từ trường | Dò theo trục vòng dây (`loop_axis`), qua hai cuộn Helmholtz (`helmholtz_coils`) và gần đầu ống dây (`finite_solenoid`). Đo theo bán kính và hướng tiếp tuyến của cuộn xuyến (`toroid`). Đặt mốc Bắc và đảo chiều dòng trên bàn la bàn (`compass_coil`). | [805 ca mô hình](../checks/field-geometry-practice-v114.mjs) · [Chrome](../checks/browser-field-geometry-v114.py) |

Mỗi bài mới đạt các lượt thao tác ở 1280, 390 và 320 px, gồm thiết lập đúng, sai, số đo biên, đo lặp, đổi góc nhìn và lưu sau tải lại. Hai kích thước nhỏ dùng Chrome mô phỏng cảm ứng. Thiết bị thật và đánh giá giáo viên đang chờ bằng chứng riêng.

Kiểm tra điều hướng mở đúng tiêu đề và giữ nguyên đường dẫn của cả 300 bài. Hồ sơ theo từng bài ghi 121 bài chưa qua chuyển đổi và kiểm tra thao tác. [Kiểm tra điều hướng](../checks/browser-spatial-catalog-v102.py) · [Hồ sơ 300 bài](./level3-v84/catalog-audit.csv)
