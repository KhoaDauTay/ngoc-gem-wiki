# Bàn nuôi tinh thể: yêu cầu và vòng làm

Đề xuất gốc: `nuoi-tinh-the-de-xuat.md`. File này ghi yêu cầu từng vòng (Req → Imple → Test → Review → Req).

## Chủ dự án chốt (2026-12-22)

1. Tách hai nhánh **Trong tự nhiên** / **Trong phòng lab** để học và theo dõi quá trình hình thành. Có **đồng hồ** để kéo dài (chạy chậm, tua) mà xem sự hình thành.
2. Chỉ xem và thử nghiệm. **Không lưu** đá nuôi ra (không hồ sơ mẫu vật, không dòng Lịch sử). Chọn "sai" ra đá khác thì người chơi học về đá đó, không lưu lại.
3. Quy trình làm: Req → Imple → Test → Review → lặp.

Agent tự quyết (ghi `decision.md`): nhánh tự nhiên gọi kệ là "Trong đá mẹ có" (không ai "thêm" crom ngoài tự nhiên); tên trang "Bàn nuôi tinh thể"; MVP chỉ dùng câu đã có nguồn trong bài, chưa chờ đợt nội dung mới.

## Vòng 1 (MVP 2D)

- Trang `/phong-kiem-dinh/nuoi-tinh-the/`: chọn nhánh (hai thẻ), dưới mỗi nhánh là các môi trường/phương pháp.
- Dữ liệu soạn qua Keystatic: collection `moiTruongNuoi` (`src/content/moi-truong-nuoi/*.yaml`): nhánh, kiểu cảnh, giai đoạn (cho đồng hồ), kệ chất (nấc mặc định), các kết quả theo điều kiện (thứ tự trên xuống, cái đầu tiên khớp thắng), bài đọc, nguồn.
- Hai môi trường: **Đá hoa Lục Yên** (ruby, ruby giàu sắt, spinel đỏ, spinel lam coban, sapphire lam, không có nhôm) và **Verneuil** (ruby, sapphire lam, spinel đỏ tổng hợp, không có nhôm oxit). Mỗi kết quả có câu giải thích lấy từ bài.
- Đồng hồ: chạy/dừng, ba tốc độ (chậm ×0,25, thường, nhanh ×4), thanh kéo thời gian, mặt đồng hồ quay, tên giai đoạn. Tinh thể chỉ lớn trong giai đoạn "mọc".
- Cảnh 2D SVG: khối đá hoa (vân) với tinh thể lớn dần; đèn khò Verneuil, bột rơi, bệ hạ dần, boule dài ra. Dạng: tấm lục giác, thùng lục giác, bát diện, boule.
- Kết quả: tên đá (link trang đá), màu, dấu vết bài ghi, "Soi dưới kính hiển vi" (Xưởng), "Đặt lên bàn thẩm định" (chỉ đá chơi được, `thu=1`, không điểm). Hỗn hợp bài không ghi: "Bài chưa ghi điều gì xảy ra với hỗn hợp này".
- URL chia sẻ: `?mt=<slug>&them=al2,cr1&t=100`. Không lưu gì vào trình duyệt.
- Câu cố định: đây là mô phỏng, không làm ở nhà.
- `kiem-noi-dung.mjs` kiểm slug đá, mã chất trong điều kiện.
- Chưa có: 3D (vòng sau), nút "Nuôi viên này" trên trang đá, lối vào từ Kho và trang mỏ.

## Vòng 1 xong, review, vòng 2 (2026-12-22)

- Test: 7 test `src/nuoi/logic.test.ts` (luật trên dữ liệu thật), `kiem` 0 lỗi, `kieu` 0 lỗi, build + `quet` 0 link hỏng, xem trình duyệt 1024 và 375 px, không lỗi console.
- Review code và review khoa học (chi tiết `decision.md` 2026-12-22): đã sửa hết ở vòng 2.
- Vòng 3 (gợi ý): sân khấu 3D theo `nuoi-tinh-the-de-xuat.md` mục 5; cảnh vẽ theo số giai đoạn bất kỳ; `kiem` báo kết quả không bao giờ tới được; môi trường mới cần câu có nguồn trước.
