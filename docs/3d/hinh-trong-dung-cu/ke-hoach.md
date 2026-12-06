# Hình trong dụng cụ + sửa lỗi UI: kế hoạch

Lập 2026-12-06. Gộp 5 báo cáo trong thư mục này (`kinh-lup`, `khuc-xa-ke`, `phan-cuc`, `luong-sac`, `nhan-dien`) và hai bản rà `docs/kiem-tra/ui-js-2026-12-06.md`, `ui-css-2026-12-06.md`.
Lời chê của chủ dự án: kính lúp, khúc xạ kế, kính phân cực, kính lưỡng sắc "animation hơi kém, khó nhận biết loại đá"; "thanh kéo thả ở dưới đổi chữ làm padding giật trái phải".

**Hiện trạng đã kiểm lại (bản chạy, commit `82be752`, đã deploy):** có thanh "Tấm trên", lượt vẽ `phan-cuc-da.ts`, thị kính GL. Vẫn còn:
- Kéo "Tấm trên" ở 375px: thanh nhảy dọc 23px (y 1286 → 1263), số chạy ngang 33px (x 160 → 193, rộng 82 → 48px). Ở 529px số chạy 48px.
- Kính phân cực vẫn giải hộ: hồng ngọc mở ra hiện "Qua góc tắt 0/2", almandine hiện "Xoay 0° / 180°".
- Không có lỗi console khi nạp. `scrollWidth` = 375.

Kết luận chung của 5 báo cáo: lỗi chính **không** nằm ở thời lượng hay easing. Nó nằm ở (1) dữ liệu tắt mất hiện tượng, (2) hình phẳng thay cho ảnh đá, (3) game giải hộ, (4) chữ số không đọc được.

Kế hoạch này nối tiếp `docs/phien-ban/hieu-ung-3d-ke-hoach.md`. Việc đã có ở đợt đó (trường tối cos²α, tấm trên, ADR nhiễu, RT lưỡng sắc, CoC, BVH nhân đôi) **không làm lại**, chỉ chỉnh. Các quyết định 1–9 của đợt đó giữ nguyên.

## 1. Việc 3D cho 4 dụng cụ, xếp theo mức giúp phân biệt đá

Ưu tiên **P1** = không có thì không phân biệt được cặp nhầm chính. **P2** = có nhưng khó thấy. **P3** = cho đủ hiện tượng bài dạy.
Bậc: C/V/T = Cao/Vừa/Thấp. "0" = không thêm draw call.

| # | Ưu tiên | Dụng cụ | Việc | Cặp nhầm được tách | File | Bậc, chi phí |
|---|---|---|---|---|---|---|
| 1 | P1 | Lưỡng sắc | D1: 9 đá đa sắc bị `daSac.lop = null` (sapphire, tourmaline, thạch anh vàng, apatite, brazilianite, cassiterite, diopside, malachite, orthoclase). Câu có hai tên màu hoặc từ cường độ, không có "không có" → `co` | sapphire / spinel lam, tourmaline / ngọc lục bảo | `bang-kiem-dinh.ts` | 0 |
| 2 | P1 | Khúc xạ kế | D2: đọc "đơn/lưỡng trục âm/dương" ở hàng Lưỡng chiết; truyền `nBeta` khi bài ghi (trường tuỳ chọn `chietSuatBeta`, có nguồn); không có thì không bịa | đơn trục / lưỡng trục: topaz / apatite, peridot / tourmaline | `bang-kiem-dinh.ts`, `keystatic.config.ts`, `content.config.ts`, `xuat-du-lieu.ts`, `ban-tham-dinh.ts` (`tinhKhucXa`) | 0 |
| 3 | P1 | Phân cực | Bỏ giải hộ: một dòng tiến độ, một điều kiện xoay (360°), tick và loé vạch ở mọi bội 90° cho mọi đá, bỏ huy hiệu `lanTat/can` | hồng ngọc / garnet / spinel (hiện lộ đáp án) | `ban-tham-dinh.ts`, `ban-ui/thi-kinh.ts`, `ban-ui/hop-dong.ts` | 0 |
| 4 | P1 | Phân cực | Cảnh 3D không mở thị kính SVG (hai vành chồng nhau); đá ở góc tắt vẫn thấy mép giác: giữ phản chiếu Fresnel (`envMapIntensity` ≈ 0,6), viền `0,04·fresnel³` không phụ thuộc θ. Bậc T bỏ `phuToi` (rect phủ cả đĩa), chỉ tô đá | "đá giữ tối" khác "không có đá" | `ban-tham-dinh.ts`, `da/vat-lieu-da.ts`, `da/phan-cuc-da.ts`, `ban-ui/thi-kinh.ts`, `bo-cuc.ts` | C/V/T: uniform, 0 |
| 5 | P1 | Kính lúp | Đ1: `kieuBaoThe` chi tiết hơn: `dai-mau-thang` (không còn vẽ dải màu tự nhiên thành vân cong Verneuil), `la-sen`, `ba-pha`, `hai-pha`, `ong`, `tinh-the-am`, `vanh-sao-tho`; cờ `kim3Huong` | sapphire / zircon (đang giống hệt), peridot, ngọc lục bảo, corundum tự nhiên / tổng hợp | `ban.ts`, `hop-dong.ts` (kiểu), `ban/index.ts` (truyền cờ) | 0 |
| 6 | P1 | Kính lúp | Đ3: bỏ cửa sổ góc bật/tắt cả bộ; bao thể khối (tinh thể, bọt, lá sen, ba pha) luôn hiện khi nét; chỉ mặt phản xạ (tơ, vết lành, nứt) loé theo `pow(dot(reflect(-L,N),V),8)`. Điều kiện ghi sổ giữ `doRo` | hết "trống trơn rồi bật cả loạt" | `ban-tham-dinh.ts` (`capNhatLup`), `da/bao-the.ts` | 0, +1 phép tính/fragment |
| 7 | P1 | Lưỡng sắc | ΔE đích theo mức bài ghi (rất yếu 5, yếu 8, vừa 16, mạnh 28, rất mạnh 40; quy ước trình bày): peridot "yếu" hiện đang chênh hơn hồng ngọc "mạnh" | đọc được yếu / rõ / mạnh | `hieu-ung/cong-thuc.ts` (hàm thuần), `ban-tham-dinh.ts` | CPU 1 lần/ca |
| 8 | P2 | Khúc xạ kế | Thị kính thấy **toàn thang** 1,35 → giới hạn khi mở; kéo sợi chỉ thì nội suy 200 ms sang cửa sổ 0,10. Thanh nhỏ `.bt-truong` đảo màu cho cùng chiều thị kính (thấp tối) hoặc bỏ phần tô | 6 đá mẫu cho 6 hình khác nhau ngay khi mở | `ban/thi-kinh-gl.ts` (`uCuaSo`, `uBuoc`), `ban-ui/thi-kinh.ts`, `ban-tham-dinh.ts`, `.css` | C/V: lấy mẫu lại bảng khi đổi cửa sổ; T: SVG |
| 9 | P2 | Khúc xạ kế | Kết quả âm: thang tối, vệt mờ chất lỏng (trần sáng 0,35), không phải mép bình thường | kim cương / zircon / sphalerite (âm) khác almandine 1,785 | `hieu-ung/cong-thuc.ts` (`matCatKhucXa`) | 0 |
| 10 | P2 | Khúc xạ kế | Xoay đá và kính phân cực **liên tục** (kéo, phím 5°, nút tween 300 ms); vạch ε trượt, ω đứng yên; đá quay theo trên lăng kính | đẳng hướng / đơn trục / lưỡng trục | `ban-tham-dinh.ts`, `ban/index.ts` (`datYaw`), `dung-cu/khuc-xa-ke.ts` | C/V: lấy mẫu bảng mỗi khung khi đang xoay; T: 30 Hz |
| 11 | P2 | Lưỡng sắc | Đơn trục: một trong ba hướng dọc trục c (hai ô bằng nhau), một 45°, một vuông góc (`heSoHuong`, chỉ đá có `quangTinh` từ bài) | hồng ngọc, sapphire, tourmaline / iolite, andalusite, tanzanite | `hieu-ung/cong-thuc.ts`, `ban-tham-dinh.ts` | 0 |
| 12 | P2 | Lưỡng sắc | Hai ô to (12–88 × 27–73), sát nhau, bỏ vạch đen giữa (mép mềm 0,4); `O_LS` export một chỗ cho SVG và GL. Bậc T và 2D: `<pattern>` giác chung cho hai ô (`multiply` 0,15–0,25), xoay theo yaw | đa sắc yếu (peridot, thạch anh tím) | `ban/thi-kinh-gl.ts`, `ban-ui/thi-kinh.ts` | 0; T: 1 pattern |
| 13 | P2 | Lưỡng sắc | Góc mở đầu lệch khỏi 45°+k·90° ±10° (lần nhìn đầu không bao giờ ở điểm bằng màu); không damp khi đang kéo; vạch 0/45/90/135° trên vành quay theo yaw | lần nhìn đầu không "giống nhau" giả | `ban-tham-dinh.ts` (`phiLs`), `ban/thi-kinh-gl.ts`, `ban-ui/thi-kinh.ts` | 0 |
| 14 | P2 | Kính lúp | Đ5: nhân đôi cạnh giác đáy bằng `EdgesGeometry` cạnh dưới gờ, `LineSegments2` × 2, lệch theo `luongChiet` × `|sin(trục c, V)|`; mọi bậc; chỉ đá `nhanDoi`. Zircon tách 3–4 px, peridot ≈ 2 px ở phóng 2,5× | zircon, peridot / kim cương, spinel | `dung-cu/kinh-lup.ts`, `hieu-ung/cong-thuc.ts` (hàm độ tách) | +2 draw call mọi bậc |
| 15 | P2 | Kính lúp | Đ2 vẽ lại 6 kiểu: `kim` (InstancedMesh 150–300 kim mảnh, đám phẳng, 0/60/120°), `bot` (viền tối, tâm sáng), `vet-nut` (gần vô hình, loé khi gặp góc), `dai-mau-thang`, `la-sen`, `ba-pha` | như #5 | `da/bao-the.ts`, `da/lop-bao-the.ts` | C/V: +4–6 draw call; T: ít instance |
| 16 | P2 | Kính lúp | Phóng = giảm FOV, không tiến máy quay vào đá (2,5× đang cắt vào khối) | — (lỗi hình) | `ban/may-quay.ts` | 0 |
| 17 | P2 | Phân cực | ADR thành vệt căng dài trôi khi xoay (nhiễu kéo dãn theo trục từ hạt giống), `HE_SANG_ADR` ≈ 3,5; sàn `pcNguon` 0,22 → 0,1 cho giác sáng tối xen kẽ ở 45°; damp `uTheta` 60 ms khi quay > 90°/s | spinel, almandine / hồng ngọc | `da/phan-cuc-da.ts` | C: ~20 ALU; V: băm theo giác; T: 0 |
| 18 | P3 | Kính lúp | Đ4: lớp bề mặt (bụi, xước đúng mặt `dinh`), tách lớp ±20, nhoè đá ở V bằng `uMoDa`, thị sai lớp khi rê chuột; Đ6 trường sáng nền đĩa sáng, trường tối nền đen | đọc độ sâu, dải màu | `da/lop-bao-the.ts`, `da/bao-the.ts`, `da/vat-lieu-da.ts`, `dung-cu/kinh-lup.ts` | V: 1 uniform |
| 19 | P3 | Khúc xạ kế | Ánh trắng: nhoè ×2, bão hoà giảm 50%, viền cả hai mép; đo điểm cabochon = đốm giọt dầu (`uDiem`); vạch nhoè khi chưa đậy nắp | — | `hieu-ung/cong-thuc.ts`, `ban/thi-kinh-gl.ts`, `ban-ui/thi-kinh.ts`, `ban-tham-dinh.ts` | 0 |
| 20 | P3 | Phân cực | Quả cầu hội tụ: chữ thập + vòng (đơn trục), hai nhánh hyperbol (lưỡng trục), mắt bò (họ thạch anh); quad thứ ba trong `thi-kinh-gl.ts`, T: SVG. Không nhãn, không ghi sổ | sapphire / topaz, thạch anh | `dung-cu/phan-cuc.ts`, `ban/thi-kinh-gl.ts`, `ban-ui/thi-kinh.ts`, `hieu-ung/cong-thuc.ts` | +1 quad khi hạ cầu |
| 21 | P3 | Phân cực | Thể tập hợp bán trong (mã não, ngọc bích) "luôn sáng" (Voronoi hạt), tách khỏi danh sách đá đục bị từ chối. Cần quyết định (tu-quyet-dinh) | mã não, ngọc bích / đá đục | `xuat-du-lieu.ts`, `da/phan-cuc-da.ts`, `ban-tham-dinh.ts` | C: ~60 ALU chỉ đá tập hợp |

Việc nội dung (qua file bài, có `nguon`, theo skill viet-bai-da-quy): màu trục đa sắc của iolite, tourmaline, topaz (đang dùng màu dự phòng); câu "nhân đôi cạnh giác" cho tourmaline, diopside, kunzite (quyết định 4 không tự suy ngưỡng).

**Dùng lại ở Xưởng** (`docs/lab/ke-hoach.md` 1.3, `src/xuong/hop-dong.ts`):
- Mọi công thức mới (ΔE đích, `heSoHuong`, độ tách nhân đôi, OTL, đốm điểm, cường độ giao thoa) đặt trong `hieu-ung/cong-thuc.ts`, thuần, không import three, có test node.
- `thi-kinh-gl.ts` và `ban-ui/thi-kinh.ts` chỉ nhận `TrangThaiThiKinh` (kiểu trong `ban-ui/hop-dong.ts`), không đọc `st` của `ban-tham-dinh.ts`. Cửa sổ thang, `O_LS`, `dangKeo` là trường của kiểu này.
- Dụng cụ 3D (`dung-cu/*.ts`) chỉ nhận `NguCanh` + `VatLieuChung`; không import `ban/index.ts`. Hàm mới (đường cạnh nhân đôi, quả cầu hội tụ) theo cùng luật.
- Bậc T/2D là bản đủ hiện tượng (Xưởng chạy 2D trước).

## 2. Lỗi JS và CSS cần sửa (đã gộp trùng)

Mức: **Nặng** = mất nội dung hoặc lộ đáp án. **Vừa** = giật dưới tay, đọc sai. **Nhẹ** = lệch hàng, thiếu nhỏ.

| # | Mức | Loại | Lỗi | Chỗ sửa | Cách sửa |
|---|---|---|---|---|---|
| L1 | Nặng | CSS | Ảnh `doc`/`vuong` trong thân bài không bao giờ tải (0×0, `fit-content` + lazy) | `src/components/AnhBai.astro` | Bề rộng xác định theo kiểu (`--r`, `--w-goc` trên figure), `img { width:100% }` |
| L2 | Nặng | JS | Phân cực lộ đáp án qua chữ, tiếng tick, vạch loé, huy hiệu 0/2 (= việc #3) | `ban-tham-dinh.ts`, `ban-ui/thi-kinh.ts` | Như #3 |
| L3 | Vừa | CSS/JS | **Thanh "Tấm trên" giật** (lỗi chủ dự án nêu): chữ nấc chung `<output>` với số; 375px nhảy 23px dọc, 33px ngang | `ban-tham-dinh.ts` (`chuTren`), `.css` (`.bt-nhan`, output) | Output chỉ số, `min-width:4ch; white-space:nowrap; tabular-nums`; "bắt chéo / song song" thành vạch nấc cố định hai đầu thanh (như "Nông / Giữa / Sâu") |
| L4 | Vừa | CSS | Luật chung mọi nhãn đổi theo thanh/nút: "Xoay đá 0°/45°", `[data-kx-goc]`, `[data-kx-pc-goc]`, dòng `[data-tien]` | `ban-tham-dinh.css` | `inline-block; min-width:4ch; text-align:end; tabular-nums`; `[data-tien]` `min-block-size` 2 dòng, không chung hàng flex với tiêu đề |
| L5 | Vừa | JS | Khúc xạ kế: bật "Kính phân cực" chèn nút "Xoay kính" giữa hàng, cả hàng xếp lại | `ban-tham-dinh.ts` | Luôn render, `visibility:hidden` + `disabled` khi tắt |
| L6 | Vừa | CSS | 375–768: giá dụng cụ nằm dưới bảng, nhảy tới 178px khi đổi dụng cụ | `ban-tham-dinh.css:30` | `grid-template-areas: 'phieu' 'san' 'gia' 'bang'` |
| L7 | Vừa | CSS | Thanh `.bt-truong` ngược quy ước sáng/tối với thị kính; `vungChi` đọc ngược | `.css:205`, `ban-tham-dinh.ts` | = việc #8 |
| L8 | Vừa | SVG | Số thang khúc xạ kế đen trên vùng tối (≈ 1,1:1), 375px không đọc được | `ban-ui/thi-kinh.ts`, `ban/thi-kinh-gl.ts` | Chữ `#f3ece2`, viền đen `paint-order:stroke`, cỡ 5,2 khi thị kính < 260px |
| L9 | Vừa | CSS | Bảng điểm trò đố xê dịch khi số đổi số chữ số; viền nút 1 → 2px | `phong-kiem-dinh.css`, `do-vui.ts` (`veBangDiem`) | Tách nhãn/số, `min-width` theo `ch`; viền thêm bằng `box-shadow inset` |
| L10 | Vừa | JS | Hộp xem ảnh: `AbortError: Transition was skipped` khi bấm nhanh | `src/components/HopAnh.astro:287,310` | `vt.ready.catch()`, `vt.finished.catch().finally()`, cờ đang chuyển; `showModal()` trước transition |
| L11 | Nhẹ | JS | Ca `?thu=1` được khôi phục khi mở ca thường | `ban-tham-dinh.ts` (`luuNgay`, `khoiPhucCa`) | Không lưu khi `cheDo` là `thu`/`tap` |
| L12 | Nhẹ | CSS | Nút "Xoay đá 0°", "Đổi hướng 1/3" xuống 2 dòng, lệch hàng | `ban-tham-dinh.css` | `.bt-nut-vi { white-space:nowrap; flex-direction:row }` |
| L13 | Nhẹ | CSS | Kính lúp: thanh Lấy nét và Phóng lệch 13px; dòng gợi ý kẹt "Buông tay để ghi." / "Ảnh mờ" khi đổi bằng bàn phím | `.css`, `ban-tham-dinh.ts` | Chừa hàng nhãn dưới cả hai thanh; cập nhật gợi ý ở `change` và phím |
| L14 | Nhẹ | JS | Thị kính kẹt `opacity 0,5` khi tab ẩn lúc mở | `ban-ui/thi-kinh.ts`, `thi-kinh.css` | Chốt `opacity:1` sau `transitionend` hoặc 300 ms |
| L15 | Nhẹ | JS | Bảng đối chiếu màn kết ghi "–", bảng lúc đo ghi "tuỳ mẫu" cho cùng ô | `ban-ui/man-ket.ts:46`, `ban-tham-dinh.ts` | Một hàm chung (đặt ở `man-ket.ts`, export) |
| L16 | Nhẹ | JS | Trò đố: Enter sau khi trả lời không sang câu; "Hết lượt" vẫn hiện gợi ý phím | `do-vui.ts:244,248`, `KhungDoVui.astro:44` | Focus "Câu tiếp" + `aria-describedby`; ẩn `[data-goi-y-phim]` |
| L17 | Nhẹ | CSS | Kho 375px: ô lọc cụt, ngăn Thư mục không phủ/không nút đóng/không `inert`; vùng bấm 30–33px; nhãn nhóm 4,05–4,48:1 | `src/components/Kho.astro` | Ô lọc dòng riêng; lớp phủ + nút Đóng 44px + `inert`; cao 2,75rem; ngưỡng chữ 4,5:1 |
| L18 | Nhẹ | CSS | Cột thông số trang đá cuộn trong cuộn | `src/pages/da/[slug].astro` | `sticky` chỉ trong `@media (min-height:56rem)`, bỏ `max-height` |
| L19 | Nhẹ | WebGL | `GL_INVALID_FRAMEBUFFER_OPERATION` zero size (Kho, lần nạp đầu, chưa tái hiện) | `src/3d/nen/renderer.ts` | Bỏ lượt vẽ khi drawing buffer có cạnh 0 hoặc `document.hidden` |

## 3. Chia file theo agent

Mỗi file một chủ; cần sửa file người khác thì gửi yêu cầu, không sửa chéo. Tên agent khớp vai của `hieu-ung-3d-ke-hoach.md` để không đụng nhau.

| Agent | File sở hữu | Việc |
|---|---|---|
| A1 Dữ liệu | `src/game/ban.ts`, `bang-kiem-dinh.ts`, `mau-da-sac.ts`, `xuat-du-lieu.ts`, `kiem-dinh.ts`, `keystatic.config.ts`, `src/content.config.ts`, `src/content/da/{iolite,tourmaline,topaz,diopside,kunzite}.mdoc`, `scripts/game/bao-cao-thong-so.mjs`, `scripts/kiem-noi-dung.mjs`, `decision.md` | #1, #2 (dữ liệu), #5, #21 (danh sách), nội dung; ghi quyết định (ΔE đích, `HE_SANG_ADR`, 360°, độ tách nhân đôi) |
| A2 Hàm thuần | `src/3d/hieu-ung/cong-thuc.ts` + test, `src/3d/hop-dong.ts` | ΔE đích (#7), `heSoHuong` (#11), OTL (#9), ánh trắng/đốm (#19), độ tách nhân đôi (#14), cường độ giao thoa (#20); kiểu `kim3Huong` |
| A3 Vật liệu đá | `src/3d/da/vat-lieu-da.ts`, `phan-cuc-da.ts` + test, `khuc-xa-gia.ts`, `khuc-xa-bvh.ts` | #4 (Fresnel, viền), #17, #18 (`uMoDa`, nền trường), #21 (shader) |
| A4 Bao thể, kính lúp | `src/3d/da/bao-the.ts`, `lop-bao-the.ts` + test, `src/3d/ban/dung-cu/kinh-lup.ts` | #6 (shader `phanXaMat`), #14 (đường cạnh), #15, #18 |
| A6 Thị kính, dụng cụ quang | `src/3d/ban/thi-kinh-gl.ts` + test, `dung-cu/khuc-xa-ke.ts`, `dung-cu/phan-cuc.ts`, `dung-cu/luong-sac.ts` | #8, #10 (mô hình), #12, #13, #19, #20 (GL, quả cầu), L8 (GL) |
| A8 Cảnh, máy quay | `src/3d/ban/index.ts`, `may-quay.ts`, `bo-cuc.ts` + test, `tap-trung.ts`, `src/3d/nen/renderer.ts` | #16, #4 (tỉ lệ khung phân cực), #10 (`datYaw` tween), truyền cờ #5, L19 |
| A9a Bàn: logic giao diện | `src/game/ban-tham-dinh.ts` | #2 (`nBeta`), #3, #6 (`capNhatLup`), #7, #10, #11, #13 (`phiLs`), L3 (chữ), L5, L11, L13 (JS) |
| A9b Bàn: CSS và SVG | `src/game/ban-tham-dinh.css`, `ban-ui/thi-kinh.ts`, `ban-ui/thi-kinh.css`, `ban-ui/hop-dong.ts`, `ban-ui/canh-2d.ts`, `ban-ui/man-ket.ts` | L3, L4, L6, L7, L8, L12, L13 (CSS), L14, L15; SVG của #3, #4 (bỏ `phuToi`), #8, #12, #13, #19, #20 |
| A11 UI ngoài bàn | `src/components/AnhBai.astro`, `HopAnh.astro`, `Kho.astro`, `src/pages/da/[slug].astro`, `src/game/do-vui.ts`, `KhungDoVui.astro`, `phong-kiem-dinh.css` | L1, L9, L10, L16, L17, L18 |
| A10 Đo, chụp | `scripts/game/do-3d/` (mới), `docs/3d/hinh-trong-dung-cu/anh/` (mới) | Chụp trước/sau, đo pixel, đo xô lệch, console, 375px (mục 4) |

10 agent. A9a và A9b chung một kiểu `TrangThaiThiKinh`: A9b là chủ `ban-ui/hop-dong.ts`, chốt kiểu ở đợt 0.

### Thứ tự đợt

| Đợt | Agent | Việc | Chặn gì |
|---|---|---|---|
| 0 | A10 | Chụp bộ ảnh **trước** (mục 4) trên bản chạy | mọi đợt sau |
| 0 | A1, A2, A9b | Dữ liệu #1 #2 #5; hàm thuần + test; chốt `TrangThaiThiKinh` (bỏ `lanTat/can`, thêm `cuaSo`, `dangKeo`, `O_LS`) | đợt 1 |
| 0 | A11 | L1, L10, L9, L16, L17, L18 (không đụng file 3D, chạy song song luôn) | — |
| 1 | A9a, A9b | Việc nhanh: #3, L3–L8, L11–L15 | — |
| 1 | A3, A4, A6, A8 | #4, #6, #12, #13, #16, #17, #8 (GL) | — |
| 2 | A4, A6, A9a, A8 | #7, #10, #11, #14, #15, #9 (nối hàm của A2 và dữ liệu của A1) | — |
| 3 | A2, A3, A4, A6, A9b | #18, #19, #20, #21 (sau quyết định của A1) | — |
| 3 | A10 | Chụp **sau**, đo đủ mục 4, so với ảnh trước; review theo `docs/phien-ban/README.md` | đóng đợt |

Mỗi đợt xong: `npm run kiem` sạch, test node xanh, `npm run build` + `npm run quet` (không dùng dev server để đo).

## 4. Tiêu chí xong (đo được)

Đo trên bản build hoặc bản deploy, `?thu=1`, ở 1280×800 và 375×812, bậc C/V/T (`?bac=`) và `?canh=2d`. Ảnh lưu `docs/3d/hinh-trong-dung-cu/anh/<da>-<dc>-<bac>-<goc>.png`.

| Nhóm | Tiêu chí | Cách đo |
|---|---|---|
| Ảnh mốc | Bộ đá: hồng ngọc, spinel, almandine, sapphire, zircon, peridot, tourmaline, thạch anh tím, topaz, kim cương, andalusite, iolite, ngọc lục bảo, mã não. Mỗi dụng cụ × C/T × góc 0/45/90° | A10 chụp trước và sau |
| Kính lúp | Sapphire, zircon, peridot, ngọc lục bảo cho 4 hình bao thể khác nhau; người chưa xem code ghép đúng sapphire↔tơ ba hướng, peridot↔lá sen, lục bảo↔ba pha, không nhầm sapphire/zircon. Bao thể khối thấy ở 0/45/90/135°; tơ loé ở 2–3 trong 4 góc. Zircon thấy 2 cạnh đáy cách 3–4 px (phóng 2,5×, C và V), kim cương 1. Phóng 2,5× không cắt vào đá. Kim ≤ 3 px rộng | Ảnh + đo pixel; test `kieuBaoThe` |
| Khúc xạ kế | Mở thị kính ở 1,500: spinel thấy mép ở ≈1,72 không cần kéo. Tourmaline xoay 0→90°: ω lệch < 0,0005, ε đi hết lưỡng chiết. Peridot (nếu bài có nβ) hai vạch cùng dịch. Kim cương/zircon: không vùng sáng > 0,35. Số thang tương phản ≥ 4,5:1 cả hai vùng. Thanh nhỏ cùng chiều thị kính | Test `cong-thuc`, lấy mẫu pixel, ảnh 375px đọc được mọi số |
| Phân cực | Hồng ngọc và almandine xoay cùng 45°: chữ, âm thanh, khung giống hệt, chỉ khác độ sáng đá. Hồng ngọc tỉ số sáng 45°/0° ≥ 8; giác ở 45° lệch chuẩn độ chói ≥ 0,1. Almandine/spinel thân < 0,08, mép giác ≥ 0,3, chênh đá–nền ≥ 0,03. ADR: song song/bắt chéo ≥ 3, hồng ngọc ≤ 1,5. Cảnh 3D chỉ một vành | `readPixels`; `grep "dangHuong === 'di-huong'"` trong `ban-tham-dinh.ts` không còn nhánh chữ/âm/hình |
| Lưỡng sắc | `daSac.lop == null` ≤ 3 đá. ΔE ở θ = φ trong ±15% đích; thứ tự peridot, zircon < lục bảo < hồng ngọc, tanzanite < andalusite. Spinel ΔE = 0 mọi góc, mọi hướng. Hồng ngọc hướng dọc trục ΔE = 0. Ảnh lúc vừa mở tanzanite ΔE ≥ 4. Bậc T: hai ô cùng hoa văn | Test node + đọc pixel ô |
| Không giật | Kéo mọi thanh 0 → max, bấm mọi nút đổi chữ 4 lần, bật/tắt kính phân cực: `getBoundingClientRect()` của thanh, nút, output đổi ≤ 1px (x, y, rộng). Đổi qua 6 dụng cụ ở 375: nút dụng cụ đầu tiên đứng yên. `PerformanceObserver('layout-shift')` = 0 trong lúc kéo | Script A10 |
| Console | 0 lỗi, 0 `unhandledrejection` khi nạp và khi dùng 4 dụng cụ (C, V, T, 2D), mở/đóng nhanh hộp xem ảnh 10 lần | `read_console_messages`, listener gắn sau khi nạp |
| 375px | `scrollWidth` = 375 mọi trạng thái; thị kính ≥ 230px; vùng bấm ≥ 44px trong bàn và Kho | Script A10 |
| Hiệu năng | Giữ mục 1 của `hieu-ung-3d-ke-hoach.md`: bậc V p95 ≤ 20 ms khi dùng dụng cụ; thêm ≤ 8 draw call ở lúp, ≤ 3 ở phân cực; `programs.length` không tăng khi đổi góc | `?debug=hieu-nang` |
| Không giải hộ | Không chữ tên đá, tên quang tính, "đơn trục/lưỡng trục", số lần tắt trên màn khi đang đo; sổ chỉ ghi kết quả đo ngắn | Đọc DOM + ảnh |
| Dùng lại ở Xưởng | Hàm mới trong `cong-thuc.ts` không import three; `thi-kinh-gl.ts`, `ban-ui/thi-kinh.ts` không import `ban-tham-dinh.ts`; `dung-cu/*.ts` không import `ban/index.ts` | `grep` import |
