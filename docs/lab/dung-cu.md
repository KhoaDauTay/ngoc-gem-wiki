# Xưởng dụng cụ: danh mục dụng cụ phòng lab (nghiên cứu)

Ghi chép cho "Xưởng dụng cụ": mỗi dụng cụ phòng lab có một trang riêng, người dùng chọn đá bất kỳ, chỉnh mọi núm, xem hiện tượng đổi theo. Chưa phải đặc tả code. Lập ngày 04/12/2026.

## 0. Luật cho Xưởng

- **Không câu hỏi, không chấm điểm, không đồng hồ.** Không có "đáp án", không có nút "kiểm tra". Người dùng nhìn, chỉnh, so.
- **Không giấu tên đá.** Ở Xưởng người dùng tự chọn đá nên tên hiện rõ (khác Ca kiểm định, nơi tên bị che).
- **Chỉ vẽ cái bài ghi.** Mỗi hiện tượng lấy từ bài đá hoặc bài "Kiểm định 1–7". Bài chưa ghi thì sân khấu hiện "Bài chưa ghi … cho đá này" và không vẽ đoán. Cùng luật với bàn thẩm định (`docs/game/thiet-ke-game.md`, V15).
- **Nguồn chỉ ở bài.** Trang Xưởng không in danh sách nguồn; mỗi trang có một link "Đọc bài: Kiểm định n" và link tới trang đá đang chọn. Danh sách nguồn ở mục 5 của tài liệu này là cho người làm, không đưa lên trang.
- **Quy ước trình bày phải ghi rõ.** Màu nền, tốc độ chìm, độ nhoè… không phải số đo thì đặt nhãn nhỏ "minh hoạ" (như đã làm với màu chất lỏng nặng, quyết định 9).
- **Không giả nhãn hiệu.** Không dùng tên hay hình dáng thiết bị thương mại (GIA Gem ID Tester, DiamondDock, GemSet…). Tên chung: "bút thử nhiệt", "hộp đèn so màu".

## 1. Bảng tổng

"Đã có" = đã có trong bàn thẩm định 3D (`src/3d/ban/dung-cu/`, `src/game/ban.ts`).

| # | Dụng cụ | Bài để link | Đã có | Tái dùng |
|---|---|---|---|---|
| 1 | Kính lúp 10× | `kiem-dinh-1-kinh-lup-va-quan-sat` | Có (`kinh-lup.ts`, đèn bút trường tối/sáng) | Gần như nguyên; thêm núm |
| 2 | Kính hiển vi (trường tối, trường sáng, chiếu xiên, khuếch tán, nhúng) | `kiem-dinh-1`, `kiem-dinh-6-bao-the` | Một phần: trường tối/sáng ở kính lúp (`TruongSang`, `HUONG_DEN_BUT`) | Dùng lớp bao thể; cần mô hình kính hiển vi và chế độ nhúng mới |
| 3 | Khúc xạ kế (đá giác + đo điểm) | `kiem-dinh-2-chiet-suat-khuc-xa-ke` | Có (`khuc-xa-ke.ts`, `vachKhucXa` có cờ `diem`, đèn natri/trắng, kính phân cực ở thị kính) | Gần như nguyên; mở núm cho người dùng |
| 4 | Kính phân cực + quả cầu giao thoa | `kiem-dinh-3-kinh-phan-cuc-va-luong-sac` | Kính có (`phan-cuc.ts`, `datGocTren`); quả cầu chưa | Thêm quả cầu, hình giao thoa |
| 5 | Kính lưỡng sắc | `kiem-dinh-3` | Có (`luong-sac.ts`, `oLuongSac`, `mauTheoHuongNhin`) | Gần như nguyên; thêm chọn hướng nhìn |
| 6 | Chất lỏng nặng | `kiem-dinh-4-ty-trong` | Có (`chat-long.ts`, `chat-long-vat-ly.ts`, `nhip.ts`) | Nguyên; thêm chọn lọ và thả hai đá |
| 7 | Cân thuỷ tĩnh | `kiem-dinh-4` | Chưa (V16 phần C2 mới đặc tả) | Mới; dùng lại đặc tả C2 bỏ phần chấm |
| 8 | Đèn UV sóng dài/ngắn | `kiem-dinh-5-quang-pho-va-uv` | Có (`den-uv.ts`, `phatQuangUv`, `cuongDoUv`, lân quang) | Nguyên; thêm hộp tối và so hai sóng |
| 9 | Kính quang phổ cầm tay | `kiem-dinh-5` | Chưa (V16 phần C1 mới đặc tả) | Mới; cần dữ liệu vạch nm đọc từ bài |
| 10 | Kính lọc Chelsea | `kiem-dinh-5` | Chưa | Mới, đơn giản (2D đủ) |
| 11 | Bút thử nhiệt / thử điện kim cương | `da-mo-phong` (cần thêm đoạn) | Chưa | Mới; **cần thêm nội dung bài trước** |
| 12 | Nguồn sáng (ban ngày / sợi đốt) và hộp so màu | `danh-gia-chat-luong-da-mau`, `hieu-ung-quang-hoc`, trang `alexandrite` | Chưa | Mới; dùng vật liệu đá hiện có, đổi đèn |
| 13 | Cân carat | `carat-kich-thuoc-va-can-nang` | Chưa | Mới, đơn giản |
| 14 | Thước kẹp | `carat-kich-thuoc-va-can-nang` | Chưa | Mới; dùng `hinh.ts` để có kích thước |

Ngoài danh mục được giao, bài có nhắc nhưng chưa xếp: **thử độ cứng** (bài `thang-do-cung-mohs`; bàn cố ý bỏ vì không cào đá đã mài, `ban.ts` `phepDoCua`), **thử chấm mực** cho CZ (bài `da-mo-phong`). Đề xuất: thử độ cứng chỉ làm trên **đá thô và bộ khoáng vật Mohs**, có lời nhắc không làm trên đá đã mài; chấm mực gộp vào trang kính lúp như một "nền" chọn được. Ghi vào `decision.md` khi quyết.

## 2. Khung chung của một trang Xưởng

**Đường dẫn**: `/phong-kiem-dinh/xuong/` (lưới 14 dụng cụ, mỗi ô một hình dụng cụ + một câu nó trả lời) và `/phong-kiem-dinh/xuong/<ma>/?da=<slug>`. Thêm `&da2=<slug>` để so hai đá cạnh nhau. Tham số núm cũng ghi lên URL (vd. `&den=natri&pc=90`) để chia sẻ đúng trạng thái. `<ma>` dùng lại `MaDungCu` của `ban.ts` cho 6 dụng cụ đã có.

**Bố cục một trang** (từ trên xuống, màn hẹp xếp dọc):

1. **Đầu trang**: tên dụng cụ, một câu "Dụng cụ này trả lời: …", link "Đọc bài".
2. **Chọn đá**: ô tìm + lưới icon `GemSprite` (dùng dữ liệu Kho). Lọc "chỉ đá bài có dữ liệu cho dụng cụ này" bật sẵn; tắt đi thì đá thiếu dữ liệu hiện mờ, chọn vẫn được và sân khấu ghi "Bài chưa ghi". Có nút "Thêm đá thứ hai để so".
3. **Sân khấu**: cảnh 3D (bậc Cao/Vừa) hoặc 2D (`canh-2d.ts`, bậc Thấp và khi người dùng chọn). Thị kính (khúc xạ kế, quang phổ, lưỡng sắc) hiện bên phải sân khấu, không che dụng cụ.
4. **Bảng núm**: mọi biến số của dụng cụ (mục 3). Núm là điều khiển HTML thật (`input type=range`, nút bật/tắt), đọc được bằng bàn phím và trình đọc màn hình; kéo trong cảnh 3D chỉ là cách thứ hai.
5. **"Bạn đang thấy"**: một dòng chữ mô tả hiện tượng hiện tại, cập nhật theo núm (`aria-live="polite"`). Ví dụ "Hai vạch: 1,762 và 1,770. Vạch 1,770 di chuyển khi xoay đá." Đây là bản chữ của hình, không phải lời giải.
6. **"Thử làm sai"**: các công tắc tạo đúng lỗi hay gặp mà bài ghi (vd. "Nhỏ quá nhiều dầu", "Để bọt khí bám"). Bật lên thì hiện tượng đổi và dòng "Bạn đang thấy" nói vì sao. Lỗi nào bài không ghi độ lệch thì không sinh số lệch, chỉ hiện dấu hiệu (vd. vạch nhoè, ô cân nhảy) và câu của bài.
7. **Chân trang**: "Đá này trên các dụng cụ khác" (hàng link sang 13 trang còn lại với cùng `?da=`), link trang đá.

**Hình dung được**: mỗi trang có một **sơ đồ đường đi ánh sáng / lực** nhỏ, bật tắt được, vẽ SVG tự làm (vd. khúc xạ kế: tia vào lăng kính, góc tới hạn; phân cực: hai tấm lọc, hướng dao động). Sơ đồ đổi theo núm, đó là chỗ người mới hiểu "vì sao".

**Lịch sử chung**: Xưởng không có kết quả đúng/sai, nhưng vẫn ghi một dòng vào lịch sử chung (`docs/lab/lich-su-chung.md`, do agent khác giữ) kiểu "Xưởng · Khúc xạ kế · hồng ngọc", để người dùng thấy mình đã thử dụng cụ nào với đá nào và mở lại đúng trạng thái từ URL. Không tính điểm.

**Mã dùng chung nên tách khỏi bàn** (chỉ đọc file hiện có; việc tách làm khi đợt 3D đóng): `hieu-ung/cong-thuc.ts` đã là module thuần (vạch khúc xạ, sáng phân cực, ô lưỡng sắc, cường độ UV, quỹ đạo thả) nên Xưởng import thẳng. `dung-cu/*.ts` dựng mô hình từ `NguCanh` + `VatLieuChung`, cần một "sân khấu Xưởng" tối giản cung cấp hai thứ này (đèn, nền, máy quay quỹ đạo) thay cho `ban/index.ts`. Logic `ban.ts` gắn với `Ca` (mẫu ẩn danh, hình thức, nghi vấn); Xưởng chỉ cần `DaGame` + `DungCu` nên đọc thẳng `xuat-du-lieu` qua endpoint dữ liệu game sẵn có.

## 3. Từng dụng cụ

Mỗi mục: **Nguyên lý** (một câu) · **Thao tác** · **Núm → hiện tượng** (cái người dùng phải thấy để hiểu) · **Sai lầm hay gặp** (thành công tắc "Thử làm sai") · **Đá mẫu nên có** · **Trong code** · **Còn thiếu**.

### 3.1. Kính lúp 10×

- **Nguyên lý**: thấu kính phóng 10 lần, chuẩn của ngành kể cả khi phân cấp độ sạch kim cương; khoảng làm việc chừng 2,5 cm [bài Kiểm định 1, nguồn LibreTexts ch.11].
- **Thao tác**: xoay đá, lấy nét (núm hoặc lăn chuột), đổi đèn bút trường tối / trường sáng.
- **Núm → hiện tượng**:
  - *Khoảng cách / lấy nét*: chỉ một lớp sâu rõ nét; bao thể ở lớp khác nhoè. Người dùng hiểu bao thể nằm ở độ sâu khác nhau (lớp bao thể theo độ sâu đã có ở `da/bao-the.ts`).
  - *Góc xoay đá*: bao thể phản quang chỉ loé ở một số góc.
  - *Đèn trường tối / trường sáng*: cùng bao thể, sáng trên nền đen hoặc tối trên nền sáng [bài Kiểm định 1, bảng chiếu sáng].
  - *Kiểu kính: ba thấu kính / hai thấu kính*: kính hai thấu kính thêm viền màu ở mép trường nhìn và lưới ô ly cong ở mép [bài Kiểm định 1: phép thử nhìn giấy kẻ ô milimét]. Viền màu ở đây là minh hoạ.
  - *Độ phóng 10× / 20×*: 20× trường nhìn hẹp, khó lấy nét hơn [bài Kiểm định 1].
- **Thử làm sai**: dùng kính hai thấu kính rồi tưởng viền màu là của đá; bắt đầu bằng 20×; bỏ qua bề mặt (vết mòn cạnh giác) [bài Kiểm định 1, "Lỗi hay gặp"].
- **Đá mẫu**: hồng ngọc (tơ rutil), ngọc lục bảo (bao thể ba pha, "khu vườn"), đá mặt trăng (bao thể "con rết"), peridot Tây Nguyên ("lá sen"), howlite nhuộm (thuốc nhuộm tụ trong vết nứt), thạch anh tím (dải màu góc cạnh) [bài Kiểm định 1]. Thêm moissanite tổng hợp để thấy cạnh giác nhân đôi khi nhìn xiên qua mặt bàn [bài `da-mo-phong`].
- **Trong code**: `kinh-lup.ts` (mô hình, đèn bút), `da/lop-bao-the.ts` (`TruongSang`, `HUONG_DEN_BUT`), `da/bao-the.ts` (`datTruong`), `ban.ts` `kieuBaoThe`, `baoTheHienThi`. Thị kính lấy nét dùng `tap-trung.ts`. Bàn hiện chỉ cho xoay + lấy nét; Xưởng mở thêm núm đèn và kiểu kính.
- **Còn thiếu**: nhân đôi cạnh giác đã có cờ `nhanDoi` trong dữ liệu; cần kiểm cảnh vẽ được với đá ngoài bàn.

### 3.2. Kính hiển vi ngọc học

- **Nguyên lý**: kính hai mắt có zoom khoảng 10×–90×, khoảng 45× đủ cho việc hằng ngày; khác biệt nằm ở cách chiếu sáng [bài Kiểm định 1, nguồn LibreTexts ch.11].
- **Thao tác**: chọn kiểu chiếu sáng, zoom, lấy nét, xoay đá trên kẹp.
- **Núm → hiện tượng** (bảng chiếu sáng của bài Kiểm định 1):
  - *Trường tối*: bao thể sáng trên nền đen.
  - *Trường sáng*: vân tăng trưởng cong, bao thể nổi thấp hiện tối trên nền sáng.
  - *Khuếch tán*: dải màu, phân vùng màu.
  - *Chiếu từ trên xuống*: vết đánh bóng, vết rỗ bề mặt.
  - *Chiếu ngang (đèn bút, sợi quang)*: bọt khí, bao thể nhỏ.
  - *Ánh sáng phân cực*: mặt song tinh, vùng căng, đa sắc.
  - *Tấm chắn đục luồn vào đường sáng* (mẹo của bài): bóng đổ làm bao thể nổi khối, thấy song tinh và vân cong.
  - *Zoom*: trường nhìn hẹp lại, độ sâu rõ nét mỏng lại (minh hoạ).
  - *Nhúng* (bật/tắt): đá ngâm trong chất lỏng có chiết suất gần đá, phản xạ mặt giác giảm nên thấy dải màu bên trong. Dải màu thẳng, góc cạnh gợi ý corundum tự nhiên; dải cong gợi ý tổng hợp. Hughes dùng methylen iodua cho sapphire vàng, đặt kính lọc lam dưới cốc nhúng để thấy dải màu trong đá vàng [Hughes 2005, Lotus Gemology]. Bài "Kiểm định 3" đã nói ngâm nước hoặc dầu em bé giúp dễ tìm loé màu dưới kính phân cực.
- **Thử làm sai**: dùng một kiểu chiếu sáng cho mọi việc (vd. tìm vân cong trong trường tối thì khó thấy); nhúng trong chất lỏng chiết suất xa đá (cạnh giác vẫn chói).
- **Đá mẫu**: hồng ngọc tự nhiên và tổng hợp nung chảy (vân cong, bọt khí) [bài Kiểm định 1, G&G Fall 2014 Lab Notes trang 242–243], sapphire (dải màu), thạch anh tím (song tinh dưới phân cực), ngọc lục bảo.
- **Trong code**: trường tối/sáng có ở lớp bao thể. Chưa có: mô hình kính hiển vi, khuếch tán, chiếu trên, chiếu ngang, chế độ nhúng, vân cong như một kiểu bao thể riêng (đã có `van-cong` trong `KieuBaoThe` của `ban.ts`).
- **Còn thiếu (nguồn)**: chiết suất các chất lỏng nhúng (methylen iodua khoảng 1,74; glycerin, dầu đinh hương…) mới thấy ở trang thứ cấp, **cần nguồn sách** trước khi in số. Bài Kiểm định 1 chưa có mục nhúng: viết thêm (skill `viet-bai-da-quy`) trước khi làm chế độ nhúng.

### 3.3. Khúc xạ kế (đá giác và đo điểm cho cabochon)

- **Nguyên lý**: đá đặt trên bán trụ thuỷ tinh qua lớp chất lỏng tiếp xúc; ranh giới sáng/tối (vạch bóng) trên thang cho chiết suất; thang chia 0,01, ước tới phần nghìn [bài Kiểm định 2, Gemology Project – Refractometer].
- **Thao tác**: nhỏ dầu, đặt đá, đậy nắp, nhìn thị kính, kéo sợi chỉ tới vạch bóng, xoay đá, xoay kính phân cực ở thị kính. Cabochon: chế độ đo điểm, nhích đầu cho hình giọt trượt dọc thang.
- **Núm → hiện tượng**:
  - *Đèn natri / ánh trắng*: natri (khoảng 589 nm) cho vạch sắc; ánh trắng cho vạch nhoè viền màu, hai vạch của đá lưỡng chiết chồng nhau [bài Kiểm định 2]. Mức nhoè trong code là quy ước trình bày (`DO_SAC_NATRI`, `DO_SAC_TRANG`).
  - *Góc xoay đá (0°, 45°, 90°, 135°)*: đẳng hướng một vạch đứng yên; đơn trục một vạch đứng, một vạch đi; lưỡng trục cả hai đi [bài Kiểm định 2].
  - *Góc kính phân cực ở thị kính*: hai vạch thay nhau đậm nhạt (`vachKhucXa`, cos²/sin²).
  - *Chất lỏng tiếp xúc 1,79 / 1,81*: đá chiết suất cao hơn chất lỏng thì không có vạch ("kết quả âm"), chỉ còn vạch chất lỏng gần đầu thang [bài Kiểm định 2]. Dữ liệu ở `dc.khucXaKe.chatLongTiepXuc`.
  - *Đá giác / đo điểm*: đo điểm cho một vạch nhoè, đọc tới phần trăm, không đọc được lưỡng chiết trừ khi rất lớn [bài Kiểm định 2]. Code đã có cờ `diem`.
  - *Hiện bảng tính*: lưỡng chiết = số cao − số thấp; dấu đơn trục = ε − ω (thạch anh +, scapolite −) [bài Kiểm định 2].
- **Thử làm sai**: quá nhiều dầu (bài ghi "số đọc lệch nhẹ", không ghi bao nhiêu: chỉ hiện đá nâng lên và vạch nhoè, không đổi số); nhìn lệch (thị sai, đã có ở `thi-kinh-gl.ts`); đọc nhầm vạch chất lỏng; tưởng đẳng hướng khi vạch thứ hai vượt thang; bán trụ xước (bán trụ chỉ cứng khoảng 6,5 Mohs) [bài Kiểm định 2].
- **Đá mẫu**: thạch anh tím (đơn trục +), scapolite (đơn trục −), topaz và apatite (cùng vùng chiết suất, khác quang tính), peridot (lưỡng chiết lớn), fluorite (đẳng hướng, thấp), garnet đỏ (vượt 1,79), đá mặt trăng / ngọc lam / opal / howlite (đo điểm) [bảng "Số đo của một số đá", bài Kiểm định 2].
- **Trong code**: `khuc-xa-ke.ts` (mô hình, nắp, giọt dầu, núm thang), `hieu-ung/cong-thuc.ts` (`vachKhucXa`, `matCatKhucXa`, `DO_SAC_DIEM`), `ban-ui/thi-kinh.ts` (SVG), `3d/ban/thi-kinh-gl.ts` (WebGL). Xưởng dùng gần nguyên; cần mở núm đèn, chất lỏng, chế độ điểm cho người dùng (bàn hiện tự đặt).
- **Còn thiếu**: sơ đồ góc tới hạn (SVG tự vẽ, không số mới).

### 3.4. Kính phân cực và quả cầu giao thoa

- **Nguyên lý**: hai tấm lọc bắt chéo làm trường tối; đá dị hướng xoay ánh sáng nên sáng tối bốn lần mỗi vòng, đá đẳng hướng giữ tối [bài Kiểm định 3, Gemology Project – Polariscope].
- **Thao tác**: bắt chéo hai tấm, đặt đá, xoay đá một vòng; xoay tấm trên; đặt quả cầu hội tụ trên đá ở vị trí loé màu.
- **Núm → hiện tượng**:
  - *Góc tấm trên*: trường tối nhất khi bắt chéo, sáng đủ khi song song (`sangTruong`, cos²).
  - *Góc xoay đá*: giữ tối (đẳng hướng), sáng tối bốn lần (dị hướng), luôn sáng (thể tập hợp vi tinh như chalcedony) [bài Kiểm định 3]. Đồng hồ "số lần tắt" đã có (`soLanQuaGocTat`).
  - *Phép thử căng*: đặt đá ở vị trí sáng nhất rồi xoay nhanh tấm trên 90°; đá sáng hẳn lên là đẳng hướng bị căng, gần như không đổi là dị hướng thật [bài Kiểm định 3]. Dữ liệu `phanCucDiThuong`.
  - *Quả cầu giao thoa*: đơn trục chữ thập tối cố định và vòng màu đồng tâm; lưỡng trục hai nhánh tối cong hyperbol khi xoay; thạch anh hình "mắt bò"; song tinh Brazil ở thạch anh tím có thể cho hình xoắn bốn nhánh [bài Kiểm định 3].
  - *Ngâm đá (nước / dầu em bé)*: dễ tìm loé màu hơn [bài Kiểm định 3].
- **Thử làm sai**: thử đá đục (viên gạch lát nền cũng giữ tối mà không đẳng hướng); kết luận dị hướng khi đá chỉ bị căng [bài Kiểm định 3].
- **Đá mẫu**: garnet đỏ và spinel đỏ (đẳng hướng, có thể căng) đặt cạnh hồng ngọc; chalcedony; thạch anh tím (mắt bò, song tinh Brazil); topaz (lưỡng trục); một vật đục.
- **Trong code**: `phan-cuc.ts` (`datGocTren`, `MAT_DIA_PC`, vạch khắc), `cong-thuc.ts` (`sangPhanCuc`, `doSangPhanCucDu`, `khoaGocTren`, `nacGocTren`). Chưa có quả cầu và hình giao thoa.
- **Còn thiếu**: hình giao thoa vẽ theo `quangTinhCua()` (đơn/lưỡng trục), không cần số mới. Màu các vòng là minh hoạ. "Mắt bò" chỉ vẽ cho thạch anh (bài ghi), không suy rộng.

### 3.5. Kính lưỡng sắc

- **Nguyên lý**: tinh thể canxit tách ánh sáng ra khỏi đá thành hai ô cạnh nhau để so màu theo hai hướng dao động [bài Kiểm định 3, Gemology Project – Dichroscope].
- **Thao tác**: chiếu đèn trắng mạnh từ sau đá, giữ đá sát đầu kính, xoay kính 180°, lặp lại theo năm hướng (qua mặt bàn, hai lần qua mặt giác trên, hai lần qua gờ) [bài Kiểm định 3].
- **Núm → hiện tượng**:
  - *Góc xoay kính*: hai ô đổi màu cho nhau, đậm nhạt theo góc (`oLuongSac`).
  - *Hướng nhìn qua đá (5 hướng)*: đơn trục tổng cộng hai màu; lưỡng trục ba màu; đẳng hướng hai ô luôn cùng màu [bài Kiểm định 3]. Bàn hiện chưa cho chọn hướng; `mauTheoHuongNhin` và `CAP_BA_MAU` đã sẵn.
  - *Kiểu kính canxit / phân cực*: loại phân cực chỉ hiện một màu mỗi lần, khó thấy khác biệt nhỏ [bài Kiểm định 3].
  - *Bảng "màu đã thấy"*: tự gom các màu người dùng đã thấy qua các hướng (2 hay 3), không kết luận hộ.
- **Thử làm sai**: tin tuyệt đối (thạch anh vàng nung có thể trông như đẳng hướng, zircon loại thấp có thể không đa sắc, peridot lưỡng trục có thể trông như đơn trục) [bài Kiểm định 3].
- **Đá mẫu**: hồng ngọc (đỏ ánh tím / đỏ ánh cam) cạnh garnet đỏ (luôn cùng màu), iolite, ngọc lục bảo, topaz hồng [bài Kiểm định 3].
- **Trong code**: `luong-sac.ts`, `ban.ts` `oLuongSac`, `cong-thuc.ts` `oLuongSac`/`mauTheoHuongNhin`, dữ liệu `kiemDinh.daSacMau` (`mau-da-sac.ts`, chỉ đọc). Bài không ghi màu thì `tuBai: false`: hai ô hiện xám khác độ sáng kèm chữ "Bài chưa ghi màu đa sắc".

### 3.6. Chất lỏng nặng

- **Nguyên lý**: đá nổi khi nhẹ hơn chất lỏng, lơ lửng khi bằng, chìm khi nặng hơn; chìm càng nhanh chênh càng lớn [bài Kiểm định 4, LibreTexts ch.11].
- **Thao tác**: chọn lọ, kẹp đá bằng nhíp, hạ tới mặt chất lỏng rồi thả.
- **Núm → hiện tượng**:
  - *Chọn lọ*: các mức trong bài: bromoform pha toluol 2,65; bromoform 2,88 ở 25 °C; methylen iodua pha toluol 3,05; methylen iodua 3,33; dung dịch Clerici 4,2; natri polytungstat tối đa 3,10; bộ GIA 2,57 / 2,62 / 2,67 / 3,05 / 3,32 [bài Kiểm định 4, nguồn CRC Handbook qua PubChem cho bromoform, IGS cho bộ chất lỏng]. Danh sách lọ lấy từ `dc.chatLong.danhSach`, không gõ lại.
  - *Thả hai đá cùng lúc* (`da2`): thấy topaz chìm, thạch anh vàng nổi trong methylen iodua 3,33; ngọc lục bảo tự nhiên chìm nhanh hơn đá tổng hợp trong chất lỏng 2,65 (thuỷ nhiệt 2,67–2,69; trợ dung 2,65–2,66) [bài Kiểm định 4].
  - *Thanh tỷ trọng*: một trục số có các vạch lọ và khoảng `tyTrong` của đá; đá nằm bên nào thì nổi/chìm. Đây là hình dung chính cho người mới.
  - Tốc độ chìm là quy ước trình bày (`chat-long-vat-ly.ts`), ghi nhãn "minh hoạ"; chỉ giữ thứ tự "chênh lớn chìm nhanh hơn".
- **Thử làm sai**: thả từ trên cao thay vì hạ bằng nhíp; thả đá còn gắn nhẫn (`KIM_LOAI`); đá xốp (opal, ngọc lam) cho khoảng rộng [bài Kiểm định 4]. Không sinh số lệch.
- **Cảnh báo an toàn** in trên trang (từ bài): dung môi độc, dễ cháy; Clerici chỉ trong phòng lab; natri polytungstat không độc.
- **Đá mẫu**: topaz / aquamarine / thạch anh vàng, ngọc lục bảo, peridot, fluorite, opal, CZ (nặng, 5,65–5,95), moissanite (3,22, nổi trong 3,33 còn kim cương chìm) [bài Kiểm định 4, bài `da-mo-phong`].
- **Trong code**: `chat-long.ts` (`tha`, nhãn lọ), `chat-long-vat-ly.ts` (`moPhongTha`, module thuần), `nhip.ts`, `ban.ts` `noiChim`. Dùng nguyên.

### 3.7. Cân thuỷ tĩnh

- **Nguyên lý**: Archimedes: đá nhúng nước bị đẩy lên một lực bằng trọng lượng nước chiếm chỗ; SG = A ÷ (A − W) [bài Kiểm định 4, Gem-A 2020].
- **Thao tác**: đặt đá lên đĩa, đợi số đứng, ghi A; đặt đá vào giỏ ngập nước, ghi W; bấm Tính (theo đặc tả V16 C2, bỏ phần chấm điểm và tách nghi vấn).
- **Núm → hiện tượng**:
  - *Hiện / ẩn phép tính*: công thức điền số thật của lần cân; thấy rằng W nhỏ hơn A, phần chênh chính là "khối lượng nước bị chiếm chỗ".
  - *Hai đá cùng A* (`da2`): cùng khối lượng, đá tỷ trọng thấp cho A − W lớn hơn (thể tích lớn hơn). Nối sang thước kẹp và bài carat.
  - *Loại nước*: nước cất / nước máy chỉ là lời nhắc theo bài (nên dùng nước cất hoặc đun sôi để nguội; một giọt nước rửa chén giảm sức căng bề mặt), không đổi số vì bài không ghi độ lệch.
  - Số A, W sinh như C2: SG trong khoảng `thongSo.tyTrong` của bài, làm tròn hai chữ số, tính lại không ra ngoài khoảng.
- **Thử làm sai**: giỏ chạm thành cốc (số nhảy, không ghi được), bọt khí bám (nút "Gạt bọt"), cân rung, đá gắn nhẫn, đá xốp, đá ghép [bài Kiểm định 4].
- **Đá mẫu**: hồng ngọc 4,00 (±0,05), topaz 3,49–3,57, thạch anh 2,66, opal 2,15 (+0,08/−0,90) để thấy khoảng rộng [bài Kiểm định 4].
- **Trong code**: chưa có. Dùng lại khay, nhíp, vật liệu (`chung.ts` `taoVatLieuRieng`) và hoạt cảnh từ chối kim loại.

### 3.8. Đèn UV sóng dài / sóng ngắn

- **Nguyên lý**: nhiều đá phát quang dưới tia cực tím; UV sóng ngắn khoảng 254 nm, sóng dài khoảng 366 nm; crom gây phát quang đỏ, sắt làm yếu hoặc tắt [bài Kiểm định 5, Gemology Project – Fluorescence].
- **Thao tác**: vào hộp tối, bật sóng dài hoặc ngắn, tắt đèn để xem lân quang.
- **Núm → hiện tượng**:
  - *Sóng dài / ngắn*: cùng đá phát khác nhau theo sóng (hồng ngọc mạnh dưới sóng dài hơn sóng ngắn; howlite vàng nâu dưới sóng ngắn) [bài Kiểm định 5]. `cuongDoUv`, `HE_SO_SONG_KIA`.
  - *Tắt đèn*: lân quang còn lại (một số opal tự nhiên lân quang lục) [bài Kiểm định 5]. `lanQuangSau`, `kiemDinh.lanQuang`; thời gian tắt dần là quy ước trình bày.
  - *Đèn phòng bật / tắt*: phòng sáng thì phát quang yếu khó thấy (minh hoạ lý do dùng hộp tối).
  - *Hai đá cạnh nhau*: hồng ngọc tự nhiên và tổng hợp, nếu bài đá có dữ liệu riêng cho biến thể (`nguonGoc`). Không có thì không vẽ khác nhau.
- **Thử làm sai**: coi đá trơ là đá giả [bài Kiểm định 5]; nhìn không kính bảo hộ (trang in cảnh báo của bài: UV sóng ngắn hại mắt).
- **Đá mẫu**: hồng ngọc, topaz (lam/không màu lục ánh vàng; nâu/hồng vàng cam), howlite, opal, aquamarine Thường Xuân (không phát quang cả hai sóng, G&G 47(1) 2011 trang 42–48) [bài Kiểm định 5].
- **Trong code**: `den-uv.ts` (công tắc, nón sáng), `ban.ts` `phatQuangUv`, `mauUv`, `mauPhatQuang`, `hieu-ung/index.ts` (phát quang). Dùng nguyên.

### 3.9. Kính quang phổ cầm tay

- **Nguyên lý**: trải ánh sáng đi qua đá thành dải cầu vồng; bước sóng bị hấp thụ hiện thành vạch hoặc dải tối [bài Kiểm định 5, Gemology Project – Spectroscope].
- **Thao tác**: đá úp trên nhung đen, đèn chiếu 45° vào đáy, kính 45° phía đối diện (ánh phản xạ); hoặc đèn bút chiếu xuyên từ sau [bài Kiểm định 5].
- **Núm → hiện tượng**:
  - *Góc đèn*: lệch góc thì phổ tối; đúng góc thì sáng (đặc tả V16 C1).
  - *Khe / lấy nét*: vạch rõ hay nhoè.
  - *Loại kính: cách tử / lăng kính*: cách tử trải đều, đỏ rộng hơn; lăng kính lam trải rộng, đỏ dồn lại [bài Kiểm định 5]. Cùng một tập vạch, hai kiểu trục khác nhau: người dùng thấy vì sao vị trí vạch "trông" khác giữa hai kính.
  - *Nền nhung đen / nền phản quang*: nền phản quang thêm vạch giả (minh hoạ, ghi rõ là vạch của nền).
  - *Nguồn tập*: đèn huỳnh quang, màn hình máy tính cho vạch rõ để tập [mẹo của bài Kiểm định 5]. Vị trí vạch đèn huỳnh quang **cần nguồn** trước khi vẽ; chưa có thì chỉ vẽ "vạch sáng" không thang.
- **Thử làm sai**: phản chiếu từ nền; kết luận chỉ từ quang phổ [bài Kiểm định 5].
- **Đá mẫu**: ngọc lục bảo màu crom (bài chỉ mô tả vùng, không có số nm), garnet pyrope hồng (505 nm; 520 và 573 nm rất yếu, G&G 51(4) 2015 trang 348–369), apatite (nhóm vạch 575–595 nm) [bài Kiểm định 5]; thêm các đá mà bài đá có hàng "Kính quang phổ" (luật parser ở V16 C1).
- **Trong code**: chưa có. Đặc tả V16 C1 (thị kính 400–720 nm, ba kiểu nét, parser `quangPhoTuBai`, chỉ đọc phần chắc chắn) dùng được, bỏ phần ghi sổ và tách nghi vấn. Parser đặt ở module riêng chứ không trong `bang-kiem-dinh.ts` (file đang bị khoá).

### 3.10. Kính lọc Chelsea

- **Nguyên lý**: chỉ cho đỏ và lục vàng đi qua [bài Kiểm định 5, LibreTexts ch.11 – Color Filters].
- **Thao tác**: cầm sát mắt, đèn mạnh chiếu đá úp trên nền không phản quang, nhìn ánh phản xạ.
- **Núm → hiện tượng**:
  - *Nhìn qua kính / bỏ kính*: so ngay hai hình.
  - *Đèn sợi đốt / đèn huỳnh quang*: đèn huỳnh quang phát rất ít ánh đỏ nên phản ứng sai [bài Kiểm định 5].
  - Màu qua kính chỉ vẽ cho đá bài ghi phản ứng; còn lại hiện "Bài chưa ghi phản ứng Chelsea".
- **Thử làm sai**: dùng một mình như phép thử ngọc lục bảo (không còn hợp lệ: đá tổng hợp hay đỏ rực hơn, một số đá tự nhiên không đỏ) [bài Kiểm định 5].
- **Đá mẫu**: ngọc lục bảo, spinel tổng hợp lam coban và thuỷ tinh lam (đỏ tươi), opal (không có giá trị chẩn đoán) [bài Kiểm định 5].
- **Trong code**: chưa có. Làm 2D là đủ: ảnh đá qua một bộ lọc màu tính sẵn. Dữ liệu cần: trường/hàng "Kính lọc Chelsea" trong bảng "Nhận biết & kiểm định" của bài đá; hiện chưa có parser.

### 3.11. Bút thử nhiệt / thử điện cho kim cương

- **Nguyên lý**: kim cương dẫn nhiệt rất tốt; đầu dò nóng chạm đá đo tốc độ mất nhiệt. Moissanite tổng hợp dẫn nhiệt gần như kim cương nên đầu dò nhiệt báo nó là "kim cương" [Nassau, McClure, Elen, Shigley, G&G Winter 1997, 33(4) trang 260–275; bài `da-mo-phong`]. Đầu dò điện đo dòng qua đá; kim cương loại IIb (chứa bo) dẫn điện, cả tự nhiên lẫn tổng hợp [GIA, "The Type Classification System of Diamonds", G&G Summer 2009].
- **Thao tác**: chạm đầu bút vuông góc mặt bàn, đọc đèn báo.
- **Núm → hiện tượng**:
  - *Chế độ nhiệt / nhiệt + điện*: với moissanite, chế độ nhiệt báo như kim cương; đó là bài học chính.
  - *Đá đã chọn*: kim cương, CZ, moissanite, YAG, GGG, thuỷ tinh. Thanh "dẫn nhiệt" chỉ ba mức chữ (cao / thấp), **không in số** vì bài chưa có số dẫn nhiệt.
  - *Kim cương lam loại IIb*: chế độ điện báo dẫn điện; trang ghi rõ đây là kim cương, và kim cương lam dẫn điện vẫn cần gửi lab [GIA, G&G Summer 2009].
- **Thử làm sai**: tin một lần bút báo "kim cương"; không chạm đúng mặt đá (chạm kim loại ổ). Nhắc kiểm tra thêm bằng kính lúp: cạnh giác nhân đôi ở moissanite [bài `da-mo-phong`; G&G Winter 1997].
- **Đá mẫu**: kim cương, moissanite tổng hợp, CZ, thuỷ tinh.
- **Trong code**: chưa có.
- **Còn thiếu (chặn)**: site chưa có đoạn bài về bút thử. Cần viết vào `da-mo-phong` hoặc bài Kiểm định 1 (có nguồn G&G 1997 và G&G 2009) trước khi làm. Việc moissanite dẫn điện hay không: mới thấy ở trang người bán và bằng sáng chế, nói phần lớn moissanite dẫn điện nhưng có ngoại lệ; **cần nguồn GIA/G&G**. Chưa có nguồn thì chế độ điện chỉ làm cho kim cương IIb.

### 3.12. Nguồn sáng và hộp so màu

- **Nguyên lý**: màu nhìn thấy phụ thuộc nguồn sáng; đá đổi màu như alexandrite lục đến lục lam dưới ánh ban ngày, đỏ tía dưới đèn sợi đốt [trang đá `alexandrite`; GIA Gem Encyclopedia – Alexandrite]. Đèn sợi đốt có nhiều ánh đỏ hơn ánh mặt trời [GIA, "An Update on Color in Gems, Part 1"].
- **Thao tác**: đặt đá trong hộp nền xám trung tính, chọn nguồn sáng, chọn tư thế đặt đá.
- **Núm → hiện tượng**:
  - *Nguồn sáng: ban ngày / sợi đốt / huỳnh quang*: đá đổi màu đổi rõ, đá thường đổi ít. Màu mỗi nguồn chỉ lấy từ chữ của bài (vd. spinel Việt Nam "lam dưới ánh ban ngày, lam ánh tím dưới đèn sợi đốt", bài `spinel-viet-nam`); bài không ghi thì chỉ đổi tông ánh sáng chung (minh hoạ).
  - *Nền: xám trung tính / trắng / màu*: nền màu làm lệch cảm nhận (minh hoạ).
  - *Tư thế*: đá màu mặt bàn ngửa dưới ánh sáng bầu trời phía bắc; kim cương úp mặt bàn trên nền trắng [bài `danh-gia-chat-luong-da-mau`, LibreTexts 7.11].
  - *Sắc / tông / độ bão hoà*: bảng tra hiện vị trí ước của đá trên lưới tông 2–8 × bão hoà 1–6 (thang theo bài, LibreTexts 7.11). Chỉ là hình dung, không bắt người dùng chọn ô.
- **Không làm**: trò so màu alexandrite (chủ dự án đã bỏ), bộ đá mẫu D–Z để xếp cấp. Hộp so màu ở Xưởng chỉ cho xem, không chấm.
- **Đá mẫu**: alexandrite, spinel Việt Nam đổi màu nhẹ, sapphire, hồng ngọc, kim cương.
- **Trong code**: vật liệu đá (`da/vat-lieu-da.ts`) và môi trường (`nen/moi-truong.ts`) đọc được; cần một bộ đèn có nhiệt độ màu chọn được và tắt môi trường HDR trong hộp. Màu đá dưới từng nguồn sáng là ước lượng hiển thị, phải có nhãn "minh hoạ".
- **Còn thiếu (nguồn)**: nhiệt độ màu của đèn so màu (6500 K…) mới thấy ở trang thứ cấp; **cần nguồn GIA** trước khi in số. Bài GIA "Color Grading D-to-Z Diamonds at the GIA Laboratory" (King và cộng sự, G&G Winter 2008) nên đọc trước.

### 3.13. Cân carat

- **Nguyên lý**: 1 carat = 200 mg = 0,2 g, chia 100 điểm; carat là khối lượng, không phải kích thước [bài `carat-kich-thuoc-va-can-nang`, GIA 4Cs – Carat Weight].
- **Thao tác**: tare về 0, đặt đá, đợi số đứng, đọc.
- **Núm → hiện tượng**:
  - *Đơn vị ct / g / điểm*: cùng một số đổi qua lại.
  - *Làm tròn*: hiện số đủ chữ số, rồi số ghi giấy tờ hai chữ số; GIA chỉ làm tròn lên khi chữ số thứ ba là 9 (1,128 → 1,12; 1,129 → 1,13) [bài carat].
  - *Hai đá cùng 1 ct* (`da2`): hồng ngọc / sapphire khoảng 6,1 mm, thạch anh tím khoảng 7,0 mm đường kính giác tròn ước tính [bảng của bài carat]. Hình hai viên đặt cạnh, đúng tỉ lệ.
  - *Gió / chạm bàn*: số nhảy, chưa đứng thì chưa đọc (minh hoạ, không đổi số cuối).
- **Thử làm sai**: quên tare; đọc khi số chưa đứng; nhầm carat với karat vàng [bài carat].
- **Đá mẫu**: hồng ngọc, kim cương, thạch anh tím, opal (khoảng tỷ trọng rộng).
- **Trong code**: chưa có. Số khối lượng sinh trong khoảng hợp lý, không phải số liệu ngọc học nên không cần nguồn; quy đổi đơn vị theo bài.

### 3.14. Thước kẹp

- **Nguyên lý**: đo dài × rộng × sâu (mm); khối lượng ước ≈ đường kính × đường kính × sâu × tỷ trọng × hệ số theo hình (0,0018 tròn; 0,0020 oval; 0,0026 chữ nhật) [bài carat, IGS – Estimating Gem Weight].
- **Thao tác**: kẹp hai má vào đá theo ba chiều, đọc mm.
- **Núm → hiện tượng**:
  - *Chiều đo*: đường kính gờ đai, chiều sâu từ mặt bàn tới chóp đáy.
  - *Bảng ước khối lượng*: điền số đo, `tyTrong` của đá, hệ số hình → carat ước; nếu cùng trang có cân thì đặt cạnh số cân.
  - *Gờ đai mỏng / dày*: cộng 1–2% (hơi dày) tới 7–10% (cực dày) [bài carat].
  - *Đá đã gắn*: chỉ đo được phần lộ ra, kết quả là ước tính [bài carat].
  - *Kích thước gấp đôi*: khối lượng khoảng tám lần [bài carat]. Thanh trượt "đường kính" kèm số carat đổi theo lập phương.
- **Thử làm sai**: kẹp lệch tâm (số nhỏ hơn đường kính thật), ấn quá mạnh.
- **Đá mẫu**: sapphire / hồng ngọc, kim cương, thạch anh tím, ngọc lục bảo (cùng 1 ct, khác cỡ).
- **Trong code**: hình đá có kích thước ở `da/hinh.ts` (`TI_LE_BRILLIANT`, `giacBrilliant`, `cabochon`); thước kẹp chưa có.

## 4. Dữ liệu và nội dung còn thiếu

Phải có trong bài (kèm nguồn) trước khi dụng cụ vẽ được:

1. **Bút thử nhiệt/điện**: đoạn mới trong `da-mo-phong` hoặc bài Kiểm định 1 (G&G Winter 1997; G&G Summer 2009). Moissanite dẫn điện: cần nguồn GIA.
2. **Nhúng dưới kính hiển vi**: đoạn mới trong bài Kiểm định 1 hoặc 6; chiết suất chất lỏng nhúng cần nguồn sách.
3. **Kính lọc Chelsea, quang phổ trên từng đá**: hàng "Kính lọc Chelsea" / "Kính quang phổ" trong bảng "Nhận biết & kiểm định" của bài đá; parser chung (luật V16 C1).
4. **Nguồn sáng**: màu dưới đèn sợi đốt / ban ngày cho từng đá đổi màu (alexandrite, spinel Việt Nam… chỉ dùng chữ bài).
5. **Đá mô phỏng** (CZ, moissanite, YAG, GGG, thuỷ tinh) đang là bảng trong bài `da-mo-phong`, chưa thành mục chọn được. Đề xuất: collection nhỏ `moPhong` trong Keystatic (tên, chiết suất, tỷ trọng, quang tính, tán sắc, ghi chú) điền từ bảng đó, để Xưởng chọn được như đá.
6. **Đèn so màu**: nhiệt độ màu cần nguồn GIA; chưa có thì không in số.

Không cần thêm số: kính lúp, khúc xạ kế, phân cực (trừ hình giao thoa vẽ theo quang tính), lưỡng sắc, chất lỏng nặng, cân thuỷ tĩnh, đèn UV, cân carat, thước kẹp. Các dụng cụ này đọc được từ dữ liệu game sẵn có (`DaGame.thongSo`, `kiemDinh`, `quangTinh`, `DungCu`).

## 5. Thứ tự làm đề xuất

1. **Sân khấu Xưởng + 6 dụng cụ đã có** (kính lúp, khúc xạ kế, phân cực, lưỡng sắc, chất lỏng nặng, UV): chủ yếu là mở núm và chọn đá tự do. Làm khi đợt hiệu ứng 3D đóng, vì cần đọc file `src/3d/**` đang khoá (có thể phải tách `ban/index.ts` thành phần dùng chung).
2. **Cân carat, thước kẹp, cân thuỷ tĩnh**: 2D hoặc 3D đơn giản, không cần dữ liệu mới.
3. **Kính lọc Chelsea, kính quang phổ, quả cầu giao thoa**: cần parser và hàng bảng trong bài.
4. **Kính hiển vi (gồm nhúng), nguồn sáng/hộp so màu, bút thử**: cần viết thêm bài trước.

## 6. Nguồn đã tra cho tài liệu này

Số liệu ở trên phần lớn lấy từ bài trên site; nguồn sách đầy đủ nằm ở trường `nguon` của bài đó. Nguồn tra thêm lần này:

- Bài trên site: `src/content/chu-de/kiem-dinh-1…5-*.mdoc`, `carat-kich-thuoc-va-can-nang.mdoc`, `danh-gia-chat-luong-da-mau.mdoc`, `da-mo-phong.mdoc`, `spinel-viet-nam.mdoc`, `src/content/da/alexandrite.mdoc`.
- Nassau K., McClure S.F., Elen S., Shigley J.E., "Synthetic Moissanite: A New Diamond Substitute", Gems & Gemology 33(4), 1997, trang 260–275: https://www.gia.edu/gems-gemology/winter-1997-synthetic-moissanite-nassau (đầu dò nhiệt báo moissanite là kim cương; tách bằng cạnh giác nhân đôi; chiết suất 2,648 và 2,691, tán sắc 0,104, độ cứng 9¼, tỷ trọng 3,22).
- Breeding C.M., Shigley J.E., "The 'Type' Classification System of Diamonds and Its Importance in Gemology", Gems & Gemology 45(2), 2009: https://www.gia.edu/dam/migrated-assets/docs/doc1/type-classification-system-of-diamonds-SU09.pdf (kim cương IIb chứa bo, dẫn điện; tác giả và số tập cần đối chiếu lại trên trang G&G trước khi đưa vào bài).
- GIA Gem Encyclopedia – Alexandrite: https://www.gia.edu/alexandrite (lục/lục lam dưới ánh ban ngày hoặc huỳnh quang, đỏ đến đỏ tía dưới đèn sợi đốt).
- GIA, "An Update on Color in Gems. Part 1": https://gia.edu/doc/An-Update-on-Color-in-Gems-Part-1-Introduction-and-Colors-Caused-by-Dispersed-Metal-Ions.pdf (đèn sợi đốt nhiều ánh đỏ hơn ánh mặt trời).
- Hughes R.W., "Identifying Yellow Sapphire: The Blue Filter", Lotus Gemology, 2005: https://www.lotusgemology.com/resources/articles/123-identifying-yellow-sapphire-blue-filter-proletarian-gemology (nhúng methylen iodua để thấy dải màu; thẳng/góc cạnh gợi ý tự nhiên, cong gợi ý tổng hợp; kính lọc lam cho đá vàng).
- Chưa dùng được, chỉ ghi để tra tiếp: King J.M. và cộng sự, "Color Grading D-to-Z Diamonds at the GIA Laboratory", G&G Winter 2008 (https://www.gia.edu/gems-gemology/winter-2008-color-grading-d-to-z-diamonds-king); trang GIA DiamondDock (https://store.gia.edu/products/gia-diamonddock) chỉ ghi "ánh ban ngày chuẩn, nền xám trung tính", không có số K.
- Trang thứ cấp **không dùng làm nguồn** (chỉ gợi ý chỗ cần tìm): skyjems.ca (6500 K, chiết suất chất lỏng nhúng), các bằng sáng chế USPTO về bút thử điện.
