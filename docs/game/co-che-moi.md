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

Theo chủ dự án, tài liệu này không ghi nguồn tra cứu; khi cần dữ liệu khoa học, đọc từ bài trên site.
