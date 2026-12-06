# Kính lưỡng sắc: hình trong thị kính

Báo cáo nghiên cứu (chỉ đọc code, không sửa). Phạm vi: thị kính kính lưỡng sắc calcite trong Ca kiểm định.
Ngày 06/12/2026.

Chủ dự án chê: "animation hơi kém, khó nhận biết loại đá". Mục tiêu: hai ô trông như ánh sáng thật đi qua đá; đá đa sắc
yếu, rõ và mạnh trông khác nhau thấy rõ; đá không đa sắc thì hai ô giống hệt nhau. Game không đọc hộ kết quả.

## 0. Đã xem những gì

- Bản đang chạy: https://ngoc-gem-wiki.vercel.app/phong-kiem-dinh/ca-kiem-dinh/?dapan=<slug>&thu=1&dc=luong-sac&bac=cao,
  với andalusite, iolite, peridot, spinel. Cửa sổ 1024×768. Đọc màu hai ô từ SVG (`.tk rect`) trước và sau khi kéo xoay.
- Code ở máy (chưa commit, đang có đợt khác sửa): `src/3d/ban/dung-cu/luong-sac.ts`, `src/3d/ban/thi-kinh-gl.ts`
  (`MANH_LS`, `O_LS`, `datLuongSac`), `src/3d/hieu-ung/cong-thuc.ts` (`oLuongSac`, `tuongPhanDaSac`, `CAP_BA_MAU`),
  `src/game/ban-tham-dinh.ts` (`trangThaiThiKinh`, `daSacCa`, `phiLs`, `capLs`, `buongTay`), `src/game/ban.ts`
  (`oLuongSac`), `src/game/mau-da-sac.ts` (`tachMauDaSac`, `mauDuPhong`), `src/game/ban-ui/thi-kinh.ts` (`veLuongSac`).
- Đo ΔE (CIE76, sRGB → Lab) giữa hai ô ở góc chênh lớn nhất, dùng đúng `tachMauDaSac` và `tuongPhanDaSac` của code ở
  máy (script tạm ở scratchpad, không nằm trong repo).

**Bản đang chạy cũ hơn code ở máy.** Bản trên Vercel vẫn là kiểu V15: hai ô SVG tô phẳng, màu = màu thân xoay hue ±28°.
Không có thị kính GL, không có nút "Đổi hướng", không có hệ số theo mức đa sắc. Code ở máy đã thay bằng màu trục đọc từ
bài, `tuongPhanDaSac` và thị kính GL. Vì luật không chạy dev server, phần đánh giá code ở máy dưới đây làm bằng cách đọc
code và tính số, chưa xem trên màn hình.

### Hiện trạng chụp được (bản đang chạy)

| Đá (bài ghi) | Ở 0° | Sau khi kéo xoay ~45–50° | Nhận xét |
|---|---|---|---|
| andalusite ("rất mạnh: hồng nâu và lục vàng") | hai ô cùng màu ô liu `#8e8a3c` | nâu `#8c663a` / lục `#8bc053` | Đúng là có đa sắc, nhưng ở 0° trông y như đá không đa sắc |
| peridot ("yếu: lục và lục vàng") | hai ô `#9ab52f` | vàng đất `#a9832c` / lục neon `#82fe56` | Mức "yếu" mà trông **mạnh hơn** andalusite. Sai nặng nhất |
| iolite ("ba màu, rất mạnh", bài không ghi màu) | hai ô `#5a62aa` | lam `#2f577d` / tím `#a173da` | Màu do hue ±28° tự đặt, không theo bài |
| spinel ("không có") | hai ô `#c2264b` | không đổi | Đúng |

Hình chụp: trong vòng tròn thị kính đen có hai chữ nhật màu phẳng đặt sát nhau, ngăn bằng một vạch tối, chỉ chiếm
khoảng 1/3 đường kính. Không có ánh sáng, không có dấu vết của đá (giác, chỗ sáng chỗ tối). Thị kính che gần hết viên đá
trên bàn. Nhìn giống hai mẫu màu trong phần mềm chỉnh màu, không giống ánh sáng đi qua đá.

## 1. Hiện tượng thật (tóm tắt có nguồn)

- Tinh thể calcite tách ánh sáng ra khỏi đá thành hai tia phân cực vuông góc, hiện thành hai ô cạnh nhau ở thị kính.
  Đá áp sát lỗ vào, chiếu đèn trắng mạnh từ phía sau. Giữ đá yên, xoay kính chậm rồi so màu hai ô. Lặp lại theo
  nhiều hướng: qua mặt bàn, qua giác trên, qua gờ.
  Nguồn: Gemology Project, "Dichroscope" (https://www.gemologyproject.com/wiki/index.php?title=Dichroscope);
  LibreTexts Gemology 11.06 Dichroscope.
- Đá đẳng hướng: hai ô cùng màu theo mọi hướng. Đá đơn trục cho tối đa hai màu, đá lưỡng trục cho tối đa ba màu (cần đổi
  hướng mới thấy đủ ba). (Gemology Project, trang trên.)
- Đá đơn trục nhìn song song trục c chỉ có tia thường, nên hai ô giống nhau. Nhìn vuông góc trục c thì có cả tia thường
  lẫn tia bất thường, đa sắc mạnh nhất.
  Nguồn: GIA, Gems & Gemology Fall 2014, "An introduction to pleochroism in faceted gems"
  (https://www.gia.edu/gems-gemology/fall-2014-introduction-pleochroism-faceted-gems).
- Mức đa sắc theo cách gọi trong sách thực hành: yếu = khác màu chút ít, khó thấy; rõ = khác rõ nhưng vừa phải;
  mạnh = khác màu hiển nhiên (gemmology-dev, "The Dichroscope").
- Mỗi ô nhận một hướng rung của kính. Ánh sáng ra khỏi đá có hai hướng rung riêng, mỗi hướng một màu. Vì vậy ô 1 nhận
  cos²(θ − φ) phần màu O và sin² phần màu E, ô 2 ngược lại. Ở θ = φ hai ô chênh nhiều nhất, ở φ ± 45° hai ô bằng nhau,
  xoay 90° thì hai ô đổi màu cho nhau. Đây là định luật Malus. `oLuongSac` trong `cong-thuc.ts` đã làm đúng như vậy
  trong RGB tuyến tính.

## 2. Đề xuất

### Đ1. Định mức tương phản theo ΔE đích, không nhân hệ số thẳng (ưu tiên 1)

**Hiện tượng thật.** Mức yếu, rõ, mạnh là độ khác màu mà mắt cảm nhận (mục 1).

**Hiện trạng (code ở máy).** `tuongPhanDaSac(cuong) = 0,4 + 0,6·cuong` kéo hai màu trục về trung bình. Nhưng độ khác
màu nhìn thấy chủ yếu do khoảng cách giữa hai mã màu trong từ điển `TU_DIEN`, không do mức độ ghi trong bài. Tính bằng
code ở máy (ΔE76 lớn nhất giữa hai ô):

| Đá | Mức bài ghi | tp | ΔE |
|---|---|---|---|
| andalusite | rất mạnh | 1,00 | 76 |
| kunzite | mạnh | 0,88 | 54 |
| aquamarine | yếu đến vừa | 0,66 | **43** |
| sapphire | (bài không ghi mức) | 1,00 | 40 |
| zircon | yếu | 0,58 | **31** |
| hồng ngọc | mạnh | 0,88 | **29** |
| tanzanite | mạnh | 0,88 | 28 |
| ngọc lục bảo | yếu đến rõ | 0,66 | 25 |
| thạch anh tím | yếu đến vừa | 0,66 | 15 |
| peridot | yếu | 0,58 | 13 |

Zircon "yếu" và aquamarine "yếu đến vừa" khác màu nhiều hơn hồng ngọc "mạnh". Người chơi học được "chênh nhiều = mạnh"
thì sẽ đọc sai. Nguyên nhân: trục "không màu" lấy `#eeeeea`/`#f2f2ee` (gần trắng) đặt cạnh một màu bão hoà.

**Cách làm.**
- `src/3d/hieu-ung/cong-thuc.ts`: thêm hàm thuần `tuongPhanTheoDeltaE(O, E, cuong): number`. Tìm nhị phân tp ∈ [0, 1]
  sao cho ΔE(oo, ee) bằng đích theo mức. Bảng đích là quy ước trình bày, xếp cùng loại với quyết định 8 (không phải số
  đo, không ghi sổ):
  `DE_DICH = { 'rat-yeu': 5, yeu: 8, vua: 16, manh: 28, 'rat-manh': 40 }`. Nội suy theo `cuong` của `CUONG_DO_CHU`.
  Nếu hai màu bài ghi đã khác nhau ít hơn đích thì giữ tp = 1 (không đẩy màu ra xa hơn bài ghi).
  Bài không ghi mức (`cuong == null`) thì giữ tp = 1 như hiện nay.
- Dùng ΔE76 cho gọn. Muốn sát cảm nhận hơn thì dùng ΔE2000, khoảng 40 dòng, cùng file.
- Gọi hàm này thay `tuongPhanDaSac` ở cả 3 chỗ: `daSacCa` và `trangThaiThiKinh` trong `ban-tham-dinh.ts`, và vật liệu
  đá nếu ở đó có dùng. Tính một lần mỗi ca rồi lưu theo ca, không tính mỗi khung.
- Ghi quyết định vào `decision.md` (đợt sửa làm việc này).

**Chi phí.** Chỉ chạy trên CPU, mỗi ca một lần, khoảng 20 vòng lặp. Như nhau ở bậc Cao, Vừa, Thấp.

**Kiểm là xong.** Test đơn vị: với mọi đá có `daSacMau.tuBai`, ΔE ở θ = φ nằm trong ±15% đích của mức bài ghi. Thứ
tự ΔE giữ đúng thứ tự mức: peridot, zircon < ngọc lục bảo < hồng ngọc, tanzanite < andalusite.
`node scripts/game/bao-cao-thong-so.mjs` in thêm cột ΔE.

### Đ2. Đơn trục: một trong ba hướng nhìn là dọc trục c, hai ô giống hệt (ưu tiên 2)

**Hiện tượng thật.** Nhìn dọc trục c chỉ có tia thường, hai ô cùng màu. Nhìn vuông góc thì mạnh nhất (GIA 2014).

**Hiện trạng.** Nút "Đổi hướng 1/3" có ở mọi đá, nhưng với đá hai màu thì `capLs` luôn trả `[0, 1]`. Ba hướng trông y
hệt nhau, nút không có tác dụng gì. Người chơi không thấy được tính chất đơn trục, là điểm phân biệt hồng ngọc,
sapphire, tourmaline với iolite, andalusite, tanzanite.

**Cách làm.**
- `ban-tham-dinh.ts`: thêm hàm `heSoHuong(ca, huong)`. Đá có `quangTinh.loai` là đơn trục (lấy từ `quangTinhCua`, có
  sẵn trong dữ liệu) và hai màu: gán mỗi hướng một góc so với trục c, chọn theo hạt giống ca, ví dụ {90°, 45°, 0°}
  xáo thứ tự. Hệ số E = sin²(góc): hướng vuông góc cho đủ màu, hướng 45° chênh một nửa, hướng dọc trục cho hai ô như
  nhau. Nhân hệ số này vào tp đã tính ở Đ1.
- Đá lưỡng trục hai màu (bài ghi hai màu): giữ như hiện nay. Đá ba màu: giữ `CAP_BA_MAU`.
- Đá có `quangTinh.suy` (bài không ghi, game tự suy): giữ ba hướng như nhau, không tự thêm hiện tượng.
- `buongTay`: chỉ ghi sổ "hai ô khác màu" khi người chơi đã xoay đủ 90° ở một hướng có hệ số > 0. Nếu chỉ xoay ở hướng
  dọc trục thì sổ ghi kết quả đo của hướng đó ("hai ô cùng màu"). Sổ không nói "đổi hướng thử xem" (game không giải
  hộ).

**Chi phí.** CPU, không đáng kể. Như nhau ở 3 bậc.

**Kiểm là xong.** Hồng ngọc ở hướng dọc trục: ΔE giữa hai ô bằng 0 ở mọi góc xoay. Spinel bằng 0 ở cả ba hướng.
Andalusite khác 0 ở cả ba hướng. Test cho `heSoHuong` với từng loại quang tính.

### Đ3. Hai ô to hơn, sát nhau, bỏ vạch tối ở giữa (ưu tiên 2)

**Hiện tượng thật.** Hai ô là hai ảnh của lỗ vào chữ nhật, nằm sát nhau để so màu ngay tại mép chung. So sánh ở mép
chung là cách mắt thấy khác biệt nhỏ dễ nhất. (Gemology Project; LibreTexts 11.06.)

**Hiện trạng.** Mỗi ô 33×38 trên đường kính 100, nằm giữa vòng đen. Có vạch tối 0,6 ở giữa (`veLuongSac` và `MANH_LS`).
Vạch tối tách hai màu ra, nên khác biệt nhỏ (peridot, thạch anh tím) khó thấy hơn.

**Cách làm.**
- `thi-kinh-gl.ts` `O_LS` → `{ x0: 12, xGiua: 50, x1: 88, y0: 27, y1: 73 }`. `thi-kinh.ts` `veLuongSac` dùng chung
  hằng này: export `O_LS` từ một chỗ để SVG và GL khỏi lệch nhau.
- Bỏ vạch chia tối. Thay bằng mép mềm 0,4 đơn vị, pha trộn tuyến tính hai màu ngay tại mép, giống ảnh calcite hơi nhoè.
- Mỗi ô tối dần về mép ngoài (đã có, hệ số 0,3). Giữ vạch ngăn ở chế độ tương phản cao nếu sau này có.
- Sửa test `oCuaDiem` cho khớp toạ độ mới.

**Chi phí.** Không đổi số draw call. GL vẫn một quad.

**Kiểm là xong.** Chụp peridot ở θ = φ, cả ở bậc Cao và Thấp: thấy được mép chung giữa hai màu, không có vạch đen.
Test `oCuaDiem` qua.

### Đ4. Ô có "ánh sáng qua đá" cả ở bậc Thấp và ở cảnh 2D (ưu tiên 3)

**Hiện tượng thật.** Ánh sáng đi qua đá đã mài giác bị chia thành mảng sáng tối theo giác. Hai ô là cùng một luồng
sáng tách đôi, nên **cùng một hoa văn sáng tối**, chỉ khác màu.

**Hiện trạng.** Bậc Cao/Vừa (code ở máy): `MANH_LS` nhân màu ô với độ chói tương đối của ảnh đá thật lấy từ RT, dùng
chung một ảnh cho cả hai ô. Cách này đúng. Bậc Thấp và cảnh 2D (cũng là bản đang chạy): màu phẳng.

**Cách làm.**
- `thi-kinh.ts` `veLuongSac`: thêm một `<pattern>` SVG tĩnh gồm vài đa giác giác (tính một lần theo `kieu` cắt của mẫu,
  ví dụ 8 tam giác hình sao cho brilliant, dải ngang cho kiểu bậc). Phủ lên **cả hai ô cùng một pattern** với
  `mix-blend-mode: multiply`, độ đậm 0,15–0,25, cùng quầng tối mép như GL. Đá thô (`hinhThuc: 'tho'`) dùng nhiễu mờ
  `feTurbulence` thay cho giác.
- Pattern xoay theo `yaw` như ảnh GL (`transform="rotate(...)"`), vì quay kính thì ảnh cũng quay.
- GL: giữ nguyên. Kiểm thêm điều này: điểm loé quá sáng đang ngả về trắng với hệ số 0,45. Phần ngả trắng phải bằng
  nhau ở hai ô, nếu không người chơi đọc nhầm thành "khác màu".

**Chi phí.** Thấp/2D: thêm 1 pattern SVG, chỉ vẽ lại khi xoay. Cao/Vừa: không đổi.

**Kiểm là xong.** Với spinel ở `?bac=thap` và `?canh=2d`: hai ô cùng hoa văn, cùng màu, mỗi pixel trùng nhau. Với
andalusite: cùng hoa văn, khác màu.

### Đ5. Chuyển màu khi xoay: giữ cos², thêm vạch góc trên vành, không nhảy màu (ưu tiên 3)

**Hiện tượng thật.** Màu đổi liên tục theo cos² (định luật Malus, mục 1). Mỗi 90° hai ô đổi màu cho nhau.

**Hiện trạng.** Công thức đúng. GL đổi màu dần, mỗi khung tiến tối đa 15% (`phanBuocMau`), trễ hơn chuyển động kéo nên
màu trông "đuổi theo" tay. Góc φ chọn ngẫu nhiên theo ca, nên ở 0° có thể đúng vào φ ± 45°: hai ô bằng nhau, giống hệt
đá không đa sắc (đã thấy ở andalusite bản đang chạy). Điều này đúng với thực tế, nhưng không có gì trong thị kính cho
người chơi biết mình đã xoay bao nhiêu.

**Cách làm.**
- `thi-kinh-gl.ts`: khi đang kéo xoay thì màu ô đặt thẳng, không damp. Chỉ damp khi đổi hướng hoặc mở thị kính. Thêm cờ
  `dangKeo` vào `TrangThaiLuongSacGl`.
- `thi-kinh.ts`: vẽ thêm vạch khắc 0/45/90/135° trên vành, quay theo `yaw`, cùng kiểu với `vachPhanCuc`. Vạch này
  khớp với vạch khắc trên ống 3D (`luong-sac.ts` vạch mỗi 45°).
- Không in độ ở đâu cho biết φ. Không làm hiệu ứng nhấp nháy ở góc cực đại.
- Lưu ý: điều kiện ghi sổ hiện tại là xoay đủ 90° (`daXoay >= 90`). Như vậy luôn đi qua một góc chênh cực đại, nên
  không cần đổi.

**Chi phí.** Không đáng kể.

**Kiểm là xong.** Kéo nhanh 0→90° với andalusite: hai ô đổi chỗ màu đúng lúc tay dừng, không trễ (đo bằng
`?debug=hieu-nang`). Bật giảm chuyển động: màu đổi ngay.

### Đ6. Dữ liệu: bài thiếu màu trục (việc nội dung, không phải code)

**Hiện trạng.** Iolite ("Ba màu, rất mạnh"), tourmaline ("Yếu đến mạnh; tia thường hấp thụ mạnh hơn…") và topaz
("Rõ đến mạnh…") không ghi tên màu, nên `tachMauDaSac` trả `tuBai: false`. Code ở máy dùng `mauDuPhong`: màu thân đậm
hơn và nhạt hơn. Riêng iolite là ví dụ đa sắc ba màu kinh điển, nên chỉ đậm/nhạt một màu thì sai bản chất và người chơi
không phân biệt được iolite với sapphire.

**Cách làm.** Theo skill viet-bai-da-quy, bổ sung màu trục vào dòng "Đa sắc" của bảng "Nhận biết & kiểm định" trong
`src/content/da/iolite.mdoc`, `tourmaline.mdoc`, `topaz.mdoc`, kèm `nguon` (GIA Gem Encyclopedia hoặc Handbook of
Mineralogy). Không tự đặt màu trong code. `npm run kiem` nên cảnh báo khi đá có `daSac: co`, có "ba màu" mà không tách
được màu.

**Kiểm là xong.** `tachMauDaSac` trả `tuBai: true` với 3 màu cho iolite. `?dapan=iolite&thu=1&dc=luong-sac`: ba hướng
cho ba cặp màu khác nhau.

### Đ7. Triển khai lại để xem được code mới (việc trước khi đánh giá lại)

Bản đang chạy chưa có những gì đã làm ở máy. Chủ dự án đang chê bản V15: hue ±28°, peridot neon. Sau khi đợt sửa hiện tại
lên Vercel, cần chụp lại 6 đá: andalusite, peridot, hồng ngọc, aquamarine, iolite, spinel. Mỗi đá chụp ở θ = φ và
θ = φ + 45°, cả 3 bậc. Đối chiếu với bảng ΔE ở Đ1.

## 3. Thứ tự làm và chi phí tổng

| # | Việc | File | Cao | Vừa | Thấp |
|---|---|---|---|---|---|
| Đ1 | ΔE đích theo mức | cong-thuc.ts, ban-tham-dinh.ts | CPU 1 lần/ca | như Cao | như Cao |
| Đ2 | Đơn trục dọc trục c | ban-tham-dinh.ts | 0 | 0 | 0 |
| Đ3 | Ô to, bỏ vạch tối | thi-kinh-gl.ts, thi-kinh.ts | 0 | 0 | 0 |
| Đ4 | Hoa văn giác chung hai ô | thi-kinh.ts | (đã có RT) | (đã có RT) | 1 pattern SVG |
| Đ5 | Bỏ damp khi kéo, vạch góc | thi-kinh-gl.ts, thi-kinh.ts | 0 | 0 | 0 |
| Đ6 | Màu trục trong bài | content/da/*.mdoc | – | – | – |

Đ1 và Đ2 sửa trực tiếp lời chê "khó nhận biết loại đá": mức đa sắc đọc được, tính đơn trục thấy được. Đ3–Đ5 làm hình
giống ánh sáng qua đá và dễ so màu hơn.

## Nguồn

- Gemology Project, Dichroscope: https://www.gemologyproject.com/wiki/index.php?title=Dichroscope
- GIA, Gems & Gemology Fall 2014, An introduction to pleochroism in faceted gems:
  https://www.gia.edu/gems-gemology/fall-2014-introduction-pleochroism-faceted-gems
- LibreTexts Gemology 11.06 Dichroscope: https://geo.libretexts.org/Bookshelves/Geology/Gemology/11:_Equipment_used_to_Identify_Gemstones/11.06:_Dichroscope
- gemmology-dev, The Dichroscope (thang yếu/rõ/mạnh): https://gemmology-dev.pages.dev/learn/equipment/dichroscope
