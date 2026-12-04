# Đặc tả nâng giao diện phần Chủ đề

Ngày 2026-12-04. Phạm vi: trang `/chu-de/`, trang bài `/chu-de/<slug>/` và các thành phần dùng chung mà hai trang này gọi tới (kể cả hộp xem ảnh). Không đổi schema, không thêm trường Keystatic: mọi thứ lấy từ dữ liệu sẵn có (`trang-chu-de.yaml`, `anhBia`, `loatBai`, `daLienQuan`).

Nguyên tắc giữ nguyên từ `CLAUDE.md`: không gạch chân link, không đậm 700, không chữ IN HOA, không chuỗi "A · B · C", không "→" sau link, không hiệu ứng khi cuộn. Chuyển động chỉ xảy ra khi người đọc bấm, ngắn (≤ 200 ms), không nảy, tắt hẳn khi `prefers-reduced-motion: reduce`. Chữ giao diện gọn, không câu dẫn thừa. Nguồn chỉ hiện ở cuối bài.

## 1. Vấn đề hiện tại

Đo trên dữ liệu thật (67 chủ đề, 7 khu, 15 loạt) và đọc code:

| # | Vấn đề | Chỗ |
|---|---|---|
| C1 | 51/67 bài có ảnh bìa trùng với một ảnh trong thân bài. Màn rộng thấy cùng một infographic hai lần (đầu bài và giữa bài). Màn hẹp ảnh bìa bị ẩn hẳn (`sizes="… 0px"`), 16 bài có bìa không nằm trong thân thì người đọc điện thoại không bao giờ thấy | `[slug].astro` `.bia` |
| C2 | Ảnh bìa đầu bài không bấm được, không có chú thích hay ghi công | `[slug].astro` |
| C3 | Cột chữ 42rem ở cỡ 17px Be Vietnam Pro ≈ 78–80 ký tự/dòng, quá mức 65–75 | `.noi-dung` |
| C4 | Cuối bài không có bài liên quan ngoài loạt. Bài lẻ (không thuộc loạt) kết thúc cụt ở danh sách nguồn | `[slug].astro` |
| C5 | Bài trong loạt (không phải lộ trình) không biết mình là bài mấy cho tới khi cuộn hết bài | `[slug].astro`, `LoatBai.astro` |
| C6 | Khối loạt bài cuối bài: danh sách 7–9 bài đứng trước nút "Bài sau"; trên 375px phải cuộn qua cả danh sách mới tới nút cần bấm | `LoatBai.astro` |
| C7 | Mục lục ray dọc không cho biết đang đọc tới đâu | `MucLuc.astro` |
| C8 | Hộp xem ảnh: `touch-action: pan-y` chặn chụm hai ngón, ảnh lớn khoá trần 720px với ảnh dưới 1200px. Infographic chữ nhỏ không đọc được trên điện thoại. Không có lối mở ảnh gốc | `HopAnh.astro` |
| C9 | Mở/đóng ảnh có hiệu ứng phóng 0,38 s "hơi nảy" và chuyển ảnh trượt 32px: trái với ý chủ dự án ("hiệu ứng làm hơi mệt") | `HopAnh.astro` |
| C10 | Ảnh trong bài trên điện thoại không có dấu hiệu bấm được (chỉ có con trỏ kính lúp trên máy tính) | `AnhBai.astro`, `Base.astro` |
| C11 | Bảng tràn ngang chỉ có thanh cuộn mảnh, không có dấu hiệu "còn cột bên phải"; cột đầu (tên đá, mệnh…) trôi mất khi cuộn | `Base.astro` |
| C12 | `/chu-de/` dài (67 bài) mà không có ô lọc; lối vào chỉ có 4/7 khu, ba khu còn lại (Ánh sáng và màu sắc, Đá quý Việt Nam, Đá nổi tiếng) chỉ tới được bằng cuộn | `chu-de/index.astro` |
| C13 | Loạt trong khu lưới có số thứ tự nhưng không có lối "đọc từ bài 1"; tên loạt nằm như một nhãn phụ, không đọc ra là một đường học | `chu-de/index.astro` |
| C14 | Thẻ có ảnh cắt 4:3 `object-position: top` từ infographic vuông: hay cắt đúng dòng chữ tiêu đề của infographic; ảnh 64px trên điện thoại là một mảng chữ nhoè | `chu-de/index.astro` |

Đã sửa trước đây, giữ nguyên: mục lục gập có đếm phần trên điện thoại (U14), khung tín ngưỡng nền ấm (U15), các chặng Học kiểm định mở sẵn (U17), ảnh dọc không cao quá `min(80vh, 40rem)` (U16).

## 2. Token dùng lại (không thêm màu mới)

| Vai trò | Token |
|---|---|
| Nền trang | `--nen #f2f4f1` |
| Thẻ, nhãn | `--nhan #fff`, viền `1px var(--ke)` (`#c5cfcb`), bo 4px |
| Chữ / phụ | `--muc #13212a` / `--phu #52646b` |
| Link | `--lien-ket #0e6b5b`, dải chân chữ `inset 0 -0.32em 0` 18% chỉ trong đoạn văn |
| Khối tối (loạt, lộ trình) | nền `--muc`, chữ `#e8eef0`, phụ `#c9d3d6`, nhấn `--vang` (chỉ trên nền tối), bo 10px |
| Tín ngưỡng | nền `#f7f3ea`, dải trái `3px dashed #b39a62`, chữ nhãn `#6b5a2e` |
| Chú thích | `luu-y` `--lien-ket`, `meo` `#845b00`, `canh-bao` `#b3203a` |
| Chữ | tiêu đề Literata 500/600 (`--serif`), thân Be Vietnam Pro 400/500 (`--sans`), 17px/1.7 |

Thang cỡ chữ trong phần chủ đề: h1 `clamp(2.25rem, 6vw, 3.5rem)` (giảm từ 4rem: tiêu đề chủ đề dài, "Kiểm định 2: Chiết suất và khúc xạ kế" đang vỡ 3 dòng ở 375px), h2 thân bài 1.6rem, h3 1.25rem, lời dẫn 1.15rem, chú thích ảnh 0.875rem. Bo góc theo vai trò: thẻ 4px, ảnh 6px, khối tối 10px; không đổ bóng thẻ (bóng chỉ còn ở ảnh bìa đầu bài).

## 3. Trang mục lục `/chu-de/`

### 3.1 Bố cục

```
Màn rộng (≥ 64rem)
┌──────────────────────────────────────────────────────────┐
│ Chủ đề                                                    │
│ Kiến thức chung cho nhiều loại đá, sắp theo việc bạn cần. │
│ [ Lọc chủ đề: bao thể, chứng thư…          ]  67 bài     │
├──────────────────────────────────────────────────────────┤
│ ┌Mới bắt đầu┐ ┌Học kiểm định┐ ┌Sắp mua đá┐ ┌Văn hoá…┐    │  lối vào lớn (khu loiVao)
│ └6 bài──────┘ └N bài, 4 chặng┘ └14 bài──┘ └5 bài───┘    │
│ Cũng có: (Ánh sáng và màu sắc) (Đá quý Việt Nam) (Đá nổi tiếng và lịch sử)   │  chip
├──────────────────────────────────────────────────────────┤
│ Bắt đầu từ đây                     Dành cho người mới…   │
│ Loạt Kiến thức nền   6 bài   [Đọc từ bài 1]               │
│ ┌──①──┐ ┌──②──┐ ┌──③──┐ ┌──④──┐                          │  thẻ có ảnh
│ │ảnh  │ │ảnh  │ │     │ │     │                          │
│ │Tên  │ │Tên  │ │     │ │     │                          │
│ │mô tả│ │     │ │     │ │     │                          │
└──────────────────────────────────────────────────────────┘
```

```
375px
Chủ đề
Kiến thức chung…
[ Lọc chủ đề…            ]
┌ Mới bắt đầu        6 bài ┐
┌ Học kiểm định  N bài, 4 chặng ┐  (nền tối)
┌ Sắp mua đá        14 bài ┐
┌ Văn hoá…           5 bài ┐
(Ánh sáng…) (Đá quý VN) (Đá nổi tiếng…)   chip, xuống dòng, không cuộn ngang
── Bắt đầu từ đây ──
Kiến thức nền  6 bài  [Đọc từ bài 1]
① [ảnh 56] Đá quý là gì
② [ảnh 56] Đá quý hình thành thế nào
…
```

### 3.2 Ô lọc nhanh

- Đặt ngay dưới câu dẫn, trước lối vào. `<search>` + `<input type="search">` có `<label>` thật ("Lọc chủ đề", ẩn bằng `.an-chu`), `font-size: 16px` (tránh iOS phóng), rộng `min(100%, 24rem)`, bo tròn như ô tìm ở đầu trang.
- Khớp tên + `moTa` của bài, không phân biệt dấu (dùng cùng cách bỏ dấu như `/thuat-ngu/`: NFD, bỏ dấu, `đ`→`d`), mọi từ gõ vào đều phải có.
- Khi có chữ: ẩn thẻ không khớp (`hidden`), ẩn loạt/khu không còn thẻ nào, ẩn hàng lối vào và chip; hiện số "12 bài khớp" bên phải ô (vùng `aria-live="polite"`). Khu lộ trình: ẩn bài không khớp trong từng chặng, ẩn chặng rỗng.
- Không khớp gì: một dòng "Không có chủ đề nào khớp. [Tìm "…" trong cả sổ tay](/tim-kiem/?q=…)".
- Ghi `?q=` vào URL bằng `history.replaceState` để chia sẻ được; mở trang có `?q=` thì lọc sẵn.
- Không JS: ô lọc có thuộc tính `hidden`, script mới bỏ `hidden`. Trang vẫn đủ nội dung.
- Không hiệu ứng ẩn/hiện.

### 3.3 Lối vào

- Giữ 4 thẻ lớn cho khu có `loiVao: true` (thẻ Học kiểm định nền tối, số bài màu vàng). Thẻ lớn thêm một dòng `danhCho` dưới tên trên màn ≥ 40rem (hiện chỉ có số bài), để người đọc chọn được mà không phải đọc tên khu.
- Thêm hàng chip "Cũng có:" cho các khu còn lại (khu `loiVao: false`, bỏ khu tự động "Khác" nếu rỗng). Chip: nền `--nhan`, viền `--ke`, bo 999px, cao tối thiểu 44px, rê chuột viền `--lien-ket`. Chip lấy `tenLoiVao`, rỗng thì lấy `ten`. Màn hẹp chip xuống dòng (`flex-wrap`), không cuộn ngang.

### 3.4 Khu và loạt (khu kiểu lưới)

- Đầu khu giữ: h2 + `danhCho` bên phải + `moTa`. Bỏ đường kẻ trên đầu khu khi khu đứng ngay sau lối vào (đã có khoảng trắng 3.5rem).
- Đầu mỗi loạt thành một hàng đường học: tên loạt (Literata 600, 1.2rem, link tới `/loat-bai/#id`), chip đếm "6 bài", và nút "Đọc từ bài 1" (nút viền bo tròn như `.nut-thu` ở trang bài, link tới bài đầu loạt). Không có nút này khi khu chỉ có bài lẻ.
- Bài trong loạt giữ số trong vòng tròn. Trên màn ≥ 40rem nối các vòng số của cùng một hàng thẻ bằng đường kẻ mảnh `1px var(--ke)` chạy ngang qua tâm vòng (vẽ bằng `::after` của `li`, ẩn ở thẻ cuối hàng và khi xuống dòng thì không vẽ là chấp nhận được), để đọc ra là một chuỗi chứ không phải lưới rời. Nếu cách làm này rối khi lưới xuống dòng, bỏ đường nối và giữ số; không thay bằng trang trí khác.
- Bài lẻ trong khu: tiêu đề nhóm "Thêm trong khu này" giữ, thẻ không có số.
- "Đọc thêm:" giữ một dòng chữ, link phân cách bằng dấu chấm phẩy.

### 3.5 Thẻ chủ đề (tách thành `TheChuDe.astro`)

Một thành phần dùng cho cả trang `/chu-de/` và khối "Đọc tiếp" ở cuối bài.

- Màn ≥ 40rem: ảnh trên, `aspect-ratio: 3 / 2`, `object-fit: cover`, `object-position: center 35%` (thay cho `top`: infographic có tiêu đề ở mép trên, cắt quanh 1/3 giữ được phần hình), nền ảnh `--nen`. Dưới ảnh: tên (Literata 600, 1.15rem), `moTa` cắt 3 dòng bằng `line-clamp: 3` (đủ để chọn, thẻ cùng chiều cao).
- Số thứ tự (bài trong loạt) đè góc trái trên ảnh: vòng 1.6rem nền `--nhan`, chữ `--muc`.
- Bài tín ngưỡng nằm ngoài khu tín ngưỡng: viền nét đứt `#b39a62` + dòng nghiêng "Quan niệm dân gian" (giữ như hiện tại).
- Rê chuột: viền `--lien-ket`, tên đổi màu link. Không phóng ảnh, không nâng thẻ.
- Màn < 40rem: hàng ngang, ảnh vuông 3.5rem bên trái (`object-position: center 35%`), tên bên phải, ẩn `moTa`. Cả hàng là vùng bấm, cao ≥ 44px.
- Ảnh luôn `alt=""` (tên bài đã nằm trong link), `loading="lazy"`, `sizes` khớp bề rộng thật: `(min-width: 40rem) 17rem, 3.5rem`.

### 3.6 Khu lộ trình Học kiểm định

Giữ khối tối và ray đánh số. Sửa:
- Thẻ "Mở đầu" hiện ảnh cả trên điện thoại (ảnh vuông 3.5rem bên phải tên), không ẩn.
- Màn ≥ 64rem: 4 chặng thành 4 cột hẹp (≈ 14rem) làm tên bài dài xuống 3 dòng. Đổi thành 2 cột từ 52rem và giữ 2 cột ở mọi màn rộng hơn (`repeat(2, minmax(0, 1fr))`); mỗi chặng mở sẵn, bỏ script `moHet` vì không còn trạng thái gập theo bề rộng (giữ `<details open>` để người đọc tự gập được trên điện thoại).
- Thẻ "Phòng kiểm định" (TheLienKet) đặt ngay sau chặng cuối, trước "Học tiếp", để thứ tự đọc là học xong rồi thử sức.

### 3.7 Khu tín ngưỡng

Giữ nền giấy ấm, dải trái nét đứt, dòng lưu ý. Thẻ bên trong giữ nền `--nhan` để nổi trên nền ấm.

## 4. Trang bài `/chu-de/<slug>/`

### 4.1 Bố cục

```
Màn rộng (≥ 66rem), wrap 72rem
Chủ đề / Học kiểm định
[thanh lộ trình hoặc dòng "Bài 2 trên 6, loạt Kiến thức nền"]
Kiểm định 2: Chiết suất và khúc xạ kế            ┌─────────┐
Lời dẫn (moTa) 1.15rem, tối đa 38rem             │ ảnh bìa │ 15rem, bấm được
                                                  └─────────┘
──────────────────────────────────────────────────────────────
│ thân bài, cột 38rem                         │  Mục lục      │ sticky
│                                              │  ┃ Bạn cần gì │ ray dọc,
│                                              │  ┃ Đo đá…     │ mục đang đọc
│                                              │    Đọc kết quả│ đậm 500 + vạch màu
│ [Thử trên bàn thẩm định]                     │               │
│ ┌ khối loạt bài (tối) ─────────────┐         │               │
│ │ Bài trước | Bài sau               │         │               │
│ │ 1 2 [3] 4 5 6 7                   │         │               │
│ └───────────────────────────────────┘         │               │
│ Đá trong bài: (chip)(chip)(chip)             │               │
│ Đọc tiếp: [thẻ][thẻ][thẻ]                    │               │
│ ▸ Nguồn tham khảo  6 nguồn                   │               │
```

```
375px
Chủ đề / Học kiểm định
[thanh lộ trình]
Kiểm định 2: Chiết suất
và khúc xạ kế                (h1 ≈ 2.25rem)
Lời dẫn…
[ảnh bìa full ngang, ≤ 60vh]  hoặc [ảnh nhỏ 4.5rem cạnh lời dẫn], xem 4.2
▸ Mục lục  6 phần   (gập)
thân bài
…
[Bài trước] [Bài sau]   ← nút đặt trước danh sách loạt
▸ Cả loạt (7 bài)
```

### 4.2 Ảnh bìa (sửa C1, C2)

Ba trường hợp, quyết định ở server trong `[slug].astro`:

1. **Ảnh bìa nằm trong thân bài, trước `##` đầu tiên** (9 bài): kéo lên đầu bài như trang đá (`Astro.locals.anhMoDau`, `AnhBai.astro` bỏ lần gặp đầu). Đầu bài hiện ảnh to, có chú thích + ghi công dưới ảnh, bấm mở hộp xem ảnh. Màn hẹp: ảnh rộng 100% cột, `max-height: min(60vh, 26rem)`, đặt sau lời dẫn.
2. **Ảnh bìa nằm ở giữa thân bài** (42 bài): không kéo lên, để ảnh ở đúng chỗ đọc. Đầu bài chỉ hiện bản nhỏ làm dấu nhận diện: màn ≥ 52rem vuông 11rem; màn hẹp vuông 4.5rem nằm bên phải lời dẫn. Bản nhỏ là link tới `#<id figure>` trong bài (thêm `id` cho figure trong `AnhBai.astro`, lấy từ mã thư viện); bấm thì cuộn tới ảnh trong bài (không mở hộp ảnh để không có hai lối xem một ảnh). `aria-label="Tới ảnh trong bài: <chú thích>"`.
3. **Ảnh bìa không có trong thân bài** (16 bài): như trường hợp 1 nhưng không phải bỏ ảnh nào trong thân. Màn hẹp vẫn hiện (hiện nay bị ẩn).

Chú thích ảnh bìa lấy `alt`/ghi công từ Thư viện (`layAnhThuVien`, `layGhiCong`), như trang đá.

### 4.3 Dòng vị trí trong loạt (sửa C5)

- Bài thuộc khu lộ trình: giữ `ThanhLoTrinh`.
- Bài thuộc loạt khác: một dòng ngay dưới breadcrumb, chữ `--phu` 0.95rem: "Bài 3 trên 6 trong loạt [Kiến thức nền](#loat-kien-thuc-nen)". Link nhảy xuống khối loạt cuối bài (`LoatBai` thêm `id="loat-<id>"` trên `<nav>`). Bài thuộc hai loạt: chỉ ghi loạt đầu tiên.
- Bài lẻ: không có dòng này.

### 4.4 Cột chữ và mục lục (sửa C3, C7)

- `.noi-dung` `max-width: 38rem` (≈ 68–72 ký tự Việt ở 17px). Lưới màn rộng: `minmax(0, 38rem) 15rem`, `column-gap: 4rem`, căn trái cả khối. Đo lại sau khi sửa bằng cách đếm ký tự một dòng đoạn văn dài nhất; nếu trên 75 thì hạ còn 37rem.
- Lời dẫn đầu bài và `ThanhLoTrinh` cũng giới hạn 38rem.
- Bảng, ảnh, khối chú thích, khối loạt bài nằm trong cùng cột 38rem (không tràn ra lề).
- Mục lục ray dọc (sidebar, ≥ 66rem): đánh dấu mục đang đọc bằng `IntersectionObserver` trên các `h2` của thân bài: mục đang đọc chữ `--muc`, đậm 500, vạch trái 2px `--lien-ket`, `aria-current="true"`. Đổi trạng thái tức thì, không transition. Không JS: mục lục như hiện tại. Áp dụng chung cho trang đá (cùng component), không thay đổi gì khác ở trang đá.
- Mục lục điện thoại giữ bản gập có "N phần".

### 4.5 Khối chú thích (`ChuThich.astro`)

Giữ dải trái 4px và nền pha màu. Chỉnh nhỏ:
- Bo `0 6px 6px 0` (thống nhất với ảnh), `padding: 0.9rem 1.1rem`.
- Nhãn ("Lưu ý", "Mẹo", "Cảnh báo") Literata 600 1rem, cùng màu dải; khoảng cách nhãn tới chữ 0.2rem.
- Trong khung tín ngưỡng: nền chú thích pha với `#f7f3ea` thay vì trắng, để không thành ô trắng giữa nền ấm.

### 4.6 Bảng (sửa C11, sửa trong `Base.astro`, áp dụng mọi trang có `.noi-dung`)

- Hàng tiêu đề: chữ 600, `border-bottom: 2px solid var(--muc)`, nền trong suốt. Không in hoa.
- Ô: giữ kẻ dưới `1px var(--ke)`; hàng cuối không kẻ.
- Bảng tràn (`.cuon-bang.tran`): cột đầu `position: sticky; left: 0` nền `--nen` (trong khung tín ngưỡng nền `#f7f3ea`), viền phải 1px `--ke`; bóng mờ mép phải báo còn cột, làm bằng nền `background-attachment: local, scroll` (kỹ thuật scroll shadow thuần CSS, không JS, không chuyển động).
- Dòng nhắc "Vuốt ngang để xem hết" (0.85rem `--phu`) chỉ hiện trên khung `.tran` ở màn < 40rem, đặt trên bảng.

### 4.7 Khung tín ngưỡng (bài `loai: tin-nguong`)

Giữ nền giấy ấm và dải nét đứt bao cả thân bài. Chỉnh:
- Dòng lưu ý đầu khung thành hàng nhãn: "Quan niệm dân gian" (Literata 600, `#6b5a2e`) và câu "Phần này ghi lại quan niệm dân gian, không phải kết luận khoa học." ngay dưới, chữ thường không nghiêng. Không lặp câu này ở chỗ khác trong trang.
- Bảng trong khung: tiêu đề kẻ `2px #b39a62`; cột sticky nền `#f7f3ea`.
- Ảnh trong khung: nền ảnh `#fff` giữ, viền `1px #e4d9bf`.

### 4.8 Cuối bài (sửa C4, C6)

Thứ tự cố định:
1. Nút "Thử trên bàn thẩm định" (nếu có, dữ liệu từ `lienKetChuDe`, không sửa file game).
2. Khối loạt bài (tối). Trong `LoatBai.astro`:
   - Đưa cặp nút "Bài trước / Bài sau" lên ngay dưới tên loạt, danh sách bài xuống sau.
   - Loạt trên 5 bài và màn < 40rem: danh sách nằm trong `<details>` "Cả loạt (7 bài)", gập sẵn; màn rộng mở sẵn và ẩn nút gập (cùng cách `::details-content` đang dùng ở `/chu-de/`).
   - Thêm `id="loat-<id>"` cho neo ở 4.3.
   - Không đổi giao diện khi dùng ở trang đá/nhóm ngoài hai điểm trên (kiểm lại `da/[slug].astro`, `nhom/[slug].astro`).
3. "Đá trong bài": giữ chip có icon đá (đổi tên h2 "Đá liên quan" thành "Đá trong bài" vì danh sách chỉ gồm đá mà thân bài thật sự nhắc). Tối đa 12 chip, còn lại gói vào chip "Thêm N đá" mở `<details>`.
4. "Đọc tiếp": tối đa 3 thẻ `TheChuDe` (bản có ảnh). Chọn theo thứ tự: bài cùng khu nhưng khác loạt, rồi bài cùng `daLienQuan` nhiều nhất, bỏ bài đã có trong khối loạt và bài đang đọc. Bài thuộc lộ trình không có khối này (đã có nút chặng sau). Hàm chọn đặt ở `src/trang-chu-de.ts` (`baiDocTiep(khu, entry)`), chạy lúc build.
5. Bộ ảnh (chỉ khi `thuVien`/`boAnh` có ảnh; hầu hết bài để trống).
6. Nguồn tham khảo: giữ `NguonSach` gập sẵn, có đếm. Chỉnh: tiêu đề tóm tắt cao ≥ 44px; khi mở, danh sách giới hạn 38rem. Không thêm gì khác.

## 5. Xem ảnh (sửa C8, C9, C10)

Áp dụng cho `AnhBai.astro` (ảnh trong bài), ảnh bìa đầu bài, `BoAnh.astro` và `HopAnh.astro`; dùng chung với trang đá, mỏ, nhóm.

### 5.1 Ảnh trong bài

- Giữ figure, chú thích dưới ảnh, ghi công nhỏ.
- Dấu bấm được: góc dưới phải ảnh một nút tròn 2rem nền `rgb(19 33 42 / 0.7)`, icon kính lúp trắng 1rem (SVG nội tuyến, `aria-hidden`). Màn cảm ứng (`@media (hover: none)`) luôn hiện; màn có chuột hiện khi rê/focus. Không phóng ảnh khi rê.
- `figure` có `id="anh-<mã thư viện>"` (ảnh ngoài thư viện: không có id) cho link từ ảnh bìa.

### 5.2 Hộp xem ảnh

- Mở/đóng: bỏ hiệu ứng phóng từ thumbnail (view transition `anh-mo`) và "nảy". Thay bằng hiện mờ dần 150 ms của nền + ảnh (đã có sẵn nhánh `:not(.vt)`); tắt khi giảm chuyển động. Chuyển ảnh trước/sau: đổi ngay, không trượt.
- Kích thước ảnh: bỏ `aspect-ratio: 1` cố định; ảnh `max-width: 92vw; max-height: calc(100dvh - 9rem)`, giữ tỷ lệ thật. Bỏ trần 720px; trần là bề rộng thật của bản WebP lớn nhất.
- Phóng to để đọc chữ infographic:
  - Nút "Phóng to" (icon kính lúp có dấu +) cạnh nút đóng. Bấm, hoặc bấm đúp lên ảnh, thì ảnh hiện ở 100% điểm ảnh thật (hoặc 2× nếu ảnh nhỏ hơn màn), kéo để di chuyển (pointer events), bấm lại để về vừa màn. Phóng/thu đổi ngay, không animation.
  - Màn cảm ứng: cho phép chụm hai ngón khi đang phóng (`touch-action: none` trong trạng thái phóng, `pan-y` khi vừa màn để vuốt chuyển ảnh vẫn chạy). Không vuốt chuyển ảnh khi đang phóng.
  - Ảnh lớn khi phóng: dùng ảnh gốc ở `href` (độ phân giải cao nhất), tải khi bấm phóng, có chữ "Đang tải ảnh gốc…" nếu quá 300 ms.
- Link "Mở ảnh gốc" (chữ nhỏ cạnh bộ đếm "2 / 5"), mở tab mới, để người đọc tự phóng bằng trình duyệt hoặc lưu.
- Nút trước/sau: giữ 48px; màn < 40rem đặt ở đáy hai bên (như hiện tại), chú thích không bị nút che: thêm `padding-bottom` cho figcaption bằng chiều cao nút.
- Thứ tự trong hộp: mọi ảnh của trang theo thứ tự đọc (ảnh bìa đầu bài nếu là trường hợp 1/3 ở 4.2, rồi ảnh trong bài, rồi Bộ ảnh). Hiện nay đầu bài, thân bài và Bộ ảnh là ba nhóm `data-bo-anh` riêng; gộp thành một nhóm cho trang chủ đề bằng cách đặt `data-bo-anh` trên `<article>` và chỉ một `HopAnh`.
- Bàn phím: giữ ←/→/Esc; thêm `+`/`-` phóng/thu, `0` về vừa màn. Focus trả về đúng ảnh đang xem khi đóng (đã có).

## 6. Màn 375px (kiểm từng điểm)

- Không có cuộn ngang toàn trang (kiểm `document.documentElement.scrollWidth <= 375`).
- `/chu-de/`: ô lọc rộng 100%; 4 lối vào thành hàng một cột (tên trái, số bài phải); chip xuống dòng; thẻ thành hàng 3.5rem ảnh + tên; khối lộ trình đệm 1.25rem.
- Trang bài: h1 ≤ 3 dòng với tiêu đề dài nhất; ảnh bìa theo 4.2; mục lục gập; bảng tràn có cột đầu dính và dòng nhắc vuốt; khối loạt nút trước/sau lên đầu, danh sách gập; thẻ "Đọc tiếp" dạng hàng.
- Mọi vùng bấm ≥ 44×44px (chip, nút gập, ô mục lục, nút hộp ảnh).
- Hộp ảnh: nút đóng và phóng không trùng tai thỏ (`env(safe-area-inset-*)`, đã có cho nút đóng).

## 7. Truy cập

- Ô lọc có label, số kết quả đọc qua `aria-live`; thẻ ẩn dùng `hidden` (bị bỏ khỏi cây truy cập).
- Mục lục: mục đang đọc `aria-current="true"`.
- Ảnh bìa trường hợp 2 là link có tên rõ ("Tới ảnh trong bài: …"); trường hợp 1/3 là link "Phóng to: …".
- Nút phóng trong hộp ảnh có `aria-pressed`.
- Tương phản: chữ `--phu` trên `#f7f3ea` ≈ 5,5:1, `#6b5a2e` trên `#f7f3ea` ≈ 6:1, đạt AA; nút kính lúp trắng trên `rgb(19 33 42 / 0.7)` trên mọi ảnh ≥ 4,5:1 nhờ nền đặc.
- `prefers-reduced-motion`: không còn chuyển động nào trong phần chủ đề; dải link chân chữ đổi tức thì.

## 8. File sẽ sửa

| File | Việc |
|---|---|
| `src/pages/chu-de/index.astro` | Ô lọc + script lọc; chip "Cũng có"; dòng `danhCho` trong lối vào; hàng đầu loạt có "Đọc từ bài 1"; dùng `TheChuDe`; lộ trình 2 cột, bỏ script `moHet`; thẻ Mở đầu có ảnh trên điện thoại; TheLienKet trước "Học tiếp" |
| `src/pages/chu-de/[slug].astro` | Ba trường hợp ảnh bìa; dòng vị trí trong loạt; cột 38rem; một nhóm `data-bo-anh` cho cả bài; thứ tự cuối bài; "Đá trong bài" có giới hạn; khối "Đọc tiếp"; h1 nhỏ lại; tín ngưỡng hàng nhãn |
| `src/components/TheChuDe.astro` | Mới: thẻ chủ đề dùng chung (ảnh, số, tên, mô tả cắt 3 dòng, biến thể hàng trên màn hẹp) |
| `src/trang-chu-de.ts` | Thêm `baiDocTiep`; xuất thông tin "bài thứ mấy trong loạt" nếu `loatChua` chưa đủ |
| `src/components/LoatBai.astro` | `id` neo; nút trước/sau lên trên; danh sách > 5 bài gập trên màn hẹp |
| `src/components/MucLuc.astro` | Đánh dấu mục đang đọc (script nhỏ, không transition) |
| `src/components/ChuThich.astro` | Bo, đệm, nhãn serif; nền trong khung tín ngưỡng |
| `src/components/AnhBai.astro` | `id` figure; nút kính lúp; nhận ảnh bìa đã kéo lên cho trang chủ đề (dùng lại `locals.anhMoDau`) |
| `src/components/HopAnh.astro` | Bỏ phóng/nảy, bỏ trượt; tỷ lệ thật; phóng to + kéo + chụm; "Mở ảnh gốc"; phím `+ - 0` |
| `src/components/BoAnh.astro` | Cho phép không tự gắn `data-bo-anh`/`HopAnh` khi trang đã có nhóm chung (prop `chung`) |
| `src/components/NguonSach.astro` | Vùng bấm 44px, giới hạn bề rộng |
| `src/layouts/Base.astro` | Bảng: tiêu đề kẻ đậm, cột đầu dính, bóng mép khi tràn, dòng nhắc vuốt; nút kính lúp của `.anh-bai` |

Không đụng: `src/game/**`, `src/3d/**`, `src/pages/phong-kiem-dinh/**`, `keystatic.config.ts`, `src/content.config.ts`, nội dung `src/content/**`.

Trang dùng chung cần xem lại sau khi sửa: `src/pages/da/[slug].astro` (MucLuc, LoatBai, HopAnh, AnhBai), `src/pages/nhom/[slug].astro`, `src/pages/mo/[slug].astro` (HopAnh, AnhBai, BoAnh).

## 9. Nghiệm thu

- `npm run kiem` 0 lỗi; `npm run build` rồi `npm run quet` không có link/neo hỏng (neo `#loat-…`, `#anh-…` mới).
- Xem ở 375, 768, 1280px: `/chu-de/`, `/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/` (lộ trình, bảng rộng, ảnh bìa giữa bài), `/chu-de/bao-the-la-gi/` (loạt Bao thể, nhiều bảng, ảnh bìa giữa bài), `/chu-de/da-quy-theo-ngu-hanh/` (tín ngưỡng, ảnh bìa trước `##` đầu: kéo lên, không còn lặp).
- Không ảnh nào xuất hiện hai lần ở kích thước lớn trên cùng một trang.
- Đọc một infographic trong hộp ảnh trên điện thoại: phóng được, kéo được, chữ đọc được.
- Ô lọc: gõ "bao the" (không dấu) ra các bài loạt Bao thể và các bài có chữ đó trong mô tả; xoá chữ thì trang về nguyên trạng; tắt JS thì không thấy ô lọc.
- Bật giảm chuyển động: mở/đóng/chuyển ảnh, mục lục, gập/mở không có chuyển động.
- Chạy skill `web-design-guidelines` trên các file đã sửa.
