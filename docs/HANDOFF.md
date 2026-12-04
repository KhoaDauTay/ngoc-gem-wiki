# Bàn giao cho phiên làm việc mới

Cập nhật: 2026-12-04, commit cuối trên `main`: xem `git log -1`. Đọc theo thứ tự: file này → `CLAUDE.md` → `decision.md` (10 mục đầu) → `docs/phien-ban/README.md` → `docs/phien-ban/v11.md`.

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

## 5. Trạng thái hiện tại

- **Lộ trình 10 phiên bản đã xong** (tổng kết trong `docs/phien-ban/README.md` mục "Tổng kết lộ trình 10 bản"). Số hiện có: đá 107, chủ đề 67, nhóm 13, mỏ 12, thuật ngữ 160, nơi xuất hiện 237, loạt bài 15, Thư viện ảnh 393.
- **Dọn dẹp sau lộ trình (đã push)**: bảng Markdoc bọc `div.cuon-bang` từ server (`markdoc.config.mjs`); ghi công ảnh `data-pagefind-ignore`; `anh-nho.mjs` cảnh báo ảnh Thư viện < 480px (8 ảnh); ảnh cho mỏ Di Linh, Quỳ Châu, Thường Xuân; bù `trang` 186 nguồn G&G (bản sao lưu + script trong scratchpad của phiên cũ, không cần nữa).
- **V11 — kho kiến thức kiểu "This PC" (đang làm, chờ chủ dự án duyệt)**:
  - Ý chủ dự án theo thứ tự: tệp/thư mục lật mở → chê bản "tủ hồ sơ" sơ xài, dàn trải, muốn **một cửa sổ như This PC gói gọn nội dung** → **mỗi file là một ô đá, folder chỉ gom nhóm** (ảnh tham khảo: icon tệp trắng gập góc, nhãn màu, nền tối) → **icon 2D, không ảnh thật; nhiều kiểu xem như This PC**.
  - Bản thử: `src/pages/thu-nghiem/kho/index.astro` (noindex, chưa vào menu) + `src/kho/da-3d.ts` (three.js 0.181, import động, ~126 KB gzip). 8 kiểu xem, sắp xếp, gom nhóm, tìm không dấu, phím mũi tên, URL giữ `?thu-muc=&xem=`, khung xem trước có đá 3D theo `kieu` (KIEU_CAT), điện thoại: cây thành ngăn trượt, xem trước thành tấm trượt dưới.
  - Đã kiểm trên dev (rộng, 375px, bàn phím); **chưa xem trên site thật** sau deploy.
  - Chưa làm: View Transitions khi mở trang đá; thư mục Chủ đề, Thuật ngữ, Loạt bài trong cây; áp thay trang chủ và `/da/`.
  - **Câu hỏi đang treo với chủ dự án**: "Áp kho này thay trang chủ và trang Đá quý chứ?" (lựa chọn: xem thử trước / áp luôn). Chưa có trả lời.
- **Việc còn lại khác**: danh sách "Sau lộ trình 10 bản" trong `docs/phien-ban/README.md` (mỏ Phú Thọ/Bình Thuận/Krông Năng chưa có ảnh, ảnh Thư viện nhỏ, Lighthouse/axe/trình đọc màn hình, kiểm form Keystatic cần chủ dự án đăng nhập…).

## 6. Bước tiếp theo đề xuất

1. Mở https://ngoc-gem-wiki.vercel.app/thu-nghiem/kho/ kiểm bản deploy (8 kiểu xem, đá 3D, 375px).
2. Chờ chủ dự án trả lời câu hỏi ở mục 5; nếu duyệt: viết `docs/phien-ban/v11.md` phần áp dụng, thêm thư mục Chủ đề/Mỏ/Thuật ngữ, View Transitions sang trang đá, thay `/` và `/da/` (giữ URL `/da/<slug>/`, giữ bộ lọc cũ hoặc chuyển thành thư mục), review UI/UX, build, push, ghi nhận xét sau khi lên.
