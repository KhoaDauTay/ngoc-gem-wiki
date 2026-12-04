# Kế hoạch chốt V15: chế độ tập trung, luật nghi vấn mới, màn kết gọn, 3D gom về `src/3d/`

Soạn 2026-12-04, sau khi đọc code thật ở commit `ccaf0db` (V14) cộng đợt rút chữ Phòng lab chưa commit. Tài liệu này **thay** phần chia việc của `v15-ke-hoach.md` (A1–A11) và chốt các mục của `v15-review.md`. Đặc tả mỹ thuật (nửa sau `v15-ke-hoach.md`, mục 0–9) và đặc tả chữ `van-phong-lab.md` vẫn là tài liệu tham chiếu, trừ chỗ tài liệu này nói khác.

Thứ tự ưu tiên khi hai yêu cầu đụng nhau:
1. Ba lỗi chủ dự án vừa báo (mục 1): chế độ tập trung, luật nghi vấn mới, màn kết gọn và quy tắc nguồn.
2. Tài liệu này.
3. `van-phong-lab.md` (trừ các dòng về gạch nghi vấn tự động: luật mới thắng).
4. `v15-review.md`, rồi `v15-ke-hoach.md`.

---

## 0. Hiện trạng sau V14 (đối chiếu trước khi giao, review A-1)

| Hạng mục | Đã có ở V14 | Ở đâu | V15 làm gì |
|---|---|---|---|
| Vẽ theo yêu cầu | Cờ `canVe`, `conDong`, `bongCan`; đứng yên không vẽ; nghỉ tối đa 30 khung/giây | `ban-3d.ts` `vongVe` (dòng 1010) | P2 chuyển thành `taoNguCanh` dùng chung cho bàn và Kho, không viết lại logic |
| MSAA | Render target HalfFloat `samples` 4 (máy nhẹ 0–2), canvas `antialias: false` | `ban-3d.ts` dòng 486 | Giữ; P2 gắn vào bậc |
| Tầng máy nhẹ | `nhe` (cảm ứng, ≤ 4 nhân, màn nhỏ): DPR ≤ 1,5, bóng 512 | `ban-3d.ts` đầu `taoCanhBan` | P2 thay bằng ba bậc Cao / Vừa / Thấp |
| Môi trường | `RoomEnvironment` qua PMREM, `environmentIntensity` 0,5 | `ban-3d.ts` dòng 172 | P2 thay bằng studio tự dựng |
| Đèn `loe` tự quay | PointLight quay 1,4 s ở chế độ nghỉ | `vongVe` | P2 bỏ; điểm loé theo góc xoay của người chơi (P1) |
| Tán sắc | `(ior − 1,45) × 2,5` | `datMauVat` dòng 575 | P1 thay bằng số B–G đọc từ bảng bài; không có số thì 0 |
| Nhãn số cốc | Sprite `depthTest: false`, `renderOrder 10`, hiện cả ở toàn bàn | `taoNhanChu` dòng 86, `vongVe` | **Lỗi chủ dự án báo** → P3, P5 (mục 1.1) |
| Vị trí nghỉ của dụng cụ | Chất lỏng `(0,3; 0; −3,6)`, UV `(−0,6; 0,15; −2,6)` nằm ngay sau mẫu; lưỡng sắc `(−1,9; 0,1; −0,2)` sát mẫu | `themDungCu(...)` | **Lỗi chủ dự án báo** → P5 bố cục lại |
| Bao thể | `depthTest: false`, mờ bằng `filter: blur` CSS | `dungBaoThe`, `datMo` | P1 bao thể theo độ sâu; P5 bỏ `filter` |
| Chữ canvas | `'600 52px system-ui'` | `taoNhanChu` | P4 dùng Be Vietnam Pro tự host (review A-12) |
| Từ chối bằng hình, Esc, chuột phải, âm thanh tắt mặc định, UV hai sóng, bước nguồn gốc | Có | `ban-3d.ts` `khungHoat`, `ban-tham-dinh.ts`, `am-thanh.ts` | Giữ hành vi, chỉ dời file |
| Phím chữ A–F | Đã bỏ (đụng phím số nghi vấn) | `decision.md` V14 | **Không** thêm lại |
| `three-mesh-bvh` 0.10 | Đã có trong `package.json`, chưa dùng | | P1 dùng ở bậc Cao (quyết định agent chính, mục 7) |
| Gạch nghi vấn tự động | `lyDoLoai`, `st.gach`, "Gạch N", "Còn khả năng", "Không khớp: …" | `ban-tham-dinh.ts` `ghi`, `veSo`, `veNghiVan` | **Bỏ** theo luật mới (mục 1.2) |
| Dòng nguồn ở màn kết | `Nguồn: ${dapAn.nguon…}` | `ban-tham-dinh.ts` dòng 1479 | **Bỏ** theo quy tắc nguồn (mục 1.3) |

Ghi chú về code: `ban-3d.ts` 1299 dòng, một hàm `taoCanhBan`; `ban-tham-dinh.ts` 1539 dòng, gồm cả cảnh 2D (`taoCanh2D`, dòng 217) và kiểu `Canh` (dòng 23); `src/kho/da-3d.ts` 141 dòng (`khoi`, `taoSan`), vòng rAF chạy liên tục, `touch-action: none`, đèn `loe` quay cả khi giảm chuyển động.

---

## 1. Ba lỗi chủ dự án báo: đặc tả bắt buộc

### 1.1. Chế độ tập trung (ưu tiên số 1)

Lỗi: nhãn số chất lỏng (2,65 / 2,88 / 3,05 / 3,33 / 4,2) vẽ đè lên đá và nhẫn; cốc, khúc xạ kế, giá phân cực, đèn UV đứng ngay sau hoặc cạnh mẫu, chen vào khung hình.

Luật:
1. **Mẫu và dụng cụ đang dùng luôn ở trên cùng.** Không vật 3D, sprite, nhãn hay lớp HTML nào nằm trước mẫu trên màn hình, trừ chính dụng cụ đang dùng khi nó vật lý ở giữa máy quay và mẫu (kính lúp không có, các dụng cụ khác không có).
2. **Nhãn chữ trong cảnh:** `depthTest: true`, `renderOrder` theo `LOP` (mục 3.1), không bao giờ `depthTest: false`. Nhãn của dụng cụ nào chỉ hiện khi dụng cụ đó đang dùng. Số tỷ trọng thành **nhãn giấy dán trên thân lọ** (mặt phẳng áp sát thành lọ, quay về máy quay), không treo lơ lửng phía trên cốc. Ở góc toàn bàn không hiện số trên cốc.
3. **Dụng cụ không dùng:**
   - Góc toàn bàn: mọi dụng cụ bày ở hai cánh trái phải và mép trước-bên của bàn. Không dụng cụ nào nằm sau mẫu theo hướng máy quay. Hình chiếu hộp bao của từng dụng cụ không cắt hình chiếu hộp bao của mẫu nới rộng 15% mỗi cạnh.
   - Khi đang dùng một dụng cụ: các dụng cụ khác chuyển sang trạng thái `'cat'`: lùi khỏi khung hình (ra ngoài frustum) trong cùng nhịp chuyển cảnh ≤ 450 ms, rồi `visible = false`. Trong khung chỉ còn: bàn, tấm lót, mẫu (kèm nhẫn, nhíp hoặc đế), dụng cụ đang dùng.
   - Giảm chuyển động: cắt thẳng sang trạng thái cuối.
4. **Lớp HTML trên sân khấu** có thứ tự z cố định (mục 3.3) và **không phần tử nào cắt `hopBaoMau()`**, trừ khung thị kính (cố ý thay góc nhìn) và lớp viền tối `.bt-kinh` (giữa trong suốt).
   - `.bt-the-dc`: chỉ hiện ở góc toàn bàn; khi cầm dụng cụ, chữ thao tác về đầu bảng điều khiển.
   - `.bt-bat-sang`: chữ nhỏ ở mép dưới sân khấu, ngoài hộp bao mẫu.
   - Bảng điều khiển đè mép dưới sân khấu: P7 báo chiều cao bảng qua `canh.datVungTrong({ tren, duoi })`, P5 dời tâm khung hình (`camera.setViewOffset`) để mẫu nằm trong phần còn lại.
5. Cảnh 2D (`?canh=2d`, máy không có WebGL2) theo cùng luật: dụng cụ không dùng không vẽ, nhãn cốc chỉ hiện khi dùng chất lỏng.

Giao vai: **P5** bố cục cảnh, máy quay, `tap-trung.ts`, `hopBaoMau`, `datVungTrong`, công cụ kiểm `?debug=tap-trung`. **P3** `datTrangThai('nghi' | 'dang-dung' | 'cat')` cho từng dụng cụ, nhãn giấy trên lọ. **P7** lớp HTML, z-index, `datVungTrong`, cảnh 2D.

Tiêu chí kiểm (đo được):
- `?debug=tap-trung` vẽ khung đỏ quanh hình chiếu mẫu, khung vàng quanh mọi vật và nhãn còn hiện; `console.warn` mỗi khi hai khung cắt nhau. Chụp 7 ảnh (toàn bàn + 6 dụng cụ) ở 1440×900 và 375×667, cả 3D và 2D: không khung vàng nào cắt khung đỏ, không có cảnh báo.
- Ở 6 góc dùng dụng cụ, đếm `visible` trong cảnh: chỉ có bàn, tấm lót, mẫu và phụ kiện của mẫu, dụng cụ đang dùng.
- `grep -n "depthTest: false" src/3d` chỉ còn ở lớp viền thị kính nếu có, không ở nhãn hay bao thể.
- Với mọi phần tử `.bt-san > *` đang hiện (trừ `.bt-canh`, `.bt-kinh`, thị kính), `getBoundingClientRect()` không cắt `hopBaoMau()`; P7 viết hàm `kiemLopHtml()` chạy dưới `?debug=tap-trung`.

### 1.2. Luật nghi vấn mới (ưu tiên ngang số 1, thay luật V12)

(a) Game **không bao giờ** tự gạch, tự loại hay đánh dấu khớp/không khớp nghi vấn trước khi người chơi kết luận. Bỏ: "Gạch N:", "Chưa gạch thêm", "Còn khả năng.", "Không khớp: …", "Đã đoán, không đúng.", lớp `.bt-gach` tự động, `st.gach`, lời aria-live về gạch, chip "Còn N nghi vấn". Hàm `lyDoLoai` chỉ còn dùng ở màn kết.

(b) Sổ ghi chỉ ghi **kết quả đo**, ngắn, khuôn `Dụng cụ: kết quả`. Không diễn giải. Bảng chuỗi (P7 viết vào `ban.ts`, hàm mới `cauSoNgan`; `cauSo` cũ chỉ còn cho chế độ khác nếu có nơi dùng):

| Phép đo | Chuỗi mới |
|---|---|
| Khúc xạ kế, một vạch | `Khúc xạ kế: 1,544` |
| Khúc xạ kế, hai vạch | `Khúc xạ kế: 1,762 – 1,770` |
| Khúc xạ kế, vượt thang | `Khúc xạ kế: kết quả âm (trên 1,81)` (số lấy từ `dc.khucXaKe.gioiHan`) |
| Kính phân cực | `Phân cực: tối suốt vòng` / `Phân cực: sáng tối 4 lần mỗi vòng` |
| Kính lưỡng sắc | `Lưỡng sắc: hai ô khác màu` / `Lưỡng sắc: hai ô cùng màu` / `Lưỡng sắc: tuỳ mẫu` |
| Chất lỏng | `Chất lỏng 3,05: chìm` (nổi, lơ lửng, chìm) |
| UV | `UV dài: trơ` / `UV dài: phát quang` (tương tự `UV ngắn`) |
| Kính lúp, cát khai | `Lúp: thấy cát khai` / `Lúp: không thấy cát khai` |
| Kính lúp, bao thể | `Lúp: bao thể kim, bọt khí` (tên ngắn từ `KieuBaoThe`, ≤ 8 chữ) / `Lúp: không thấy bao thể` |
| Chấu che | `Lúp: chấu che cạnh đá` (thay `CAU_CHAU_CHE`) |
| Dấu vết (bước nguồn gốc) | `Lúp, soi lại: vân tăng trưởng cong, bọt khí` / `Lúp, soi lại: không thấy gì lạ` |

- Bài không có số chiết suất, hay không xếp được trơ / phát quang cho một sóng UV: sổ không ghi dòng nào cho phép đo đó (dòng "chưa ghi", "chưa rõ" lộ đáp án qua ô trống của bảng số).
- Bỏ trích "Bài viết ghi: “…”" trong sổ. Câu nguyên văn chỉ ở màn kết, trong `<details>`.
- Vì sổ không còn diễn giải, hai lỗi `van-phong-lab.md` ghi cho `ban.ts`/`kiem-dinh.ts` (nhánh `'otl'` rơi vào "Chỉ một mép bóng"; hai bản câu đẳng hướng/dị hướng) được sửa luôn: khúc xạ kế vượt thang có dòng riêng, lưỡng chiết vượt thang không ghi dòng nào; phân cực chỉ còn một cặp chuỗi ở bảng trên. `kiem-dinh.ts` `moTaKetQua` (dùng ở màn kết) theo bảng 2.5 của `van-phong-lab.md`.
- aria-live sau mỗi lần đo: `Đã ghi: ${cauSoNgan}` (dưới 15 chữ).

(c) Thẻ nghi vấn: số và tên đá (số là nhãn phím 1–6, `aria-hidden`), nút **Chọn**, nút bật tắt **Loại** (`aria-pressed`). Người chơi tự gạch, tự bỏ gạch như ghi nháp; gạch tay hiện bằng gạch ngang tên, mờ 60%. Phím: 1–6 đưa focus tới thẻ; trên thẻ, `Delete` hoặc `x` bật tắt Loại.
   - **Bảng số tham chiếu** (một bảng, dưới danh sách thẻ, `<table>` gọn): hàng đầu "Mẫu" = kết quả đo; mỗi nghi vấn một hàng; mỗi kênh **đã đo** một cột; ô chỉ chứa giá trị ngắn trong bài (`1,746–1,755`, `đẳng hướng`, `3,77–3,81`, `trơ`), không câu chữ, không tô màu, không ký hiệu khớp. Kênh chưa đo thì chưa có cột (giữ luật V12). Hàm mới `giaTriNgan(d, ma): string | null` trong `ban.ts` (thay `giaTriBai` ở bàn).
   - Bỏ dòng gợi ý "Giá trị trong bài của mỗi nghi vấn chỉ hiện…" (bảng tự nói).
   - Chọn hai bước (review B-6): **Chọn** đánh dấu thẻ đang chọn; nút dính đáy **Đóng dấu: X** chốt. Không hỏi "còn N khả năng" (game không biết người chơi đã loại gì đúng hay sai).

(d) Phản hồi chỉ sau khi người chơi đóng dấu: kết quả, một lý do (kênh đo phân biệt), một link. Lúc này bảng đối chiếu mới chỉ ra kênh nào loại nghi vấn nào (P9, mục 1.3).
   - Đoán sai lần 1: tiêu đề `Sai: không phải X.` cộng `Còn 1 lần.` Không gợi ý dụng cụ (bỏ khối `goiY`), không link. Thẻ X tự chuyển sang Loại (đây là kết quả của lần chọn, không phải game giải hộ).

(e) Điểm và số lần đoán: P7 quyết bằng mô phỏng (mục 5, P7), ghi lý do vào báo cáo. Đề xuất mặc định để mô phỏng thử:
   - đúng lần đầu 100; đúng lần hai 40; sai hai lần 0;
   - ca khó +50; nguồn gốc đúng +30;
   - **bỏ thưởng chuỗi** khỏi điểm (review B-5), chuỗi chỉ hiển thị ở trang chọn chế độ;
   - dấu "Giải gọn" khi `soDo ≤ doKho`, không cộng điểm;
   - sai nguồn gốc: giữ điểm loài, mất +30, không về 0 chuỗi (review B-14).

Giao vai: logic (`ban.ts`, `kiem-dinh.ts`), thẻ nghi vấn, gạch tay, bảng số, sổ ghi (`ban-tham-dinh.ts/.css`) cho **P7**; màn kết đối chiếu cho **P9**; `docs/game/thiet-ke-game.md` cho **P7**.

Tiêu chí:
- `grep -rn "Gạch\|Còn khả năng\|Không khớp\|bt-gach\|st.gach" src/game src/pages/phong-kiem-dinh` rỗng (trừ chú thích lịch sử).
- Đo 3 kênh, không đóng dấu: DOM không có thẻ nào gạch, không lớp nào khác nhau giữa các thẻ ngoài lớp do người chơi bật.
- Mọi dòng sổ ≤ 10 chữ, trừ dòng bao thể và dấu vết (≤ 14).

### 1.3. Màn kết gọn và quy tắc nguồn

**Quy tắc nguồn:** nguồn chỉ ghi ở bài viết (trang đá, trang chủ đề). Game và mọi chỗ dùng lại số liệu không in danh sách nguồn, chỉ có một link tới bài. Không đụng `nguon` trong `src/content/` và trang bài.
- Bỏ dòng `Nguồn: …` ở màn kết (`ban-tham-dinh.ts` dòng 1479) và lớp `.pkd-nguon` (`phong-kiem-dinh.css` dòng 121).
- Bỏ câu "Nguồn: trang Thuật ngữ" ở `thuat-ngu.astro` dòng 11.
- `do-vui.ts` dòng 183 và `cau-hoi.ts` dòng 173, 218: bỏ `footer` nguồn dưới trích dẫn; nếu `lienKet` chưa có link tới bài được trích thì thêm link đó vào `lienKet` (một link, không chú thích).
- `xuat-du-lieu.ts` dòng 136: bỏ trường `nguon` khỏi `du-lieu.json`; `kiem-dinh.ts` dòng 78: bỏ `nguon` khỏi kiểu `DaGame`. Các trường `khucXaKe.nguon`, `chatLong.nguon`, `phanCuc.nguon` là link bài, giữ nhưng đổi tên thành `bai` (P1 ở `xuat-du-lieu.ts`, P7 ở kiểu và chỗ dùng; cùng một tên, xem mục 3.2).
- Soát cụm "theo bài viết", "trên trang", "bài viết về mẫu này" ở mọi chữ Phòng kiểm định; mỗi vai soát file của mình.

**Màn kết một mẫu** (P9 dựng, P7 gọi). Tối đa 3 dòng chữ, một bảng, một link, một nút:

```
[h3]  Đúng: Uvarovite. +100            (Sai hai lần: "Đáp án: Uvarovite. 0 điểm")
[bảng đối chiếu: hàng Mẫu + các nghi vấn, cột kênh đã đo; ô kênh đã loại nghi vấn đó có dấu ✕
 kèm chữ ẩn "loại"; hàng đáp án in đậm 600]
[p]   3 phép đo, tối thiểu 2. Khách khai sai.     (đúng: "Khách khai đúng.")
[p]   Đọc bài Uvarovite (link /da/<slug>/)   [nút Mẫu tiếp]
```

- Bỏ: khối `dl` Khách khai/Kết quả đo (phiếu đã hiện "Khách khai", con dấu đã hiện kết quả), câu "Khách khai sai: đây không phải…", phần diễn giải điểm trong ngoặc, bảng "Số liệu của X trên trang" (số của đáp án nằm trong hàng đáp án của bảng đối chiếu), dòng nguồn.
- Khi người chơi đã đoán sai một lần: thêm `<details><summary>Cách phân biệt</summary>` với **một** câu `cachPhanBiet` (từ `doanPhanBiet`), footer `Bài X` là link. Không có thì không thêm.
- Bước nguồn gốc: dòng 2 thành một lý do ngắn từ `lyDoNguonGoc` (≤ 20 chữ, phần trích đầy đủ trong `<details>`), link là `Kiểm định 7`. Giữ ba lời rào của `van-phong-lab.md` mục 3.
- "Giải gọn": chữ nhỏ trên con dấu phiếu, không thêm dòng ở màn kết.
- aria-live khi kết: chỉ tiêu đề h3 (focus vào h3, không đọc lại bằng `bao`).

**Tổng kết ca trực** (P9): `<dl>` ba dòng (Đúng `n/5`, Bắt được khai sai `a/b`, Giải gọn `g mẫu`), bảng tổng kết (cột theo bảng 2.4 `van-phong-lab.md`), một link đọc tiếp (bài Kiểm định của kênh người chơi dùng ít nhất trong ca), nút "Mở ca trực mới". Bỏ câu "Mỗi tên đá dẫn tới bài viết…".

**Toàn bộ chữ Phòng kiểm định:** áp `van-phong-lab.md` mục 1 (đề ≤ 12 chữ, hướng dẫn ≤ 20 chữ, mở đầu 1–2 câu, luật gập trong `<details>`, phản hồi = kết quả + một lý do + một link, aria-live < 15 chữ), mục 2 (bảng thay chữ: 2.1 cho P8, 2.2–2.5 cho P7; mọi dòng nói về "Gạch" bị luật mới thay), mục 3 (không được đổi).

Tiêu chí:
- `grep -rn "Nguồn:" src/game src/pages/phong-kiem-dinh` rỗng; `grep -n '"nguon"' .vercel/output/static/phong-kiem-dinh/du-lieu.json` không còn mảng sách.
- Ở 375×667, từ đầu màn kết tới nút "Mẫu tiếp" vừa một màn hình khi các `<details>` đóng.
- Đếm chữ màn kết (không tính bảng, tên đá): ≤ 25 chữ.

---

## 2. Cây thư mục sau khung

Mọi code 3D (bàn thẩm định và Kho) nằm trong `src/3d/`. Logic game và giao diện HTML ở `src/game/`. Cảnh 2D không phải 3D nên ở `src/game/ban-ui/`.

```
src/3d/
  hop-dong.ts                 KHUNG (đóng băng sau khung): kiểu chung, LOP, Bac
  nen/                        dùng chung bàn + Kho
    kha-nang.ts               P2  dò WebGL2, giảm chuyển động, chọn bậc, khoá ban3d-bac, ban3d-hinh
    renderer.ts               P2  taoNguCanh: renderer, cảnh, máy quay, vòng vẽ theo yêu cầu, dừng khi khuất/ẩn tab, mất context
    moi-truong.ts             P2  môi trường studio PMREM (bàn, Kho)
    den.ts                    P2  đèn bàn, rig UV, đèn rọi màu đá của Kho
    hau-ky.ts                 P2  composer, bloom, vignette + dither; bậc Thấp vẽ thẳng
    vat-lieu.ts               P4  thư viện vật liệu (kim loại, thép chải, vàng, thuỷ tinh, cao su, nhung) + texture thủ tục
    chu-canvas.ts             P4  chữ vẽ lên canvas bằng font site
    bong-nuong.ts             P4  bóng tiếp xúc nướng sẵn
    hoat-canh.ts              P5  tween, đường cung (vector tạm, ngắt được)
  da/
    hinh.ts                   P1  giacBrilliant, giacBac, khoi(kieu) (từ src/kho/da-3d.ts), khối thô
    tan-sac.ts                P1  dispersionTuBG
    vat-lieu-da.ts            P1  MeshPhysical đá giác/cabochon/thô; chế độ phân cực, UV
    khuc-xa-bvh.ts            P1  khúc xạ BVH bậc Cao (three-mesh-bvh, GLSL port drei, giữ dòng giấy phép MIT)
    hieu-ung.ts               P1  mắt mèo, sao (chỉ làm nếu rẻ, mục 4 P1)
    bao-the.ts                P1  bao thể theo độ sâu, depthTest đúng
    diem-loe.ts               P1  điểm loé tính trên CPU theo góc xoay
  ban/                        bàn thẩm định
    index.ts                  P5  taoCanhBan: lớp ghép, API CanhBan (thay src/game/ban-3d.ts)
    bo-cuc.ts                 P5  VI_TRI dụng cụ (nghỉ, dùng, cất), DIEM_MAY
    may-quay.ts               P5  chuyển cảnh ≤ 450 ms, setViewOffset, hopBao
    tap-trung.ts              P5  chế độ tập trung, ?debug=tap-trung
    tuong-tac.ts              P5  raycast rê/chọn dụng cụ ở góc toàn bàn
    cu-chi.ts                 P5  nhận diện kéo một ngón (ngang xoay, dọc lấy nét), chuột, bàn phím không ở đây
    tu-choi.ts                P5  hoạt cảnh từ chối (chuyển từ khungHoat)
    ban-go.ts                 P4  mặt bàn, tấm lót, phông, vật dụng phụ
    gia-do.ts                 P4  nhẫn (theo hình thức), nhíp, đế
    dung-cu/chung.ts          P3  dựng hitbox, nhãn, datTrangThai dùng chung
    dung-cu/kinh-lup.ts       P3
    dung-cu/khuc-xa-ke.ts     P3
    dung-cu/phan-cuc.ts       P3
    dung-cu/luong-sac.ts      P3
    dung-cu/chat-long.ts      P3  lọ, nhãn giấy, hoạt cảnh thả (chuyển từ thaChatLong)
    dung-cu/den-uv.ts         P3
  kho/
    xem-truoc.ts              P6  xem trước 3D của Kho (thay src/kho/da-3d.ts)

src/game/
  ban-tham-dinh.ts            P7  lớp ghép giao diện bàn
  ban-tham-dinh.css           P7
  ban.ts, kiem-dinh.ts        P7
  am-thanh.ts                 P3  (thêm tiếng cham, tick)
  luu.ts                      P8
  lien-ket-game.ts            P8  (mới) đá chơi được, URL đo thử
  xuat-du-lieu.ts             P1
  bang-kiem-dinh.ts           P1  (chỉ thêm đọc tán sắc)
  ban-ui/
    hop-dong.ts               KHUNG (đóng băng): Canh, BanUI, KetQuaMau, DongCa, kiểu P9
    canh-2d.ts                P7  (chuyển taoCanh2D, veBaoThe2D từ ban-tham-dinh.ts)
    huong-dan.ts              P9  ca tập, gợi ý lần đầu cầm dụng cụ
    man-ket.ts                P9  màn kết một mẫu + bảng đối chiếu + tổng kết ca
    man-ket.css               P9
    thi-kinh.ts, thi-kinh.css P9  khung thị kính SVG (khúc xạ kế, lưỡng sắc, đồng hồ phân cực)
    thuat-ngu-so.ts           P9  popover thuật ngữ trong sổ

Xoá sau khung: src/game/ban-3d.ts, src/kho/da-3d.ts (thư mục src/kho/ rỗng thì xoá).
```

---

## 3. Hợp đồng API

KHUNG viết hai file hợp đồng và stub cho mọi hàm mới (stub giữ hành vi V14 hoặc không làm gì). Sau khung, hợp đồng **đóng băng**: vai nào cần đổi thì ghi vào báo cáo; agent chính quyết và báo mọi vai. Thêm trường tuỳ chọn (`?`) vào kiểu của chính mình không cần hỏi.

### 3.1. `src/3d/hop-dong.ts`

```ts
import type * as THREE from 'three';
import type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu, MaTuChoi, SongUV } from '../game/ban';

export type Bac = 'cao' | 'vua' | 'thap';

/** Thứ tự vẽ. Mọi vật đều depthTest: true; LOP chỉ sắp thứ tự trong cùng độ sâu (vật trong suốt). */
export const LOP = { BAN: 0, DUNG_CU: 1, GIA_DO: 2, MAU: 3, BAO_THE: 4, NHAN: 5 } as const;

export interface NguCanh {
  renderer: THREE.WebGLRenderer;
  canh: THREE.Scene;
  may: THREE.PerspectiveCamera;
  canvas: HTMLCanvasElement;
  bac: Bac;
  giam: MediaQueryList;           // prefers-reduced-motion
  yeuCauVe(): void;               // vẽ ít nhất một khung nữa
  giuVe(id: string, bat: boolean): void; // giữ vòng vẽ khi có hoạt cảnh
  yeuCauBong(): void;             // cập nhật shadow map ở khung kế
}

export interface PhanCanh {
  /** Trả true nếu còn đang động (vòng vẽ chạy tiếp). */
  capNhat?(dt: number, t: number): boolean;
  doiBac?(b: Bac): void;
  huy(): void;
}

export interface ThongSoDa {
  mau: string;                    // màu nhận diện
  kieu: string;                   // KIEU_CAT của src/lua-chon.ts
  tho: boolean;
  ior: number | null;             // mép thấp của chiết suất trong bài; null → 1,55
  tanSac: number | null;          // B–G đọc từ bảng bài; null → 0
  catKhaiRo?: boolean;
}

export interface KhoiDa { hinh: THREE.BufferGeometry; mai: boolean; dinh: number; day: number; }

export interface VatLieuDa extends PhanCanh {
  vatLieu: THREE.Material;
  khucXa: boolean;                // true nếu đang dùng shader BVH
  datTiLe(k: number): void;       // bù attenuationDistance theo tỉ lệ hiển thị
  datCheDo(c: 'thuong' | 'phan-cuc' | 'uv', ts?: { sang?: number; mauUv?: string | null }): void;
}

export interface BaoThe3D extends PhanCanh {
  nhom: THREE.Group;
  datHien(v: number): void;       // 0–1, theo góc bắt sáng (logic ở ban-tham-dinh.ts)
  datTieuCu(z: number): void;     // 0–100, cùng thang núm lấy nét
}

export interface VatLieuChung {
  kim: THREE.Material; vangHong: THREE.Material; thep: THREE.Material; thepSang: THREE.Material;
  nhuaDen: THREE.Material; caoSu: THREE.Material; nhung: THREE.Material;
  thuyTinh(doDay: number): THREE.Material;
}

export type TrangThaiDungCu = 'nghi' | 'dang-dung' | 'cat';

export interface DungCu3D extends PhanCanh {
  ma: MaDungCu;
  nhom: THREE.Group;              // dựng tại gốc, tỉ lệ 1; vị trí do P5 (bo-cuc.ts) đặt
  hitbox: THREE.Object3D;         // to hơn mô hình 30%, vô hình
  nhan: THREE.Object3D[];         // chữ trong cảnh; chỉ hiện ở 'dang-dung'
  boPhan: Record<string, THREE.Object3D>;
  hop: THREE.Box3;                // hộp bao cục bộ (để kiểm tập trung)
  datTrangThai(t: TrangThaiDungCu): void; // 'cat': tắt nhãn, tắt đổ bóng, giảm sáng 60%
}

export interface DiemMay { pos: THREE.Vector3; nhin: THREE.Vector3; fov: number; }
export type HopBao = { x: number; y: number; w: number; h: number }; // px CSS trong khung sân khấu
export type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu, MaTuChoi, SongUV };
```

Chữ ký từng module:

| Module | Export |
|---|---|
| `nen/kha-nang.ts` (P2) | `coWebGL2(): boolean`; `giamChuyenDong(): MediaQueryList`; `chonBac(): Bac` (đọc khoá, không có thì dò máy); `docBac(): Bac \| 'tu-dong'`; `ghiBac(b: Bac \| 'tu-dong'): void` (khoá `ban3d-bac`); `docHinh(): '3d' \| '2d'`; `ghiHinh(h): void` (khoá `ban3d-hinh`) |
| `nen/renderer.ts` (P2) | `taoNguCanh(khung: HTMLElement, o: { bac: Bac; nen: string \| null; bong: boolean; khiMatContext?(): void }): NguCanh & { datVe(ve: () => void, phan: PhanCanh[]): void; doiCo(): void; doFps(cb: (msTrungVi: number) => void): void; huy(): void }` (`nen: null` = nền trong suốt cho Kho) |
| `nen/moi-truong.ts` (P2) | `taoMoiTruong(nc: NguCanh, kieu: 'ban' \| 'kho'): PhanCanh & { texture: THREE.Texture; datCuongDo(k: number): void }` |
| `nen/den.ts` (P2) | `taoDenBan(nc): PhanCanh & { datCheDo(ma: MaDungCu \| null, uv: { bat: boolean; song: SongUV }, sangPC: number): void }`; `taoDenKho(nc): PhanCanh & { datMau(mau: string): void }` |
| `nen/hau-ky.ts` (P2) | `taoHauKy(nc): { ve(): void; doiCo(w: number, h: number, dpr: number): void; datUv(bat: boolean): void; huy(): void }` |
| `nen/vat-lieu.ts` (P4) | `vatLieu(nc): VatLieuChung` (cache theo `nc`); `taoTextureThuTuc(nc, loai: 'go' \| 'nhung' \| 'chai' \| 'xuoc' \| 'san-cam', px: number): { map?: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture }` |
| `nen/chu-canvas.ts` (P4) | `veChu(chu: string, o: { font: 'literata' \| 'be-vietnam'; co: number; mau: string; nen?: string; rong: number }): THREE.CanvasTexture` (vẽ ngay, tự vẽ lại khi `document.fonts.load` xong) |
| `nen/bong-nuong.ts` (P4) | `bongNuong(nc, hinh: 'tron' \| 'chu-nhat', rong: number, sau: number, dam?: number): THREE.Mesh`; `bongDaTrong(nc, mau: string): THREE.Mesh` |
| `nen/hoat-canh.ts` (P5) | `tween(nc, ms: number, f: (p: number) => void, ease?: (p: number) => number): { huy(): void; xong: Promise<void> }`; `duongCung(nc, obj: THREE.Object3D, toi: THREE.Vector3, caoNhac: number, ms: number): { huy(): void; xong: Promise<void> }` |
| `da/hinh.ts` (P1) | `khoi(kieu: string): { hinh: THREE.BufferGeometry; mai: boolean }` (giữ chữ ký Kho); `khoiDa(ts: ThongSoDa, rand: () => number): KhoiDa` |
| `da/tan-sac.ts` (P1) | `dispersionTuBG(bg: number \| null, ior: number): number` |
| `da/vat-lieu-da.ts` (P1) | `taoVatLieuDa(nc, ts: ThongSoDa, khoi: KhoiDa): Promise<VatLieuDa>` (bậc Cao thử BVH, lỗi thì fallback, không ném lỗi) |
| `da/khuc-xa-bvh.ts` (P1) | `taoKhucXa(nc, khoi: KhoiDa, ts: ThongSoDa): Promise<THREE.ShaderMaterial \| null>` (chỉ import động từ `vat-lieu-da.ts`) |
| `da/bao-the.ts` (P1) | `taoBaoThe(nc, ds: KieuBaoThe[], catKhaiRo: boolean, khoi: KhoiDa, rand: () => number): BaoThe3D` |
| `da/diem-loe.ts` (P1) | `taoDiemLoe(nc, mesh: THREE.Mesh): PhanCanh & { datGoc(yaw: number): void }` |
| `ban/dung-cu/*.ts` (P3) | `dungKinhLup(nc, vl: VatLieuChung): DungCu3D`; `dungKhucXaKe(nc, vl): DungCu3D & { matLangKinh: number; datDen(d: 'natri' \| 'trang'): void }`; `dungPhanCuc(nc, vl): DungCu3D & { datSang(s: number): void; datGoc(rad: number): void }`; `dungLuongSac(nc, vl): DungCu3D`; `dungChatLong(nc, vl): DungCu3D & { dungCoc(nhan: string[]): void; tha(i: number, ket: KetQuaNoi, da: THREE.Object3D, khiCham?: () => void): Promise<boolean>; huyTha(): void }`; `dungDenUv(nc, vl): DungCu3D & { datUv(bat: boolean, song: SongUV): void }` |
| `ban/gia-do.ts` (P4) | `dungGiaDo(nc, vl): PhanCanh & { nhan(h: HinhThuc): { nhom: THREE.Group; dinh: number } \| null; nhip: THREE.Group; de: THREE.Mesh }` |
| `ban/ban-go.ts` (P4) | `dungBan(nc, vl): PhanCanh & { nhom: THREE.Group; tamLot: THREE.Object3D }` |
| `ban/may-quay.ts` (P5) | `taoMayQuay(nc): PhanCanh & { diToi(d: DiemMay, ms?: number): void; datVungTrong(le: { tren: number; duoi: number }): void; hopBao(o: THREE.Object3D): HopBao \| null }` |
| `ban/cu-chi.ts` (P5) | `taoCuChi(el: HTMLElement, o: { cheDo(): 'xoay' \| 'xoay-net' \| null; xoay(dDo: number): void; net(dBuoc: number): void; buong(huy: boolean): void }): { huy(): void }` (chuột trái, một ngón; chuột phải và Esc gọi `buong(true)`; không quán tính ở dụng cụ đo) |
| `kho/xem-truoc.ts` (P6) | `taoXemTruoc(khung: HTMLElement): { hien(t: { mau: string; kieu: string; ior: number \| null; tanSac: number \| null }): void; chay(bat: boolean): void; huy(): void }` |

### 3.2. `CanhBan` (P5, `src/3d/ban/index.ts`) và dữ liệu mẫu

```ts
export type MauVat = {
  mau: string; kieu: string; hinhThuc: HinhThuc; baoThe: KieuBaoThe[]; catKhaiRo: boolean;
  ri: number | null;
  tanSac: number | null;          // MỚI, KHUNG thêm, P7 truyền dapAn.tanSac ?? null
};
export interface CanhBan {
  // Giữ nguyên từ V14
  datMauVat(m: MauVat): void;
  datBaoThe(ds: KieuBaoThe[]): void;
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void;
  hienBaoThe(v: number): void;
  datUv(bat: boolean, mau: string | null, song: SongUV): void;
  datPhanCuc(s: number): void;
  dungCoc(nhan: string[]): void;
  tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void): Promise<boolean>;
  nhacKhoiCoc(): void;
  datPhong(p: number): void;
  datMo(px: number): void;        // 3D: không làm gì (đã thay bằng datTieuCu); 2D giữ
  huy(): void;
  // Mới (KHUNG viết stub)
  datTieuCu(z: number): void;     // 0–100, đá dịch theo trục nhìn, bao thể nét theo độ sâu
  datDen(d: 'natri' | 'trang'): void;
  hopBaoMau(): HopBao | null;
  datVungTrong(le: { tren: number; duoi: number }): void;
  on(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
  moTa(): string;                 // mô tả tĩnh cho aria-label: mẫu, hình thức, dụng cụ đang cầm
  bac(): Bac;
  datBac(b: Bac | 'tu-dong'): void;
  khoanhKhac(k: 'cham' | 'cheo' | 'uv' | 'dau'): void;
}
export function taoCanhBan(khung: HTMLElement, o?: { khiMatContext?(): void }): CanhBan;
```

Dữ liệu game:
- `DaGame` (`kiem-dinh.ts`, P7): KHUNG thêm `tanSac?: number | null`. P7 bỏ `nguon`. P7 và P1 cùng đổi `DungCu.khucXaKe.nguon`, `chatLong.nguon`, `phanCuc.nguon` thành `bai` (P1 ở chỗ xuất, P7 ở kiểu và chỗ dùng).
- `bang-kiem-dinh.ts` (P1): `tanSacTuBai(than: string | undefined): number | null`. KHUNG viết stub trả `null`.

### 3.3. `src/game/ban-ui/hop-dong.ts` (KHUNG)

```ts
import type { CaBan, KetLuanNguonGoc, MaDungCu, KieuBaoThe, KetQuaNoi, MaTuChoi, SongUV } from '../ban';
import type { DaGame, DungCu, MaPhepDo } from '../kiem-dinh';
import type { MauVat, HopBao } from '../../3d/ban';

/** Cảnh dùng chung cho 3D và 2D. Phần "?" chỉ 3D có. */
export type Canh = {
  datMauVat(m: MauVat): void; datBaoThe(ds: KieuBaoThe[]): void; cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void; hienBaoThe(v: number): void; datUv(bat: boolean, mau: string | null, song: SongUV): void;
  datPhanCuc(s: number): void; dungCoc(nhan: string[]): void; tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void): Promise<boolean>;
  datPhong(p: number): void; datMo(px: number): void; huy(): void;
  datTieuCu?(z: number): void; datDen?(d: 'natri' | 'trang'): void; hopBaoMau?(): HopBao | null;
  datVungTrong?(le: { tren: number; duoi: number }): void;
  on?(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void; moTa?(): string;
  khoanhKhac?(k: 'cham' | 'cheo' | 'uv' | 'dau'): void;
};

/** Thứ tự z trên sân khấu (P7 dùng trong CSS, P9 dùng cho thị kính). */
export const Z_SAN = { CANH: 0, VIEN_KINH: 1, THI_KINH: 2, CHU: 3, BANG: 4 } as const;

export interface BanUI {
  goc: HTMLElement; sanKhau: HTMLElement; thoCung: boolean; giam: MediaQueryList;
  bao(chu: string): void;                    // vùng live duy nhất [data-thong-bao]
  dungCuDangCam(): MaDungCu | null;
  hopBaoMau(): HopBao | null;
  on(su: 'chon-dung-cu' | 'ghi' | 'loai' | 'chon-nghi-van' | 'dong-dau' | 'ca-moi', cb: (...a: unknown[]) => void): () => void;
}

export type KetMau = 'dung' | 'sai' | 'lab' | 'sai-ng';
export interface KetQuaMau {
  ca: CaBan; dc: DungCu;
  thuTu: MaPhepDo[];                         // phép đo theo thứ tự đã ghi
  doanSai: string[]; loaiTay: string[];      // slug
  ket: KetMau; diem: number; thu: boolean;   // thu = đo thử từ trang đá, không tính điểm
  chonNguonGoc: KetLuanNguonGoc | null;
}
export interface DongCa {
  da: DaGame; khach: DaGame; dung: boolean; dungLoai: boolean; doanSai: number;
  soDo: number; toiThieu: number; diem: number;
  nguonGoc: KetLuanNguonGoc | null; chonNguonGoc: KetLuanNguonGoc | null;
}

// P9 cung cấp
export type TaoManKet = (k: KetQuaMau, hd: { tiep(): void; hetCa: boolean }) => HTMLElement;
export type TaoTongKet = (ds: DongCa[], hd: { moi(): void }) => HTMLElement;
export type SuHuongDan = 'chon-dung-cu' | 'ghi' | 'loai' | 'chon-nghi-van' | 'dong-dau';
export type TaoHuongDan = (ui: BanUI) => { batDau(): void; buoc(su: SuHuongDan): void; xemLai(): void; boQua(): void; dangChay(): boolean };
export type TrangThaiThiKinh =
  | { ma: 'khuc-xa-ke'; chi: number; vach: number[]; am: boolean; den: 'natri' | 'trang'; cuaSo: [number, number] }
  | { ma: 'luong-sac'; mau: [string, string]; ten?: [string, string] }
  | { ma: 'phan-cuc'; goc: number; sang: number; lanTat: number; can: number };
export type TaoThiKinh = (ui: BanUI, khung: HTMLElement) => { mo(tt: TrangThaiThiKinh): void; capNhat(tt: TrangThaiThiKinh): void; dong(): void; huy(): void };
export type GanThuatNgu = (el: HTMLElement, tu: Map<string, { ten: string; dinhNghia: string; href: string }>) => void;
```

Ở khung, `man-ket.ts` chứa **code màn kết và tổng kết hiện tại** chuyển nguyên từ `ketThuc`/`tongKet` (phần dựng HTML), để P7 chỉ gọi `taoManKet`/`taoTongKet` còn P9 viết lại bên trong. `huong-dan.ts`, `thi-kinh.ts`, `thuat-ngu-so.ts` là stub rỗng.

### 3.4. Lưu trữ và liên kết (P8)

```ts
// src/game/luu.ts (giữ API cũ, thêm)
export type CaDangLuu = {
  phienBan: 1; luc: number;
  ca: unknown;                               // do P7 tạo bằng caThanhLuu / đọc bằng caTuLuu (ban.ts)
  ghi: [string, string][]; thuTu: string[]; doanSai: string[]; loaiTay: string[];
  buocNguonGoc: boolean; chonNguonGoc: string | null; soCa: number; caTruc: unknown[];
};
export function luuCa(c: CaDangLuu): void;   // sessionStorage 'ngoc-pkd-ca'
export function docCa(): CaDangLuu | null;   // null nếu khác phiên bản hoặc cũ quá 2 giờ
export function xoaCa(): void;
export type TrangThaiMau = { gap: number; nhanRa: number; nguonGoc: number; lanCuoi: number };
export function ghiSoMau(slug: string, su: 'gap' | 'nhan-ra' | 'nguon-goc'): void; // localStorage 'ngoc-pkd-so-mau'
export function docSoMau(): Record<string, TrangThaiMau>;
export function docCo(ten: 'pkd-da-tap' | 'pkd-dc-da-dung'): string[];             // cờ hướng dẫn
export function ghiCo(ten: 'pkd-da-tap' | 'pkd-dc-da-dung', gt: string): void;

// src/game/lien-ket-game.ts (mới)
export async function slugChoiDuoc(): Promise<Set<string>>;  // build-time, nhớ trong module; dùng taoDuLieuGame + coTheLamDapAn
export const urlThu = (slug: string) => `/phong-kiem-dinh/ca-kiem-dinh/?dapan=${slug}&thu=1`;
export const urlDungCu = (ma: MaDungCu) => `/phong-kiem-dinh/ca-kiem-dinh/?dc=${ma}`;
```

`ban.ts` (P7) thêm `caThanhLuu(ca: CaBan): unknown` và `caTuLuu(dl: DuLieuGame, x: unknown): CaBan | null` (lưu slug và `quanSat`, không lưu cả object đá).

---

## 4. Các vai

Luật chung cho mọi vai:
- Không git commit/push, không chạy dev server. Chỉ KHUNG và bước GHÉP chạy `npm run build`. Vai khác được chạy `npm run kiem`, script node nhỏ ở scratchpad `C:\Users\Admin\AppData\Local\Temp\claude\s\209506806334\scratchpad`, và bằng đọc lại code.
- Node trong PowerShell: `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`.
- Chỉ sửa file trong cột "Được sửa". Cần đổi file người khác thì ghi vào báo cáo.
- Không tài sản ngoài, không CDN, không tải file. three.js và three-mesh-bvh tải lười, chỉ trên trang ca kiểm định và khi Kho mở xem trước.
- Không tạo `new THREE.Vector3`/`Color` trong vòng vẽ hay `pointermove`. Mọi tài nguyên dọn trong `huy()`.
- `prefers-reduced-motion`: không chuyển động tự phát; thao tác tay giữ nguyên.
- Chữ giao diện tiếng Việt có dấu, theo `van-phong-lab.md` mục 1 và hệ thiết kế CLAUDE.md (không IN HOA, không đậm 700, không "→", không chuỗi "A · B · C").
- Số liệu ngọc học chỉ lấy từ bài có nguồn; không bịa. Game không in nguồn (mục 1.3).
- Không sửa `decision.md`, `CLAUDE.md`, `docs/HANDOFF.md`, `docs/phien-ban/*`: mỗi vai trả về trong báo cáo (a) file đã sửa, (b) quyết định kèm lý do để agent chính chép vào `decision.md`, (c) việc để V16.
- `src/content/**`, `keystatic.config.ts`, `src/content.config.ts`, `package.json`, `package-lock.json`: không vai nào sửa.

### KHUNG (một agent, chạy trước, không đổi hành vi)

**Được sửa:** tạo mọi file ở mục 2; `src/game/ban-3d.ts` và `src/kho/da-3d.ts` (chuyển rồi xoá); `src/game/ban-tham-dinh.ts` (chỉ: dời `Canh`, `taoCanh2D`, `veBaoThe2D` sang `ban-ui/`; dời phần dựng HTML của `ketThuc`/`tongKet` sang `ban-ui/man-ket.ts`; đổi import); `src/components/Kho.astro` (chỉ dòng import); `src/game/kiem-dinh.ts` (chỉ thêm `tanSac?`); `src/game/bang-kiem-dinh.ts` (chỉ stub `tanSacTuBai`); `src/game/luu.ts` (chỉ stub API mục 3.4); `src/pages/phong-kiem-dinh/ca-kiem-dinh.astro` (chỉ import `man-ket.css`, `thi-kinh.css` rỗng).

**Việc:**
1. Chia `ban-3d.ts` theo bảng:

   | Đoạn code hiện tại | Sang |
   |---|---|
   | `vong`, `giacBrilliant`, `giacBac`, khối thô trong `datMauVat`, `khoi` của Kho | `3d/da/hinh.ts` |
   | Phần tạo `MeshPhysicalMaterial` trong `datMauVat`, nhánh vật liệu đá trong `vongVe` | `3d/da/vat-lieu-da.ts` |
   | `dungBaoThe`, `vatLieuBaoThe`, `matLoe` | `3d/da/bao-the.ts` |
   | Renderer, `canh`, `may`, `coKhung`, ResizeObserver, IntersectionObserver, visibilitychange, mất context, `vongVe` khung chung | `3d/nen/renderer.ts` |
   | `RoomEnvironment`/PMREM | `3d/nen/moi-truong.ts` |
   | `troi`, `denBan`, `hat`, `loe`, `denUv`, `denDuoi` và phần đèn trong `vongVe` | `3d/nen/den.ts` |
   | Composer, bloom, OutputPass | `3d/nen/hau-ky.ts` |
   | `kim`, `thep`, `thepSang`, `cao`, `goVan`, `van` | `3d/nen/vat-lieu.ts` |
   | `taoNhanChu` | `3d/nen/chu-canvas.ts` (chữ ký `veChu`, vẫn `system-ui` ở khung) |
   | Bàn, tấm lót | `3d/ban/ban-go.ts` |
   | `de`, `nhip`, `dungNhan` | `3d/ban/gia-do.ts` |
   | Từng khối dụng cụ, `dungCoc`, `thaChatLong` | `3d/ban/dung-cu/*.ts` |
   | `VI_TRI_CAMERA`, `LUP_LECH`, các `tuThe(...)` của `themDungCu` | `3d/ban/bo-cuc.ts` |
   | `apCheDo`, lerp máy quay | `3d/ban/may-quay.ts` |
   | `khungHoat`, `nghiengQuanh`, `Hoat` | `3d/ban/tu-choi.ts` |
   | Phần còn lại, object trả về | `3d/ban/index.ts` |
   | `taoSan` | `3d/kho/xem-truoc.ts` (giữ tên `taoSan` ở khung; P6 đổi) |
2. Viết `3d/hop-dong.ts`, `game/ban-ui/hop-dong.ts`, stub mục 3. Hàm mới của `CanhBan` là stub: `datTieuCu` gọi lại `datMo` cũ theo công thức hiện có, `hopBaoMau` trả `null`, `on` trả hàm rỗng, `moTa` trả `''`, `bac` trả `'vua'`.
3. `mauVat()` ở `ban-tham-dinh.ts` thêm `tanSac: ca.dapAn.tanSac ?? null`.

**Xong khi:**
- `npm run kiem` và `npm run build` xanh; `npm run quet` 0 link hỏng.
- `git diff --stat` chỉ có file nêu trên; `grep -rn "ban-3d'\|kho/da-3d" src` rỗng.
- Chunk three chỉ được import động (tìm `import("` trong output của trang ca kiểm định và trang chủ; không có `three` trong chunk tải sẵn).
- Đọc lại từng đoạn chuyển: mọi hằng số, thứ tự gọi trong `vongVe` giữ nguyên. Báo cáo liệt kê chỗ nào buộc phải đổi.

### P1. Đá

**Được sửa:** `src/3d/da/*`, `src/game/xuat-du-lieu.ts`, `src/game/bang-kiem-dinh.ts`.

**Việc:**
1. `tanSacTuBai`: đọc hàng "Tán sắc" của bảng trong thân bài (dùng `docHang`, `mucNhanBiet`). Số đầu tiên dạng `0,0xx`; khoảng `a–b` lấy trung bình; hai hướng (benitoite "0,039 và 0,046") lấy trung bình; câu không có số thì `null`. Ghi vào `DaGame.tanSac` ở `xuat-du-lieu.ts`. In vào `canhBao` của build số đá có tán sắc (mong đợi khoảng 40/107).
2. `xuat-du-lieu.ts`: bỏ `nguon` (mục 1.3); đổi `nguon` của dụng cụ thành `bai`.
3. `dispersionTuBG(bg, ior) = bg == null ? 0 : clamp(12·bg/(ior−1), 0, 1)` (Khronos KHR_materials_dispersion). Kiểm: kim cương (0,044; 2,417) ≈ 0,37; corundum (0,018; 1,762) ≈ 0,28. Bỏ công thức `(ior − 1,45) × 2,5`.
4. `vat-lieu-da.ts`: MeshPhysical cho mọi bậc; bù `attenuationDistance` theo tỉ lệ (`datTiLe`); bậc Thấp không transmission, chỉ env + ior; UV dùng emissive 1,5–2.
5. `khuc-xa-bvh.ts`: chỉ khi `nc.bac === 'cao'` và đá giác trong suốt (không mài tròn, không quá tối). Bounces 3, hấp thụ theo quãng đường, `aberrationStrength = dispersion × 0,02`. Kiểm export đúng của three-mesh-bvh 0.10 trong `node_modules` (`MeshBVH`, `MeshBVHUniformStruct`, chuỗi GLSL `BVHShaderGLSL`). Đầu file ghi giấy phép MIT của drei (đoạn port) và three-mesh-bvh. Giữa phân cực và UV thì trả về vật liệu fallback (`datCheDo`). Lỗi biên dịch shader thì fallback, ghi `console.info` một lần.
6. `bao-the.ts`: bao thể `depthTest: true`, vẽ sau đá (`LOP.BAO_THE`) nhưng không xuyên nhẫn hay dụng cụ (stencil hoặc thứ tự vẽ với `depthFunc` riêng cho đá); kim tối thiểu 1,5 px; mỗi bao thể có `z` riêng; lệch tiêu cự thì sprite to ra và nhạt đi. Ghi được khi **bất kỳ** lớp nào vừa nét vừa đúng cửa sổ góc (review A-6; logic ghi ở P7, P1 trả `datHien` đúng).
7. `diem-loe.ts`: khoảng 60 pháp tuyến giác, mặt nào phản chiếu lệch softbox ≤ 4° thì đặt điểm sáng; chỉ đổi khi góc xoay hay máy quay đổi. Thay đèn `loe` tự quay.
8. `hieu-ung.ts` (mắt mèo `mat-meo`, sao `sao`): chỉ làm nếu ≤ 80 dòng shader và không thêm draw call; dải sáng chạy theo góc kéo, đứng yên khi giảm chuyển động. Không kịp thì ghi V16.

**Xong khi:**
- Kiểm bằng script node: `tanSacTuBai` trên 107 bài, in bảng slug → số; đối chiếu tay 10 bài (alexandrite 0,014; benitoite ≈ 0,0425; axinite 0,019).
- Đá không có số tán sắc: `dispersion === 0`.
- Ruby, sapphire, ngọc lục bảo giữ màu khi đổi tỉ lệ (toàn bàn sang kính lúp): `attenuationDistance × tiLe` hằng.
- Bậc Vừa và Thấp không import `three-mesh-bvh` (chunk riêng).
- Bao thể không vẽ xuyên nhẫn chấu che (đọc lại cấu hình depth/stencil, mô tả trong báo cáo).

### P2. Ánh sáng, nền vẽ, bậc chất lượng

**Được sửa:** `src/3d/nen/{kha-nang,renderer,moi-truong,den,hau-ky}.ts`.

**Việc:**
1. Bậc: Thấp nếu `hardwareConcurrency ≤ 4` hoặc `deviceMemory ≤ 4` hoặc cảm ứng kèm dpr ≥ 3; cảm ứng còn lại Vừa; máy bàn Cao. `?bac=cao|vua|thap` ép. Đo 2 giây đầu (bỏ 30 khung đầu): trung vị > 22 ms thì hạ pixelRatio 0,25 một bước, chạm sàn thì hạ bậc, tối đa một lần, khoá `ban3d-bac`. `?debug=hieu-nang` in `renderer.info` mỗi giây.
2. `taoNguCanh`: vòng vẽ theo yêu cầu (chuyển từ V14), `giuVe`, dừng khi khuất hoặc tab ẩn, mất context gọi `khiMatContext`. Gọi `compileAsync` trước khung đầu.
3. Môi trường studio `PMREMGenerator.fromScene` theo đặc tả mỹ thuật mục 3 (nền `#0b0a09`, softbox 2800 K, hai dải bên, tấm phản quang, ô cửa sổ lạnh), `dispose` sau khi lọc. Kiểu `'kho'`: nền trong suốt, softbox trắng trung tính.
4. Đèn bàn: một SpotLight ấm đổ bóng (35°, penumbra 0,6), một fill 0,25; bỏ HemisphereLight và PointLight thừa. Bóng 1024 (Cao), 512 (Vừa), Thấp không shadow map. Rig UV: đèn bàn tắt trong 120 ms, môi trường 0,05, ánh tím bão hoà thấp không sáng hơn phần đá phát quang. Đèn Kho: spot rọi từ trên pha màu đá 25%, nền tối có quầng màu đá (đúng mô tả "sân khấu tối đèn rọi màu đá" ở CLAUDE.md).
5. Hậu kỳ: `NeutralToneMapping`, exposure 1,0; bloom ngưỡng 1,0, strength 0,35 (Vừa nửa độ phân giải); một ShaderPass vignette 0,25/0,8 + dither 1/255 (không grain); OutputPass. Thấp: không composer, vignette bằng gradient CSS (P7 thêm `.bt-san[data-bac=thap]`).

**Xong khi:**
- Đứng yên 5 giây: `renderer.info.render.frame` không tăng (bàn và Kho).
- Chrome throttle CPU 4×: bậc hạ đúng một lần, nhớ qua lần tải lại (mô tả cách thử trong báo cáo cho bước GHÉP).
- Không còn ánh sáng tự chuyển động nào khi giảm chuyển động.
- Mọi dụng cụ tắt: đá là điểm sáng nhất khung (bước GHÉP chụp).

### P3. Dụng cụ

**Được sửa:** `src/3d/ban/dung-cu/*`, `src/game/am-thanh.ts`.

**Việc:**
1. Dựng lại 6 dụng cụ theo đặc tả mỹ thuật mục 4 (bảng kích thước, vật liệu), dùng `vatLieu`, `veChu`, `bongNuong` của P4. Bo cạnh (RoundedBox segments 2–3, Lathe, Extrude có bevel), đế cao su, tỉ lệ 1 đơn vị ≈ 10 cm. Kính lúp có mô hình (hiện ở toàn bàn; khi dùng thì máy quay nhìn qua, mô hình ẩn).
2. `datTrangThai`: `'nghi'` (đủ sáng, có bóng, không nhãn), `'dang-dung'` (có nhãn), `'cat'` (tắt nhãn, tắt `castShadow`, giảm sáng 60% qua `color.multiplyScalar` trên bản sao vật liệu riêng của dụng cụ). Không tự di chuyển: vị trí do P5.
3. Chất lỏng: lọ Lathe có thành dày, chất lỏng màu theo loại; **số tỷ trọng là nhãn giấy dán trên thân lọ** (`veChu`, `depthTest: true`), chỉ hiện ở `'dang-dung'`. `tha()`: thời lượng 0,5–1,4 s theo độ chênh tỷ trọng, hướng chìm/nổi rõ trong 0,3 s đầu, lơ lửng nảy nhẹ; bấm cốc khác thì bỏ qua hoạt cảnh (review B-10). Không khum, không gợn (V16).
4. Khúc xạ kế: đèn natri bật sẵn (`datDen('natri')` mặc định), giọt chất lỏng tiếp xúc loang khi `khoanhKhac('cham')`.
5. Kính phân cực: vạch khắc 0/90/180/270°, vạch sáng lên khi qua góc tắt (P5 gọi). Không có `datGocTren` (luôn bắt chéo, review A-5/D-7).
6. Đèn UV: cửa kính Wood, công tắc gạt dài/ngắn có chữ.
7. `am-thanh.ts`: thêm `cham` (đá chạm lăng kính) và `tick` (qua góc tắt), gain ≤ 0,04, không to hơn `dungCu`; `nut` chỉ phát mỗi 3 nấc lăn. Giữ bất biến V14 (`kiem-am-thanh.mts`).

**Xong khi:**
- Mỗi dụng cụ ≤ 8 draw call, `hop` đúng (bước GHÉP vẽ bằng `?debug=tap-trung`).
- `grep -n "depthTest: false" src/3d/ban/dung-cu` rỗng.
- Chữ trên canvas đủ dấu `ữ ặ ễ ỹ ở Ộ Ữ`.
- Nổi, chìm, lơ lửng phân biệt được trong ảnh xám (khác vị trí, không chỉ khác màu).

### P4. Bàn, giá đỡ, vật liệu, chữ canvas

**Được sửa:** `src/3d/nen/{vat-lieu,chu-canvas,bong-nuong}.ts`, `src/3d/ban/{ban-go,gia-do}.ts`.

**Việc:**
1. Texture thủ tục từ hạt giống: fBm → height → normal (Sobel) → roughness; 512 px bậc Cao, 256 px Vừa và Thấp; sinh một lần mỗi phiên. Vật liệu: crôm, đen anod, thép chải (`anisotropy` 0,7), vàng 18K `#e8b86a`, vàng hồng `#e3a87a`, thuỷ tinh (transmission, có thickness, không `transparent`), nhựa đen sần cam, cao su, nhung.
2. Mặt bàn gỗ óc chó (`#2a1a10`/`#5a3b24`, normal 0,35, clearcoat 0,35/0,4, mép vát, vệt mòn sáng ở vùng làm việc); tấm lót Lathe dày khoảng 1 cm `#141416`, sheen 0,6. Không thêm vật dụng phụ (tránh thêm vật chen khung, mục 1.1).
3. Nhẫn: đai Lathe comfort-fit, ổ 4 chấu (gắn lộ) hoặc chấu che, giữ các mốc V14 (`dinh`, đỉnh móng ≤ 0,28 với chấu lộ, chấu che phủ mép mặt bàn) để hoạt cảnh từ chối và khúc xạ kế không đổi. Nhíp thép chải, đầu khía. Đế nhung.
4. `veChu`: Be Vietnam Pro 600 hoặc Literata 500 (font tự host, tên họ font lấy từ `astro.config.mjs`), vẽ 2× ngay bằng font dự phòng, `document.fonts.load(...)` xong thì vẽ lại và đặt `needsUpdate`. Thay `system-ui`.
5. Bóng nướng: canvas 128 px, opacity 0,5–0,7; đá trong suốt dùng `bongDaTrong` pha màu đá, opacity 0,25.

**Xong khi:**
- Không còn Box hay Cylinder cạnh sắc ở bàn, nhẫn, nhíp.
- Texture sinh tổng < 30 ms trên máy bàn (đo bằng `performance.now()`, in dưới `?debug=hieu-nang`).
- Không dụng cụ nào trông lơ lửng (mọi `DungCu3D` của P3 đặt được `bongNuong` dưới đế).

### P5. Máy quay, bố cục cảnh, tương tác, lớp ghép `ban/index.ts`

**Được sửa:** `src/3d/ban/{index,bo-cuc,may-quay,tap-trung,tuong-tac,cu-chi,tu-choi}.ts`, `src/3d/nen/hoat-canh.ts`.

**Việc:**
1. **Chế độ tập trung** (mục 1.1): `bo-cuc.ts` đặt lại vị trí nghỉ hai cánh, vị trí cất ngoài frustum; `tap-trung.ts` gọi `datTrangThai` của P3, ẩn dụng cụ đã cất xong, kiểm hình chiếu dưới `?debug=tap-trung`. `hopBaoMau()` cập nhật khi máy quay đổi (cache, không cấp phát).
2. Máy quay: điểm đặt sẵn, 450 ms ease-out cubic; máy quay, dụng cụ vào (đường cung, ≤ 400 ms) và dụng cụ cũ ra chạy **song song**, tổng ≤ 450 ms, thao tác được ngay; lần thứ hai trong cùng mẫu 150 ms (review A-7). Không xoay lệch tự về (D-5). Giảm chuyển động: cắt cảnh, mờ 150 ms. `datVungTrong` dùng `setViewOffset`. Kính phân cực nhìn thẳng từ trên (khoảng 0; 4,6; 0,6).
3. `datTieuCu(z)`: đá dịch theo trục nhìn, gọi `baoThe.datTieuCu`; bỏ `canvas.style.filter`.
4. `tuong-tac.ts`: ở góc toàn bàn, raycast `hitbox`: rê chuột (pointer: fine) nhấc dụng cụ 0,03 trong 150 ms, con trỏ pointer; bấm phát `'chon'`. Dụng cụ bị chặn với hình thức mẫu vẫn chọn được (R5, V14). Không viền shell, không nhãn 3D trên màn cảm ứng (D-4).
5. `cu-chi.ts` (review A-6): kính lúp kéo ngang xoay, kéo dọc lấy nét bằng một ngón; phân cực và lưỡng sắc chỉ kéo ngang. Không nghiêng ±25°, không quán tính ở dụng cụ đo. `touch-action` do P7 đặt trong CSS, `cu-chi` chỉ gọi `preventDefault` khi đã nhận là kéo ngang.
6. Lớp ghép `index.ts`: nối P1–P4 vào `CanhBan`; `moTa()` tĩnh; `khoanhKhac` gọi P3/P2 (nảy 100–200 ms, không rung); `datBac` đổi bậc tại chỗ (gọi `doiBac` của các phần).

**Xong khi:**
- Tiêu chí mục 1.1 đạt cho 7 góc, cả 1440×900 và 375×667.
- Đo bằng `performance.now()`: chọn dụng cụ đến khi máy quay và dụng cụ dừng ≤ 450 ms (lần đầu), ≤ 150 ms (lần hai).
- Ở toàn bàn: ≤ 60 draw call, ≤ 150k tam giác (`?debug=hieu-nang`).
- `pointermove` không cấp phát (đọc lại code: chỉ dùng biến tạm đầu module).
- Đứng yên 5 giây không vẽ khung nào.

### P6. Xem trước 3D của Kho

**Được sửa:** `src/3d/kho/xem-truoc.ts`, `src/components/Kho.astro`.

**Việc:**
1. Viết lại `xem-truoc.ts` trên `src/3d/nen` và `src/3d/da`: `taoNguCanh({ bac, nen: null, bong: true })` (bậc Vừa trên máy bàn, Thấp trên máy yếu; không composer, MSAA của canvas), môi trường `'kho'`, `taoDenKho` rọi màu đá, `taoVatLieuDa` (không BVH), `bongDaTrong` dưới đá, tán sắc theo số có nguồn.
2. Vẽ theo yêu cầu: xoay chậm khi không giảm chuyển động và đang trong màn; giảm chuyển động thì đứng yên hẳn (kể cả đèn). Kéo tay xoay quanh trục đứng và nghiêng giới hạn; `touch-action: pan-y` (kéo dọc vẫn cuộn trang).
3. `Kho.astro`: truyền `ior` (`csSo`) và `tanSac` (`tanSacTuBai(entry.body)`) vào `tep`; chỉ tên đá là vùng live (bỏ `aria-live` trên cả `aside.xem-truoc`); thêm link **"Đặt lên bàn thẩm định"** (`urlThu(slug)`) trong khung xem trước khi `slug` thuộc `slugChoiDuoc()` (review A-10, B-1).
4. Chữ mới trong Kho theo `van-phong-lab.md` mục 1.

**Xong khi:**
- Đứng yên (không kéo, giảm chuyển động) 5 giây: 0 khung vẽ.
- ≤ 6 draw call; ảnh đầu tiên hiện ≤ 300 ms sau khi chunk tải xong (đo `performance.now()`).
- Trên 375 px, vuốt dọc trên khung xem trước cuộn được trang.
- Trang chủ và `/da/` không tải three trước khi chọn ô đá (giữ như V11).

### P7. Giao diện bàn, logic game, luật mới

**Được sửa:** `src/game/ban-tham-dinh.ts`, `src/game/ban-tham-dinh.css`, `src/game/ban-ui/canh-2d.ts`, `src/pages/phong-kiem-dinh/ca-kiem-dinh.astro`, `src/game/ban.ts`, `src/game/kiem-dinh.ts`, `scripts/game/mo-phong-ban.mts` (mới), `docs/game/thiet-ke-game.md`.

**Việc:**
1. **Luật nghi vấn mới** (mục 1.2): bỏ gạch tự động; `cauSoNgan`; thẻ nghi vấn Chọn/Loại; bảng số tham chiếu (`giaTriNgan`); Đóng dấu hai bước; phản hồi sai lần 1 không gợi ý.
2. **Lớp HTML tập trung** (mục 1.1): `Z_SAN` trong CSS; `.bt-the-dc` chỉ ở toàn bàn; `.bt-bat-sang` ở mép dưới ngoài hộp bao mẫu; gọi `canh.datVungTrong` mỗi khi chiều cao bảng đổi (ResizeObserver); `kiemLopHtml()` dưới `?debug=tap-trung`; cảnh 2D theo cùng luật.
3. **Màn kết** gọi `taoManKet`/`taoTongKet` của P9 với `KetQuaMau`; bỏ dòng nguồn (mục 1.3).
4. **Khởi động 2D trước, 3D sau** (A-3): hiện phiếu, lời khách, nghi vấn, cảnh 2D ngay; `import('../3d/ban')` chạy nền rồi thay cảnh (dùng chung đường phát lại trạng thái của `veLai2D`, viết thành `doiCanh(moi)`). Đoạn tải `role="status"`, hai nấc: "Đang tải dữ liệu…", "Đang dựng bàn 3D…". Lỗi tải dữ liệu thì có nút "Thử lại". Tự lùi về 2D thì `bao` một câu. Tuỳ chọn "Hình: 3D / 2D nhẹ" (`ghiHinh` của P2); bậc Thấp trên cảm ứng mặc định 2D có nút "Xem 3D".
5. **Thao tác** (review A):
   - Khúc xạ kế (A-4): thị kính chỉ hiện cửa sổ thang rộng 0,10 trượt theo sợi chỉ; vùng khớp tối thiểu 8 px (chuột), 16 px (cảm ứng); buông trong vùng thì sợi chỉ hút vào vạch trong 150 ms, phát tiếng, ghi sổ **cả hai vạch** cùng lúc; nút −/+ 0,001 cao ≥ 44 px và ô số cho bàn phím; "Đọc vạch bóng" chỉ còn cho bàn phím. Đèn natri sẵn, ánh trắng là nút xem thử.
   - Phân cực (A-5): đá dị hướng ghi sau 2 lần qua góc tắt; đẳng hướng ghi sau 180° tối liên tục; tiếng `tick` mỗi lần qua góc tắt.
   - Kính lúp (A-6): ghi khi bất kỳ lớp nào nét và đúng cửa sổ góc; dải nét tương đương `NET_DU` hiện tại; dùng `cu-chi` của P5.
   - `touch-action: pan-y` khi chưa cầm dụng cụ, `none` chỉ khi đang cầm dụng cụ kéo hai chiều.
6. **Bố cục** (A-8): tiêu chí 375×667; sân khấu `clamp(240px, 50svh, 56dvh)`; nghi vấn trên sổ ghi ở mọi bề rộng; sổ mới nhất lên đầu; bảng điều khiển một hàng đè mép dưới sân khấu, `cachDung` và "Đọc bài" vào nút "?" cạnh tên dụng cụ; vùng chạm ≥ 44 px; nút "Đóng dấu" dính đáy; chữ ≥ 0,8125rem, không opacity trên chữ, token `--ban-*` (B-11).
7. **Truy cập** (A-9): một vùng live; Esc bỏ qua khi `e.defaultPrevented` hoặc có `dialog[open]`; mũi tên chỉ bắt khi focus trên sân khấu (`tabindex="0"`, nhãn "Mẫu vật, dùng mũi tên để xoay"); `aria-label` lấy `canh.moTa()`.
8. **Hành trình** (B-1, B-2, B-5): đọc `?dapan=<slug>&thu=1` (đo thử: không điểm, không tính ca trực, Sổ mẫu chỉ ghi "gặp") và `?dc=<ma>` (cầm sẵn dụng cụ); `luuCa` khi `pagehide` và sau mỗi lần ghi, `docCa` khi mở trang; `ghiSoMau` khi gặp, nhận ra, nhận ra nguồn gốc.
9. **Ca và chữ** (B-3, B-8, B-9, B-14): `mauTap(dl)` trong `ban.ts` (thạch anh hoặc spinel rời, 4 nghi vấn, giải bằng khúc xạ kế + phân cực); trong ca trực mẫu 1–2 rời `doKho ≤ 2`, mẫu 3–4 gắn hoặc thô được, mẫu 5 nghi vấn từ `deNham`; không lặp đáp án trong 10 mẫu gần nhất (đọc Sổ mẫu); khách khai sai lấy tên từ `deNham`; `cachDung` hai bản (chuột, cảm ứng), bỏ chữ chỉ vị trí; lời từ chối thêm "Thử dụng cụ khác hoặc gửi phòng lab."; nút bị chặn có chữ ẩn "(không dùng được)" và `aria-describedby`.
10. **Chữ**: bảng 2.2–2.5 `van-phong-lab.md` cho `ca-kiem-dinh.astro`, `ban.ts`, `ban-tham-dinh.ts`, `kiem-dinh.ts`, trừ dòng về gạch. Mở đầu `ca-kiem-dinh.astro`: `Khách đưa đá và nói tên. Đo bằng dụng cụ trên bàn rồi chọn đúng tên.` cộng `<details>` "Luật chơi" (giữ ý "gửi phòng lab cũng là kết luận đúng"). Ba ô tuỳ chọn vào `<details><summary>Tuỳ chọn</summary>`; ẩn gợi ý phím 1–6 khi `pointer: coarse`.
11. **Điểm và mô phỏng** (mục 1.2 e): `scripts/game/mo-phong-ban.mts` chạy trên `.vercel/output/static/phong-kiem-dinh/du-lieu.json` của bản build KHUNG (cách chạy như `mo-phong-v14.mts` ở V14). Đo:
    - 5000 ca (3000 ngẫu nhiên, 4×500 ép hình thức): 0 ca mà tập phép đo dùng được không tách được đáp án khỏi mọi nghi vấn (`phanBietDuoc`);
    - với tập phép đo tối thiểu `doKho`, chỉ còn đúng 1 ứng viên khớp mọi giá trị (người chơi tự loại được);
    - điểm kỳ vọng khi đoán bừa sau 0, 1, 2 phép đo so với khi đo đủ; chọn điểm phạt sao cho đoán bừa sau 1 phép đo có kỳ vọng < 50% điểm đo đủ;
    - mẫu tập: 100% giải được bằng khúc xạ kế + phân cực;
    - phân bố `doKho` theo vị trí mẫu trong ca trực.
12. `docs/game/thiet-ke-game.md`: thay luật "gạch theo giá trị đo" bằng luật mới (a)–(e), bảng điểm chốt, kết quả mô phỏng.

**Xong khi:**
- Tiêu chí mục 1.1 (phần HTML), 1.2, 1.3 đạt.
- Một ca đi trọn chỉ bằng bàn phím (đọc lại bản đồ phím trong báo cáo).
- Ở 375×667: đang kéo sợi chỉ vẫn thấy thang mà không cuộn trang; bảng điều khiển một hàng, cao ≤ 30% sân khấu.
- Rời trang sang bài rồi bấm quay lại: ca và ca trực còn nguyên (đọc lại luồng `pagehide`/`docCa`).
- `grep -rn "mép bóng\|dung dịch tiếp xúc\|theo bài viết\|trên trang" src/game/ban*.ts src/game/kiem-dinh.ts src/pages/phong-kiem-dinh/ca-kiem-dinh.astro` rỗng (trừ meta description).
- Mô phỏng 0 lỗi, kết quả dán vào báo cáo.

### P8. Hành trình bài và game, lưu trữ, trang chọn chế độ

**Được sửa:** `src/game/luu.ts`, `src/game/lien-ket-game.ts`, `src/pages/phong-kiem-dinh/index.astro`, `src/pages/phong-kiem-dinh/so-mau.astro` (mới), `src/pages/da/[slug].astro` (chỉ chèn một khối link), `src/pages/chu-de/[slug].astro` (chỉ chèn một khối link), và **chỉ để bỏ nguồn và chữ thừa** theo mục 1.3: `src/game/cau-hoi.ts`, `src/game/do-vui.ts`, `src/game/KhungDoVui.astro`, `src/game/phong-kiem-dinh.css`, `src/pages/phong-kiem-dinh/{that-hay-gia,thuat-ngu,nguon-goc}.astro`. Không hoàn tác đợt rút chữ đã làm trong các file này.

**Việc:**
1. `luu.ts`, `lien-ket-game.ts` theo mục 3.4. Mọi đọc/ghi bọc try/catch như hiện có.
2. Trang đá: ngay sau `<Content />` (cuối mục "Nhận biết & kiểm định") một dòng link `Thử kiểm định viên này` tới `urlThu(slug)`, chỉ với đá trong `slugChoiDuoc()`. Không sửa `.mdoc`.
3. Trang chủ đề: bài `kiem-dinh-1` đến `kiem-dinh-6` có một dòng link `Thử trên bàn thẩm định` tới `urlDungCu(ma)` (1 kính lúp, 2 khúc xạ kế, 3 phân cực, 4 chất lỏng, 5 UV, 6 kính lúp); `kiem-dinh-7` và `kiem-dinh-da-quy` tới `/phong-kiem-dinh/ca-kiem-dinh/`. Bảng ánh xạ trong `lien-ket-game.ts`.
4. Trang `/phong-kiem-dinh/so-mau/`: lưới đá (tên, icon `/icon-da/<id>.svg`), đá chưa gặp mờ đi, đá đã nhận ra có dấu nhỏ, mỗi tên là link `/da/<slug>/`. Mở đầu một câu. Đọc localStorage phía trình duyệt.
5. `index.astro`: áp bảng 2.1 `van-phong-lab.md`; nút chính **Chơi ca tập** (tới ca kiểm định, ca tập tự bật khi chưa có `pkd-da-tap`); mỗi chế độ một câu mô tả và dòng "Hợp với …, khoảng n phút"; dòng `Đã nhận ra N/107 loại đá` + link Sổ mẫu; điểm thành dòng phụ.
6. Quy tắc nguồn và chữ thừa trong các file chế độ trắc nghiệm (mục 1.3): bỏ câu "Nguồn: trang Thuật ngữ", bỏ `footer` nguồn trích dẫn và lớp `.pkd-nguon`; soát "theo bài viết", "trên trang", ngoặc chú thích thừa.

**Xong khi:**
- `npm run kiem` không lỗi (bước GHÉP chạy build).
- Link mới chỉ trỏ tới URL có thật (bước GHÉP chạy `npm run quet`).
- `grep -rn "Nguồn" src/game src/pages/phong-kiem-dinh` rỗng.
- Trang chọn chế độ ở 375 px: thấy nút "Chơi ca tập" mà không cuộn.

### P9. Hướng dẫn, màn kết, thị kính, thuật ngữ trong sổ

**Được sửa:** `src/game/ban-ui/{huong-dan,man-ket,thi-kinh,thuat-ngu-so}.ts`, `src/game/ban-ui/{man-ket,thi-kinh}.css`.

**Việc:**
1. **Màn kết** (`man-ket.ts`): đúng khuôn mục 1.3. Bảng đối chiếu tính bằng `khopQuanSat` (đọc từ `ban.ts`, không sửa): hàng Mẫu + nghi vấn, cột kênh đã đo, ô loại có ✕ và chữ ẩn "loại". Một câu "phép đo phân biệt" chỉ khi bảng không đủ (đáp án trùng giá trị ở mọi kênh đã đo, ví dụ thắng nhờ dấu vết): ≤ 12 chữ. Giữ ba lời rào (`van-phong-lab.md` mục 3). `taoTongKet` theo mục 1.3.
2. **Ca tập** (`huong-dan.ts`): 5 bước, mỗi bước ≤ 20 chữ, đặt cạnh vật liên quan, không đè hộp bao mẫu (`ui.hopBaoMau()`), không cùng lúc với lời khách:
   1. `Chọn khúc xạ kế trên giá.`
   2. `Kéo sợi chỉ tới vạch bóng rồi buông tay.`
   3. `Đo thêm bằng kính phân cực.`
   4. `So số đo với bảng. Bấm Loại ở đá không khớp.`
   5. `Chọn đá còn lại rồi đóng dấu.`
   Mỗi bước có link nhỏ tới bài Kiểm định tương ứng. Nút "Bỏ qua hướng dẫn". Phiếu ghi "Mẫu tập", không điểm. Ghi `pkd-da-tap`. Lần đầu cầm mỗi dụng cụ ở các ca sau: một dòng từ `thaoTac`, ghi `pkd-dc-da-dung`.
3. **Thị kính** (`thi-kinh.ts`, SVG/HTML trên sân khấu, `Z_SAN.THI_KINH`): khung tròn 72% cạnh ngắn, mở 250 ms (giảm chuyển động: mờ 150 ms), nút "Rời mắt khỏi thị kính". Khúc xạ kế: cửa sổ thang 0,10 (A-4), nửa trên tối, nửa dưới sáng ngả xanh vàng, vạch mờ chất lỏng ở 1,79–1,81, ánh trắng nhoè cầu vồng, natri sắc nét. Lưỡng sắc: hai ô đứng sát nhau, tên màu khi lệch màu rõ. Phân cực: đồng hồ "n/2" lần tắt. HTML trong bảng điều khiển vẫn là bản song song cho trình đọc màn hình.
4. **Thuật ngữ trong sổ** (`thuat-ngu-so.ts`): từ khoá trong sổ và bảng ("kết quả âm", "vạch bóng", "phát quang", "đẳng hướng", "dị hướng", "lưỡng chiết", "đa sắc", "cát khai", "bao thể") mở popover một dòng định nghĩa + link `/thuat-ngu/#<slug>`. Export `TU_SO_GHI: string[]` (slug thuật ngữ) để P7 nhúng dữ liệu vào `ca-kiem-dinh.astro` lúc build. Chỉ dùng slug có thật trong `src/content/thuat-ngu/`; thiếu thì ghi báo cáo, không tự viết định nghĩa.

**Xong khi:**
- Màn kết đạt tiêu chí mục 1.3 (≤ 25 chữ ngoài bảng và tên đá; vừa một màn 375×667).
- Ca tập đi hết 5 bước; không bước nào cắt hộp bao mẫu.
- Ảnh xám vẫn đọc được thị kính và bảng đối chiếu (✕ không chỉ dựa vào màu).
- Không confetti, nháy đỏ, rung, glow.

---

## 5. Ai sở hữu file nào (kiểm trùng)

| File | Chủ |
|---|---|
| `src/3d/hop-dong.ts`, `src/game/ban-ui/hop-dong.ts` | KHUNG (đóng băng) |
| `src/3d/nen/{kha-nang,renderer,moi-truong,den,hau-ky}.ts` | P2 |
| `src/3d/nen/{vat-lieu,chu-canvas,bong-nuong}.ts`, `src/3d/ban/{ban-go,gia-do}.ts` | P4 |
| `src/3d/nen/hoat-canh.ts`, `src/3d/ban/{index,bo-cuc,may-quay,tap-trung,tuong-tac,cu-chi,tu-choi}.ts` | P5 |
| `src/3d/da/*` , `src/game/xuat-du-lieu.ts`, `src/game/bang-kiem-dinh.ts` | P1 |
| `src/3d/ban/dung-cu/*`, `src/game/am-thanh.ts` | P3 |
| `src/3d/kho/xem-truoc.ts`, `src/components/Kho.astro` | P6 |
| `src/game/ban-tham-dinh.ts`, `ban-tham-dinh.css`, `ban.ts`, `kiem-dinh.ts`, `ban-ui/canh-2d.ts`, `src/pages/phong-kiem-dinh/ca-kiem-dinh.astro`, `scripts/game/mo-phong-ban.mts`, `docs/game/thiet-ke-game.md` | P7 |
| `src/game/luu.ts`, `lien-ket-game.ts`, `src/pages/phong-kiem-dinh/{index,so-mau}.astro`, `src/pages/da/[slug].astro`, `src/pages/chu-de/[slug].astro`, và các file chế độ trắc nghiệm (chỉ quy tắc nguồn, chữ thừa) | P8 |
| `src/game/ban-ui/{huong-dan,man-ket,thi-kinh,thuat-ngu-so}.ts`, `man-ket.css`, `thi-kinh.css` | P9 |
| `decision.md`, `CLAUDE.md`, `docs/HANDOFF.md`, `docs/phien-ban/v15.md` | Agent chính sau khi ghép |
| `src/content/**`, `keystatic.config.ts`, `src/content.config.ts`, `package.json`, `package-lock.json`, `du-lieu.json.ts`, `doc-thong-so.ts`, `icon-da.ts` | Không ai sửa |

Phụ thuộc lúc chạy: P4 cấp vật liệu cho P3; P1, P2, P3, P4 cấp phần cho P5 ghép; P1, P2, P4 cấp cho P6; P8 cấp `luu`, `lien-ket-game` cho P6, P7; P9 cấp module cho P7. Nhờ stub của KHUNG, không vai nào phải chờ vai khác mới bắt đầu.

---

## 6. Sau P1–P9: GHÉP (agent chính hoặc một agent được giao)

1. `npm run kiem`, `npm run build`, `npm run quet`: 0 lỗi.
2. Chạy `scripts/game/mo-phong-ban.mts` trên bản build mới.
3. Kiểm tay (bản preview): tiêu chí mục 1.1 cho 7 góc ở 1440×900 và 375×667, 3D và 2D, kèm `?debug=tap-trung`; `?bac=thap`, `?canh=2d`, `?debug=hieu-nang`; đứng yên 5 giây 0 khung; Chrome throttle CPU 4×.
4. Chụp ruby, ngọc lục bảo, tanzanite, kim cương ở bậc Cao (BVH) và Vừa (fallback).
5. Ngân sách tải trang ca kiểm định: HTML + JS trước khi tải three ≤ 120 KB gzip; chunk three-mesh-bvh chỉ tải ở bậc Cao.
6. `web-design-guidelines` cho `ban-tham-dinh.css`, `man-ket.css`, `thi-kinh.css`, `ca-kiem-dinh.astro`, Kho; `/code-review` mức high cho toàn diff.
7. Chép quyết định từ báo cáo các vai vào `decision.md` (skill tu-quyet-dinh); viết `v15.md`; cập nhật CLAUDE.md (bảng Cấu trúc: `src/3d/`, khoá `ban3d-bac`, `ban3d-hinh`, `ngoc-pkd-ca`, `ngoc-pkd-so-mau`, `pkd-da-tap`, `pkd-dc-da-dung`, trang Sổ mẫu, `?debug=tap-trung`, `?bac=`, `?thu=1`, `?dc=`), HANDOFF.
8. Chủ dự án chơi thử 10 phút trên máy bàn và điện thoại (review B-13); ghi kết quả vào `decision.md`.

---

## 7. Quyết định đã chốt (agent chính chép vào `decision.md`)

1. **Luật nghi vấn đổi theo chủ dự án**: game không tự gạch; người chơi gạch tay; bảng số chỉ hiện kênh đã đo (giữ luật V12 về thời điểm hiện). Review D-1 (giữ gạch tự động) và C-2 (chế độ tự gạch để sau) bị bác vì chủ dự án yêu cầu.
2. **Nguồn chỉ ở bài viết**; game chỉ link bài. Bỏ `nguon` khỏi `du-lieu.json`.
3. **Giữ khúc xạ BVH** (three-mesh-bvh 0.10, MIT) nhưng chỉ ở bậc Cao, có fallback MeshPhysical, tải lười. Bác review A-1/A-2 về gỡ gói và dời BVH.
4. **Tán sắc** đọc từ bảng "Tán sắc" trong thân bài (đã có nguồn ở bài), không thêm trường Keystatic (review A-11 đề xuất trường mới; tránh sửa 46 file content). Không có số thì 0.
5. **Gom toàn bộ 3D vào `src/3d/`** theo yêu cầu chủ dự án ("gom hết 3D về source dễ quản lý"); review D-9 bị bác. Cảnh 2D ở `src/game/ban-ui/`.
6. **Màn kết**: bỏ khối Khách khai/Kết quả đo (phiếu và con dấu đã hiện), bỏ bảng số liệu riêng (gộp vào bảng đối chiếu).
7. **Không vật dụng phụ** trên bàn (đặc tả mỹ thuật mục 5.4 cho phép 2): mọi vật thêm vào là thêm thứ có thể chen khung.
8. **Bỏ thưởng chuỗi** khỏi điểm (review B-5); điểm phạt cuối cùng do P7 chốt theo mô phỏng.
9. **Không tách `du-lieu.json` theo chế độ** ở V15 (review A-3): để V16, đo kích thước sau khi bỏ `nguon`.
10. Giữ quyết định stack 1–4, 6–8, 10–11 của `v15-ke-hoach.md` mục 7 (WebGLRenderer, addons composer, MSAA trên render target, Neutral tone mapping, không HDRI, texture sinh bằng code, không SSAO/Bokeh/Outline, ba bậc, vẽ theo yêu cầu). Quyết định 9 (tán sắc 0,1 minh hoạ) thay bằng mục 4 ở trên; 13 (ngăn kéo sổ ghi trên điện thoại 3 nấc) thay bằng bố cục A-8; 17–18 (worktree, A10 commit) không áp dụng: không ai commit.

---

## 8. Review A và B: vai nào làm

| Mục | Làm ở V15 | Vai |
|---|---|---|
| A-1 Đối chiếu V14 | Mục 0; không thêm phím A–F; giữ BVH (mục 7.3) | KHUNG |
| A-2 Thu gọn phạm vi | Một phần: BVH bậc Cao (P1), vật liệu thủ tục (P4), raycast chọn dụng cụ (P5), vignette + dither (P2) vẫn làm; grain, sương, viền shell, đường cung dài, khum/gợn chất lỏng, opal, ánh trăng để V16 | P1, P2, P4, P5 |
| A-3 Chữ và 2D trước, 3D sau | Có; trừ tách `du-lieu.json` (V16) | P7, P2 |
| A-4 Khúc xạ kế | Có | P7, P9, P3 |
| A-5 Phân cực đếm lần tắt | Có | P7, P9, P3 |
| A-6 Kính lúp một ngón, ghi khi lớp nào nét | Có | P5, P1, P7 |
| A-7 Chuyển dụng cụ ≤ 450 ms | Có | P5 |
| A-8 Bố cục 375×667 | Có | P7 |
| A-9 Truy cập | Có | P7, P5 (`moTa`) |
| A-10 `src/3d/` cho Kho | Có, mở rộng thành gom hết 3D | KHUNG, P6 |
| A-11 Tán sắc 0 khi không có số | Có, đọc từ bảng bài | P1 |
| A-12 Chữ canvas font site | Có | P4 |
| B-1 Từ bài, Kho vào game | Có | P8, P6, P7 |
| B-2 Không mất ca | Có (sessionStorage) | P8, P7 |
| B-3 Ca tập, mở đầu gọn, chọn mẫu theo vị trí | Có | P9, P7 |
| B-4 Màn kết dạy cả khi đúng | Có, theo khuôn gọn mục 1.3 (bảng thay cho câu; bỏ đoạn "Rút ra") | P9 |
| B-5 Sổ mẫu | Có | P8, P7 |
| B-6 Kết luận hai bước | Có, không hỏi "còn N khả năng"; bỏ gợi ý dụng cụ khi sai, nút "Hỏi trưởng phòng" để V16 | P7 |
| B-7 Thuật ngữ trong sổ | Có | P9 |
| B-8 Lời khách từ `deNham` | Có | P7 |
| B-9 Chữ theo con trỏ, lời từ chối có bước tiếp | Có | P7 |
| B-10 Khoảnh khắc, âm thanh | Tiếng `cham`, `tick`, chất lỏng nhanh: có; chấm mực viền thị kính khi bắt sáng: có nếu P9 kịp | P3, P9 |
| B-11 Chữ và token màu | Có | P7 |
| B-12 Trang chọn chế độ | Có | P8 |
| B-13 Người thật chơi thử | Sau GHÉP | Agent chính, chủ dự án |
| B-14 Bước nguồn gốc bớt khắt khe | Có | P7 |

## 9. Để V16

- Tách `du-lieu.json` theo chế độ; ngân sách tải chặt hơn.
- Grain, sương `FogExp2`, viền shell khi rê chuột, đường cung cao của dụng cụ, nhãn 3D trên màn cảm ứng (đã bác ở D-4).
- Chất lỏng có khum và gợn; cabochon opal, ánh trăng; mắt mèo/sao nếu P1 chưa làm.
- Nút "Hỏi trưởng phòng" (gợi ý có trừ điểm).
- Bảng phím tắt "?" (C-9), danh hiệu theo Sổ mẫu (C-5), nâng độ khó qua nhiều ca (C-8), lai lịch theo mỏ (C-4), "điều người mua nên làm" (C-3), số ca kèm điều kiện màu (C-6), đếm lượt (C-7).
- Biến thể nguồn gốc có dấu hiệu bằng số, UV, phân cực; kết luận "Đá ghép"; kính hiển vi trường tối.
- pmndrs `postprocessing`, HDRI CC0 tự host, N8AO, WebGPU khi three ≥ r185.
