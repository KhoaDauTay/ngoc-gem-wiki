# Quy trình một phòng kiểm định đá quý

Ghi chép nghiên cứu (2026-12-04) cho đợt "Xưởng dụng cụ" và bổ sung bài Lab kiểm định. Không phải bài đăng: là tư liệu để viết bài và dựng dụng cụ. Mã nguồn trong ngoặc vuông [N1]… trỏ tới danh sách ở cuối.

Quy ước: chỗ nào ghi **cần nguồn** thì chưa có nguồn đọc được trực tiếp, không đưa vào bài cho tới khi có.

---

## 1. Bức tranh chung

Phòng lab lớn (GIA, SSEF, Gübelin, AGL) trả lời bốn câu hỏi, theo thứ tự:

1. Đây là vật liệu gì (loài, biến thể)?
2. Tự nhiên hay tổng hợp (hoặc đá giả)?
3. Có xử lý phát hiện được không, mức nào?
4. (Chỉ một số loại đá, khi có căn cứ) nguồn gốc địa lý; (một số lab) cấp chất lượng.

Nguyên tắc chung các lab đều nói:

- **Đo cơ bản trước, máy nâng cao sau, và chỉ khi cần.** GIA: không phải viên nào cũng cần thử nghiệm nâng cao; máy nâng cao dùng "có chọn lọc" để bổ trợ phép thử cơ bản [N1][N2].
- **Không làm hỏng mẫu thấy được.** Quy trình của GIA với mẫu khách gửi không được để lại hư hại nhìn thấy [N1]. LA-ICP-MS là ngoại lệ "gần như không phá huỷ": để lại hố khoảng 50 µm ở gờ đai [N1][N3].
- **Ghép nhiều kết quả, không kết luận từ một phép đo.** Nhắc lại ở mọi bài kỹ thuật GIA 2024 (UV-Vis-NIR "hiếm khi tự chẩn đoán", PL "phải đọc cùng phép thử khác") [N4][N6].
- **Gübelin** tự mô tả: kết hợp thử nghiệm ngọc học cổ điển với phổ học, phân tích nguyên tố và chụp ảnh nâng cao để xác định danh tính, tính tự nhiên, xử lý, và khi được thì nước nguồn gốc [N10]. Thế mạnh lịch sử của Gübelin là đọc bao thể (Eduard Gübelin đặt nền móng từ thập niên 1940, theo GIA) [N1].
- **SSEF** (bài trình bày 2014): xác định nguồn gốc dựa trên nguyên tố vết, phổ hấp thụ, Raman cùng quan sát bao thể; máy dùng: EDXRF, Raman, FTIR, UV-Vis-NIR, quang phát quang, rồi LA-ICP-MS và LIBS. SSEF tự ghi rằng hai lab có thể cho hai kết luận nguồn gốc khác nhau với cùng một viên [N11].

---

## 2. Tiếp nhận mẫu

| Việc | Ghi chú | Nguồn |
|---|---|---|
| Nhận mẫu, gán số, tách thông tin khách | GIA: sau khi nhận, thông tin khách hàng được giấu khỏi nhân viên phân tích (không tiếp xúc khách), để báo cáo không thiên lệch | [N1] |
| Cân khối lượng | Ghi tới phần nghìn carat trên báo cáo (vd. mẫu SSEF ghi 1.252 ct) | [N1], [N13] |
| Đo kích thước | GIA dùng thiết bị quang học không tiếp xúc | [N1] |
| Tỷ trọng | GIA đo cho đá rời; cân thuỷ tĩnh khi cần | [N1] |
| Mô tả ngoài | Hình dạng, kiểu cắt, độ trong suốt, màu, chụp ảnh màu | [N12] |
| Phân luồng | Kim cương: sàng lọc (DiamondCheck, dựa trên hồng ngoại: "Pass" loại I / "Refer" loại II và tổng hợp) rồi mới máy nâng cao; đá màu: thử cơ bản rồi nâng cao chọn lọc; ngọc trai: soi bề mặt rồi X-quang | [N1] |

Ví dụ phân luồng GIA nêu: viên có tỷ trọng 3,52 được sàng như kim cương; topaz sẽ trượt ngay ở bước này vì phổ hồng ngoại khác [N1].

Đá gắn trên trang sức: chỉ đo được một phần (không cân thuỷ tĩnh được, khúc xạ kế khó) — đã có trong bài `kiem-dinh-4-ty-trong`. Chi tiết lab xử lý đá gắn thế nào (giới hạn báo cáo, ghi "mounted") **cần nguồn**.

---

## 3. Phép đo cơ bản (ngọc học cổ điển)

GIA liệt kê bộ thử cơ bản của đá màu: khúc xạ kế, kính phân cực, kính lưỡng sắc, kính quang phổ cầm tay, tỷ trọng, phản ứng UV; cộng kính hiển vi [N1][N2]. Thứ tự dưới đây theo bài site (bước 1–7) và Ahline & Rizzo [N1]; thực tế lab không bắt buộc đúng thứ tự.

| # | Phép đo | Mục đích | Ra được gì | Giới hạn | Bài site |
|---|---|---|---|---|---|
| 1 | Quan sát mắt thường | Màu, độ trong, ánh, hiện tượng quang học, mài cắt | Định hướng nghi vấn | Không đủ để định danh | KĐ1 |
| 2 | Kính lúp 10× | Bao thể lớn, vết nứt, dải màu, mòn cạnh, lớp dán | Manh mối tự nhiên / tổng hợp / xử lý / ghép | Trường hẹp; doublet gây viền màu | KĐ1 |
| 3 | Khúc xạ kế (đèn natri ~589 nm, dầu 1,79/1,81) | Chiết suất, lưỡng chiết, đơn/lưỡng trục, dấu quang | Thu hẹp còn vài loài | Không đọc được trên ~1,79–1,81; cabochon chỉ đo điểm; đá gắn khó | KĐ2 |
| 4 | Kính phân cực (+ quả cầu hội tụ) | Đẳng hướng / dị hướng / thể tập hợp; hình giao thoa | Hệ tinh thể sơ bộ, song tinh Brazil ở thạch anh | Đá đục vô nghĩa; căng nội tại (lưỡng chiết dị thường) đánh lừa | KĐ3 |
| 5 | Kính lưỡng sắc | Đa sắc (2 hay 3 màu) | Đơn/lưỡng trục; tách ruby–garnet | Đa sắc yếu khó thấy | KĐ3 |
| 6 | Tỷ trọng (cân thuỷ tĩnh, chất lỏng nặng) | Xác nhận loài | Con số SG; tách topaz/thạch anh vàng | Đá gắn, đá ghép, đá xốp, bọt khí | KĐ4 |
| 7 | Đèn UV (LW 365 nm, SW 254 nm) | Phát quang, lân quang | Cr phát đỏ; chất lấp ngọc lục bảo phát quang dưới LW; sapphire nung có thể phát quang "phấn" dưới SW | Fe dập tắt phát quang; trơ không có nghĩa giả | KĐ5 |
| 8 | Kính quang phổ cầm tay | Vạch hấp thụ trong vùng nhìn thấy | Nguyên tố tạo màu (Cr, Fe, Co…) | Cần luyện; vạch giả do nền | KĐ5 |
| 9 | Kính lọc Chelsea | Sàng nhanh đỏ / không đỏ | Báo động đá màu Co tổng hợp, thuỷ tinh | Không còn là phép thử ngọc lục bảo hợp lệ | KĐ5 |
| 10 | Kính hiển vi ngọc học | Bao thể, vân tăng trưởng, dấu xử lý | Thường là bước quyết định tự nhiên/tổng hợp/xử lý | Phụ thuộc tay nghề người soi | KĐ1, KĐ6 |

Số liệu dẫn kèm:

- GIA dùng kính hiển vi khoảng 50×, với chiếu sáng trường tối, trường sáng, phản xạ, phân cực, sợi quang [N1]. (Bài KĐ1 hiện ghi "10×–90×, khoảng 45× là đủ" theo LibreTexts — không mâu thuẫn, chỉ khác nguồn.)
- UV 365 nm (sóng dài) và 254 nm (sóng ngắn); ví dụ chất lấp ngọc lục bảo phát quang dưới LW, sapphire nung có phát quang dạng "phấn" (chalky) dưới SW [N1].

---

## 4. Phép đo nâng cao

| Phép đo | Đo gì | Ra được gì | Giới hạn | Nguồn |
|---|---|---|---|---|
| **FTIR** (phổ hồng ngoại biến đổi Fourier) | Hấp thụ hồng ngoại do dao động liên kết | Loại kim cương (Ia, Ib, IIa, IIb) theo N và B; gần như mọi kim cương tổng hợp không màu là loại IIa, so với dưới 2% kim cương tự nhiên; corundum nung ~1500 °C hay có đỉnh OH 3309, 3232, 3185 cm⁻¹; đỉnh 3161 cm⁻¹ cho thấy chưa nung nhiệt độ cao; ngọc lục bảo tổng hợp trợ dung không có hấp thụ của nước, thuỷ nhiệt có đỉnh liên quan clo 2400–3100 cm⁻¹; nhựa tẩm ở jadeite, ngọc lam; một số thạch anh tổng hợp | Đá mài giác khó đo truyền qua; máy cầm tay cho phổ kém; vắng đỉnh nung **không** chứng minh chưa nung; nhiễm CO₂, hơi nước, dầu tay | [N5] |
| **UV-Vis-NIR** | Hấp thụ ~200–2500 nm | Nguyên nhân màu; sapphire: dải ~880 nm rõ ở sapphire magma, yếu/vắng ở sapphire biến chất; dải Fe²⁺–Ti⁴⁺ ~580 nm; spinel coban: các đỉnh Co²⁺ 540–622 nm; tourmaline Paraíba (Cu) dải ~697 và ~900 nm, tourmaline Fe ~715 nm; kim cương làm lạnh nitơ lỏng | Hiếm khi tự chẩn đoán xử lý; độ hấp thụ trần ~3; phát quang của mẫu làm méo phổ (CCD); đá lưỡng chiết bị ảnh hưởng hướng | [N4] |
| **Raman** | Tán xạ không đàn hồi, dao động mạng tinh thể | "Vân tay" loài; định danh bao thể; hữu ích với đá thô, thể tập hợp khi chiết suất không tin được; bao thể gợi ý tổng hợp hoặc nguồn gốc; định danh polymorph CaCO₃ ở ngọc trai | Phát quang Cr/Fe ở corundum có thể che đỉnh Raman, phải chọn bước sóng laser | [N1][N6][N7] |
| **Quang phát quang (PL)** | Phát xạ khi kích thích bằng laser | Ruby/sapphire: vạch R của Cr³⁺ 692,8 và 694,2 nm; spinel: đỉnh Cr sắc, vạch ~686 nm → tự nhiên chưa nung; nung hoặc tổng hợp làm đỉnh giãn, lệch; ngọc lục bảo: vị trí R1 ~684 nm giúp tách tổng hợp; kim cương: SiV⁰ 946 nm hay gặp ở CVD, cặp Ni 883/885 nm ở HPHT; tỷ số 637/575 nm > 1 gợi ý xử lý HPHT; ngọc trai: dải porphyrin 620, 650, 680 nm | Chỉ thấy khuyết tật hoạt động quang; kim cương phải đo ở −196 °C, corundum không làm lạnh như vậy được vì dễ vỡ; máy giá hàng trăm nghìn USD | [N6] |
| **EDXRF** | Tia X huỳnh quang của nguyên tố | Thành phần nguyên tố chính, phụ; phát hiện màng phủ, xử lý; dấu hiệu tổng hợp; hỗ trợ nguồn gốc; tách ngọc trai nước mặn/ngọt theo Mn, Sr | **Không thấy nguyên tố nhẹ hơn natri** (nên không thấy berili); kém nhạy hơn LA-ICP-MS; chỉ cần một mặt đánh bóng đại diện | [N1][N3] |
| **LA-ICP-MS** | Laser bốc một lượng rất nhỏ vật liệu vào plasma (tới 10.000 K) rồi khối phổ | Nguyên tố vết tới mức ppb; nguồn gốc (so mẫu đã biết nguồn); tự nhiên/tổng hợp; khuếch tán berili ở sapphire | Để lại hố ~50 µm (thường ở gờ đai, có thể đánh bóng lại mất); phải so với cơ sở dữ liệu mẫu tham chiếu | [N1][N2][N3] |
| **DiamondView** | Ảnh phát quang dưới UV < 225 nm | Cấu trúc tăng trưởng: HPHT lập phương–bát diện (hình chữ thập), CVD dạng sọc; tự nhiên thường vuông/chữ nhật | Có kim cương tự nhiên cho hình giống CVD; có CVD phát quang lam như tự nhiên loại IIa → phải ghép với PL | [N1][N8] |
| **X-quang (RTX), µ-CT** (ngọc trai) | Ảnh cấu trúc trong | Ngọc trai tự nhiên hay nuôi, có nhân hay không | µ-CT: kim loại trong lỗ khoan gây nhiễu | [N1] |

Định nghĩa dùng cho bài: nguyên tố chính > ~1% khối lượng, phụ 0,1–1%, vết < ~0,1% (1000 ppm) [N3].

---

## 5. Câu hỏi nào cần máy nào

Bảng ghép để dựng luồng "Xưởng dụng cụ" và để viết bài. Lấy từ các nguồn bảng trên; ví dụ cụ thể có nguồn ở mục 4.

| Câu hỏi | Dụng cụ cơ bản trả lời được khi | Phải lên máy nâng cao khi |
|---|---|---|
| Loài gì | Chiết suất + tỷ trọng + quang tính khớp một loài | Chiết suất ngoài thang; đá thô, thể tập hợp, đá gắn → Raman |
| Tự nhiên hay tổng hợp | Bao thể / vân tăng trưởng rõ | Đá sạch; ngọc lục bảo, alexandrite → FTIR; kim cương → FTIR, PL, DiamondView |
| Giả / ghép | Chiết suất, tỷ trọng sai loài; lớp dán | Hiếm khi cần |
| Xử lý | Loé màu ở vết lấp, bọt dẹt, thuốc nhuộm tụ | Nung corundum (FTIR, PL ở spinel), tẩm nhựa (FTIR), khuếch tán Be (LA-ICP-MS), màng phủ (EDXRF), kim cương HPHT (PL) |
| Nguồn gốc | Không | Bao thể + UV-Vis-NIR + nguyên tố vết (EDXRF, LA-ICP-MS), so cơ sở dữ liệu; vẫn là ý kiến chuyên môn |

Giới hạn cần ghi rõ trong bài (đã có một phần ở KĐ7): nung thạch anh, chiếu xạ phần lớn loại đá — thường không phát hiện được (nguồn bài KĐ7: McClure & Smith 2000; Smith & McClure 2002).

---

## 6. Báo cáo (chứng thư) ghi những gì

### GIA, đá màu [N12]

| Mục | Báo cáo định danh | Báo cáo định danh + nguồn gốc |
|---|---|---|
| Khối lượng, kích thước, hình dạng, kiểu cắt | Có | Có |
| Độ trong suốt, màu (mô tả, **không** chấm cấp) | Có | Có |
| Kết luận định danh | Có | Có |
| Xử lý (đã thử) | Có | Có |
| Ảnh màu | Có | Có |
| Nguồn gốc địa lý | — | Chỉ alexandrite, demantoid, ngọc lục bảo, jade, opal, tourmaline Paraíba, peridot, spinel đỏ, ruby, sapphire; và chỉ "nếu xác định được" |

### AGL, Prestige Report [N14]

Ba tầng: (1) định danh và xử lý — tách "xử lý tiêu chuẩn" với "xử lý bổ sung", **mức** xử lý bằng chữ (insignificant, minor, moderate…), tên chất lấp, **chỉ số ổn định** của xử lý khi đeo; (2) thêm nguồn gốc (không áp cho mọi loại đá); (3) thêm cấp màu, độ sạch, giác cắt và đánh giá tổng (TQIR). Đây là chỗ khác GIA: AGL có chấm cấp đá màu.

### SSEF [N13]

Theo bản mẫu công khai: số báo cáo, khối lượng (ct), hình dạng và kiểu cắt, kích thước (mm), màu, loài và biến thể viết liền (vd. "EMERALD (variety of natural beryl)"), mục nhận xét (comments) nêu kết luận, ý kiến nguồn gốc; chỉ có giá trị khi có chữ ký gốc và dấu nổi; tra trên hệ thống của SSEF. Chi tiết đầy đủ các mục và phụ lục **cần nguồn** (chưa đọc được trang chính thức SSEF; nguồn [N13] là bản mẫu đăng ở nhà bán đấu giá).

### Gübelin

Có báo cáo nguồn gốc và tài liệu "Gemmological Profile" (bản mẫu trên gubelingemlab.com) [N10]. Danh mục trường cụ thể **cần nguồn**.

### LMHC: chuẩn lời ghi trên báo cáo [N9]

LMHC (Laboratory Manual Harmonisation Committee) lập năm 2001, gồm 7 lab quốc tế lớn ở Mỹ, châu Á, châu Âu, mục đích thống nhất ngôn ngữ báo cáo; không gắn với tổ chức thương mại nào. Trang chính thức không liệt kê tên lab thành viên → danh sách thành viên **cần nguồn**.

Các phiếu thông tin hiện có (tên và bản theo trang LMHC, đọc 2026-12-04):

| Phiếu | Nội dung | Bản |
|---|---|---|
| General | Gemmological Laboratory Reports | v2, 11/2018 |
| IS1 | Corundum có cặn của quá trình nung trong vết nứt lành / hốc | v6, 05/2025 |
| IS2 | Corundum khuếch tán mạng nguyên tố lạ (trừ hydro) | v9, 05/2025 |
| IS3 | Corundum lấp thuỷ tinh vết nứt / hốc | v10, 05/2025 |
| IS4 | Padparadscha | v11, 05/2025 |
| IS5 | Ngọc lục bảo lấp vết nứt | v6, 05/2025 |
| IS6 | Tourmaline Paraíba | v8, 02/2023 |
| IS7 | Corundum: "No indications of heating" và "Indications of heating" | v6, 02/2023 |
| IS8 | Đá chưa xác định được màu có bền không (colour authenticity undetermined) | v6, 01/2023 |
| IS9 | Alexandrite và đá đổi màu khác | v4, 02/2023 |
| IS10 | Hổ phách và copal | v3, 12/2011 |
| IS11 | Jade và khoáng vật liên quan | v5, 05/2025 |
| IS12 | Chất lấp hữu cơ (dầu, nhựa, sáp) | v5, 01/2023 |
| IS13 | Opal hút nước (hydrophane) | v3, 05/2025 |
| IS14 | Spinel coban | v1, 05/2025 |
| IS15 | Tanzanite | v1, 05/2025 |
| IS16 | Thử độ bền màu đá quý | v1, 08/2025 |
| Pearl #1 | Lô nhiều ngọc trai tự nhiên và/hoặc nuôi | v1, 09/2010 |

Lời ghi cụ thể: IS7 dùng hai cụm "No indications of heating" / "Indications of heating" (tên phiếu). Các mức cặn (IS1) và mức lấp thuỷ tinh (IS3, theo trích đoạn: minor / moderate / significant) cùng cách gọi nặng hơn "ruby with glass", "ruby-glass composite" cho trường hợp lấp thuỷ tinh chì nặng (theo bài GIA về ruby–thuỷ tinh [N15]) — **cần đọc nguyên văn bản phiếu mới nhất** trước khi đưa vào bài; bản PDF không đọc được bằng công cụ hiện có.

---

## 7. Phân cấp chất lượng

- **Kim cương**: có thang chuẩn (4C của GIA) — bài `doc-bao-cao-kim-cuong` đã có.
- **Đá màu**: GIA chỉ định danh, không chấm cấp [N12]; AGL có chấm cấp màu, độ sạch, giác cắt, TQIR [N14]. Không có thang đá màu chung cho cả ngành — kết luận này **cần nguồn** phát biểu trực tiếp (hiện chỉ suy từ việc GIA không chấm, AGL có thang riêng).
- Bài `danh-gia-chat-luong-da-mau` đã nói sắc–tông–độ bão hoà, độ sạch theo loài, cách mài, khối lượng; chưa so cách các lab chấm (AGL có, GIA không).

---

## 8. Đối chiếu với bài hiện có: còn thiếu gì

Bài đã đọc: `kiem-dinh-da-quy`, `kiem-dinh-1` … `kiem-dinh-7`, `chung-thu-kiem-dinh-la-gi`, `bay-khi-doc-chung-thu`; liếc mục lục `doc-bao-cao-da-mau`, `doc-bao-cao-kim-cuong`, `danh-gia-chat-luong-da-mau`, `cac-phuong-phap-xu-ly`, `kim-cuong-nhan-tao`.

Đã tốt: bảy bước dụng cụ cơ bản (cách làm, đọc kết quả, lỗi hay gặp), bốn khả năng tự nhiên/tổng hợp/giả/xử lý, cách đọc chứng thư và bẫy.

Còn thiếu:

1. **Tiếp nhận mẫu và luồng trong lab.** Chưa bài nào nói mẫu vào lab thế nào: cân, đo không tiếp xúc, giấu thông tin khách, phân luồng kim cương / đá màu / ngọc trai, sàng lọc kim cương. → Nên thêm vào `kiem-dinh-da-quy` một mục "Một viên đá đi qua phòng lab" hoặc bài mới "Kiểm định 8: Trong phòng lab" (nếu thêm, xếp vào Loạt bài qua Keystatic).
2. **Máy nâng cao chỉ được nhắc một đoạn.** `kiem-dinh-da-quy` mục "Khi nào cần phòng lab hiện đại" chỉ nêu FTIR, Raman, phân tích hoá học chung chung. Thiếu: UV-Vis-NIR, PL, EDXRF (và giới hạn không thấy nguyên tố nhẹ hơn Na), LA-ICP-MS (hố ~50 µm), DiamondView, X-quang ngọc trai; mỗi máy trả lời câu hỏi gì, giới hạn gì. Bảng mục 4 dùng thẳng được.
3. **Ví dụ số cụ thể của máy nâng cao.** Chưa có: đỉnh FTIR 3309/3161 cm⁻¹ ở sapphire, vạch R 692,8/694,2 nm, dải 880 nm sapphire magma, SiV⁰ 946 nm ở CVD. (Có thể vào bài KĐ7 hoặc bài mới.)
4. **Thứ tự và nguyên tắc "cơ bản trước, nâng cao chọn lọc".** Bài KĐ nói bảy bước nhưng không nói lab thật chỉ dùng máy nâng cao khi cần, và vì sao (cỡ đá, độ trong, chi phí).
5. **LMHC.** Không bài nào nhắc LMHC, dù `bay-khi-doc-chung-thu` và `doc-bao-cao-da-mau` nói về lời ghi xử lý. Thiếu: LMHC là gì, vì sao lời ghi "Indications of heating" giống nhau giữa các lab lớn, danh sách phiếu (mục 6).
6. **So sánh báo cáo giữa các lab.** `chung-thu-kiem-dinh-la-gi` chỉ lấy GIA làm ví dụ. Thiếu: AGL có mức xử lý bằng chữ, chỉ số ổn định, chấm cấp đá màu; SSEF ghi loài–biến thể liền nhau, chỉ giá trị với chữ ký gốc. Danh sách 10 loại đá GIA nhận báo cáo nguồn gốc chưa có (bài chỉ ghi "một số loại đá").
7. **Phân loại (tự nhiên / tổng hợp / giả / ghép / xử lý)**: KĐ7 có bảng bốn khả năng, nhưng chưa có mục riêng cho **đá ghép** (đã có bài `da-ghep`, chỉ cần link) và chưa nói lời ghi trên báo cáo cho từng nhóm.
8. **Phân cấp chất lượng đá màu giữa các lab**: xem mục 7.
9. **Ngọc trai**: X-quang, µ-CT, EDXRF Mn/Sr — chưa bài nào; nếu dự án chưa có bài ngọc trai thì để sau.
10. **Đá gắn trên trang sức** trong lab: giới hạn phép đo và lời ghi báo cáo — **cần nguồn**.

---

## 9. Gợi ý cho "Xưởng dụng cụ" (từ góc quy trình)

Chỉ ghi điều quy trình lab gợi ra; thiết kế UI do agent khác.

- Mỗi dụng cụ một trạm, có câu "dụng cụ này trả lời câu hỏi gì" và "khi nào nó im lặng" (giới hạn ở bảng mục 3–4). Link sang bài KĐ tương ứng, không in nguồn.
- Dụng cụ cơ bản mô phỏng được cảm giác thao tác (đã có trong bàn 3D): kính lúp, khúc xạ kế, phân cực, lưỡng sắc, cân thuỷ tĩnh, chất lỏng nặng, UV, kính quang phổ, Chelsea, kính hiển vi với các kiểu chiếu sáng.
- Máy nâng cao không cần thao tác thật; mô phỏng hợp lý là "đặt mẫu → xem phổ/ảnh → đọc dấu hiệu" với dữ liệu có nguồn ở mục 4 (vd. phổ FTIR sapphire có/không đỉnh 3309; PL ruby vạch 692,8/694,2; ảnh DiamondView chữ thập/sọc dạng hình vẽ tự làm). Phổ phải vẽ từ số liệu có nguồn, không vẽ dáng đoán.
- Một trạm "Tiếp nhận" (cân, đo, mô tả) và một trạm "Viết báo cáo" theo trường GIA/AGL/LMHC giúp người dùng thấy báo cáo hình thành từ các phép đo.

---

## 10. Việc còn treo (cần nguồn)

- Danh sách tên 7 lab thành viên LMHC.
- Nguyên văn lời ghi IS1, IS3, IS5, IS7 bản mới nhất (PDF không đọc được).
- Trang các bài G&G Winter 2024: Ahline & Rizzo, Shigley (chưa có số trang); Raman/XRD (Jin & Smith) chỉ biết bắt đầu tr. 518.
- Quy trình và trường báo cáo chính thức của SSEF và Gübelin (trang SSEF trả 404; mới có bản mẫu).
- Cách lab ghi báo cáo cho đá gắn trên trang sức.
- Phát biểu có nguồn "đá màu không có thang phân cấp chung".

---

## Nguồn

- [N1] Ahline N.J., Rizzo J. — Analysis of Gemstones at GIA Laboratories. *Gems & Gemology* 60(4), Winter 2024. gia.edu/gems-gemology/winter-2024-gemstone-analysis. (Trang: cần tra.) Một số ý ở [N1] (giấu thông tin khách, không gây hư hại thấy được, vai trò Eduard Gübelin) lấy qua kết quả tìm kiếm trích trang GIA, chưa đối chiếu đoạn gốc.
- [N2] GIA — Guide: How GIA Analyzes Colored Stones. gia.edu/articles/guide-how-gia-analyzes-colored-stones. (Trang không mở được lúc đọc; nội dung qua trích đoạn tìm kiếm.)
- [N3] Shigley J.E. — Analytical Techniques in Gemology: A Historical Overview. *Gems & Gemology* 60(4), Winter 2024. (Trang: cần tra.)
- [N4] Jin S., Renfro N.D., Palke A.C., Ardon T., Homkrajae A. — Application of UV-Vis-NIR Spectroscopy to Gemology. *Gems & Gemology* 60(4), 2024, tr. 456–473.
- [N5] Breeding C.M., Ahline N. — Infrared Spectroscopy and Its Use in Gemology. *Gems & Gemology* 60(4), 2024, tr. 474–492.
- [N6] Eaton-Magaña S., Jones D.C., Turnier R.B., Breeding C.M. — Shining a Light on Gemstone Properties: An Exploration of Photoluminescence Spectroscopy. *Gems & Gemology* 60(4), 2024, tr. 494–517.
- [N7] Jin S., Smith E.M. — Raman Spectroscopy and X-Ray Diffraction: Phase Identification of Gem Minerals and Other Species. *Gems & Gemology* 60(4), 2024, từ tr. 518. (Chưa đọc thân bài; ý Raman ở bảng lấy từ [N1], [N6].)
- [N8] GIA — Observations on HPHT-Grown Synthetic Diamonds: A Review. *Gems & Gemology* Fall 2017 (hình chữ thập HPHT); Observations on CVD-Grown Synthetic Diamonds: A Review, *G&G* Fall 2016; Lab Notes *G&G* Summer 2023 (kim cương tự nhiên có hình DiamondView giống CVD), Fall 2023 (CVD ít dấu hiệu). Đọc qua trích đoạn tìm kiếm.
- [N9] LMHC — trang chủ và trang Information Sheets, lmhc-gemmology.org (đọc 2026-12-04).
- [N10] Gübelin Gem Lab — Analysis & Publications; Gem Lab, gubelingemlab.com.
- [N11] SSEF — Origin determination of gemstones (bài trình bày, 2014), issuu.com/ssefgemlab.
- [N12] GIA — Compare Colored Stone Reports, gia.edu/gem-lab-colored-stone-report-compare.
- [N13] Bản mẫu báo cáo SSEF đăng trên library.rauantiques.com (Cert_32-0226) — nguồn phụ, cần thay bằng tài liệu SSEF.
- [N14] AGL — The Prestige Report, aglgemlab.com/interiors; The Prestige Report with Grading, aglgemlab.com.
- [N15] GIA — Ruby-Glass Composites (archive.gia.edu/doc/Ruby-Glass-Composites-etc.pdf), qua trích đoạn tìm kiếm.

Số liệu dụng cụ cơ bản (chiết suất, tỷ trọng, cách đo) dùng nguồn đã in ở các bài `kiem-dinh-1`…`7`; không lặp lại ở đây.
