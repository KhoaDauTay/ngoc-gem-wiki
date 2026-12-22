# Bàn giao cho phiên làm việc mới

Cập nhật: 2026-12-08, nhánh `main`. Đọc theo thứ tự: file này (mục 5 trước) → `CLAUDE.md` → `decision.md` (mục đầu) → `docs/3d/hinh-trong-dung-cu/ke-hoach.md` (việc đang làm) → `docs/lab/ke-hoach.md` → `docs/phien-ban/README.md`.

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
npm.cmd run kiem-ks                   # khi sửa nhiều thân bài: mở mọi bài bằng bộ đọc Keystatic, phải 0 lỗi
git add -A; git commit -q -m "..."
$wt="$env:TEMP\wt-vN"; git worktree add -q $wt HEAD
New-Item -ItemType Junction -Path "$wt\node_modules" -Target "C:\Users\khoa.huynh\Documents\ngoc\node_modules"
Copy-Item .env "$wt\.env"; Push-Location $wt; npm.cmd run build; npm.cmd run quet; Pop-Location
cmd /c rmdir "$wt\node_modules"; git worktree remove --force $wt; git push -q origin main
```

- Build ở worktree để dev server (port 4321, đang chạy qua Browser pane) không bị ảnh hưởng. `quet` phải 0 link hỏng.
- Dev server: lần đầu import động `three` Vite tối ưu lại dep và tự tải lại trang (lỗi 504 "Outdated Optimize Dep" là bình thường).
- Đo bố cục 320px chỉ đúng khi Browser pane đang hiện.

## 5. Trạng thái hiện tại (cập nhật 2026-12-08)

**Làm thẳng trên `main`.** V15 đã lên (squash PR #1, `dbf4fd4`). Chỉ tách nhánh khi có việc song song không đụng nhau. Nhánh cũ `v15-dang-lam` không dùng nữa.

### Hướng đi chủ dự án chốt sau V15 (chi tiết `decision.md`, mục 2026-12-04)
- Bỏ V16 phần A, B ("tự suy luận, tự cân đo", ôn ca sai); bỏ trò so màu alexandrite. **Không tạo thêm quiz ở đâu cả.**
- Mọi dụng cụ phòng lab mang ra **Xưởng dụng cụ** cho người dùng tự chơi, không chấm điểm.
- Một lịch sử duy nhất cho mọi trò và ca đã làm.
- UI/UX phải để người mới hình dung được.

### Đã xong (đã commit, `main`, đã deploy)
Mới nhất trước. Chi tiết ở `docs/nang-cap/nhat-ky-thay-doi.md` và `decision.md`.
- **2026-12-22, Bàn nuôi tinh thể vòng 5–6** (`decision.md` cùng ngày): câu có nguồn cho thạch anh không màu, beryl không màu thuỷ nhiệt; chọn hoá chất bằng một nút lọ mỗi chất (lọ 3D bấm được, chờ 800ms, Đặt sẵn sinh tự động); topaz/flo trong pegmatit; môi trường thứ 8 Bazan Tây Nguyên (cảnh `bazan-mang`, 5 mỏ miền Nam). Còn treo: trang sapphire chỉ link nơi đầu tiên theo `thuTu` (Lục Yên); trang mỏ Hàm Rồng (peridot) mở kệ mặc định ra sapphire; bazan còn 212/729 tổ hợp "Bài chưa ghi"; chưa thử cảm ứng thật, trình đọc màn hình.
- **2026-12-22, Bàn nuôi tinh thể vòng 4** (`decision.md` cùng ngày): viết câu có nguồn vào bài thạch anh tím, phương pháp tổng hợp, đá quý hình thành thế nào, sapphire, alexandrite; thêm môi trường Hốc thạch anh, Pegmatit gặp đá giàu crom, trợ dung có berili; hai kiểu cảnh mới; 3D giữ một sân khấu khi đổi nơi. Còn treo: xem 3D trên điện thoại thật.
- **2026-12-22, Bàn nuôi tinh thể vòng 3** (`decision.md` cùng ngày): sân khấu 3D, 3 môi trường mới (pegmatit granit, trợ dung, thuỷ nhiệt), lối vào từ trang đá, Kho, trang mỏ, `kiem` duyệt mọi tổ hợp kệ. Còn treo: nội dung có nguồn cho thạch anh tím, ngọc lục bảo/alexandrite/sapphire tổng hợp (danh sách trong `decision.md`); xem 3D trên điện thoại thật.
- **2026-12-22, Bàn nuôi tinh thể vòng 1–2** (mục cùng ngày trong `decision.md`): `/phong-kiem-dinh/nuoi-tinh-the/`, hai nhánh (Đá hoa Lục Yên, Verneuil), đồng hồ, cảnh 2D, collection Keystatic `moiTruongNuoi`, không lưu gì. Vòng sau: 3D, thêm môi trường (pegmatit beryl, thuỷ nhiệt, trợ dung), nút "Nuôi viên này" trên trang đá, nội dung có nguồn (đề xuất mục 7).
- **2026-12-08, Keystatic không mở được 44 bài** (chủ dự án báo ở alexandrite, "tag has unexpected children"; mục cùng ngày trong `decision.md`): 46 khối `{% chuThich %}` agent viết liền một dòng, đã tách thành ba dòng. `kiem` chặn lỗi này; `npm run kiem-ks` mở cả 207 bài bằng bộ đọc của Keystatic (0 lỗi). `b601b9d`, `dd53852`.
- **2026-12-08, lấp nguồn còn thiếu** (mục "Lấp nguồn quang phổ, UV, bao thể còn thiếu" trong `decision.md`): uvarovite thêm phát quang (trơ dưới UV) và bao thể theo *J. Gemmology* 30(1/2) 2006, tr. 100 (mỏ Saranovskoye); larimar thêm hàng "Phổ đo bằng máy" (G&G 1989, tr. 222; tên hàng cố ý tránh chữ "quang phổ" để không gắn nút kính quang phổ cầm tay); nβ andalusite, iolite quyết không điền. Kho `/da/` giả lập điện thoại Android trên bản thật: đúng. `ca2e893`.
- **2026-12-08, bao thể pyrite, uvarovite, quan sát kunzite** (mục cùng ngày trong `decision.md`): pyrite thêm dòng "Bao thể, bề mặt" (vân sọc theo pyritohedron, xỉn óng ngũ sắc, Handbook of Mineralogy); uvarovite thêm dòng "Bao thể, cấu trúc" (màu chia vùng, khoáng vật đi kèm); kunzite thêm quan sát của GIA ở viên 3.051 ct (G&G 56(2) 2020, tr. 303–306).
- **2026-12-07–08, trang chủ landing, kho `/da/` toàn màn hình** (mục "Trang chủ kiểu landing, kho /da/ toàn màn hình" trong `decision.md`): trang chủ chỉ dẫn đường (lời dẫn, nút "Mở kho", ô tìm + gợi ý, khay đá nổi bật, lời vào, dải Phòng kiểm định, mỏ), không còn kho. `/da/` dùng `Base toanMan`: trang ngoài khoá cuộn, không chân trang, cuộn chuột chỉ trong cây, lưới, khung xem trước; phím `/` vào ô lọc; một thanh công cụ (kiểu xem là 3 nút biểu tượng, xem trước là nút biểu tượng); điện thoại: nút Thư mục mang tên thư mục đang xem, đường dẫn ẩn. Khung xem trước: phần cuộn `.xt-cuon` + chân `.xt-chan` **nằm ngoài vùng cuộn** chứa nút "Mở trang …" (chủ dự án báo nút sticky che chữ), "Bàn thẩm định", "Xưởng dụng cụ" là chip trong nội dung. Placeholder ô lọc rút còn "Tên, màu, mỏ…". `astro.config.mjs` cho Vite bỏ theo dõi `.claude/`, `.vercel/`, `dist/` (worktree agent làm dev server không lên).
- **2026-12-08, lượt "làm nốt HANDOFF"** (mục cùng ngày trong `decision.md`): sửa sân khấu 3D đen/xám tới lần bấm đầu (`renderer.ts` vẽ lại khi có lượt render ngoài vòng vẽ); gộp `dot-c-thu` vào main **vẫn sau cờ** `?hauky=pp` / `?mayquay=cc`, chunk theo cờ không vào precache PWA; bao thể chrysocolla, variscite; ảnh tham chiếu 3D ở `docs/anh-tham-chieu-3d/`; `rtCanh` dọn có chặn lỗi. Không tái hiện được lỗi kéo sợi chỉ khúc xạ kế.
- **2026-12-07, lượt "làm hết HANDOFF"** (mục cùng ngày trong `decision.md`): three 0.187 (PMREM cube texture, chỗ neo shader `DONG_KHUECH_TAN`); PWA chơi offline (`@vite-pwa/astro`, prompt "Có bản mới", không đụng `/keystatic` `/api` `/pagefind`); bao thể thêm 10 đá; đa sắc theo trục iolite, topaz; nhân đôi cạnh diopside; bàn đôi thêm thử độ cứng, hộp so màu; hồ sơ mẫu vật cho mẫu của ca (sau đóng dấu); Xưởng: cạnh sau hiện đôi mọi bậc, chiếu ngang ở hiển vi, một lọ cho cả lô đá của mỏ; rà V17–V18 (`docs/game/co-che-moi.md` mục 7). Đã kiểm "Page already revealed" trên Chrome thật: không có, giữ chuyển trang cả site.
- `f7673f1` Bàn thẩm định: bảng số chỉ hiện số trong bài của **nghi vấn đang chọn** (chủ dự án: thả đủ cốc rồi đối bảng bốn đá quá dễ). Đã thử giới hạn lượt đo rồi bỏ.
- `43bc88c` Thanh tiến độ đọc: `animation-timeline` tách luật riêng (bộ nén CSS gộp vào shorthand, Chrome bỏ cả dòng). Đã kiểm trên bản thật.
- `2a53008` Đợt A, B của `docs/nang-cap/thu-vien.md`: View Transitions cả site, chuyển cảnh trong Kho, `@starting-style` (Mục lục, chú giải), IndexedDB cho kho lớn (`src/game/kho-lon.ts`), `?debug=gui` (stats-gl, lil-gui). Không dùng troika-three-text.
- `47ae060` Báo cáo thư viện; `6b4fc53` kiểm kiểu `npm run kieu` (0 lỗi); `2e3ec52` mẫu giả định, hồ sơ mẫu vật, bàn đôi, tủ dụng cụ phụ; `7bf5c20`, `1b6f026` nối Đọc–Xưởng–Ca, tra theo số đo, bản đồ thông số.

### Việc cần làm (cho phiên sau)
Kiểm trước khi commit: `npm run kieu`, test node (`node --experimental-strip-types --test $(find src -name "*.test.ts")`, hiện 427 qua sau khi build; test `du-lieu.json bản build` đọc `.vercel/output` nên hỏng nếu bản build cũ), `node scripts/kiem-noi-dung.mjs --khong-chan`, build + `npm run quet`. Commit bằng tài khoản KhoaDauTay, **không** thêm dòng Co-Authored-By. Push `main`, chờ Vercel, xem bản thật.

1. **Đo Đợt C trên điện thoại thật (đã gộp vào main, vẫn sau cờ):** postprocessing sau `?hauky=pp`, camera-controls sau `?mayquay=cc` (Xưởng), chạy được ngay trên bản thật. Danh sách URL đo nằm trong mục "Đợt C … bản thử trên nhánh" của `decision.md`. Đo FPS bằng `?debug=gui` trên **điện thoại thật** (khung trình duyệt của app không vẽ khung hình đều nên số FPS vô nghĩa), rồi quyết thay hẳn (bỏ chuỗi tự viết) hay gỡ cờ và hai gói. postprocessing 6.39.6 nhận three < 0.188: nâng three lên 0.188 thì xem lại. Motion: chưa cài, chỉ khi có nhu cầu cụ thể.
2. **PWA mới lên:** xem bản thật trên điện thoại: cài được (manifest), offline mở được Phòng kiểm định, "Có bản mới" hiện sau lần designer lưu bài kế tiếp, `/keystatic` vẫn đăng nhập và lưu bình thường. Có trục trặc thì gỡ: bỏ integration trong `astro.config.mjs` và thêm SW tự huỷ (`self.registration.unregister()`) ở `/sw.js`, đừng chỉ xoá file (SW cũ vẫn chạy trên máy người đọc).
3. **Kho `/da/` toàn màn hình trên điện thoại thật:** đã thử trong khung trình duyệt của app ở 1440, 1280, 1024, 820, 375, 320 px (trang ngoài không cuộn, lưới cuộn trong). Giả lập điện thoại Android (375×812, cảm ứng) trên bản thật 2026-12-08: khoá cuộn, ngăn kéo, kiểu bảng đều đúng. Chưa thử trên máy thật: iOS Safari với `100dvh` khi thanh địa chỉ co giãn, ngăn kéo Thư mục, kiểu xem bảng, bàn phím ảo khi gõ ô lọc. Sửa ở `Base.astro` (`body.toan-man`) và `Kho.astro` (khối `@media (max-width: 48rem)`).
4. **Theo dõi góp ý game sau `f7673f1`.** Còn ai lọc nhanh bằng cách chọn lần lượt bốn nghi vấn không. Nếu chủ dự án thấy vẫn dễ, hỏi lại hướng; ghi chú cũ: chặn số lượt đo không giải quyết (một cốc + bảng đã đủ lọc).
5. **IndexedDB:** từ 2026-12-22 (`4fc883d`) nạp IndexedDB xong thì xoá bản localStorage cũ của `ngoc-lich-su`, `ngoc-ho-so`, `ngoc-ban-doi`, `ngoc-phieu-phan-cap`. Có ai báo mất sổ thì xem lại `nap()` trong `kho-lon.ts`.
6. **Khoảng trống còn lại:** nhân đôi cạnh giác của kunzite vẫn chưa có nguồn nói thẳng (đã tra GIA, IGS, Read *Gemmology* 2005, G&G 2013, 2020; cần Webster, O'Donoghue, Liddicoat bản in vì Google Books chặn); uvarovite đã có bao thể và UV trơ theo J. Gemmology 2006 tr. 100 (mỏ Saranovskoye, 2026-12-08); nβ andalusite, iolite quyết **không điền** (không có nguồn cho đúng vật liệu đá quý, `decision.md` 2026-12-08); lỗi kéo sợi chỉ khúc xạ kế chưa tái hiện (đã thử Xưởng ba kiểu kéo, Chrome thường, 2026-12-08); K4 (phép lab nâng cao) đã bỏ, xem `docs/game/co-che-moi.md` mục 7. Ảnh tham chiếu 3D: so với `docs/anh-tham-chieu-3d/` sau mỗi lần đổi three hay shader.
7. **Dọn ổ F:\ (chủ dự án tự xoá, agent bị chặn `rm` trên F:\):** các file `F:\wt-*-build.log`, `wt-*.txt`, thư mục `F:\wt-v15` nếu không dùng.

### Chờ chủ dự án xem
- **Mở lại bài alexandrite (và vài bài có chú thích) trong Keystatic** sau bản `dd53852`: đã kiểm bằng bộ đọc của Keystatic ở máy, chưa kiểm trên `/keystatic` thật (cần chủ dự án đăng nhập).
- **Tên loài của 3 ảnh Thư viện** `chua-ro-tinh-the-hong-tren-da-me`, `chua-ro-vien-giac-cat-oval-xanh-vang`, `chua-ro-cum-tinh-the-vang` (dùng ở `mau-sac-da-quy.mdoc`): có tên thì sửa `ten`/`nhom`, rồi bỏ "(chưa xác định loài)" khỏi chú thích.
- **Nguồn quang phổ, UV còn thiếu** (v7 NC-3, rà lại 2026-12-08): quang phổ ở obsidian, uvarovite (larimar có phổ đo bằng máy, chưa có kết quả kính cầm tay; musgravite đã có); UV ở charoite và riêng thạch anh khói (uvarovite đã có). Cần sách in (Liddicoat *Handbook of Gem Identification*, Webster *Gems*, Henn & Milisenda *Gemmological Tables*) hoặc PDF G&G Summer 1997 Gem News, Spring 2001 Lab Notes cho musgravite.
- Hiệu ứng **bọt khí ở cân thuỷ tĩnh** (mẫu 0,03–0,06 ct).
- **Chữ viết tắt O, Y, G, V** ở sổ màu (so màu): có đủ rõ cho người mới không.
- **Dữ liệu mỏng** ở Xưởng: kính quang phổ chỉ 29/51 đá có số nm; Chelsea chỉ 7 đá; thử kim cương dùng khay 7 viên riêng (kim cương, moissanite, cubic zirconia có trang đá từ 2026-12-07, vào bàn đôi).
- Màn đen chất lỏng nặng: cần thử trên iPhone thật.
- **Bản gốc độ phân giải cao** của infographic demantoid "đuôi ngựa" (`ngoc-hong-luu-demantoid-bao-the-duoi-ngua`, đang 206×206 px). 6 ảnh hẹp khác đã là bản lớn nhất trên Commons (`decision.md`, v5 PD-8).

### Ghi chú cho máy này (`F:\ngoc-gem-wiki`)
- Shell của agent có thể thiếu Node trong PATH: thêm `C:\Program Files\nodejs`.
- Worktree build phải nằm cùng ổ với `node_modules` (dùng `F:\wt-...`), khác ổ thì Astro báo "The URL must be of scheme file". Junction: `New-Item -ItemType Junction -Path F:\wt-x\node_modules -Target F:\ngoc-gem-wiki\node_modules`.
- `gh` chưa cài: PR mở qua link compare. Push thẳng `main` bị bộ phân loại chặn nếu chưa có lời chủ dự án trong lượt.
- Markdoc: đoạn văn mới mở đầu bằng `{% tu %}` có thể làm hỏng build; viết để có chữ đứng trước thẻ.
- Markdoc: `{% chuThich %}` phải để nội dung ở dòng riêng (thẻ mở, chữ, thẻ đóng mỗi thứ một dòng); viết liền thì site vẫn build nhưng Keystatic không mở được bài. Build không bắt được lỗi trang soạn bài: sửa thân bài hàng loạt thì chạy `npm run kiem-ks`.
- Sau khi kéo code: `npm ci` (cần `three-mesh-bvh`, từ 2026-12-07 cả `@vite-pwa/astro`, từ 2026-12-08 cả `postprocessing`, `camera-controls`).
- Thử PWA ở máy: build rồi phục vụ `.vercel/output/static` bằng server tĩnh trên `localhost`; xong nhớ gỡ SW và xoá cache của `localhost` (DevTools > Application), kẻo dev server sau đó bị SW cũ chặn.
