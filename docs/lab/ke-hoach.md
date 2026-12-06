# Kế hoạch: Xưởng dụng cụ, bàn phân loại, bàn phân cấp, lịch sử chung, bài viết

Lập 2026-12-04. Tổng hợp từ 7 báo cáo trong `docs/lab/`. Làm **sau khi đợt hiệu ứng 3D đóng** (đợt đó đang giữ `src/3d/**`, `src/game/ban*.ts`, `ban-ui/**`, `bang-kiem-dinh.ts`, `kiem-dinh.ts`, `xuat-du-lieu.ts`, `mau-da-sac.ts`, `scripts/**`, `decision.md`). Riêng bài viết làm được ngay.

## 0. Luật (chủ dự án, 2026-12-04)

- Không quiz (câu hỏi – chọn đáp án) ở bất cứ đâu. Xưởng và hai bàn: không điểm, không đồng hồ, không nút "kiểm tra".
- Bỏ: trò so màu alexandrite; V16 phần A, B ("Tự suy luận, tự cân đo": căn cứ, sổ đối chiếu, dải số màn kết, ôn ngắt quãng, "thử nhận ra"); chạy lại ca sai (cả trọng số ưu tiên đá làm sai trong `trongSoChon`). Các trò đã có đủ ôn tập, không thêm.
- V16 phần C (kính quang phổ, cân thuỷ tĩnh) thành dụng cụ của Xưởng.
- Một lịch sử cho mọi trò và ca, không tách theo chế độ.
- Số trên màn chỉ lấy từ bài. Bài chưa ghi thì hiện "Bài chưa ghi … cho đá này", không vẽ đoán. Nguồn chỉ in ở bài; Xưởng link tới bài.
- Màu mẫu, tốc độ chìm, độ nhoè không phải số đo thì có nhãn nhỏ "minh hoạ".

## 1. Xưởng dụng cụ

### 1.1 Dụng cụ theo thứ tự làm

Mã `<ma>` trùng `MaDungCu` của `ban.ts` cho 6 dụng cụ đã có. "Điều kiện" = bài phải có trước.

| Đợt | Mã | Dụng cụ | Bài để link | Tái dùng | Điều kiện | Xong khi |
|---|---|---|---|---|---|---|
| X1 | `kinh-lup` | Kính lúp 10× | KĐ 1 | `dung-cu/kinh-lup.ts`, đèn trường sáng/tối | – | Lấy nét, xoay đá, đổi đèn; ≥ 3 đá mẫu |
| X1 | `khuc-xa-ke` | Khúc xạ kế (giác + điểm) | KĐ 2 | `khuc-xa-ke.ts`, `vachKhucXa` (`cong-thuc.ts`) | – | Đèn natri/trắng, xoay 4 vị trí, vạch đúng số bài |
| X1 | `phan-cuc` | Kính phân cực | KĐ 3 | `phan-cuc.ts`, `datGocTren` | – | Đồ thị sáng/tối theo góc; đẳng hướng tối cả vòng |
| X1 | `luong-sac` | Kính lưỡng sắc | KĐ 3 | `luong-sac.ts`, `oLuongSac` | – | Hai ô màu đổi theo hướng nhìn |
| X1 | `chat-long` | Chất lỏng nặng | KĐ 4 | `chat-long.ts`, `chat-long-vat-ly.ts`, `nhip.ts` | – | Chọn lọ, thả hai đá cùng lúc |
| X1 | `uv` | Đèn UV dài/ngắn | KĐ 5 | `den-uv.ts`, `phatQuangUv` | – | Hộp tối, so hai bước sóng trên cùng đá |
| X2 | `can-thuy-tinh` | Cân thuỷ tĩnh | KĐ 4 | đặc tả V16 C2, bỏ phần chấm | – | Ghi A, nhúng, ghi W, tự tính SG; công tắc "để bọt bám" |
| X2 | `can-carat` | Cân carat | `carat-kich-thuoc-va-can-nang` | 2D | bài sửa (mục 4, #10) | Làm tròn 2 chữ số; cùng cỡ khác loài khác carat |
| X2 | `thuoc-kep` | Thước kẹp | như trên | `da/hinh.ts` (kích thước) | bài sửa (#10) | Đo dài × rộng × sâu đá rời |
| X2 | `giac-cat` | Mô hình giác cắt (mặt cắt 2D) | `kieu-cat-da-quy`, `danh-gia-chat-luong-da-mau` | dò tia 2D canvas | bài sửa (#4): cửa sổ, tắt sáng | Kéo góc đáy, đổi chiết suất: thấy cửa sổ / tắt sáng |
| X3 | `quang-pho` | Kính quang phổ cầm tay | KĐ 5 | đặc tả V16 C1 | bài sửa (#6): bảng vạch theo đá | Dải 400–700 nm, chỉ vạch bài ghi; góc 45° |
| X3 | `chelsea` | Kính lọc Chelsea | KĐ 5 | 2D | bài sửa (#6): hành vi theo đá | Bật/tắt kính; đá không có dữ liệu thì mờ |
| X3 | `phan-cuc` (+) | Quả cầu giao thoa | KĐ 3 | thêm vào trang `phan-cuc` | quang tính đá | Hình giao thoa đơn trục / lưỡng trục |
| X4 | `hien-vi` | Kính hiển vi (trường tối, sáng, xiên, nhúng) | KĐ 1, KĐ 6, loạt `bao-the` | `lop-bao-the.ts` | bài sửa KĐ 6: buồng nhúng (để sau) | 3 kiểu đèn + nhúng; bao thể theo lớp sâu |
| X4 | `thu-kim-cuong` | Bút thử nhiệt / thử điện | `may-thu-kim-cuong` | 2D | bài mới (#7) | Kim cương, moissanite, CZ cho kết quả đúng bài |
| X4 | `so-mau` | Hộp so màu: kim cương D–Z, bảng tông × bão hoà đá màu | `phan-cap-kim-cuong`, `danh-gia-chat-luong-da-mau` | vật liệu đá, đèn cố định | bài mới #3, sửa #4 | Màu ghi "minh hoạ"; không dùng tên bộ màu thương mại |
| X4 | `do-cung` | Thử độ cứng (bộ khoáng Mohs, đá thô) | `thang-do-cung-mohs` | – | bài có độ cứng vật quen, có nguồn | Có câu "không làm trên đá đã mài" |

Không làm: hộp đèn đổi màu alexandrite (bỏ cùng trò so màu); màn phổ FTIR/Raman giả (sẽ phải bịa đỉnh); nam châm (chưa có số).

Dụng cụ lên trang mục khi bài có dữ liệu cho ≥ 3 đá mẫu; chưa đủ thì thẻ "Sắp có", không link.

### 1.2 Bố cục (theo `ux-xuong.md`)

| Trang | URL | Nội dung |
|---|---|---|
| Vào phòng lab | `/phong-kiem-dinh/` | Hai lối ngang hàng: Xưởng dụng cụ, Ca kiểm định; dòng dưới: loạt bài Kiểm định, Lịch sử |
| Mục Xưởng | `/phong-kiem-dinh/xuong/` | Dụng cụ SVG nhóm theo câu hỏi: Nhìn / Ánh sáng đi qua đá / Nặng nhẹ, kích thước / Màu và phát quang. Ô "Thử theo đá" làm mờ dụng cụ thiếu dữ liệu. Dòng "Gần đây" đọc từ Lịch sử |
| Một dụng cụ | `/phong-kiem-dinh/xuong/<ma>/?da=<slug>&so=<slug>` | 5 vùng: A vùng nhìn (nền `#2b3a46`), B núm, C sơ đồ "vì sao", D chọn đá + "So với…", E "Điều nên thử" (gập) |

- Mở trang ở trạng thái đứng yên, một gợi ý tĩnh cạnh vật cầm được. Không hoạt cảnh tự chạy.
- Dòng "Bạn đang thấy" (`aria-live="polite"`) là bản chữ của hình, đổi theo bậc, không phải lời giải.
- "Thử làm sai": công tắc lỗi bài có ghi (dầu quá nhiều, bọt bám…).
- "So với…": hai vùng nhìn, một bộ núm; gợi ý sẵn đá trong `deNham`.
- 375px: vùng nhìn vuông, núm ngay dưới, C và E gập; `touch-action: none` chỉ vùng nhìn.
- Núm là `input range`/nút thật, ≥ 44px; phím ←/→, ↑/↓, Home/End, Enter, Esc giống bàn 3D; `prefers-reduced-motion` đổi trạng thái tức thì.
- Mỗi dụng cụ chạy được 2D trước, 3D là lớp thêm (như `?canh=2d`).
- Liên kết hai chiều: thẻ Markdoc `thuDungCu` trong bài KĐ (sửa cả `keystatic.config.ts` và `markdoc.config.mjs`); nút "Thử" trong bảng "Nhận biết & kiểm định" của trang đá; link "Thử riêng" ở bàn 3D chỉ mở đá đang soi khi ca đã kết thúc.

### 1.3 Tái dùng code

| Phần | Lấy từ | Cách |
|---|---|---|
| Công thức hiện tượng | `src/3d/hieu-ung/cong-thuc.ts` (module thuần) | import thẳng, không sửa |
| Mô hình dụng cụ | `src/3d/ban/dung-cu/*.ts` | cần "sân khấu Xưởng" tối giản cấp `NguCanh` + `VatLieuChung` (đèn, nền, máy quay quỹ đạo) thay `ban/index.ts` |
| Đá 3D | `src/3d/da/*`, `src/3d/nen/*` | dùng nguyên, theo bậc Cao/Vừa/Thấp |
| Cảnh 2D | `src/game/ban-ui/canh-2d.ts` | tách phần vẽ dụng cụ dùng chung |
| Số đo | `xuat-du-lieu.ts` qua `du-lieu.json` | Xưởng đọc `DaGame` + `DungCu`, không có bảng số riêng |
| Icon đá | `GemSprite`, `/icon-da/<id>.svg` | nguyên |

### 1.4 Chia file theo agent (sau đợt 3D)

| Agent | File | Phụ thuộc |
|---|---|---|
| A. Sân khấu | `src/3d/xuong/san-khau.ts` (mới), tách phần chung khỏi `ban/index.ts` | đợt 3D đóng |
| B. Trang | `src/pages/phong-kiem-dinh/xuong/index.astro`, `[ma].astro`, `src/xuong/*.ts` (trạng thái núm, URL, "Bạn đang thấy"), `src/xuong/xuong.css`; sửa `phong-kiem-dinh/index.astro` | A |
| C. Dụng cụ X1 | `src/xuong/dung-cu/{kinh-lup,khuc-xa-ke,phan-cuc,luong-sac,chat-long,uv}.ts` | A, B |
| D. Dụng cụ 2D (X2–X4) | `src/xuong/dung-cu/{can-thuy-tinh,can-carat,thuoc-kep,giac-cat,quang-pho,chelsea,thu-kim-cuong,so-mau,do-cung}.ts`; SVG trong `public/xuong/` | B; bài tương ứng |
| E. Dữ liệu | thêm `quang-pho`, `can-thuy-tinh` vào `MaDungCu`, đọc hàng bảng mới trong `xuat-du-lieu.ts`, độ phủ trong `bao-cao-thong-so.mjs` | đợt 3D đóng |
| F. Liên kết | thẻ `thuDungCu` (`keystatic.config.ts`, `markdoc.config.mjs`, `src/components/ThuDungCu.astro`), nút "Thử" ở trang đá | B |
| G. Lịch sử | mục 3 | không chờ 3D (trừ phần gọi từ bàn) |

## 2. Bàn phân loại và bàn phân cấp

Hai bàn là trang của Xưởng, cùng khung 5 vùng. Tên đá và nhóm hiện rõ; người dùng thao tác và nhìn, không chọn đáp án.

### 2.1 Bàn phân loại `/phong-kiem-dinh/xuong/phan-loai/?da=<slug>`

- Chọn một đá (vd. hồng ngọc). Bàn bày các khay **có nhãn**: tự nhiên, tổng hợp (theo phương pháp bài ghi), mô phỏng, ghép, đã xử lý; chỉ khay bài có dữ liệu.
- Kéo một dụng cụ của Xưởng lên khay: vùng nhìn hiện điều dụng cụ đó thấy với khay đó (theo bảng "thấy / không thấy" ở `phan-loai.md` mục 8).
- Bảng "dụng cụ × nhóm" tự điền theo những gì người dùng đã thử: ô là dấu hiệu thấy được, hoặc "không thấy bằng dụng cụ này". Mã D / D+ / NAD / ND (Smith & McClure 2002, in ở bài) hiện bằng chữ: "cần lab", "chưa phát hiện được".
- Không chấm. Ô chưa thử để trống, không gợi ý ô nào nên thử.
- Xong khi: hồng ngọc, sapphire, ngọc lục bảo, kim cương có đủ ≥ 3 khay có nguồn; mọi ô có link tới bài.

### 2.2 Bàn phân cấp `/phong-kiem-dinh/xuong/phan-cap/`

Bỏ thiết kế cũ ở `docs/game/lab-tuong-lai.md` (chọn cấp, chấm lệch ≤ 1 bậc). Thay bằng các trạm thao tác (`phan-cap.md` mục 6):

| Trạm | Người dùng làm | Thấy gì | Bài |
|---|---|---|---|
| Màu kim cương | Đặt đá úp mặt bàn trên khay trắng, kéo dọc hàng đá mẫu | Khác biệt D–Z rất nhỏ, rõ hơn khi úp | `phan-cap-kim-cuong` |
| Màu đá màu | Chọn sắc, kéo tông và bão hoà | Đá đổi màu, ký hiệu kiểu `B 5/2` | `danh-gia-chat-luong-da-mau` |
| Độ sạch | Soi kính lúp, chấm bao thể lên sơ đồ mặt trên | Sơ đồ của mình cạnh sơ đồ mẫu | `phan-cap-kim-cuong` |
| Giác cắt | dùng `giac-cat` | Cửa sổ, tắt sáng | `kieu-cat-da-quy` |
| Khối lượng | dùng `can-carat`, `thuoc-kep` | Carat là khối lượng | `carat-kich-thuoc-va-can-nang` |
| Ngọc trai | Lăn, xoay dưới đèn, ghép chuỗi | Độ ánh, bề mặt, lệch màu khi ghép | `phan-cap-ngoc-trai` |

- Mẫu ghi cấp **tham khảo** của nó ngay trên nhãn; không ghi "cấp GIA", không tên bộ màu thương mại.
- Trạm chỉ mở khi bài tương ứng có thang và nguồn. Đá màu: không có thang chung cho cả ngành, ghi "thang mô tả", không phải cấp chứng thư.
- Xong khi: trạm màu kim cương, độ sạch, khối lượng chạy; mọi bậc hiện trên màn có trong bài.

## 3. Lịch sử chung (theo `lich-su-chung.md`)

| Mục | Quyết định |
|---|---|
| URL | `/lich-su/` (không nằm dưới `/phong-kiem-dinh/` vì Xưởng và trò khác dùng chung). `ux-xuong.md` đề xuất `/phong-kiem-dinh/so/`: không dùng. `/phong-kiem-dinh/so-mau/` thành trang chuyển hướng, giữ query |
| Khoá | `ngoc-lich-su` `{phienBan:1, ds: BanGhi[], daChuyen}`; tối đa 1000 bản ghi |
| Mã trò | `ca-kiem-dinh`, `that-gia`, `thuat-ngu`, `nguon-goc`, `xuong`, `phan-loai`, `phan-cap`. Trò bị bỏ không có mã |
| Xưởng ghi | chỉ khi đã đo; cùng dụng cụ + cùng đá trong 30 phút gộp một dòng; `tom` = kết quả đo cuối ("n 1,762–1,770") |
| Chuyển dữ liệu | `ngoc-pkd-lich-su` chuyển một lần, không xoá khoá cũ ở bản này; ba chế độ câu hỏi chỉ có tổng, không bịa bản ghi |
| Trang | Một dòng thời gian theo ngày; chip lọc theo trò (`aria-pressed`), lọc theo đá; mỗi dòng: icon đá, tên đá (link bài), nhãn trò, kết quả bằng chữ, giờ, nút "Mở lại". Sổ mẫu (lưới đá, "Đã thẩm định N/…") gập ở dưới |
| Không có | nút "làm lại ca sai", lọc "chỉ ca sai", tô đỏ dòng sai, ưu tiên đá làm sai khi chọn ca |
| File | `src/game/luu.ts` (+ `luu.test.ts`), `do-vui.ts`, `lien-ket-url.ts`, `src/pages/lich-su.astro`, `so-mau.astro`, `phong-kiem-dinh/index.astro` |
| Xong khi | 500 dòng cũ chuyển không mất, chuyển hai lần không trùng; `docLichSu()` trả đúng `MauDaQua`; một ca, một lượt, một lần đo Xưởng đều hiện trên cùng một danh sách; 375px không cuộn ngang |

Báo đợt giữ `ban-tham-dinh.ts` trước khi đổi `trongSoChon` (bỏ ưu tiên đá sai đổi cách chọn ca).

## 4. Bài viết

Làm ngay, không chờ đợt 3D. Viết thêm nên không có dòng "Bài gốc". Mỗi số có `nguon`; chỗ chưa có trang gốc ghi "cần nguồn", không đưa vào bài.

| # | Slug | Loại | Mảng | Dụng cụ cần |
|---|---|---|---|---|
| 1 | `phan-loai-da-quy` | mới | Phân loại | bàn phân loại |
| 2 | `phong-lab-hien-dai` | mới | Lab | – |
| 3 | `phan-cap-kim-cuong` | mới | Phân cấp | `so-mau`, bàn phân cấp |
| 4 | `danh-gia-chat-luong-da-mau` | sửa | Phân cấp | `so-mau`, `giac-cat` |
| 5 | `chung-thu-kiem-dinh-la-gi` | sửa | Lab (báo cáo) | – |
| 6 | `kiem-dinh-5-quang-pho-va-uv` | sửa | Lab | `quang-pho`, `chelsea` |
| 7 | `may-thu-kim-cuong` | mới | Lab / Phân loại | `thu-kim-cuong` |
| 8 | `phan-cap-ngoc-trai` | mới | Phân cấp | trạm ngọc trai |
| 9 | `phan-loai-ngoc-bich-jadeite` | mới | Phân loại | – |
| 10 | `carat-kich-thuoc-va-can-nang` | sửa | Phân cấp / Lab | `can-carat`, `thuoc-kep` |

Làm sau: `kiem-dinh-6-bao-the` (buồng nhúng, cho `hien-vi`), `kiem-dinh-7-tong-hop-va-xu-ly` (link sang bài Phân loại), `kim-cuong-nhan-tao` (cập nhật theo G&G 2024), `lo-trinh-hoc-kiem-dinh` (mục "Tập ở Xưởng" khi Xưởng có URL), `thang-do-cung-mohs` (độ cứng vật quen, cho `do-cung`), thuật ngữ trong `phan-cap.md` mục 5.6.

Sắp xếp qua Keystatic: loạt mới "Phân loại đá quý" (mở đầu `phan-loai-da-quy`), loạt mới "Phân cấp chất lượng" (mở đầu `phan-cap-kim-cuong`), thêm `phong-lab-hien-dai` làm bài 8 của "Bảy bước kiểm định" (đổi tên loạt nếu cần). Khu Học kiểm định trên `/chu-de/` mô tả ba mảng và link Xưởng.

Xong khi: `npm run kiem` không lỗi; mỗi bài mới ≥ 1.000 chữ thân bài, ≥ 4 nguồn có trang hoặc URL; ba loạt hiện đúng trên `/chu-de/`.

## 5. Còn treo

- Nguồn GIA/G&G cho bảng độ sạch đá màu Type I/II/III (hiện chỉ có IGS).
- Moissanite dẫn điện, kim cương tổng hợp qua mặt máy thử: cần nguồn GIA trước khi làm `thu-kim-cuong`.
- Kính lọc Chelsea theo từng đá: cần nguồn trước khi làm `chelsea`.
- Kính hiển vi tách khỏi kính lúp hay gộp: chờ đợt 3D xong `lop-bao-the.ts`.
- `/so-sanh/` có nhận hai đá qua URL không: kiểm trước khi đặt link ở "So với…".
- Ba chế độ câu hỏi đang có (thật hay giả, thuật ngữ, đá này từ đâu): giữ, không thêm. Bản ghi cũ vẫn hiện trong Lịch sử.
- Các quyết định ở đây cần ghi vào `decision.md` khi đợt 3D nhả file đó.
