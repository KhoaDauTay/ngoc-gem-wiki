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
| V10 | Rà soát toàn site, dọn dẹp, cập nhật CLAUDE.md |
