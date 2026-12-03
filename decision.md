# Nhật ký quyết định

AI tự quyết những lựa chọn thường ngày trên dự án Ngọc và ghi lại ở đây (skill `.claude/skills/tu-quyet-dinh`). Chủ dự án đọc lại khi rảnh; muốn đổi quyết định nào thì nói, AI sẽ sửa và ghi thêm dòng "Chủ dự án đổi".

## Nhật ký

### 2026-12-04 — Game "Phòng kiểm định": 4 chế độ, vào menu chính
- **Bối cảnh:** game đã chơi được đủ 4 chế độ (ca kiểm định theo 7 bước, thật/tổng hợp/giả/xử lý, thuật ngữ, nguồn gốc), tự kiểm luật sinh ca đạt.
- **Quyết định:** bỏ noindex, thêm "Phòng kiểm định" vào menu chính (mục thứ 7, trước Tìm kiếm; ở 320px menu tự xuống dòng, không tràn). Mỗi chế độ là một trang riêng nối bằng link thường. Không dùng trường `xuLy` (văn xuôi gộp, không tách đáp án). Ô có rào đón ("có thể", nguồn mâu thuẫn) chỉ hiện chữ, không dùng để loại nghi vấn. Bỏ câu "vật liệu khác nhuộm giả đá" vì vừa là giả vừa là xử lý. Chuỗi đúng chỉ tính ca đoán đúng ngay lần đầu.
- **Lý do:** mọi câu hỏi phải có đúng một đáp án suy ra từ bài viết, không bịa số.
- **Phương án bỏ:** tab trong một trang (sai mẫu điều hướng); dùng bao thể làm phép thử loại trừ (dữ liệu là chữ tự do).
- **Đảo ngược:** dễ, xoá dòng menu trong `src/layouts/Base.astro`.

### 2026-12-04 — Phiên bản 2 thành đợt nội dung, kế hoạch giao diện dời sang V3
- **Bối cảnh:** ảnh và đá mới xong trước khi kế hoạch Product Design V2 viết xong; chờ thì dữ liệu nằm yên trên máy.
- **Quyết định:** push ngay dữ liệu thành Phiên bản 2. Kế hoạch Product Design (trang chi tiết đá có ảnh mở đầu, gom Nhận biết + Dễ nhầm với) thành kế hoạch giao diện (file `docs/phien-ban/v5.md`; làm ở Phiên bản 5 vì nội dung đợt hai và game xong trước), cùng 4 loạt chủ đề mới và game. Chuẩn hoá tiêu đề trong bài đá (N2) chờ agent game xong vì game đọc bảng theo tiêu đề.
- **Lý do:** nội dung lên web sớm, vòng giao diện vẫn có Product Design vạch trước.
- **Đảo ngược:** không cần; chỉ là thứ tự.

### 2026-12-04 — Đá hiếm mới: giữ tên tiếng Anh, để trống nhóm khi không khớp
- **Bối cảnh:** brazilianite, petalite và các đá hiếm đợt này không có tên tiếng Việt thông dụng, không thuộc 13 nhóm hiện có.
- **Quyết định:** `ten` dùng tên tiếng Anh; `nhom` để trống; thêm nước mới khi có nguồn (Thuỵ Điển, Na Uy, Hy Lạp); toạ độ nơi xuất hiện ước lượng, ghi rõ trong `moTa`.
- **Lý do:** đặt tên Việt tự chế sẽ khó tra; gán sai nhóm tệ hơn để trống.
- **Phương án bỏ:** phiên âm tên Việt; tạo nhóm mới cho một đá.
- **Đảo ngược:** dễ, sửa trường trong Keystatic.

### 2026-12-04 — Ảnh trang mỏ: dùng ảnh phong cảnh vùng khi không có ảnh mỏ
- **Bối cảnh:** Commons gần như không có ảnh mỏ đá quý Việt Nam có giấy phép mở.
- **Quyết định:** 5/12 trang mỏ có ảnh; ảnh phong cảnh ghi rõ "cảnh vùng, không phải ảnh mỏ" và gắn loại "Khác" trong Thư viện ảnh. Giữ ảnh núi lửa Hàm Rồng (mỏ peridot mang tên núi này). 7 trang để trống thay vì dùng ảnh không chắc đúng nơi.
- **Lý do:** đúng nguồn hơn có ảnh.
- **Đảo ngược:** dễ, xoá dòng ảnh trong bài mỏ.

### 2026-12-04 — Làm qua đêm theo 10 phiên bản, mỗi bản tự push
- **Bối cảnh:** chủ dự án muốn sáng 2026-12-05 site sạch, nhiều nội dung, qua ít nhất 10 phiên bản, mỗi bản có Product Design vạch trước và UI/UX review.
- **Quyết định:** vòng mỗi bản: Product Design viết `docs/phien-ban/vN.md` → UI/UX dựng + agent nội dung/ảnh lấy dữ liệu → kiểm chứng + build → commit "Phiên bản N" và push ngay → UI/UX review ghi nhận xét cho bản sau. Lộ trình dự kiến ở `docs/phien-ban/README.md`. Đợt đang chạy là V1.
- **Lý do:** mỗi bản nhỏ, kiểm được, lên web ngay; lỗi bản nào sửa ở bản sau.
- **Phương án bỏ:** một đợt lớn push một lần cuối (rủi ro, khó review).
- **Đảo ngược:** dễ, mỗi bản là một commit riêng, có thể revert.

### 2026-12-04 — Tối đa 20 agent chạy cùng lúc, phần còn lại xếp hàng
- **Bối cảnh:** chủ dự án cho phép 40 agent, nhưng công cụ giới hạn 20 agent đồng thời (biến `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`).
- **Quyết định:** chạy 20, xếp hàng 8 việc còn lại (4 cặp đá: axinite/hambergite, pollucite/tugtupite, sapphirine/dumortierite, apophyllite/orthoclase; 4 loạt chủ đề mới) và giao ngay khi có agent xong. Không tự đổi biến môi trường.
- **Đảo ngược:** chủ dự án có thể đặt biến `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS=40` rồi mở lại phiên.

### 2026-12-04 — Đợt nội dung mới: 24 đá, 4 loạt chủ đề, kiểm chứng lại 24 chủ đề đợt 4
- **Bối cảnh:** chủ dự án cho phép tới 40 agent, muốn xử lý nội dung, ảnh, sắp xếp, thêm nội dung.
- **Quyết định:** thêm 24 đá ít gặp nhưng có nguồn khoáng vật học (phenakite, euclase, brazilianite, petalite, sphalerite, cassiterite, smithsonite, sugilite, charoite, serpentine, staurolite, clinohumite, grandidierite, painite, jeremejevite, musgravite, axinite, hambergite, pollucite, tugtupite, sapphirine, dumortierite, apophyllite, orthoclase); 4 loạt chủ đề mới (đọc chứng thư kiểm định, bao thể, đá quý qua lịch sử, kim hoàn cơ bản); 3 agent kiểm chứng chỉ đọc cho 24 chủ đề đợt 4.
- **Lý do:** đá phổ biến đã đủ; các đá này hay gặp trong sách ngọc học và có Handbook of Mineralogy. Chủ đề mới lấp chỗ trống cho người mua (chứng thư, kim hoàn) và người học (bao thể).
- **Phương án bỏ:** đá tổng hợp/mô phỏng làm trang riêng (vi phạm quy tắc); đá tên thương mại tâm linh không có nguồn khoáng vật.
- **Đảo ngược:** dễ, xoá file bài và mục trong loạt bài.

### 2026-12-04 — Game: mở rộng "Phòng kiểm định" thành game đầy đủ
- **Bối cảnh:** chủ dự án muốn game mode kiểm thử đá quý dựa trên toàn bộ nội dung.
- **Quyết định:** một agent vừa thiết kế vừa dựng, giữ hướng A (phòng kiểm định) và thêm dụng cụ theo 7 bước kiểm định, chế độ "Thật, tổng hợp, giả hay xử lý?", ôn thuật ngữ, có thể thêm "Đá này từ đâu". Dữ liệu dụng cụ mới chỉ lấy từ bảng trong bài, không bịa; thêm link "Phòng kiểm định" vào menu khi chơi ổn.
- **Lý do:** đã có MVP và tài liệu thiết kế; một người viết code tránh đè nhau.
- **Phương án bỏ:** game 3D chế tác (thiếu số liệu có nguồn), nhiều agent cùng viết game.
- **Đảo ngược:** dễ, gỡ link menu, thêm lại noindex.

### 2026-12-04 — Trang Chủ đề: 7 khu theo nhu cầu người đọc, singleton Keystatic
- **Bối cảnh:** chủ dự án thấy trang Chủ đề lộn xộn, kiểm định rải rác.
- **Quyết định:** 7 khu (Bắt đầu, Học kiểm định 3 chặng, Mua và chăm sóc, Ánh sáng và màu sắc, Đá quý Việt Nam, Đá nổi tiếng, Văn hoá và tín ngưỡng). Cấu hình ở Keystatic > Sắp xếp > Trang Chủ đề (`src/content/trang-chu-de.yaml`); bài chưa xếp tự vào khu "Khác".
- **Lý do:** dữ liệu cũ không cho biết loạt nào thuộc khu nào; singleton cho designer tự sắp mà không sửa code.
- **Phương án bỏ:** suy ra từ trường `loai` (đã thử, chính là nguyên nhân lộn xộn).
- **Đảo ngược:** trung bình, xoá singleton và trả `src/pages/chu-de/index.astro` về bản cũ trong git.

### 2026-12-04 — Ảnh: chỉ Wikimedia Commons có giấy phép mở, bắt buộc ghi công
- **Bối cảnh:** chủ dự án muốn bài có ảnh, gợi ý "crawl data về đá".
- **Quyết định:** chỉ lấy ảnh Commons CC0 / Public domain / CC BY / CC BY-SA qua `scripts/anh/lay-anh-commons.py`; mỗi ảnh vào Thư viện ảnh kèm tác giả, giấy phép, trang gốc và hiện dòng "Ảnh: …" dưới ảnh. Agent phải mở từng ảnh xác nhận đúng đá. 2–3 ảnh mỗi bài.
- **Lý do:** ảnh GIA, IGS, shop có bản quyền; CC BY/BY-SA bắt buộc ghi tác giả.
- **Phương án bỏ:** crawl ảnh từ trang tham khảo (vi phạm bản quyền, CLAUDE.md cấm).
- **Đảo ngược:** dễ, xoá dòng ảnh trong bài.

### 2026-12-04 — Nguồn trích dẫn: thu gọn hiển thị, không xoá dữ liệu
- **Bối cảnh:** chủ dự án thấy "nguồn trích dẫn quá dài".
- **Quyết định:** danh sách nguồn cuối bài gập trong một dòng "Nguồn tham khảo · n nguồn"; `thongSo` chỉ còn số + ghi chú ngắn, đối chiếu nguồn để trong bảng thân bài; thân bài chỉ nêu tên nguồn khi nguồn mâu thuẫn.
- **Lý do:** CLAUDE.md bắt buộc mọi số liệu có nguồn, nên giữ dữ liệu, chỉ đổi cách hiện.
- **Đảo ngược:** dễ, sửa `src/components/NguonSach.astro`.

### 2026-12-04 — Giữ nhóm pyroxene, tên nước Mali và Áo
- **Bối cảnh:** agent kiểm chứng hỏi vì ngoài danh sách quy định ban đầu.
- **Quyết định:** giữ cả ba; thêm vào danh sách quy tắc.
- **Lý do:** trang nhóm pyroxene đã có nguồn; Mali (Kayes) và Áo (Knappenwand) là nơi xuất hiện có nguồn.

### 2026-12-03 — Ngọc bích là tên chung cho cả jadeite và nephrite
- **Quyết định:** hai trang `ngoc-bich-jadeite` và `ngoc-bich` (nephrite), ghi thêm tên khoáng vật; URL cũ `/da/ngoc-phi-thuy/` chuyển hướng.
- **Lý do:** chủ dự án chọn "Ngọc bích cho cả hai".

### 2026-12-04 — Trang đá V2 (U1–U7): ảnh mở đầu, gập Thông số trên điện thoại
- **Quyết định:** ảnh mở đầu lấy theo `anhBia` → `anh` → ảnh inline trước `##` đầu; ảnh kéo lên bị bỏ khỏi thân bài qua `Astro.locals`. Dưới 60rem khối Thông số gập lại (mục lục cũng gập), nhãn giữ Nhóm, Độ cứng, Mỏ. "Dễ nhầm với" tự khớp tên đúng hoặc tên + từ chỉ màu, không khớp tiền tố lỏng. Đá không có chủ đề thì khối "Đọc thêm" với 2 chủ đề mặc định.
- **Lý do:** chỉ gập mục lục thì đoạn mở bài ở 320px nằm ở 1500–1650px, vượt tiêu chí ≤1300px. Gập cả Thông số đưa xuống 960–1210px mà không mất dữ kiện chính. Khớp lỏng sẽ nối "đá tổng hợp" sang trang đá thiên nhiên.
