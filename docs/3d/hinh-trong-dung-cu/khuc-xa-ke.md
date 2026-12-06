# Khúc xạ kế: hình trong thị kính

Báo cáo nghiên cứu (chỉ đọc, chưa sửa code). Ngày 06/12/2026.
Bản xem: https://ngoc-gem-wiki.vercel.app/phong-kiem-dinh/ca-kiem-dinh/ với `?dapan=<slug>&thu=1&dc=khuc-xa-ke&hinh=roi`, bậc `cao` và `thap`.
Lưu ý: bản đang chạy cũ hơn code local. Local đã có nút "Xoay đá", "Kính phân cực", "Xoay kính" (`dieuKhienKhucXa`, ban-tham-dinh.ts ~1414); bản đang chạy chưa có. Phần "hiện trạng" dưới đây ghi rõ cái nào thấy trên web, cái nào đọc từ code.

## Nguồn tài liệu

- [N1] LibreTexts Gemology, 11.04 Refractometer: https://geo.libretexts.org/Bookshelves/Geology/Gemology/11%3A_Equipment_used_to_Identify_Gemstones/11.04%3A_Refractometer
- [N2] The Gemology Project, Refractometer: https://www.gemologyproject.com/wiki/index.php?title=Refractometer (cùng nội dung N1, bản gốc)
- [N3] IGS, Using the refractometer: https://gemsociety.org/article/using-the-refractometer/ (phần mở đầu: đọc chỉ số ở chỗ vạch bóng rơi trên thang; kính phân cực tháo được, xoay được)
- Bài trong site: `/chu-de/kiem-dinh-2-...` (bài Kiểm định 2, khúc xạ kế) mà code đã dẫn ("vùng tối phía trên và vùng sáng phía dưới").

Tóm tắt hiện tượng thật (N1, N2):
1. Nhìn vào thị kính thấy **cả thang** (khoảng 1,30–1,81). Phần trên tối, phần dưới sáng; ranh giới là vạch bóng, đọc số ở đó. Thang tăng từ trên xuống: phía có chiết suất cao hơn đá bị phản xạ toàn phần nên sáng.
2. Ánh natri (≈589,3 nm): vạch sắc. Ánh trắng: ranh giới nhoè, có viền màu, hai vạch lưỡng chiết dễ chồng nhau.
3. Đẳng hướng: một vạch, xoay đá hay xoay kính phân cực đều không dịch. Đơn trục: một vạch đứng yên (ω), một vạch dịch (ε). Lưỡng trục: cả hai vạch dịch. Đọc theo nhiều hướng, cách nhau khoảng 45°; lưỡng chiết = số cao lớn nhất trừ số thấp nhỏ nhất.
4. Kính phân cực ở thị kính, xoay 90°: hai vạch thay nhau đậm/mờ.
5. Đá cao hơn chất lỏng tiếp xúc (1,79 hoặc 1,81): "kết quả âm", thang tối, chỉ có một vạch mờ của chính chất lỏng ở đầu cao của thang. Không nhầm đá có một vạch trong thang, vạch kia vượt thang với đá đẳng hướng.
6. Cabochon (đo điểm, nhìn xa ~30 cm): thấy hình giọt dầu (một đốm) trên thang; dời đầu, đốm đổi từ tối sang sáng; đọc ở chỗ đốm nửa tối nửa sáng; chính xác tới 0,01; không đọc lưỡng chiết, trừ đá lưỡng chiết rất lớn (carbonate) có "nháy" khi xoay kính phân cực.
7. Vạch không rõ khi: mặt kính hay đá bẩn, thiếu dầu, **mặt giác đánh bóng kém hay trầy**; đọc lệch góc (thị sai).

## Số liệu dùng để kiểm (lấy từ thongSo, bảng trong bài)

| Đá (slug) | Chiết suất | Lưỡng chiết | Quang tính | Hình mong đợi |
|---|---|---|---|---|
| spinel | 1,718 | 0 | lập phương | một vạch đứng yên |
| pyrope | 1,714–1,742 | 0 | lập phương | một vạch đứng yên |
| almandine | 1,785–1,830 | 0 | lập phương | lúc một vạch sát đầu thang, lúc âm (tuỳ mẫu) |
| thach-anh-tim | 1,544–1,553 | 0,009 | ba phương, + | hai vạch sát nhau, vạch trên đứng yên |
| tourmaline | 1,624–1,644 | 0,018–0,040 | ba phương, − | hai vạch, vạch dưới (ω) đứng yên |
| peridot | 1,65–1,69 | 0,035–0,038 | trực thoi | hai vạch, cả hai dịch |
| zircon | 1,925–1,984 / 1,810–1,815 | | | âm |
| kim-cuong | 2,42 | | | âm |

## Hiện trạng (đã xem)

- **Spinel, bậc Cao, sợi chỉ ở 1,500** (mặc định khi mở): thị kính tối đều, chỉ có vạch thang mờ và sợi chỉ đỏ. Không có thông tin gì; người chơi không biết vạch bóng ở đâu, phải nhìn thanh nhỏ trong bảng điều khiển.
- **Tourmaline, bậc Cao, sợi chỉ 1,635**: thị kính GL hiện cửa sổ 1,58–1,68: trên tối, dải ô-liu phẳng (nửa sáng) 1,624–1,657, dưới vàng sáng. Hai mép sắc, đúng. Nhưng đá không lộ ra, không có chuyển động nào; chỉ là ba dải màu phẳng.
- **Tourmaline, Ánh trắng**: mép dưới thành một sọc cầu vồng bão hoà rất đậm, mép trên gần như không có viền màu. Trông như hiệu ứng trang trí hơn là mép nhoè.
- **Peridot, bậc Thấp (SVG)**: ba hình chữ nhật cứng (`#14160f`, `#5d6638`, `#e6d77c`), không có gradient mép (bản đang chạy chưa có `matCatKhucXa` cho SVG).
- **Kim cương / zircon**: thang tối hết, tới khoảng 1,79 có dải chuyển mềm 0,02 sang sáng. Hai đá giống nhau hoàn toàn (đúng: khúc xạ kế không phân biệt được hai đá này).
- **Thanh nhỏ trong bảng điều khiển** (`.bt-truong`): **ngược với thị kính**. Thanh sáng ở phía chiết suất thấp, tối ở phía cao; thị kính tối ở phía thấp, sáng ở phía cao. Riêng kết quả âm thì thanh lại tối ở phía thấp (khớp thị kính). Xem mục 1.
- Bố cục: bản đang chạy không thấy giật khi kéo (đo bằng JS: `.bt-thang`, input, `.bt-hang` giữ x = 378 px, rộng không đổi qua 7 giá trị). Code local có nút "Xoay đá 45°/135°" (chữ đổi bề rộng) và nút "Xoay kính" ẩn/hiện bằng `hidden` trong cùng hàng `.bt-hang`, sẽ làm hàng chảy lại. Xem mục 8.

## Vì sao khó nhận biết

1. Cửa sổ thị kính chỉ rộng 0,10 và chạy theo sợi chỉ (`cuaSo: [cs − 0,05, cs + 0,05]`, ban-tham-dinh.ts `trangThaiThiKinh`). Khác đồ thật: đồ thật thấy cả thang và vạch bóng ngay khi nhìn vào. Trong game, mở thị kính thường chỉ thấy một màu phẳng; người chơi kéo mò.
2. Không có chuyển động nào gắn với thao tác: xoay đá là bước nhảy 45° (nút), vạch nhảy tức thì; kính phân cực bật/tắt 0°/90°. Không thấy "vạch trượt khi xoay" là cái giúp phân biệt đơn trục / lưỡng trục / đẳng hướng.
3. Lưỡng trục không truyền `nBeta` (`tinhKhucXa` không đặt `nBeta`), nên peridot có hai vạch đứng yên, chỉ đổi độ đậm: trông giống đơn trục không rõ dấu.
4. Kết quả âm là một dải mềm, không phải "vạch mờ của chất lỏng".
5. Đo điểm (cabochon) vẽ như một vạch nhoè (`DO_SAC_DIEM` 0,005), không phải đốm giọt dầu.
6. Thanh trong bảng điều khiển ngược màu và lại cho thấy cả hai vạch: vừa gây rối, vừa đọc hộ.

## Đề xuất

Mỗi đề xuất: hiện tượng thật, hiện trạng, cách làm, chi phí theo bậc, cách kiểm.

### 1. Sửa thanh nhỏ trong bảng và chữ vùng cho khớp thị kính (lỗi, làm trước)

- Thật: phía chiết suất thấp hơn đá tối, phía cao hơn sáng [N1, N2]; thị kính và `matCatKhucXa` đã đúng.
- Hiện trạng: `.bt-truong` (ban-tham-dinh.css dòng ~208) tô `#e6f3d8` từ 0 tới `--mep` (sáng phía thấp), `#1b2016` sau `--mep2`. `vungChi` (ban-tham-dinh.ts, trong `ganKeoChi`) trả "vùng tối" khi `v >= m2`: trình đọc màn hình nghe ngược với hình.
- Cách làm: đảo gradient: `#1b2016 0 calc(var(--mep)*100%), #8a9a7c ... , #e6f3d8 calc(var(--mep2)*100%)`. `vungChi`: `v >= m2 ? 'vùng sáng' : v >= m1 ? 'vùng nửa sáng' : 'vùng tối'`. Tốt hơn nữa (xem mục 2): bỏ phần tô màu của thanh này, chỉ giữ vạch số và sợi chỉ, để vạch bóng chỉ thấy trong thị kính (không đọc hộ).
- Chi phí: CSS + 1 hàm, mọi bậc như nhau, không tốn khung hình.
- Kiểm: `?dapan=tourmaline&thu=1&dc=khuc-xa-ke&hinh=roi`, kéo sợi chỉ lên 1,60: thị kính tối ở chỗ sợi chỉ, thanh cũng tối ở chỗ sợi chỉ, `aria-valuetext` nói "vùng tối". Kim cương: thanh và thị kính cùng tối hết.

### 2. Thị kính thấy cả thang, sợi chỉ chỉ để đọc số lẻ

- Thật: cả thang 1,30–1,81 hiện trong thị kính, vạch bóng hiện ngay; số đọc tới 0,01, ước tới 0,001 [N1, N2, N3].
- Hiện trạng: cửa sổ 0,10 chạy theo sợi chỉ; mở ra ở 1,500 là tối đều.
- Cách làm:
  - Hai tầng nhìn trong cùng khung tròn: **toàn thang** (mặc định, 1,35 → `gioiHan` + 0,02 trải trên y 6–94) và **phóng** (cửa sổ 0,10 hiện nay) khi người chơi kéo sợi chỉ hay bấm giữ. Chuyển giữa hai tầng bằng nội suy `cuaSo` 200 ms (`tween` trong `nen/hoat-canh`; giảm chuyển động: nhảy ngay).
  - GL (`thi-kinh-gl.ts`): `uCuaSo` đã là uniform; chỉ đổi `a, b` và lấy mẫu lại bảng (`layMauBang`, 2048 điểm) theo khung mới. Vạch thang: ở toàn thang vẽ vạch mỗi 0,01, số mỗi 0,05 (đổi bước trong shader bằng uniform `uBuoc`, hiện cứng 0,005/0,01). Atlas số 1,30–1,86 đã đủ.
  - SVG (`ban-ui/thi-kinh.ts` `veKhucXa`): cùng ánh xạ `y(v)`, `cuaSo` truyền từ `trangThaiThiKinh`. Bước vạch theo bề rộng cửa sổ.
  - Ở toàn thang, mép natri 0,0005 chỉ còn ~0,1% chiều cao: vẫn sắc (2048 điểm phủ 0,5 → 0,00025/điểm, đủ). Ánh trắng nhoè 0,002–0,004 thành 0,4–0,8% chiều cao: thấy được.
  - Vùng hút sợi chỉ, `tuGhiKhiTrung`, `docVach` giữ nguyên (đọc số vẫn phải đưa sợi chỉ tới vạch, không ghi hộ).
- Chi phí: Cao/Vừa: không thêm draw call (vẫn 1 quad), lấy mẫu lại bảng khi đổi cửa sổ (~6k lần `matCatKhucXa`, < 1 ms). Thấp: SVG như hiện nay, chỉ đổi cửa sổ.
- Kiểm: spinel mở thị kính ở 1,500 thấy ngay ranh giới tối/sáng ở khoảng 1,72 (giữa vạch 1,70 và 1,75). Thạch anh tím: hai mép cách nhau 0,009, ở toàn thang gần dính (~1,7% chiều cao), phải kéo sợi chỉ (tầng phóng) mới tách rõ: đúng như đồ thật với lưỡng chiết thấp. Test `thi-kinh-gl.test.ts` thêm trường hợp cửa sổ rộng 0,47.

### 3. Vạch trượt liên tục khi xoay đá và xoay kính phân cực

- Thật: đẳng hướng một vạch đứng yên; đơn trục ω đứng yên, ε trượt; lưỡng trục cả hai trượt; kính phân cực xoay 90° làm hai vạch thay nhau đậm/mờ [N1, N2].
- Hiện trạng (code local): `BUOC_XOAY_KX = 45`, nút "Xoay đá" cộng 45°, vạch nhảy tức thì; kính phân cực chỉ 0° hoặc 90°. Bản đang chạy chưa có các nút này.
- Cách làm:
  - Cho kéo xoay đá trên lăng kính bằng `ganKeo` (đã có trong `thao-tac.ts`) hay phím ←/→ bước 5°; `st.kxGoc` thành số thực 0–180. Giữ nút "Xoay đá 45°" cho bàn phím/cảm ứng, nhưng khi bấm thì `tween` góc 300 ms thay vì nhảy (mỗi khung gọi `tinhKhucXa` + `capNhatThiKinh`; `vachKhucXa` đã nhận góc liên tục, không cấp phát).
  - Kính phân cực: kéo vòng xoay (vòng `vongPC` trong khuc-xa-ke.ts đã có `datKinhPhanCuc(gocDo)` nhận độ bất kỳ). Độ đậm `dam` đã là cos²/sin², chỉ cần cho góc liên tục.
  - 3D: `canh.datYaw(kxGoc)` mỗi khung khi tween để viên đá quay theo trên lăng kính.
  - Lưỡng trục: truyền `nBeta` vào `DauVaoKhucXa` khi bài có ghi nβ (kiểm trong `xuat-du-lieu.ts`; bài không ghi thì giữ như cũ, không bịa).
  - Lấy mẫu lại bảng GL mỗi khung chỉ khi đang xoay (cờ "đang hoạt cảnh"), ngoài ra giữ "chỉ vẽ khi có thay đổi".
  - Vẫn không gợi ý: không chữ "vạch này đứng yên". Người chơi tự thấy.
- Chi phí: Cao/Vừa: lấy mẫu bảng 2048×3 kênh mỗi khung trong lúc xoay (~0,5 ms CPU) + upload texture 8 KB. Thấp: SVG dựng lại gradient (≈150 `<stop>`) mỗi khung lúc xoay; nên hạ xuống 30 Hz ở Thấp. Giảm chuyển động: không tween, nhảy theo bước.
- Kiểm: tourmaline: kéo xoay 0→90°, mép trên (ω, dấu −: theo `vachKhucXa` ω là mép cao) đứng yên, mép dưới trượt tới gần mép trên rồi lùi; thạch anh tím: mép dưới đứng yên, mép trên trượt trong 0,009. Spinel: xoay gì cũng không dịch. Đặt kính phân cực, xoay vòng 0→90°: hai vạch thay nhau mờ dần, không nhảy.

### 4. Kết quả âm (OTL): vạch mờ của chất lỏng, thang tối

- Thật: thang tối, chỉ có một vạch mờ của chất lỏng ở đầu cao (1,79–1,81) [N1, N2].
- Hiện trạng: tối tới khoảng 1,79 rồi chuyển mềm 0,02 sang sáng hẳn. Ở cửa sổ 0,10 phía trên thì trông như một vạch bóng bình thường bị nhoè, dễ đọc nhầm thành "chiết suất ≈1,80".
- Cách làm: trong `matCatKhucXa` (cong-thuc.ts), khi `kq.am` thì vùng sau `chatLong` chỉ sáng tới mức thấp (ví dụ trần 0,35) và mép chất lỏng có dạng dải mảnh mờ (gauss rộng `rongChatLong/2`) thay vì bậc sáng hẳn. Không đổi trường hợp có vạch đá (vạch chất lỏng khi đó gần như chìm trong vùng sáng). Vì cùng hàm cho SVG và GL nên hai bậc khớp; cập nhật `thi-kinh-gl.test.ts`.
  Kết hợp mục 2: ở toàn thang, kim cương/zircon cho ra "cả thang tối, một vệt mờ ở đáy thang", nhìn khác hẳn spinel hay almandine ở 1,785.
- Chi phí: một hàm, không thêm draw call, mọi bậc.
- Kiểm: kim-cuong và zircon: không có vùng sáng rõ; vệt mờ đứng yên khi xoay đá và khi xoay kính phân cực. Almandine mẫu 1,79: có mép sắc thật ở 1,79 và vùng sáng rõ phía dưới, khác vệt mờ.

### 5. Ánh trắng: mép nhoè có viền màu, không phải sọc cầu vồng

- Thật: ánh trắng làm ranh giới kém sắc, có màu, hai vạch dễ chồng; đo chuẩn ở 589 nm [N1, N2].
- Hiện trạng: mép dưới tourmaline thành sọc cầu vồng bão hoà, dày; mép trên gần như không màu.
- Cách làm: trong `vachKhucXa`, `lechMau` hiện là lệch R/G/B theo `tanSac` và `doSac` 0,002/0,004. Đề xuất: tăng `doSac` ánh trắng lên ~2× (mép thật sự nhoè), giảm độ bão hoà khi trộn ở `mauMatCat`/shader (pha 50% về độ chói trung bình của ba kênh), và áp viền cho **cả hai** vạch (kiểm vì sao mép thứ hai không có viền: có thể do `dam` = 1 cho cả hai nhưng mép cao nằm trong vùng đã sáng một phần nên viền bị nén; nên tính viền trên từng mép riêng rồi cộng).
- Chi phí: một hàm, mọi bậc.
- Kiểm: tourmaline ánh trắng: hai mép đều nhoè, viền lam/cam nhạt; thạch anh tím ánh trắng: hai mép chập thành một dải (đúng như N1 nói), bật natri thì tách lại hai mép sắc.

### 6. Đo điểm cho cabochon: đốm giọt dầu, không phải vạch

- Thật: thấy đốm giọt dầu; dời đầu thì đốm chạy trên thang và đổi tối/sáng; đọc chỗ đốm nửa tối nửa sáng, chính xác 0,01 [N1, N2].
- Hiện trạng: `diem: true` chỉ làm vạch nhoè (`DO_SAC_DIEM` 0,005), vẫn là ranh giới ngang cả khung.
- Cách làm:
  - Nền thị kính: thang sáng đều mờ (không có vạch bóng ngang).
  - Một đốm bầu dục (rộng ~14, cao ~8 đơn vị khung) đặt tại `y(chi)` (sợi chỉ thành "vị trí đầu"). Trong đốm: nửa trên tối, nửa dưới sáng theo `matCatKhucXa(x)` với `x` là chiết suất tại từng hàng của đốm, `doSac` 0,005 hiện có. Khi đốm ở dưới chiết suất đá: tối cả; trên: sáng cả; ngay tại: nửa nửa.
  - GL: thêm nhánh `uDiem` trong shader `MANH` (một `if`, cùng bảng 1D). SVG: một `<ellipse>` có `clipPath` + gradient cục bộ.
  - Đốm "nháy" khi xoay kính phân cực chỉ cho đá carbonate có lưỡng chiết rất lớn trong dữ liệu (ví dụ smithsonite 1,619–1,850, nếu là cabochon) và chỉ khi bài ghi lưỡng chiết; nếu không có số thì bỏ.
- Chi phí: Cao/Vừa: thêm vài phép tính trong shader đã có, không thêm draw call. Thấp: 1 ellipse SVG.
- Kiểm: `?dapan=<đá cabochon>&thu=1&dc=khuc-xa-ke` (kiểu nằm trong `KIEU_DO_DIEM`): kéo sợi chỉ, đốm đổi từ tối sang sáng; khi đốm nửa nửa thì số đọc lệch đá ≤ 0,01; sổ chỉ ghi chiết suất 2 chữ số lẻ, không ghi lưỡng chiết.

### 7. Độ sắc vạch theo mặt tiếp xúc (chỉ dùng dữ liệu có sẵn)

- Thật: mặt giác đánh bóng kém, trầy, mặt cong, thiếu dầu làm vạch mờ [N1].
- Hiện trạng: mọi viên giác cùng độ sắc natri 0,0005; đá thô bị từ chối (`tho-khong-phang`, đúng).
- Cách làm: không có dữ liệu độ bóng từng đá, nên **không** gán theo đá. Chỉ gắn với thao tác của người chơi:
  - Giọt dầu: nếu người chơi đặt đá mà chưa có giọt (`cham()` chưa chạy) hoặc nắp chưa đậy, `doSac` ×4 và vùng sáng giảm 30% (ánh lọt). Đậy nắp (`datNap(true)`) thì vạch sắc lại trong 200 ms. Đúng tinh thần bài Kiểm định 2 (đậy nắp khi đọc), cho người chơi lý do để làm bước này.
  - Thị sai: con ngươi lệch (`uThiSai`, đã có) đẩy nhẹ sợi chỉ so với thang 0,5 đơn vị khung khi rê chuột xa tâm: dạy "nhìn thẳng mới đọc đúng".
- Chi phí: tham số, mọi bậc.
- Kiểm: mở nắp: vạch nhoè; đậy nắp: vạch sắc. Không có chữ giải thích tự hiện.

### 8. Bảng điều khiển: hàng nút không chảy lại khi chữ đổi

- Liên quan lời chủ dự án: "Thanh kéo thả ở dưới thay đổi chữ khiến cho padding bị giật trái phải".
- Hiện trạng (code local): trong `.bt-hang` có nút "Xoay đá <span data-kx-goc>45°</span>" (chữ 0°/45°/90°/135° đổi bề rộng), nút "Xoay kính" ẩn/hiện bằng `hidden`, và dòng `[data-tien]` đổi giữa "Kéo sợi chỉ tới vạch bóng.", câu `CHUA_DU_HUONG` dài hơn, "Đã ghi.". `output[data-so-chi]` đã có `min-width: 5ch` + `tabular-nums` nên số không gây giật.
- Cách làm (cho đợt UI): `[data-kx-goc], [data-kx-pc-goc] { display:inline-block; min-width:4ch; text-align:end; font-variant-numeric: tabular-nums }`; nút "Xoay kính" dùng `visibility:hidden` + `aria-hidden`/`disabled` thay vì `hidden` (giữ chỗ); `[data-tien]` đặt `min-height` 2 dòng và không nằm chung hàng flex với tiêu đề.
- Chi phí: CSS, không ảnh hưởng 3D.
- Kiểm: kéo sợi chỉ từ đầu tới cuối và bấm Xoay đá 4 lần: `getBoundingClientRect()` của `.bt-thang`, input, các nút giữ nguyên x và rộng.

## Thứ tự làm đề nghị

1 (lỗi ngược màu) → 2 (toàn thang) → 4 (OTL) → 3 (xoay liên tục) → 5 → 6 → 7. Mục 8 giao cho đợt UI.
Sau 1, 2, 4: sáu đá trong bảng trên đã cho sáu hình khác nhau ngay khi mở thị kính (một vạch ở 1,72; một vạch sát đầu thang; hai vạch sát nhau ở 1,55; hai vạch cách xa ở 1,62–1,66; hai vạch ở 1,65–1,69; thang tối có vệt mờ), mà game không phải nói tên đá.

## Ghi chú dữ liệu

- `taoQuanSat` (ban.ts) đặt `luongChiet = null` khi mép cao vượt giới hạn, nên đá có một vạch trong thang và một vạch vượt thang sẽ trông như đẳng hướng. N2 cảnh báo đúng trường hợp này. Nếu muốn đúng hơn: giữ `luongChiet` và để `vachKhucXa` tự bỏ vạch vượt thang (hàm đã làm việc đó qua `ghiVach`), sổ ghi "một vạch, vạch kia vượt thang". Cần quyết định riêng vì ảnh hưởng chấm điểm (`khopQuanSat`).
- Lưỡng trục: `nBeta` chưa được truyền (mục 3).
