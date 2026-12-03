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
| V2 | Game "Phòng kiểm định" đầy đủ + vào menu; sửa chữ bài theo lộ trình kiểm định; ảnh cho đá mới |
| V3 | Trang chi tiết đá: bố cục khi đã có ảnh thật, bảng nhận biết, đá dễ nhầm; 4 loạt chủ đề mới |
| V4 | Trang chủ và điều hướng: lối vào theo nhu cầu, tìm kiếm |
| V5 | Nhóm khoáng vật, mỏ Việt Nam, bản đồ thế giới |
| V6 | Thuật ngữ và liên kết chéo giữa bài |
| V7 | Danh sách đá: bộ lọc, so sánh |
| V8 | Kiểm tra truy cập (a11y) và hiệu năng |
| V9 | Đào sâu nội dung Việt Nam |
| V10 | Rà soát toàn site, dọn dẹp, cập nhật CLAUDE.md |
