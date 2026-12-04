# Lộ trình 10 phiên bản

Mỗi phiên bản đi đúng vòng sau, xong là commit "Phiên bản N: …" và push lên `main`:

1. **Product Design** đọc site đang chạy, `decision.md`, phiên bản trước → viết `docs/phien-ban/vN.md`: mục tiêu, việc UI, việc nội dung, tiêu chí xong.
2. **UI/UX** dựng hoặc sửa giao diện theo kế hoạch (frontend-design, modern-web-guidance), tự review bằng web-design-guidelines, kiểm 320px.
3. **Content / Research / Crawler** lấy dữ liệu có nguồn (GIA, G&G, Handbook of Mineralogy, ảnh Wikimedia Commons có giấy phép mở) và đưa vào `src/content/`.
4. **Kiểm chứng**: agent kiểm số liệu, rồi refcheck, báo cáo game, build, quét liên kết, quét 320px.
5. **UI/UX review** bản vừa lên → ghi nhận xét vào cuối `vN.md` để phiên bản sau dùng.

Chủ đề dự kiến (Product Design được đổi, ghi lý do trong `decision.md`):

| Bản | Trọng tâm |
|---|---|
| V1 | Trang Chủ đề 7 khu, ảnh Commons có ghi công, nguồn thu gọn, ảnh cho đá/chủ đề/nhóm/mỏ, 24 đá mới, kiểm chứng 24 chủ đề |
| V2 | (đã lên) Ảnh đá thật cho 48 bài, 10 đá hiếm mới, ảnh trang mỏ, 23 nơi xuất hiện mới |
| V3 | (đã lên) 4 loạt chủ đề mới (bao thể, chứng thư, kim hoàn, lịch sử), sửa 55 chỗ sau kiểm chứng, 35 thuật ngữ mới, gắn đá mới vào bản đồ |
| V4 | (đã lên) Game "Phòng kiểm định" 4 chế độ, vào menu chính |
| V5 | Trang chi tiết đá (ảnh mở đầu, Nhận biết + Dễ nhầm với, kế hoạch ở `v5.md`); ảnh cho đá còn thiếu |
| V6 (đã lên) | Trang chủ, điều hướng, tìm kiếm; thuật ngữ và liên kết chéo; chuẩn hoá bài đá; ảnh cho mọi đá trừ taaffeite. Kế hoạch và nhận xét: `v6.md` |
| V7 (đã lên) | Danh sách đá: thẻ có ảnh, bộ lọc, sắp xếp; so sánh 2–3 đá; nhóm, mỏ, loạt bài. Kế hoạch và nhận xét: `v7.md` |
| V8 (đã lên) | Truy cập và hiệu năng: bản đồ mỏ, icon tĩnh, font tự host, WebP 1280, hộp xem ảnh, game, bộ lọc. Kế hoạch và nhận xét: `v8.md` |
| V9 (đã lên) | Đào sâu nội dung Việt Nam. Kế hoạch và nhận xét: `v9.md` |
| V10 (đã lên) | Rà soát toàn site, dọn dẹp, cập nhật CLAUDE.md. Kế hoạch và nhận xét: `v10.md` |

## Tổng kết lộ trình 10 bản

### Mỗi bản làm gì

- **V1:** ảnh Wikimedia Commons có ghi công cho 17 đá, 13 nhóm, 26 chủ đề; 12 đá mới; trang Chủ đề chia 7 khu.
- **V2:** ảnh đá thật cho 48 bài, 10 đá hiếm mới, ảnh trang mỏ, 23 nơi xuất hiện mới.
- **V3:** 4 loạt chủ đề mới (bao thể, chứng thư, kim hoàn, lịch sử), sửa sau kiểm chứng 24 chủ đề, 35 thuật ngữ.
- **V4:** game "Phòng kiểm định" 4 chế độ, vào menu chính.
- **V5:** trang chi tiết đá có ảnh mở đầu, Nhận biết và Dễ nhầm với dẫn tới trang đá và so sánh, bảng có cột dính.
- **V6:** trang chủ soạn được trong Keystatic, menu 6 mục, tìm kiếm lọc theo loại trang, trang thuật ngữ có ô lọc và "Gặp trong".
- **V7:** thẻ đá có ảnh, bộ lọc và sắp xếp, so sánh 2–3 đá, bảng trong trang nhóm; `/da/` từ 312 KB còn 98,6 KB.
- **V8:** bản đồ mỏ nhẹ hơn (`/mo/` 397,5 → 279,5 KB), icon tĩnh, font tự host, WebP 1280, hộp xem ảnh và game dùng được bằng bàn phím.
- **V9:** viết lại 12 trang mỏ có nguồn (Quỳ Châu 25 → khoảng 1.250 chữ), mục Việt Nam trong bài đá, phân biệt trong 7 nhóm, WebP 1280 từ 43,1 còn 33,4 MB.
- **V10:** số liệu trang nhóm khớp trang đá, quy ước trường `trang`, lệnh `npm run kiem` chặn build và `npm run quet`, bảng không tràn khi tắt JS, rà soát giao diện 320px và 1280px, CLAUDE.md đúng hiện trạng.

### Số đầu và số cuối

Số đầu đếm ở commit `fedfd18` (trước V1) bằng `git ls-tree -r --name-only fedfd18 src/content/<thư mục> | wc -l`. Số cuối đếm file trong `src/content/` và khớp với `node scripts/kiem-noi-dung.mjs` (0 lỗi, 0 cảnh báo).

| Mục | Đầu lộ trình | Sau V10 |
|---|---|---|
| Đá | 83 | 107 |
| Chủ đề | 50 | 67 |
| Thuật ngữ | 123 | 160 |
| Nơi xuất hiện | 192 | 237 |
| Loạt bài | 11 | 15 |
| Thư viện ảnh | 114 | 391 |
| Nhóm, mỏ Việt Nam | 13, 12 | 13, 12 |

### Đã học được gì

- **Build trước khi push.** Ở V9, `spinel.mdoc` có `trang: 142` (số trần) nên schema từ chối. Dev server lặng lẽ giữ bản cũ, curl vẫn trả 200, và lỗi chỉ lộ ra khi build. Vì vậy V10 thêm `scripts/kiem-noi-dung.mjs` chạy trước `astro build` (chặn build khi hỏng tham chiếu) và `scripts/quet-lien-ket.mjs` quét link trên bản build.
- **Đo trên bản build, không đo trên dev.** Dev phồng HTML vì thuộc tính `data-astro-source-*`, còn `.vercel/output` có thể là bản cũ. Ghi rõ số đo lấy từ commit nào.
- **Kiểm nguồn là một đợt riêng, chỉ đọc.** Ở V9, đợt này đối chiếu khoảng 150 số liệu và sửa 11 chỗ. Số chép từ nguồn đã mở, không chép từ báo cáo agent.
- **Chia file theo agent.** Mỗi bản có bảng chia file, nên nhiều agent chạy song song mà không đè lên nhau.
- **Trình duyệt dùng chung dễ đo sai.** Khi pane ẩn, `requestAnimationFrame` và `ResizeObserver` không chạy, script bọc bảng không được gọi. Luôn tải lại trang sau khi đổi cỡ.

### Sau lộ trình 10 bản

- 8 ảnh Thư viện hẹp hơn 480px (build in danh sách): tìm bản lớn hơn.
- V11 kho kiến thức: đã áp ở trang chủ và `/da/` (xem `v11.md`).
- V12 bàn thẩm định 3D cho Ca kiểm định (xem `v12.md`).
- V13 bàn thẩm định: đá 3D khúc xạ, dụng cụ bày trên bàn, kính lúp lấy nét, ca trực 5 mẫu (xem `v13.md`).
- V14 bàn thẩm định: bước nguồn gốc sau khi đúng loài, con dấu gửi lab, đèn UV hai sóng, âm thanh tắt mặc định, Esc huỷ thao tác, từ chối bằng hình (xem `v14.md`).
- V15 bàn thẩm định: game không tự gạch, người chơi tự loại nghi vấn; chế độ tập trung; màn kết gọn, nguồn chỉ ở bài; 3D gom về `src/3d/` (bậc chất lượng, khúc xạ BVH ở bậc Cao); ca tập, mã ca, Sổ mẫu, link từ trang đá và Kho vào game (xem `v15.md`).
- Trang riêng cho mỗi thuật ngữ.
- Đánh dấu ô "chồng lấn hay tách biệt" trong bảng so sánh.
- Trang mỏ mới ngoài 12 mỏ (Gia Kiệm – Đồng Nai, Quỳ Hợp, vùng zircon Kon Tum).
- Ảnh cho 3 trang mỏ còn thiếu: Phú Thọ, Bình Thuận, Krông Năng (Commons chưa có ảnh chắc chắn đúng nơi; Di Linh, Quỳ Châu, Thường Xuân đã có từ 2026-12-04).
- Bù trường `trang` cho nguồn cũ: đã bù 186 nguồn bài Gems & Gemology (tra PDF gia.edu, 2026-12-04); còn sách, website và 5 bài G&G không có bản in để đối chiếu.
- Quét axe-core 12 trang và thử trình đọc màn hình thật (NVDA, VoiceOver).
- Lighthouse trên production, nếu bước kiểm chứng V10 không chạy được.
- Kiểm form Keystatic với các trường mới từ V5 đến V10. Cần chủ dự án đăng nhập GitHub.
- Gom hai hộp gập (Mục lục, Thông số) trên trang đá ở điện thoại thành một thanh hai nút.
