# Review sản phẩm: mọi tính năng (2026-12-07)

Vai: product lead. Soát trên dev server (bản có thay đổi chưa commit), desktop 800 px và mobile 375 px, kèm đọc code. Không xét nội dung bài và số liệu.

## 1. Nhận định chung

- Mạnh: trang đá đủ sâu và có cấu trúc (thông số, bảng "Nhận biết & kiểm định", từng bước kiểm tra, dễ nhầm); thuật ngữ gắn khắp bài; Xưởng có 14 dụng cụ tự chỉnh, trung thực ("Bài chưa ghi … cho đá này", "minh hoạ"); bàn thẩm định không giải hộ; Lịch sử chung đã gom mọi lần đo.
- Nghẽn lớn nhất: **ba khối Đọc, Xưởng, Ca kiểm định đứng cạnh nhau nhưng chưa nối thành một quy trình**. Mỗi lần đo ở Xưởng là một phiên rời, kết quả nằm trong dòng thời gian Lịch sử, không thành "hồ sơ" của một mẫu. Bàn thẩm định chỉ có 6 dụng cụ, trong khi Xưởng dạy 14: học quang phổ, Chelsea, cân thuỷ tĩnh, hiển vi xong không có chỗ dùng.
- Nghẽn thứ hai: **chưa có đường tra ngược từ số đo ra đá** (người có số 1,76 / 4,0 muốn biết là đá gì). Đây là việc tra cứu cốt lõi của ngọc học (bảng xác định), dữ liệu đã có đủ.
- Trên điện thoại, ở trang dụng cụ Xưởng vùng nhìn và núm xếp dọc: chỉnh núm thì không thấy đá phản ứng.

## 2. Theo từng tính năng

Ký hiệu: tác động C/V/T (cao/vừa/thấp), công sức S/M/L.

### 2.1 Trang chủ và Kho đá (`/`, `/da/`)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Kho lọc theo thư mục và chữ, sắp theo chiết suất được, nhưng không lọc theo khoảng số | Thư mục "Tra theo số đo": hai ô chiết suất, tỷ trọng (và độ cứng), có dung sai; lưới chỉ còn đá có khoảng giao. URL `?cs=1,76&tt=4,0` để Xưởng và tìm kiếm trỏ vào | C | M | `src/components/Kho.astro` (khối lọc + cây), dữ liệu `csSo` đã có |
| Ô lọc chưa nhận `tenKhac` (nhật ký còn treo) | Thêm `tenKhac` vào chuỗi lọc | V | S | `Kho.astro` |
| Khung xem trước có "Đặt lên bàn thẩm định" nhưng không có lối sang Xưởng | Thêm "Thử trong Xưởng" (trỏ `/phong-kiem-dinh/xuong/?da=`) cạnh nút bàn | T | S | `Kho.astro` |

### 2.2 Trang đá

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Bảng "Thông số phòng giám định đo" chỉ link thuật ngữ; khối "Thử trong Xưởng" nằm tách xa bên dưới. Người đọc thấy "Chiết suất 1,762–1,770" mà không bấm được để tự đo | Mỗi hàng đo được (chiết suất, lưỡng chiết, đa sắc, tỷ trọng, phát quang, quang phổ, Chelsea) có nút nhỏ "Đo" trỏ `/phong-kiem-dinh/xuong/<ma>/?da=<slug>`. Ánh xạ nhãn hàng → mã dụng cụ đặt một chỗ, không bắt designer gõ link | C | S–M | renderer bảng trong `markdoc.config.mjs` (hoặc script phía client trong `src/pages/da/[slug].astro`), bảng ánh xạ cạnh `src/xuong/hop-dong.ts` |
| "Dễ nhầm với" có nút "So sánh" sang bảng tĩnh | Thêm "Đặt cạnh nhau trong Xưởng" (`?da=&so=`) cho cặp có đá đối chiếu | V | S | `src/pages/da/[slug].astro` |
| "Thử trong Xưởng" chọn 6 dụng cụ mặc định, quang phổ và Chelsea bị gom vào "Thêm dụng cụ" dù bài có số | Xếp theo độ hữu ích với đá đó: dụng cụ có hàng trong bảng lên trước | T | S | `src/pages/da/[slug].astro` |

### 2.3 Chủ đề, loạt bài, nhóm, mỏ

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Bài "Lộ trình học kiểm định" là danh sách link, không biết mình đã thử dụng cụ nào | Thẻ `thuDungCu` tự hiện dấu "đã thử" (đọc Lịch sử localStorage) và lần đo gần nhất; designer không phải làm gì thêm | V | S | `src/components/ThuDungCu.astro`, hàm đọc từ `src/game/luu.ts` |
| Loạt bài Kiểm định 1–8 và Xưởng nối một chiều (Xưởng → bài) | Cuối mỗi bài trong loạt "Kiểm định" (khối `LoatBai`) thêm một dòng "Tự đo ở Xưởng" lấy theo `ThongTinDungCu.bai.href` (ngược lại của link đang có) | V | S | `src/components/LoatBai.astro`, `src/xuong/hop-dong.ts` |
| Trang nhóm liệt kê đá, không cho thấy các đá trong nhóm khác nhau ở số nào | Thêm dải chiết suất/tỷ trọng của các thành viên (dùng chung component ở 2.6) | V | M | `src/pages/nhom/[slug].astro` |
| Trang mỏ: nút luyện có rồi; đá của mỏ không có lối sang Xưởng | Danh sách đá ở đầu trang mỏ thêm link "Bày các đá Lục Yên lên bàn phân loại" là đủ; không làm thêm tính năng | T | S | `src/pages/mo/[slug].astro` |

### 2.4 Thuật ngữ (mark và `/thuat-ngu/`)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Trang thuật ngữ đo được (chiết suất, tỷ trọng, độ cứng, lưỡng chiết) có "Gặp trong 125 bài": một khối tên dính liền, khó dùng | Tách "Bài chủ đề" và "Đá"; với thuật ngữ đo được, thay danh sách đá bằng **thang số** (mỗi đá một vạch/khoảng, rê để xem tên) và nút "Tự đo bằng khúc xạ kế" | C | M | `src/pages/thuat-ngu/[slug].astro`, component mới `src/components/ThangThongSo.astro` |
| Thuật ngữ dụng cụ (kính lưỡng sắc, kính lọc Chelsea…) không trỏ sang Xưởng | Ánh xạ slug thuật ngữ → mã dụng cụ, hiện nút "Mở ở Xưởng" | V | S | `src/pages/thuat-ngu/[slug].astro`, `src/xuong/hop-dong.ts` |

### 2.5 So sánh (`/so-sanh/`)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Bảng chỉ có `thongSo` (7 hàng); cái tách cặp thật sự (lưỡng chiết, đa sắc, phát quang) nằm trong thân bài | Thêm hàng lấy từ dữ liệu bảng kiểm định đã xuất cho game (`doan`), không in nguồn, link về bài | C | M | `src/pages/so-sanh/index.astro`, `src/components/BangSoSanh.astro`, dùng lại `src/game/bang-kiem-dinh.ts` |
| Số dạng chữ, khó thấy chồng lấn (ruby 1,762–1,770 với almandine 1,76–1,83) | Hàng chiết suất, tỷ trọng vẽ thêm dải ngang cùng trục cho 2–3 đá | V | S | `BangSoSanh.astro` |
| Không có lối từ cặp so sánh sang dụng cụ | Nút "Đặt cả hai lên khúc xạ kế / kính lưỡng sắc / chất lỏng nặng" (`?da=A&so=B`, chế độ "So với…" đã có) | C | S | `src/pages/so-sanh/index.astro` |

### 2.6 Tìm kiếm và 404

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Gõ "1,76" hay "chiết suất 1.76" chỉ ra kết quả chữ | Nhận dạng truy vấn là số (1,3–3,0 → chiết suất; 1,0–7,0 có từ "tỷ trọng") và hiện dòng đầu "Tra đá có chiết suất quanh 1,76" trỏ sang Kho `?cs=` | V | S | `src/pages/tim-kiem/index.astro`, `src/tim-kiem/nap-pagefind.ts` |
| Pagefind không chạy ở dev nên khó soát | Giữ nguyên; ghi chú quy trình là đủ | T | — | — |

### 2.7 Ca kiểm định (bàn 3D)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Bàn có 6 dụng cụ; Xưởng dạy thêm quang phổ, Chelsea, cân thuỷ tĩnh, hiển vi nhưng không dùng được trong ca | "Tủ dụng cụ phụ": mở dụng cụ Xưởng trong ngăn kéo bên bàn (2D, dùng `napDungCu`), kết quả ghi một dòng vào Sổ ghi. Không đổi luật loại; `doKho` phải tính lại khi có kênh mới, chạy lại mô phỏng | C | L | `src/game/ban.ts` (`MaDungCu`), `src/game/kiem-dinh.ts`, `src/game/ban-tham-dinh.ts`, `src/game/ban-ui/`, `scripts/game/mo-phong-ban.mts` |
| Màn kết có bảng đối chiếu nhưng không mời tự đo lại cặp vừa nhầm | Thêm một link "Đặt X cạnh Y trong Xưởng" (`?da=&so=`) khi đã sai một lần. Không nói dụng cụ nào tách được | V | S | `src/game/ban-ui/man-ket.ts` |
| Ở 800 px thị kính nhỏ (khoảng 200 px), nhiều dụng cụ quang khó đọc | Khi một dụng cụ quang đang mở, cho thị kính chiếm cả vùng bàn (đã có "Rời mắt khỏi thị kính" để lui) | V | M | `src/game/ban-ui/thi-kinh.ts`, `thi-kinh.css` |

### 2.8 Thật hay giả, Ôn thuật ngữ, Đá này từ đâu

Không thêm câu, không thêm chế độ. Chỉ nối:

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Lịch sử cho thấy nhiều lượt dừng ở câu 1/10: vòng 10 câu dài với người ghé ngang | Cho kết thúc lượt bất kỳ lúc nào mà vẫn ghi kết quả (đã ghi "Dừng ở câu…"), thêm nút "Dừng ở đây" rõ ràng | T | S | `src/pages/phong-kiem-dinh/that-hay-gia.astro`, `nguon-goc.astro`, `thuat-ngu.astro` |
| Sau câu "thật hay giả" về bao thể, không có lối xem dấu hiệu đó | Sau khi trả lời: link "Soi ở kính hiển vi" (`hien-vi/?da=`) | V | S | `that-hay-gia.astro` |

### 2.9 Xưởng (14 dụng cụ)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Điện thoại: vùng nhìn ở trên, núm ở dưới; chỉnh lọ chất lỏng thì không thấy đá chìm | Vùng nhìn dính đầu màn (khoảng 45 vh) khi cuộn qua núm, hoặc núm chính thành dải ngang ngay dưới vùng nhìn | C | M | `src/xuong/xuong.css`, `src/pages/phong-kiem-dinh/xuong/[ma].astro` |
| Đọc xong số không có bước tiếp: "số này nghĩa là gì giữa 107 đá" | Dòng "Bạn đang thấy" thêm link "Đặt số này lên thang" (thang ở 2.4) và "Đá nào có số này" (Kho `?cs=`). Chỉ dùng số người dùng tự đặt (vị trí sợi chỉ), không dùng số bài | C | S | `src/xuong/khung.ts`, `[ma].astro` |
| Mỗi trang dụng cụ là phiên rời | Xem ý tưởng 3.1 (hồ sơ mẫu) | C | M | — |
| Danh sách chọn đá 107 dòng ở mọi trang | Giữ ô tìm, đưa các đá "có số cho dụng cụ này" lên đầu, đá không có số gom vào `<details>` | T | S | `[ma].astro` |
| Dữ liệu mỏng (quang phổ 29 đá có nm, Chelsea 7) | Không sửa ở code; trang mục ghi số đá có dữ liệu cạnh tên dụng cụ để người dùng không thất vọng | T | S | `src/pages/phong-kiem-dinh/xuong/index.astro` |

### 2.10 Bàn phân loại, bàn phân cấp

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Bàn phân loại: bấm thử từng dụng cụ mới biết "Bài không ghi dấu hiệu thấy bằng dụng cụ này" | Khi bày khay, làm mờ sẵn dụng cụ bài không ghi gì cho cả khay (như "Thử theo đá" ở trang mục) | V | S | `src/xuong/phan-loai.ts` |
| Bàn phân cấp có "Phiếu luyện tập" tốt nhưng mất khi tải lại trang | Lưu phiếu vào localStorage, có bản in (đã có CSS in ở site) | V | S | `src/xuong/phan-cap.ts`, `phan-cap.astro` |

### 2.11 Lịch sử (`/lich-su/`)

| Vấn đề | Cải tiến | Tác động | Công sức | Khu vực |
|---|---|---|---|---|
| Dòng thời gian phẳng; muốn xem "mọi thứ tôi đã đo trên ruby" phải lọc rồi đọc từng dòng | Kiểu xem "Theo đá": mỗi đá một thẻ, mỗi dụng cụ một ô với lần đo mới nhất; ô trống là dụng cụ chưa thử (link thẳng) | C | M | `src/pages/lich-su.astro` |
| Dòng "Thật hay giả: dừng ở câu 1/10, đúng 0" chiếm chỗ | Gộp lượt bỏ dở dưới một dòng thu gọn | T | S | `lich-su.astro` |

## 3. Đột phá "phòng lab trên web"

### 3.1 Hồ sơ mẫu vật (phiếu kiểm định tự lập)
- Trải nghiệm: chọn "Mở hồ sơ" cho một viên (đá đã biết tên, hoặc mẫu của ca kiểm định đang làm). Viên đó đi theo người dùng qua mọi trang dụng cụ: thanh mảnh dính đầu trang "Hồ sơ: Ruby, 4/9 phép đo". Mỗi lần đo, **số người dùng tự đọc** (vị trí sợi chỉ, lọ đã thả, màu đã chọn) ghi vào phiếu, không phải số bài. Cuối cùng phiếu đặt cột "Bạn đọc" cạnh cột "Bài ghi" để tự so; in hoặc chia sẻ bằng link (dữ liệu nằm trong `#` của URL).
- Vì sao đột phá: đúng cách một phòng lab làm việc (một mẫu, nhiều phép đo, một phiếu), khác hẳn wiki và quiz. Biến 14 trang dụng cụ thành một quy trình liên tục.
- Dữ liệu: có sẵn (`khaiDo`, `baoTrangThai`, Lịch sử). Thiếu: chuẩn hoá "số người dùng đọc" cho từng dụng cụ (một trường trong `khaiDo`).
- Rủi ro: không giải hộ (không chấm, không tô khớp/lệch, chỉ đặt cạnh nhau). Với mẫu của ca kiểm định thì cột "Bài ghi" ẩn tới khi ca kết thúc. Không cần số mới.
- Công sức: M (khung + 14 dụng cụ khai báo số đọc + trang phiếu). File: `src/xuong/khung.ts`, `hop-dong.ts`, trang mới `src/pages/phong-kiem-dinh/ho-so.astro`, `src/game/luu.ts`.

### 3.2 Bản đồ thông số: chiết suất × tỷ trọng
- Trải nghiệm: một biểu đồ hai trục, mỗi đá là một hộp (khoảng chiết suất × khoảng tỷ trọng), tô màu nhận diện. Người dùng kéo một khung "vùng đo của tôi" hoặc nhận số từ hồ sơ mẫu; đá trong khung sáng lên, bấm để mở bài. Có lớp phụ: độ cứng, hệ tinh thể (đẳng hướng hay không).
- Vì sao đột phá: đây là "bảng xác định" của sách ngọc học, nhưng nhìn được chồng lấn (ruby và almandine) bằng mắt, điều bảng chữ không làm được.
- Dữ liệu: có sẵn (`thongSo` 107 đá, bộ phân tích khoảng của game). Khoảng "(cả nhóm)" vẽ nét đứt.
- Rủi ro: không giải hộ ca (trong ca đã có bảng số nghi vấn). Không cần số mới; không in nguồn, mỗi hộp link về bài.
- Công sức: M. File: component mới `src/components/BanDoThongSo.astro` + script, đặt ở `/so-sanh/` (khu riêng) và trang thuật ngữ chiết suất, tỷ trọng; dùng `src/game/doc-thong-so.ts`.

### 3.3 Phòng lab ở nhà: dụng cụ thật, phép tính của site
- Trải nghiệm: trang "Đo ở nhà" có ba việc trung thực. (1) **Cân thuỷ tĩnh với cân của bạn**: nhập khối lượng trong không khí và trong nước, chọn độ phân giải cân (0,01 g / 0,001 g); site tính tỷ trọng **kèm sai số** và cảnh báo khi viên quá nhỏ để cân đó đo có nghĩa; nút "Đá nào có tỷ trọng này" sang Kho. (2) **Màn hình làm nguồn sáng**: trang hiện màn trắng toàn màn để tập kính quang phổ (bài Kiểm định 5 đã viết "nhìn màn hình máy tính") và, nếu có nguồn, làm tấm phân cực dưới với màn LCD. (3) Đèn UV 365 nm cầm tay: hướng dẫn an toàn và cách đọc, link bài.
- Vì sao đột phá: lần đầu site chạm tới viên đá thật trong tay người đọc mà không giả vờ nhận dạng từ ảnh. Phần sai số dạy đúng giới hạn của phép đo.
- Dữ liệu: công thức tỷ trọng và sai số là toán; tỷ trọng đá có sẵn. **Thiếu nguồn** cho mẹo màn LCD làm kính phân cực và cho an toàn UV: chỉ làm phần (2b), (3) khi bài có `nguon`.
- Rủi ro: không giải hộ (đá thật của người dùng, site chỉ thu hẹp danh sách và ghi rõ "cần phòng lab"). Không dùng camera để "đoán đá" (không trung thực). Không phát nội dung nhạy sáng: màn trắng tĩnh.
- Công sức: S cho (1), S cho (2a); (2b), (3) chờ nguồn. File: trang mới `src/pages/phong-kiem-dinh/xuong/o-nha.astro`, hàm thuần `src/xuong/ty-trong-nha.ts` (test node).

### 3.4 Mẫu giả định: thí nghiệm với biến số tự chỉnh
- Trải nghiệm: ở khúc xạ kế, chất lỏng nặng, cân thuỷ tĩnh, kính phân cực có thêm mẫu "Mẫu giả định" trong danh sách đá. Thay vì chọn đá, người dùng kéo chiết suất (1,40–2,00), lưỡng chiết, tỷ trọng. Thấy ranh giới biến mất khi vượt dầu tiếp xúc 1,81, đá lơ lửng khi tỷ trọng bằng chất lỏng, hai ranh giới tách ra khi tăng lưỡng chiết.
- Vì sao đột phá: chuyển từ "xem kết quả của đá X" sang "hiểu dụng cụ phản ứng ra sao", đúng điều phòng lab thật không cho người mới làm.
- Dữ liệu: chỉ vật lý (góc tới hạn, Archimedes); giới hạn dụng cụ đã có trong `DuLieuXuong.dungCu`. Ghi rõ "mẫu giả định, không phải đá thật".
- Rủi ro: không gắn tên đá nên không tạo số ngọc học mới; không giải hộ. Phải chắc vùng vẽ không vô tình trông như một đá có thật (nhãn luôn hiện).
- Công sức: M (4 dụng cụ đã thuần hoá, thêm nhánh "đá" tổng hợp từ thanh trượt). File: `src/xuong/dung-cu/{khuc-xa-ke,chat-long,can-thuy-tinh,phan-cuc}.ts`, vùng D của `[ma].astro`.

### 3.5 Bàn đôi: một cặp dễ nhầm qua mọi dụng cụ
- Trải nghiệm: từ trang so sánh hay mục "Dễ nhầm với", bấm "Mở bàn đôi Ruby / Spinel". Một trang chuỗi các dụng cụ, mỗi dụng cụ ở chế độ "So với…" (đã có): trái ruby, phải spinel. Người dùng đi qua từng dụng cụ, tự đánh dấu "thấy khác / không thấy khác" vào phiếu của cặp.
- Vì sao đột phá: biến mục "Dễ nhầm với" (dữ liệu quý nhất của site) thành thí nghiệm đối chứng thật, không phải đoạn chữ.
- Dữ liệu: có sẵn (`deNham`, `?da=&so=`). Cặp tổng hợp / xử lý chưa có trang đá thì không mở được, chỉ cặp hai loài.
- Rủi ro: không được nói trước dụng cụ nào tách được cặp; dấu "khác" do người dùng tự bấm. Không cần số mới.
- Công sức: M. File: trang mới `src/pages/phong-kiem-dinh/xuong/ban-doi.astro` (dùng `napDungCu`), link từ `so-sanh/index.astro`, `da/[slug].astro`.

## 4. Đề xuất làm ngay (xếp theo tác động ÷ công sức)

Mỗi dòng là một nhóm file tách rời, giao được cho một agent.

1. **Nút "Đo" trên bảng kiểm định ở trang đá** (2.2). Agent A: `markdoc.config.mjs` (renderer bảng) hoặc script trong `src/pages/da/[slug].astro`, bảng ánh xạ mới `src/xuong/anh-xa-hang.ts`.
2. **So sánh → "Đặt cả hai lên dụng cụ" + dải số cùng trục** (2.5, hai dòng S). Agent B: `src/pages/so-sanh/index.astro`, `src/components/BangSoSanh.astro`.
3. **Xưởng: link "Đá nào có số này" từ dòng "Bạn đang thấy"** (2.9) cùng **Kho lọc theo khoảng số `?cs=&tt=`** (2.1). Agent C: `src/components/Kho.astro`. Agent D: `src/xuong/khung.ts`, `src/pages/phong-kiem-dinh/xuong/[ma].astro` (chỉ phần dòng "Bạn đang thấy"). D chờ C chốt tên tham số URL.
4. **Cân thuỷ tĩnh ở nhà, có sai số** (3.3 phần 1). Agent E: trang mới `src/pages/phong-kiem-dinh/xuong/o-nha.astro`, `src/xuong/ty-trong-nha.ts` + test; một thẻ ở `xuong/index.astro`.
5. **Vùng nhìn dính đầu màn ở Xưởng trên điện thoại** (2.9). Agent F: `src/xuong/xuong.css` (+ lớp trong `[ma].astro` nếu cần, phối hợp với D).
6. **Dấu "đã thử" ở thẻ Thử dụng cụ + "Tự đo ở Xưởng" cuối loạt Kiểm định** (2.3). Agent G: `src/components/ThuDungCu.astro`, `src/components/LoatBai.astro`, hàm đọc ở `src/game/luu.ts`.
7. **Màn kết ca: "Đặt X cạnh Y trong Xưởng" khi sai một lần; thật hay giả: "Soi ở kính hiển vi"** (2.7, 2.8). Agent H: `src/game/ban-ui/man-ket.ts` (+ test), `src/pages/phong-kiem-dinh/that-hay-gia.astro`.
8. **Thang thông số trên trang thuật ngữ đo được, tách "Bài / Đá"** (2.4). Agent I: `src/components/ThangThongSo.astro` mới, `src/pages/thuat-ngu/[slug].astro`. Component này là bước đầu của bản đồ thông số 3.2.
9. **Lịch sử kiểu xem "Theo đá"** (2.11). Agent J: `src/pages/lich-su.astro`. Là nền cho hồ sơ mẫu 3.1 ở đợt sau.
10. **Bàn phân loại làm mờ sẵn dụng cụ không có dữ liệu; phiếu bàn phân cấp lưu lại** (2.10). Agent K: `src/xuong/phan-loai.ts`; Agent L: `src/xuong/phan-cap.ts`, `phan-cap.astro`.

Đợt sau (M–L, cần kế hoạch riêng): hồ sơ mẫu vật (3.1), bản đồ thông số (3.2), mẫu giả định (3.4), bàn đôi (3.5), tủ dụng cụ phụ trên bàn thẩm định (2.7).
