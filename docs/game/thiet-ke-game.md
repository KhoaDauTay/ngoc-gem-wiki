# Thiết kế game web cho Ngọc

Tài liệu thiết kế. Bản đầy đủ đã có code (mục 0); các mục 1 trở đi là thiết kế gốc, giữ để tham khảo. Mọi số liệu ngọc học trích ở đây lấy nguyên từ `src/content/` (kèm `nguon` của bài); các con số kỹ thuật (KB, polycount, fps) là **mục tiêu đề xuất**, chưa đo. Hợp đồng dữ liệu chi tiết nằm ở [du-lieu-game.md](./du-lieu-game.md).

## 0. Bản đầy đủ (12/2026): kế hoạch và trạng thái

Mục tiêu của chủ dự án: "game mode về kiểm thử đá quý dựa trên toàn bộ thông tin đã viết". Mọi câu hỏi sinh tự động lúc build từ `src/content` (lúc viết: 107 đá, 158 thuật ngữ, 248 điểm bản đồ; số tự tăng khi có bài mới); không có câu nào viết tay, không có `tinNguong`.

| Chế độ | Đường dẫn | Dữ liệu | Luật chính |
|---|---|---|---|
| Trang chọn chế độ | `/phong-kiem-dinh/` | — | Nút chính "Chơi ca tập" (lần đầu) hay vào ca thường; bốn chế độ, mỗi chế độ một câu; dòng "Đã nhận ra N/… loại đá" và link Sổ mẫu; điểm là dòng phụ |
| Sổ mẫu (V15) | `/phong-kiem-dinh/so-mau/` | lịch sử ở trình duyệt | Lưới đá chơi được (chưa gặp thì mờ), bảng các ca đã qua lọc theo nhóm, màu, kết quả, nguồn gốc; mỗi ca có nút "Làm lại ca này" |
| (a) Phòng kiểm định | `/phong-kiem-dinh/ca-kiem-dinh/` | `thongSo` + bảng "Nhận biết & kiểm định" trong thân bài | Từ Phiên bản 12: bàn thẩm định 3D (`docs/phien-ban/v12.md`) — hình thức mẫu chặn dụng cụ, đo không giới hạn, không mở khoá theo bước; mỗi dụng cụ link sang bài của bước đó. Từ V14 (`v14.md`): đúng loài thì có bước hai về nguồn gốc (6 đá có dữ liệu), con dấu "Chưa đủ căn cứ, gửi phòng lab", đèn UV hai sóng. Từ V15: game không tự gạch nghi vấn (luật ở mục 0.1) |
| (b) Thật, tổng hợp, giả hay xử lý? | `/phong-kiem-dinh/that-hay-gia/` | `deNham` (tên + `cachPhanBiet`), mục "Bao thể" trong thân bài | Bốn khả năng theo bảng của bài Kiểm định 7 |
| (c) Ôn thuật ngữ | `/phong-kiem-dinh/thuat-ngu/` | `thuatNgu` | Định nghĩa → thuật ngữ, hoặc tên tiếng Anh → thuật ngữ |
| (d) Đá này từ đâu? | `/phong-kiem-dinh/nguon-goc/` | `noiXuatHien` + `mo` | "Theo bản đồ của trang"; sau khi trả lời hiện các điểm trên bản đồ |

**Dụng cụ theo bước** (bước 7 là chế độ b):

| Bước | Dụng cụ | Dữ liệu | Loại trừ nghi vấn? |
|---|---|---|---|
| 1. Kính lúp | Thử độ cứng; cát khai | `thongSo.doCung`; hàng "Cát khai" | Có (cát khai chỉ hai lớp: rõ / không rõ) |
| 2. Khúc xạ kế | Chiết suất; lưỡng chiết | `thongSo.chietSuat`; hàng "Lưỡng chiết" | Có. Lưỡng chiết gộp thành một khoảng bao (min–max của mọi số trong ô); không đọc được khi chiết suất vượt 1,81 |
| 3. Phân cực, lưỡng sắc | Kính phân cực; kính lưỡng sắc | `heTinhThe`; hàng "Đa sắc" | Có (đa sắc: có / không) |
| 4. Tỷ trọng | 5 chất lỏng nặng | `thongSo.tyTrong`; bảng chất lỏng của bài Kiểm định 4 | Có |
| 5. Đèn UV | Đèn UV (từ V14: sóng dài, sóng ngắn) | hàng "Phát quang" hoặc "Huỳnh quang", gạch đầu dòng "Phát quang:" (chỉ phần nói về UV, bỏ phần tia X, lân quang); tách theo sóng | Có (trơ / phát quang, theo từng sóng bài ghi riêng) |
| 6. Kính hiển vi | Bao thể | mục "Bao thể…" trong thân bài | **Không**: chỉ là manh mối chữ, người chơi tự đọc |

- **Không bịa:** chữ trong bảng chỉ được xếp lớp theo danh sách từ đóng ("Không", "Trơ", "Mạnh", "Hoàn toàn"…). Câu rào đón hay hai nguồn mâu thuẫn ("thường", "có thể", "tuỳ", "GIA ghi…") **không loại** nghi vấn. Đá không có hàng nào thì dụng cụ đó không dùng được cho đá này (`choiDuoc` = false). Trên bàn (V15), phép đo bài không có dữ liệu (chiết suất, một sóng UV) không ghi dòng nào vào sổ: dòng "bài chưa ghi" sẽ lộ đáp án.
- **Không lộ tên:** chữ trích từ bài được che tên mọi loại đá và nhóm ("(ẩn tên)"), bỏ phần trong ngoặc; script tự kiểm không câu nào còn tên đáp án.
- **Mở khoá (đã bỏ ở Phiên bản 12, giữ để tham khảo):** bắt đầu với bước 1–2; cứ giải đúng 2 ca thì mở thêm một bước. Có nút "Mở mọi dụng cụ". Ca ở mỗi cấp phải giải được chỉ bằng dụng cụ đã mở.
- **Độ khó:** ca thường lấy nghi vấn ngoài danh sách dễ nhầm; ca khó lấy ít nhất hai nghi vấn từ `deNham` (cả hai chiều). Wiki không có dữ liệu "đá phổ biến" nên không dùng tiêu chí đó.
- **Chế độ b:** câu hỏi là "theo bài viết, đoạn này ứng với khả năng nào", vì bao thể tự nhiên vẫn còn sau nhiều kiểu xử lý; đoạn bị che quá 4 chỗ thì bỏ. Chỉ dùng mục `deNham` mà tên khớp **đúng một** lớp: tổng hợp (tên có "tổng hợp" và là chính loài đó), xử lý (nhuộm, nung, tẩm, lấp, chiếu xạ, phủ…), giả (thuỷ tinh, nhựa, ghép… hoặc khoáng vật tự nhiên khác loài, khác nhóm, đúng định nghĩa "đá giả" của wiki). Câu "tự nhiên" dùng mục bao thể của chính đá. Mục khớp hai lớp (vd. "Spinel tổng hợp, thuỷ tinh") bị bỏ; vật liệu khác bị nhuộm để giả đá (howlite nhuộm bán như ngọc lam) cũng bị bỏ vì vừa "giả" vừa "xử lý". Trường `xuLy` không dùng (văn xuôi gộp nhiều phương pháp). Đoạn đề che tên đá giả và mọi từ chỉ ra đáp án ("tổng hợp", "nhuộm", "thuỷ tinh"…) thành "(ẩn)", chỉ khớp từ đứng riêng.
- **Điểm, chuỗi đúng, lưu:** mỗi chế độ có điểm, chuỗi đúng hiện tại và kỷ lục; lưu `localStorage` khoá `ngoc-pkd-v2`, bọc try/catch, lỗi thì chỉ nhớ trong phiên.
- **Kiểm:** `node scripts/game/bao-cao-thong-so.mjs` in độ phủ từng dụng cụ, từng dòng xếp lớp, số ca sinh được ở mỗi cấp mở khoá, và tự kiểm mọi chế độ (đáp án đúng duy nhất, khớp dữ liệu, không lộ tên).
- **Chưa làm:** kính quang phổ và kính lọc Chelsea (dữ liệu là chữ tự do, chưa xếp lớp được); trường Keystatic ở mục 5. (3D có từ V12, âm thanh có từ V14.)

### 0.1 Luật Ca kiểm định từ Phiên bản 15

Thay luật "nghi vấn không khớp tự bị gạch" của V12–V14 (chủ dự án: game giải hộ thì người chơi không học gì).

- **(a) Game không tự gạch.** Đo xong, sổ chỉ ghi kết quả đo (dòng ngắn, ≤ 10 từ; dòng bao thể và dấu vết ≤ 14 từ), dòng mới nhất lên đầu. Không có dòng "gạch N", "còn khả năng", "không khớp".
- **(b) Người chơi tự loại.** Mỗi thẻ nghi vấn có số + tên, nút "Chọn" và nút "Loại" (bật tắt, `aria-pressed`). Loại chỉ là ghi nháp, không ảnh hưởng điểm. Phím 1–6 tới thẻ, Delete hoặc x bật tắt Loại.
- **(c) Bảng số tham chiếu.** Dưới thẻ có bảng: hàng "Mẫu" (kết quả đo) và hàng của **nghi vấn đang chọn** (chưa chọn thì một dòng "Chọn một nghi vấn để xem số trong bài."; 2026-12-07, chủ dự án: bảng cả bốn đá làm một lần thả cốc là lọc ngay), **chỉ cột của kênh đã đo**, số lấy từ `doan` của bài (không câu nguồn). Không tô màu, không ký hiệu khớp: người chơi tự so.
- **(d) Kết luận hai bước.** "Chọn" một thẻ, rồi nút dính đáy "Đóng dấu: X". Sai lần đầu chỉ báo "Sai: không phải X." và "Còn 1 lần."; không gợi ý dụng cụ, không link; thẻ X tự chuyển sang Loại (là kết quả của lần chọn, không phải game giải hộ). Sai lần hai: trả mẫu.
- **(e) Nguồn gốc giữ như V14** (đúng loài mới mở; một lần chọn; gửi phòng lab là kết luận đúng khi chưa đủ căn cứ). Sai nguồn gốc vẫn giữ điểm loài.
- **(f) Nguồn chỉ ở bài.** Game (mọi chế độ) không in nguồn sách, chỉ một link tới bài; `du-lieu.json` không có trường `nguon`.
- **(g) Màn kết.** Tối đa 3 dòng chữ, bảng đối chiếu (hàng Mẫu + nghi vấn, cột kênh đã đo, ô loại có ✕), một link bài, nút "Mẫu tiếp". Đã sai một lần thì thêm `<details>` "Cách phân biệt" với một câu `cachPhanBiet`.

- **(h) Tủ dụng cụ phụ** (review sản phẩm 2.7, `ban-ui/tu-phu.ts`, `tu-phu-thuan.ts`). Ngăn kéo 2D dưới giá: kính quang phổ, kính lọc Chelsea, cân thuỷ tĩnh của Xưởng, nhúng qua `napDungCu` với bản sao mẫu đã che tên (tên "mẫu này", không tên Việt/tiếng Anh, chữ bài quang phổ và Chelsea qua `taoCheTen`). Vùng "Vì sao" của Xưởng không gắn, trích bài và link trang đá ẩn. Dụng cụ báo đo xong (`khaiDo` qua `taoTheoDoiDo`) thì ghi một dòng "<Tên dụng cụ>: <kết quả>" vào sổ, mỗi dụng cụ một dòng, đo lại thì thay tại chỗ. Không chấm điểm, không vào bảng số, màn kết, `doKho`; không tự gạch; không lưu khi tải lại trang. Mẫu không có dữ liệu: "Dụng cụ này không cho kết quả với mẫu." như giá chính. Kính hiển vi không vào tủ (trùng kính lúp, đọc bao thể nguyên văn chưa che tên). Ca tập không có tủ.
- **(i) Thị kính lớn.** Màn ≤ 900px, khi cầm khúc xạ kế, kính phân cực hay kính lưỡng sắc (không bị từ chối), sân khấu chiếm cả bề ngang bàn (giá xuống dưới bảng núm), thị kính 96% cạnh ngắn; "Rời mắt khỏi thị kính" cất dụng cụ, bàn về như cũ.

**Điểm** (`ban.ts` `DIEM`, `diemLoai`):

| Tình huống | Điểm |
|---|---|
| Đúng lần đầu | +100 |
| Đúng lần hai | +40 |
| Sai hai lần | 0, trả mẫu |
| Ca khó (cộng khi đúng) | +50 |
| Đúng nguồn gốc (bước hai) | +30 |
| Sai nguồn gốc | giữ điểm loài, không về 0 chuỗi |
| Chuỗi đúng | chỉ hiển thị, không cộng điểm |
| Ca tập, đo thử (`?thu=1`), làm lại (`?ca=`), chế độ luyện (đáp án đã biết trước, v8 GD-1) | không tính điểm, không vào ca trực |

**Mô phỏng** (`node scripts/game/mo-phong-ban.mts`, 5000 ca từ `du-lieu.json` bản build): luật mới không loại oan đáp án, mọi nghi vấn sai đều tách được bằng ít nhất một kênh, `doKho` phép đo luôn đủ để còn đúng 1 ứng viên. Điểm kỳ vọng nếu đoán bừa trong số ứng viên còn lại:

| Lần hai | Sau 0 phép đo | Sau 1 | Sau 2 |
|---|---|---|---|
| 40 | 28,9 | 47,7 | 63,3 |
| 30 | 26,8 | 45,0 | 60,7 |
| 20 | 24,8 | 42,4 | 58,0 |
| 0 | 20,6 | 37,0 | 52,6 |

Số ứng viên còn lại trung bình: 5,0 / 3,5 / 2,6. Chọn 40 cho lần hai: đoán bừa sau một phép đo vẫn dưới 50, đo đủ rồi chốt luôn có lợi hơn. Số trên dao động ±1 giữa các lần chạy (bảng chạy lại ở v7, 07/12/2026; mục 3 của script thoát 1 nếu cột "Sau 1" của hàng 40 từ 50 trở lên).

Theo vị trí trong ca trực (v7 GD-2, 1000 lượt, lần hai = 40), điểm kỳ vọng khi đoán bừa sau một phép đo: mẫu 1 48,4, mẫu 2 49,0, mẫu 3 43,6, mẫu 4 43,1, mẫu 5 37,8. Mẫu 1–2 phần lớn giải bằng một phép đo nên chỉ in; mẫu 3–5 script kiểm < 50. Mẫu 5 có `doKho` ≥ 3 ở 49,5% ca (v6: 10,8%).

**Chọn mẫu trong ca trực** (`chonCaTruc`): mẫu 1–2 đá rời, `doKho` ≤ 2; mẫu 3–4 mọi hình thức, `doKho` ≥ 2; mẫu 5 ca khó, nhắm `doKho` ≥ 3 (v7 GD-2: thử tối đa 3 đá, mỗi đá 12 hạt giống; không đạt thì nhận ca khó `doKho` 2, nên lượt chọn nghiêng về đá làm được ca khó cần 3 phép đo). Luyện một mỏ (v7 GD-1): đá của mỏ được ưu tiên làm nghi vấn, mỗi ca có ít nhất 2 nghi vấn thuộc mỏ (kể cả đáp án), kể cả đá cùng mỏ có trong danh sách dễ nhầm (hồng ngọc / spinel, topaz / aquamarine); ca vẫn không phải ca khó. Luật cũ giữ: cặp chỉ khác màu không chung một ca, mọi nghi vấn tách được. Ca luyện mỏ dựng lại cần cả mỏ (`?ca=<mã>&da=<slug>&mo=<slug>`). Trọng số `luu.ts trongSoChon` ưu tiên đá chưa gặp hay đã sai; không lặp đá trong ca trực và trong 10 mẫu gần nhất (nếu còn đá khác); tuỳ chọn "Luyện" lọc theo nhóm hay một loại đá. Luyện một loại đá X (v8 GD-1, ô Luyện "Một loại đá" và `?da=` từ Sổ mẫu, `chonCaTruc({ phaiCo: X })`): X luôn có trong nghi vấn, đáp án là X hoặc một đá đi cặp (`daCapPhaiCo`: đá dễ nhầm với X, chơi được, tách được khỏi X bằng dụng cụ đá rời), khoảng 50/50 theo hạt giống; cả hai bên đều có X và ít nhất một đá đi cặp trong nghi vấn, nên thấy đá dễ nhầm không lộ đáp án. X không có đá đi cặp (hổ phách, pyrite, san hô…) thì `chonCaTruc` trả null và ca chạy chế độ luyện: không điểm, không `viTri`, không tính đá đã thẩm định. Luyện một nhóm (v8 GD-2, `chonCaTruc({ nhom })`): đá cùng nhóm làm tập ưu tiên như luyện mỏ, mỗi ca ≥ 2 nghi vấn thuộc nhóm; chỉ nhóm có ≥ 2 đá đạt (`daLuyenNhom`, `luyenNhomDuoc` trong `luyen-mo.ts`) mới có trong ô Luyện, Sổ mẫu và nút "Luyện nhóm này" ở trang nhóm. Corundum, chrysoberyl, spodumene không đạt (các đá trong nhóm chỉ khác màu, không chung ca). Luyện đá, nhóm, mỏ mà ca khó không dựng được thì ca thường còn giữ tập ưu tiên. Ca luyện dựng lại cần thêm `&pc=<slug>` hay `&nhom=<slug>` (`duoiLamLai`); bản lưu giữ `pc`, `nh`. Mỗi ca có mã ca (hạt giống 32 bit, gói cả hình thức và ca khó) để `?ca=<mã>&da=<slug>` dựng lại đúng ca.

**Lịch sử và Sổ mẫu** (`luu.ts`): mỗi mẫu xong ghi một dòng vào localStorage `ngoc-pkd-lich-su` (tối đa 500): đá, kết quả, số phép đo, tối thiểu, điểm, khách khai, hình thức, nguồn gốc, mã ca. Kết quả: `dung` (gọi đúng tên, kể cả gửi lab đúng), `sai` (đúng loài, sai nguồn gốc), `tra` (sai hai lần, trả mẫu). Ca tập và đo thử không ghi lịch sử. Ca đang dở lưu ở sessionStorage `ngoc-pkd-ca` nên rời sang bài rồi quay lại không mất ca. Lần đầu vào là **ca tập** (đá rời, 4 nghi vấn, giải được bằng khúc xạ kế + kính phân cực). v8 GD-6: `?tap=1` mở lại ca tập bất kể đã chơi; `mauTap(dl, rand, lan)` bắt đầu từ `DA_TAP[lan % n]` (spinel, pyrope, hessonite; `lan` = số lần đã mở, `luu.ts` đếm), nên mở lại gặp đá khác. Thạch anh bỏ khỏi `DA_TAP`: không có đá sinh đôi nên không dựng được ca tập.

## 1. Ý tưởng, người chơi, mục tiêu học

**Một câu:** người chơi làm thực tập sinh phòng kiểm định, nhận một viên đá lạ, dùng dụng cụ ảo để đo, loại trừ dần và gọi đúng tên, kèm xem đá tự nhiên, tổng hợp hay đã xử lý.

**Người chơi:** đúng ba nhóm đọc wiki: người yêu đá, người mới học ngọc học, người mua trang sức. Không cần biết trước gì; mỗi dụng cụ được dạy ngay lần đầu dùng, kèm link sang bài `/chu-de/kiem-dinh-da-quy` và thuật ngữ `/thuat-ngu/`.

**Mục tiêu học (đo được trong game):**

| Kỹ năng | Dữ liệu wiki nuôi kỹ năng đó |
|---|---|
| Đọc chiết suất và lưỡng chiết trên khúc xạ kế | `thongSo.chietSuat` |
| Ước tỷ trọng bằng chất lỏng nặng | `thongSo.tyTrong` |
| Thử độ cứng (Mohs) | `thongSo.doCung` |
| Đẳng hướng/dị hướng qua kính phân cực | suy từ `thongSo.heTinhThe` |
| Đa sắc qua kính lưỡng sắc | hiện chỉ có trong văn bản `deNham`, thân bài (cần trường mới, mục 5) |
| Nhận bao thể, dấu hiệu xử lý | `xuLy`, `deNham[].cachPhanBiet`, ảnh thư viện loại `bao-the` |
| Biết đá đến từ đâu | `mo` (Lục Yên, Quỳ Châu, Thường Xuân), `noiXuatHien` (53 điểm) |

Năm bước của bài Kiểm định đá quý (mắt và kính lúp, khúc xạ kế, kính phân cực và kính lưỡng sắc, tỷ trọng, kính quang phổ/UV) chính là thứ tự mở khoá dụng cụ trong game.

### Ba hướng game

| Hướng | Cách chơi | Điểm mạnh | Điểm yếu |
|---|---|---|---|
| **A. Phòng kiểm định** | Một viên đá ẩn tên, chọn dụng cụ, đọc kết quả, loại trừ trong danh sách nghi vấn | Dạy đúng kỹ năng cốt lõi; dữ liệu hiện có đủ cho 3 dụng cụ đầu; chơi được 2D | Cần thiết kế phản hồi kỹ để không thành bài kiểm tra khô |
| **B. Thợ mỏ** | Bản đồ thế giới, đi thăm nơi xuất hiện, thu mẫu, mở thẻ đá | Dùng ngay `BanDoTheGioi.astro` và `noiXuatHien`; đưa Lục Yên vào trung tâm | Chỉ 11/16 đá có nơi xuất hiện; dễ trượt thành sưu tập thẻ, ít học nhận dạng |
| **C. Thợ chế tác** | Chọn góc giác, xem ánh sáng quay lại | Rất hợp 3D, đẹp | Cần mô phỏng quang học; wiki chưa có dữ liệu góc giác hay tán sắc có nguồn, dễ phải bịa số |

**Đề xuất MVP: A. Phòng kiểm định.** Lý do: (1) khớp mục tiêu "chuẩn khoa học" và loạt bài `kiem-dinh-*` sắp viết, game và bài đọc dẫn chéo nhau; (2) chiết suất, tỷ trọng, độ cứng, hệ tinh thể đã có cho 15/16 đá, sinh câu đố tự động được ngay; (3) chạy 2D tốt trên điện thoại, không đợi tài sản 3D; (4) không cần con số nào ngoài wiki. B trở thành **chế độ phụ** sau MVP (viên đá giải xong được "ghim" lên bản đồ nơi xuất hiện), C để dành cho giai đoạn 3D khi có nguồn số liệu.

## 2. Thiết kế chơi

### Vòng lặp chính (một ca, 30–90 giây)

1. Nhận phiếu: ảnh viên đá (sprite theo `kieu` và `mau`) và 4–6 nghi vấn.
2. Chọn dụng cụ. Mỗi lần đo tốn 1 lượt trong ngân sách (ví dụ 4 lượt).
3. Đọc kết quả. Dụng cụ trả con số hoặc trạng thái vào sổ. *(Đã thay bởi mục 0.1, V15: game không tự làm mờ hay gạch nghi vấn; người chơi tự bấm "Loại".)*
4. Kết luận: chọn tên đá, ở cấp khó hơn chọn thêm "tự nhiên / tổng hợp / đã xử lý".
5. Phản hồi: đúng hay sai, dụng cụ nào quyết định, đoạn `cachPhanBiet` thật của bài, link "Đọc bài Hồng ngọc".

### Ví dụ ca chơi lấy từ dữ liệu thật

Viên đá đỏ, nghi vấn: Hồng ngọc, Ngọc hồng lựu, Spinel đỏ.
- Khúc xạ kế: hai chiết suất 1,762–1,770 (hong-ngoc `thongSo.chietSuat`). Ngọc hồng lựu ghi `1,714–1,888 (cả nhóm)` nên **chưa loại được**, đúng như bài ghi chú: chiết suất almandine có thể trùng hồng ngọc.
- Kính phân cực: dị hướng (Ba phương), loại garnet (Lập phương) và spinel.
- Phản hồi trích nguyên `deNham` của hồng ngọc ("Garnet đẳng hướng: trên khúc xạ kế chỉ có một chiết suất…"), nguồn GIA Gem Encyclopedia – Ruby và The Gemology Project – Dichroscope.

Ca khác: viên lục, nghi vấn Ngọc lục bảo / Peridot. Chiết suất ngọc lục bảo 1,577–1,583, tỷ trọng 2,72; peridot 1,65–1,69, tỷ trọng 3,34 (peridot.mdoc). Bài ngọc lục bảo còn ghi peridot có lưỡng chiết 0,035–0,038, cạnh giác phía sau hiện đôi.

### Tiến trình

| Cấp | Mở dụng cụ | Kho đá | Kết luận |
|---|---|---|---|
| 1. Học việc | Kính lúp, thử độ cứng | 6 đá khác xa nhau (opal, topaz, fluorite, howlite…) | Tên đá |
| 2. Kỹ thuật viên | + Khúc xạ kế | Toàn bộ đá có `chietSuat` | Tên đá |
| 3. Giám định viên | + Kính phân cực, chất lỏng nặng | Cặp dễ nhầm từ `deNham` | Tên đá |
| 4. Chuyên gia | + Kính lưỡng sắc, ảnh bao thể (khi có trường mới) | Có đá tổng hợp, đá xử lý | Tên + nguồn gốc/xử lý |

Hoàn thành mỗi cấp mở một **thẻ đá** trong "Sổ tay", thẻ là link về trang `/da/<slug>`. Không có tiền ảo, không mua bán, không hộp quà ngẫu nhiên.

### Điểm và thất bại

- *(Đã thay bởi mục 0.1, V15: 100 đúng lần đầu / 40 đúng lần hai / 0, ca khó +50, nguồn gốc +30.)* ~~Điểm = 100 cho đáp án đúng, +20 cho mỗi lượt đo còn dư, −30 cho mỗi lần đoán sai.~~ Không tính giờ ở chế độ mặc định; chế độ "Ca gấp" có đồng hồ là tuỳ chọn.
- Sai không "thua": được đoán lại (tối đa 2 lần), sau đó game mở lời giải. Mục tiêu là học, nên phản hồi luôn chỉ ra **dụng cụ nào đã đủ để phân biệt** và đoạn văn thật trong bài.
- Gợi ý (tốn điểm): lấy từ trường đề xuất `goiY`, nếu trống thì dùng `cachPhanBiet`.

### Dữ liệu thật thay cho câu đố viết tay

Câu đố **sinh tự động lúc build** từ collection `da`. Designer thêm đá mới trong Keystatic, bấm Lưu, Vercel build lại, và đá đó tự có mặt trong game. Quy tắc sinh:

1. **Phân tích chuỗi số.** `thongSo` là chữ tự do có dấu phẩy thập phân và ghi chú: `4,00 (±0,05)`, `1,714–1,888 (cả nhóm)`, `1,518–1,568 (tuỳ loài)`, `2,15 (+0,08/−0,90)`. Bộ phân tích giữ **chuỗi gốc** để hiển thị và tách `min`/`max` để so sánh; `±` và `+a/−b` mở rộng khoảng.
2. **Không làm hỏng build.** Đá nào không phân tích được (ví dụ `mat-ho` không có `chietSuat`, `tyTrong`) sẽ được đánh `choiDuoc: false` cho dụng cụ đó, build chỉ in cảnh báo. Designer không bao giờ bị kẹt vì một con số.
3. **Không để màu quyết định.** Mọi nghi vấn nhiễu phải khác đáp án ở ít nhất một tính chất **không phải màu**. Hiện `aquamarine` và `ngoc-luc-bao` trùng chiết suất (1,577–1,583), tỷ trọng (2,72), độ cứng và hệ tinh thể; `thach-anh-tim` và `thach-anh-vang` cũng vậy. Những cặp này **không xếp chung một ca**, hoặc đáp án được chấm ở cấp nhóm (beryl, thạch anh) và phần phản hồi giải thích rằng chúng chỉ khác nhau ở màu.
4. **Khoảng chồng lấn được dạy, không bị giấu.** Nếu hai khoảng chồng nhau (hồng ngọc và garnet cả nhóm), dụng cụ đó báo "chưa phân biệt được", buộc người chơi dùng thêm dụng cụ.
5. **Tín ngưỡng không bao giờ là đáp án.** Bản xuất bỏ hẳn `tinNguong` và mọi chủ đề `loai: tin-nguong`; không có câu hỏi về ngũ hành, cung hoàng đạo, luân xa.

### Độ khó

Độ khó của một ca = số dụng cụ tối thiểu cần để còn đúng một nghi vấn (tính lúc build). Cấp 1 dùng ca cần 1 dụng cụ, cấp 3 dùng ca cần 2–3, cấp 4 dùng cặp từ `deNham` (đá tổng hợp cùng chiết suất, tỷ trọng, chỉ tách được bằng bao thể). Trường đề xuất `doKho` cho phép designer ghi đè.

### Khả năng tiếp cận

- **Màu không quyết định đáp án** (quy tắc 3). Kính lưỡng sắc hiện hai ô màu **kèm chữ** ("đỏ ánh tím / đỏ ánh cam" hoặc "hai ô cùng màu"); kính phân cực hiện "sáng–tối khi xoay" bằng chữ và độ sáng, không bằng màu.
- Bàn phím: Tab qua dụng cụ, Enter để đo, phím số 1–6 chọn nghi vấn, Esc đóng hộp thoại; vùng kết quả dùng `aria-live="polite"`.
- Cảm ứng: nút tối thiểu 44×44 px, không cần kéo thả (kéo thả chỉ là cách phụ).
- Toàn bộ chữ tiếng Việt có dấu, cùng font Fraunces/Be Vietnam Pro của site; thân chữ `line-height` ≥ 1,6.
- Tôn trọng `prefers-reduced-motion`: tắt xoay đá, chỉ đổi khung.

### Phiên chơi

Một "ca trực" gồm 5 viên, khoảng 3–6 phút, vừa một lần chờ xe buýt. Tiến độ lưu trong `localStorage` (bọc try/catch, mất cũng không sao). Không tài khoản, không bảng xếp hạng ở MVP.

## 3. Kỹ thuật

### Phương án

| | (a) 2D: SVG + DOM, island Astro | (b) 3D: Three.js / react-three-fiber hoặc Babylon.js |
|---|---|---|
| Hình | Dùng lại `GemSprite.astro` (11 kiểu `KIEU_CAT`, tô theo `mau` bằng OKLab) chuyển sang hàm TS dùng chung, hoặc atlas WebP | glTF, vật liệu PBR `KHR_materials_transmission` + `KHR_materials_ior`, IOR lấy từ giữa khoảng `chietSuat` |
| Code | React island (`client:visible`); React 19 và `@astrojs/react` **đã có** trong `package.json` | react-three-fiber hợp nhất vì đã có React; Babylon nặng hơn nhưng nhiều sẵn |
| Tải | Mục tiêu ≤ 80 KB JS gzip cho trang game | Mục tiêu ≤ 250 KB JS gzip + ≤ 300 KB mỗi mô hình |
| Điện thoại tầm trung | Mượt chắc chắn | Mục tiêu 30 fps; transmission tốn GPU, cần bản dự phòng |
| Rủi ro | Thấp | Shader khúc xạ khó đúng khoa học; tán sắc không có số liệu nguồn |

**Đề xuất lộ trình:** MVP 2D (a) → nâng cấp 3D (b) chỉ cho **khung xem đá** (xoay viên đá, kính phân cực/lưỡng sắc minh hoạ), logic game giữ nguyên. Thư viện 3D chỉ tải khi người chơi bấm "Xem 3D" (dynamic `import()`), có kiểm tra WebGL2 và quay về sprite 2D nếu máy yếu. Toàn bộ mã game chỉ nạp trên route `/game/`; các trang đọc không tăng một byte nào. PWA/offline để sau beta (dữ liệu nhỏ, cache được dễ).

### Hợp đồng dữ liệu (tóm tắt)

- Lúc build, một endpoint tĩnh `src/pages/game/data.json.ts` đọc `getCollection('da' | 'nhom' | 'mo' | 'noiXuatHien' | 'thuatNgu')` và xuất `/game/data.json`.
- Mỗi đá: `slug`, `ten`, `tenEn`, `nhom`, `mau`, `kieu`, `mauSac`, `thongSo` (chuỗi gốc + `min`/`max` đã phân tích), `dangHuong` (suy từ `heTinhThe`), `deNham`, `xuLy`, `mo`, `noiXuatHien`, `nguon`, `choiDuoc` theo từng dụng cụ. **Không** có `tinNguong`.
- Có `phienBan` (schema, tăng khi đổi cấu trúc) và `taoLuc`; game từ chối dữ liệu khác phiên bản lớn và báo lỗi thân thiện.

Chi tiết trường, ví dụ JSON và quy tắc phân tích: [du-lieu-game.md](./du-lieu-game.md).

## 4. Hình ảnh và âm thanh

### Quy trình 2D

1. Dùng prompt đã khoá: khung 3:2, lưới 3×2, nền `#13212a`, lề 12%, góc 3/4, viền có màu (không đen), một nguồn sáng trên-trái, đọc rõ ở 48 px, màu và kiểu cắt đúng khoa học, không chữ.
2. Mỗi tấm 6 ô = 6 đá. Sắp theo thứ tự slug để dễ tra.
3. Tách nền, xuất **PNG trong suốt** gốc 512 px, rồi WebP 96/192 px (1x/2x).
4. Đặt tên: `public/game/sprite/<slug>-<kich-thuoc>.webp`, ví dụ `hong-ngoc-192.webp`; nguồn gốc lưu `art/game/<slug>-goc.png` (đề xuất thư mục, ngoài `public/`).
5. Kiểm: so màu với `mau` của bài (sai lệch lớn thì vẽ lại), xem ở 48 px trên nền sáng `#edf0ee` và nền tối. Chưa có ảnh thì game dùng `GemSprite` làm dự phòng, nên không đá nào bị thiếu hình.

### Quy trình 3D

Tấm tham chiếu (3/4, trên, cạnh, đáy, cận cảnh hiệu ứng quang học, kiểm 48 px) → dựng mô hình (Blender) → glTF/GLB nén Draco hoặc Meshopt, ảnh KTX2.
Mục tiêu đề xuất: đá giác ≤ 3.000 tam giác, cabochon ≤ 1.500; ảnh ≤ 1024² (thường không cần texture màu, vì màu lấy từ `mau`); ≤ 300 KB mỗi GLB. Hiệu ứng mắt hổ (`mat-meo`), sao (`sao`), ánh trăng (`anh-trang`), opal (`opal`) làm bằng shader hoặc normal map, xem lại với bài `hieu-ung-quang-hoc`.

### Âm thanh

Năm tiếng ngắn: chạm dụng cụ, kết quả, loại nghi vấn, đúng, sai. Mặc định **tắt**, có nút bật. Không nhạc nền ở MVP.

Đã làm ở V14 (`src/game/am-thanh.ts`): 10 tiếng Web Audio tự tổng hợp, tắt mặc định, công tắc "Âm thanh dụng cụ" trên bàn. Không tiếng nào đổi theo dữ liệu ẩn, và đoán sai không có tiếng. Chưa có nhạc nền.

### Bản quyền

Chỉ dùng tài sản tự làm hoặc có giấy phép rõ (CC0, CC BY có ghi công). Gemcrust và mọi game khác chỉ để tham khảo phong cách, **không** tải hay vẽ lại tài sản của họ. Ảnh thư viện (`thuVien`) là của chủ dự án nên dùng được. Lưu nguồn gốc từng tài sản trong một bảng `art/game/NGUON.md` (đề xuất).

## 5. Đề xuất trường Keystatic (chưa làm)

Mọi trường đều tuỳ chọn, để trống thì game tự tính. Đổi ở `keystatic.config.ts` phải sửa cả `src/content.config.ts`.

| Trường (trong `da`) | Kiểu | Dùng để | Ghi chú |
|---|---|---|---|
| `thongSo.luongChiet` | chữ | Khúc xạ kế hiện lưỡng chiết | Hiện chỉ có trong văn bản, vd. hồng ngọc 0,008–0,010 |
| `thongSo.daSac` | chọn: không / yếu / rõ / mạnh + chữ mô tả hai màu | Kính lưỡng sắc | Bắt buộc có `nguon` |
| `thongSo.dangHuong` | chọn: đẳng hướng / đơn trục / lưỡng trục / tập hợp | Kính phân cực | Mặc định suy từ `heTinhThe`; cần ghi đè cho đá tập hợp (`mat-ho`, `howlite`, `ngoc-lam`) |
| `deNham[].da` | quan hệ tới `da` (tuỳ chọn) | Nối nghi vấn với trang đá thật | Hiện `deNham[].ten` là chữ tự do |
| `deNham[].loai` | chọn: tự nhiên / tổng hợp / giả / xử lý | Cấp 4 | |
| `baoThe` | danh sách { mã ảnh thư viện, mô tả, `nguon` } | Ca nhìn bao thể | Dùng ảnh loại `bao-the` |
| `game.doKho` | số 1–4 | Ghi đè độ khó | |
| `game.goiY` | chữ | Gợi ý tốn điểm | |
| `game.an` | bật/tắt | Tạm bỏ đá khỏi game | |

## 6. Mốc, rủi ro, câu hỏi

| Mốc | Phạm vi | Tiêu chí chấp nhận |
|---|---|---|
| **Nguyên mẫu** (1–2 tuần) | `/game/data.json` + một trang thử, 3 dụng cụ (kính lúp/độ cứng, khúc xạ kế, chất lỏng nặng), sprite `GemSprite` | 15/16 đá có ít nhất một dụng cụ chơi được; ca hồng ngọc/garnet/spinel chạy đúng; thêm một đá giả trong Keystatic local thì đá đó xuất hiện sau khi build lại, không sửa code |
| **MVP** (4–6 tuần) | 3 cấp đầu, kính phân cực, Sổ tay, phản hồi trích `cachPhanBiet`, lưu tiến độ | Chơi trọn bằng bàn phím và cảm ứng; không ca nào chỉ phân biệt bằng màu (có test tự động); JS route game ≤ 80 KB gzip; Lighthouse Accessibility ≥ 95; các trang đọc không đổi kích thước bundle |
| **Beta** | Cấp 4 (khi có trường `daSac`, `baoThe`), atlas sprite vẽ theo prompt, khung xem 3D tuỳ chọn, chế độ bản đồ | Ít nhất 10 người chơi thử thuộc ba nhóm đọc; ≥ 70% gọi đúng tên một đá họ chưa biết sau 1 ca; 3D đạt 30 fps trên một máy Android tầm trung đã chọn, có dự phòng 2D |

**Rủi ro**
- Dữ liệu chữ tự do phân tích sai và đưa ra con số sai. Giảm bằng cách luôn hiển thị chuỗi gốc và test bộ phân tích bằng mọi giá trị hiện có.
- Kho 16 đá còn nhỏ, có cặp trùng hết thông số, dễ lặp. Cần thêm đá và trường `daSac`/`baoThe`.
- 3D đẹp nhưng sai khoa học (khúc xạ, tán sắc). Quy tắc: không số liệu nguồn thì không mô phỏng, chỉ minh hoạ có ghi chú.
- Designer phải chờ code mỗi khi muốn đổi game. Giảm bằng cách để mọi nội dung game nằm trong Keystatic.

**Câu hỏi cho chủ dự án**
1. Đồng ý MVP là "Phòng kiểm định", bản đồ và chế tác để sau?
2. Đặt game ở `/game/` hay tên Việt (`/phong-kiem-dinh/`)? Có hiện trên menu chính ngay từ MVP không?
3. Có muốn thêm các trường ở mục 5 vào Keystatic không, và ai nhập `daSac`/`luongChiet` có nguồn cho 16 đá?
4. Hai cặp chỉ khác màu (aquamarine/ngọc lục bảo, thạch anh tím/vàng): chấm ở cấp nhóm, hay không bao giờ xếp chung ca?
5. Có vẽ atlas sprite theo prompt cho cả 16 đá trước beta không, hay giữ `GemSprite`?
6. 3D có phải mục tiêu bắt buộc, hay chỉ là "có thì tốt"?
7. Có cần thống kê ẩn danh (ví dụ Vercel Analytics) để đo tỷ lệ đúng không?

## 7. Sprint đầu tiên (giao kỹ thuật)

- [ ] Viết `src/game/phan-tich.ts`: đổi chuỗi `thongSo` thành `{ goc, min, max }`; test với **mọi** giá trị trong 16 file `src/content/da/*.mdoc` (gồm `4,00 (±0,05)`, `2,15 (+0,08/−0,90)`, `1,714–1,888 (cả nhóm)`, ô trống của `mat-ho`).
- [ ] Viết `src/pages/game/data.json.ts` (prerender) theo [du-lieu-game.md](./du-lieu-game.md); loại `tinNguong`; in cảnh báo, không làm hỏng build.
- [ ] Hàm sinh ca: chọn đáp án + nghi vấn, áp quy tắc "khác ít nhất một tính chất không phải màu"; test riêng cho cặp aquamarine/ngọc lục bảo.
- [ ] Đưa phần vẽ của `GemSprite.astro` thành hàm TS dùng chung cho cả trang Astro và React island (không đổi hình trang `/icon`).
- [ ] Trang `src/pages/game/index.astro` + island React (`client:visible`): 1 ca, 3 dụng cụ, phản hồi trích `cachPhanBiet`, link về `/da/<slug>`.
- [ ] Bàn phím, `aria-live`, nút 44 px, `prefers-reduced-motion`.
- [ ] Đo kích thước bundle route `/game/` và xác nhận các trang khác không đổi.
- [ ] Demo cho chủ dự án: thêm một đá thử trong Keystatic local, build, đá đó xuất hiện trong game.
