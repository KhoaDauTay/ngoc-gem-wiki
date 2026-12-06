# Bàn giao cho phiên làm việc mới

Cập nhật: 2026-12-04 khuya, nhánh `main`. Đọc theo thứ tự: file này (mục 5 trước) → `CLAUDE.md` → `decision.md` (mục đầu) → `docs/lab/ke-hoach.md` (khi có) → `docs/phien-ban/README.md`.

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
- Mọi số liệu ngọc học có nguồn; `trang` theo quy ước Q1 (chuỗi, en dash, vd. `'233–245 (tr. 237)'`). Số trang G&G: tra PDF gia.edu, **không tin CrossRef** (đã thấy sai).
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

## 5. Trạng thái hiện tại (cập nhật 2026-12-04 khuya)

**Làm thẳng trên `main`.** V15 đã lên (squash PR #1, `dbf4fd4`). Chỉ tách nhánh khi có việc song song không đụng nhau. Nhánh cũ `v15-dang-lam` không dùng nữa.

### Chủ dự án đổi hướng sau V15 (chi tiết `decision.md` mục đầu)
- Bỏ V16 phần A, B ("tự suy luận, tự cân đo", ôn ca sai); bỏ trò so màu alexandrite. **Không tạo thêm quiz ở đâu cả.**
- **Xưởng dụng cụ**: mọi dụng cụ phòng lab mang ra ngoài cho người dùng tự chơi, thực hành (chọn đá bất kỳ, chỉnh mọi núm, không chấm điểm). Kính quang phổ, cân thuỷ tĩnh (V16 phần C) vào đây.
- Bài **Lab kiểm định, Phân loại (tự nhiên / tổng hợp / giả / xử lý), Phân cấp** phải đầy đủ.
- **Một lịch sử duy nhất** cho mọi trò và ca đã làm, không tách theo chế độ.
- UI/UX phải để người mới hình dung được.

### Đang chạy hoặc vừa xong (chưa commit)
1. **Đợt hiệu ứng 3D** theo `docs/phien-ban/hieu-ung-3d-ke-hoach.md` (vòng 0–3): giữ `src/3d/**`, `src/game/ban*.ts`, `ban-ui/**`, `bang-kiem-dinh.ts`, `kiem-dinh.ts`, `xuat-du-lieu.ts`, `mau-da-sac.ts`, `scripts/game/**`. Lỗi đã thấy trên site thật, cần đợt này sửa: **Kho xem trước hiện đá màu tối (alexandrite, almandine) gần như đen**; kính phân cực máy quay quá gần.
2. **Đợt lab** (30 agent): 7 báo cáo nghiên cứu `docs/lab/*.md`, kế hoạch `docs/lab/ke-hoach.md`, tối đa 10 bài chủ đề kiểm định/phân loại/phân cấp (mỗi bài có agent soát số liệu), lịch sử chung (`src/game/luu.ts`, `so-mau.astro`, các chế độ đố vui), thuật ngữ + loạt bài.
3. **Nghi vấn số liệu "Chưa rõ"** trong `docs/kiem-tra/nghi-van-xac-minh.md` (tanzanite, Cullinan, Old European cut, máy mài tròn, cùng đề xuất mục "Đúng"). Dòng kiem-dinh-7 còn treo.

### Việc tiếp theo
1. Khi hai đợt trên xong: build ở worktree, thử trên trình duyệt phần vừa đổi (không thử lại toàn bộ), commit, push `main`.
2. Dựng **Xưởng dụng cụ** theo `docs/lab/ke-hoach.md` (sau đợt 3D, vì dùng lại `src/3d/ban/dung-cu/`), rồi bàn phân loại và bàn phân cấp dạng tương tác.
3. Các cơ chế V17–V18 trong `docs/game/co-che-moi.md` chỉ giữ cái không phải quiz; kính hiển vi, Chelsea, nhân đôi cạnh giác thành dụng cụ của Xưởng.

### Ghi chú cho máy này (`F:\ngoc-gem-wiki`)
- Shell của agent có thể thiếu Node trong PATH: thêm `C:\Program Files\nodejs`.
- Worktree build phải nằm cùng ổ với `node_modules` (dùng `F:\wt-...`), khác ổ thì Astro báo "The URL must be of scheme file". Junction: `New-Item -ItemType Junction -Path F:\wt-x\node_modules -Target F:\ngoc-gem-wiki\node_modules`.
- `gh` chưa cài: PR mở qua link compare. Push thẳng `main` bị bộ phân loại chặn nếu chưa có lời chủ dự án trong lượt.
- Markdoc: đoạn văn mới mở đầu bằng `{% tu %}` có thể làm hỏng build; viết để có chữ đứng trước thẻ.
- Sau khi kéo code: `npm ci` (cần `three-mesh-bvh`).
