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

### Đã xong (đã commit, `main`, đã deploy)
Mới nhất trước. Chi tiết ở `docs/nang-cap/nhat-ky-thay-doi.md` và `decision.md`.
- `f7673f1` Bàn thẩm định: bảng số chỉ hiện số trong bài của **nghi vấn đang chọn** (chủ dự án: thả đủ cốc rồi đối bảng bốn đá quá dễ). Đã thử giới hạn lượt đo rồi bỏ.
- `43bc88c` Thanh tiến độ đọc: `animation-timeline` tách luật riêng (bộ nén CSS gộp vào shorthand, Chrome bỏ cả dòng). Đã kiểm trên bản thật.
- `2a53008` Đợt A, B của `docs/nang-cap/thu-vien.md`: View Transitions cả site, chuyển cảnh trong Kho, `@starting-style` (Mục lục, chú giải), IndexedDB cho kho lớn (`src/game/kho-lon.ts`), `?debug=gui` (stats-gl, lil-gui). Không dùng troika-three-text.
- `47ae060` Báo cáo thư viện; `6b4fc53` kiểm kiểu `npm run kieu` (0 lỗi); `2e3ec52` mẫu giả định, hồ sơ mẫu vật, bàn đôi, tủ dụng cụ phụ; `7bf5c20`, `1b6f026` nối Đọc–Xưởng–Ca, tra theo số đo, bản đồ thông số.

### Việc cần làm (cho phiên sau)
Kiểm trước khi commit: `npm run kieu`, test node (`node --experimental-strip-types --test $(find src -name "*.test.ts")`, hiện 406 qua), `node scripts/kiem-noi-dung.mjs --khong-chan`, build ở worktree + `npm run quet`. Commit bằng tài khoản KhoaDauTay, **không** thêm dòng Co-Authored-By. Push `main`, chờ Vercel, xem bản thật.

1. **Lỗi console "Page already revealed" khi chuyển trang.** Thấy trong khung trình duyệt của app (khung này không vẽ khung hình khi không chụp màn hình), chưa xem trên Chrome thường. Mở https://ngoc-gem-wiki.vercel.app trên Chrome, F12, chuyển vài trang. Nếu lỗi có: trong `src/layouts/Base.astro` chỉ bật `@view-transition` ở `/`, `/da/`, `/da/<slug>/` như trước `2a53008` (biến `coChuyenCanh`). Ghi kết quả vào `decision.md`.
2. **Theo dõi góp ý game sau `f7673f1`.** Còn ai lọc nhanh bằng cách chọn lần lượt bốn nghi vấn không. Nếu chủ dự án thấy vẫn dễ, hỏi lại hướng; ghi chú cũ: chặn số lượt đo không giải quyết (một cốc + bảng đã đủ lọc).
3. **IndexedDB:** bản localStorage cũ của `ngoc-lich-su`, `ngoc-ho-so`, `ngoc-ban-doi`, `ngoc-phieu-phan-cap` vẫn giữ để quay lại được. Sau vài tuần không lỗi thì xoá trong `kho-lon.ts` (sau khi chuyển xong).
4. **Đợt C** của `docs/nang-cap/thu-vien.md` (chưa bắt đầu): three 0.181 → 0.187 (kèm `@types/three` khớp), pmndrs/postprocessing, camera-controls, `@vite-pwa/astro`, Motion. Làm từng gói một, đo hiệu năng bằng `?debug=gui` trước và sau.
5. **Khoảng trống đã biết:** 17 đá chưa có bao thể (thiếu nguồn); hồ sơ mẫu vật chưa dùng cho mẫu của ca kiểm định; bàn đôi chưa có thử độ cứng, bút thử kim cương, hộp so màu; lỗi kéo sợi chỉ ở khúc xạ kế chưa tái hiện; chưa chụp ảnh mẫu 3D để so sánh.
6. **Việc cũ còn treo:** nghi vấn "Chưa rõ" trong `docs/kiem-tra/nghi-van-xac-minh.md`; cơ chế V17–V18 trong `docs/game/co-che-moi.md` (chỉ giữ cái không phải quiz); màu trục đa sắc iolite, tourmaline, topaz và câu "nhân đôi cạnh giác" cho tourmaline, diopside, kunzite (cần `nguon`).
7. **Dọn ổ F:\ (chủ dự án tự xoá, agent bị chặn `rm` trên F:\):** các file `F:\wt-*-build.log`, `wt-*.txt`, thư mục `F:\wt-v15` nếu không dùng.

### Chờ chủ dự án xem
- **Tên loài của 3 ảnh Thư viện** `chua-ro-tinh-the-hong-tren-da-me`, `chua-ro-vien-giac-cat-oval-xanh-vang`, `chua-ro-cum-tinh-the-vang` (dùng ở `mau-sac-da-quy.mdoc`): có tên thì sửa `ten`/`nhom`, rồi bỏ "(chưa xác định loài)" khỏi chú thích.
- **Nguồn quang phổ, UV còn thiếu** (v7 NC-3): quang phổ ở larimar, musgravite, obsidian, uvarovite; UV ở charoite, uvarovite, thạch anh khói. Cần sách in (Liddicoat *Handbook of Gem Identification*, Webster *Gems*, Henn & Milisenda *Gemmological Tables*) hoặc PDF G&G Summer 1997 Gem News, Spring 2001 Lab Notes cho musgravite. nβ của andalusite, iolite: số nguồn nằm ngoài dải chiết suất của bài.
- Hiệu ứng **bọt khí ở cân thuỷ tĩnh** (mẫu 0,03–0,06 ct).
- **Chữ viết tắt O, Y, G, V** ở sổ màu (so màu): có đủ rõ cho người mới không.
- **Dữ liệu mỏng** ở Xưởng: kính quang phổ chỉ 29/51 đá có số nm; Chelsea chỉ 7 đá; thử kim cương dùng khay 7 đá riêng.
- Màn đen chất lỏng nặng: cần thử trên iPhone thật.
- **Bản gốc độ phân giải cao** của infographic demantoid "đuôi ngựa" (`ngoc-hong-luu-demantoid-bao-the-duoi-ngua`, đang 206×206 px). 6 ảnh hẹp khác đã là bản lớn nhất trên Commons (`decision.md`, v5 PD-8).

### Ghi chú cho máy này (`F:\ngoc-gem-wiki`)
- Shell của agent có thể thiếu Node trong PATH: thêm `C:\Program Files\nodejs`.
- Worktree build phải nằm cùng ổ với `node_modules` (dùng `F:\wt-...`), khác ổ thì Astro báo "The URL must be of scheme file". Junction: `New-Item -ItemType Junction -Path F:\wt-x\node_modules -Target F:\ngoc-gem-wiki\node_modules`.
- `gh` chưa cài: PR mở qua link compare. Push thẳng `main` bị bộ phân loại chặn nếu chưa có lời chủ dự án trong lượt.
- Markdoc: đoạn văn mới mở đầu bằng `{% tu %}` có thể làm hỏng build; viết để có chữ đứng trước thẻ.
- Sau khi kéo code: `npm ci` (cần `three-mesh-bvh`).
