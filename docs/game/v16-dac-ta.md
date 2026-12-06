# Đặc tả V16 — Phòng kiểm định

> **Đã bỏ (2026-12-04, chủ dự án):** phần A và B không làm. Phần C (kính quang phổ, cân thuỷ tĩnh) chuyển sang danh mục dụng cụ của Xưởng dụng cụ, xem `decision.md`.

Ba phần trong một phiên bản:
- **A. Căn cứ và sổ đối chiếu**: kết luận phải kèm dòng sổ làm căn cứ, người chơi tự đánh dấu bảng đối chiếu.
- **B. Ôn ngắt quãng**: đá đã làm sai quay lại theo hộp Leitner, màn kết có dải số.
- **C. Hai dụng cụ mới**: kính quang phổ cầm tay và cân thuỷ tĩnh.

Nguyên tắc chung cho cả ba phần:
- Không có số liệu mới. Mọi số lấy từ `thongSo` hoặc bảng trong bài, qua `giaTriNgan`.
- Game không ghi tên nguồn, chỉ có link `Đọc bài …`. Lệnh `grep -rn "Nguồn" src/game src/pages/phong-kiem-dinh` phải trả rỗng.
- Game không tự gạch nghi vấn và không tô nghi vấn khớp. Trước khi đóng dấu, DOM chỉ thay đổi theo những gì người chơi tự bấm.
- Mỗi dòng sổ tối đa 10 chữ. Màn kết từng mẫu tối đa 25 chữ. Mọi màn vừa khung 375×667.

---

## 0. Sửa so với tài liệu cũ

| Chỗ | Cũ | Mới |
|---|---|---|
| `co-che-moi.md`, số dòng căn cứ | 1–2 | 1–3, cố định |
| `co-che-moi.md`, số bài có quang phổ | 30 | 42/107 (31 bài ghi ở hàng bảng, 11 bài ở gạch đầu dòng, gồm cả dạng `{% tu %}**…**{% /tu %}` và danh sách đánh số trong bài tanzanite) |
| `co-che-moi.md`, ca mẫu quang phổ | ruby – garnet đỏ | **sinhalite – peridot**. Lý do: `hong-ngoc`, `spinel`, `ngoc-hong-luu` không có dữ liệu quang phổ; `almandine` và `rhodolite` có hàng giống hệt nhau |
| `co-che-moi.md`, luật 0 | Bài không ghi thì báo "bài chưa ghi" | Riêng quang phổ của đáp án: hiện dải mờ kèm chữ `Phổ không rõ`, sổ không ghi dòng nào (tiền lệ `ban.ts:294`), để không lộ đáp án |
| Cách soi quang phổ | Chùm đèn xuyên qua đá | Ánh sáng phản xạ 45° trên nền nhung đen, theo bài `kiem-dinh-5` |
| Tên cột | `ban.ts` ghi "Lưỡng sắc", `man-ket.ts` ghi "Đa sắc" | Dùng "Đa sắc" ở cả hai |

---

## A. Kết luận kèm căn cứ và sổ đối chiếu

### A1. Luồng chơi
1. **Ô "Căn cứ".** Mỗi dòng sổ ứng với một `MaPhepDo`; mỗi cốc chất lỏng là một dòng riêng. Ô tick "Căn cứ" có ngay từ dòng đầu tiên và giống nhau ở mọi ca.
   - Dòng `baoThe`, `dauVet` không có ô tick. Luật gập ghi: "Bao thể không làm căn cứ."
   - Dòng quang phổ "tuỳ mẫu" vẫn có ô tick nhưng không bao giờ loại được nghi vấn nào.
   - Với cân thuỷ tĩnh, chỉ dòng `Tỷ trọng: …` (sau khi bấm `Tính`) có ô tick. Dòng `Cân: A … · W …` không có ô tick.
2. **Bảng đối chiếu tự đánh dấu (tuỳ chọn).** Trong `bt-bang-so`, mỗi ô nghi vấn × cột bấm để xoay vòng: trống → ✕ → ? → ✓.
   - Bảng này độc lập với nút "Loại" (`loaiTay`), không tính điểm.
   - Game không phản hồi gì cho tới khi đóng dấu.
3. **Đóng dấu.** Chọn X, tick 1–**3** dòng. Nút có hai trạng thái:
   - chưa tick dòng nào: `aria-disabled`, chữ "Đánh dấu căn cứ trong sổ";
   - đã tick: chữ "Đóng dấu: X, 2 căn cứ".
4. **Chấm đúng và đủ căn cứ** khi: với **mọi** nghi vấn khác đáp án (kể cả thẻ đã đoán sai trước đó), có ít nhất một dòng đã tick mà `khopQuanSat(d, ma, qs, dc) === false`.
5. **Sai lần 1:** giữ nguyên các tick, người chơi được sửa tick.
6. **Bước nguồn gốc:** căn cứ đã chấm lúc đóng dấu loài, kết quả chỉ hiện ở màn kết. +30 điểm nguồn gốc không phụ thuộc căn cứ.
7. Ca tập, Đo thử, Làm lại vẫn hỏi căn cứ nhưng không tính điểm.

**Vì sao trần là 3 dòng, cố định, không theo `doKho`:** nếu trần bằng `doKho` thì người chơi biết luôn số phép đo tối thiểu.
- Mô phỏng `taoCaBan`, 20 000 ca thường: `doKho` 3 chiếm 4,5%.
- 5 000 ca khó: `doKho` 1 = 2745, 2 = 2020, 3 = 232, 4 = 3.
- `taoCaBan` bỏ ca có `doKho` > 3 rồi sinh lại (khoảng 0,06% số ca). Luật này cũng áp dụng cho ca dùng dụng cụ mới.

### A2. Giao diện
- Sổ là `<fieldset>`, legend "Căn cứ, tối đa 3". Mỗi dòng là `<label><input type=checkbox> Khúc xạ kế: 1,718</label>`.
- Đã tick đủ 3 thì các ô còn lại có `aria-disabled`, kèm dòng "Bỏ một dòng để chọn dòng khác."
- Ô bảng số là `<button>` hiện ✕/?/✓, kèm chữ ẩn "loại / chưa chắc / khớp".

### A3. Truy cập
- Bảng đánh dấu dùng roving tabindex:
  - phím mũi tên để di chuyển;
  - Space xoay vòng giá trị;
  - phím `x`, `?`, `v` đặt thẳng giá trị.
- `aria-live` dưới 15 chữ, ví dụ "Garnet, Tỷ trọng: loại." hoặc "Căn cứ: 2 dòng."
- Không thêm phím tắt nào đụng phím 1–6 hay Delete/x trên thẻ. Phím `x` chỉ có tác dụng khi focus nằm trong bảng.
- Ô bấm tối thiểu 24×24 px. Bảng cuộn ngang được ở bề rộng 375 px.

---

## B. Ôn ngắt quãng đá đã làm sai (cơ chế 6, ghép cơ chế 3)

### B1. Luật
- Hộp Leitner 1–6, khoảng chờ lần lượt 0/1/3/7/21/60 ngày. Đúng ở hộp 6 thì đá ra khỏi diện ôn.
- **Đá vào hộp 1** khi gặp một trong các trường hợp:
  - trả mẫu (`tra`);
  - đúng loài nhưng sai nguồn gốc (`sai`);
  - đúng sau ít nhất 1 lần chọn sai.
- **Cập nhật lúc đóng dấu**, không cần cờ "mẫu ôn":

| Tình huống | Hộp |
|---|---|
| Đến hạn, đúng ngay lần đầu, **đủ căn cứ** | Lên 1 hộp |
| Đến hạn, đúng ngay lần đầu, thiếu căn cứ | Giữ nguyên |
| Sai ở bất kỳ lúc nào | Về hộp 1 |
| Đúng khi chưa đến hạn | Giữ nguyên |

- Chỉ ca `thuong` đổi hộp.
  - Ca `lam-lai` (`?ca=&da=`) chỉ hạ hộp khi sai, không bao giờ nâng: chơi lại cùng hạt giống không tính là ôn.
  - Ca tập và đo thử không đổi hộp.
- Mẫu ôn không có thưởng điểm riêng. Trước khi đóng dấu, DOM mẫu ôn giống hệt mẫu thường, kể cả ô tick căn cứ.

### B2. Luồng chơi
1. **Trang chủ game:** khi N > 0 thì hiện `Đến hạn ôn: N đá.` cạnh dòng Sổ mẫu; N = 0 thì ẩn dòng này. N chỉ đếm slug thuộc `choiDuoc`, không nêu tên đá.
2. **Ca trực 5 mẫu:**
   - Mỗi ca có tối đa 2 mẫu ôn, đặt vào vị trí ngẫu nhiên.
   - Mỗi vị trí giữ luật riêng: vị trí 1–2 là đá rời, ≤2 phép đo; vị trí 5 là ca khó.
   - Đá ôn không hợp luật vị trí đã chọn thì thử vị trí khác. Không vị trí nào hợp thì dời sang ca sau.
3. **Hạt giống:** mẫu ôn luôn dùng hạt giống mới, không dùng `urlLamLai`.
   - Nên có: nếu `doanSai` của lần trước ghi đá từng bị nhầm thành đá X, ép X vào danh sách nghi vấn qua `nghiVanEp`, với điều kiện `tachDuoc` vẫn đạt.
4. **Tổng kết ca trực:**
   - thêm ô `Ôn lại` với giá trị `1/2` vào `mk-so`;
   - ở bảng tổng kết, cột Mẫu của dòng ôn ghi `3 (ôn)`.
   - Màn kết từng mẫu không thêm chữ nào cho phần ôn.
5. **Sổ mẫu:** mỗi thẻ đá có 6 chấm hộp (●●○○○○) kèm chữ ẩn `Hộp 2/6`. Không hiện ngày đến hạn.

### B3. Chọn đá
- Chọn mẫu ôn trước. Ba mẫu còn lại dùng `chonCaTruc` với `trongSoChon` như cũ (đá sai gần nhất có trọng số 2).
- Truyền `dapAn` thì bộ lọc `tranh` bị bỏ qua, nên bên gọi phải tự loại đá đã có trong `caTruc`.
- `tranhMem` không chặn đá ôn.
- Đá ôn rơi vào vị trí 5 dùng ca khó, nghi vấn lấy từ `deNham`.

### B4. Dải số trên màn kết (cơ chế 3)
- Chỉ vẽ trục của kênh đã đo.
  - **Chiết suất:** trục 1,40–1,81. Giá trị trên 1,81 hiện mũi chỉ `trên 1,81`.
  - **Tỷ trọng:** trục có 5 mốc chất lỏng.
- Mỗi nghi vấn một vạch, vẽ theo các đoạn `doan` của nó. Giá trị đơn điểm vẽ thành vạch ngắn.
- Số đo vẽ thành đường dọc. Riêng tỷ trọng:
  - nếu chỉ thử bằng chất lỏng (người chơi chỉ biết nổi/chìm) thì tô dải giữa hai mốc, không vẽ số;
  - nếu đã cân thuỷ tĩnh thì vẽ đường dọc tại số đã `Tính`.
- Vạch không chứa số đo thì mờ đi và có gạch chéo. Dải số có kèm bảng ẩn cho trình đọc màn hình.
- pyrite không có chiết suất: không vẽ vạch, hiện chữ `bài chưa ghi`.

### B5. Truy cập
- Chấm hộp có chữ ẩn, không dựa riêng vào màu.
- Dải số phân biệt vạch bằng gạch chéo, không chỉ bằng màu.
- Dòng `Đến hạn ôn` là chữ thường, không có mũi tên, vùng chạm tối thiểu 44 px.

---

## C. Kính quang phổ và cân thuỷ tĩnh

### C1. Kính quang phổ (`quang-pho`, `MaPhepDo` `quangPho`)
**Luồng chơi**
1. Đá úp mặt bàn trên nhung đen. Đèn chiếu 45°, kính đặt 45° ở phía đối diện.
2. Kéo đèn vào đúng góc thì phổ sáng lên; lệch góc thì phổ tối.
3. Xoay núm khe tới khi vạch rõ nét.
4. Giữ rõ 1 giây thì sổ tự ghi.
- Đá đang gắn nhẫn vẫn soi được vì dùng ánh sáng phản xạ.

**Thị kính**
- Dải 400–720 nm có thang nm (euclase có vạch 705 nm).
- Ba kiểu nét: vạch hẹp, dải rộng, vùng tắt từ 400 nm tới số bài ghi. Độ rộng dải chỉ là kiểu nét, không phải số đo.
- Không vẽ số nm nào không có trong bài.
- Thị kính không in tên đá.

**Chữ trên màn**
- Dòng thao tác: `Chỉnh đèn và núm khe cho vạch rõ`.
- Dòng sổ, tối đa 3 số lấy từ phần chắc chắn của bài:
  - `Quang phổ: vạch 463 nm`
  - `Quang phổ: vạch 455, 484 nm; tắt dưới 440 nm`
  - `Quang phổ: không đặc trưng`
  - `Quang phổ: tuỳ mẫu`

**Parser `quangPhoTuBai`** (đặt trong `bang-kiem-dinh.ts`)
- Chỉ đọc nhãn "Kính quang phổ…" hoặc "Quang phổ…".
- Không đọc hàng "Phổ hấp thụ", vì có thể là số đo bằng máy (bài heliodor ghi rõ "máy đo").
- Mệnh đề rào bị bỏ khỏi hình vẽ: "có thể", "đôi khi", "có khi", "thường", "không quyết định", "không đủ để chẩn đoán". Bỏ hết rồi không còn phần chắc chắn nào thì xếp `rao`, sổ ghi "tuỳ mẫu".
- Hàng có điều kiện xếp `rao`, trừ khi điều kiện khớp với `mau` của mẫu:
  - diopside "loại crom";
  - jadeite "đá lục";
  - sapphire "giàu sắt";
  - hessonite nhạt/đậm;
  - euclase "chứa crom";
  - ba hàng của pyrope.
- Hàng không có số nm xếp `thieuSo` và không vẽ: ngoc-luc-bao, chrysoprase, painite, danburite, tanzanite.
- Bỏ hàng nói về đá nhuộm (jasper).
- Cắt tên nguồn trước khi đưa vào `giaTriNgan`.

### C2. Cân thuỷ tĩnh (`can-thuy-tinh`, `MaPhepDo` `tyTrongCan`)
**Luồng chơi** (các bước theo bài `kiem-dinh-4`)
1. Đặt đá lên đĩa, đợi cân đứng thì bấm `Ghi A`.
2. Dùng nhíp thả đá vào giỏ ngập nước, bấm `Ghi W`.
3. Sổ ghi `Cân: A 6,42 · W 4,72`.
4. Bấm `Tính` thì sổ thêm dòng `Tỷ trọng: 3,78`. Công thức `SG = A ÷ (A − W)` hiện trên bảng.

**Sinh số**
- Chọn SG ngẫu nhiên trong khoảng `thongSo.tyTrong` của bài, A trong khoảng 3,00–12,00 ct.
- W làm tròn 2 chữ số. Tính lại SG từ hai số đã làm tròn; ra ngoài khoảng của bài thì sinh lại.

**Lỗi thao tác** (đều có trong bài, không sinh số lệch vì bài không ghi độ lệch)
- Giỏ chạm thành cốc: số nhảy, nút `Ghi W` tắt.
- Bọt khí: khoảng 1/4 số mẫu, tính từ ca thứ 3. Nút `Gạt bọt` làm bọt biến mất. Ghi W khi còn bọt thì màn kết nhắc `Có bọt khí khi cân W`.
- Đá còn gắn nhẫn: từ chối bằng `KIM_LOAI` trong `TU_CHOI`, dùng chung hoạt cảnh F6.
- Đá xốp (opal, ngọc lam): vẫn cân được, khoảng số rộng đúng như bài, nhưng không bao giờ dùng để tách nghi vấn.

### C3. Tách nghi vấn
- `tachDuoc`/`hopNhau`:
  - Quang phổ tách được hai đá khi cả hai có dữ liệu chắc chắn và tập vạch khác nhau.
  - Cân tách được khi hai khoảng SG không chồng nhau.
- Mỗi lần dùng dụng cụ mới tính là một phép đo trong `soPhepDoToiThieu`.
- `khoaCot` thêm cột "Quang phổ". `tyTrongCan` dùng chung cột "Tỷ trọng". Nhờ vậy mọi `ma` có thể trả `false` đều có cột.
- Ca khó (+50) có thêm loại mới: ca chỉ giải được nhờ một trong hai dụng cụ mới, ví dụ sinhalite – peridot. `doKho` vẫn phải ≤ 3.

### C4. Truy cập
- Kính quang phổ: ←/→ xoay núm, ↑/↓ chỉnh góc đèn, Enter ghi.
- Cân: mỗi bước là một nút thật. Số trên cân đọc qua `aria-live="polite"`.
- Thị kính có mô tả bằng chữ, ví dụ "Vạch tối ở 463 nm". Vạch phân biệt bằng độ sáng, không dựa vào màu.
- Có bản 2D tương đương trong `canh-2d.ts`.
- Mỗi dụng cụ có link tới bài `kiem-dinh-5` (quang phổ) hoặc `kiem-dinh-4` (cân).

---

## D. Màn kết từng mẫu (gộp A + B + C)

**Tiêu đề**
- "Đúng: X. +100"
- "Đúng, chưa đủ căn cứ: X. +50"

**Dòng thêm**, theo thứ tự ưu tiên, mỗi dòng chỉ hiện khi có:
1. Thiếu căn cứ: "Căn cứ chưa loại Garnet."
2. Ghi W khi còn bọt: `Có bọt khí khi cân W`.
3. Có ô đã đánh trong bảng đối chiếu: "Sổ đối chiếu: đúng 5/6 ô."
   - Nếu có ✕ trên hàng đáp án thì nối thêm "✕ nhầm ở đáp án: Tỷ trọng."

**Ngân sách 25 chữ.** Khi vượt, cắt lần lượt:
1. bỏ `cauPhanBiet`;
2. bỏ "tối thiểu N";
3. dời dòng sổ đối chiếu vào `<details>`.

**Bảng đối chiếu**
- Cột có dòng đã tick: tiêu đề kèm chữ nhỏ "căn cứ".
- Ô người chơi đánh khác thật: viền nét đứt, kèm chữ "bạn ✕" hoặc "bạn ✓" (không dựa vào màu).

**Dải số** (B4) nằm dưới bảng.

**Tổng kết ca trực** thêm:
- dòng `<dl>` "Đủ căn cứ c/5";
- ô `Ôn lại 1/2` vào `mk-so`;
- dấu `(ôn)` ở cột Mẫu.

**Hướng dẫn ca tập**
- Sau bước `ghi`, thêm bước `'can-cu'`: "Đánh dấu dòng sổ làm căn cứ."
- Thêm bước cho hai dụng cụ mới.

---

## E. Điểm

Đây là bảng mặc định. Phải chốt bằng `mo-phong-ban.mts`.

| Kết quả | Lần đầu | Lần hai | Ca khó |
|---|---|---|---|
| Đúng, đủ căn cứ | 100 | 40 | +50 |
| Đúng, thiếu căn cứ | 50 | 20 | không cộng |

- Sai 2 lần: 0 điểm.
- Tick thừa không bị trừ.
- Sổ đối chiếu không tính điểm.
- Mẫu ôn không có thưởng riêng.
- "Giải gọn" giữ như cũ.
- Nguồn gốc +30, không phụ thuộc căn cứ.

`DIEM` mở rộng thành `{ LAN_1: 100, LAN_2: 40, KHO: 50, LAN_1_THIEU: 50, LAN_2_THIEU: 20 }`. `diemLoai` nhận thêm tham số `duCanCu`.

---

## F. Dữ liệu và lưu trữ

### F1. Độ phủ
Bản build `.vercel/output/static/phong-kiem-dinh/du-lieu.json` có 107 đá, cả 107 `choiDuoc`. Bản build có thể cũ hơn nội dung đang sửa.

| Kênh | Số đá |
|---|---|
| Chiết suất | 106 |
| Tỷ trọng | 107 |
| Phân cực | 95 |
| Lưỡng chiết | 99 |
| Đa sắc | 86 |
| UV dài | 37 |
| UV ngắn | 34 |
| Cát khai | 90 |
| Quang phổ | 42 |

**Chiết suất**
- 7 đá trên 1,81: cassiterite, demantoid, hematite, kim-cuong, sphalerite, titanite, uvarovite.
- 15 đá có nhiều đoạn (zircon, titanite, kunzite…).
- 5 đá ghi đơn điểm.

**Tỷ trọng**
- 19 đá ghi đơn điểm.
- Chưa xác nhận `docThongSo` đọc được dạng `2,15 (+0,08/−0,90)`. Chạy `bao-cao-thong-so.mjs` để chốt.

**Quang phổ**
- Chắc chắn, có số nm (khoảng 15 bài): andalusite, aventurine, axinite, enstatite, epidote, grandidierite, hiddenite, peridot, rhodonite, sinhalite, spessartite, titanite, vesuvianite, zircon, almandine/rhodolite.
- Không đặc trưng (9 bài): benitoite, charoite, petalite, phenakite, pollucite, prehnite, sapphirine, brazilianite, hambergite.
- Còn lại xếp `rao` hoặc `thieuSo`.
- Chỉ có trong văn xuôi, hàng "Phổ hấp thụ" hoặc `deNham` (11 bài): alexandrite, apatite, jeremejevite, uvarovite, beryl-do, orthoclase, sphalerite, staurolite, sugilite, moldavite, heliodor. Cần người viết xác nhận số này đo bằng kính cầm tay rồi chuyển thành hàng "Kính quang phổ".
- Nên bổ sung từ sách: hong-ngoc, spinel, ngoc-hong-luu, tourmaline, topaz, aquamarine, morganite, kim-cuong, iolite, kunzite, kyanite, thach-anh-*, fluorite.

**Đá ít kênh nhất**
- `pyrite`: không có chiết suất vì không áp dụng (bài ghi "đục, ánh kim").
- `ngoc-bich`, `ngoc-bich-jadeite`: thể tập hợp, lưỡng chiết không áp dụng; phân cực chưa có trạng thái "tập hợp". Vẫn tách được bằng chiết suất và tỷ trọng.
- `ngoc-trai`: UV là câu rào nên ra "tuỳ mẫu"; bài không ghi hệ tinh thể.
- `da-mat-troi`: parser bỏ sót lưỡng chiết nằm trong bảng nhiều cột (dòng 63). Để đợt sau.

### F2. Hàm dùng chung
- Dùng `khopQuanSat` (`ban.ts`) để chấm.
- Chuyển `loaiO` từ `man-ket.ts` sang `ban.ts`. Màn kết và `duCanCu` cùng gọi `loaiO`.
- `lyDoLoai` không còn trong `src`.
- `duCanCu` và `loaiO` chỉ được gọi trong `ketLuan` và màn kết.

### F3. `luu.ts`
- `MauDaQua` thêm hai trường tuỳ chọn, giữ `PHIEN_BAN_LICH_SU = 1`, sửa `hopLe` cho hai trường này:
  - `duCanCu?: boolean` (V18 dùng cho hạng);
  - `doanSai?: string[]`: các slug đã chọn nhầm.
- **Lưu giữa ca:** tải lại trang vẫn giữ tick căn cứ và các ô đã đánh.
- **Hộp ôn:** khoá riêng `ngoc-pkd-on`, dạng `{phienBan:1, ds:{slug:{hop, han}}}`.
  - Không suy từ lịch sử, vì lịch sử bị cắt ở 500 dòng và bị cắt nửa khi đầy bộ nhớ.
  - Lần đầu chạy thì dựng lại một lần từ `docLichSu()`.
  - Đọc/ghi bọc try/catch; lỗi thì nhớ tạm trong phiên.
- `xoaLichSu()` xoá luôn `ngoc-pkd-on`. Câu xác nhận ở so-mau: `Xoá lịch sử, Sổ mẫu và lịch ôn?`

---

## G. Tiêu chí xong
- **Không lộ đáp án**
  - Trước khi đóng dấu, DOM chỉ khác nhau theo những gì người chơi tự bấm.
  - Snapshot DOM mẫu ôn bằng snapshot DOM mẫu thường.
  - Kiểm bằng grep: `duCanCu`, `loaiO` chỉ nằm trong `ketLuan` và màn kết.
- **`mo-phong-ban.mts`**, 5 000 ca thường và 5 000 ca khó:
  - mọi ca có `doKho` ≤ 3 và giải được;
  - không loại oan đáp án;
  - tick đúng tập tối thiểu thì `duCanCu` = true; tick mọi dòng ghi được cũng ra true;
  - báo điểm kỳ vọng của hai lối chơi: đoán bừa kèm 3 tick ngẫu nhiên, và đo hết rồi tick ngẫu nhiên. Cả hai phải thấp hơn rõ so với tick đúng;
  - ca sinhalite – peridot giải được chỉ bằng cân, và giải được chỉ bằng kính quang phổ.
- **`mo-phong-on.mts`** (script mới):
  - khoảng chờ 0/1/3/7/21/60;
  - sai thì về hộp 1;
  - đúng trước hạn giữ nguyên hộp;
  - `lam-lai` không nâng hộp;
  - mỗi ca tối đa 2 mẫu ôn, vị trí phân bố đều;
  - dựng lại từ lịch sử cũ ra đúng hộp.
- **Không số ngoài dữ liệu**
  - Dải số và thị kính không in số nào ngoài `du-lieu.json`.
  - Đá `rao` luôn ra "tuỳ mẫu".
  - pyrite hiện `bài chưa ghi`.
- **`bao-cao-thong-so.mjs`** in độ phủ của kênh quang phổ và cân.
- **Grep:** `grep -rn "Nguồn" src/game src/pages/phong-kiem-dinh` trả rỗng.
- **Lưu trữ**
  - Tải lại giữa ca vẫn giữ tick và các ô đã đánh.
  - Xoá lịch sử xong thì dòng `Đến hạn ôn` biến mất.
- **Giao diện và truy cập**
  - Màn kết ≤ 25 chữ, vừa 375×667 khi `<details>` đóng.
  - Mỗi dòng sổ ≤ 10 chữ.
  - Chơi trọn một ca chỉ bằng bàn phím, kể cả hai dụng cụ mới.
  - axe báo 0 lỗi.
  - `prefers-reduced-motion` tắt: gợn nước, phổ nhấp nháy, hiệu ứng dải số.
- **Build:** `npm run kiem` và build đều qua.

---

## H. Chia việc theo file

Mỗi file chỉ có một agent sở hữu. Agent khác cần sửa file đó thì gửi yêu cầu cho chủ file.

### Đợt 0: hợp đồng kiểu (agent tổng hợp, làm trước)
**`src/game/ban-ui/hop-dong.ts`**
- `KetQuaMau` thêm `canCu`, `danhDau`.
- `DongCa` thêm `duCanCu`, `on`.
- `SuHuongDan` thêm `'can-cu'`.
- Hai kiểu sau chốt luôn ở đợt này để đợt 1 không chờ nhau:
  - `MaPhepDo` thêm `'quangPho' | 'tyTrongCan'`;
  - `MaDungCu` thêm `'quang-pho' | 'can-thuy-tinh'`.

### Đợt 1: dữ liệu và logic, chạy song song

| Agent | File | Việc |
|---|---|---|
| L1 | `src/game/kiem-dinh.ts`, `src/game/bang-kiem-dinh.ts`, `src/game/xuat-du-lieu.ts` | `quangPhoTuBai`; `kiemDinh.quangPho`, `choiDuoc.quangPho`; `dauHieu`, `hopNhau`, `moTaKetQua` cho hai kênh mới |
| L2 | `src/game/ban.ts` | `duCanCu`; dời `loaiO` sang; `DIEM`, `diemLoai`; `taoCaBan` lọc `doKho` > 3; `TEN_COT` thống nhất "Đa sắc"; `khoaCot` thêm cột "Quang phổ"; `nghiVanEp`; `GIA_DUNG_CU`, `phepDoCua`, `TU_CHOI` cho cân; câu ghi sổ ≤ 10 chữ; sinh số A/W |
| L3 | `src/game/luu.ts` | `doanSai`, `duCanCu`; lưu giữa ca; hộp ôn `ngoc-pkd-on`; dựng lại hộp từ lịch sử; `xoaLichSu` |

### Đợt 2: giao diện, chạy song song sau đợt 1

| Agent | File | Việc |
|---|---|---|
| U1 | `src/game/ban-tham-dinh.ts`, `.css` | `st.canCu`, `st.danhDau`; checkbox trong sổ; ô bấm ở `veBangSo` với roving tabindex; `veDongDau`; `ketLuan`/`ketThuc`; `taoCaMoi` chọn đá ôn; khối `ghiMau` (khoảng dòng 1605) cập nhật hộp và ghi `doanSai`; nối hai dụng cụ mới |
| U2 | `src/game/ban-ui/man-ket.ts`, `man-ket.css` | Mục D: tiêu đề, dòng thêm, ngân sách, bảng đối chiếu, dải số, tổng kết ca |
| U3 | `src/game/ban-ui/thi-kinh.ts`, `.css`, `src/game/ban-ui/canh-2d.ts`, `src/game/ban-ui/thuat-ngu-so.ts`, `src/game/am-thanh.ts` | Thị kính quang phổ, mặt số cân, bản 2D, thuật ngữ mới, âm thanh |
| U4 | `src/3d/ban/dung-cu/quang-pho.ts` (mới), `src/3d/ban/dung-cu/can-thuy-tinh.ts` (mới), `src/3d/ban/bo-cuc.ts` | Mô hình, vị trí trên bàn, gợn nước, bọt khí |
| U5 | `src/game/ban-ui/huong-dan.ts` | Bước `'can-cu'`, bước cho hai dụng cụ mới |
| U6 | `src/pages/phong-kiem-dinh/index.astro`, `src/pages/phong-kiem-dinh/so-mau.astro` | Dòng `Đến hạn ôn`; chấm hộp; câu xác nhận xoá |

### Đợt 3: kiểm và tài liệu

| Agent | File | Việc |
|---|---|---|
| K1 | `scripts/game/mo-phong-ban.mts`, `scripts/game/mo-phong-on.mts` (mới), `scripts/game/bao-cao-thong-so.mjs` | Chạy các mô phỏng ở mục G; chốt bảng điểm |
| K2 | `docs/game/thiet-ke-game.md`, `docs/game/co-che-moi.md`, `docs/game/du-lieu-game.md`, `decision.md` | Cập nhật theo mục 0 và mục I |
| K3 | Không sửa file | Review chéo: grep `Nguồn`, grep `duCanCu`/`loaiO`, axe, khung 375×667, chơi bằng bàn phím, so snapshot DOM |

---

## I. Quyết định cần ghi vào `decision.md`
1. Trần căn cứ là 3 dòng, cố định. `taoCaBan` loại ca có `doKho` > 3.
2. Thiếu căn cứ được nửa điểm (50/20) và không có thưởng ca khó. Nguồn gốc +30 không phụ thuộc căn cứ.
3. Mẫu ôn chỉ lên hộp khi đúng ngay lần đầu **và** đủ căn cứ. Thiếu căn cứ thì giữ hộp. Quyết định này phát sinh khi gộp phần A với phần B.
4. Hộp ôn lưu ở khoá riêng `ngoc-pkd-on`, không suy từ lịch sử.
5. Đáp án không có dữ liệu quang phổ: thị kính hiện `Phổ không rõ`, sổ không ghi dòng nào. Sửa luật 0 trong `co-che-moi.md` cho khớp.
6. Ca mẫu quang phổ là sinhalite – peridot, thay cặp ruby – garnet.
7. Quang phổ soi bằng ánh sáng phản xạ 45° trên nền nhung đen, theo bài `kiem-dinh-5`.
8. Cân không sinh số lệch khi có lỗi thao tác, vì bài không ghi độ lệch.
9. Tên cột tính chất thống nhất là "Đa sắc".
