# Nhật ký quyết định

AI tự quyết những lựa chọn thường ngày trên dự án Ngọc và ghi lại ở đây (skill `.claude/skills/tu-quyet-dinh`). Chủ dự án đọc lại khi rảnh; muốn đổi quyết định nào thì nói, AI sẽ sửa và ghi thêm dòng "Chủ dự án đổi".

## Nhật ký

### 2026-12-04 — Bàn thẩm định 3D thay trắc nghiệm ở chế độ Ca kiểm định
- **Bối cảnh:** Chủ dự án thấy Ca kiểm định chỉ là trắc nghiệm, muốn trực quan theo cơ chế game Godot "Nhà Thẩm Định" của mình, dùng Three.js.
- **Quyết định:** Thay chế độ (a) ngay tại `/phong-kiem-dinh/ca-kiem-dinh/` bằng bàn thẩm định 3D: hình thức mẫu chặn dụng cụ (có lý do), mỗi dụng cụ là một thao tác tay, đo không giới hạn, sổ ghi + gạch nghi vấn theo giá trị đo, lời khách. Bỏ mở khoá theo bước, bỏ ngân sách 4 lượt, bỏ thử độ cứng; chất lỏng nặng thay cân thuỷ tĩnh; kính lúp gộp cát khai + bao thể. Chi tiết `docs/phien-ban/v12.md`.
- **Lý do:** Đúng cơ chế chủ dự án thiết kế (thứ tự đo là kỹ năng, hình thức mẫu là ràng buộc); chất lỏng nặng khớp bài Kiểm định 4 trên trang; không cào đá đã mài.
- **Phương án bỏ:** Giữ trắc nghiệm và thêm bàn thành chế độ thứ năm (hai chế độ trùng việc); Babylon/PlayCanvas (nặng hơn, chủ dự án chọn Three.js); giữ ngân sách lượt đo (ngược ý "đo miễn phí").
- **Đảo ngược:** Vừa — lấy lại `ca-kiem-dinh.astro` và `src/game/tro-choi.ts` từ commit 1dc59e5.

### 2026-12-04 — Kho đá trải theo bề rộng màn hình
- **Bối cảnh:** Chủ dự án: kho "co cụm lại", dư khoảng trống hai bên.
- **Quyết định:** Kho rộng bằng màn hình trừ lề 1rem mỗi bên (thay cho 72rem của `.wrap`); phần chữ trên trang giữ cột 72rem. Thay dòng "Bề rộng kho bằng `.wrap`" ở mục áp kho bên dưới.
- **Lý do:** Kho là cửa sổ làm việc, cần chỗ cho cây, lưới và khung xem trước; chữ thì cần cột hẹp để đọc.
- **Đảo ngược:** Dễ — `.trang` trong `Kho.astro` về `min(72rem, 100% - 2rem)`.

### 2026-12-04 — Áp kho thay trang chủ và trang Đá quý
- **Bối cảnh:** Chủ dự án trả lời "Áp luôn" cho câu hỏi áp kho thay trang chủ và `/da/`.
- **Quyết định:** Bản thử thành component `src/components/Kho.astro`, đặt ở `/` và `/da/`; `/thu-nghiem/kho/` chuyển hướng về `/da/`. Bộ lọc cũ của `/da/` thành thư mục ở cây trái: Nổi bật, Nhóm khoáng vật, Màu, Độ cứng (4 mức không chồng nhau), Hệ tinh thể, Mỏ Việt Nam; link cũ `/da/?mau=&nhom=&he=&cung=&ten=` tự đổi sang thư mục/ô tìm. Thư mục trong cây là link `?thu-muc=` thật. Khu "Trong sổ tay" ở cuối cây là link sang Chủ đề, Loạt bài, Nhóm, Mỏ và bản đồ, Thuật ngữ, So sánh. Trang chủ: đầu trang gọn (tiêu đề, câu dẫn, ô tìm cả sổ tay) → kho → "Bắt đầu theo nhu cầu" → "Mỏ đá quý"; bỏ khay đá và danh sách nhóm (đã có trong cây). Trường Keystatic "Đá trên khay" đổi nhãn thành "Đá nổi bật", nay là thư mục Nổi bật trong kho. Mở trang đá từ kho: ô xem trước (hoặc ô tệp) bay thành khung icon đầu trang đá bằng View Transitions giữa hai trang, 0,3 giây; mọi lượt chuyển trang khác đổi ngay, tắt hẳn khi giảm chuyển động. Bề rộng kho bằng `.wrap` (72rem) để thẳng mép tiêu đề.
- **Lý do:** Giữ URL `/da/<slug>/`, giữ link cũ có bộ lọc, giữ nội dung Keystatic đang soạn (lời vào, mỏ tiêu biểu, đá nổi bật). Chủ đề và thuật ngữ không phải đá nên để thành link sang trang riêng thay vì tệp trong lưới đá (chủ dự án: "mỗi file là một ô đá").
- **Phương án bỏ:** Chủ đề/thuật ngữ thành tệp trong kho (lẫn với ô đá, cột thông số không áp dụng); bỏ "Bắt đầu theo nhu cầu" (mất nội dung designer soạn); hiệu ứng mờ chuyển cho mọi trang (chủ dự án thấy hiệu ứng mệt).
- **Đảo ngược:** Vừa — lấy lại `src/pages/index.astro` và `src/pages/da/index.astro` từ commit 55bd2a6.

### 2026-12-04 — Bản thử kho kiến thức: chi tiết dựng
- **Bối cảnh:** Chủ dự án duyệt hướng ô tệp đá + thư mục, yêu cầu icon 2D (không ảnh thật) và nhiều kiểu xem như This PC.
- **Quyết định:** 8 kiểu xem như Windows; đổi kiểu xem bằng CSS trên một danh sách link dựng sẵn từ server (tắt JS vẫn mở được trang đá); bấm một lần = chọn và xem trước, bấm đúp hoặc Enter = mở trang; thư mục ảo Nhóm / Màu / Mỏ chỉ lọc; nhãn ô tệp ghi tên nhóm (đá không nhóm ghi "Đá lẻ"); three.js 0.181 tải lười, chỉ ở khung xem trước; trang để noindex.
- **Lý do:** Giữ link thật và tìm kiếm; three.js chỉ tải khi cần nên trang đầu nhẹ.
- **Phương án bỏ:** Dựng lại danh sách bằng JS cho mỗi kiểu xem (mất bản không JS); CSS 3D giả (không xoay được mặt giác thật); đá 3D trên mọi ô (nặng, rối mắt).
- **Đảo ngược:** Dễ — xoá `src/pages/thu-nghiem/`, `src/kho/` và gói `three`.

### 2026-12-04 — Hướng thiết kế V11: Tủ hồ sơ mẫu vật
- **Bối cảnh:** Chủ dự án muốn duyệt kiểu thư mục/tệp lật mở, thêm đá 2D/3D, nhưng góp ý hiệu ứng dễ gây mệt.
- **Quyết định:** Ngăn kéo = nhóm/khu, hồ sơ có tab màu đá = bài, lật bìa bằng View Transitions khi mở bài, đá 3D (Three.js tải lười) chỉ ở đầu trang đá; thân bài giữ trang đọc liền. Làm bản thử ở `/thu-nghiem/tu/` trước. Chi tiết `docs/phien-ban/v11.md`.
- **Lý do:** Ghép được ý tưởng tệp với motif nhãn mẫu vật sẵn có; chuyển động chỉ khi bấm nên không mệt; URL, tìm kiếm, Keystatic không đổi.
- **Phương án bỏ:** Giao diện "màn hình máy tính" giả lập cửa sổ (nặng, khó đọc trên điện thoại); 3D trên mọi thẻ (nặng, mệt); bìa giấy kraft (mặc định quen thuộc).
- **Đảo ngược:** Dễ — bản thử nằm ở đường dẫn riêng, chưa thay trang thật.
- **Chủ dự án đổi (2026-12-04):** bản phác tủ hồ sơ "sơ xài, dàn trải"; muốn giống "This PC" — một cửa sổ trình duyệt tệp gói gọn nội dung (cây thư mục, lưới tệp, khung xem trước). Đã đổi hướng, bản thử chuyển sang `/thu-nghiem/kho/`; phương án "giả lập cửa sổ" trước bị bỏ nay được chọn. Chi tiết `docs/phien-ban/v11.md`.

### 2026-12-04 — Dọn việc sau lộ trình: bảng, ghi công, ảnh bìa, ảnh nhỏ
- **Bối cảnh:** Danh sách "Sau lộ trình 10 bản" có vài việc tự làm được không cần chủ dự án.
- **Quyết định:** (1) Bảng Markdoc được bọc `div.cuon-bang` ngay từ server (`markdoc.config.mjs`); khung chưa đo thì cho cuộn, script đo xong chỉ giữ cuộn khi bảng tràn. (2) Dòng ghi công ảnh có `data-pagefind-ignore`. (3) Ảnh bìa trang chủ đề trùng ảnh thân bài: **giữ nguyên** — 60/67 bài như vậy, bìa là ảnh cắt vuông trang trí (alt rỗng, chỉ hiện ở màn ≥52rem), ảnh thân bài mới là bản xem đầy đủ. (4) `anh-nho.mjs` in cảnh báo (không chặn build) cho ảnh Thư viện hẹp hơn 480px. (5) Viền focus thẻ đá đã là 2px trong CSS, con số 1,6px trước đây do khung xem bị thu nhỏ — không sửa.
- **Lý do:** Hết tràn ngang lúc trang đang tải mà không cắt hộp thuật ngữ trong bảng vừa khung; kết quả tìm kiếm không lẫn tên tác giả ảnh.
- **Phương án bỏ:** Luôn bật cuộn cho mọi bảng (cắt hộp định nghĩa `.tu`); bỏ ảnh bìa hoặc bỏ ảnh đầu thân bài (mất bản xem lớn trên điện thoại); chặn build khi ảnh nhỏ (designer không tự sửa được).
- **Đảo ngược:** Dễ — xoá node `table` trong `markdoc.config.mjs`, bỏ thuộc tính `data-pagefind-ignore`, bỏ khối cảnh báo cuối `anh-nho.mjs`.

### 2026-12-04 — Phiên bản 10: chi tiết các agent tự chọn
- **Bối cảnh:** Các agent V10 (D1–D5, S1, U1–U4, C1, R1, kiểm nguồn) gặp lựa chọn nhỏ khi sửa dữ liệu, viết lệnh kiểm và sửa giao diện.
- **Quyết định:**
  - Ngọc lục bảo: ghi CIBJO (crom ± vanadi, không nhắc sắt) và GIA, The Gemology Project (kể cả sắt) cạnh nhau, không viết "sắt chỉ góp vào sắc" vì nguồn không nói vậy.
  - Almandine: ghi 4,318 (đo) và 4,313 (tính, công thức lý tưởng) theo Handbook, không gọi là "almandine tinh khiết".
  - Sapphire tỷ trọng `4,00 (±0,05, GIA)`: dung sai lấy từ trang GIA hồng ngọc, cùng loài corundum.
  - Chrysoberyl mắt mèo 3,70–3,73 là gộp TGP Alexandrite và GIA; không nguồn nào đo riêng đá mắt mèo. Goshenite dùng dải chung beryl.
  - Số trang CRC Handbook ghi `'mục 3, tr. 50'` (CRC đánh số mục–trang; "3–50" sẽ bị hiểu là khoảng trang).
  - Ảnh topaz Xuân Lẹ: Commons `File:Topaz-24540.jpg` (Lavinsky, CC BY-SA 3.0); chú thích ghi đúng nhãn mẫu "Xuân Lẹ, Thanh Hoá", phần "huyện Thường Xuân" là lời của site.
  - Lệnh kiểm nội dung lấy danh sách URL cũ từ `src/pages/[...cu].astro`; `trang:` rỗng là lỗi; dev chạy `--khong-chan`.
  - Bảng khi tắt JS dùng `@media (scripting: none)`; bỏ qua bảng đã nằm trong khung `.cuon`. Thêm `strong, b { font-weight: 600 }` và Pagefind UI 600 để không có chữ đậm 700.
  - Thẻ đá: vòng focus vẽ trên `a::after` (không cần `:has`); rê chuột đổi màu tên, không gạch chân. Ô "Mỏ ở Việt Nam" chiếm cả hàng ở màn hẹp khi có từ 2 mỏ.
  - Bản đồ: viền focus 2px `--lien-ket` thay `outline: none`; nhãn Hoàng Sa chặn trong khung.
  - CLAUDE.md viết lại còn khoảng 13 KB, danh sách slug thay bằng số đếm, thêm dòng nguồn ảnh Commons.
  - "Ngọc collection": sửa thạch anh tím, thạch anh vàng thành hệ ba phương (fanpage ghi lục phương là sai).
- **Lý do:** Đúng nguồn hơn đủ số; kiểm nguồn đợt 2 bắt được 5 chỗ nói quá nguồn và đã sửa trước khi push.
- **Phương án bỏ:** Giữ "3–50" theo quy ước Q1; giữ câu "sắt chỉ góp phần".
- **Đảo ngược:** Dễ, sửa trong Keystatic hoặc file tương ứng.

### 2026-12-04 — Chiết suất chalcedony thống nhất, chấp nhận game còn 80 ca khó
- **Bối cảnh:** Thống nhất dải chính 1,535–1,539 (The Gemology Project) cho 5 đá chalcedony làm jasper và chrysoprase không còn tách khỏi mã não, carnelian, onyx bằng chiết suất; game "ca khó" giảm 82 → 80/107.
- **Quyết định:** Giữ dải thống nhất; jasper, chrysoprase ghi thêm "IGS ghi 1,540–1,553" trong ngoặc. Độ cứng jasper "6,5–7 (IGS ghi 7)", nên bộ lọc `/da/` chuyển jasper sang nhóm "5 đến dưới 7".
- **Lý do:** Cùng một vật liệu, hai dải chỉ là khác nguồn; game phân biệt bằng dải sai là dạy sai.
- **Phương án bỏ:** Để jasper, chrysoprase ở dải IGS cho game giữ 82 ca.
- **Đảo ngược:** Dễ, sửa `thongSo.chietSuat` hai đá.

### 2026-12-04 — Phiên bản 10: rà soát cuối
- **Bối cảnh:** Kế hoạch `docs/phien-ban/v10.md` (Product Design) cần chốt 13 điểm trước khi giao 10 agent đợt 1.
- **Quyết định:**
  1. V10 chỉ rà soát; mọi việc là tính năng mới ghi "sau lộ trình 10 bản".
  2. Quy ước `trang` (Q1): luôn là chuỗi, giá trị chỉ gồm chữ số phải có nháy; gạch "–", không "tr."/"pp."; bài tạp chí ghi trang được dẫn hoặc khoảng của cả bài, có thể `'233–245 (tr. 237)'`; không bù số trang hàng loạt.
  3. Hai nguồn khác nhau thì ghi cả hai, có tên nguồn, ở cả trang nhóm và trang đá; trong `thongSo` số chính đứng đầu chuỗi (bộ lọc, so sánh, game đọc số đầu), không ghi năm.
  4. Ngọc lục bảo: một cách nói theo CIBJO (crom quyết định, có thể kèm vanadi). Bảng beryl bỏ "bixbite" hoặc ghi là tên không khuyến khích.
  5. Lệnh kiểm nội dung chặn build khi có lỗi tham chiếu, cảnh báo không chặn, trong dev chỉ in ra. Đánh đổi: designer lưu bài hỏng tham chiếu thì Vercel giữ bản cũ.
  6. Quét link chạy trên bản build, không nối vào lệnh build.
  7. `yaml` thành devDependency trực tiếp; không thêm gói khác.
  8. Bảng khi tắt JS không đẩy trang tràn ngang; người có JS không bị đổi bố cục.
  9. Thẻ `LuoiDa`: link chỉ bọc tên đá, phủ cả thẻ bằng `::after`.
  10. Đóng việc "trang chủ và `/thuat-ngu/` nặng" (nặng do nội dung, đã nén còn 20–37 KB).
  11. Ảnh topaz Xuân Lẹ (404): tìm lại trên Commons, không có thì xoá dòng ảnh.
  12. Đổi `ten` chủ đề `nhom-khoang-vat` để tiêu đề khác `/nhom/`; slug giữ nguyên.
  13. CLAUDE.md không quá 15.030 byte; danh sách slug thay bằng số đếm.
- **Lý do:** Theo quyết định V9 (bản 10 là bản rà soát); lỗi V9 (build hỏng vì `trang` là số) cho thấy cần lệnh kiểm tự động.
- **Phương án bỏ:** Thêm tính năng mới ở bản cuối; kiểm nội dung chỉ cảnh báo, không chặn build.
- **Đảo ngược:** Dễ; bỏ bước kiểm khỏi `prebuild` trong `package.json` nếu muốn build luôn chạy.

### 2026-12-04 — Phiên bản 9: chi tiết các agent tự chọn
- **Bối cảnh:** Các agent V9 gặp lựa chọn nhỏ khi viết 12 mỏ, mục Việt Nam bài đá, 7 nhóm, loạt bài, ảnh, giao diện mỏ/nhóm.
- **Quyết định:**
  - Trang mỏ: nhãn mỏ và chip dùng màu `--lien-ket` (mỏ không có màu riêng); khối "Đọc thêm" luôn hiện để trang nào cũng có link tới loạt bài; trang nhóm có khối "Ở Việt Nam" ngay sau danh sách đá.
  - Nhãn Hoàng Sa, Trường Sa bằng chữ HTML bật theo bề rộng bản đồ (≤ 600px), khớp đúng lúc nhãn SVG ẩn.
  - WebP 1280: dấu phiên bản nén lưu trong `src/anh-kich-thuoc.json`; bề rộng thật của ảnh dọc ghi riêng (`rong`) để `srcset` đúng.
  - Năm phát hiện ghi đúng điều nguồn nói (Quỳ Châu "cuối năm 1990" là năm bắt đầu khai thác); để trống khi nguồn chỉ nói thứ tự (Đắk Nông, Krông Năng) hoặc chưa đọc được (Thạch Khoán).
  - Tên địa danh bài báo viết không dấu thì giữ kèm "viết theo bài báo"; địa danh sau 2025 dẫn Nghị quyết 202 và 203/2025, không nêu tên xã mới.
  - Ngoại lệ nguồn: Bảo Yên (mới phát hiện 2024) chỉ có một nguồn; Krông Năng chỉ một nguồn nêu đúng tên, các nguồn cấp tỉnh Đắk Lắk đặt trong mục riêng; Phú Thọ không có toạ độ vì nguồn không nêu huyện xã.
  - Gắn mỏ: sapphire và spinel gắn Quỳ Châu (Kane 1991 tr. 142); topaz gắn Thạch Khoán (Huong 2012 tr. 171); zircon không gắn mỏ nào (nguồn chỉ nói cấp tỉnh); pyrope không gắn Hàm Rồng – Biển Hồ (bài 1991 nói "chưa khai thác thương mại"), chỉ nhắc bằng link trong bài.
  - Nhóm: ngưỡng "alexandrite" và "mắt mèo" theo CIBJO 2022 (không tìm thấy quy định viết của GIA); padparadscha và độ bền màu theo LMHC; spinel thêm "spinel coban" (LMHC IS 14); bảng rút gọn để vừa 320px.
  - Loạt "Đá quý Việt Nam": bài pegmatit đứng thứ 5, trước bài spinel; nguồn mâu thuẫn ghi cả hai ý; không khẳng định điều nguồn không nói (hai khối 2,58 kg, nơi lưu giữ tinh thể tourmaline 1.400 g).
  - Kiểm nguồn đợt 3: sửa 11 chỗ (năm Quỳ Châu ở bài spinel Việt Nam, riềm spinel không phải toàn hercynit, sản lượng peridot "khoảng 100 kg/tháng", độ cứng đá mặt trời ghi rõ hai nguồn…); bỏ số trang G&G 2017 chưa thấy trong PDF; bỏ ghi chú "chỉ đọc phần tóm tắt" khi đã đọc toàn văn Kammerling 1994 và Smith 1995.
- **Lý do:** Đúng nguồn hơn đủ số; theo kế hoạch `docs/phien-ban/v9.md`.
- **Phương án bỏ:** Gắn mỏ theo nguồn cấp tỉnh; dùng ảnh "Quỳ Châu" theo nhãn người bán (aquamarine không có nguồn ở Quỳ Châu).
- **Đảo ngược:** Dễ, sửa trong Keystatic.

### 2026-12-04 — Phiên bản 9: nội dung Việt Nam và độ sâu
- **Bối cảnh:** Kế hoạch `docs/phien-ban/v9.md` (Product Design) cần chốt 9 điểm trước khi giao agent.
- **Quyết định:**
  1. Đếm chữ bằng hàm `dem` ở đầu `v9.md` (bỏ dòng ảnh, thẻ Markdoc, link); mốc cũ đổi thành Quỳ Châu 25, feldspar 282.
  2. Trang mỏ: ≥ 250 chữ và ≥ 2 nguồn ngọc học có số trang (không tính Nghị quyết, báo chí, bản lược dịch). Mỏ chưa có nguồn thứ hai được ngoại lệ nhưng phải ghi đã tìm ở đâu; không thêm nguồn không nói đúng mỏ cho đủ số. Ảnh và năm phát hiện cũng vậy.
  3. Schema `mo` thêm `tinhNay` (tỉnh sau sáp nhập 2025), `phatHien`, `kieuMo` (danh sách trong `src/lua-chon.ts`); `tinh` giữ tên theo nguồn.
  4. Bài đá: mỗi mỏ trong `mo` phải có link `/mo/<slug>/` trong mục Việt Nam; chỉ gắn mỏ khi nguồn chứng minh; không gắn cho rhodolite, cassiterite, fluorite, thạch anh tím; zircon mặc định không gắn.
  5. Nhóm khoáng vật dùng chung tiêu đề `## Phân biệt các thành viên với nhau`; nhóm chỉ có một trang đá (spinel, tourmaline) thì phân biệt theo loài và tên thương mại.
  6. Loạt "Đá quý Việt Nam" thêm bài thứ sáu về pegmatit và đá biến chất miền Bắc; không mở trang mỏ mới trong lộ trình 10 bản.
  7. WebP bậc 1280: khung tối đa 1280×1600, nén từ q72, giảm khi file > 300 KB, thấp nhất q48; bậc nhỏ hơn giữ q78; có dấu phiên bản để buộc nén lại.
  8. Nhãn Hoàng Sa, Trường Sa trên màn hẹp là chữ HTML chồng lên bản đồ; màn rộng giữ nhãn SVG.
  9. V10 không nhận tính năng mới, chỉ rà soát; trang riêng thuật ngữ và đánh dấu chồng lấn trong bảng so sánh để sau lộ trình 10 bản.
- **Lý do:** Trọng tâm "nội dung Việt Nam" của dự án; nhiều trang mỏ chỉ vài chục chữ và một nguồn; đúng nguồn quan trọng hơn đủ số.
- **Phương án bỏ:** Mở thêm trang mỏ mới (chưa đủ nguồn); chỉ hạ chất lượng nén (giảm rất ít, ảnh dọc vẫn nặng).
- **Đảo ngược:** Dễ; schema thêm trường tuỳ chọn, nội dung sửa trong Keystatic.

### 2026-12-04 — Phiên bản 8: chi tiết các agent tự chọn
- **Bối cảnh:** Các agent V8 gặp lựa chọn nhỏ khi làm bản đồ, icon, font, ảnh, hộp xem ảnh, bộ lọc, game, "Dễ nhầm với".
- **Quyết định:**
  - Bản đồ: giản lược 0,9 đơn vị (Việt Nam 0,45), làm tròn 1 đơn vị (Việt Nam và khung Đông Nam Á 0,1); bỏ đảo dưới 2 đơn vị² trừ nơi có chấm; nhãn trong SVG dùng font hệ thống (ảnh `<img>` không tải được font web).
  - Icon và hộp thuật ngữ: id cố định theo thứ tự trong trang (băm màu + kiểu cắt cho icon), để hai lần build ra HTML giống nhau.
  - Font: tải qua nhà cung cấp Google lúc build rồi phục vụ từ site; chỉ giữ kiểu đang dùng (bỏ Literata nghiêng 500); không thêm tập chữ Hy Lạp.
  - Ảnh: mọi file WebP sinh ra (`*-<số>.webp`) đều không vào git; ảnh gốc 481–1280px có thêm bản WebP đúng bề rộng.
  - Hộp xem ảnh: id chú thích tạo trong trình duyệt; chuyển ảnh thì đọc "Ảnh i/n: chú thích"; đóng thì focus về đúng ảnh đang xem.
  - `/da/`: trạng thái trống đọc qua một vùng thông báo ẩn duy nhất; viền ô màu nhạt tính theo tương phản < 3:1.
  - Game: một cài đặt phím số chung cho mọi chế độ; ba chế độ trắc nghiệm ghi "Dùng phím số để chuyển tới phương án"; phím số không chạy khi đang mở hộp thoại hay hộp thuật ngữ; nghi phạm đã loại dùng chữ gạch và ghi lý do thay vì làm mờ.
  - "Dễ nhầm với": thêm "nhân tạo" vào danh sách không nối nhóm; trang đá luôn ưu tiên hơn trang nhóm; chỉ 2 mục được gắn nhóm bằng tay (hiddenite → spodumene, ngọc hồng lựu → garnet).
  - Ảnh thẻ `anhThe` cho 7 đá (variscite, tanzanite, kim cương, epidote, moldavite, benitoite, topaz), lấy từ ảnh đã có trong bài; petalite giữ ảnh cũ vì đẹp hơn.
  - Chữ thay thế 10 infographic: sửa trong thân bài, không chép số liệu khi trang không có thông số có nguồn.
- **Lý do:** Theo kế hoạch `docs/phien-ban/v8.md`; ưu tiên truy cập bằng bàn phím và trình đọc màn hình, trang nhẹ.
- **Phương án bỏ:** Ghi trong báo cáo agent và `v8.md`.
- **Đảo ngược:** Dễ, mỗi điểm nằm trong một file tương ứng.

### 2026-12-04 — Phiên bản 8: truy cập và hiệu năng
- **Bối cảnh:** Kế hoạch `docs/phien-ban/v8.md` (Product Design) cần chốt 8 điểm trước khi giao agent.
- **Quyết định:**
  1. Bản đồ `/mo/`: đường viền thành file SVG tĩnh trong `public/ban-do/`; chấm vẫn trong HTML (lọc được khi tắt JS) nhưng ra khỏi thứ tự Tab và ẩn với trình đọc màn hình; danh sách "Theo quốc gia" là bản tương đương, có link bỏ qua bản đồ.
  2. Icon đá có file tĩnh `/icon-da/<id>.svg` và `<id>-nho.svg`, dùng ở `/nhom/`, `/so-sanh/`, game; bỏ 107 mảnh `/so-sanh/icon/<id>/`.
  3. Font tự host bằng Fonts API của Astro, chỉ tập con latin và vietnamese, tải trước 2–4 file; không còn gọi Google Fonts.
  4. Thêm bậc WebP 1280; `srcset` không chứa ảnh gốc khi đã có WebP; ảnh gốc chỉ mở trong hộp xem ảnh.
  5. "Dễ nhầm với" nối được tới trang nhóm (trường `deNham[].nhom` hoặc tự khớp tên nhóm + từ chỉ màu); không nối mục tổng hợp, nhuộm, chiếu xạ, phủ, giả; trường `da` giữ nghĩa cũ để game không đổi.
  6. Trường `anhThe` là mã Thư viện ảnh như `anhBia`; thẻ có ảnh lệch tỷ lệ tự dùng `contain`; chỉ điền `anhThe` cho đá vẫn xấu sau khi xem bằng trình duyệt.
  7. Game: phím 1–6 tắt được bằng ô chọn (bật sẵn, có lưu); "Không đo được" và `heTinhTheGhiChu` là cố ý, không sinh cảnh báo.
  8. Hàng lọc màu `/da/` có lựa chọn "Mọi màu" (sửa lỗi bàn phím không bỏ chọn được trong nhóm).
- **Lý do:** WCAG 2.2 AA (Tab qua 248 chấm bản đồ, phím tắt một ký tự không tắt được — tiêu chí 2.1.4), trang nhẹ hơn, không phụ thuộc Google Fonts.
- **Phương án bỏ:** Bản đồ chỉ vẽ bằng JS (mất lọc không JS); giữ latin-ext (thừa, tiếng Việt nằm ở tập vietnamese); giới hạn phím 1–6 trong khu chơi (focus hay nằm ở `body`).
- **Đảo ngược:** Trung bình; mỗi điểm nằm trong một nhóm file ghi ở `v8.md`.

### 2026-12-04 — Phiên bản 7: chi tiết các agent tự chọn
- **Bối cảnh:** Các agent V7 gặp lựa chọn nhỏ khi làm danh sách đá, so sánh, nhóm, mỏ, loạt bài, nội dung, ảnh.
- **Quyết định:**
  - `/da/`: mức "Từ 7 trở lên" gồm cả đá từ 8; link cũ `cung=6`/`cung=9` vẫn mở được. Mô tả thẻ cắt ở máy chủ khoảng 110 ký tự (chỉ ở `/da/`). Đá không có hệ tinh thể vào "Không xếp một hệ". Sắp xếp theo tỷ trọng/chiết suất thì dòng nhỏ trên thẻ đổi theo; đá không có số xuống cuối.
  - `/so-sanh/`: đầu cột dùng icon vẽ 40px tải theo đá đang chọn; 8 chip "Cặp hay nhầm" chọn theo cặp được nhắc từ hai phía rồi theo đá hay nhầm nhất; dữ liệu ở `/so-sanh/du-lieu.json`, dòng định nghĩa dùng chung ở `src/so-sanh.ts`.
  - Trang nhóm: bảng "Đặt cạnh nhau" chỉ gồm đá thuộc thẳng nhóm, tối đa 6 cột; nhóm con hiện mục riêng; link "So sánh đá khác" mở sẵn đá thứ 7 và 8.
  - `/mo/`: nguồn là một danh sách chung đánh số (gom theo nước vẫn quá 420 KB vì một tài liệu lặp ở nhiều nước); thẻ mỏ Việt Nam dùng ảnh 240px hoặc chấm màu, không dùng icon SVG; tên tỉnh chỉ hiện khi khác tên mỏ (cả trang chủ, trang đá).
  - `/loat-bai/`: chia theo 7 khu của trang Chủ đề, mô tả trang không nói "fanpage".
  - Nội dung: almandine gắn mỏ Bảo Yên (G&G 61(4) 2025 gọi là pyrope–almandine, bài almandine ghi rõ pyrope trội hơn); chrysocolla dùng ghi chú hệ tinh thể vì nguồn mâu thuẫn; aquamarine thêm câu và nguồn về Phú Thọ.
  - Ảnh: 7/7 đá thiếu ảnh đã có ảnh mở đầu. Howlite dùng ảnh mẫu thật Tick Canyon có nhãn bảo tàng thay cho infographic (theo tiền lệ V5: không dùng infographic làm ảnh mở đầu). Onyx không dùng ảnh "onyx" canxit hay onyx đen nhuộm.
  - Bảng trong thân bài: script bọc bảng trong `Base.astro` theo dõi cả kích thước bảng, vì bảng nở ra sau khi font tải làm trang tràn ngang ở 320px.
- **Lý do:** Theo kế hoạch `docs/phien-ban/v7.md`, ưu tiên đúng nguồn, dễ đọc, trang nhẹ.
- **Phương án bỏ:** Ghi trong `v7.md` và báo cáo agent; chính là gom nguồn theo nước, icon SVG trên thẻ mỏ, bốn mức độ cứng loại trừ nhau.
- **Đảo ngược:** Dễ, mỗi điểm nằm trong một file trang tương ứng.

### 2026-12-04 — Phiên bản 7: thẻ đá có ảnh, lọc độ cứng theo cận dưới, ghi chú hệ tinh thể, /mo/ tách hai bản
- **Bối cảnh:** Kế hoạch `docs/phien-ban/v7.md` (Product Design) cần chốt 4 điểm trước khi giao agent.
- **Quyết định:** (1) Ảnh thẻ `/da/` lấy từ ảnh mở đầu (`chonAnhMoDau`), cỡ 240px; ghi công ảnh chỉ hiện ở trang đá, không lặp trên thẻ. (2) Bộ lọc độ cứng chỉ đọc số trước dấu ngoặc và xét cận dưới, mỗi đá rơi vào đúng một mức. (3) Không thêm giá trị vào danh sách hệ tinh thể (game đọc danh sách này); đá không có một hệ dùng trường chữ `heTinhTheGhiChu`. (4) `/mo/` ở V7 sửa danh sách và khối mỏ Việt Nam; bản đồ nhẹ hơn để V8.
- **Lý do:** Ảnh thật giúp nhận ra đá nhanh hơn icon; lỗi "độ cứng 1982" của tugtupite do đọc nhầm năm trong nguồn; giữ game ổn định; phần nặng nhất của `/mo/` là danh sách 248 nơi chứ không phải bản đồ.
- **Phương án bỏ:** Ghi công trên từng thẻ (rối); thêm giá trị "Nhiều hệ"/"Hữu cơ" vào danh sách (phải sửa game); làm bản đồ và danh sách cùng lúc (quá nhiều việc trong một bản).
- **Đảo ngược:** Dễ; mỗi điểm nằm trong một file (`LuoiDa.astro`, `src/pages/da/index.astro`, hai file config, `src/pages/mo/index.astro`).

### 2026-12-04 — Tìm kiếm: chỉ mục cả bài đá, bỏ phần lặp lại
- **Bối cảnh:** Pagefind chỉ lấy thân bài trong khối ảnh; định nghĩa thuật ngữ, bộ ảnh, chip và nguồn làm nhiễu kết quả.
- **Quyết định:** `data-pagefind-body` đặt trên `<article>` trang đá; bộ ảnh, chip chủ đề, loạt bài, nguồn sách gắn `data-pagefind-ignore`. Bộ lọc "Loại trang" khai báo bằng meta trong `Base.astro`.
- **Lý do:** Tìm "composite" phải ra trang hồng ngọc, không ra mọi trang có thẻ thuật ngữ.
- **Phương án bỏ:** Đặt bộ lọc theo từng trang (dễ quên ở trang mới).
- **Đảo ngược:** Dễ, xoá thuộc tính trong `src/pages/da/[slug].astro`.

### 2026-12-04 — Trang chủ V6: chi tiết agent UI tự chọn
- **Bối cảnh:** Agent UI/UX V6 gặp vài lựa chọn nhỏ khi dựng trang chủ, tìm kiếm, thuật ngữ.
- **Quyết định:** Singleton `trang-chu.yaml` có thêm `moTieuBieu` và `goiYTim` (designer sửa được); trang chủ trỏ "Bắt đầu" về `/chu-de/#bat-dau`; thẻ nhu cầu mua hàng tên "Mua trang sức"; thuật ngữ khó xếp nhóm được xếp theo nơi dùng nhiều nhất; ô lọc thuật ngữ khớp chuỗi con, không phân biệt dấu; trang `/da/` có link sang `/nhom/` vì menu không còn mục "Nhóm".
- **Lý do:** Theo kế hoạch `docs/phien-ban/v6.md`; ưu tiên người đọc và việc designer tự sửa trong Keystatic.
- **Phương án bỏ:** Cứng hoá danh sách trên trang chủ trong code; lọc thuật ngữ khớp đầu từ (bỏ sót cụm giữa tên).
- **Đảo ngược:** Dễ, sửa trong Keystatic > Trang chủ hoặc file tương ứng.

### 2026-12-04 — Đá liên quan của chủ đề: được gắn theo hiện tượng ghi trong bài đá
- **Bối cảnh:** 58 đá không thuộc chủ đề nào; chỉ 24 đá được bài chủ đề nhắc tới bằng câu văn.
- **Quyết định:** ngoài đá được nhắc trong bài chủ đề, cho phép gắn đá vào `daLienQuan` khi chính bài đá ghi rõ hiện tượng đúng chủ đề (mắt mèo, đổi màu dưới UV, song tinh chữ thập, nhuộm/tẩm, hàng giả thuỷ tinh). Không gắn chỉ vì một dòng trong bảng Mohs hay bảng tháng sinh. Kết quả: còn 20 đá mồ côi.
- **Lý do:** người đọc trang đá được dẫn tới bài giải thích đúng hiện tượng của đá đó.
- **Phương án bỏ:** viết thêm câu vào bài chủ đề cho đủ số; gắn hàng loạt vào bài thang Mohs.
- **Đảo ngược:** dễ, xoá slug trong `daLienQuan` qua Keystatic.

### 2026-12-04 — Phiên bản 6: trang chủ theo nhu cầu, menu 6 mục, bỏ bản đồ khỏi trang chủ
- **Bối cảnh:** Product Design (`docs/phien-ban/v6.md`) thấy trang chủ lặp danh sách loạt bài và khu chủ đề, bản đồ chiếm khoảng 290 KB trên 478 KB, tìm kiếm dính định nghĩa thuật ngữ.
- **Quyết định:** làm theo v6.md: 3 lối vào (người mới, học kiểm định có game, người mua), singleton Keystatic "Trang chủ"; menu bỏ "Nhóm" (trang nhóm sáng nút Đá quý), chân trang 3 nhóm; bản đồ chỉ còn ở `/mo/`; Pagefind bỏ hộp định nghĩa thuật ngữ, thêm cả trang đá; trang Thuật ngữ có lọc và nhóm. Nội dung: chuẩn hoá tiêu đề bài đá (cập nhật game cùng lúc), nối thêm "Dễ nhầm với", giảm đá mồ côi xuống ≤ 20.
- **Lý do:** trang Chủ đề 7 khu và game đã gánh phần điều hướng; trang chủ chỉ cần chỉ đường.
- **Phương án bỏ:** giữ nguyên trang chủ và thêm khối mới (dài thêm, lặp thêm).
- **Đảo ngược:** trung bình, revert commit Phiên bản 6.

### 2026-12-04 — Game "Phòng kiểm định": 4 chế độ, vào menu chính
- **Bối cảnh:** game đã chơi được đủ 4 chế độ (ca kiểm định theo 7 bước, thật/tổng hợp/giả/xử lý, thuật ngữ, nguồn gốc), tự kiểm luật sinh ca đạt.
- **Quyết định:** bỏ noindex, thêm "Phòng kiểm định" vào menu chính (mục thứ 7, trước Tìm kiếm; ở 320px menu tự xuống dòng, không tràn). Mỗi chế độ là một trang riêng nối bằng link thường. Không dùng trường `xuLy` (văn xuôi gộp, không tách đáp án). Ô có rào đón ("có thể", nguồn mâu thuẫn) chỉ hiện chữ, không dùng để loại nghi vấn. Bỏ câu "vật liệu khác nhuộm giả đá" vì vừa là giả vừa là xử lý. Chuỗi đúng chỉ tính ca đoán đúng ngay lần đầu.
- **Lý do:** mọi câu hỏi phải có đúng một đáp án suy ra từ bài viết, không bịa số.
- **Phương án bỏ:** tab trong một trang (sai mẫu điều hướng); dùng bao thể làm phép thử loại trừ (dữ liệu là chữ tự do).
- **Đảo ngược:** dễ, xoá dòng menu trong `src/layouts/Base.astro`.

### 2026-12-04 — Phiên bản 2 thành đợt nội dung, kế hoạch giao diện dời sang V3
- **Bối cảnh:** ảnh và đá mới xong trước khi kế hoạch Product Design V2 viết xong; chờ thì dữ liệu nằm yên trên máy.
- **Quyết định:** push ngay dữ liệu thành Phiên bản 2. Kế hoạch Product Design (trang chi tiết đá có ảnh mở đầu, gom Nhận biết + Dễ nhầm với) thành kế hoạch giao diện (file `docs/phien-ban/v5.md`; làm ở Phiên bản 5 vì nội dung đợt hai và game xong trước), cùng 4 loạt chủ đề mới và game. Chuẩn hoá tiêu đề trong bài đá (N2) chờ agent game xong vì game đọc bảng theo tiêu đề.
- **Lý do:** nội dung lên web sớm, vòng giao diện vẫn có Product Design vạch trước.
- **Đảo ngược:** không cần; chỉ là thứ tự.

### 2026-12-04 — Đá hiếm mới: giữ tên tiếng Anh, để trống nhóm khi không khớp
- **Bối cảnh:** brazilianite, petalite và các đá hiếm đợt này không có tên tiếng Việt thông dụng, không thuộc 13 nhóm hiện có.
- **Quyết định:** `ten` dùng tên tiếng Anh; `nhom` để trống; thêm nước mới khi có nguồn (Thuỵ Điển, Na Uy, Hy Lạp); toạ độ nơi xuất hiện ước lượng, ghi rõ trong `moTa`.
- **Lý do:** đặt tên Việt tự chế sẽ khó tra; gán sai nhóm tệ hơn để trống.
- **Phương án bỏ:** phiên âm tên Việt; tạo nhóm mới cho một đá.
- **Đảo ngược:** dễ, sửa trường trong Keystatic.

### 2026-12-04 — Ảnh trang mỏ: dùng ảnh phong cảnh vùng khi không có ảnh mỏ
- **Bối cảnh:** Commons gần như không có ảnh mỏ đá quý Việt Nam có giấy phép mở.
- **Quyết định:** 5/12 trang mỏ có ảnh; ảnh phong cảnh ghi rõ "cảnh vùng, không phải ảnh mỏ" và gắn loại "Khác" trong Thư viện ảnh. Giữ ảnh núi lửa Hàm Rồng (mỏ peridot mang tên núi này). 7 trang để trống thay vì dùng ảnh không chắc đúng nơi.
- **Lý do:** đúng nguồn hơn có ảnh.
- **Đảo ngược:** dễ, xoá dòng ảnh trong bài mỏ.

### 2026-12-04 — Làm qua đêm theo 10 phiên bản, mỗi bản tự push
- **Bối cảnh:** chủ dự án muốn sáng 2026-12-05 site sạch, nhiều nội dung, qua ít nhất 10 phiên bản, mỗi bản có Product Design vạch trước và UI/UX review.
- **Quyết định:** vòng mỗi bản: Product Design viết `docs/phien-ban/vN.md` → UI/UX dựng + agent nội dung/ảnh lấy dữ liệu → kiểm chứng + build → commit "Phiên bản N" và push ngay → UI/UX review ghi nhận xét cho bản sau. Lộ trình dự kiến ở `docs/phien-ban/README.md`. Đợt đang chạy là V1.
- **Lý do:** mỗi bản nhỏ, kiểm được, lên web ngay; lỗi bản nào sửa ở bản sau.
- **Phương án bỏ:** một đợt lớn push một lần cuối (rủi ro, khó review).
- **Đảo ngược:** dễ, mỗi bản là một commit riêng, có thể revert.

### 2026-12-04 — Tối đa 20 agent chạy cùng lúc, phần còn lại xếp hàng
- **Bối cảnh:** chủ dự án cho phép 40 agent, nhưng công cụ giới hạn 20 agent đồng thời (biến `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`).
- **Quyết định:** chạy 20, xếp hàng 8 việc còn lại (4 cặp đá: axinite/hambergite, pollucite/tugtupite, sapphirine/dumortierite, apophyllite/orthoclase; 4 loạt chủ đề mới) và giao ngay khi có agent xong. Không tự đổi biến môi trường.
- **Đảo ngược:** chủ dự án có thể đặt biến `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS=40` rồi mở lại phiên.

### 2026-12-04 — Đợt nội dung mới: 24 đá, 4 loạt chủ đề, kiểm chứng lại 24 chủ đề đợt 4
- **Bối cảnh:** chủ dự án cho phép tới 40 agent, muốn xử lý nội dung, ảnh, sắp xếp, thêm nội dung.
- **Quyết định:** thêm 24 đá ít gặp nhưng có nguồn khoáng vật học (phenakite, euclase, brazilianite, petalite, sphalerite, cassiterite, smithsonite, sugilite, charoite, serpentine, staurolite, clinohumite, grandidierite, painite, jeremejevite, musgravite, axinite, hambergite, pollucite, tugtupite, sapphirine, dumortierite, apophyllite, orthoclase); 4 loạt chủ đề mới (đọc chứng thư kiểm định, bao thể, đá quý qua lịch sử, kim hoàn cơ bản); 3 agent kiểm chứng chỉ đọc cho 24 chủ đề đợt 4.
- **Lý do:** đá phổ biến đã đủ; các đá này hay gặp trong sách ngọc học và có Handbook of Mineralogy. Chủ đề mới lấp chỗ trống cho người mua (chứng thư, kim hoàn) và người học (bao thể).
- **Phương án bỏ:** đá tổng hợp/mô phỏng làm trang riêng (vi phạm quy tắc); đá tên thương mại tâm linh không có nguồn khoáng vật.
- **Đảo ngược:** dễ, xoá file bài và mục trong loạt bài.

### 2026-12-04 — Game: mở rộng "Phòng kiểm định" thành game đầy đủ
- **Bối cảnh:** chủ dự án muốn game mode kiểm thử đá quý dựa trên toàn bộ nội dung.
- **Quyết định:** một agent vừa thiết kế vừa dựng, giữ hướng A (phòng kiểm định) và thêm dụng cụ theo 7 bước kiểm định, chế độ "Thật, tổng hợp, giả hay xử lý?", ôn thuật ngữ, có thể thêm "Đá này từ đâu". Dữ liệu dụng cụ mới chỉ lấy từ bảng trong bài, không bịa; thêm link "Phòng kiểm định" vào menu khi chơi ổn.
- **Lý do:** đã có MVP và tài liệu thiết kế; một người viết code tránh đè nhau.
- **Phương án bỏ:** game 3D chế tác (thiếu số liệu có nguồn), nhiều agent cùng viết game.
- **Đảo ngược:** dễ, gỡ link menu, thêm lại noindex.

### 2026-12-04 — Trang Chủ đề: 7 khu theo nhu cầu người đọc, singleton Keystatic
- **Bối cảnh:** chủ dự án thấy trang Chủ đề lộn xộn, kiểm định rải rác.
- **Quyết định:** 7 khu (Bắt đầu, Học kiểm định 3 chặng, Mua và chăm sóc, Ánh sáng và màu sắc, Đá quý Việt Nam, Đá nổi tiếng, Văn hoá và tín ngưỡng). Cấu hình ở Keystatic > Sắp xếp > Trang Chủ đề (`src/content/trang-chu-de.yaml`); bài chưa xếp tự vào khu "Khác".
- **Lý do:** dữ liệu cũ không cho biết loạt nào thuộc khu nào; singleton cho designer tự sắp mà không sửa code.
- **Phương án bỏ:** suy ra từ trường `loai` (đã thử, chính là nguyên nhân lộn xộn).
- **Đảo ngược:** trung bình, xoá singleton và trả `src/pages/chu-de/index.astro` về bản cũ trong git.

### 2026-12-04 — Ảnh: chỉ Wikimedia Commons có giấy phép mở, bắt buộc ghi công
- **Bối cảnh:** chủ dự án muốn bài có ảnh, gợi ý "crawl data về đá".
- **Quyết định:** chỉ lấy ảnh Commons CC0 / Public domain / CC BY / CC BY-SA qua `scripts/anh/lay-anh-commons.py`; mỗi ảnh vào Thư viện ảnh kèm tác giả, giấy phép, trang gốc và hiện dòng "Ảnh: …" dưới ảnh. Agent phải mở từng ảnh xác nhận đúng đá. 2–3 ảnh mỗi bài.
- **Lý do:** ảnh GIA, IGS, shop có bản quyền; CC BY/BY-SA bắt buộc ghi tác giả.
- **Phương án bỏ:** crawl ảnh từ trang tham khảo (vi phạm bản quyền, CLAUDE.md cấm).
- **Đảo ngược:** dễ, xoá dòng ảnh trong bài.

### 2026-12-04 — Nguồn trích dẫn: thu gọn hiển thị, không xoá dữ liệu
- **Bối cảnh:** chủ dự án thấy "nguồn trích dẫn quá dài".
- **Quyết định:** danh sách nguồn cuối bài gập trong một dòng "Nguồn tham khảo · n nguồn"; `thongSo` chỉ còn số + ghi chú ngắn, đối chiếu nguồn để trong bảng thân bài; thân bài chỉ nêu tên nguồn khi nguồn mâu thuẫn.
- **Lý do:** CLAUDE.md bắt buộc mọi số liệu có nguồn, nên giữ dữ liệu, chỉ đổi cách hiện.
- **Đảo ngược:** dễ, sửa `src/components/NguonSach.astro`.

### 2026-12-04 — Giữ nhóm pyroxene, tên nước Mali và Áo
- **Bối cảnh:** agent kiểm chứng hỏi vì ngoài danh sách quy định ban đầu.
- **Quyết định:** giữ cả ba; thêm vào danh sách quy tắc.
- **Lý do:** trang nhóm pyroxene đã có nguồn; Mali (Kayes) và Áo (Knappenwand) là nơi xuất hiện có nguồn.

### 2026-12-03 — Ngọc bích là tên chung cho cả jadeite và nephrite
- **Quyết định:** hai trang `ngoc-bich-jadeite` và `ngoc-bich` (nephrite), ghi thêm tên khoáng vật; URL cũ `/da/ngoc-phi-thuy/` chuyển hướng.
- **Lý do:** chủ dự án chọn "Ngọc bích cho cả hai".

### 2026-12-04 — Trang đá V2 (U1–U7): ảnh mở đầu, gập Thông số trên điện thoại
- **Quyết định:** ảnh mở đầu lấy theo `anhBia` → `anh` → ảnh inline trước `##` đầu; ảnh kéo lên bị bỏ khỏi thân bài qua `Astro.locals`. Dưới 60rem khối Thông số gập lại (mục lục cũng gập), nhãn giữ Nhóm, Độ cứng, Mỏ. "Dễ nhầm với" tự khớp tên đúng hoặc tên + từ chỉ màu, không khớp tiền tố lỏng. Đá không có chủ đề thì khối "Đọc thêm" với 2 chủ đề mặc định.
- **Lý do:** chỉ gập mục lục thì đoạn mở bài ở 320px nằm ở 1500–1650px, vượt tiêu chí ≤1300px. Gập cả Thông số đưa xuống 960–1210px mà không mất dữ kiện chính. Khớp lỏng sẽ nối "đá tổng hợp" sang trang đá thiên nhiên.

### 2026-12-04 — V6 N1/N3/N4 trên bài đá
- **N1:** đổi tên tiêu đề theo v5 N2, thêm "Trong lịch sử" và "Lịch sử & ứng dụng" vào nhóm "Trong văn hoá & lịch sử". "Chất lượng"/"Yếu tố chất lượng" thành `### Đánh giá chất lượng` cuối mục Màu sắc. Chỉ dời "Nhận biết & kiểm định" xuống cuối, các mục khác giữ thứ tự cũ (không ép đủ thứ tự chuẩn: phần còn lại cần đọc nội dung). Ngoại lệ: `ngoc-luc-bao`, `thach-anh-tim` có bài "Viên đá của…" chép nguyên ở cuối, đi cùng dòng "Bài gốc"; Nhận biết đứng ngay trước phần đó. `chrysoberyl-mat-meo` gộp "Lịch sử & tên gọi" với "Trong văn hoá & lịch sử" tại vị trí đầu.
- **Game:** `mucNhanBiet` cắt thêm ở dòng "Bài gốc:" vì Nhận biết giờ là `##` cuối.
- **N4:** chỉ điền 16 mục v6 đã soát; mục treatment khác (vd. ametrine "Thạch anh tím được xử lý…") và mục "ngọc bích/lapis + jasper nhuộm" để chữ thường vì link sẽ bao cả phần đá nhuộm. Mục có `da` chọn tay mà tên trang không đứng đầu ("Azurit, lazulit, ngọc lam"): `trang-da.ts` link đúng đoạn có tên trang.
- **N3:** sửa dòng bắt đầu bằng `{% tu` bằng cách đưa `**` ra ngoài thẻ (`**{% tu %}X{% /tu %}**`), hoặc thêm một chữ dẫn khi thuật ngữ không in đậm; sửa luôn đoạn văn ở chủ đề/nhóm vì cùng nguy cơ lỗi 500. "Đổi màu" chỉ gắn khi nói về hiện tượng theo nguồn sáng; bỏ chữ "nhuộm" nghĩa bóng (sắt "nhuộm", nhuộm màu tự nhiên) và tên mục trong ngoặc kép / "mục Xử lý".

### 2026-12-04 — V13: hướng nào từ thiết kế "Nhà Thẩm Định" đưa vào bàn thẩm định
- **Bối cảnh:** chủ dự án bảo review game design và đưa thêm hướng từ dự án Godot; agent liệt kê 12 mục.
- **Quyết định:** làm sáu mục nhỏ: lời khách đúng 1/n, ít nhất hai nghi vấn cùng màu, sổ ghi "Gạch N", dòng lai lịch theo hình thức, ca trực 5 mẫu kèm tổng kết, dấu kết luận trên phiếu. Để sau: âm thanh, kết luận tự nhiên/tổng hợp/xử lý, "Chưa đủ căn cứ", UV sóng dài/ngắn, Esc huỷ kéo.
- **Giữ điểm và hai lần đoán** dù GDD khuyên tránh (điểm làm phần thưởng, đoán thử): bỏ là đổi cả ba chế độ khác dùng chung bảng điểm; trang tổng kết ca trực đã đưa "đá đã nhận ra, link tới bài" lên trước điểm.
- **Lai lịch chỉ theo hình thức**, không theo loài/mỏ/xử lý: câu theo loài sẽ lộ đáp án.
- **Kính lúp lấy nét:** độ nét đúng khác nhau mỗi mẫu (30–89), dải rõ ±4 — đủ hẹp để phải vặn, đủ rộng cho bàn phím (bước 1).
- **Đảo ngược:** `ban.ts` (`LAI_LICH`, `mauToiThieu`, `khachNoi`), `ban-tham-dinh.ts` (`SO_MAU_CA`, `NET_DU`).
