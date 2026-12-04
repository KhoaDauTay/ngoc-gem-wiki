# Đợt nâng cấp hiệu ứng 3D và dụng cụ: kế hoạch

Chạy **sau khi V15 xong**. Gộp 8 báo cáo nghiên cứu (kính lúp, khúc xạ kế, kính phân cực, kính lưỡng sắc, chất lỏng nặng, đèn UV, vật liệu đá, bàn và hậu kỳ). Toàn bộ 3D nằm ở `src/3d/` (không còn `src/game/ban-3d.ts`). Chi phí trong tài liệu này là ước lượng, chưa đo. Dùng three r181 và addon có sẵn trong `node_modules`, không dùng CDN, không dùng HDRI ngoài.

## 1. Mục tiêu đo được

Mọi phép đo dùng `?debug=hieu-nang` (HUD có thêm `renderer.info.render.calls`), Chrome giới hạn CPU 4× hoặc Pixel 7 thật.

| Nhóm | Tiêu chí |
|---|---|
| Khung hình | Bậc Vừa, chế độ đang dùng bất kỳ dụng cụ nào: p95 ≤ 20 ms, trung vị ≤ 16,7 ms. Tự hạ bậc nhiều nhất 1 lần |
| Không giật | Sau `chuanBiCanh`, lần đầu mở mỗi dụng cụ không có khung > 50 ms (LoAF). Bật/tắt UV, đổi sóng, đổi góc phân cực không làm `renderer.info.programs.length` tăng |
| Ngân sách | Toàn bàn ≤ 60 draw call, ≤ 150k tam giác. Bậc Vừa ≤ 1 render target mỗi khung ngoài RT của dụng cụ đang dùng. RT của dụng cụ không vẽ khi không ở chế độ đó |
| Đứng yên | 5 s không chạm: `renderer.info.render.frame` không tăng. Quán tính xoay tắt ≤ 1 s. Không cấp phát trong vòng vẽ (heap phẳng) |
| Bậc | Màn cảm ứng dpr 3 (iPhone) vào bậc Vừa, không vào Thấp. Bậc Thấp không composer, không lỗi WebGL, đá giác vẫn có ≥ 1 điểm loé mỗi khung khi xoay |
| Khớp 2D/3D | Mỗi số đo (vạch khúc xạ, độ sáng phân cực, màu lưỡng sắc) do **một hàm thuần** tính, 2D và 3D khớp ±0,01 |
| Đúng dữ liệu | Script quét 107 đá: mọi hiệu ứng có điều kiện (nhân đôi, vệt kim, đa sắc, ADR, lân quang, lửa) chỉ bật ở đá mà bài ghi. `grep` không thấy hằng chiết suất/màu chất lỏng ngoài dữ liệu có `nguon` |
| Màu | Màu tâm đá lệch ΔE2000 ≤ 5 so với `mauSac` giữa bản có và không có hậu kỳ |
| Giảm chuyển động | Không tween, không nháy, không gợn/bọt; ảnh cuối trùng bản có hoạt cảnh |
| Ảnh mốc | Bộ chụp trước/sau: ruby, ngọc lục bảo, tanzanite, kim cương, zircon × 3 bậc, cộng các trạng thái riêng của từng dụng cụ (mục 3) |

## 2. Quyết định gộp (ghi vào `decision.md` khi bắt đầu đợt)

1. **Bậc Vừa bỏ composer** (báo cáo bàn/hậu kỳ): canvas `antialias: true`, vignette + dither bằng CSS hoặc vật liệu nền, bloom thay bằng sprite quầng. Vì vậy mọi hiệu ứng cần composer (độ sâu trường ảnh CoC, bloom chùm sáng, pass khung kính) **chỉ ở bậc Cao**; báo cáo nào đề xuất "bloom nửa độ phân giải ở Vừa" thì đổi sang sprite quầng.
2. **Không dùng BokehPass** (giữ quyết định V15). Độ sâu trường ảnh ở Cao là pass CoC tự viết đọc `DepthTexture` sẵn có của composer, không vẽ thêm lượt `MeshDepthMaterial`.
3. **Mở lại D-7** (xoay kính phân cực phía trên) để dạy phép thử ADR theo bài `kiem-dinh-3`. Mặc định vẫn bắt chéo; xoay là thao tác thêm, có nấc khoá 0°/90°.
4. **Nhân đôi ảnh do lưỡng chiết**: điều kiện chung = bài có số `luongChiet` **và** chữ "nhân đôi"/"doubling". Không tự đặt ngưỡng (bỏ ngưỡng 0,01 của báo cáo vật liệu). Bao thể nhân đôi bằng lớp sao (Cao, Vừa); cạnh giác đáy nhân đôi bằng hai tia BVH (chỉ Cao, khi đứng yên).
5. **Quang tính**: thêm trường tuỳ chọn `quangTinh` (đơn/lưỡng trục, dấu) đọc từ bảng bài; thiếu thì suy đơn/lưỡng trục từ `heTinhThe`, **không đoán dấu**. Khúc xạ kế, kính phân cực, kính lưỡng sắc dùng chung một hàm `quangTinhCua(da)`.
6. **Một chủ emissive**: chỉ `src/3d/hieu-ung/index.ts` ghi emissive (UV, phân cực bậc Thấp); bỏ nhánh UV trong `capNhatV14`.
7. **Một chủ vật liệu đá**: mọi vá shader của đá (khúc xạ giả, đa sắc, phát quang có chiều sâu) gom về `vat-lieu-da.ts` với một `customProgramCacheKey`, uniform khai báo từ đầu để bật/tắt không biên dịch lại.
8. **Quy ước trình bày** (không phải số đo, không ghi vào sổ): ánh xạ chữ → cường độ ("rất mạnh 1 / mạnh 0,8 / vừa 0,55 / yếu 0,3 / rất yếu 0,18"; "mạnh hơn dưới sóng X" → sóng kia × 0,6), mức đa sắc → độ tương phản, δ phân cực, quang sai kính lúp, vị trí ba lớp bao thể.
9. **Chất lỏng nặng**: chiết suất, màu, độ nhớt chất lỏng chưa có nguồn trong bài. Trước khi bài `kiem-dinh-4-ty-trong` có số kèm `nguon`: khúc xạ một mức chung ghi "minh hoạ", `mauLong` về gần không màu, không làm hiệu ứng "đá tan biến".

## 3. Bảng việc theo dụng cụ

Bậc: C = Cao, V = Vừa, T = Thấp. Công tính theo ngày một agent.

### 3.1 Bàn, ánh sáng, hậu kỳ, máy quay (làm trước, các dụng cụ dựa vào)

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Sửa xếp bậc | Màn cảm ứng vào V, trần dpr 1,5, bỏ luật dpr ≥ 3 → T; bộ đo 2 s tự hạ | `nen/kha-nang.ts`, `nen/renderer.ts` | 0,5 | tất cả |
| V nhẹ hơn | Bỏ composer ở V (quyết định 1); transmission `transmissionResolutionScale` 0,5; bỏ texture 512 nâng lúc rảnh | `nen/hau-ky.ts`, `nen/renderer.ts`, `ban-tham-dinh.css` | 1 | V |
| T vẫn ra chất đá | Giữ envMap mạnh + điểm loé; bóng nướng thay shadow map | `nen/bong-nuong.ts`, `da/diem-loe.ts` | 0,5 | T |
| Đèn nhấn dụng cụ | SpotLight hẹp không đổ bóng, luôn trong cảnh, cường độ lerp 0→1 khi dụng cụ vào giữa; vignette 0,25→0,4; dụng cụ cất tối thêm; 4000–5000 K | `nen/den.ts`, `ban/tap-trung.ts`, `dung-cu/chung.ts` | 1 | C, V |
| Phản chiếu đá trên tấm lót | Sprite pha màu đá (không dùng Reflector) | `ban/ban-go.ts` | 0,25 | tất cả |
| Quán tính, hai ngón | Damping 0,9/khung khi xoay đá; chạm hai ngón ở lúp → `datTieuCu`/`phong`; không tự xoay về (D-5) | `ban/may-quay.ts`, `ban/tuong-tac.ts` | 1 | tất cả |
| Biên dịch sẵn, HUD | Thêm mọi biến thể shader mới vào `chuanBiCanh`; draw call và GPU ms (`EXT_disjoint_timer_query_webgl2`) vào HUD | `hieu-nang.ts` | 0,5 | tất cả |

Đo riêng: ảnh `dang-dung` có độ sáng vùng dụng cụ ≥ 1,5 lần vùng bàn quanh nó.

### 3.2 Vật liệu đá

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Khúc xạ giả có hoa văn giác | `refract(v,n,1/ior)` → phản xạ trên pháp tuyến đáy giải tích của giác gần nhất (góc từ `hinh.ts`) → ra lại qua mặt bàn, đọc env 2–3 lần, Beer–Lambert (T bỏ hấp thụ). Thay transmission ở V, T | `da/khuc-xa-gia.ts` (mới), `da/vat-lieu-da.ts` | 2 | V, T |
| BVH đúng hơn | Hết nảy mà vẫn phản xạ toàn phần → tối; Fresnel mặt ra; `SO_NAY` 4 khi soi lúp; ở lúp vẽ đá vào RT 0,6× | `da/khuc-xa-bvh.ts` | 1 | C |
| Cảnh hiện trong đá | `CubeCamera` 128 px HalfFloat tại tâm đá, chụp lại chỉ khi dụng cụ/nhẫn/đèn đổi | `da/khuc-xa-bvh.ts` | 0,5 | C |
| Lửa theo phổ | Cauchy: B = BG/(1/430,8² − 1/686,7²), A theo n_D 589,3 nm; 6 bước sóng khi soi lúp; `tanSac` null → B = 0. 2–3 điểm sáng nhỏ rất mạnh trong môi trường, cập nhật `NGUON` | `da/tan-sac.ts`, `da/khuc-xa-bvh.ts`, `nen/moi-truong.ts`, `da/diem-loe.ts` | 1,5 | C |
| Nhân đôi cạnh đáy | Hai tia n_o/n_e trọng số 0,5, chỉ khi đứng yên (quyết định 4) | `da/khuc-xa-bvh.ts` | 0,5 | C |
| Hình khối | Brilliant 57 giác tường minh (bàn 57%, vương miện 34,5°, đáy 40,8°, gờ 3%); cabochon Lathe có gờ, đáy phẳng; giữ mốc `dinh`/`day`; kiểm lại `bao-the.ts`, `gia-do.ts` | `da/hinh.ts` | 1,5 | tất cả |
| Hạ bậc | Tắt nhân đôi → 3 tia → bỏ BVH về khúc xạ giả; shader hỏng → MeshPhysical như cũ | `hieu-nang.ts` | 0,5 | — |

Đo riêng: cùng góc nhìn brilliant, tỉ lệ điểm ảnh tắt sáng kim cương khác thạch anh ≥ 10 điểm %, thạch anh có cửa sổ ở giữa; cabochon xoay 360° không lộ lỗ; chunk `three-mesh-bvh` chỉ tải ở C; lượt vẽ đá C ≤ 2,5 ms GPU trên máy bàn.

### 3.3 Kính lúp 10×

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Khung thị kính | C: `ShaderPass` sau `OutputPass`, mặt nạ tròn viền mềm, méo thùng k ≈ −0,03, quang sai màu ~0,002 uv. V/T: `mask-image: radial-gradient` | `nen/hau-ky.ts`, `ban-tham-dinh.css` | 0,5 | tất cả |
| Độ sâu trường ảnh thật | `DepthTexture` trên RT composer (nắp độ sâu đá đã ghi); CoC từ `tieuCu`; dual-Kawase nửa độ phân giải 2–3 lượt | `nen/hau-ky.ts` | 2 | C |
| Bao thể nhoè theo lớp | C: mỗi lớp lệch nét vẽ vào RT ¼ (`layers`), nhoè bán kính `L.mo`. V: gộp hai lớp lệch một RT, nhoè một lượt. T: to ra + nhạt đi, `Points` dùng sprite gradient tròn (CanvasTexture) | `da/bao-the.ts`, `da/lop-bao-the.ts` | 1 | tất cả |
| Độ sâu biểu kiến | Dịch lớp y/RI theo `thongSo`; không có RI thì không dịch | `da/lop-bao-the.ts` | 0,25 | tất cả |
| Vệt sáng, trường sáng/tối | Mô hình đèn bút; `onBeforeCompile` vật liệu bao thể: `pow(max(0,dot(reflect(-L,N),V)),24)`, giá trị > 1 cho bloom; chỉ đá có `kim` | `da/bao-the.ts`, `dung-cu/kinh-lup.ts` | 0,75 | tất cả |
| Nhân đôi bao thể | Bản sao lớp sâu lệch theo `luongChiet`, độ mờ 0,5 (quyết định 4) | `da/lop-bao-the.ts` | 0,5 | C, V |
| Mở kính có hoạt cảnh | Vành xoay 0 → −0,42 rad trong 300 ms, kính nâng, máy quay chui qua thấu kính, khung tròn co về đúng cỡ; thấu kính `transmission` ở C | `dung-cu/kinh-lup.ts`, `ban/may-quay.ts`, `ban/bo-cuc.ts` | 1 | tất cả |
| Điều khiển | Nút trường sáng/tối; thang độ sâu nông/giữa/sâu (HTML) đánh dấu lớp nét | `ban-tham-dinh.ts`, `.css` | 0,75 | tất cả |

Đo riêng: vặn núm 0→100 mỗi lớp nét đúng một lần, khớp `lopNet()`; lớp lệch hẳn nhoè ≥ 4 px, lớp nét 0 px; mặt giác nhoè khi nét vào lớp sâu (C); độ dời lớp = y/RI ±1%; chế độ lúp tăng ≤ 8 draw call; hậu kỳ mới ≤ 2 ms GPU (C). Ảnh mốc: nông/giữa/sâu × trường sáng/tối cho ruby, zircon, ngọc lục bảo.

### 3.4 Khúc xạ kế

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Hàm vạch dùng chung | `vachKhucXa(ts, gocDa, gocPC, den)`: ε′ = ω + (ε−ω)·sin²θ; hai mép trộn cos²/sin²(gócPC − gócĐá); lưỡng trục không có nβ → chỉ đổi độ đậm; vạch chất lỏng lấy từ dữ liệu (thôi gõ cứng 1,79/1,81) | `hieu-ung/cong-thuc.ts` | 0,75 | tất cả |
| Thị kính shader | Quad `ShaderMaterial` qua `setScissor/setViewport` trong canvas sẵn có; mép `smoothstep` (natri ≈ 0,0005); ánh trắng tách R/G/B theo `tanSac`, null → chỉ nhoè; thang SDF, số từ `chu-canvas.ts`; quầng tối + lệch theo con trỏ (thị sai) | `ban/thi-kinh-gl.ts` (mới) | 1,5 | C, V (T giữ SVG) |
| Mô hình | Tách nắp, lật bản lề; vòng kính phân cực ở thị kính; chùm sáng nón cộng màu đèn → lăng kính → thị kính (C bloom, V sprite, T không); giọt dầu chỏm cầu Lathe loang thành màng; lăng kính `transmission` ở C; núm thang quay theo `chi` | `dung-cu/khuc-xa-ke.ts` | 1 | tất cả |
| Ghé mắt | Tween tới thị kính, crossfade 200 ms | `ban/may-quay.ts` | 0,5 | tất cả |
| Thao tác theo bài | Nút kính phân cực, xoay đá, đọc 0/45/90/135°; chế độ đo điểm cho cabochon (không đọc lưỡng chiết); SVG 2D dùng cùng hàm | `ban-tham-dinh.ts`, `ban-ui/thi-kinh.ts`, `ban-ui/hop-dong.ts` | 1,5 | tất cả |

Đo riêng: thạch anh 1,544/1,553 xoay 0→90° ω lệch < 0,0005, ε′ đi hết 0,009; phân cực 0°/90° mỗi hướng một vạch, vạch kia < 10% tương phản; scapolite ε dưới ω; đá đẳng hướng một vạch đứng yên; đá > 1,79 chỉ còn vạch chất lỏng; viền màu tỉ lệ `tanSac` ±5%; thị kính ≤ 0,5 ms GPU; cảnh ≤ 11 draw call.

### 3.5 Kính phân cực

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Công thức | Thêm góc tấm trên, δ; song song: I = 1 − sin²2θ·sin²(δ/2); bỏ hằng 0,3 cho đá chưa có dữ liệu (không cho đo) | `hieu-ung/cong-thuc.ts` | 0,5 | tất cả |
| Trường tối thật | Đĩa `MultiplyBlending` dưới tấm trên, độ sáng cos²α | `dung-cu/phan-cuc.ts` | 0,25 | tất cả |
| Đá giữa hai kính | Lượt vẽ đá thứ hai `ShaderMaterial` cộng sáng: I = sin²(2(θ+φ))·sin²(δ/2) × màu thân × Fresnel theo giác; không màu Michel-Lévy; ADR: φ từ noise 3D (C) hoặc φ theo giác (V); T giữ emissive qua `hieu-ung` | `da/phan-cuc-da.ts` (mới), `da/vat-lieu-da.ts` | 1,5 | C, V |
| Xoay tấm trên | Vành có khía, thang 0–90°, nấc khoá bắt chéo/song song (quyết định 3) | `dung-cu/phan-cuc.ts`, `ban/index.ts` (`datGocTren`) | 0,75 | tất cả |
| Mượt | Độ sáng qua `lamMuot` τ 0,08 s; `navigator.vibrate(10)` ở góc tắt khi không giảm chuyển động | `hieu-ung/index.ts` | 0,25 | tất cả |
| Quả cầu hội tụ (giai đoạn 2) | Hình giao thoa shader 2D trong khung thị kính: đơn trục chữ thập + vòng, lưỡng trục hai nhánh hyperbol, mắt bò chỉ nhóm thạch anh; T: SVG tĩnh | `dung-cu/phan-cuc.ts`, `ban-ui/thi-kinh.ts` | 1 | tất cả |
| Ghi sổ | Phép thử xoay 90° ghi được; ADR chỉ ở đá có trường `phanCucDiThuong` + `nguon` (hiện chỉ `sphalerite` có nhắc) | `ban-tham-dinh.ts`, `kiem-dinh.ts`, schema | 0,75 | tất cả |

Đo riêng: test dị hướng I ≤ 0,02 ở 0/90/180/270°, ≥ 0,95·max ở 45°, đẳng hướng 0, song song + đẳng hướng = 1; `readPixels` trường bắt chéo ≤ 5% độ chói, song song ≥ 80%; đá ở góc tắt ≤ 5% so với 45°; ADR sáng lên ≥ 3 lần khi xoay 90°, dị hướng ≤ 1,5 lần; thêm ≤ 3 draw call, ≤ 1,5 ms ở V.

### 3.6 Kính lưỡng sắc

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Màu từ bài | Tách dòng "Đa sắc" (`daSac.chu`) bằng từ điển cố định tên màu → sRGB (cả "ánh X", "nhạt", "đậm"); bỏ `lechMau ±28°` đang bịa; không tách được → màu đá ± độ sáng, ghi "bài không ghi màu"; gán `ten` | `src/game/mau-da-sac.ts` (mới), `bang-kiem-dinh.ts` | 0,5 | tất cả |
| Góc và ba màu | `|cos 2(θ−φ)|`, φ ngẫu nhiên theo mẫu, chu kỳ 90°; màu thứ ba chỉ khi bài ghi "ba màu", hiện khi đổi hướng đá; nhãn tên màu chỉ hiện sau khi ghi kết quả | `ban-tham-dinh.ts` (`trangThaiThiKinh`) | 0,5 | tất cả |
| Thị kính có ảnh thật | Camera phụ tại `DAU_VAO_LS` → RT UnsignedByte 256×128 (C) / 128×64 ≤ 15 fps (V), chỉ vẽ khi có thay đổi; shader luma × màu O/E, vạch chia, vignette. T: SVG gradient đúng màu bài | `dung-cu/luong-sac.ts`, `ban-ui/thi-kinh.ts` | 1 | C, V |
| Đá đổi màu khi xoay | Vá shader: `attenuationColor` = tổng màu trục, trọng số bình phương hướng nhìn trong hệ trục đá (2 màu đơn trục, 3 lưỡng trục); chỉ đá bài ghi đa sắc; T màu tĩnh | `da/vat-lieu-da.ts`, `hop-dong.ts` (`capNhatDaSac`) | 1 | C, V |
| Mô hình | Nhẫn crôm vạch 0/45/90° (CanvasTexture); xoay quanh trục ống; đầu vào áp sát đá; tấm khuếch tán trắng sau đá; khối calcite trong lỗ vào (C); màu ô chuyển bằng `MathUtils.damp` | `dung-cu/luong-sac.ts`, `ban/bo-cuc.ts`, `ban/may-quay.ts` | 1 | tất cả |

Đo riêng: mọi màu ô truy được về một từ trong bài (test toàn bộ đá); đá `khong`/đẳng hướng ΔE = 0 tại 0/15/…/180°; đá `co` ΔE cực đại ≥ 10 (mạnh, rất mạnh), ≥ 4 (yếu), lặp đúng 90°; màu ô không nhảy > 15% khoảng cách mỗi khung; báo cáo độ phủ in tỉ lệ đá tách được ≥ 2 màu.

### 3.7 Chất lỏng nặng

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Vật lý thật | Module thuần, Euler bán ẩn bước 1/120 s: trọng lực − đẩy `g(ρđ−ρl)/ρđ`, khối lượng kèm 0,5·ρl·V, cản bậc hai, xoay có cản, va đáy hồi 0,1, nổi dao động tắt dần, lơ lửng trôi ±0,02; thang thời gian chuẩn hoá 0,5–1,4 s | `dung-cu/chat-long-vat-ly.ts` (mới) + test | 1 | tất cả |
| Nhíp hạ đá | Lathe/Extrude thép (`taoVatLieuRieng`), kẹp đá, hạ tới mặt thoáng rồi mở (đúng bài) | `dung-cu/nhip.ts` (mới), `ban/bo-cuc.ts` | 1 | tất cả |
| Mặt khum, gợn sóng | `CircleGeometry` 48×12 mép cong lên; sóng tròn tắt dần giải tích trong `onBeforeCompile`, ≤ 3 nguồn qua uniform `vec4[3]`, pháp tuyến giải tích. T: vòng như cũ | `dung-cu/chat-long.ts` | 1,5 | C, V |
| Bọt khí | `ShaderMaterial` instanced: rìa Fresnel, lõi trong, chấm phản chiếu; sinh trên đỉnh lưới đá, bám 100–300 ms, to dần, lắc sin, vỡ thành vòng; chỉ hình ảnh, không đổi kết quả | `hieu-ung/index.ts` | 1 | tất cả |
| Khúc xạ chất lỏng | C: RT ½ chỉ lớp đá/thành sau/khay, `refract` qua thấu kính trụ, gãy ảnh mặt thoáng, Beer–Lambert theo backface depth. V: RT ¼, bỏ hấp thụ. T: trong suốt như cũ. RT chỉ chạy ở chế độ `chat-long` | `dung-cu/khuc-xa-long.ts` (mới) | 2 | C, V |
| Caustic đáy | Decal canvas cộng sáng, lệch theo gợn | `dung-cu/khuc-xa-long.ts` | 0,25 | C |
| Số có nguồn | Thêm chiết suất, màu chất lỏng vào bảng bài kèm `nguon` (CRC Handbook) rồi mới dùng (quyết định 9); đường nối doublet trong methylen iodua theo `da-ghep.mdoc` | `kiem-dinh-4-ty-trong.mdoc`, `xuat-du-lieu.ts`, `kiem-dinh.ts` | 1 | — |
| Cảnh 2D tương đương | Mũi tên hướng, bọt | `ban-ui/canh-2d.ts` | 0,5 | T, 2D |

Đo riêng: thời gian chạm đáy giảm nghiêm ngặt khi `chenh` tăng; hướng chìm/nổi rõ ≤ 0,3 s; tổng ≤ 1,6 s; ba vị trí cuối lệch ≥ 15% chiều cao cột; kết quả nổi/chìm của `ban.ts` không đổi (test hồi quy); mất context giữa cú thả không ném lỗi; ảnh xám vẫn phân biệt ba trạng thái; tăng ≤ 4 draw call.

### 3.8 Đèn UV

| Hiệu ứng | Kỹ thuật | File | Công | Bậc |
|---|---|---|---|---|
| Dữ liệu | `mauUv` trả `{mau, cuong, lanQuang}` theo sóng (`phatQuangDai`/`phatQuangNgan`), quy ước cường độ (quyết định 8); không ghi chữ mạnh/yếu khi bài không ghi; có phát quang mà không màu → `#e9efff`, sổ ghi "bài không nêu màu" | `src/game/ban.ts` + test | 0,5 | tất cả |
| Chùm gắn đèn | `PointLight` cố định → `SpotLight` dưới cửa Wood (~25°, penumbra 0,8, không bóng), bật tắt bằng `intensity`; nón cộng màu `depthWrite:false` (C, V); vệt tròn trên nỉ dùng `texQuang` | `nen/den.ts`, `dung-cu/den-uv.ts` | 0,75 | tất cả |
| Phát quang có chiều sâu | Emissive × `mix(1, max(dot(N,L_uv),0), uHuong)` × (1 − 0,4·fresnel); uniform `uPQMau`, `uPQCuong` có từ đầu | `da/vat-lieu-da.ts` | 0,5 | tất cả |
| Bật dần, lân quang | Ống nháy 2 lần/200 ms (trang trí); đá sáng dần 450 ms; đèn bàn tắt 120 ms; lân quang chỉ khi bài ghi, tắt dần theo hàm mũ ("vài giây" → τ ≈ 1 s); đá trơ emissive 0, chỉ phản xạ tím mờ | `dung-cu/den-uv.ts`, `hieu-ung/index.ts` | 0,5 | tất cả |
| Bloom | Ngưỡng 1,0; `manhUv` 0,8 ở C; V, T: sprite quầng cỡ theo cường độ; phát quang "yếu" giữ emissive < 1 sau tone mapping | `nen/hau-ky.ts`, `hieu-ung/index.ts` | 0,25 | tất cả |
| Đổi chữ ký | Truyền `mauUv` mới | `hop-dong.ts`, `ban/index.ts` (`datUv`), `ban-tham-dinh.ts` | 0,25 | — |

Không làm: vùng/đới phát quang, nỉ hay giấy phát quang. Đo riêng: đá "mạnh" sáng ≥ 3 lần đá trơ; đá trơ ≤ 0,1, không quầng; "yếu" tối hơn "mạnh" ≥ 1,8 lần; sắc độ lệch ≤ 15° so với màu bài; tới 95% trong 450 ± 50 ms; test "phát quang vàng yếu, mạnh hơn dưới sóng dài" → dài 0,3, ngắn 0,18; tăng ≤ 2 draw call.

## 4. Chia vai agent (mỗi file một chủ)

Agent khác cần sửa file không thuộc mình thì gửi yêu cầu cho chủ file; không sửa chéo.

| Agent | Vai | File sở hữu | Việc (mục 3) | Công |
|---|---|---|---|---|
| A1 | Dữ liệu và nội dung | `src/game/ban.ts`, `bang-kiem-dinh.ts`, `mau-da-sac.ts` (mới), `xuat-du-lieu.ts`, `kiem-dinh.ts`, `keystatic.config.ts`, `src/content.config.ts`, `scripts/kiem-noi-dung.mjs`, `scripts/game/bao-cao-thong-so.mjs`, `kiem-dinh-4-ty-trong.mdoc`, `decision.md` | `quangTinh`, `luongChiet`, cờ nhân đôi, `phanCucDiThuong`, màu đa sắc, `mauUv` mới, số chất lỏng có nguồn, báo cáo độ phủ, ghi quyết định mục 2 | 4 |
| A2 | Hợp đồng và hàm thuần | `src/3d/hop-dong.ts`, `hieu-ung/cong-thuc.ts`, `da/tan-sac.ts`, `dung-cu/chat-long-vat-ly.ts` (mới) + test node | `vachKhucXa`, phân cực mở rộng, Cauchy, vật lý chất lỏng, API `capNhatDaSac`/`datGocTren`/`datUv` mới | 3 |
| A3 | Vật liệu đá | `da/vat-lieu-da.ts`, `da/khuc-xa-gia.ts` (mới), `da/khuc-xa-bvh.ts`, `da/hinh.ts`, `da/phan-cuc-da.ts` (mới), `da/diem-loe.ts`, `nen/moi-truong.ts` | 3.2; vá shader cho đa sắc (3.6), phát quang (3.8), lượt vẽ phân cực (3.5) | 10 |
| A4 | Bao thể và kính lúp | `da/bao-the.ts`, `da/lop-bao-the.ts`, `dung-cu/kinh-lup.ts` | 3.3 (trừ hậu kỳ, máy quay, UI) | 3,5 |
| A5 | Nền, hậu kỳ, hiệu năng | `nen/hau-ky.ts`, `nen/kha-nang.ts`, `nen/renderer.ts`, `nen/den.ts`, `nen/bong-nuong.ts`, `ban/ban-go.ts`, `hieu-nang.ts` | 3.1 phần nền; khung kính và CoC (3.3); bloom UV, SpotLight UV (3.8); biên dịch sẵn mọi shader mới; HUD | 6 |
| A6 | Dụng cụ quang | `dung-cu/khuc-xa-ke.ts`, `dung-cu/phan-cuc.ts`, `dung-cu/luong-sac.ts`, `ban/thi-kinh-gl.ts` (mới) | Mô hình và shader thị kính 3.4, 3.5, 3.6 | 6 |
| A7 | Chất lỏng và UV | `dung-cu/chat-long.ts`, `dung-cu/nhip.ts` (mới), `dung-cu/khuc-xa-long.ts` (mới), `dung-cu/den-uv.ts`, `hieu-ung/index.ts` | 3.7, 3.8 phần dụng cụ; bọt; một chủ emissive; `lamMuot` phân cực | 6,5 |
| A8 | Cảnh bàn và máy quay | `ban/index.ts`, `ban/may-quay.ts`, `ban/bo-cuc.ts`, `ban/tap-trung.ts`, `ban/tuong-tac.ts`, `dung-cu/chung.ts` | Đèn nhấn, quán tính, hai ngón, hoạt cảnh lúp, ghé mắt, áp sát lưỡng sắc, chỗ đặt nhíp, nối API mới | 4 |
| A9 | Giao diện game | `src/game/ban-tham-dinh.ts`, `ban-tham-dinh.css`, `ban-ui/thi-kinh.ts`, `ban-ui/hop-dong.ts`, `ban-ui/canh-2d.ts` | Nút, thang, thao tác theo bài, SVG 2D/T dùng hàm chung, ghi sổ, mặt nạ CSS | 5 |
| A10 | Đo và chụp | `scripts/game/do-3d/` (mới, chỉ script đo, test so đồ hoạ/logic) | Script quét 107 đá, đo pixel, LoAF, ảnh mốc trước/sau, báo cáo mục 1 | 2 |

Tổng ≈ 50 ngày công (8 báo cáo cộng ≈ 52, bớt việc trùng).

## 5. Thứ tự

1. **Đợt 0 (nền, chặn các đợt sau):** A1 trường dữ liệu và quyết định; A2 hợp đồng + hàm thuần + test; A5 xếp bậc, bỏ composer ở V, HUD; A10 chụp ảnh mốc **trước** khi ai sửa.
2. **Đợt 1 (song song, sau khi `hop-dong.ts` chốt):** A3 hình khối + khúc xạ giả; A4 bao thể; A6 khúc xạ kế; A7 vật lý chất lỏng + UV; A8 đèn nhấn, quán tính; A9 nối khúc xạ kế và UV.
3. **Đợt 2:** A3 BVH, cube, lửa, vá đa sắc và phân cực; A5 CoC, khung kính; A6 phân cực, lưỡng sắc; A7 mặt khum, bọt, RT khúc xạ chất lỏng; A8 hoạt cảnh lúp, ghé mắt; A9 thao tác phân cực, lưỡng sắc, lúp.
4. **Đợt 3:** quả cầu hội tụ, caustic, nhân đôi BVH; A5 biên dịch sẵn toàn bộ; A10 đo đủ mục 1, chụp sau, so; review theo `docs/phien-ban/README.md`.

Mỗi đợt xong: `npm run kiem` sạch, test node xanh, A10 đo khung hình; tụt dưới mục tiêu thì hạ bậc hiệu ứng mới trước khi qua đợt sau.

## 6. Rủi ro

| Rủi ro | Giảm |
|---|---|
| Nhiều vá `onBeforeCompile` trên một vật liệu đè nhau, biên dịch lại khi bật/tắt | Một chủ (A3), một `customProgramCacheKey`, uniform khai báo sẵn; đo `programs.length` |
| Điện thoại tầm trung không giữ 16,7–20 ms khi cộng RT (lưỡng sắc, chất lỏng, BVH ở lúp) | RT chỉ vẽ ở chế độ của nó và khi có thay đổi; hạ bậc theo thứ tự đã định; đo trên Pixel 7 thật, không chỉ giả lập |
| Bỏ composer ở V làm mất chất đá vừa sửa ở V15 | So ảnh mốc trước/sau; khúc xạ giả + sprite quầng phải đạt tiêu chí điểm loé |
| Lấy số không có nguồn (chiết suất chất lỏng, màu đa sắc, cường độ UV) | Quyết định 8–9; A10 quét `grep` và đối chiếu bài; quy ước trình bày không ghi vào sổ |
| Tách chữ bài sai (màu đa sắc, cường độ, lân quang, quang tính) | Test cho toàn bộ đá; báo cáo độ phủ liệt kê đá không tách được; không tách được thì không bịa |
| Mở lại D-7 làm người mới rối | Mặc định bắt chéo, xoay là thao tác thêm có nấc khoá |
| `ban-tham-dinh.ts` và `may-quay.ts` là điểm nghẽn nhiều yêu cầu | Một chủ (A9, A8), nhận yêu cầu theo hàng đợi trong đợt |
| Hình brilliant mới làm lệch nhẫn, giá đỡ, bao thể | Giữ mốc `dinh`/`day`; A3 kiểm `bao-the.ts`, `gia-do.ts` trước khi giao |
| Workflow khác đang sửa cùng file | Bắt đầu sau khi V15 chốt; mỗi agent rebase trước khi sửa file của mình |
