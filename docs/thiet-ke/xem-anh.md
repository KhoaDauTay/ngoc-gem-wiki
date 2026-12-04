# Cách xem ảnh — đặc tả

Phạm vi: ảnh trong thân bài (`AnhBai.astro`), hộp xem ảnh (`HopAnh.astro`), lưới Bộ ảnh (`BoAnh.astro`), ảnh mở đầu trang đá. Áp dụng cho trang đá, chủ đề, mỏ, nhóm.

## 1. Hiện trạng

| Chỗ | Đang làm | Vấn đề |
|---|---|---|
| Ảnh trong bài | `figure.anh-bai`, ảnh tự co, trần cao `min(80vh, 40rem)`, chú thích + dòng "Ảnh: tác giả, giấy phép, Wikimedia Commons" | Ảnh dọc và infographic cao gần hết màn, để trống một bên; ảnh nào cũng cùng một kiểu; không có dấu hiệu "bấm để phóng" trên cảm ứng |
| Hộp xem ảnh | `<dialog>` phủ màn, nền pha `--gem`, nút đóng/trước/sau, ← →, vuốt, view transition phóng từ ảnh nhỏ, trượt 32px khi chuyển ảnh | Không phóng to được: infographic 1448×2048 xem trên điện thoại không đọc nổi chữ. Ảnh luôn khung vuông `aspect-ratio: 1` (ảnh ngang 2:1 chỉ chiếm nửa khung). Ghi công là chữ thường, không có link nguồn. Không có dải ảnh nhỏ |
| Nhóm ảnh | Trang đá có **3 hộp riêng**: ảnh mở đầu, thân bài, Bộ ảnh | Đếm "2 / 5" chỉ tính trong từng vùng; ← → không đi hết ảnh của bài; ba `<dialog>` trùng nhau trong DOM |
| Bộ ảnh | Lưới đều, cắt vuông `object-fit: cover` | Cắt mất đầu/đuôi ảnh ngang (63% ảnh là ngang) và cắt chữ infographic |
| Tải ảnh (P2 báo cáo 2026-12-04) | Đã đổi sang WebP lớn nhất trong srcset thay JPG gốc | Luôn tải bậc 1280 kể cả điện thoại 390px; khi cần đọc chi tiết (infographic) thì 1280 lại không đủ |

Số liệu Thư viện (396 ảnh): ngang 251, vuông 84, dọc 61; 26 ảnh tỉ lệ cực (< 0,6 hoặc > 1,8); 11 ảnh ≤ 480px. Infographic (`loai`: `the-thong-tin` 32, `tin-nguong` 15, `quang-hoc` 16) đã có bản 2048px. Bậc WebP lớn nhất bị khung 1280×1600, nên infographic dọc 1448×2048 chỉ có WebP ~1131×1600.

## 2. Nguyên tắc

- Ảnh là mẫu vật: không cắt, không méo, nền trắng như tờ nhãn. Chỉ Bộ ảnh mới xếp lưới, và cũng không cắt.
- Chuyển động chỉ khi người đọc bấm, ngắn (≤ 200 ms), không nảy, không trượt. `prefers-reduced-motion: reduce` → tức thì.
- Một trang = một bộ ảnh: mọi ảnh bấm được trên trang (ảnh mở đầu, thân bài, Bộ ảnh) chung một hộp xem, theo thứ tự đọc.
- Không thêm chữ thừa. Nhãn nút đọc được bằng trình đọc màn hình, giao diện dùng icon.
- Không JS vẫn xem được: link `href` trỏ ảnh gốc.

## 3. Ảnh trong thân bài

### 3.1 Phân loại (tính lúc build trong `AnhBai.astro`)

`r = width / height` từ `src/anh-kich-thuoc.json`; `loai` từ Thư viện (tra theo đường dẫn ảnh, như `layGhiCong`).

| Kiểu | Điều kiện | Class |
|---|---|---|
| Infographic | `loai` ∈ `the-thong-tin`, `tin-nguong`, `quang-hoc`, `bao-the` | `anh-bai info` |
| Dọc | r < 0,9 | `anh-bai doc` |
| Vuông | 0,9 ≤ r ≤ 1,1 | `anh-bai vuong` |
| Ngang | r > 1,1 | `anh-bai ngang` |
| Nhỏ | width ≤ 480 | thêm `nho` |

### 3.2 Trình bày

Cột thân bài rộng 42rem.

| Kiểu | Bề rộng | Chú thích |
|---|---|---|
| Ngang | 100% cột, cao tự nhiên (ảnh > 1,8 vẫn trong cột, không tràn lề) | Dưới ảnh |
| Vuông | tối đa 30rem | Dưới ảnh |
| Dọc | tối đa 22rem, trần cao `min(70vh, 34rem)` | Màn ≥ 48rem: **đặt bên phải ảnh**, sát đáy (`grid-template-columns: auto minmax(12rem, 1fr); align-items: end`). Màn hẹp: dưới ảnh |
| Infographic | dọc: tối đa 24rem; vuông/ngang: tối đa 32rem | Như dọc/vuông tương ứng |
| Nhỏ | không phóng quá kích thước gốc (giữ `max-width: min(100%, Wpx)` hiện có) | Dưới ảnh |

- Khung ảnh: nền `--nhan`, bo 6px. Infographic thêm viền 1px `--ke` (phân biệt tấm thiết kế với ảnh chụp).
- Giữ `width`/`height` trên `<img>` để không nhảy trang. `sizes` theo kiểu: ngang `(min-width: 48rem) 42rem, 100vw`; vuông `(min-width: 48rem) 30rem, 100vw`; dọc/infographic dọc `(min-width: 48rem) 22rem, 100vw` (24rem với infographic).
- Lề trên/dưới figure 1.75rem (giữ).

### 3.3 Chú thích và ghi công

```
Cụm tinh thể actinolit lục sẫm gần đen, Bahia (Brazil)
Ảnh: Rock Currier, CC BY 3.0
```

- Dòng 1: chú thích, 0.875rem, `--phu`, line-height 1.5, tối đa 60ch.
- Dòng 2: ghi công 0.75rem, `--phu`, cả dòng là link tới trang Commons (`nguonAnh`), không dải màu link, rê chuột đổi sang `--lien-ket`. Bỏ chữ "Wikimedia Commons" khỏi dòng vì link đã dẫn tới đó (giấy phép CC BY chấp nhận nguồn dạng link). `chuGhiCong` nhận thêm tham số `{ ngan: true }`; ảnh mở đầu trang đá dùng cùng bản ngắn.
- Không có tác giả lẫn giấy phép (ảnh của chủ dự án) → không có dòng 2.
- `data-pagefind-ignore` trên ghi công (giữ).

### 3.4 Dấu hiệu phóng to

- Nút tròn 36px góc phải dưới ảnh, icon kính lúp có dấu +, nền `rgb(255 255 255 / .9)`, viền 1px `--ke`. Là một phần của link (không phải nút riêng), `aria-hidden`.
- Chuột (`@media (hover: hover)`): hiện khi rê/focus ảnh (chỉ đổi `opacity`, 120ms). Cảm ứng: luôn hiện.
- Con trỏ `zoom-in` giữ nguyên. Focus: `outline 2px var(--lien-ket)`, lệch 3px.
- Ảnh nhỏ (`nho`) không có gì để phóng thêm nhưng vẫn mở hộp xem (để xem cùng bộ, chuyển ảnh).

## 4. Hộp xem ảnh

### 4.1 Bố cục

```
┌──────────────────────────────────────────────────────────┐
│ 3/8                         [−] [+] [⤢ vừa màn] [↗] [✕] │  thanh trên, 56px
│                                                          │
│ [‹]                 ẢNH (giữ tỉ lệ thật)             [›] │  sân khấu
│                                                          │
│ Chú thích ảnh, tối đa 60ch                               │  chân
│ Ảnh: Rock Currier, CC BY 3.0 (link)                      │
│ [▢][▢][■][▢][▢][▢][▢][▢]   dải ảnh nhỏ                   │
└──────────────────────────────────────────────────────────┘
```

- `<dialog>` native, `showModal()`, phủ kín màn (`100vw × 100dvh`), nền đá phiến pha `--gem` + blur như hiện có. Thêm `data-pagefind-ignore`.
- **Sân khấu**: chiếm phần còn lại sau thanh trên và chân. Ảnh `object-fit: contain` theo **tỉ lệ thật** (bỏ `aspect-ratio: 1`), vừa khung sân khấu trừ đệm 1rem; không phóng quá 1× kích thước gốc ở trạng thái "vừa màn" với ảnh nhỏ.
- **Thanh trên** (trái → phải): đếm `3/8` (chữ số đều, 0.9rem, 65% trắng; ẩn khi 1 ảnh); nhóm nút thu nhỏ, phóng to, vừa màn; link "Mở ảnh gốc" (icon mũi tên ra ngoài, `target="_blank"`, `aria-label="Mở ảnh gốc trong thẻ mới"`); nút đóng. Khoảng cách các nút 8px, nút 44×44 (mục tiêu chạm tối thiểu).
- **Trước/sau**: nút 48px giữa mép trái/phải trên màn ≥ 40rem; màn hẹp chuyển xuống chân, hai bên dải ảnh nhỏ. Ẩn khi 1 ảnh. Có vòng lặp ở hai đầu (giữ hành vi hiện tại); đếm `8/8 → 1/8` đã cho biết đã quay lại.
- **Chân**: chú thích 1rem trắng, ghi công 0.8rem 70% trắng, ghi công là link Commons (`rel="noopener"`, mở thẻ mới). Căn trái theo mép ảnh trên màn rộng, căn giữa trên màn hẹp. Chú thích dài quá 3 dòng thì cuộn trong chân, không đẩy ảnh.
- **Dải ảnh nhỏ**: ảnh 56×56 (màn hẹp 44×44) dùng bậc WebP 240, `object-fit: cover` (chỉ là chỉ mục, cắt được), bo 4px, khoảng 6px, cuộn ngang, `scrollbar-width: thin`. Ảnh đang xem: viền 2px trắng + độ mờ 1; ảnh khác độ mờ .55, rê/focus lên .85. Mỗi ô là `<button aria-label="Ảnh 3: chú thích" aria-current="true|false">`. Ẩn khi 1 ảnh. Màn thấp (`max-height: 32rem`, điện thoại xoay ngang) ẩn dải ảnh nhỏ.
- Tất cả nút: nền `rgb(255 255 255 / .12)`, rê `.24`, focus `outline 2px #fff` lệch 3px; nút bị vô hiệu (đã phóng tối đa/vừa màn) `opacity .35`, `aria-disabled="true"`.
- Vùng an toàn: `env(safe-area-inset-*)` cho thanh trên và chân (giữ cách làm hiện tại).

### 4.2 Phóng to, thu nhỏ, kéo

Trạng thái: `tiLe` (1 = vừa màn), `x`, `y` (dịch chuyển, px). Áp bằng `transform: translate(x, y) scale(tiLe)` trên `<img>`, `transform-origin: 0 0`; `will-change: transform` chỉ trong lúc thao tác.

- **Trần phóng**: `tiLeMax = clamp(2, (rộngGốc / rộngVừaMàn) × 2, 6)`. Infographic 2048px vừa màn 360px → 6×; ảnh 1280 vừa màn 900px → 2,8×.
- **Nút + / −**: nhân/chia 1,6 quanh tâm sân khấu. **Vừa màn**: về 1, x = y = 0.
- **Lăn chuột** trên sân khấu: phóng quanh con trỏ, `tiLe *= exp(−deltaY × 0,002)`; `preventDefault` (không cuộn trang). Pinch trên touchpad đến dưới dạng `wheel` có `ctrlKey` → cùng công thức.
- **Chụm hai ngón**: Pointer Events, theo dõi 2 con trỏ; tỉ lệ theo khoảng cách, tâm theo trung điểm. Sân khấu `touch-action: none` (thay `pan-y` hiện tại).
- **Bấm đúp / chạm đúp** (≤ 300ms, lệch ≤ 24px): vừa màn ↔ `min(2,5, tiLeMax)` quanh điểm bấm.
- **Kéo** (chuột hoặc một ngón) khi `tiLe > 1`: di chuyển ảnh, kẹp để mép ảnh không lùi vào trong mép sân khấu (ảnh nhỏ hơn sân khấu theo chiều nào thì căn giữa chiều đó). Con trỏ `grab` / `grabbing`. Không quán tính.
- **Bàn phím**: `+`/`=` phóng, `-` thu, `0` vừa màn. Khi đang phóng, `↑ ↓ ← →` kéo ảnh 15% sân khấu (để đọc infographic không cần chuột); khi vừa màn, `← →` chuyển ảnh. `Page Up`/`Page Down` luôn chuyển ảnh.
- Chuyển ảnh, đổi cỡ cửa sổ, xoay máy → về vừa màn.
- Thông báo (vùng `aria-live="polite"` đã có): "Phóng 2,5 lần" khi đổi tỉ lệ bằng bàn phím/nút; không thông báo khi lăn/chụm.
- Chuyển động phóng: bằng nút/bấm đúp → `transition: transform 160ms ease-out`; lăn/chụm/kéo → theo tay, không transition. Giảm chuyển động → không transition.

### 4.3 Chuyển ảnh

- Nút trước/sau, phím, dải ảnh nhỏ, **vuốt ngang** khi vừa màn (|dx| > 50px và |dx| > |dy|).
- **Vuốt xuống** khi vừa màn (dy > 90px, |dy| > |dx|) → đóng (thói quen trên điện thoại). Không có hoạt cảnh kéo theo tay.
- Khi đang phóng: vuốt/kéo là kéo ảnh, không chuyển ảnh.
- Đổi ảnh: hiện ảnh mới khi `img.decode()` xong (không chớp trắng); hoà mờ 150ms. **Bỏ trượt 32px** hiện có. Giảm chuyển động → đổi tức thì.
- Dải ảnh nhỏ cuộn ô đang xem vào giữa (`scrollIntoView({ inline: 'center', block: 'nearest', behavior: giảm chuyển động ? 'auto' : 'smooth' })`).

### 4.4 Mở và đóng

- Mở: giữ view transition phóng từ ảnh nhỏ, rút còn 220ms, `ease-out`, **bỏ đường cong nảy** `cubic-bezier(.2,.8,.2,1)` ở cuối và bỏ hoạt cảnh `root` 300ms (cả trang nháy). Không có View Transitions → hoà mờ 200ms (giữ `@starting-style`). Giảm chuyển động → không hiệu ứng.
- Đóng: nút ✕, `Esc` (qua sự kiện `cancel`, giữ), vuốt xuống, bấm vào nền ngoài ảnh **khi vừa màn** (khi đang phóng, bấm nền không đóng — dễ lỡ tay lúc kéo). Nút back Android đi qua `cancel` (CloseWatcher) → đóng, không đẩy lịch sử.
- Focus lúc mở: nút đóng (`autofocus`, giữ). Lúc đóng: trả về link của **ảnh đang xem** (giữ), cuộn link đó vào tầm nhìn nếu đã chuyển sang ảnh ở xa (`block: 'nearest'`).
- Khoá cuộn trang khi mở: `html:has(dialog.hop-anh[open]) { overflow: hidden; scrollbar-gutter: stable; }` trong `Base.astro`.
- Tên hộp: `aria-labelledby` = chú thích ảnh đang xem (giữ). Ảnh lớn `alt=""` vì chú thích đã đọc (giữ).

### 4.5 Tải ảnh

Mỗi link `a[data-i]` mang dữ liệu đủ cho hộp xem, không đọc lại `srcset` của ảnh nhỏ:

```html
<a href="/images/thu-vien/x/anh.jpg" data-i
   data-srcset="…-480.webp 480w, …-960.webp 960w, …-1280.webp 1131w, /images/thu-vien/x/anh.jpg 1448w"
   data-w="1448" data-h="2048" data-chu-thich="…" data-ghi-cong="Ảnh: …" data-nguon="https://commons…">
```

- `data-srcset` = mọi bậc WebP **cộng ảnh gốc làm bậc lớn nhất** (khác `thongTinAnh`, vốn bỏ ảnh gốc khỏi srcset). Sinh bằng hàm mới `duLieuXem(src)` trong `src/anh.ts`.
- Ảnh lớn dùng `srcset` đó, `sizes` đặt động = bề rộng hiển thị CSS hiện tại (`Math.ceil(rộngVừaMàn × tiLe)px`). Trình duyệt tự chọn bậc theo DPR: điện thoại 390px DPR 3 lấy bậc 960–1280, máy bàn lấy 1280; **chỉ khi phóng vượt bậc 1280 mới tải JPG gốc** (infographic 2048 để đọc chữ). Cập nhật `sizes` khi kết thúc phóng (không theo từng khung hình).
- Trong lúc chờ bậc lớn hơn: giữ ảnh đang hiện, không có vòng xoay trừ khi chờ > 400ms (vòng 24px góc phải dưới sân khấu).
- Tải trước: chỉ ảnh kế tiếp và ảnh trước, cùng `sizes` vừa màn, bằng `new Image()` có `srcset`/`sizes`. Bỏ tải trước khi `navigator.connection?.saveData`.
- Ảnh nhỏ trong dải: bậc 240 (`anhThe` đã có).
- Ảnh không có trong `anh-kich-thuoc.json` (chưa chạy `anh-nho`): dùng `href`, `tiLeMax = 2`.

### 4.6 Một bộ ảnh mỗi trang

- `HopAnh` đặt **một lần** ở cuối `<main>` của trang; `data-bo-anh` đặt lên vùng bao cả ảnh mở đầu, thân bài và Bộ ảnh. Thu thập `a[data-i]` theo thứ tự DOM.
- Bỏ `<HopAnh />` trong `BoAnh.astro` và các chỗ chèn riêng ở `da/[slug]`, `chu-de/[slug]`, `mo/[slug]`, `nhom/[slug]`.
- Ảnh trùng `src` trên cùng trang (báo cáo có ảnh lặp) chỉ tính một lần trong bộ; bấm bản nào cũng mở đúng vị trí.
- `--gem` của hộp lấy từ trang đá; trang khác dùng màu mặc định `#3d5560`.

## 5. Bộ ảnh

**Chọn: hàng cao đều (justified), không cắt ảnh.** Không chọn masonry cột vì đọc theo cột phá thứ tự designer đã xếp trong Keystatic; không chọn lưới vuông đều vì cắt ảnh ngang và chữ infographic.

- `ul` dùng `display: flex; flex-wrap: wrap; gap: 1rem 0.75rem`. Mỗi `li`: `flex: <r> 1 calc(<r> × 9rem)`, ảnh `aspect-ratio: <w>/<h>; width: 100%; height: auto; object-fit: contain` (`<r>` = tỉ lệ, đặt bằng biến `style="--r:1.42"`). Màn hẹp (< 40rem): cơ số 6.5rem. Hàng cuối không bị kéo giãn: thêm `ul::after { content: ''; flex: 10 1 0; }`.
- Ảnh tỉ lệ cực: kẹp `r` trong [0,6; 2,2] cho bố cục, ảnh vẫn `contain` trong ô (nền `--nhan`).
- Ô: nền `--nhan`, viền 1px `--ke`, bo 4px (theo hệ thẻ danh sách); infographic thêm đệm 4px. Rê/focus: viền chuyển `--muc`, không bóng, không phóng. Có dấu kính lúp như ảnh trong bài (§3.4).
- Chú thích dưới ô: 0.85rem `--phu`, tối đa 2 dòng (`line-clamp: 2`), đủ chữ trong hộp xem. Ghi công 0.72rem, 1 dòng, cắt `…`, `title` = đủ chữ; là link Commons như §3.3.
- `sizes` ảnh trong ô: `(min-width: 48rem) calc(<r> × 12rem), calc(<r> × 9rem)` (làm tròn).
- Ảnh `loai: tin-nguong` trong Bộ ảnh (báo cáo N4): nhãn nhỏ "Quan niệm dân gian" trên ô (nền giấy ấm như khung tín ngưỡng), để không đặt cạnh ảnh khoa học mà không có lời lưu ý. Gỡ hẳn khỏi `thuVien` vẫn là việc của nội dung.
- Tiêu đề "Bộ ảnh" giữ; thêm số ảnh nhỏ cạnh tiêu đề (`<span class="dem">8</span>`, `--phu`).

## 6. Truy cập và kiểm

- Mọi nút trong hộp có `aria-label` tiếng Việt: Đóng, Ảnh trước, Ảnh sau, Phóng to, Thu nhỏ, Vừa màn hình, Mở ảnh gốc trong thẻ mới.
- Tab đi theo thứ tự: thanh trên → trước/sau → chân (link ghi công) → dải ảnh nhỏ; focus không thoát khỏi dialog (native `showModal`).
- Tương phản: chữ trắng trên nền đá phiến ≥ 7:1; đếm và ghi công 65–70% trắng vẫn ≥ 4,5:1 với nền tối nhất pha `--gem` sáng (kiểm với `--gem` vàng của citrine).
- Thử: chuột, touchpad (pinch), điện thoại (chụm, kéo, vuốt ngang/xuống, xoay máy), bàn phím thuần, VoiceOver/NVDA (tên hộp, thông báo chuyển ảnh), `prefers-reduced-motion`, tắt JS, Save-Data. Mạng chậm (DevTools "Slow 4G"): mở infographic, phóng 3× → chỉ lúc đó mới tải JPG gốc.
- Trang thử: `topaz` (8 ảnh trong bài), `sapphire` (ảnh mở đầu + thân + Bộ ảnh), một chủ đề có infographic dọc, một ảnh ≤ 480px.
- `npm run kiem` không đổi; `npm run quet` sau build để chắc link ảnh gốc và link Commons còn đúng.

## 7. File sẽ sửa

| File | Việc |
|---|---|
| `src/components/HopAnh.astro` | Viết lại: bố cục §4.1, phóng/kéo §4.2, chuyển ảnh §4.3, mở/đóng §4.4, tải ảnh §4.5; một hộp cho cả trang §4.6; bỏ trượt 32px và đường cong nảy |
| `src/components/hop-anh/phong-keo.ts` (mới) | Logic phóng/kéo/chụm/bấm đúp tách khỏi `HopAnh.astro` (thuần TS, không phụ thuộc DOM ngoài phần tử truyền vào) |
| `src/components/AnhBai.astro` | Class kiểu ảnh §3.1, `sizes` theo kiểu, dấu kính lúp, ghi công ngắn có link, thuộc tính `data-*` §4.5 |
| `src/components/BoAnh.astro` | Lưới hàng cao đều §5, bỏ `<HopAnh />`, nhãn tín ngưỡng, số ảnh cạnh tiêu đề |
| `src/anh.ts` | Thêm `duLieuXem(src)` trả `data-srcset` (kèm ảnh gốc), `data-w`, `data-h`, tỉ lệ |
| `src/ghi-cong-anh.ts` | `chuGhiCong(g, { ngan })`; thêm tra `loai` theo đường dẫn ảnh (đổi tên `layGhiCong` → `layThongTinAnh` trả cả ghi công và `loai`) |
| `src/thu-vien.ts` | `layAnhThuVien` trả thêm `loai`, `nguonAnh` |
| `src/layouts/Base.astro` | CSS `.anh-bai` theo §3.2–3.4; khoá cuộn khi hộp mở |
| `src/pages/da/[slug].astro` | Một `data-bo-anh` bao ảnh mở đầu + thân + Bộ ảnh, một `<HopAnh mau>`; ghi công ngắn ở ảnh mở đầu; `data-*` §4.5 cho ảnh mở đầu |
| `src/pages/chu-de/[slug].astro` | Một `data-bo-anh` bao thân + Bộ ảnh, một `<HopAnh />` |
| `src/pages/mo/[slug].astro`, `src/pages/nhom/[slug].astro` | Giữ một `<HopAnh />`, đổi chỗ đặt theo §4.6 |

Không đổi: `markdoc.config.mjs` (ảnh vẫn qua `AnhBai`), schema Thư viện, `scripts/anh-nho.mjs` (bậc WebP đủ dùng; ảnh gốc làm bậc phóng lớn nhất).
