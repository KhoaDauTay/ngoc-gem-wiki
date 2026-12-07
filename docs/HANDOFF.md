# Bàn giao cho phiên làm việc mới

Cập nhật: 2026-12-06, nhánh `main`. Đọc theo thứ tự: file này (mục 5 trước) → `CLAUDE.md` → `decision.md` (mục đầu) → `docs/3d/hinh-trong-dung-cu/ke-hoach.md` (việc đang làm) → `docs/lab/ke-hoach.md` → `docs/phien-ban/README.md`.

## 1. Dự án và người dùng

- **Ngọc**: wiki đá quý tiếng Việt, Astro 7 + Keystatic + Markdoc, deploy Vercel. Repo `KhoaDauTay/ngoc-gem-wiki`, site https://ngoc-gem-wiki.vercel.app. Chi tiết stack, cấu trúc thư mục, hệ thiết kế, ràng buộc nội dung: `CLAUDE.md` (luôn được nạp).
- **Chủ dự án là designer, không viết code**, nói tiếng Việt, nhắn ngắn, hay gửi ảnh tham khảo. Trả lời bằng tiếng Việt có dấu đầy đủ.
- Mọi nội dung phải soạn được qua Keystatic (`/keystatic`), không bắt designer sửa file.

## 2. Cách làm việc chủ dự án đã chốt

- **Tự quyết, không hỏi việc thường** (skill `.claude/skills/tu-quyet-dinh`): việc lớn hỏi `advisor`, ghi mọi quyết định vào `decision.md` (mới nhất trên cùng, mẫu Bối cảnh / Quyết định / Lý do / Phương án bỏ / Đảo ngược). Cuối lượt liệt kê ngắn quyết định mới + "chi tiết trong decision.md".
- **Xong thì push luôn** lên `main` (Vercel tự build). Được chạy tới **40 agent** song song; agent không commit, mỗi agent một vùng file riêng, mình kiểm và commit.
- **Vẫn phải hỏi**: xoá vĩnh viễn, force push/ghi đè lịch sử, đăng nhập/khoá/biến môi trường, đăng ra ngoài repo, điều trái `CLAUDE.md`.
- **Mỗi phiên bản**: Product Design vạch kế hoạch (`docs/phien-ban/vN.md`), UI/UX review hoặc design mới, agent nội dung/nghiên cứu/crawler lấy data; sau khi lên ghi "Nhận xét sau khi lên" vào `vN.md`.
- Khi chủ dự án sửa một quyết định: thêm dòng **Chủ dự án đổi:** vào mục cũ, không xoá.

## 3. Ràng buộc kỹ thuật dễ quên

- Commit **chỉ bằng tài khoản cá nhân** `KhoaDauTay` (git config local của repo, đã đặt sẵn). Không đụng git config global, không dùng tài khoản công ty. Không thêm dòng attribution vào commit.
- Không commit `.env`, không in secret. Chủ dự án tự đăng nhập Keystatic/GitHub; không bấm Lưu trong Keystatic thay họ.
- Nạp axe-core từ CDN vào trang đã bị bộ phân loại chặn: đừng tìm cách vòng.
- Ảnh ngoài chỉ từ Wikimedia Commons (CC0/PD/CC BY/CC BY-SA) có ghi công; ảnh tham khảo chủ dự án gửi (vd. ảnh stock có watermark) chỉ học ý, không dùng.
- Mọi số liệu ngọc học có nguồn; `trang` theo quy ước Q1 (chuỗi, en dash; chỉ ghi trang được dẫn, vd. `'237'`, bài tạp chí dẫn cả bài thì khoảng trang `'233–245'`, không ghép hai dạng). Số trang G&G: tra PDF gia.edu, **không tin CrossRef** (đã thấy sai).
- Giao diện: không gạch chân link, không chữ đậm 700, không nhãn IN HOA, không "A · B · C", không "→" sau link, không hiệu ứng trượt vào khi cuộn. Chuyển động chỉ khi người đọc bấm (chủ dự án: "hiệu ứng làm hơi mệt").
- Phần tử do JS tạo trong trang `.astro` không nhận style scoped: dùng `:global(...)`.

## 4. Quy trình build và push

```powershell
npm.cmd run kiem                      # kiểm tham chiếu nội dung, phải 0 lỗi
git add -A; git commit -q -m "..."
$wt="$env:TEMP\wt-vN"; git worktree add -q $wt HEAD
New-Item -ItemType Junction -Path "$wt\node_modules" -Target "C:\Users\khoa.huynh\Documents\ngoc\node_modules"
Copy-Item .env "$wt\.env"; Push-Location $wt; npm.cmd run build; npm.cmd run quet; Pop-Location
cmd /c rmdir "$wt\node_modules"; git worktree remove --force $wt; git push -q origin main
```

- Build ở worktree để dev server (port 4321, đang chạy qua Browser pane) không bị ảnh hưởng. `quet` phải 0 link hỏng.
- Dev server: lần đầu import động `three` Vite tối ưu lại dep và tự tải lại trang (lỗi 504 "Outdated Optimize Dep" là bình thường).
- Đo bố cục 320px chỉ đúng khi Browser pane đang hiện.

## 5. Trạng thái hiện tại (cập nhật 2026-12-07)

**Làm thẳng trên `main`.** V15 đã lên (squash PR #1, `dbf4fd4`). Chỉ tách nhánh khi có việc song song không đụng nhau. Nhánh cũ `v15-dang-lam` không dùng nữa.

### Hướng đi chủ dự án chốt sau V15 (chi tiết `decision.md`, mục 2026-12-04)
- Bỏ V16 phần A, B ("tự suy luận, tự cân đo", ôn ca sai); bỏ trò so màu alexandrite. **Không tạo thêm quiz ở đâu cả.**
- Mọi dụng cụ phòng lab mang ra **Xưởng dụng cụ** cho người dùng tự chơi, không chấm điểm.
- Một lịch sử duy nhất cho mọi trò và ca đã làm.
- UI/UX phải để người mới hình dung được.

### Đã xong (đã commit, `main`)
- `82be752` **Hiệu ứng 3D dụng cụ** (khúc xạ kế, lưỡng sắc, phân cực, chất lỏng nặng, UV, kính lúp, hậu kỳ, hạ chất lượng theo bậc), **10 bài chủ đề lab** (phân loại, kiểm định 8, phân cấp kim cương, ngọc trai, máy thử kim cương…) kèm 13 thuật ngữ và loạt "Phân cấp chất lượng", **lịch sử chung** `/lich-su/` thay `so-mau/`.
- `4da389a` Cập nhật bài Thang độ cứng Mohs theo post fanpage.
- `e465238` **Sửa màn hình đen khi thả đá vào chất lỏng nặng**: nhíp hạ đá thiếu thuộc tính `uv` nên thép sáng (normalMap, anisotropy) ra NaN, bloom bậc Cao loang cả canvas. Chưa thử trên iPhone thật. Cùng commit: **mô hình 3D đá thô 15 dạng tinh thể** (nút "Đá thô" ở Kho, ca đá thô dùng hình này), Kho nâng phơi sáng cho đá sẫm (alexandrite, almandine hết gần đen).
- `daf1c53` **Xưởng dụng cụ** `/phong-kiem-dinh/xuong/`: 16 dụng cụ (7 cái 3D, 9 cái 2D), **bàn phân loại**, **bàn phân cấp** 6 trạm, thẻ "Thử dụng cụ" trong bài, nút "Thử trong Xưởng" ở trang đá.

### Đang làm (chưa commit)
**Đợt v5** (`docs/nang-cap/v5.md`): đầu trang một hàng, bản in, Kho đi bằng bàn phím, Xưởng bỏ tải `du-lieu.json`, ca trực khó dần + luyện theo mỏ, Sổ mẫu theo nhóm/mỏ, opal và đá mặt trăng có hiện tượng bề mặt, alexandrite đổi màu ở Kho, nhãn mẫu vật trên bàn, 12 thuật ngữ mới và link chéo. Đã qua kiểm: test node xanh, `npm run kiem` 0 lỗi, build + `quet` 0 link hỏng ở worktree. Còn: commit + tag v5, deploy, một lượt xem deploy (mục "Nhận xét sau khi lên" của v5 ghi việc cần đo). Các đợt v1–v4 đã commit (`928fb5e`…`a4450d3`).

**Đợt v6** (`docs/nang-cap/v6.md`): tìm không dấu (xếp lại kết quả), mục lục có "Đánh giá chất lượng" (37 bài có mục này), khúc xạ kế bớt lần vẽ (39 ở Vừa trên dev), cờ ánh labrador trên bàn, `?debug=mat-context`, vùng bấm Sổ mẫu, lưới `/chu-de/` 2 × 2, thư mục "Khác / thể tập hợp", 3 thuật ngữ mới, `du-lieu-bao-the-goc.json`. Đã qua kiểm ở worktree (test node, `npm run kiem`, build, `quet` 0 link hỏng). Còn: commit + tag v6, deploy, lượt xem deploy theo bảng tiêu chí của v6.

**Đợt v7** (`docs/nang-cap/v7.md`): tên ở chợ (`tenKhac`, dòng "Còn gọi"), "Đọc tiếp" và neo đọc được ở trang đá, nút Mục lục nổi ở bài chủ đề, so sánh đưa bảng lên đầu, nút luyện ở trang mỏ, luyện mỏ ≥ 2 nghi vấn thuộc mỏ, mẫu 5 khó hơn, dòng nhầm ở tổng kết ca trực, nhãn đóng dấu khi sổ trống, dải mắt mèo theo pháp tuyến vòm, hiện tượng theo đèn thật, số đầu trang khớp bảng, quang phổ và UV. Đã qua kiểm ở worktree (test node, `npm run kiem`, build, `quet` 0 link hỏng, mô phỏng 0 lỗi). Còn: commit + tag v7, deploy, lượt xem deploy và chụp `scripts/game/do-3d/moc/v7-hien-tuong.json`.

### Chờ chủ dự án xem
- **Tên loài của 3 ảnh Thư viện** `chua-ro-tinh-the-hong-tren-da-me`, `chua-ro-vien-giac-cat-oval-xanh-vang`, `chua-ro-cum-tinh-the-vang` (dùng ở `mau-sac-da-quy.mdoc`): có tên thì sửa `ten`/`nhom`, rồi bỏ "(chưa xác định loài)" khỏi chú thích.
- **Nguồn quang phổ, UV còn thiếu** (v7 NC-3): quang phổ ở larimar, musgravite, obsidian, uvarovite; UV ở charoite, uvarovite, thạch anh khói. Cần sách in (Liddicoat *Handbook of Gem Identification*, Webster *Gems*, Henn & Milisenda *Gemmological Tables*) hoặc PDF G&G Summer 1997 Gem News, Spring 2001 Lab Notes cho musgravite. nβ của andalusite, iolite: số nguồn nằm ngoài dải chiết suất của bài.
- **"Saphia"** trong tên khác của sapphire chỉ có nguồn là một bài báo (VnExpress); muốn bỏ thì xoá cả tên và dòng nguồn.
- Hiệu ứng **bọt khí ở cân thuỷ tĩnh** (mẫu 0,03–0,06 ct).
- **Chữ viết tắt O, Y, G, V** ở sổ màu (so màu): có đủ rõ cho người mới không.
- **Dữ liệu mỏng** ở Xưởng: kính quang phổ chỉ 29/51 đá có số nm; Chelsea chỉ 7 đá; thử kim cương dùng khay 7 đá riêng.
- Màn đen chất lỏng nặng: cần thử trên iPhone thật.
- **Bản gốc độ phân giải cao** của infographic demantoid "đuôi ngựa" (`ngoc-hong-luu-demantoid-bao-the-duoi-ngua`, đang 206×206 px). 6 ảnh hẹp khác đã là bản lớn nhất trên Commons (`decision.md`, v5 PD-8).

### Việc tiếp theo
1. Xong đợt hình trong dụng cụ: build ở worktree, thử trên trình duyệt phần vừa đổi (không thử lại toàn bộ), commit, push `main`.
2. Nghi vấn số liệu "Chưa rõ" trong `docs/kiem-tra/nghi-van-xac-minh.md` (tanzanite, Cullinan, Old European cut, máy mài tròn…); dòng kiem-dinh-7 còn treo.
3. Các cơ chế V17–V18 trong `docs/game/co-che-moi.md` chỉ giữ cái không phải quiz.
4. Việc nội dung bài do kế hoạch hình nêu: màu trục đa sắc của iolite, tourmaline, topaz; câu "nhân đôi cạnh giác" cho tourmaline, diopside, kunzite (có `nguon`, theo skill viet-bai-da-quy).

### Ghi chú cho máy này (`F:\ngoc-gem-wiki`)
- Shell của agent có thể thiếu Node trong PATH: thêm `C:\Program Files\nodejs`.
- Worktree build phải nằm cùng ổ với `node_modules` (dùng `F:\wt-...`), khác ổ thì Astro báo "The URL must be of scheme file". Junction: `New-Item -ItemType Junction -Path F:\wt-x\node_modules -Target F:\ngoc-gem-wiki\node_modules`.
- `gh` chưa cài: PR mở qua link compare. Push thẳng `main` bị bộ phân loại chặn nếu chưa có lời chủ dự án trong lượt.
- Markdoc: đoạn văn mới mở đầu bằng `{% tu %}` có thể làm hỏng build; viết để có chữ đứng trước thẻ.
- Sau khi kéo code: `npm ci` (cần `three-mesh-bvh`).
