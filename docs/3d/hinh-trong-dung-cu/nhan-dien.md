# Hình trong dụng cụ: người chơi phân biệt đá bằng mắt như thế nào (nhan-dien)

Phạm vi: kính lúp, khúc xạ kế, kính phân cực, kính lưỡng sắc của bàn thẩm định (Ca kiểm định).
Đây là báo cáo chỉ đọc, ngày 2026-12-06. Không sửa file nào trong `src/`.

**Lưu ý về hiện trạng.** Ảnh chụp là bản đang chạy https://ngoc-gem-wiki.vercel.app (commit `4da389a`). Cây làm việc
local đang có đợt hiệu ứng 3D chưa deploy: `src/3d/da/phan-cuc-da.ts`, `src/3d/ban/thi-kinh-gl.ts`, nhân đôi
cạnh giác trong `khuc-xa-bvh.ts`, thang khúc xạ dạng gradient. Một phần lỗi dưới đây có thể đã được sửa ở local.
Mỗi mục ghi rõ "prod" hay "local". Mục **D** (lỗi dữ liệu) đúng cho cả hai, vì đọc từ
`.vercel/output/static/phong-kiem-dinh/du-lieu-ban.json`, bản build local 2026-12-06 20:32.

Nguồn hiện tượng: lấy từ chính bài của site, đã có nguồn sách ở bài.
- K1 = `/chu-de/kiem-dinh-1-kinh-lup-va-quan-sat/`: LibreTexts Gemology ch.11, GIA Gem Encyclopedia.
- K2 = `/chu-de/kiem-dinh-2-chiet-suat-khuc-xa-ke/`: The Gemology Project – Refractometer, GIA Gem Encyclopedia.
- K3 = `/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/`: The Gemology Project – Polariscope, Dichroscope.
- Bài đá peridot, mục nhân đôi cạnh giác.

---

## 1. Dữ liệu mỗi đá dùng được cho hình

Nguồn dữ liệu: `src/game/xuat-du-lieu.ts` → `DaGame`. Đá vào game qua `taoCaBan` / `QuanSat` (`src/game/ban.ts`).

| Trường | Từ đâu | Dụng cụ dùng | Độ phủ (107 đá) |
|---|---|---|---|
| `thongSo.chietSuat` (min/max, nhiều đoạn) | thongSo | khúc xạ kế, độ sâu biểu kiến ở lúp | gần đủ |
| `kiemDinh.luongChiet` | bảng trong bài | khúc xạ kế (hai vạch) | đa số đá dị hướng |
| `quangTinh` {loai, dau} | hàng "Quang tính" (`docQuangTinh`), thiếu thì suy từ hệ tinh thể | khúc xạ kế (vạch nào dịch) | **18 đá dị hướng = null**: sapphire, peridot, diopside, andalusite, thạch anh khói… |
| `nBeta` | **không có trường** | khúc xạ kế, đá lưỡng trục | 0, xem D2 |
| `dangHuong` | hệ tinh thể (`DANG_HUONG`) | kính phân cực | đủ, trừ `KHONG_DUNG_PHAN_CUC` |
| `phanCucDiThuong` (ADR) | chữ bài | kính phân cực | 9: almandine, fluorite, hessonite, hổ phách, rhodolite, spessartite, sphalerite, spinel, tsavorite |
| `kiemDinh.daSac.lop` + `daSacMau` (hex, cường độ) | bảng + `tachMauDaSac` | kính lưỡng sắc, màu đá theo hướng | 46 đá "có"; 36 có màu từ bài; **9 đá lop = null**, xem D1 |
| `nhanDoi` | có số lưỡng chiết và chữ "nhân đôi" trong bài | kính lúp (bao thể, cạnh giác) | 9: cassiterite, hambergite, peridot, phenakite, rhodochrosite, sinhalite, smithsonite, titanite, zircon |
| `tanSac` | hàng "Tán sắc" | lửa ở lúp, viền màu ánh trắng ở khúc xạ kế | 44/107 |
| `kiemDinh.baoThe` | bảng, đã che tên | kính lúp (`kieuBaoThe`) | 76/107 |
| `mau` | thẻ đá | mọi cảnh | đủ |

Moissanite và CZ **không có trong dữ liệu** (không phải đá của site). Cặp "kim cương / moissanite / CZ" chỉ còn
kim cương / zircon / sphalerite / demantoid / titanite: đều vượt thang khúc xạ kế, hoặc gần vượt.

---

## 2. Bảng cặp dễ nhầm: dụng cụ nào cho khác biệt nhìn thấy được

Ký hiệu: **Có** = game hiện được khác biệt ấy. **Yếu** = có nhưng khó thấy. **Không** = không hiện. **—** = dụng cụ không tách được (đúng với thực tế).
Số trong ngoặc lấy từ du-lieu-ban.json.

### 2.1 Đá đỏ: hồng ngọc / spinel / garnet (pyrope, almandine, rhodolite) / beryl đỏ

| Dụng cụ | Khác biệt thật | Game hiện được? |
|---|---|---|
| Khúc xạ kế | Hồng ngọc hai vạch 1,762–1,770, đơn trục âm (K2: ω đứng yên, ε dịch). Spinel một vạch 1,718. Pyrope 1,714–1,742 một vạch. Almandine 1,785–1,830 thường vượt thang. Beryl đỏ 1,56–1,57 | **Có** (số). Hồng ngọc có `quangTinh` nên vạch dịch được. Lệch 0,008 ≈ 7% cửa sổ 0,10: thấy được khi xoay |
| Kính phân cực | Hồng ngọc sáng tối 4 lần/vòng. Spinel, garnet giữ tối; nhưng spinel, almandine, rhodolite có thể loang ADR (K3: "nguồn đọc sai chính khi tách đá đỏ đẳng hướng") | **Prod: Không.** Hồng ngọc: cả đĩa thị kính đổi một mảng hồng đều, không thấy hình viên đá. Spinel ở 50°: đĩa đen kịt, không thấy đá, không thấy loang ADR. Local: `phan-cuc-da.ts` vẽ sáng trên chính khối đá, cần kiểm sau deploy |
| Kính lưỡng sắc | Hồng ngọc mạnh: đỏ ánh tím / đỏ ánh cam. Garnet, spinel luôn cùng màu (K3: "cách nhanh nhất để tách hồng ngọc khỏi garnet đỏ") | **Có** về màu (`#b02f4e` / `#d04029`), nhưng hai ô là hai chữ nhật phẳng (xem 3.4) |
| Kính lúp | Tơ rutil (hồng ngọc), bát diện nhỏ (spinel), kim 60°/120° (almandine) | **Yếu**: phải trúng nét và cửa sổ góc mới hiện; lớp nét hẹp ±4 trên thang 100 |

### 2.2 Đá lam, tím: sapphire / iolite / tanzanite / (topaz lam, aquamarine)

| Dụng cụ | Khác biệt thật | Game hiện được? |
|---|---|---|
| Khúc xạ kế | Sapphire 1,762–1,770. Tanzanite 1,691–1,700. Iolite 1,542–1,551. Topaz 1,606–1,644, lưỡng trục. Aquamarine 1,577–1,583, đơn trục âm | **Có** (số). Nhưng sapphire `quangTinh` = null (bài ghi "đơn trục âm" ở hàng Lưỡng chiết, không ở hàng Quang tính): hai vạch đứng yên, mất dấu hiệu đơn trục. Đá lưỡng trục không có nβ: hai vạch cũng đứng yên. **Đơn trục và lưỡng trục trông như nhau** |
| Kính lưỡng sắc | Sapphire: lam ánh tím / lam ánh lục. Iolite: ba màu rất mạnh, thấy bằng mắt thường. Tanzanite: ba màu tím / lam / lục-vàng | **Sapphire: Không.** Đã chụp `?dapan=sapphire&dc=luong-sac`: xoay 105°, hai ô cùng `#1f4e9c`, sổ ghi "Lưỡng sắc: tuỳ mẫu". Lý do: `daSac.lop = null` (D1). Iolite: **Có** nhưng màu dự phòng (`mauDuPhong`: xám lam / tím nhạt), vì bài không ghi tên màu. Tanzanite: **Có**, ba màu từ bài, đổi cặp theo hướng |
| Kính phân cực | Cả ba dị hướng | — (không tách được, đúng thực tế) |
| Kính lúp | Tơ rutil (sapphire), ống song song (iolite) | **Yếu** (như 2.1) |

### 2.3 Đá lục: ngọc lục bảo / tourmaline / peridot / tsavorite / demantoid / diopside

| Dụng cụ | Khác biệt thật | Game hiện được? |
|---|---|---|
| Khúc xạ kế | Ngọc lục bảo 1,577–1,583, chênh 0,004–0,010. Tourmaline 1,624–1,644, chênh 0,018–0,040, đơn trục âm. Peridot 1,65–1,69, chênh 0,036, lưỡng trục. Tsavorite 1,739–1,744 một vạch. Demantoid 1,88 vượt thang | **Có** (số; đã chụp tourmaline: mép 1,624 và 1,652; peridot trên điện thoại: mép ≈1,654 và ≈1,692). Peridot `quangTinh` null: không phân biệt được với tourmaline bằng cách vạch dịch, dù K2 dạy đúng phép này |
| Kính lúp | Peridot: cạnh giác đáy nhân đôi rõ (bài peridot), "lá sen". Ngọc lục bảo: "khu vườn". Demantoid: "đuôi ngựa", lửa mạnh (tán sắc 0,057) | **Prod: Không thấy nhân đôi.** Đã chụp zircon `hinh=roi`, phóng 1,6× và 2,5×: chỉ thấy mặt giác xanh phẳng, một vùng tối hình tam giác, không bao thể, không cạnh đôi; ở 2,5× máy quay cắt vào trong đá. Local: BVH có nhân đôi cạnh giác, nhưng chỉ bậc Cao và chỉ 9 đá `nhanDoi`. Tourmaline (0,018–0,040) không có chữ "nhân đôi" nên không vẽ |
| Kính lưỡng sắc | Tourmaline: tia thường hấp thụ mạnh (đa sắc rõ). Ngọc lục bảo: lục ánh lam / lục ánh vàng. Peridot yếu. Tsavorite, demantoid không | **Tourmaline: Không** (`lop` null, D1). Ngọc lục bảo, peridot: **Có**, cường độ 0,425 / 0,3. Sàn tương phản 0,4 giữ được khác biệt |
| Kính phân cực | Garnet lục đẳng hướng (tsavorite có thể ADR yếu); còn lại dị hướng | Như 2.1, prod không rõ |

### 2.4 Không màu, lửa mạnh: kim cương / zircon / sphalerite / titanite / topaz trắng / thạch anh

| Dụng cụ | Khác biệt thật | Game hiện được? |
|---|---|---|
| Khúc xạ kế | Kim cương 2,42, zircon loại cao 1,925–1,984, sphalerite 2,37–2,50: vượt thang 1,81, chỉ thấy vạch chất lỏng. Zircon loại thấp 1,810–1,815 sát giới hạn. Topaz, thạch anh đọc được | **Có** (kết quả âm). Đây là phép tách chính với topaz / thạch anh |
| Kính lúp | Zircon, titanite: cạnh giác đáy nhân đôi (lưỡng chiết 0,059 / 0,100–0,135). Kim cương: không nhân đôi. Lửa: sphalerite 0,156 > titanite 0,051 > kim cương 0,044 > zircon 0,039 | **Prod: Không.** Local: có nhân đôi ở bậc Cao (`lechNhanDoiBvh`), có tán sắc ở `tan-sac.ts`. Bậc Vừa / Thấp không có cạnh đôi. Chưa thấy lửa khác nhau đủ để so |
| Kính phân cực | Kim cương, sphalerite đẳng hướng (sphalerite có thể ADR). Zircon, titanite dị hướng | Như 2.1 |
| Kính lưỡng sắc | Zircon lam: lam trời đậm / không màu, yếu | **Có**, cường độ 0,3 |

### 2.5 Vàng, cam, tím: thạch anh vàng / topaz / thạch anh tím / beryl (heliodor)

| Dụng cụ | Khác biệt thật | Game hiện được? |
|---|---|---|
| Khúc xạ kế | Thạch anh 1,544–1,553, chênh 0,009, đơn trục dương (ε dịch lên). Topaz 1,606–1,644, lưỡng trục dương. K2: "topaz và apatite cùng vùng chiết suất, nhưng topaz lưỡng trục, apatite đơn trục" | **Một nửa.** Thạch anh tím, thạch anh vàng có `quangTinh` đơn trục dương: vạch dịch. Topaz lưỡng trục: hai vạch đứng yên (không nβ). Nên "cả hai vạch cùng dịch" (K2) không bao giờ xuất hiện |
| Kính lưỡng sắc | Thạch anh vàng rất yếu. Topaz rõ đến mạnh | **Thạch anh vàng: Không** (`lop` null). Topaz: **Có** nhưng màu dự phòng |

---

## 3. Đề xuất (theo thứ tự ưu tiên)

Chi phí: **Cao/Vừa/Thấp** = việc phải làm ở từng bậc vẽ. "0" = bậc đó không đổi.

### Ưu tiên 1. Sửa dữ liệu làm mất hiện tượng (D1, D2, D3). Không cần 3D, lợi nhất

**D1. Đa sắc có trong bài nhưng `lop` = null.**
- Thật: K3 mục đa sắc. Bài sapphire ghi "lam ánh tím và lam ánh lục", bài tourmaline ghi "yếu đến mạnh; tia thường hấp thụ mạnh hơn".
- Hiện trạng (prod, đã chụp): sapphire hai ô cùng `#1f4e9c` ở mọi góc, sổ ghi "tuỳ mẫu". Iolite rất mạnh nhưng màu là màu dự phòng.
- 9 đá bị: apatite, brazilianite, cassiterite, diopside, malachite, orthoclase, **sapphire**, **thạch anh vàng**, **tourmaline**.
- Cách làm:
  - `src/game/bang-kiem-dinh.ts`, hàm xếp lớp của hàng "Đa sắc" (dùng trong `docBangKiemDinh`): thêm luật vào danh sách từ đóng. Câu nêu **hai tên màu nối bằng "và" hoặc "/"**, hoặc có từ cường độ ("yếu", "rõ", "mạnh", "rất mạnh", "hai sắc", "ba màu") mà **không** có "không có" / "gần như không" → `'co'`.
  - Câu kiểu "yếu hoặc không có" (brazilianite) hay "thường gần như không" (diopside) → `['co','khong']`: vẫn là tuỳ mẫu, đúng với bài.
  - Hoặc sửa chữ bài qua Keystatic: thêm từ cường độ ("Rõ: lam ánh tím và lam ánh lục"), có nguồn ở bài.
- Chi phí: Cao/Vừa/Thấp = 0 (chỉ dữ liệu).
- Kiểm là xong: build xong, `node -e` đếm `kiemDinh.daSac.lop == null` ≤ 3 (chỉ còn câu thật sự rào đón). Mở `?dapan=sapphire&thu=1&dc=luong-sac`, xoay 45° và 90°: hai ô khác màu. `npm run kiem` không có lỗi mới.

**D2. Quang tính null làm vạch khúc xạ kế đứng yên.**
- Thật: K2, bảng "Một vạch đứng yên, một vạch dịch → đơn trục; cả hai vạch cùng dịch → lưỡng trục". Bảng K2 đã ghi "đơn trục âm" cho hồng ngọc, "lưỡng trục" cho peridot.
- Hiện trạng: `vachKhucXa` (`src/3d/hieu-ung/cong-thuc.ts`) chỉ dịch vạch khi `quangTinh` có dấu. Với lưỡng trục thì còn cần `ts.nBeta`, nhưng `tinhKhucXa` (`ban-tham-dinh.ts` ~d.1386) **không bao giờ truyền nBeta**. Kết quả: mọi đá lưỡng trục (peridot, topaz, iolite, tanzanite, alexandrite…) và 18 đá thiếu quangTinh có hai vạch đứng yên, chỉ đổi độ đậm. Người chơi không làm được phép thử đơn trục / lưỡng trục mà K2 dạy.
- Cách làm:
  1. `docQuangTinh` (bang-kiem-dinh.ts): đọc thêm "đơn trục âm/dương", "lưỡng trục âm/dương", "hai trục dương" trong hàng **Lưỡng chiết**. Sapphire ("0,008–0,010; đơn trục âm"), diopside, andalusite có sẵn chữ này. Giữ cảnh báo khi mâu thuẫn với hệ tinh thể.
  2. nβ: thêm trường tuỳ chọn `thongSo.chietSuatBeta` trong `keystatic.config.ts` + `content.config.ts`, có nguồn ở bài. Truyền vào `DauVaoKhucXa.nBeta`. Không có số thì **không bịa**: giữ hai vạch đứng yên nhưng cho **cả hai** đổi độ đậm ngược pha (đã có). Đá lưỡng trục có nβ thì cả hai vạch dịch đúng K2.
- Chi phí: Cao/Vừa/Thấp = 0 cho hình (thị kính SVG và GL đều đọc `KetQuaKhucXa`). Dữ liệu: nhập nβ cho khoảng 10 đá hay gặp, có nguồn.
- Kiểm là xong: test `cong-thuc.test` thêm ca sapphire (một vạch đứng yên ở 1,770, vạch kia đi 1,762→1,770) và topaz có nβ (hai vạch cùng dịch). Trong trình duyệt `?dapan=peridot&dc=khuc-xa-ke`, bấm xoay đá 0°→90°: thấy vạch dịch.

**D3. Nhân đôi chỉ vẽ khi bài có chữ "nhân đôi".**
- Thật: bài peridot "các cạnh giác phía dưới hiện thành hai đường"; quy tắc chung, lưỡng chiết từ khoảng 0,02 trở lên thấy được qua lúp 10×.
- Hiện trạng: tourmaline (0,018–0,040), diopside (0,024–0,031), kunzite không nhân đôi.
- Cách làm: giữ quyết định 4 (không tự suy). Thêm câu "nhân đôi cạnh giác" vào bài các đá này qua Keystatic, kèm nguồn (GIA Gem Encyclopedia).
- Chi phí: 0.
- Kiểm là xong: `dem(d => d.nhanDoi)` tăng; log "hiệu ứng 3D: … nhân đôi N".

### Ưu tiên 2. Kính phân cực: thấy hình viên đá sáng / tối trên trường tối (prod chưa có)

- Thật (K3): trường tối giữa hai kính bắt chéo. Đá dị hướng sáng / tối 4 lần mỗi vòng; đẳng hướng giữ tối. ADR loang thành mảng, vân "da rắn" khi xoay. Thể tập hợp luôn sáng.
- Hiện trạng prod (đã chụp):
  - Hồng ngọc ở 30°: **cả đĩa thị kính** hồng phẳng, không có hình đá.
  - Spinel ở 50°: đĩa đen kịt, không thấy đá. Người chơi không biết "đá giữ tối" hay "game chưa vẽ".
  - Lý do: SVG phủ `rect` độ đục `0,8·(1−k)` lên toàn đĩa (`vePhanCuc`, `phuToi`).
- Local: `phan-cuc-da.ts` vẽ sáng theo điểm ảnh trên khối đá (Fresnel, đường sáng qua giác, ADR nhiễu 3D ở bậc Cao). Đúng hướng. Còn thiếu:
  1. **Viền đá khi tối.** Đẳng hướng ở trường tối vẫn phải thấy được hình đá: một ánh phản chiếu mặt trên rất yếu. Trong shader `phan-cuc-da.ts` cộng `F_rim = 0,04·fresnel(N·V)^3` (không phụ thuộc θ, không cho thông tin về đáp án). Đá đẳng hướng hiện là "bóng đá tối có viền", không phải màn đen.
  2. **Bậc Thấp** (`?canh=2d` / `bac=thap`): hình đá 2D trong `ban-ui/canh-2d.ts` phải nhận `sang` (đã có `sangPC`), còn SVG thị kính **bỏ** `rect` phủ toàn đĩa (`phuToi`). Chỉ tô đá, nền giữ `TRUONG_TOI`.
  3. **Nhịp tắt.** `loeVach` sáng vạch khắc ≤ 300 ms khi qua góc tắt: tốt. Thêm đồ thị cực tiểu: một chấm nhỏ trên vành ở mỗi góc đã tắt (đã có `lanTat/can`; vẽ chấm theo góc thật). Người chơi thấy 4 chấm cách 90° (dị hướng) hay không chấm nào (đẳng hướng). Không chữ, không gợi ý tên.
- Chi phí:
  - Cao: +1 uniform, 0 draw call.
  - Vừa: như Cao (ADR theo giác).
  - Thấp: sửa SVG/2D, 0 GPU.
- Kiểm là xong (sau deploy):
  - `?dapan=hong-ngoc&thu=1&dc=phan-cuc&hinh=roi`, xoay 360°: chụp 0°/45°/90°, đá đổi sáng–tối, nền quanh đá không đổi. Đo độ chói nền chênh < 3%.
  - `?dapan=spinel`: thấy đường viền đá, loang mờ, xoay tấm trên sang song song thì sáng rõ.
  - `?dapan=pyrope` (không ADR): tối đều có viền.
  - Bậc Thấp cho cùng kết luận.

### Ưu tiên 3. Kính lưỡng sắc: hai ô phải là "ảnh của viên đá", không phải hai miếng màu

- Thật (K3): kính calcite cho hai ảnh của cùng một vùng đá nằm cạnh nhau. Thấy được thớ sáng tối, cạnh giác, chỗ màu đậm nhạt; chỉ màu khác nhau. Xoay kính 90° thì hai ô đổi màu cho nhau; ở 45° hai ô bằng nhau.
- Hiện trạng prod (đã chụp iolite, tanzanite, sapphire): hai chữ nhật tô phẳng (`veLuongSac` SVG, ngay cả `bac=cao`). Trông như ô chọn màu trong UI, không như nhìn vào đá. Lúc mở kính, góc 0° thường rơi đúng vị trí hai ô bằng nhau (tanzanite 0°: hai ô cùng tím lam): lần nhìn đầu tiên luôn "giống nhau".
- Local: `thi-kinh-gl.ts` nhân màu ô với độ chói tương đối của RT nhìn từ lỗ vào (Cao 128×148, Vừa 64×74). Đúng hướng. Đề xuất thêm:
  1. **Góc mở đầu**: `phiLs(ca)` lệch hướng 0° của kính khỏi bội 45° của trục đá, để lần nhìn đầu chưa bao giờ ở đúng điểm bằng màu (giữ ngẫu nhiên, tránh khoảng ±10° quanh 45°+k·90°). Không lộ đáp án: đá không đa sắc vẫn bằng màu ở mọi góc.
  2. **Bậc Thấp**: thay `rect` phẳng bằng `<pattern>` vẽ sẵn một hình giác (6–8 đa giác tĩnh trong `thi-kinh.ts`, độ sáng 0,75–1,15). Nhân với `tt.mau` qua `fill` + `mix-blend-mode: multiply`. Hai ô dùng **cùng** pattern: chỉ màu khác nhau.
  3. **Viền ô**: khe 0,6 đơn vị màu `#0d0d0f` giữa hai ô (đã có). Thêm khung mảnh `#3a3a3a` để ô sáng (aquamarine "gần không màu") không chảy vào nền.
- Chi phí:
  - Cao: 0 (đã có RT).
  - Vừa: 0.
  - Thấp: 1 pattern SVG tĩnh, không tính lại mỗi khung.
- Kiểm là xong:
  - Ảnh chụp `?dapan=tanzanite&dc=luong-sac` ngay khi mở: hai ô khác màu ΔE ≥ 4.
  - Xoay 90°: đổi chỗ. `?dapan=spinel`: luôn bằng nhau.
  - Bậc Thấp thấy hình giác trong ô.

### Ưu tiên 4. Kính lúp: nhân đôi cạnh giác và độ sâu đọc được

- Thật: bài peridot, K1. Cạnh giác đáy nhân đôi ở đá lưỡng chiết cao; kim cương không. Bao thể ở các độ sâu khác nhau, lấy nét lần lượt.
- Hiện trạng prod (đã chụp zircon `hinh=roi`):
  - Mặt giác xanh lớn phẳng, một vùng tối tam giác.
  - Không bao thể ở lấy nét 20/35/50/65/80. Không cạnh đôi.
  - Phóng 2,5×: máy quay đi xuyên vào trong khối, mặt giác bị cắt.
  - Dòng hướng dẫn kẹt "Ảnh mờ: chỉnh núm lấy nét." dù đã đổi núm (đặt bằng `input` event; có thể chỉ cập nhật khi kéo thật).
  - Đá thô (`hinh=tho`) trông như khối đục nhám (bump mạnh), không giống đá trong.
- Cách làm:
  1. **Near plane**: `src/3d/ban/may-quay.ts` chế độ kính lúp. Kẹp khoảng cách máy quay ≥ `banKinh·1,15` theo mức phóng, hoặc giảm FOV thay vì tiến lại gần. Phóng = đổi `fov` (2,5× → fov/2,5).
  2. **Nhân đôi cạnh giác bậc Vừa** (local chỉ có ở Cao, BVH): trong `khuc-xa-gia.ts` (đường giả dùng ở Vừa) lấy mẫu môi trường / mặt giác đáy hai lần, lệch `lechNhanDoiBvh(q)` theo hướng trục quang chiếu lên màn. Trộn 0,5/0,5 chỉ trên đường cạnh (cạnh lấy từ `fwidth` của chỉ số mặt giác). Thêm 1 lần đọc texture.
  3. **Bậc Thấp**: vẽ một lớp đường cạnh giác đáy tĩnh (SVG hoặc `LineSegments`), bản sao lệch theo `lechNhanDoi`, mờ 0,5. Chỉ khi `nhanDoi`.
  4. **Độ dễ tìm bao thể**: hiện tại `NET_DU = 4`, `NET_MO = 24` trên thang 100, cộng cửa sổ góc. Đề xuất cho **thấy mờ** bao thể ở mọi góc khi lớp đang nét (độ đục 0,35). Cửa sổ góc chỉ làm kim **loé** (vệt sáng `CUONG_VET_SANG`). Luật ghi sổ giữ nguyên (`lopNet` + cửa sổ góc), nên không giải hộ, chỉ đỡ mò mù.
  5. **Đá thô**: giảm bump trong `vat-lieu-da.ts` cho mặt thô (độ nhám 0,55 → 0,35, cường độ bump giảm một nửa) để còn thấy xuyên.
- Chi phí:
  - Cao: 0 (đã có).
  - Vừa: +1 texture fetch/điểm ảnh của đá.
  - Thấp: +1 draw call đường cạnh khi ở chế độ lúp.
- Kiểm là xong:
  - `?dapan=zircon&dc=kinh-lup&hinh=roi&bac=vua`: chụp ở lấy nét đúng, thấy cạnh đáy thành hai đường song song.
  - `?dapan=kim-cuong`: một đường.
  - Phóng 2,5× không cắt vào đá.
  - Đổi núm bằng bàn phím cũng cập nhật dòng hướng dẫn.

### Ưu tiên 5. Khúc xạ kế: chữ số đọc được và một quy ước sáng / tối

- Thật (K2): vùng tối phía trên, sáng phía dưới; mép bóng là số đọc.
- Hiện trạng (prod, đã chụp desktop và 375 px):
  1. **Số thang đen trên vùng tối**: `fill="#000" fill-opacity=".8"` trên nền `#14160f`, tương phản ≈ 1,1:1. Trên 375 px các số 1,62–1,65 gần như mất. Đường kính thị kính ≈ 72% cạnh ngắn ≈ 230 px, cỡ chữ 4,6/100 ≈ 10,6 px.
  2. **Thang nhỏ dưới bảng điều khiển (`.bt-truong`) ngược quy ước**: sáng ở chiết suất thấp (trái), tối ở cao (phải). Thị kính thì tối ở chiết suất thấp (trên). Người chơi học một quy ước ở thị kính, thấy quy ước ngược ở thanh.
  3. Cửa sổ thang 0,10 chạy theo sợi chỉ. Ở 1,50 với tourmaline cả đĩa tối, không có mép. Đúng vật lý nhưng phải mò; thanh nhỏ (desktop) đã cho thấy cả thang. Trên điện thoại không thấy thanh nhỏ trong ảnh chụp.
  4. Prod: `.tk-o` đứng ở `opacity: 0.505` sau khi mở (pane trình duyệt đang chạy nền). Vân gỗ hiện xuyên qua thị kính, giảm tương phản. Cần kiểm lại ở tab thật đang hiện. Nếu lặp lại thì `transition` không chạy hết: đặt `opacity: 1` sau `transitionend` hoặc sau `setTimeout(300)`.
- Cách làm:
  - Số thang: `thi-kinh.ts` `veKhucXa` và nhãn số trong `thi-kinh-gl.ts`. Chữ trắng `#f3ece2` với viền `paint-order: stroke; stroke:#000; stroke-width:.6`. Đọc được trên cả vùng tối lẫn vùng vàng sáng. Cỡ 5,2 khi `--tk-co` < 260 px.
  - Thanh nhỏ: `ban-tham-dinh.css` `.bt-truong` đổi gradient thành `#1b2016 0 mep, #8a9a7c mep mep2, #e6f3d8 mep2`. Cùng chiều với thị kính: thấp tối, cao sáng. `[data-otl]` đã đúng chiều.
- Chi phí: Cao/Vừa/Thấp = CSS/SVG, 0 GPU.
- Kiểm là xong:
  - Đo tương phản số thang ≥ 4,5:1 trên cả hai vùng (devtools hoặc script lấy mẫu điểm ảnh).
  - Ảnh 375 px đọc được mọi số.
  - Thanh nhỏ và thị kính cùng chiều: tối ở số nhỏ.

---

## 4. Chuyển động chung

| Hạng mục | Hiện tại (code) | Nhận xét | Đề xuất |
|---|---|---|---|
| Dụng cụ vào giữa bàn | `tap-trung.ts`: cung ≤ 400 ms (`MS_VAO`), lần đầu 450, lặp 150; giảm chuyển động: đặt thẳng | Ổn | Giữ |
| Thị kính mở | `thi-kinh.css`: opacity + scale 250 ms ease-out; giảm chuyển động 150 ms opacity tuyến tính | Ổn, nhưng xem lỗi kẹt opacity 0,5 (5.4) | Thêm chốt `transitionend` |
| Đổi màu ô lưỡng sắc | GL damp 15%/khung; giảm chuyển động: ngay | 15%/khung phụ thuộc tốc độ khung (120 Hz nhanh gấp đôi 60 Hz) | Dùng `lamMuot(…, dt, tau=0,08)` sẵn có trong `cong-thuc.ts` |
| Vạch khắc loé khi qua góc tắt | ≤ 300 ms | Ổn, là dấu hiệu duy nhất ngoài độ sáng | Thêm chấm cực tiểu (Ưu tiên 2.3) |
| Sáng / tối kính phân cực | Tính tức thời theo góc (không hoạt cảnh) | Đúng: hiện tượng là hàm của góc, không phải của thời gian | Giữ |
| Xoay đá / kính | Theo tay kéo, không quán tính | Đúng cho thao tác đo | Giữ; bàn phím (←/→ bước 15°) để dò góc tắt chính xác |
| Giảm chuyển động | 48 chỗ đọc `prefers-reduced-motion` / `ui.giam` | Phủ tốt | Kiểm cả damp GL (đã có) |

Điều làm "animation kém" chủ yếu **không** nằm ở thời lượng hay easing. Nó nằm ở **nội dung hình**: miếng phẳng
thay cho ảnh đá (lưỡng sắc, phân cực prod), dữ liệu tắt mất hiện tượng (D1, D2), số không đọc được (khúc xạ kế).

## 5. Màn điện thoại 375 px (đã chụp khúc xạ kế peridot)

- Không tràn ngang (`scrollWidth` = 375).
- Thị kính ≈ 230 px; số thang ≈ 10,6 px; số trên vùng tối không đọc được (5.1).
- Nút "Rời mắt khỏi thị kính" lớn, rõ. Bảng dụng cụ 2 cột đủ vùng chạm.
- Kính lúp, kính phân cực trên 375 px chưa chụp; nên chụp lại sau deploy đợt 3D, nhất là ADR và cạnh đôi. Hai hiện tượng này mảnh, dễ mất ở mật độ điểm ảnh thấp.
- Bảng điều khiển đổi bề rộng theo chữ ("Xoay 0° / 90°" ↔ "Buông tay để ghi."): đã thấy khung `.bt-dk` rộng khác nhau giữa các dụng cụ / trạng thái. Đây là lỗi "padding giật trái phải" chủ dự án nêu. Cho nhóm UI: cố định bề rộng khung (`inline-size` theo sân khấu), `font-variant-numeric: tabular-nums` cho số độ, dòng trạng thái `min-block-size` một dòng và `text-wrap: nowrap; overflow: hidden; text-overflow: ellipsis` hoặc đặt cố định 2 dòng.

## 6. Thứ tự làm đề xuất

1. D1 + D2 (dữ liệu, `bang-kiem-dinh.ts`, `tinhKhucXa` truyền `nBeta`): mở lại phép thử lưỡng sắc cho sapphire / tourmaline và phép thử đơn trục / lưỡng trục. Không tốn GPU.
2. Khúc xạ kế: chữ số, chiều thanh nhỏ (CSS/SVG nhỏ).
3. Deploy đợt 3D local rồi chụp lại kính phân cực và lưỡng sắc theo mục "Kiểm là xong". Bổ sung viền đá khi tối và góc mở đầu lưỡng sắc.
4. Kính lúp: near plane / FOV, nhân đôi bậc Vừa, bao thể thấy mờ khi nét.
5. D3 (thêm chữ nhân đôi vào bài, có nguồn) qua Keystatic.
