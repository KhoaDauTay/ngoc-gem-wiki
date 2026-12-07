# Cơ chế mới cho Phòng kiểm định (sau V15)

Tài liệu nội bộ, tổng hợp 3 hướng: dụng cụ lab thật, cơ chế từ game suy luận/kiểm tra, cơ chế học và ghi nhớ. Đọc cùng `thiet-ke-game.md`, `../phien-ban/v15-chot.md`.

## 0. Luật áp cho mọi cơ chế
- **Không tự giải**: game không gạch, không loại, không tô khớp nghi vấn trước khi đóng dấu. Dụng cụ chỉ trả hình hoặc số; sổ ghi `Dụng cụ: kết quả` (≤ 10 chữ).
- **Chữ cực gọn**: đề ≤ 12 chữ, lời khách ≤ 1 câu, màn kết ≤ 25 chữ (không tính tên đá, số).
- **Không nguồn trong game**: không dòng "Nguồn", không tên sách/lab; chỉ một link sang bài. Giá trị lấy từ bảng bài phải cắt tên nguồn ("(IGS)", "GIA thấy…") khi xuất `giaTriNgan`.
- **Đúng khoa học từ bài**: mọi số, mọi khác biệt sinh từ `thongSo`, bảng "Nhận biết & kiểm định", `deNham`, `xuLy`, `mo`, `noiXuatHien`. Câu rào ("có thể", "tuỳ") → kết quả "tuỳ mẫu", không bao giờ tạo khác biệt dứt khoát. Bài không ghi → dụng cụ báo "bài chưa ghi".
- **Ca nào cũng giải được** bằng dữ liệu (R8, `tachDuoc`).
- Giữ quyết định cũ: mọi dụng cụ mở từ đầu (không khoá), không tiền ảo, không xếp hạng, không hộp quà.

## 1. Bảng xếp hạng

Thang: Học, Vui 1–5 (cao = tốt). Công: S nhỏ, M vừa, L lớn. Rủi ro: khoa học hoặc lộ đáp án.

| # | Cơ chế | Học | Vui | Công | Rủi ro | Bản |
|---|---|---|---|---|---|---|
| 1 | Kết luận kèm căn cứ | 5 | 4 | S | Thấp | V16 |
| 2 | Sổ đối chiếu tự đánh dấu | 5 | 4 | S | Thấp | V16 |
| 3 | Dải số ở màn kết | 5 | 3 | M | Thấp | V16 |
| 4 | Kính quang phổ cầm tay | 5 | 4 | M | Vừa | V16 |
| 5 | Cân thuỷ tĩnh, tự tính | 4 | 4 | M | Thấp | V16 |
| 6 | Ôn ngắt quãng theo đá | 4 | 2 | S | Thấp | V16 |
| 7 | "Thử nhận ra" từ trang đá | 4 | 3 | S | Thấp | V16 |
| 8 | Phiếu kết quả có lỗi | 5 | 5 | M | Vừa | V17 |
| 9 | Ca đối chiếu cặp dễ nhầm | 5 | 4 | M | Vừa | V17 |
| 10 | Kính hiển vi 3 kiểu đèn + nhúng | 5 | 4 | L | Vừa | V17 |
| 11 | Thẻ mẫu + mức thành thạo kênh | 3 | 4 | M | Thấp | V17 |
| 12 | Kính lọc Chelsea | 3 | 3 | S | Vừa | V17 |
| 13 | Lô đá lẫn, chia khay | 4 | 5 | L | Vừa | V18 |
| 14 | Thử thách theo loạt bài | 4 | 3 | M | Thấp | V18 |
| 15 | Hạng thẩm định viên + huy hiệu nhóm | 3 | 4 | S | Thấp | V18 |
| 16 | Phiếu gửi lab chọn phép đo | 4 | 2 | S | Vừa | V18 |
| 17 | Nhân đôi cạnh giác dưới lúp | 4 | 3 | M | Vừa | V18 |
| 18 | Đặt ca cho người khác | 4 | 4 | S | Thấp | V18 |
| 19 | Ca của ngày | 2 | 4 | S | Thấp | V18 |

## 2. Mô tả từng cơ chế

**1. Kết luận kèm căn cứ**
- Bấm tên đá xong, tick 1–2 dòng sổ làm căn cứ.
- Màn kết dùng `lyDoLoai` xét xem căn cứ có loại hết nghi vấn khác không: đúng mà thiếu căn cứ thì "Đúng, chưa đủ căn cứ".
- Dữ liệu: sổ ghi hiện có, `lyDoLoai` (v15-chot 1.3). Chống đoán mò mạnh nhất.

**2. Sổ đối chiếu tự đánh dấu**
- Bảng nghi vấn × kênh đã đo; người chơi tự bấm ô ✕ / ? / ✓. Game im tới lúc chốt.
- Màn kết đặt bảng người chơi cạnh bảng thật: "Gạch đúng 3/4"; ✕ trên chính đáp án hiện là lỗi lập luận.
- Dữ liệu: `thongSo`, bảng số tham chiếu (chỉ cột đã đo). Tuỳ chọn, không bắt buộc dùng.

**3. Dải số ở màn kết**
- Sau đóng dấu: trục chiết suất 1,40–1,81 và trục tỷ trọng có 5 mốc chất lỏng; mỗi nghi vấn một vạch `min–max`, số đo là đường dọc.
- Vạch không chứa số đo mờ + gạch chéo (không dựa riêng vào màu). Kênh chưa đo không vẽ. Có bảng ẩn cho trình đọc màn hình.
- Dữ liệu: `du-lieu.json`. Kiểm: không số nào ngoài dữ liệu; vừa màn 375×667.

**4. Kính quang phổ cầm tay**
- Đá đặt trên chùm đèn xuyên; người chơi xoay núm khe cho vạch nét, kéo đá lệch chùm thì phổ tối. Thị kính vẽ dải 400–700 nm, không in số.
- Sổ: `Quang phổ: vạch kép vùng đỏ` / `dải lam, tắt tím` / `không đặc trưng`. Đá nhạt vạch mờ.
- Dữ liệu: hàng "Kính quang phổ" ở 30 bài; parser `quangPhoTuBai` lấy số nm, đánh `rao` cho câu rào. Tách ruby – garnet đỏ mà khúc xạ kế không tách.

**5. Cân thuỷ tĩnh, người chơi tự tính**
- Đặt đá lên đĩa (số khô), dùng nhíp thả vào giỏ ngập nước (số ướt). Sổ chỉ ghi hai số; bấm "Tính" mới thêm `Tỷ trọng: 3,77`.
- Lỗi thao tác dạy được: giỏ chạm thành cốc, bọt khí bám đá. Khối lượng sinh từ SG nằm trong khoảng của bài.
- Dữ liệu: `thongSo.tyTrong` 107/107. Rất hợp luật không tự giải.

**6. Ôn ngắt quãng theo đá**
- Hộp Leitner `ngoc-pkd-on`, khoảng 0/1/3/7/21/60 ngày; sai thì về hộp 1.
- Ca trực 5 mẫu có tối đa 2 mẫu đến hạn, không báo mẫu nào là mẫu ôn. Trang chọn chế độ có dòng `Đến hạn ôn: 3 đá`.
- Dữ liệu: `luu.ts` hiện có. Kiểm bằng mô phỏng trong `scripts/game/`.

**7. "Thử nhận ra" từ trang đá**
- Link mới ở trang đá: ca có tính điểm, đáp án là đá đó hoặc một đá trong `daDeNham` (50/50), nghi vấn có cả hai.
- Màn kết link neo thẳng vào mục "Nhận biết & kiểm định".
- Dữ liệu: `daDeNham`, `lien-ket-url.ts` thêm `?gan=`.

**8. Phiếu kết quả có lỗi** (chế độ mới, 2D)
- Phiếu 5–6 dòng (tên, chiết suất, lưỡng chiết, tỷ trọng, phân cực, UV) có 1–2 dòng sai; người chơi chạm dòng sai.
- Lỗi sinh từ dữ liệu: số của đá trong `deNham`; lỗi nội tại (lập phương mà có lưỡng chiết, ghi số khi chiết suất > 1,81, đẳng hướng mà đa sắc); UV trái bài (22 đá đã xếp lớp).
- Dạy tính nhất quán giữa các tính chất. Không dùng tên/logo lab thật. Rủi ro: lỗi quá lộ → chỉ lấy cặp dễ nhầm hoặc lỗi logic.

**9. Ca đối chiếu cặp dễ nhầm**
- 2–3 mẫu cùng màu trên bàn, 2–3 thẻ tên; đo từng mẫu rồi gán tên. Phản hồi bằng dải số (3) cho cả cặp.
- Cặp sinh lúc build từ `daDeNham` + cùng nhóm màu, **bắt buộc** qua `tachDuoc`.
- Bộ ba đỏ: garnet trong bài hồng ngọc chỉ có khoảng "cả nhóm" → nếu spinel nằm trong khoảng đó thì chỉ ra cặp ruby–spinel, ruby–garnet; không bịa số loài garnet. Mục tiêu ≥ 15 cặp, báo cáo cặp bị loại.

**10. Kính hiển vi 3 kiểu đèn + nhúng**
- Thay kính lúp ở bước soi lại: công tắc đèn sáng / tối / xiên và cốc nhúng. Mỗi kiểu đèn chỉ lộ vài dấu hiệu: vân cong ở trường sáng + nhúng; loé màu ở vết nứt lấp chì khi xoay đúng góc dưới đèn xiên; bao thể sáng ở trường tối.
- Sổ: `Hiển vi, trường sáng: vân cong`. Gộp luôn "soi vân tăng trưởng".
- Dữ liệu: bài Kiểm định 1, 6, 7; vân cong chỉ cho đá bài có ghi (hồng ngọc, sapphire, spinel). Làm giàu bước nguồn gốc V14.

**11. Thẻ mẫu + mức thành thạo kênh**
- Mặt sau thẻ Sổ mẫu có ô từng kênh; ô chỉ sáng khi người chơi đã tự đo kênh đó trên đá đó, hiện đúng dòng sổ. Đủ ô → viền kép nhãn bảo tàng. Kênh bài chưa ghi = gạch ngang.
- Mức kênh 0–3 (chấm dưới icon dụng cụ), +1 khi đã đo một kênh quyết định và đóng dấu đúng; chấm sau ca, không gợi ý lúc chơi.
- Dữ liệu: `MauDaQua.soDo`, `toiThieu`. Chỉ số "đo thừa" 10 ca gần nhất.

**12. Kính lọc Chelsea**
- Cầm kính đưa lên mắt, khung hình qua bộ lọc màu; công tắc đèn sợi đốt / huỳnh quang (huỳnh quang phản ứng yếu, đúng như bài ghi).
- Sổ: `Chelsea: hiện đỏ` / `không đỏ` / `tuỳ mẫu`. Không dùng để tách tự nhiên/tổng hợp.
- Dữ liệu: 11 bài; chỉ bật khi ca có ≥ 1 nghi vấn có dữ liệu Chelsea.

**13. Lô đá lẫn, chia khay**
- Gói 6–8 viên cùng màu; chất lỏng nặng thả cả lô một lần, phân cực phải từng viên; kéo viên vào khay theo tên.
- Viên xếp khay không có phép đo dẫn tới thì không tính điểm căn cứ (dùng lại 1).
- Dữ liệu: `mo`. Đã kiểm: Lục Yên hiện nối với hồng ngọc, spinel, sapphire, tourmaline, danburite, **không có garnet** → lô đỏ Lục Yên là ruby + spinel (+ tourmaline nếu màu khớp). Cần 3D nhiều viên.

**14. Thử thách theo loạt bài**
- Loạt Kiểm định: 6 chặng, mỗi chặng ca giải được chỉ bằng một dụng cụ (`TuyChonCa.cho`); qua chặng khi đúng 3 ca liên tiếp; chặng 7 là nguồn gốc.
- Loạt "Viên đá của…": ca trực chỉ gồm 9 đá của loạt.
- Hộp `LoatBai.astro` thêm một dòng `Thử thách: 2/6`. Chặng sinh < 5 ca riêng → báo lỗi ở script kiểm game.

**15. Hạng thẩm định viên + huy hiệu nhóm**
- Hạng từ số loại đá trong Sổ mẫu và số kết luận đủ căn cứ; lên hạng mở **loại ca** (chấu che, lô đá, phiếu lỗi, nguồn gốc), không khoá dụng cụ; chơi tự do luôn mở hết.
- Huy hiệu nhóm khoáng vật khi mọi đá chơi được của nhóm có hộp ôn ≥ 3. Icon `/icon-da/`, chữ `3/5`, viền kép khi đạt.
- Dữ liệu: `luu.ts`, 13 nhóm, `nhomCha`.

**16. Phiếu gửi lab chọn phép đo**
- Mở rộng dấu "Chưa đủ căn cứ, gửi lab": tick 1 phép (FTIR / Raman / LA-ICP-MS / UV-Vis-NIR).
- Màn kết so với câu trong bài: đúng phép → điểm nhỏ. Không vẽ phổ giả; chỉ hiện số đỉnh nếu bài có ghi.
- Dữ liệu: FTIR 14 bài, Raman 16, LA-ICP-MS 2. Chữ trên phiếu ≤ 6 từ, không tên lab.

**17. Nhân đôi cạnh giác dưới lúp**
- Nhìn xiên qua mặt bàn, đá lưỡng chiết cao thấy cạnh mặt sau nhân đôi, độ lệch theo lưỡng chiết của bài.
- Sổ: `Lúp: cạnh sau nhân đôi`.
- Dữ liệu: 22 bài nhắc. Cần pass hình học cạnh trong `vat-lieu-da.ts`.

**18. Đặt ca cho người khác**
- Chọn đáp án + 3–5 nghi vấn; game kiểm R8 rồi báo "giải được bằng 2 phép đo"; chia sẻ bằng URL hạt giống.
- Ca không giải được bị từ chối, lý do một câu.
- Dữ liệu: `tachDuoc`, `lien-ket-url.ts`.

**19. Ca của ngày**
- Hạt giống = ngày, tính ở trình duyệt, không máy chủ. Chia sẻ lưới ô dụng cụ + đúng/sai, không tên đá.
- Mỗi ngày một link sang một bài Kiểm định.
- Dữ liệu: hạ tầng hạt giống có sẵn.

## 3. Gói phiên bản

**V16 — "Tự suy luận, tự cân đo"** (luật không tự giải là trục)
- 1 Căn cứ, 2 Sổ đối chiếu, 3 Dải số màn kết, 6 Ôn ngắt quãng, 7 "Thử nhận ra".
- Dụng cụ mới: 4 Kính quang phổ, 5 Cân thuỷ tĩnh.
- Kèm việc dữ liệu: đọc hàng "Kính quang phổ"/"Quang phổ", cắt tên nguồn khỏi giá trị ngắn, `MaDungCu` thêm `quang-pho`, `can-thuy-tinh`; `bao-cao-thong-so.mjs` thêm độ phủ kênh mới.
- Ghép với việc đã treo V16: tách `du-lieu.json` theo chế độ, khum/gợn chất lỏng.

**V17 — "Phân biệt và soi sâu"**
- 8 Phiếu kết quả có lỗi, 9 Ca đối chiếu, 10 Kính hiển vi 3 đèn + nhúng, 11 Thẻ mẫu + mức kênh, 12 Chelsea.
- Agent 3D: shader bao thể theo kiểu đèn, vân màu thủ tục, nhúng (giảm Fresnel), hậu kỳ lọc Chelsea.

**V18 — "Nghề và lộ trình"**
- 13 Lô đá lẫn, 14 Thử thách loạt bài, 15 Hạng + huy hiệu, 16 Phiếu gửi lab, 17 Nhân đôi cạnh, 18 Đặt ca, 19 Ca của ngày.
- Gộp các treo V16 cũ còn hợp: danh hiệu (C-5) → 15, nâng độ khó (C-8) → 15, lai lịch theo mỏ (C-4) → 13.

## 4. Để ngỏ (tuỳ chọn, chưa xếp bản)
- **Đối chất lời khai**: kéo dòng sổ vào lời khách để hỏi lại. Chỉ khi có mâu thuẫn thật; dễ thành máy gợi ý → làm sau khi có 1.
- **Phút lab và Ca gấp**: chung một khung điểm thưởng, mặc định tắt, thưởng chỉ khi căn cứ đủ (1). Thay C-7 (đếm lượt).
- **Hiệu chuẩn đầu ca** bằng thạch anh: ≤ 10 giây, bỏ qua được, không gắn số sai số.
- **Tự dựng danh sách nghi vấn**: chỉ cho hạng cao (15).
- **Hồ sơ nối tiếp 3–5 ca**: lai lịch luôn nêu mỏ có ≥ 2 nghi vấn của ca.
- **Phép thử có hậu quả** (vết xước): bài Kiểm định 7 có ghi cạo thử độ cứng để lại vết → khoa học đủ; chỉ cho mẫu thô, chờ agent 3D.
- **Đoán số trước khi đo**: chỉ mẫu ôn, một nút `Đoán trước?`.

## 5. Bị loại và lý do
- **Bút thử nhiệt/điện (kim cương – moissanite)**: chưa có bài moissanite, bài không nói kim cương lam IIb dẫn điện → dễ dạy sai. Chờ bài.
- **Nam châm**: dữ liệu chỉ có hematite/hematine; không có số cho garnet. Chờ bài.
- **Màn phổ FTIR/Raman giả**: sẽ phải bịa đỉnh không có trong bài.
- **Chelsea để tách tự nhiên/tổng hợp**: sai khoa học; chỉ là phép báo sớm.
- **Vân cong như dấu hiệu tổng hợp cho mọi đá**: chỉ dùng cho đá bài có ghi.
- **Định giá, mua bán, tiền ảo, hộp quà**: wiki không có giá có căn cứ; trái luật thiết kế.
- **Gợi ý "nghi vấn còn lại", tự gạch, chế độ tự gạch**: trái luật không tự giải.
- **Khách khai sai nhiều trường**: thành đoán, có thể không giải được.
- **Câu thoại viết tay ngoài bài**: trái luật số liệu từ bài.
- **Mô hình trí nhớ dạng hồi quy**: không có dữ liệu huấn luyện; hộp Leitner đủ.
- **Mở khoá dụng cụ theo bước**: đã bỏ từ V12.
- **Hiện nguồn, tên sách, tên lab trong game**: theo chủ dự án, nguồn chỉ ở bài.

## 6. Cần kiểm trước khi giao việc
- (9) Giá trị chiết suất/tỷ trọng spinel có nằm trong khoảng "cả nhóm" garnet của bài hồng ngọc không.
- (8) Số đá đủ thông số để sinh phiếu hai lỗi: mở rộng `bao-cao-thong-so.mjs`.
- (4) Tỷ lệ câu rào trong 30 hàng quang phổ; cặp nào còn tách được sau khi bỏ hàng `rao`.
- Chung: `grep -rn "Nguồn" src/game src/pages/phong-kiem-dinh` phải rỗng; DOM thẻ nghi vấn không đổi trước đóng dấu (trừ lớp người chơi tự bật).

## 7. Trạng thái sau V15 (2026-12-07)

Chủ dự án chốt sau V15 (`decision.md`, mục 2026-12-04 "đổi hướng"): không tạo thêm quiz ở đâu; mọi dụng cụ ra Xưởng cho tự chơi, không chấm điểm; một lịch sử chung. Mục 1–6 ở trên giữ làm lịch sử, mục này thay phần V17, V18 và "Để ngỏ".

**Phép thử giữ/bỏ** (một câu hỏi cho mỗi dòng): cơ chế có thêm phán đúng/sai, điểm, cửa qua chặng, hạng hay huy hiệu không? Có thì bỏ phần đó. Dòng lẫn hai phần thì tách: giữ phần dụng cụ, bỏ phần chấm.

| # | Cơ chế | Giữ / bỏ | Lý do | Đã có ở đâu | Còn thiếu |
|---|---|---|---|---|---|
| 8 | Phiếu kết quả có lỗi | Bỏ | Chạm dòng sai là câu đố có đáp án | — | — |
| 9 | Ca đối chiếu cặp dễ nhầm | Tách: bỏ gán tên có chấm, giữ đo cặp | Gán thẻ tên rồi chấm là quiz | Bàn đôi `src/xuong/ban-doi.ts`, `src/pages/phong-kiem-dinh/xuong/ban-doi.astro` (phiếu tự bấm "Thấy khác / Không thấy khác", không chấm); "So với…" ở từng dụng cụ, vd. `src/xuong/dung-cu/chat-long.ts` | Đã thêm thử độ cứng, hộp so màu, bút thử kim cương (2026-12-07; bút thử vào khi có trang moissanite, cubic zirconia: cặp có CZ tách bằng bút nhiệt, kim cương / moissanite chỉ tách bằng bút điện với viên moissanite dẫn điện). `NGOAI_BAN_DOI` rỗng |
| 10 | Kính hiển vi 3 kiểu đèn + nhúng | Giữ ở Xưởng; bỏ phần đưa vào ca | Dụng cụ tự soi, không chấm. Ca không có hiển vi theo quyết định 2026-12-07 "tủ dụng cụ phụ" | `src/xuong/dung-cu/hien-vi.ts` (trường tối, trường sáng, chiếu ngang, ngâm đá, lấy nét 3 lớp); `src/3d/da/bao-the.ts` (bao thể dài rõ hơn ở trường sáng, loé màu đổi theo góc xoay và gần mất ở trường sáng); `src/3d/da/lop-bao-the.ts` | Chiếu ngang ở 3D đang đi chung đường trường tối (`TruongSang` chỉ `'sang' \| 'toi'`, chiếu ngang chỉ tăng độ hiện, chưa gọi `datHuongDen` có sẵn): bọt khí, loé màu chưa nổi riêng ở chiếu ngang. Kế hoạch K2 |
| 11 | Thẻ mẫu + mức thành thạo kênh | Tách: bỏ mức kênh 0–3, giữ thẻ ghi phép đo tự làm | Mức thành thạo là chấm điểm | Hồ sơ mẫu vật `src/xuong/ho-so.ts`, `src/pages/phong-kiem-dinh/ho-so.astro` (ghi câu kết quả dụng cụ, cột "Bài ghi" đặt cạnh, không so); Lịch sử chung `/lich-su/` (`src/game/luu.ts`) | Hồ sơ cho mẫu của ca kiểm định: agent khác đang làm |
| 12 | Kính lọc Chelsea | Giữ | Dụng cụ, không chấm | `src/xuong/dung-cu/chelsea.ts` (đèn sợi đốt, đèn huỳnh quang trong "Thử làm sai"), `src/xuong/doc-quang.ts`; tủ phụ của ca `src/game/ban-ui/tu-phu-thuan.ts` | Ít bài có dữ liệu: việc nội dung, không phải code |
| 13 | Lô đá lẫn, chia khay | Tách: bỏ chia khay có tính điểm, giữ "nhiều viên một lọ" | Kéo viên vào khay đúng tên rồi chấm là quiz | Bàn phân loại `src/xuong/phan-loai.ts` (khay theo nguồn gốc của một đá, không chấm); chất lỏng nặng thả hai viên cùng lúc (`chat-long.ts`, "So với…") | Thả cả lô ≥ 3 viên của một mỏ vào một lọ, tên hiện rõ. Kế hoạch K3 |
| 14 | Thử thách theo loạt bài | Bỏ | Chặng, qua chặng khi đúng 3 ca | Xưởng đã gắn bước của loạt Kiểm định (`buoc` trong `DANH_MUC`, `src/xuong/hop-dong.ts`) | — |
| 15 | Hạng thẩm định viên + huy hiệu nhóm | Bỏ | Xếp hạng, huy hiệu | Bậc 2 của ca trực có từ v8 (`src/game/luu.ts`), giữ nguyên, không mở rộng | — |
| 16 | Phiếu gửi lab chọn phép đo | Bỏ phần chấm; phần tra cứu để ngỏ | "Đúng phép thì cộng điểm" là quiz | Con dấu "Chưa đủ căn cứ, gửi phòng lab" trong ca (`src/game/ban-tham-dinh.ts`) | Chỉ còn ý tra "bài nói phép lab nào cho thấy gì", cần trường dữ liệu mới. Kế hoạch K4 (ưu tiên thấp) |
| 17 | Nhân đôi cạnh giác dưới lúp | Giữ | Hiện tượng quang học tự quan sát | Bàn thẩm định: `src/3d/ban/dung-cu/kinh-lup.ts` (đường cạnh đáy thứ hai, lệch theo `doTachNhanDoi`). Xưởng: `src/3d/xuong/lup.ts`, `src/3d/xuong/thuan.ts` → `src/3d/da/bao-the.ts` (bản sao lớp bao thể sâu, bậc Cao và Vừa); cạnh giác đáy nhân đôi trong vật liệu đá ở bậc Cao, khúc xạ BVH, khi đứng yên (`src/3d/da/vat-lieu-da.ts`, `src/3d/da/khuc-xa-bvh.ts`, `lechNhanDoiBvh` trong `khuc-xa-gia.ts`). Cờ từ chữ bài: `nhanDoiTuBai` (`src/game/bang-kiem-dinh.ts`, bắt "nhân đôi", "hiện đôi") | Bậc Vừa, Thấp không thấy cạnh nhân đôi (bàn thẩm định có đường vẽ riêng, Xưởng không); kính lúp Xưởng không có câu kết quả. Câu nhân đôi: diopside đang được agent nội dung thêm; tourmaline, kunzite còn cần nguồn. Kế hoạch K1 |
| 18 | Đặt ca cho người khác | Bỏ | Người dùng soạn câu đố cho người khác | Link mở lại một ca theo hạt giống đã có (`urlLamLai`, `src/game/lien-ket-url.ts`) | — |
| 19 | Ca của ngày | Bỏ | Quiz hằng ngày, chia sẻ lưới đúng/sai | — | — |

**Để ngỏ (mục 4)**

| Cơ chế | Giữ / bỏ | Lý do | Đã có ở đâu | Còn thiếu |
|---|---|---|---|---|
| Đối chất lời khai | Bỏ | Thêm vòng hỏi đáp vào ca có chấm, dễ thành máy gợi ý; dựa vào cơ chế 1 đã bỏ | — | — |
| Phút lab, Ca gấp | Bỏ | Điểm thưởng, đồng hồ | — | — |
| Hiệu chuẩn bằng thạch anh | Hoãn, chặn ở nội dung | Không phải quiz, nhưng bài Kiểm định 2 chưa có đoạn kiểm khúc xạ kế bằng đá chuẩn | Đo thạch anh ở khúc xạ kế Xưởng như mọi đá (`src/xuong/dung-cu/khuc-xa-ke.ts`) | Đoạn có nguồn trong bài trước, rồi mới tính một nút "Đá chuẩn" |
| Tự dựng danh sách nghi vấn | Bỏ | Gắn với hạng (15) | — | — |
| Hồ sơ nối tiếp 3–5 ca | Bỏ | Chuỗi ca có chấm | — | — |
| Phép thử có hậu quả (vết xước) | Giữ, đã có | Dụng cụ, không chấm | `src/xuong/dung-cu/do-cung.ts` (chỉ đá thô, "Lau vết", tự khoanh độ cứng) | Bàn đôi chưa có thử độ cứng (agent khác). Que nóng, kim nóng: bài có nhắc ở vài đá hữu cơ và đá tẩm, nhưng chính bài khuyên không tự làm; chưa xếp |
| Đoán số trước khi đo | Bỏ | Đoán rồi so là quiz | — | — |

### Kế hoạch cho phần giữ còn thiếu (giá trị trên công sức, cao trước)

K1, K2 là phần còn thiếu của cơ chế gốc. K3, K4 là biến thể suy ra sau khi bỏ phần chấm của #13, #16, không có trong mô tả gốc: bỏ được mà không mất gì của bản cũ.

**K1. Nhân đôi cạnh giác ở kính lúp Xưởng, mọi bậc** (giá trị cao, công S–M)
- File: `src/3d/xuong/thuan.ts` (hàm thuần tính độ lệch, dùng lại `doTachNhanDoi` và `huongTachNhanDoi`); `src/3d/xuong/lup.ts` (bậc Vừa: đường cạnh đáy thứ hai bằng `THREE.LineSegments` thường khi `ts.nhanDoi`, bậc Cao giữ BVH như hiện nay); `src/xuong/dung-cu/kinh-lup.ts` (câu kết quả "Cạnh sau hiện đôi" khi đã xoay qua góc thấy được; bậc Thấp nói bằng chữ). Không import từ `src/3d/ban/dung-cu/kinh-lup.ts` vào chunk Xưởng (quyết định v8 3D-6: kéo LineMaterial, LineSegments2 theo).
- Dữ liệu: cờ `nhanDoi` (chữ bài) và `luongChiet`. Nội dung: thêm câu có nguồn cho tourmaline, diopside, kunzite thì cờ tự sáng, không đổi code.
- Rủi ro khoa học: chỉ vẽ khi bài ghi, không suy từ số lưỡng chiết; độ lệch là quy ước trình bày, không in số; đá đẳng hướng không bao giờ có đường thứ hai.

**K2. Chiếu ngang riêng ở kính hiển vi** (giá trị vừa, công S)
- File: chủ yếu `src/xuong/dung-cu/hien-vi.ts`: khi chọn chiếu ngang thì gọi `bt.datHuongDen(...)` đã có trong `src/3d/da/bao-the.ts` với hướng đèn từ một bên (hiện hiển vi không gọi, chỉ đổi độ hiện). Chỉ khi cần thêm cường độ loé riêng mới sửa `bao-the.ts` / `lop-bao-the.ts`; hai file này dùng chung với bàn thẩm định nên giữ mặc định cũ để bàn không đổi hình.
- Dữ liệu: bảng chiếu sáng bài Kiểm định 1, mục soi bao thể bài Kiểm định 6; kiểu bao thể suy từ chữ bài như hiện nay.
- Rủi ro khoa học: chỉ làm nổi kiểu bài đã ghi cho đá đó; vân cong vẫn chỉ cho đá bài có ghi.

**K3. Một lọ chất lỏng nặng, cả lô đá của một mỏ** (giá trị vừa, công M–L)
- Cách ít đụng chạm nhất: một tuỳ chọn trong `src/xuong/dung-cu/chat-long.ts` (đang thả tối đa hai viên) và `src/3d/ban/dung-cu/chat-long.ts` (nhiều bản đá), lối vào từ trang mỏ `/mo/<slug>/`. Làm thành dụng cụ riêng thì phải đăng ký ở `src/xuong/hop-dong.ts` (`MaXuong`, `DANH_MUC`), `src/xuong/anh-xa-hang.ts`, `src/xuong/lien-ket-bai.ts`, có thể cả `src/xuong/ho-so.ts`, icon `public/xuong/<ma>.svg`, kiểm ở `src/xuong/hop-dong.test.ts`.
- Dữ liệu: `mo` của từng đá (bản đầy đủ), `thongSo.tyTrong`, `dungCu.chatLong`.
- Rủi ro khoa học: chỉ đá có `mo` ghi (luật NC-4, vd. Lục Yên không có garnet); khoảng tỷ trọng vắt qua mức lọ thì ghi "tuỳ mẫu" như hiện nay; tên hiện rõ, không chấm, không khay.

**K4. Phép lab nâng cao: bài nói gì** (giá trị thấp, công M; làm sau cùng hoặc bỏ)
- File: `src/game/xuat-du-lieu.ts`, `src/game/bang-kiem-dinh.ts` (trường mới đọc câu FTIR, Raman, LA-ICP-MS của bài), một trang hay dụng cụ Xưởng mới (đăng ký như K3).
- Rủi ro khoa học: không vẽ phổ giả (mục 5); cắt tên lab, tên nguồn khỏi câu; bài không ghi thì im.

**Không cài đặt đợt này:** mọi kế hoạch trên đều sửa file có sẵn; một dụng cụ Xưởng mới cũng không chỉ thêm một dòng đăng ký (xem K3), có file đang do agent khác sửa (`src/xuong/ho-so*`).

Theo chủ dự án, tài liệu này không ghi nguồn tra cứu; khi cần dữ liệu khoa học, đọc từ bài trên site.
