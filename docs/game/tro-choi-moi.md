# Trò chơi mới ngoài Phòng kiểm định

Viết lại 2026-12-04 theo luật chủ dự án: **không thêm quiz** (câu hỏi – chọn đáp án) ở bất cứ đâu, bỏ trò so màu alexandrite, các trò đã có đủ ôn tập. Mọi hướng còn lại là **dụng cụ tương tác** trong Xưởng dụng cụ; kế hoạch chung ở `docs/lab/ke-hoach.md`.

## 1. Luật

- Người dùng thao tác và nhìn. Không đáp án để chọn, không điểm, không đồng hồ, không xếp hạng, không chuỗi ngày, không hiệu ứng ăn mừng.
- Số trên màn lấy từ bài; bài chưa ghi thì hiện "Bài chưa ghi", không vẽ đoán. Không in nguồn, chỉ link tới bài.
- Không hoạt cảnh tự chạy; tôn trọng `prefers-reduced-motion`.
- Mọi lần dùng ghi vào Lịch sử chung (`/lich-su/`), không khoá riêng.

## 2. Đề xuất cũ: giữ gì, bỏ gì

| # | Đề xuất cũ | Quyết định | Thành |
|---|---|---|---|
| 7 | Đấu thông số | Bỏ | Quiz. Muốn so số: "So với…" trong từng dụng cụ và `/so-sanh/` |
| 10 | Tự kiểm tra cuối loạt bài | Bỏ | Quiz |
| 2 | Chuyến đi mỏ Việt Nam | Bỏ | Lệnh tìm + chấm đúng/sai là quiz. Bản đồ `/mo/` đã đủ để tra |
| 4 | Đèn đổi màu | Bỏ | Cùng trò so màu alexandrite |
| 12 | Con đường của viên đá | Bỏ | Quiz |
| 9 | Xếp chuỗi hình thành | Bỏ | Xếp thứ tự có đáp án là quiz |
| 1 | Bàn mài giác 2D | Giữ, đổi dạng | Dụng cụ `giac-cat`: kéo góc đáy, đổi chiết suất, thấy cửa sổ / tắt sáng. Không chấm |
| 8 | Thang Mohs: thử vạch | Giữ, đổi dạng | Dụng cụ `do-cung`: chỉ bộ khoáng Mohs và đá thô, có câu "không làm trên đá đã mài" |
| 5 | Câu đố bao thể | Gộp | Kính hiển vi `hien-vi` (mục 3) |
| 11 | Đá giả dạng | Gộp | Bàn phân loại: khay tự nhiên / tổng hợp / mô phỏng / ghép / xử lý có nhãn, người dùng tự soi |
| 6 | Sổ sưu tập thẻ đá | Gộp | Sổ mẫu nằm trong trang Lịch sử |
| 3 | Dựng tinh thể theo hệ | Để sau | Chỉ làm dạng xem và xoay hình lý tưởng của hệ (như `bay-he-tinh-the`), không đề. Cần trường `dangQuen` có nguồn trước khi vẽ dạng quen theo đá |

## 3. Kính hiển vi thay câu đố bao thể

- Trang `/phong-kiem-dinh/xuong/hien-vi/?da=<slug>`. Đá chọn tự do, tên hiện rõ.
- Núm: lấy nét theo lớp sâu, độ phóng, kiểu đèn (trường tối, trường sáng, chiếu xiên), nhúng.
- Bao thể vẽ từ dữ liệu bài (lớp bao thể của bàn 3D); mỗi bao thể có nhãn bật/tắt được và link tới mục tương ứng trong loạt `bao-the`.
- "So với…": đá tự nhiên cạnh đá tổng hợp cùng loài khi bài có ghi dấu hiệu của cả hai.
- Ảnh Thư viện chỉ hiện cạnh vùng nhìn kèm câu "ảnh minh hoạ, một ảnh không đủ để kết luận". Không đề đoán mỏ, không đề đoán nguồn gốc.
- Làm ở đợt X4, sau khi đợt 3D xong `lop-bao-the.ts`.

## 4. Không làm

Quiz mới dưới mọi dạng; định giá, mua bán, tiền ảo, hộp quà; điểm XP chung, bảng xếp hạng, chuỗi ngày; chạy lại ca sai; ôn ngắt quãng; hộp đèn đổi màu alexandrite.
