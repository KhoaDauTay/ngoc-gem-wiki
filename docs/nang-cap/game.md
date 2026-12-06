# Nâng cấp game "Phòng kiểm định": Ca kiểm định

**Mục tiêu:** người mới hiểu phải làm gì ngay ở mẫu đầu, mỗi phép đo cần thiết thật, ca sau khó hơn ca trước, và có lý do quay lại gắn với mỏ Việt Nam và bài viết.

Đã chơi trên bản deploy 06/12/2026 (commit `daf1c53`), tab riêng: ca tập (khung 1024 px), mẫu 1 ca trực (cố ý sai hai lần), đo thử `?dapan=hong-ngoc&thu=1` ở 375×812, trang `/lich-su/`. Đọc `ban.ts`, `ban-tham-dinh.ts` (chọn ca, kết luận, màn kết), `ban-ui/man-ket.ts`, `ban-ui/huong-dan.ts`, `luu.ts`.

**Luật giữ nguyên:** không quiz mới; không V16; không chơi lại ca hỏng; không trò màu alexandrite; game không tự gạch, không giải hộ, sổ chỉ ghi kết quả đo ngắn; nguồn chỉ ở bài; mọi dụng cụ chơi được ở Xưởng; một lịch sử `/lich-su/`; điểm 100 / 40 / 0, ca khó +50, nguồn gốc +30.

**Không làm lại:** việc của v1 (`docs/3d/hinh-trong-dung-cu/ke-hoach.md`: phân cực "Qua góc tắt 0/2" #3/L2, giá dụng cụ 375–768 L6, L11 ca thử bị khôi phục) và của v3 (`docs/nang-cap/v3.md`: #8 đầu trang ca kiểm định 375, #9 thẻ hướng dẫn đè nhãn, #11 Sổ mẫu khi chưa có ca). v2 cấm sửa `src/game/**` nên không có việc game ở v2.

## Quan sát chính

- **Vòng lặp** (vào ca → đo → Loại → Chọn → Đóng dấu → màn kết) chạy trơn. Khúc xạ kế hút vào vạch dễ chịu, ghi luôn chiết suất và lưỡng chiết, bảng số tham chiếu hiện ngay dưới thẻ.
- **Quá dễ đúng** (lời chủ dự án). Ca tập: một lần khúc xạ kế (1,544) đã chỉ còn thạch anh tím; hướng dẫn vẫn bắt đo phân cực rồi màn kết ghi "3 phép đo, tối thiểu 1".
- **1024 px:** giá dụng cụ nằm dưới sân khấu 3D (`elementFromPoint` vào nút Khúc xạ kế trả về lớp phủ sân khấu), bước 1 ca tập "Chọn khúc xạ kế trên giá" không bấm được bằng chuột. Trang tràn ngang (`scrollWidth` 1050 > 1009), nút "Mẫu tiếp" bị cắt.
- **Nghi vấn lệch hình thức:** mẫu "Đá rời, đã mài giác" có nghi vấn Ngọc trai.
- **Lời khách lặp:** câu "giấy pơ-luya…" ra ở ca tập rồi lại ở mẫu 1 (`LAI_LICH.roi` chỉ có 4 câu).
- **Đo thử từ bài ra đá thô:** `?dapan=hong-ngoc&thu=1` cho "Đá thô, chưa mài", khách khai San hô. Người đọc bấm "Thử kiểm định viên này" nhưng khúc xạ kế bị từ chối.
- **Không có lối sang Xưởng** từ bàn hay màn kết (không có chữ `xuong` trong `ban-tham-dinh.ts`, `ban-ui/*`). Màn trả mẫu chỉ có một câu ("Chiết suất tách được Hessonite.").
- **Lịch sử:** sau một lần trả mẫu tourmaline, dòng "Đã thẩm định 1/107" đã tính tourmaline. Dòng trả mẫu có nút "Mở lại ca này" (`?ca=`), tức là chơi lại đúng ca hỏng.
- **Bảng số dùng hai bộ từ:** hàng Mẫu ghi "sáng tối 4 lần", hàng nghi vấn ghi "dị hướng / đẳng hướng". Người mới phải tự dịch trước khi so.
- **Không có mục tiêu tầm trung:** chỉ có điểm, chuỗi, N/107. Ca kiểm định không dùng trường `mo`, dù dữ liệu đã có (`du-lieu.json` có `mo[]` với `ten`, `tinh`; Lục Yên 5 đá chơi được, Quỳ Châu 3, Thường Xuân 2, Đắk Nông 3, Phú Thọ 3).

## Đề xuất, xếp theo ưu tiên

### 1. Bàn 64–80rem: sân khấu không đè giá dụng cụ (v3, thêm một agent)
- **Vấn đề:** ở 1024 px, `.bt-san` rộng 563 px (do `aspect-ratio: 16/10` cộng `min-height: 22rem`) trong khi cột chỉ còn khoảng 320 px trước `.bt-gia`. Giá bị che, trang tràn ngang 41 px.
- **Thiết kế:** bỏ `min-height` khi đã có `aspect-ratio`, hoặc thêm `min-width: 0` và `width: 100%` cho `.bt-san` trong vùng `san`. Ở 48–80rem dùng `max-height: 60vh` để giá luôn nằm trong cột của nó. Không đổi thứ tự vùng mà v1 L6 đã đặt.
- **File:** `src/game/ban-tham-dinh.css` (v3 không agent nào giữ file này).
- **Xong khi:** ở 1024×768, 1100×800 và 1280×800, `elementFromPoint` tại tâm mỗi nút `[data-gia] [data-ma]` trả về chính nút đó, và `document.documentElement.scrollWidth <= clientWidth`. Đo bằng một đoạn JS dán vào console, 3 khung.

### 2. Ca tập cần đúng hai dụng cụ nó dạy (v4)
- **Vấn đề:** `mauTap` lấy 4 nghi vấn bất kỳ; chiết suất một mình đã tách hết (`doKho` = 1), nên bước "Đo thêm bằng kính phân cực" là thừa và màn kết tự mâu thuẫn ("tối thiểu 1"). Thẻ hướng dẫn còn hiện "Bước 5/5" sau khi đã đóng dấu, và ở 1024 px che nửa thị kính.
- **Thiết kế:** `mauTap` thử nhiều hạt giống, giữ ca mà `phepDoGhiDuoc` khúc xạ kế loại được mọi nghi vấn trừ một, và nghi vấn còn lại chỉ phân cực tách được (chiết suất trùng khoảng, khác đẳng/dị hướng). Như vậy `doKho` = 2 và cần đúng hai kênh. Hướng dẫn ẩn khi có sự kiện kết luận. Thẻ hướng dẫn tránh hộp thị kính (`datCho` lấy thêm hộp của thị kính).
- **File:** `src/game/ban.ts` (`mauTap`), `src/game/ban-ui/huong-dan.ts`.
- **Xong khi:** test node trên `du-lieu.json` bản build, 500 hạt giống: mọi ca tập có `doKho` = 2, bỏ phân cực thì còn đúng 2 ứng viên, bỏ khúc xạ kế thì còn ≥ 2. Sau `ketThuc`, `.hd-bong` có `hidden`.

### 3. Nghi vấn hợp với hình thức mẫu (v4)
- **Vấn đề:** Ngọc trai là nghi vấn của một mẫu "đã mài giác". Người chơi loại bằng mắt, không cần dụng cụ, và học sai.
- **Thiết kế:** dùng `kieu` có sẵn của đá (`KIEU_CAT`) chia ba lớp hình dáng: giác, cabochon/khối tròn, hữu cơ không mài giác (ngọc trai…). Nhãn hình thức ghi đúng lớp của đáp án ("Đá rời, mài cabochon" khi đáp án là cabochon). Nghi vấn chỉ lấy từ đá cùng lớp, trừ khi đá đó nằm trong `deNham` của đáp án. Không thêm dữ liệu: chỉ đọc `kieu`.
- **File:** `src/game/ban.ts` (`taoCaBan`, `TEN_HINH_THUC`), `scripts/game/mo-phong-ban.mts` (thêm phép kiểm).
- **Xong khi:** `mo-phong-ban.mts` 5000 ca: 0 ca có nghi vấn khác lớp hình dáng mà không nằm trong `deNham`; 0 lỗi cũ (không loại oan, mọi nghi vấn sai tách được); số ca sinh được ở mỗi vị trí ca trực không giảm quá 10%.

### 4. Đo thử từ bài: đá rời, đủ dụng cụ (v4)
- **Vấn đề:** `?thu=1` chọn ca với `viTri: 3` nên ra đủ mọi hình thức. Người vừa đọc bài hồng ngọc nhận một hòn đá thô mà khúc xạ kế không dùng được.
- **Thiết kế:** ca thử dùng `viTri: 1` (đá rời, `doKho` ≤ 2) trừ khi URL có `?hinh=`. Màn kết của ca thử có link về đúng mục "Nhận biết & kiểm định" của bài (`/da/<slug>/#nhan-biet…`, lấy id thật của mục), thay cho link đầu bài.
- **File:** `src/game/ban-tham-dinh.ts` (`taoCaMoi`), `src/game/ban-ui/man-ket.ts` (link).
- **Xong khi:** 30 lần nạp `?dapan=<slug>&thu=1` với 10 đá khác nhau (vòng lặp JS gọi `taoCaMoi` qua `?debug`, hoặc test node trên `chonCaTruc`): 100% hình thức `roi`. Link màn kết ca thử trỏ tới một id có trong HTML bài (kiểm bằng `npm run quet`).

### 5. Lời khách không lặp (v4)
- **Vấn đề:** 4 câu cho đá rời, 3 cho mỗi hình thức khác; hai mẫu liền nhau ra cùng một câu.
- **Thiết kế:** mỗi hình thức 10 câu, mỗi câu ≤ 18 chữ, chỉ là bối cảnh, không chứa dữ kiện ngọc học hay tên đá (theo `docs/phien-ban/van-phong-lab.md`). Chọn câu theo hạt giống; trùng câu của mẫu trước trong ca trực thì lấy câu kế tiếp. Chỉ phần chữ bối cảnh đổi, ca dựng lại bằng `?ca=` vẫn giữ nguyên số đo.
- **File:** `src/game/ban.ts` (`LAI_LICH`, chỗ chọn ở `taoCaBan`).
- **Xong khi:** test node: mỗi hình thức ≥ 10 câu, câu ≤ 18 chữ, không câu nào chứa tên đá hay nhóm trong `du-lieu.json`; mô phỏng 1000 ca trực: 0 lần trùng câu giữa hai mẫu liền nhau.

### 6. Bảng số dùng cùng một bộ từ cho Mẫu và nghi vấn (v4)
- **Vấn đề:** cột Phân cực ghi "sáng tối 4 lần" ở hàng Mẫu và "dị hướng" ở hàng nghi vấn; đa sắc ghi "không thấy" và "không". Người chơi không so được nếu chưa đọc Kiểm định 3.
- **Thiết kế:** hàng nghi vấn ghi bằng điều sẽ thấy: "sáng tối 4 lần" / "tối suốt vòng" / "luôn sáng" (thể tập hợp). Thuật ngữ "dị hướng / đẳng hướng" chuyển vào popover thuật ngữ đã có ở tiêu đề cột. Đây là đổi nhãn của giá trị bài ghi, không phải đánh dấu khớp hay không khớp. Không thêm màu, không thêm dấu. Màn kết dùng cùng hàm.
- **File:** `src/game/ban.ts` (`giaTriNgan`, `giaTriMau`), `src/game/ban-ui/man-ket.ts` (`oBai`, `oMau`).
- **Xong khi:** test node: với mỗi cột, tập nhãn của hàng Mẫu (mọi ca mô phỏng) là tập con của tập nhãn hàng nghi vấn; `grep -c "dị hướng\|đẳng hướng" src/game/ban-ui/man-ket.ts` = 0 ngoài chú giải.

### 7. Xưởng nối với màn kết, sau khi ca đã xong (v4)
- **Vấn đề:** kế hoạch Xưởng (`docs/lab/ke-hoach.md` mục 1.2) đã định link "Thử riêng" khi ca kết thúc, nhưng chưa làm. Trả mẫu xong người chơi không biết tập kênh nào.
- **Thiết kế:** trong `<details>` "Cách phân biệt" (đóng sẵn, nên mặt màn kết vẫn chỉ một link bài), thêm một dòng "So ở Xưởng" dẫn tới `/phong-kiem-dinh/xuong/<dụng cụ>/?da=<đáp án>&so=<nghi vấn>`. Dụng cụ là kênh đầu tiên tách được nghi vấn đó (cùng hàm `cauPhanBiet`). Chỉ hiện khi ca đã kết luận, nên không giải hộ. Màn kết khi sai lần hai cũng mở `<details>` này. Ghi quyết định vào `decision.md` (lệch nhỏ khỏi "màn kết một link").
- **File:** `src/game/ban-ui/man-ket.ts`, `src/game/ban-ui/man-ket.css`.
- **Xong khi:** test node `taoManKet` với một ca trả mẫu: có đúng 1 link ngoài `<details>`, link Xưởng nằm trong `<details>`, và `coTrenMuc(<dụng cụ>)` đúng. Trên deploy, link mở trang dụng cụ với cả hai đá (`?da=&so=`), không lỗi console.

### 8. Lịch sử: "đã thẩm định" chỉ khi đúng loài, ca hỏng không mở lại (v4)
- **Vấn đề:** `daThamDinh` lấy mọi bản ghi, kể cả `tra`. Mẫu số 107 gồm cả đá không chơi được. Dòng trả mẫu có "Mở lại ca này", trái luật không chơi lại ca hỏng.
- **Thiết kế:** `daThamDinh` chỉ tính `ketQua` là `dung` hoặc `sai` (sai nguồn gốc vẫn là đúng loài). Mẫu số = số đá `coTheLamDapAn`, dùng chung cho trang chọn chế độ và `/lich-su/`. Dòng `tra` chỉ còn "Ca mới với đá này" (hạt giống mới), bỏ link `?ca=`.
- **File:** `src/game/luu.ts`, `src/game/luu.test.ts`, `src/pages/lich-su.astro` (sau v3 C4).
- **Xong khi:** `node --test src/game/luu.test.ts` có test mới: bản ghi `tra` không vào `daThamDinh`. Sau build: `/lich-su/` và `/phong-kiem-dinh/` in cùng mẫu số. Script dựng 3 bản ghi giả (dung, sai, tra) trong localStorage: dòng `tra` không có `a[href*="ca="]`.

### 9. Độ khó tăng theo ca trực, không mở khoá dụng cụ (v5)
- **Vấn đề:** mẫu 3–5 vẫn có thể có `doKho` = 1. Bảng số làm một phép đo đủ để chốt, nên người quen bấm một dụng cụ là đúng (đúng lời chủ dự án). Qua nhiều ca trực, độ khó không tăng.
- **Thiết kế:** `chonCaTruc` nhận `doKhoMin`: mẫu 1–2 có `doKho` ≤ 2 (giữ như cũ), mẫu 3–4 có `doKho` ≥ 2, mẫu 5 là ca khó và `doKho` ≥ 2. Bậc người chơi suy từ lịch sử: sau 3 ca trực liền đúng ≥ 4/5, mẫu 1–2 cũng có `doKho` ≥ 2. Phiếu ghi một dòng nhỏ "Bậc 2". Dụng cụ vẫn mở đủ, điểm giữ nguyên.
- **File:** `src/game/ban.ts` (`chonCaTruc`), `src/game/luu.ts` (hàm `bacCaTruc`), `src/game/ban-tham-dinh.ts` (truyền tham số, dòng bậc trên phiếu), `scripts/game/mo-phong-ban.mts`.
- **Xong khi:** mô phỏng 5000 ca trực: tỉ lệ `doKho` = 1 ở mẫu 3–5 ≤ 5%. Điểm kỳ vọng khi đoán bừa sau 1 phép đo ở mẫu 3–5 dưới 40 (bảng mục 0.1 của `thiet-ke-game.md` chạy lại). Test node `bacCaTruc` với lịch sử giả.

### 10. Luyện theo mỏ Việt Nam (v5)
- **Vấn đề:** gắn kết Việt Nam của site là mỏ, nhưng ca kiểm định không dùng `mo`. Ô "Luyện" chỉ có nhóm khoáng vật và một loại đá.
- **Thiết kế:** ô "Luyện" thêm nhóm "Mỏ Việt Nam", liệt kê các mỏ có ≥ 2 đá chơi được (Lục Yên, Quỳ Châu, Tân Hương – Trúc Lâu, Đắk Nông, Phú Thọ, Thường Xuân, Thạch Khoán). Đáp án lấy trong đá của mỏ; nghi vấn vẫn sinh như ca thường (có cả `deNham`), nên biết mỏ không đủ để đoán. Lời khách lấy tên mỏ và tỉnh từ dữ liệu mỏ: "Lô đá thô từ bãi đãi ở {mỏ} ({tỉnh})", không thêm dữ kiện nào khác. Màn kết của ca luyện mỏ có link `/mo/<slug>/` thay cho link bài khi đáp án đúng.
- **File:** `src/game/ban-tham-dinh.ts` (ô Luyện, `locLuyen`), `src/game/ban.ts` (lời khách theo mỏ), `src/game/ban-ui/man-ket.ts` (link mỏ).
- **Xong khi:** sau build, ô Luyện có ≥ 5 mỏ. Test node: 200 ca luyện Lục Yên đều có đáp án thuộc `mo` chứa `luc-yen`, và lời khách khớp `ten` của mỏ. `mo-phong-ban.mts` chạy thêm chế độ lọc mỏ: 0 lỗi.

### 11. Sổ mẫu theo nhóm và theo mỏ (v5)
- **Vấn đề:** Sổ mẫu là lưới 107 ô theo vần, không cho mục tiêu tầm trung. Người chơi không thấy "còn 2 đá Lục Yên chưa thẩm định".
- **Thiết kế:** trên `/lich-su/`, Sổ mẫu thêm hai cách xếp (nút bật, `aria-pressed`): theo nhóm khoáng vật và theo mỏ Việt Nam. Mỗi khối ghi "3/5" và tên khối link sang `/nhom/<slug>/` hay `/mo/<slug>/`; ô đá link bài. Khối mỏ có nút "Luyện mỏ này" (`?luyen=mo:<slug>`, việc 10 đọc tham số này). Không huy hiệu, không hoạt cảnh. Đếm theo `daThamDinh` của việc 8.
- **File:** `src/pages/lich-su.astro`, `src/pages/phong-kiem-dinh/index.astro` (một dòng "Mỏ Việt Nam: N/M đá").
- **Xong khi:** sau build, HTML `/lich-su/` có 12 khối mỏ hoặc chỉ các mỏ có đá chơi được (chọn một, ghi `decision.md`), mỗi khối có link `/mo/`. Ở 375 px `scrollWidth` = 375. `npm run quet` 0 link hỏng.

## Chia việc theo đợt và agent

Mỗi file chỉ một agent trong một đợt. Agent đọc `git diff` của đợt trước trên file mình trước khi sửa.

| Đợt | Agent | File sở hữu | Việc |
|---|---|---|---|
| v3 | G0 Bố cục bàn | `src/game/ban-tham-dinh.css` | 1 |
| v4 | G1 Sinh ca | `src/game/ban.ts`, `scripts/game/mo-phong-ban.mts`, test node mới `src/game/ban.test.ts` (đang chưa commit: đọc trước) | 2 (phần `mauTap`), 3, 5, 6 (phần `ban.ts`) |
| v4 | G2 Bàn | `src/game/ban-tham-dinh.ts`, `src/game/ban-ui/huong-dan.ts` | 2 (hướng dẫn), 4 (`taoCaMoi`) |
| v4 | G3 Màn kết | `src/game/ban-ui/man-ket.ts`, `src/game/ban-ui/man-ket.css` | 4 (link), 6 (`oBai`, `oMau`), 7 |
| v4 | G4 Lịch sử | `src/game/luu.ts`, `src/game/luu.test.ts`, `src/pages/lich-su.astro`, `src/pages/phong-kiem-dinh/index.astro` | 8 |
| v4 | G5 Kiểm | chỉ đọc; `decision.md` | Đo tiêu chí 2–8, chạy `mo-phong-ban.mts`, ghi quyết định việc 7 |
| v5 | G6 Sinh ca | `src/game/ban.ts`, `src/game/luu.ts`, `scripts/game/mo-phong-ban.mts` | 9 (`chonCaTruc`, `bacCaTruc`), 10 (lời khách mỏ) |
| v5 | G7 Bàn | `src/game/ban-tham-dinh.ts`, `src/game/ban-ui/man-ket.ts` | 9 (truyền tham số, dòng bậc), 10 (ô Luyện, link mỏ, đọc `?luyen=`) |
| v5 | G8 Sổ | `src/pages/lich-su.astro`, `src/pages/phong-kiem-dinh/index.astro` | 11 |
| v5 | G9 Kiểm | chỉ đọc; `decision.md` | Đo tiêu chí 9–11 |

Phụ thuộc trong đợt: G1 giao chữ ký `mauTap`, `giaTriNgan` mới trong 30 phút đầu, G3 dùng lại. Ở v5, G6 giao `TuyChonChon.doKhoMin` và `bacCaTruc()` trước, G7 và G8 làm song song sau đó. Việc 1 không chờ ai.

Mọi đợt kết thúc bằng `npm run kiem`, `npm run build`, `npm run quet`, `node scripts/game/bao-cao-thong-so.mjs`, `node scripts/game/mo-phong-ban.mts`, `node --test src/game/*.test.ts`, đều xanh.
