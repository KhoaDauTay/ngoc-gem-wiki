# Lịch sử chung — một sổ cho mọi trò và mọi ca

Tài liệu nội bộ, 2026-12-04. Theo luật chủ dự án: một lịch sử duy nhất, không tách theo chế độ; không quiz mới; bỏ "chạy lại ca sai".

## 1. Kiểm kê chỗ lưu hiện có

| Khoá | Kho | Ghi ở | Đọc ở | Nội dung | Số phận |
|---|---|---|---|---|---|
| `ngoc-pkd-v2` | local | `luu.ts` `ghiTienDo`/`ghiNhan` (do-vui.ts dòng 167, ban-tham-dinh.ts dòng 408, 1636) | `phong-kiem-dinh/index.astro`, ban-tham-dinh.ts | Điểm cộng dồn theo 4 chế độ + tuỳ chọn `moHet`, `kho` | Giữ. Là **tổng**, không phải lịch sử. Trang lịch sử hiện thành hàng "Tổng theo trò" |
| `ngoc-pkd-lich-su` `{phienBan:1, ds: MauDaQua[]}`, tối đa 500 | local | `ghiMau` (ban-tham-dinh.ts 1777) | `docLichSu` (ban-tham-dinh.ts 467, so-mau.astro) | Mỗi ca kiểm định xong một dòng, có `hatGiong` để dựng lại | **Chuyển** sang sổ chung (mục 4) |
| `ngoc-pkd-so-mau` | local | `ghiSoMau` (ban-tham-dinh.ts 527, 1648, 1741) | so-mau.astro, `daThamDinh` | Đếm gặp / nhận ra / nguồn gốc theo đá | Giữ làm **chỉ số bộ sưu tập** (không bị cắt khi sổ đầy). Không phải lịch sử |
| `ngoc-pkd-ca` | session | `luuCa` | `docCa` | Ca đang làm dở, hạn 2 giờ | Giữ nguyên, không vào sổ |
| `pkd-da-tap`, `pkd-dc-da-dung` | local | `ghiCo` | `docCo` | Cờ hướng dẫn | Giữ nguyên |
| `ngoc-pkd-phim-so`, `ngoc-pkd-am-thanh` | local | luu.ts, am-thanh.ts | | Tuỳ chọn | Giữ nguyên |
| `kho-*` | local | Kho.astro | | Kiểu xem Kho | Không liên quan |
| `ban3d-bac`, `ban3d-hinh` | local | `src/3d/nen/kha-nang.ts` | | Bậc đồ hoạ | Không liên quan |

Ba chế độ câu hỏi (`thatGia`, `thuatNgu`, `nguonGoc`, qua `do-vui.ts`) hiện **không có lịch sử**: chỉ cộng vào `ngoc-pkd-v2`. Không có hạt giống (`taoCau(dl, Math.random)`), nên không mở lại đúng lượt được.

## 2. Bản ghi chung

Khoá mới `ngoc-lich-su`, dạng `{ phienBan: 1, ds: BanGhi[], daChuyen: string[] }`. Cũ trước, mới sau.

```ts
export type LoaiTro = 'ca-kiem-dinh' | 'that-gia' | 'thuat-ngu' | 'nguon-goc' | 'xuong';
export type KetNgan = 'dung' | 'sai' | 'tra' | 'xong' | 'do';

export type BanGhi = {
  /** Mã bản ghi: `${luc.toString(36)}-${4 ký tự ngẫu nhiên}`. Dùng để cập nhật bản ghi đang mở (lượt, phiên Xưởng). */
  id: string;
  tro: LoaiTro;
  /** Lúc bắt đầu và lúc ghi cuối, ms. Danh sách xếp theo `cuoi`. */
  luc: number;
  cuoi: number;
  /** Slug đá chính (đáp án ca, mẫu đặt lên dụng cụ). Lượt câu hỏi không có đá chính thì bỏ. */
  da?: string;
  /** Đá khác có mặt (đá khách khai, đá trong lượt). Tối đa 10. Dùng cho lọc theo đá. */
  daKhac?: string[];
  ket: KetNgan;
  /** Một dòng, ≤ 40 ký tự, đã viết sẵn: "Đúng, 4 phép đo (tối thiểu 3)", "7/10 đúng", "n 1,762–1,770". */
  tom: string;
  diem?: number;
  /** Đường dẫn mở lại đúng ca/mẫu. Không có thì trang chỉ link tới trò. */
  moLai?: string;
  /** Dữ liệu riêng của trò, chỉ trò đó đọc. Ca kiểm định: nguyên MauDaQua để docLichSu() trả lại đúng. */
  rieng?: Record<string, unknown>;
};
```

Nghĩa của `ket`:
- `dung`, `sai`, `tra`: ca kiểm định (giữ nghĩa của `KetQuaLichSu`).
- `xong`: lượt câu hỏi đã hết 10 câu (kết quả nằm trong `tom`, vd "7/10 đúng").
- `do`: một phiên đo ở Xưởng dụng cụ (không có đúng/sai).

Lượt câu hỏi bỏ dở vẫn có bản ghi (`ket: 'xong'` chỉ khi hết lượt; dở thì `tom` = "Dừng ở câu 4/10", `ket: 'do'`).

## 3. Giới hạn

- Tối đa **1000** bản ghi. Ước lượng một bản ghi ca kiểm định khoảng 300 byte JSON (MauDaQua ~180 byte + phần chung), nên 1000 bản ghi chừng 300 KB.
- Hạn mức Web Storage: MDN ghi trình duyệt cho tối đa 5 MiB `localStorage` mỗi origin, vượt thì ném `QuotaExceededError` ([MDN, Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). 300 KB còn xa hạn, nhưng site dùng chung origin với khoá khác nên vẫn giữ cách cũ: ghi lỗi thì cắt nửa cũ rồi ghi lại, bị chặn hẳn thì chỉ nhớ trong phiên.
- Không chia hạn mức theo trò (luật "không phân tách"). Để Xưởng không đẩy ca kiểm định ra khỏi sổ: **gộp** thao tác Xưởng (mục 6) chứ không ghi mỗi lần bấm.
- Sổ mẫu (`ngoc-pkd-so-mau`) và tổng điểm (`ngoc-pkd-v2`) không bị cắt, nên "Đã thẩm định N/107" không tụt khi sổ cắt.

## 4. Chuyển dữ liệu cũ

Chạy một lần trong `docSo()` (hàm đọc nội bộ của luu.ts), không cần trang gọi:

1. Đọc `ngoc-lich-su`. Nếu `daChuyen` chưa có `'ngoc-pkd-lich-su'`: đọc khoá cũ, lọc `hopLe`, đổi từng `MauDaQua` thành `BanGhi` (bảng dưới), ghép **trước** các bản ghi mới (cũ hơn), cắt 1000, thêm `'ngoc-pkd-lich-su'` vào `daChuyen`, ghi.
2. **Không xoá** khoá cũ ở phiên bản này. Xoá ở phiên bản sau khi chắc không ai quay về bản cũ. Ghi không được (đầy, bị chặn) thì lần sau thử lại; không đánh dấu đã chuyển khi chưa ghi được.
3. Ba chế độ câu hỏi chỉ có tổng, không có từng lượt: **không bịa bản ghi**. Trang hiện tổng trong hàng "Tổng theo trò" (đọc `ngoc-pkd-v2`).

| `MauDaQua` | `BanGhi` |
|---|---|
| `ngay` | `luc`, `cuoi` |
| `slug` | `da` |
| `khachKhai` (nếu khác `slug`) | `daKhac: [khachKhai]` |
| `ketQua` | `ket` |
| `soDo`, `toiThieu`, `ketQua`, `nguonGoc` | `tom` ("Đúng, 4 phép đo (tối thiểu 3)") |
| `diem` | `diem` |
| `hatGiong`, `slug`, `nguonEp` | `moLai = urlLamLai(...)` |
| cả object | `rieng` |
| — | `id = 'c-' + ngay.toString(36) + '-' + (hatGiong>>>0).toString(36)` (ổn định, chuyển lại không trùng) |

Hai tab cùng mở: đọc–sửa–ghi ngay trước khi ghi (như `ghiMau` đang làm); trang lịch sử nghe sự kiện `storage` để vẽ lại ([MDN, Window: storage event](https://developer.mozilla.org/en-US/docs/Web/API/Window/storage_event)).

## 5. API trong `src/game/luu.ts`

### Giữ nguyên chữ ký (ban-tham-dinh.ts, ban-ui/huong-dan.ts, do-vui.ts, index.astro, so-mau.astro đang gọi)

`docTienDo`, `ghiTienDo`, `xoaTienDo`, `ghiNhan`, `docPhimSo`, `ghiPhimSo`, `luuCa`, `docCa`, `xoaCa`, `docSoMau`, `ghiSoMau`, `docLichSu(): MauDaQua[]`, `ghiMau(m: MauDaQua): void`, `xoaLichSu()`, `trongSoChon(slug, ds?)`, `docCo`, `ghiCo`, `daThamDinh(ls?, so?)`, kiểu `CheDo`, `TienDo`, `CaDangLuu`, `TrangThaiMau`, `KetQuaLichSu`, `MauDaQua`.

Đổi bên trong:
- `ghiMau(m)`: kiểm `hopLe(m)` như cũ, đổi sang `BanGhi` (bảng mục 4), gọi `ghiBanGhi`. Không ghi khoá cũ nữa.
- `docLichSu()`: `docSo().filter(b => b.tro === 'ca-kiem-dinh').map(b => b.rieng).filter(hopLe)`. Thứ tự cũ trước mới sau giữ nguyên, nên `trongSoChon` và `ds.slice(-5)` trong ban-tham-dinh.ts chạy như cũ.
- `xoaLichSu()`: xoá `ngoc-lich-su`, `ngoc-pkd-lich-su`, `ngoc-pkd-so-mau`. Không xoá điểm (như cũ). Câu hỏi lại ở trang: "Xoá toàn bộ lịch sử và Sổ mẫu trên trình duyệt này? Không lấy lại được."
- `trongSoChon`: **bỏ ưu tiên đá làm sai** (luật "bỏ chạy lại ca sai"). Mới: chưa gặp 3, đã gặp 1, có trong 5 ca gần nhất thì chia 10. Chữ ký giữ nguyên. Bỏ trọng số 0,5 cho đá đúng ≥ 3 lần luôn, để không còn vòng ôn ẩn. *Cần đợt giữ ban-tham-dinh.ts biết trước; hành vi chọn ca đổi.*

### Thêm mới

```ts
/** Ghi mới hoặc cập nhật bản ghi cùng id (lượt câu hỏi đang chơi, phiên Xưởng đang mở). Trả id. */
export function ghiBanGhi(b: Omit<BanGhi, 'id' | 'luc' | 'cuoi'> & { id?: string; luc?: number }): string;
/** Toàn bộ sổ, cũ trước mới sau. Đã chuyển dữ liệu cũ. */
export function docSo(): BanGhi[];
/** Lọc sẵn cho trang lịch sử. `da` khớp cả `da` lẫn `daKhac`. */
export function locSo(loc: { tro?: LoaiTro; da?: string }): BanGhi[];
/** Tên hiện của từng trò, dùng ở trang lịch sử và nút lọc. */
export const TEN_TRO: Record<LoaiTro, string>;
```

`TEN_TRO`: `ca-kiem-dinh` "Ca kiểm định", `that-gia` "Thật hay giả", `thuat-ngu` "Ôn thuật ngữ", `nguon-goc` "Đá này từ đâu", `xuong` "Xưởng dụng cụ". Trò bị bỏ (so màu alexandrite, V16 A/B) không có mã.

### do-vui.ts (không bị khoá, sửa nhỏ)

- Đầu lượt: `id = ghiBanGhi({ tro, ket: 'do', tom: 'Dừng ở câu 0/10' })`.
- Sau mỗi câu: `ghiBanGhi({ id, tro, ket, tom, diem: luot.diem, daKhac })`, `tom` = "Dừng ở câu 4/10" hoặc khi hết lượt "7/10 đúng" với `ket: 'xong'`. `daKhac` lấy slug đá từ câu nếu `Cau` có (hiện `Cau.id` không chắc chứa slug: cần đợt làm do-vui xác nhận; không có thì bỏ trường).
- `moLai` = trang chế độ (`/phong-kiem-dinh/that-hay-gia/`…): lượt không có hạt giống nên chỉ mở lượt mới. Không thêm hạt giống, không thêm nút "làm lại câu sai".
- `ghiNhan` giữ nguyên, vẫn cộng `ngoc-pkd-v2`.

## 6. Xưởng dụng cụ ghi vào sổ

Mỗi dụng cụ là một trang riêng (vd. `/xuong/khuc-xa-ke/`). Quy tắc ghi:

- **Một phiên = một bản ghi**: cùng dụng cụ, cùng mẫu, các lần đo cách nhau dưới 30 phút thì cập nhật bản ghi đang mở (`ghiBanGhi({ id, ... })`), không thêm dòng. Đổi mẫu hoặc quá 30 phút thì bản ghi mới. Ngưỡng 30 phút là lựa chọn thiết kế, không có nguồn.
- Chỉ ghi khi người dùng **đã đo** (có kết quả hiện trên dụng cụ), không ghi lúc mở trang.
- `tro: 'xuong'`, `da` = slug mẫu, `ket: 'do'`, `rieng: { dungCu: MaDungCu, soLan: number }`.
- `tom` = kết quả đo cuối, ngắn, đúng như dụng cụ hiện: "n 1,762–1,770", "Tỷ trọng 4,00", "UV dài: đỏ". Số lấy từ dữ liệu bài như ca kiểm định đang làm (`kiem-dinh.ts`, `xuat-du-lieu.ts`); Xưởng không tự đặt số, không in nguồn, chỉ link tới bài.
- `moLai` = `/xuong/<dụng cụ>/?da=<slug>` (thêm `&mau=<hạt giống>` nếu mẫu có biến thể ngẫu nhiên). Đặt hàm tạo URL vào `lien-ket-url.ts` cạnh `urlLamLai`.
- Cột "trò" ở trang lịch sử hiện "Xưởng: Khúc xạ kế" (tên dụng cụ lấy từ `GIA_DUNG_CU`/tên trong ban.ts).

Trò mới sau này (vd. Chuyến đi mỏ ở `tro-choi-moi.md`) thêm một mã vào `LoaiTro` + `TEN_TRO`, gọi `ghiBanGhi`. Không tạo khoá riêng. Thay cho dòng "dùng chung khoá tiến độ khi `src/tien-do.ts` có" trong `tro-choi-moi.md` mục "Chung cho ba trò".

## 7. Trang lịch sử

### Địa chỉ

- Trang mới **`/lich-su/`**, tên "Lịch sử". Không nằm dưới `/phong-kiem-dinh/` vì Xưởng và trò mới ở ngoài.
- `/phong-kiem-dinh/so-mau/` giữ file nhưng thành trang chuyển hướng tĩnh (như `[...cu].astro`: `<meta http-equiv="refresh">` + link), giữ query `?nhom=&mau=` bằng một dòng script. Lý do: `ban-ui/man-ket.ts` (bị khoá) gõ cứng `'/phong-kiem-dinh/so-mau/'`.
- `URL_SO_MAU` trong `lien-ket-url.ts` đổi thành `/lich-su/` (file không bị khoá); chữ link "Sổ mẫu" ở ban-tham-dinh.ts giữ nguyên, vẫn hợp vì trang có phần Sổ mẫu.
- Link vào: menu Phòng kiểm định (thay dòng "Sổ mẫu" ở index.astro bằng "Lịch sử"), trang mục trò chơi, trang Xưởng, chân trang.

### Bố cục (từ trên xuống)

1. **Tiêu đề + một dòng**: "Mọi ca, lượt và lần đo bạn đã làm, lưu trên trình duyệt này."
2. **Tổng theo trò**: hàng chip, mỗi chip một trò có dữ liệu: "Ca kiểm định 23", "Thật hay giả 4 lượt", "Xưởng 9 lần đo". Bấm chip = lọc theo trò (chip đang chọn nền tối, như menu). Chip "Tất cả" đầu hàng. Chip là `<button aria-pressed>`.
3. **Lọc theo đá**: ô nhập có gợi ý (`<input list>` + `<datalist>` tên đá, dựng lúc build từ `getCollection('da')`), nút xoá lọc. Bộ lọc nằm trên URL `?tro=&da=` như so-mau hiện nay.
4. **Dòng thời gian** (phần chính): nhóm theo ngày, tiêu đề nhóm "Hôm nay", "Hôm qua", rồi "3/12/2026" (`Intl.DateTimeFormat('vi-VN')`). Mỗi dòng là một `<li>`:
   - icon đá 32px (`/icon-da/<slug>.svg`; không có đá thì icon trò),
   - tên đá (link tới bài) + nhãn trò nhỏ màu `--phu`,
   - `tom` (một dòng), giờ "14:05",
   - nút **"Mở lại"** (link `moLai`) ở mép phải, ≥ 44px. Ca kiểm định có thêm "Ca mới với đá này" (`urlCaMoi`).
   - Kết quả ca kiểm định đánh dấu bằng **chữ** ("Đúng", "Sai nguồn gốc", "Trả mẫu") cạnh `tom`, không chỉ bằng màu. Không tô đỏ dòng sai, không có nút "làm lại ca sai", không lọc "chỉ ca sai".
   - Hiện 30 dòng, nút "Hiện thêm" (như so-mau).
5. **Sổ mẫu** (gập được, `<details open>`): giữ lưới đá + "Đã thẩm định N/107 loại đá" từ so-mau.astro hiện nay. Bấm một đá = đặt lọc `da` và cuộn lên dòng thời gian (thay vì sang bài; link tới bài vẫn có trong từng dòng).
6. **Xoá lịch sử**: nút ở cuối, hỏi lại.

Trống: "Chưa có gì. Thử [Ca kiểm định] hoặc [Xưởng dụng cụ]." Lọc không khớp: "Không có dòng nào với đá này." + nút bỏ lọc.

Danh sách thay bảng: bảng so-mau hiện có `min-width: 34rem`, phải cuộn ngang trên điện thoại; dòng thời gian một cột đọc được ở 375px. Trên ≥ 48rem, các phần của dòng xếp thành lưới 4 cột thẳng hàng.

Hệ thiết kế: nền dòng `--nhan`, kẻ 1px `--ke`, bo 4px; không IN HOA, không "→", không đậm 700. Tiêu đề nhóm ngày dùng Literata 500.

### Phía trình duyệt

Như so-mau.astro: trang dựng sẵn danh sách đá (tên, nhóm, màu, slug chơi được) bằng JSON nhúng; script đọc `docSo()`, `docSoMau()`, `docTienDo()`, vẽ; nghe `pageshow` (bfcache) và `storage`. Dòng có `da` không còn trong danh sách đá (đổi slug, bỏ đá) vẫn hiện, tên = slug, không link bài.

## 8. Việc theo file

| File | Việc | Ai |
|---|---|---|
| `src/game/luu.ts` | `BanGhi`, `docSo`, `ghiBanGhi`, `locSo`, `TEN_TRO`, chuyển dữ liệu, đổi bên trong `ghiMau`/`docLichSu`/`xoaLichSu`/`trongSoChon` | đợt lịch sử |
| `src/game/luu.test.ts` (mới) | chuyển 500 dòng cũ không mất; chuyển hai lần không trùng; `docLichSu()` trả đúng `MauDaQua` cũ; cắt 1000; ghi lỗi thì cắt nửa; `ghiBanGhi` cùng id cập nhật không thêm | đợt lịch sử |
| `src/game/do-vui.ts` | ghi bản ghi lượt | đợt lịch sử |
| `src/game/lien-ket-url.ts` | `URL_LICH_SU`, `URL_SO_MAU = URL_LICH_SU`, `urlXuong(dc, slug, mau?)` | đợt lịch sử |
| `src/pages/lich-su.astro` (mới) | trang mục 7 | đợt lịch sử |
| `src/pages/phong-kiem-dinh/so-mau.astro` | thành trang chuyển hướng | đợt lịch sử |
| `src/pages/phong-kiem-dinh/index.astro` | link "Lịch sử" | đợt lịch sử |
| Trang Xưởng | gọi `ghiBanGhi` theo mục 6 | đợt Xưởng |
| `ban-tham-dinh.ts`, `ban-ui/man-ket.ts` | **không sửa**; chạy đúng nhờ giữ chữ ký | — |

## 9. Còn treo

- `trongSoChon` bỏ ưu tiên đá sai làm đổi cách chọn ca: báo đợt giữ `ban-tham-dinh.ts` trước khi gộp.
- `Cau` (cau-hoi.ts) chưa chắc mang slug đá; cần xác nhận để lọc lượt câu hỏi theo đá.
- Ba chế độ câu hỏi còn hay bỏ (luật "không quiz mới" chỉ cấm thêm): quyết ở đợt khác. Nếu bỏ, bản ghi cũ vẫn hiện, "Mở lại" trỏ về trang Phòng kiểm định.
- Xoá khoá `ngoc-pkd-lich-su` ở phiên bản sau.
- Cập nhật `CLAUDE.md` (dòng Sổ mẫu `/phong-kiem-dinh/so-mau/`) và `docs/game/tro-choi-moi.md` mục "Chung cho ba trò" khi làm xong.
