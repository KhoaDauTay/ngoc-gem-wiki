# Kính phân cực: hình nhìn thấy trong dụng cụ

Báo cáo nghiên cứu (chỉ đọc, không sửa mã). Ngày 2026-12-06.
Phạm vi: `src/3d/ban/dung-cu/phan-cuc.ts`, `src/3d/da/phan-cuc-da.ts`, `src/3d/da/vat-lieu-da.ts`, `src/3d/ban/bo-cuc.ts`,
`src/3d/ban/may-quay.ts`, `src/game/ban-ui/thi-kinh.ts` (`vePhanCuc`), `src/3d/ban/thi-kinh-gl.ts`, `src/game/ban-tham-dinh.ts`.

## 0. Đã xem gì

Bản đang chạy (https://ngoc-gem-wiki.vercel.app/phong-kiem-dinh/ca-kiem-dinh/, khung 1024×768, DPR 1):

| Ca | Thấy |
|---|---|
| `?dapan=hong-ngoc&thu=1&dc=phan-cuc&bac=cao`, 0° | Thị kính tròn đen kịt. Không thấy viên đá, không thấy giác. Vành SVG có 24 vạch, kim vàng ở 0°, huy hiệu "0/2". Bảng điều khiển ghi "Qua góc tắt 0/2". |
| Cùng ca, xoay 45° | Cả lòng thị kính là **một đĩa hồng phẳng** (khoảng `#f0c0c8`) phủ kín, không có mép đá, giác hay bóng. Đúng lời chê "chỉ thấy đĩa màu phẳng, máy quay quá gần". |
| `?dapan=spinel…&bac=cao`, 25° | Đen kịt như ruby ở 0°. Bảng ghi "Xoay 25° / 180°". Không có điều khiển tấm trên. |
| `?dapan=almandine…&canh=2d`, 45° | Cảnh 2D đỡ hơn: thấy hình viên đá mài giác đỏ sẫm, mờ trên nền đen. Bảng ghi "Xoay 45° / 180°". |
| Rời thị kính (3D) | Cảnh bàn đẹp, viên ruby khúc xạ tốt. Chỉ hình trong dụng cụ là kém. |

Bản đang chạy cũ hơn mã trên máy. Mã trên máy (chưa commit, đợt A6) đã có: trường tối theo cos²α, tấm trên xoay được
(thanh "Góc tấm trên", nấc 0°/90°), máy quay lùi xa `[0, 5.8, 2.1, 28]`, đá thu còn `TI_LE_PHAN_CUC = 0.45`, và lượt vẽ cộng sáng
`phan-cuc-da.ts` (I theo θ, Fresnel, đường sáng qua giác, ADR bằng nhiễu). Báo cáo đánh giá **cả hai** bản: phần A6 đã giải quyết
thì chỉ nêu cách kiểm, phần còn thiếu thì đề xuất.

Số liệu dùng: chỉ lấy từ dữ liệu game (`dangHuong`; `quangTinh` từ hàng "Quang tính" hoặc suy từ hệ tinh thể; `phanCucDiThuong` {yeu};
danh sách `KHONG_DUNG_PHAN_CUC`). Theo chữ bài, các bài có câu về phân cực dị thường: almandine, cassiterite, fluorite, hessonite,
hổ phách, jeremejevite, lapis-lazuli, rhodolite, sapphirine, spessartite, sphalerite, spinel, taaffeite, tsavorite, tugtupite,
vesuvianite (`xuat-du-lieu.ts` chỉ giữ cho đá đẳng hướng). 62 bài có hàng "Quang tính".

Nguồn hiện tượng thật:
- [N1] The Gemology Project, *Polariscope* (gemologyproject.com/wiki), đã là nguồn của bài Kiểm định 3.
- [N2] Bài của site `/chu-de/kiem-dinh-3-kinh-phan-cuc-va-luong-sac/` (bảng "Đọc kết quả", "Bẫy lớn nhất", "Hình giao thoa").
- [N3] LibreTexts Gemology 16.13 *Spinel* (biên soạn từ The Gemology Project): spinel tổng hợp Verneuil tắt sáng kiểu "tabby",
  tức lưới vằn chéo mịn đổi khi xoay; spinel tự nhiên và spinel tổng hợp nóng chảy có thể tắt dị thường yếu.
- [N4] GIA Lab Notes, G&G Spring 2016 (spinel tổng hợp xanh): spinel Verneuil có lưỡng chiết dị thường mạnh do dư Al₂O₃.
- Kiểu vằn "rắn" (snake) chưa tìm được nguồn nói rõ là hiện tượng tắt sáng, nên báo cáo không dùng tên này.

---

## Đề xuất 1 (gấp nhất). Bỏ các chỗ game giải hộ

**Thật** [N1, N2]: kính phân cực không có gì "tích" hay "báo" khi đá qua góc tắt. Người xem tự đếm số lần tối.

**Hiện trạng**: dòng tiến độ, âm thanh và vạch loé tách đá theo đáp án trước khi người chơi kịp nhìn:
- `ban-tham-dinh.ts:1320`: đá dị hướng hiện "Qua góc tắt n/2", đá đẳng hướng hiện "Xoay x° / 180°". Vừa mở dụng cụ là biết
  đáp án (đã thấy trên bản chạy: ruby hiện "Qua góc tắt 0/2", almandine và spinel hiện "Xoay …° / 180°").
- `ban-tham-dinh.ts:1286–1294`: `phatAm('tick')` và `canh.khoanhKhac('cheo')` (vạch khắc loé, `PhanCuc3D.loeVach`) **chỉ** chạy khi
  `dangHuong === 'di-huong'`.
- `thi-kinh.ts` `vePhanCuc`: huy hiệu `lanTat/can` ("0/2") trong thị kính. Số lần tắt sáng là kết luận, không phải hiện tượng.

**Cách làm**:
1. `capNhatXoay()` dòng 1320: mọi đá hiện cùng một dòng `Xoay ${min(360, daXoay)}° / 360°` (bài [N2] bảo xoay đủ 360°).
   `duDieuKienPhanCuc()` dòng 1348: mọi đá cùng điều kiện `daXoay >= 360` (hoặc cùng 180°; chọn một và ghi vào `decision.md`).
2. `doiGoc()`: vạch khắc loé và tiếng tick ở **mọi** bội 90° của đĩa mẫu cho mọi đá (coi như nấc cơ học của đĩa xoay), hoặc bỏ hẳn.
   Nên chọn "mọi đá": người chơi vẫn biết đĩa đang ở 0/90/180/270° để so sáng tối, mà không lộ đáp án.
3. `TrangThaiThiKinh['phan-cuc']` (`ban-ui/hop-dong.ts:107`): bỏ `lanTat`, `can`; `vePhanCuc` bỏ `<rect>` và `<text>` của huy hiệu.
   `st.lanTat` vẫn giữ nội bộ nếu cần (ví dụ cho màn kết).

**Chi phí**: không đổi ở cả ba bậc (chỉ logic và chữ).
**Kiểm là xong**: mở `?dapan=hong-ngoc&thu=1&dc=phan-cuc` và `?dapan=almandine&thu=1&dc=phan-cuc`, xoay cùng 45°: chữ trên bảng,
âm thanh và thị kính giống hệt nhau, chỉ khác độ sáng viên đá. Trong `ban-tham-dinh.ts` không còn nhánh `dangHuong === 'di-huong'`
nào quyết định chữ, âm thanh hay hình.

---

## Đề xuất 2. Bỏ thị kính tròn cho kính phân cực; nhìn xuống tấm phân tích như thật

**Thật** [N1]: kính phân cực để bàn được nhìn thẳng bằng mắt từ trên tấm trên, không có thị kính. Người xem thấy vòng sáng (hoặc tối)
của tấm, viên đá nằm giữa, mép đá và giác hiện ra nhờ ánh đèn phòng phản trên mặt đá.

**Hiện trạng**: bản chạy phủ một khung SVG tròn bằng 72% cạnh ngắn (`thi-kinh.ts`: vành đen, 24 vạch, kim) lên cảnh 3D, trong khi
cảnh 3D đã có vành thép, thang 0–90° và vạch khắc trên đĩa. Kết quả là **hai bộ vành chồng nhau** và đá bị phóng thành đĩa phẳng.
A6 đã lùi máy quay (`bo-cuc.ts` `VI_TRI_CAMERA['phan-cuc'] = [0, 5.8, 2.1, 28]`, đá ≈ 34% chiều cao khung) nhưng vẫn mở khung SVG.

**Cách làm**:
- `ban-tham-dinh.ts` quanh dòng 863 (chỗ dựng `TrangThaiThiKinh` cho `phan-cuc`): ở cảnh 3D (`sanKhau.dataset.kieu === '3d'`) thì **không mở**
  `thiKinh.mo()`. Giữ thị kính SVG cho cảnh 2D (ở đó nó đang làm tốt) và cho bậc Thấp nếu cần.
- Hướng đá đã có vạch khắc trên đĩa (`phan-cuc.ts` `vach`) và tai vặn, hướng tấm trên đã có thang 0–90° trên vành: đủ dùng.
- `bo-cuc.ts`: giữ `[0, 5.8, 2.1, 28]`; thêm kiểm tỉ lệ: vành tấm trên (r = 1) chiếm 60–75% cạnh ngắn khung, đá chiếm 30–40%.
  `RONG_CAN['phan-cuc'] = 1.25` đã lo trường hợp điện thoại dọc.
- Thêm viền tối nhẹ ở mép khung (vignette) trong hậu kỳ khi đang dùng kính phân cực, để mắt dồn vào vòng tấm (`nen/hau-ky.ts`, một uniform
  cường độ; bậc Thấp bỏ).

**Chi phí**: Cao/Vừa: bớt một lớp SVG, vignette gần như 0 (lượt hậu kỳ đã có sẵn). Thấp: không đổi.
**Kiểm là xong**: chụp `?dapan=hong-ngoc&thu=1&dc=phan-cuc&bac=cao` ở 1024×768 và 375×812: chỉ thấy một vành tấm trên, đá ở giữa
có mép giác rõ, không có vòng SVG thứ hai. Thêm kiểm tỉ lệ đá/khung vào `bo-cuc.test.ts`.

---

## Đề xuất 3. Ở góc tắt vẫn thấy viên đá: thân tối, mép giác sáng

**Thật** [N1, N2]: đá đẳng hướng "giữ tối" nghĩa là ánh sáng **đi xuyên qua** bị tắt; mặt đá vẫn phản ánh đèn phòng nên vẫn thấy hình
viên đá (mép, mặt bàn). Người xem phân biệt được "đá đang tối" với "không có đá".

**Hiện trạng**: trên bản chạy, ruby ở 0°, spinel và garnet ở cảnh 3D đều đen kịt, không thấy viên đá. Trong mã A6, thân đá là
`color × PC_MAU (0.1)`, `envMapIntensity × PC_MT (0.3)`, trường 0.05: vẫn gần như hoà vào nền. Cảnh 2D thì thấy giác.

**Cách làm** (`vat-lieu-da.ts` `apDung`, `phan-cuc-da.ts`):
- Tách phản xạ mặt khỏi màu thân: ở chế độ `phan-cuc`, vẫn hạ `color` thân như hiện nay nhưng **giữ** phần phản chiếu Fresnel của
  `MeshPhysicalMaterial` (`envMapIntensity` ≈ 0.6 thay cho 0.3, giữ nguyên `specularIntensity`). Môi trường khi dùng kính phân cực
  là phòng tối có một dải sáng trên cao (`nen/moi-truong.ts`, đã có hướng đèn): giác vương miện loé mảnh, mặt bàn có vệt phản chiếu,
  thân đá vẫn đen.
- `phan-cuc-da.ts` giữ nguyên I; lượt cộng sáng không đổi, nên sáng/tối theo góc vẫn là thứ duy nhất để đo.
- Bậc Thấp (`hieu-ung/index.ts` `phanCuc`): emissive vẫn nhân `0.15 + 0.85·sang`, thêm một mức phản chiếu tối thiểu tương tự.

**Chi phí**: Cao/Vừa/Thấp: chỉ đổi uniform, không thêm draw call.
**Kiểm là xong**: chụp almandine (cảnh 3D) xoay 0°, 45°, 90°: độ chói trung bình **thân** đá < 0.08 ở mọi góc, mép giác có ít nhất
một vệt > 0.3, viền đá tách khỏi trường tối (đọc `readPixels` vùng đá so với vùng trường: chênh ≥ 0.03).

---

## Đề xuất 4. Nhịp sáng–tối bốn lần mỗi vòng thật rõ

**Thật** [N1, N2]: giữa hai kính bắt chéo, đá lưỡng chiết sáng tối bốn lần mỗi 360°: tối hẳn ở 0/90/180/270°, sáng nhất ở 45°.
Với ánh trắng qua đá dày, chỗ sáng gần trắng pha màu thân đá, các giác sáng không đều nhau.

**Hiện trạng**: trên bản chạy, ở 45° chỉ có một đĩa hồng phẳng đều, không biết ánh sáng đến từ đâu. Mã A6 dùng
`I = cos²β − sin2θ·sin2(θ−β)·sin²(δ/2)` (`cong-thuc.ts doSangPhanCucDu`), δ = π/2 cho đá dị hướng (`ban-tham-dinh.ts DELTA_DI_HUONG`),
bù phơi `buPhoi` ≤ 2: công thức đúng, có Fresnel và đường sáng qua giác. Chỗ còn yếu: mỗi lần nhấn phím mũi tên xoay 5°; kéo nhanh thì
lúc tối chỉ lướt qua 1–2 khung hình.

**Cách làm**:
- Giữ công thức. Thêm **độ trễ thị giác**, chỉ ở hình chứ không ở số đo: trong `phan-cuc-da.ts`, làm mượt `uTheta` (damp τ ≈ 60 ms)
  khi đá quay nhanh hơn 90°/s, để không nhảy qua góc tối. Khi bật giảm chuyển động thì tắt.
- Đường sáng `pcNguon` = `mix(0.22, 1.0, smoothstep(-0.1, 0.75, -d.y))` làm các giác cạnh sáng đều quá. Hạ mức sàn 0.22 xuống 0.1 để
  giác ló ngang tối hẳn: ở 45° viên đá có các giác sáng tối xen kẽ, nhìn ra ngay là vật mài giác chứ không phải đĩa.
- Đá dị hướng chỉ sáng đúng màu thân (`uHap`), không thêm màu giao thoa: theo [N1], màu giao thoa tuỳ bề dày nhân lưỡng chiết; đá mài
  giác dày cho màu bậc cao, gần trắng. Giữ như A6.

**Chi phí**: Cao: không thêm (vòng nảy 3 lần đã có). Vừa: như Cao (Vừa chỉ khác ở ADR). Thấp: emissive, không có giác, nhưng nhịp vẫn rõ
vì cả viên sáng tối.
**Kiểm là xong**: `?dapan=hong-ngoc&thu=1&dc=phan-cuc&bac=cao`, chụp ở 0/22/45/67/90°: độ chói thân đá đi tối → sáng → tối, tỉ số
45°/0° ≥ 8. Ở 45° các giác sáng khác nhau (độ lệch chuẩn độ chói giữa các giác ≥ 0.1). Trong `phan-cuc-da.test.ts` (đã có `doSangDiem`),
thêm ca θ = 0 cho I < 0.02 và θ = 45° cho I ≥ 0.45 (sau `buPhoi`).

---

## Đề xuất 5. Phân cực dị thường (ADR) phải trông như vằn căng, khác hẳn đá dị hướng

**Thật** [N1, N2, N3, N4]: đá đẳng hướng bị căng sáng loang lổ. Các mảng tối không quét đều bốn lần mà uốn lượn, đổi hình khi xoay.
Xoay tấm trên sang song song thì đá sáng hẳn lên, còn đá dị hướng gần như không đổi. Spinel tổng hợp Verneuil có lưới vằn chéo mịn
kiểu "tabby" [N3]; spinel tự nhiên tắt dị thường yếu [N3]. Garnet đỏ là bẫy chính khi tách khỏi ruby [N2].

**Hiện trạng**: trên bản chạy, spinel đen kịt, không thấy ADR, không có tấm trên. Mã A6 đã có ADR (`uCheDo = 3`): φ và δ của mỗi điểm
lấy từ nhiễu giá trị 3D trơn (Cao) hoặc mỗi giác một giá trị (Vừa); δ = `0.64` (`yeu` 0.4) lấy từ `ban-tham-dinh.ts DELTA_ADR`.
Với δ = 0.64, chỗ sáng nhất khi bắt chéo chỉ đạt sin²(0.32) ≈ 0.10, nhân `HE_SANG_PC 1.7`, không có `buPhoi`: **gần như không thấy**.
Nhiễu trơn 2,3 chu kỳ/đơn vị cho ra mảng mờ to, không phải vằn.

**Cách làm** (`phan-cuc-da.ts`, nhánh `uCheDo >= 2.5`):
- Mẫu vằn: φ không lấy từ `pcNhieu(vPcP*2.3)` nữa mà từ nhiễu **kéo dãn** theo một hướng (dải căng):
  `k = vec3(dot(p,a)*6.0, dot(p,b)*1.5, p.z)`, với `a`, `b` là hai trục lấy từ hạt giống ca (`phiAdr`). δ theo dải:
  `b = 0.5 + 0.5*sin(dot(p,a)*14.0 + 3.0*pcNhieu(p*3.0))`. Kết quả là các vệt sáng dài, uốn lượn, cắt chéo qua giác; khi xoay đá,
  vệt sáng và vệt tối **trôi** đi chứ không tắt cùng lúc.
- Lưới chéo "tabby" chỉ dành cho mẫu có biến thể tổng hợp có căn cứ trong bài (`nguonGoc.bienThe` của spinel, nếu bài ghi tắt sáng
  tabby). Bài hiện chưa ghi thì **không** vẽ, giữ vằn chung. Cách vẽ: cộng hai họ dải theo `a` và `a⊥`. Không tự gán cho đá khác.
- Độ thấy: thêm hệ số riêng cho chế độ 3, `HE_SANG_ADR ≈ 3.5` (quy ước trình bày, ghi vào `decision.md` cạnh quyết định 8), để mảng
  sáng nhất khi bắt chéo đạt ≈ 0.3–0.4: thấy được nhưng vẫn mờ hơn đá dị hướng (≈ 1). Khi song song (β = 0) đá vẫn sáng đủ 1, nên phép
  thử "xoay tấm trên 90°" (`TI_SANG_HAN = 3`) vẫn cho tỉ số ≈ 1/0.35 ≈ 3. Cần chạy lại test để kiểm ngưỡng.
- Vừa: giữ "mỗi giác một giá trị" nhưng thêm dải theo `dot(n, a)`, để các giác kề nhau khác nhau theo một chiều chứ không ngẫu nhiên hoàn toàn.
- Thấp: emissive cả viên, không vẽ vằn; giữ đúng tỉ số song song/bắt chéo như số đo.

**Chi phí**: Cao: thêm khoảng 2 lần gọi nhiễu mỗi điểm ảnh (≈ 20 ALU) trên lượt cộng đã có, không thêm draw call. Vừa: băm theo giác,
gần như 0. Thấp: 0.
**Kiểm là xong**: với `?dapan=spinel&thu=1&dc=phan-cuc&bac=cao` và `?dapan=almandine…`: khi bắt chéo thấy vệt sáng dài mờ; xoay 360°
không có góc nào cả viên tối cùng lúc, cũng không có bốn nhịp đều; kéo "Góc tấm trên" về 0° thì cả viên sáng hẳn. So với
`?dapan=hong-ngoc`: ruby có bốn nhịp đều, kéo tấm trên về 0° thì gần như không đổi. Test: tỉ số song song/bắt chéo trung bình ≥ 3 ở
đá ADR, ≤ 1.5 ở ruby (hằng số đã có, cần chạy lại sau khi thêm `HE_SANG_ADR`).

---

## Đề xuất 6. Quả cầu hội tụ và hình giao thoa

**Thật** [N1, N2]: giữ đá ở chỗ loé màu, đặt quả cầu thuỷ tinh (conoscope) phía trên thì thấy:
- đơn trục: chữ thập tối đứng yên và các vòng màu đồng tâm;
- lưỡng trục: hai nhánh tối; khi xoay, hai nhánh tách ra và cong thành hyperbol (cong nhất ở 45°);
- thạch anh: hình "mắt bò", tâm không có chữ thập; song tinh Brazil ở thạch anh tím có thể cho hình xoắn bốn nhánh;
- màu các vòng theo thang Newton; đá càng dày, vòng càng dày đặc.
Hình chỉ hiện khi trục quang gần trùng hướng nhìn; lệch thì chỉ thấy một nhánh lướt qua.

**Hiện trạng**: chưa có. Giữa hai kính phân cực, đá đơn trục và đá lưỡng trục trông giống hệt nhau (chỉ có bốn nhịp sáng tối).

**Dữ liệu sẵn có** (không bịa số mới): `quangTinh.loai` ('don-truc' | 'luong-truc' | 'dang-huong') đọc từ hàng "Quang tính" hoặc suy từ
hệ tinh thể (`quangTinhCua`), đã truyền xuống 3D (`quangTinh3D`). Hình "mắt bò" chỉ cho họ thạch anh (bài Kiểm định 3 có nêu).
Dữ liệu không có 2V: dùng một khoảng cách hai cực cố định (quy ước trình bày, ghi vào `decision.md`) và không in số.

**Cách làm**:
- Dụng cụ: thêm bộ phận "quả cầu trên cần" vào `phan-cuc.ts` (Sphere r 0.18 bằng vật liệu thuỷ tinh trong cùng cần thép, 1–2 draw call).
  Bật tắt bằng một nút trong bảng điều khiển ("Quả cầu hội tụ"); hoạt cảnh hạ xuống 250 ms (khi giảm chuyển động thì đặt ngay).
- Hình: khi quả cầu hạ xuống, mở một khung tròn nhỏ vẽ hình giao thoa (như nhìn qua quả cầu). Bậc Cao/Vừa: thêm quad thứ ba trong
  `thi-kinh-gl.ts` (cùng cách vẽ đè bằng scissor như khúc xạ kế và lưỡng sắc). Fragment shader dùng toạ độ đĩa `p` (|p| ≤ 1),
  θ là góc đá, β là góc tấm trên:
  - Đơn trục: `Γ(r) = K·r²` (K theo quy ước, khoảng 3 vòng tới mép); nhánh tối `S = sin²(2(atan(p.y,p.x) − θ_k))` với θ_k là hướng tấm
    dưới (chữ thập **không** xoay theo đá); `I = S · sin²(π·Γ·550/λ)` tính ở λ = 650/550/450 nm cho ba kênh RGB, ra vòng màu kiểu Newton.
  - Lưỡng trục: hai cực ở `±m·R(θ)` (xoay theo đá); `Γ ∝ r₁·r₂` (đường Cassini); góc tắt `ψ = (φ₁ + φ₂)/2`, với φᵢ là góc nhìn từ cực i;
    `I = sin²(2(ψ − θ_k)) · sin²(πΓ…)`. Xoay đá thì hai nhánh chuyển từ chữ thập (0°) sang hai hyperbol (45°).
  - Thạch anh: như đơn trục, nhưng nhân độ tối chữ thập với `smoothstep(0.15, 0.35, r)` và tô tâm một màu đều (do xoay quang): ra tâm "mắt bò".
  - Tìm trục: độ lệch giữa trục quang và hướng nhìn lấy theo hạt giống ca. Hình dịch theo độ lệch đó; lệch lớn thì chỉ thấy một nhánh
    lướt qua khi xoay. Người chơi phải xoay đá tìm chỗ "loé màu" như bài dạy.
- Bậc Thấp và cảnh 2D: vẽ SVG trong `thi-kinh.ts`: 4–6 `circle` (màu lấy mẫu sẵn từ cùng công thức ở 3 bước sóng) và hai dải `path` tối
  (chữ thập hoặc hai hyperbol, tính bằng JS). Chỉ vẽ lại khi θ đổi.
- Ghi sổ: để bước sau. Nếu muốn có phép đo "Quang tính" (`ban.ts MaPhepDo`, `man-ket.ts`) thì phải quyết định riêng (tu-quyet-dinh),
  ngoài phạm vi báo cáo này. Bước đầu chỉ vẽ hình, không ghi gì; người chơi tự so với bài.
- Không ghi nhãn "đơn trục" hay "lưỡng trục" trên hình.

**Chi phí**: Cao/Vừa: thêm 1 quad (1 draw call, chỉ khi quả cầu hạ), khoảng 40 ALU mỗi điểm trong khung tròn chiếm ≈ 25% khung: không đáng kể.
Quả cầu 3D thêm 1–2 draw call. Thấp: SVG khoảng 10 phần tử.
**Kiểm là xong**: với `?dapan=sapphire` (đơn trục), `?dapan=topaz` (lưỡng trục), `?dapan=thach-anh-tim`, `?dapan=spinel`, hạ quả cầu ở góc
sáng nhất: sapphire cho chữ thập đứng yên khi xoay; topaz cho hai nhánh tách thành hyperbol ở 45°; thạch anh có tâm không chữ thập; spinel
không có hình (đẳng hướng, trường tối). Test JS cho hàm cường độ: ở tâm hình đơn trục I = 0, trên nhánh chữ thập I = 0, ở 45° bán kính 0.5 thì I > 0.

---

## Đề xuất 7. Đá vi tinh thể "luôn sáng"

**Thật** [N1, N2]: thể tập hợp vi tinh (chalcedony…) luôn sáng khi xoay; vật đục thì giữ tối dù không đẳng hướng.

**Hiện trạng**: `xuat-du-lieu.ts KHONG_DUNG_PHAN_CUC` gộp cả hai loại (`ma-nao`, `ngoc-bich`, `ngoc-bich-jadeite` là thể tập hợp bán trong;
`malachite`, `lapis-lazuli`, `ngoc-lam`, `howlite`, `mat-ho` là đá đục) và **từ chối** dụng cụ. Người chơi không bao giờ thấy hiện tượng
"luôn sáng", dù đây là một kết quả bài có dạy.

**Cách làm**:
- Tách danh sách thành `TAP_HOP_PHAN_CUC` (bán trong: ma-nao, ngoc-bich, ngoc-bich-jadeite; chỉ thêm đá khác khi bài ghi "thể tập hợp")
  và `DUC_PHAN_CUC` (vẫn từ chối như nay). Quyết định này đi qua `tu-quyet-dinh` và ghi vào `decision.md`.
- `phan-cuc-da.ts`: thêm chế độ `cd = 4`. Chia khối đá thành ô Voronoi 3D cỡ ≈ 0.04 (`vPcP*25`), mỗi ô có θ_c ngẫu nhiên, δ = π/2:
  `I = mean(sin²(2(θ+θ_c)))·0.5`. Trung bình gần như **không đổi** theo θ, chỉ có hạt lấp lánh mịn đổi chỗ khi xoay. Với đá bán trong,
  nhân thêm tán xạ (sáng mờ, không thấy giác phía sau).
- Thấp: emissive hằng ≈ 0.4 · màu thân.
- `ban-tham-dinh.ts sangPC`: nhánh tập hợp trả về hằng số. Chỉ thêm dòng sổ "luôn sáng" nếu chủ dự án muốn có phép đo mới (cần quyết định).

**Chi phí**: Cao: Voronoi 3D xét 27 ô lân cận, khoảng 60 ALU, chỉ trên đá tập hợp. Vừa: xét 8 ô lân cận (băm 2×2×2). Thấp: hằng số.
**Kiểm là xong**: `?dapan=ma-nao&thu=1&dc=phan-cuc&bac=cao`: xoay 360°, độ chói trung bình thân đá dao động < 10%, có hạt lấp lánh đổi chỗ.
`?dapan=malachite`: vẫn từ chối như cũ.

---

## Đề xuất 8. Thanh kéo "Góc tấm trên" không giật

**Hiện trạng**: `ban-tham-dinh.ts chuTren` (dòng 1103) đổi chữ giữa "45°", "90°, bắt chéo" và "0°, song song". Độ dài chữ thay đổi nên
khối điều khiển xô ngang (đúng lời chê "padding bị giật trái phải").

**Cách làm**: đặt chữ giá trị trong ô có `min-width` bằng chuỗi dài nhất (đơn vị `ch`, kèm `font-variant-numeric: tabular-nums`); chữ nấc
("bắt chéo"/"song song") đặt ở dòng riêng hoặc trong một ô cố định bên cạnh (`ban-tham-dinh.css`). Áp dụng chung cho thanh "Xoay mẫu".

**Chi phí**: chỉ CSS. **Kiểm là xong**: kéo từ 0 lên 90°, `getBoundingClientRect().left` của thanh không đổi.

---

## Thứ tự làm

1. Đề xuất 1 (bỏ giải hộ) và 8 (thanh kéo): việc nhỏ, sửa ngay được.
2. Đề xuất 2 và 3: bỏ khung SVG ở cảnh 3D, thấy được đá ở góc tắt. Xong bước này là hết lời chê "đĩa phẳng".
3. Đề xuất 4 và 5: nhịp sáng tối rõ, ADR thấy được và khác đá dị hướng.
4. Đề xuất 6 và 7: hình giao thoa, thể tập hợp luôn sáng (cần quyết định phạm vi).

Hết đợt thì chụp cùng một bộ 6 ca (`hong-ngoc`, `almandine`, `spinel`, `topaz`, `thach-anh-tim`, `ma-nao`) ở góc đá 0/45/90° và góc tấm trên
0/90°, đủ ba bậc, lưu vào `docs/3d/hinh-trong-dung-cu/anh/` để so trước và sau.
