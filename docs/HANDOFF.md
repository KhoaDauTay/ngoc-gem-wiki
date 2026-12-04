# Bàn giao cho phiên làm việc mới

Cập nhật: 2026-12-04 tối, nhánh `v15-dang-lam`. Đọc theo thứ tự: file này (mục 5 trước) → `CLAUDE.md` → `decision.md` (10 mục đầu) → `docs/phien-ban/README.md` → `docs/phien-ban/v15-chot.md`.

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

## 5. Trạng thái hiện tại (cập nhật 2026-12-04 tối)

**Nhánh làm việc: `v15-dang-lam`** (chưa merge vào `main`). `main` vẫn là V14 + commit dồn `910abf4 "update"`. Site thật vẫn chạy V14 vì `910abf4` có lỗi `moTa` làm `npm run kiem` chặn build. Nhánh này đã sửa lỗi đó.

Trên nhánh `v15-dang-lam`, đã kiểm trên máy:
- `npm run kiem`: 0 lỗi, 5 cảnh báo (cảnh báo mới của L6: 4 từ tín ngưỡng ngoài `tinNguong` ở carnelian, lapis-lazuli, prehnite, topaz; 1 moTa 161 ký tự ở chủ đề da-ghep).
- `npm run build`: xanh, Pagefind 200 trang. `npm run quet`: 253 trang, 0 link hỏng.
- `node scripts/game/mo-phong-ban.mts`: 5000 ca, 0 lỗi; 1000 ca thử mã ca (seed), 0 lỗi.
- Không còn chữ "Gạch N", "Không khớp", "Còn khả năng", "Nguồn:" trong `src/game`, `src/pages/phong-kiem-dinh`.
- **Chưa ai chạy V15 trên trình duyệt** (GPU thật, 375×667). Đây là việc chặn trước khi merge.

### Đã xong trong đợt này
- **V15 (bàn thẩm định "thật và đẹp")**: 3D gom về `src/3d/` (dùng chung cho bàn và xem trước ở Kho); 12 vai P1–P12 (đá, ánh sáng, dụng cụ, bàn, máy quay, Kho, giao diện bàn, Sổ mẫu + lịch sử kiểm định, hướng dẫn + màn kết, hiệu ứng, thao tác như thật, độ mượt). 45 lỗi do 4 agent kiểm tìm ra: 3 agent sửa (giao diện, 3D bàn, 3D chung) xác minh lại, phần 3D đã được sửa từ trước; phần giao diện sửa 7, bỏ 5 có lý do. Đặc tả: `docs/phien-ban/v15-chot.md`, `v15-review.md`, `van-phong-lab.md`.
- **Luật game mới chủ dự án chốt**: game không tự gạch nghi vấn; sổ chỉ ghi kết quả đo ngắn; người chơi tự gạch; màn kết ≤3 dòng + 1 link; nguồn chỉ ở bài viết, Phòng lab không in nguồn; dụng cụ đang dùng nằm trên cùng (chế độ tập trung).
- **Dữ liệu lab**: thêm 231 số đo có nguồn vào 107 bài đá (mỗi số có agent khác kiểm chéo), 17 thuật ngữ mới (177–178).
- **Sửa web theo `docs/kiem-tra/2026-12-04.md`** (603 vấn đề): L2 khung site (404 tiếng Việt, cache, robots, sitemap, chuyển hướng), L3 thành phần bài (WebP ở hộp xem ảnh), L5 mỏ (Bảo Yên → rhodolite, thêm 24 file nơi xuất hiện theo quốc gia, bỏ `lao-cai`, `phu-tho` trùng), L6 cảnh báo trong `scripts/kiem-noi-dung.mjs`, L7–L10 cả 107 bài đá, L11–L13 chủ đề, L14 nhóm/thuật ngữ, trang chủ, `/da/`, `[slug]` trang đá/chủ đề. Mỗi lô có agent kiểm lại.
- **Tài liệu mới (chỉ đọc, chưa làm)**: `docs/kiem-tra/nghi-van-xac-minh.md` (19 nghi vấn số liệu: 7 sai cần sửa, 8 đúng, 5 chưa rõ, thêm axinite), `docs/phien-ban/hieu-ung-3d-ke-hoach.md` (đợt nâng cấp hiệu ứng 3D, 10 agent), `docs/game/v16-dac-ta.md` (V16: căn cứ + sổ đối chiếu, ôn ngắt quãng, kính quang phổ + cân thuỷ tĩnh).

### Đang dở (theo thứ tự làm)
1. **Thử V15 trên trình duyệt** (máy có GPU): `npm run dev`, mở `/phong-kiem-dinh/ca-kiem-dinh/` và `?debug=tap-trung`, từng dụng cụ, rộng và 375×667; trang `/phong-kiem-dinh/so-mau/`; xem trước 3D ở Kho (`/da/`). Soát 4 lời chê của chủ dự án: UI đè dụng cụ, tự gạch, nguồn trong lab, màn kết dư chữ. Agent 3D nhắc kiểm: emissive UV ở `src/3d/da/vat-lieu-da.ts` và `src/3d/hieu-ung` cùng ghi mỗi khung (có thể nhảy sáng sau 450 ms); ruby bậc Vừa ở khúc xạ kế; đá đục trong chất lỏng.
2. **Lô L1 Kho bàn phím/giao diện chưa xong**: lỗi nặng N6, N7 (Enter không mở trang, mất focus khi chọn đá), U1–U11, A1–A5, A8, A10, A15, P7, P8 trong `src/components/Kho.astro`. Hai agent bị dừng giữa chừng nên `Kho.astro` đã được trả về bản cũ. Làm lại bằng **một** agent (không chia hai agent cùng file).
3. **Lô L4 game** của báo cáo (N15, U21–U25, U30, A16, F6, P3, P6 trong `src/game`, `src/pages/phong-kiem-dinh`) chưa làm; P3 = tách `du-lieu.json` 540 KB.
4. **Tài liệu V15 chưa viết**: `docs/phien-ban/v15.md` (khuôn v14.md), dòng V15 trong `docs/phien-ban/README.md`, `CLAUDE.md` (thêm `src/3d/`, `src/kho/da-3d.ts` đã xoá, số lượng mới, quy tắc nguồn), `decision.md` (BVH chỉ ở bậc Cao; cây `src/3d/`; bỏ tự gạch; nguồn chỉ ở bài; lịch sử + mã ca; `tra` = sai hai lần, sai nguồn gốc = `sai`; UV không có dữ liệu thì không ghi sổ), `docs/game/thiet-ke-game.md` theo luật mới, `docs/game/lab-tuong-lai.md` (thiết kế phân cấp chất lượng, dựa trên `lab-tuong-lai-nghien-cuu.md`). Sửa thêm `v15-chot.md` dòng 75, 79 (bỏ "Khúc xạ kế: bài chưa ghi", "UV dài: chưa rõ").
5. **Sửa 7 số liệu sai** theo `docs/kiem-tra/nghi-van-xac-minh.md` và xử lý 5 cảnh báo của `npm run kiem`.
6. **Merge**: sau khi 1–4 xong, merge `v15-dang-lam` vào `main`, push (Vercel build), ghi "Nhận xét sau khi lên" vào `v15.md`.
7. Sau đó: đợt nâng cấp hiệu ứng 3D theo `hieu-ung-3d-ke-hoach.md`, rồi V16 theo `v16-dac-ta.md`; V17–V18 trong `docs/game/co-che-moi.md`.

### Ghi chú cho máy mới
- Sau khi checkout nhánh: `npm ci` (cần `three-mesh-bvh`; thiếu thì build báo "failed to resolve import three-mesh-bvh").
- Markdoc: đoạn văn **mới** mở đầu bằng `{% tu %}` có thể bị coi là thẻ khối và làm hỏng build ("'tu' tag should be inline"); viết lại câu để có chữ đứng trước thẻ.
- Agent phiên trước (máy `F:\ngoc-gem-wiki`) bị cắt vì hết hạn mức; bản ghi của nó không cần nữa, mọi kết quả đã nằm trong repo và file này.

## 6. Bước tiếp theo đề xuất

Làm mục "Đang dở" 1 → 6 theo thứ tự. Bước 1 cần trình duyệt có GPU; nếu thấy lỗi hình thì sửa trên nhánh `v15-dang-lam` trước khi merge.
