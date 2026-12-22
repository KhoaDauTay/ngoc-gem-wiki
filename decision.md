# Nhật ký quyết định

AI tự quyết những lựa chọn thường ngày trên dự án Ngọc và ghi lại ở đây (skill `.claude/skills/tu-quyet-dinh`). Chủ dự án đọc lại khi rảnh; muốn đổi quyết định nào thì nói, AI sẽ sửa và ghi thêm dòng "Chủ dự án đổi".

## Nhật ký

### 2026-12-22 — Bàn nuôi: gọn dải Đặt sẵn, lối vào mọi nơi đá hình thành, trang mỏ mở đúng đá
- **Dải Đặt sẵn** (`chiaDatSan` trong `src/nuoi/logic.ts`): "Về như đầu" + tối đa 3 nút; mỗi đá khác một nút trước (lấy cách đặt ít điều kiện nhất của đá, đá của kệ ban đầu coi như đã có), rồi biến thể màu, rồi kết quả không đá/không hình thành, "Bỏ hết các chất" cuối. Phần còn lại sau nút `aria-expanded` "Thêm n cách đặt" (đổi thành "Thu gọn"), không dùng `<details>` vì nằm trong hàng flex-wrap; đổi nơi thì dựng lại nên tự thu gọn.
- **Trang đá:** một nút mỗi môi trường có đá (không `khongMoc`), tự nhiên trước; mỗi môi trường lấy kết quả của kệ ban đầu nếu ra đá này (sapphire ở bazan mở sapphire lam đậm, không phải "Sapphire và zircon"), không thì kết quả ít điều kiện nhất; chữ "Xem đá này hình thành ở <nơi>", phòng lab "Xem đá này được nuôi bằng <cách nuôi viết thường>" (tên phương pháp đặt sau "ở" đọc không xuôi). **Kho giữ một chip** (lối đầu) cho gọn.
- **Trang mỏ:** mỗi môi trường một link, mở kệ ra đá đầu tiên của mỏ (thứ tự lưới đá trên trang) có kết quả ở đó; chữ nêu tên đá theo `tenDayDu` ("Xem Peridot hình thành ở đây"); không đá nào có thì mở kệ mặc định.

### 2026-12-22 — Bàn nuôi vòng 6: môi trường thứ 8 "Bazan Tây Nguyên" (kiểu cảnh `bazan-mang`)
- Chép từ bản nháp `docs/lab/nuoi-bazan-nhap.yaml` (đã xoá). Bỏ hai kết quả "corundum (gần như) không màu": bài về bốn vùng mỏ miền Nam không ghi; nhôm không sắt/titan rơi về "Bài chưa ghi".
- Mọi kết quả trừ "Không có đá nào lên tới mặt đất" ghi thêm điều kiện `bazan-kiem: có`: lối vào từ trang đá dựng tổ hợp từ điều kiện, thiếu điều kiện này thì luật đầu (không có bazan kiềm) thắng và mất link.
- Kết quả gộp có sapphire (vẽ lam) thêm điều kiện sắt và titan (màu lam cần cặp Fe–Ti); "Zircon và peridot" thêm "không nhôm"; bốn kết quả chỉ có sapphire thêm "không zirconi". Nhờ vậy đá phụ vẽ theo kệ luôn khớp chữ kết quả. `da` của kết quả gộp là đá vẽ to; giaiThich nói rõ đá nào vẽ to.
- Cảnh vẽ đá ở đúng nơi mọc của nó (đá chính theo kết quả, đá phụ theo kệ, nhỏ hơn, màu minh hoạ cố định). Tắt bazan kiềm: trang tính kết quả của cùng kệ nếu bazan kiềm phun (`ketQuaPhun` trong hợp đồng cảnh) và cảnh vẽ đúng đá ấy nằm yên dưới sâu, ống tối mãi; không đoán từ kệ. Hai giai đoạn "sau" liền nhau: thêm `trongVai` vào hợp đồng cảnh (hàm `trongCungVai`), không đổi vai giai đoạn của designer.
- Trang đá sapphire vẫn mở Bàn nuôi ở "Khối đá hoa Lục Yên" (môi trường tự nhiên đầu tiên theo `thuTu` có sapphire); zircon, peridot mở bazan Tây Nguyên; năm trang mỏ bazan có link. Không đổi luật chọn lối vào.
- Topaz trong pegmatit giữ dạng lăng trụ có chóp: hai dạng mới (lăng trụ bốn phương, mảnh mòn) không hợp topaz (trực thoi).

### 2026-12-22 — Bàn nuôi: chọn hoá chất bằng lọ (chủ dự án: "nhiều nút phải bấm quá")
- Hai agent UI/UX và Product Design soát, cùng khuyên: một nút hình lọ mỗi chất, bấm xoay vòng nấc; lọ 3D bấm được như lối tắt (không làm kéo lọ vào bình, không dùng vuốt: đụng cuộn trang). Bàn 7 chất còn 7 nút thay 21.
- Số nấc tự suy từ dữ liệu: chất có điều kiện "chút ít"/"nhiều" thì 3 nấc, còn lại bật/tắt; designer không phải khai thêm. URL `them=` giữ định dạng cũ.
- Đổi nấc thì chờ 800ms không bấm mới mọc lại; "Đặt sẵn" (sinh tự động, chỉ nói nấc, không lộ tên đá) đưa lên trên kệ, test bảo đảm mọi kết quả tới được bằng một lần bấm.

### 2026-12-22 — Bàn nuôi tinh thể vòng 4: viết câu có nguồn trước, rồi mới lên bàn
- **Bài bổ sung (đã đọc toàn văn nguồn):** thạch anh tím (sắt + bức xạ ion hoá; ít nhôm; không quá 400–500 °C; hốc trong bazan ở Rio Grande do Sul) theo Balitsky 1999, Vasconcelos 1994, Epstein 1988; ngọc lục bảo ở đới phản ứng (Giuliani & Groat 2019); ngọc lục bảo, alexandrite, sapphire lam trợ dung (Schmetzer 2016, Schmetzer 1996, Kane 1982, Saeseaw 2020). Bỏ Ramaura khỏi sapphire (Ramaura chỉ làm hồng ngọc). Câu "thạch anh tím kết tinh muộn quanh lõi pegmatit" bị bỏ vì không nguồn nào đỡ.
- **Môi trường mới:** Hốc thạch anh (ô "Bức xạ tự nhiên" ghi rõ là điều kiện, không phải chất; không có kệ "nhiệt sau khi mọc" vì nguồn ghi màu citrine tự nhiên chưa được nghiên cứu), Pegmatit gặp đá giàu crom. Trợ dung thêm berili, silic. Hai kiểu cảnh mới `hoc-bazan`, `doi-phan-ung` (2D và 3D) cho khớp chữ.
- **Còn để "Bài chưa ghi":** thạch anh không có sắt lẫn nhôm (không câu bài nào nói thẳng), beryl không màu trong nồi thuỷ nhiệt.
- **3D:** giữ một sân khấu khi đổi nơi (`doiKieu` thay bình), huỷ lượt đang dựng, chỉ hiện khi khung đầu đã vẽ đúng trạng thái trang; mất context một lần thì cả phiên dùng 2D. Đổi nơi khi đã có 3D thì bình mới biên dịch ngay trên màn hình (có thể giật một lần): chấp nhận, đổi lại không phải dựng renderer mới.

### 2026-12-22 — Bàn nuôi tinh thể vòng 3 (chủ dự án: "làm hết, không cần duyệt")
- **Khung:** giai đoạn có `vaiTro` (chuẩn bị, biến đổi, mọc, sau) thay cho cờ `moc`, cảnh vẽ theo vai trò nên thêm bớt giai đoạn vẫn đúng. Hợp đồng cảnh chung `src/nuoi/canh.ts` cho 2D và 3D; trang luôn dựng 2D trước rồi thử nâng lên 3D (`src/nuoi/nap-canh.ts`; `?canh=2d` hoặc máy không có WebGL2 thì giữ 2D).
- **Kết quả hình thành nơi khác:** trường `khongMoc` (+ `moiTruongKhac`): bàn không vẽ tinh thể mọc, chỉ giải thích (vd. hồng ngọc nhiều sắt ở đá hoa, ngọc lục bảo trong hốc pegmatit).
- **`kiem` duyệt mọi tổ hợp kệ** (3^n, tối đa 9 chất): kết quả không tổ hợp nào tới được là lỗi chặn build; `--bang-nuoi` in bảng tổ hợp cho người soát khoa học.
- **3D:** dựng trên sân khấu Xưởng (`taoSanKhau`), kệ lọ có nhãn, 5 bình chứa, tinh thể theo dạng; chỉ vẽ liên tục khi đồng hồ chạy. PWA: trang nằm trong precache nên kéo thêm ~30 KB chunk 3D (có cả `san-khau` của Xưởng); giữ, để 3D chạy được khi mất mạng.
- **Môi trường mới (chỉ câu đã có trong bài):** Hốc pegmatit granit (Thường Xuân, Thạch Khoán), Trợ dung, Thuỷ nhiệt. Bỏ thạch anh tím tự nhiên (bài chưa ghi chất tạo màu; chiếu xạ không phải chất trên kệ), beryl đỏ (mọc trong rhyolit), ngọc lục bảo/alexandrite trợ dung (bài chưa ghi nguyên liệu).
- **Lối vào:** trang đá ("Xem đá này hình thành thế nào", "Xem đá này được nuôi trong phòng lab"), Kho (chip trong khung xem trước), trang mỏ (trường `mo` của môi trường). Kính hiển vi nhận `?mau=<id biến thể>` để mở đúng mẫu của phương pháp (Verneuil, trợ dung); không có mẫu khớp thì không hiện link.
- **Review sửa:** "chút ít sắt" vẫn ra hồng ngọc ở Lục Yên (nghèo sắt ≠ không có sắt); spinel Verneuil tách theo tỷ lệ 1 : 1 và cần không sắt; bỏ Ramaura khỏi sapphire trợ dung; đồng hồ Lục Yên không còn chạy lùi tuổi; kệ phòng lab gọi "Nguyên liệu" (không chỉ Verneuil dùng bột).
- **Cần viết thêm vào bài (có nguồn) trước khi lên bàn:** chất tạo màu thạch anh tím (`thach-anh-tim`), nguyên liệu và chất màu của ngọc lục bảo, alexandrite, sapphire tổng hợp (`phuong-phap-tong-hop-da-quy`), ngọc lục bảo ở đới phản ứng pegmatit với đá giàu crom (`da-quy-hinh-thanh-the-nao`), kiểm lại nguồn câu Ramaura ở `sapphire.mdoc`.

### 2026-12-22 — Bàn nuôi tinh thể (phòng lab hoá học), vòng 1–2
- **Chủ dự án chốt:** tách hai nhánh Trong tự nhiên / Trong phòng lab; có đồng hồ kéo dài để xem quá trình hình thành; chỉ xem và thử, **không lưu** đá nuôi ra (không hồ sơ, không Lịch sử); làm theo vòng Req → Imple → Test → Review. Đề xuất: `docs/lab/nuoi-tinh-the-de-xuat.md`, yêu cầu từng vòng: `docs/lab/nuoi-tinh-the.md`.
- **Agent tự quyết:**
  - Trang `/phong-kiem-dinh/nuoi-tinh-the/`, tên "Bàn nuôi tinh thể", thẻ ở nhóm "Hai bàn" của Xưởng (không làm dụng cụ thứ 15: viên đá là đầu ra, không phải đầu vào).
  - Nhánh tự nhiên gọi kệ là "Trong đá mẹ có" (không ai "thêm" crom ngoài tự nhiên); nhánh lab gọi "Bột nguyên liệu".
  - Dữ liệu là collection Keystatic `moiTruongNuoi` (một file một môi trường/phương pháp: giai đoạn, kệ chất ba nấc, kết quả theo điều kiện xét từ trên xuống). Chưa tách collection `hoaChat` riêng: chất nằm ngay trong từng môi trường cho dễ soạn.
  - Vòng 1 chỉ dùng câu đã có nguồn trong bài, không chờ đợt nội dung mới: Đá hoa Lục Yên (hồng ngọc, spinel đỏ/lam/tím/cam–tía/tím–lam, sapphire lam, hồng ngọc nhiều sắt kèm câu "bài chưa ghi ở Lục Yên") và Verneuil (hồng ngọc, sapphire lam, spinel theo tỷ lệ magie : nhôm). Hỗn hợp bài không ghi: "Bài chưa ghi điều gì xảy ra với hỗn hợp này", không vẽ đá nứt hay đục tự suy.
  - Cảnh 2D SVG trước, 3D để vòng sau. Kiểu cảnh hiện có vẽ theo 4 giai đoạn.
  - "Đặt lên bàn thẩm định" chỉ hiện cho đá chơi được; nhánh lab chỉ khi bàn có mẫu tổng hợp chơi được (spinel chưa có nên không hiện).
- **Review (2 agent độc lập):** code (XSS khối JSON, mã chất và màu hex Keystatic khác Zod, mảng rỗng, `replaceState` khi kéo, focus khi đổi nơi) và khoa học (crom + coban ra spinel tím, sắt + crom ra cam–tía, chút ít magie vẫn ra corundum, hồng ngọc tổng hợp có sắt thành "bài chưa ghi", spinel Verneuil dư nhôm bị nứt, bỏ "lò hàng nghìn độ", "nhà máy"). Đã sửa hết.

### 2026-12-08 — Keystatic không mở được bài alexandrite (chủ dự án báo)
- **Lỗi:** "Field validation failed: noiDung … tag has unexpected children" ở dòng 65 thân bài. Nguyên nhân: `{% chuThich loai="…" %}chữ{% /chuThich %}` viết liền một dòng thì Markdoc coi là thẻ nội dòng chứa chữ trần; thẻ `chuThich` là khối bọc (wrapper) trong Keystatic, chỉ nhận đoạn văn bên trong, nên trình soạn từ chối cả bài. Site build vẫn bình thường nên trước giờ không ai thấy. 46 khối ở 44 bài (42 đá, 2 chủ đề) đều do agent viết, không phải từ Keystatic.
- **Sửa:** tách thành thẻ mở / nội dung / thẻ đóng trên ba dòng (đúng dạng Keystatic tự lưu). Chữ không đổi; trang hiện chú thích như cũ (nội dung thành một đoạn `<p>`, CSS `ChuThich.astro` đã bỏ lề dưới của phần tử cuối).
- **Chặn lại:** `kiem-noi-dung.mjs` báo lỗi (chặn build) khi thẻ mở `chuThich` có chữ theo sau trên cùng dòng. Thêm `npm run kiem-ks` chạy chính bộ đọc của Keystatic (bản trình duyệt qua Vite SSR) trên cả 207 bài: trước khi sửa bắt được bài lỗi, sau khi sửa 0 lỗi. Không gắn `kiem-ks` vào build vì cần khoảng nửa phút và nạp cả `keystatic.config.ts`.

### 2026-12-08 — Lấp nguồn quang phổ, UV, bao thể còn thiếu; nβ andalusite, iolite; kho trên điện thoại giả lập
- **Uvarovite:** thêm hàng Phát quang "trơ dưới UV sóng dài 365 nm và sóng ngắn 254 nm" và nửa câu bao thể (tinh thể trong suốt thường không có bao thể; nhiều tinh thể nửa trong chứa cromit sót lại, bao thể lỏng, vết nứt) theo Spiridonov, Alferova, Fattykhov, *J. Gemmology* 30(1/2) 2006, tr. 100 (đã đọc chữ trong PDF Gem-A; bài tr. 91–102; phương pháp ghi 365/254 nm ở tr. 92). Ghi rõ phạm vi: garnet lục Saranovskoye 17–92% thành phần uvarovite, không viết thành "mọi uvarovite". Mindat, fluomin ghi phát quang đỏ: nguồn ngoài chuẩn, không dùng. Một thư mục điện tử ghi bài năm 2019; chân trang PDF ghi "J. Gemm., 2006, 30, 1/2, 91-102", theo PDF.
- **Larimar:** thêm hàng "Phổ đo bằng máy" (Woodruff & Fritsch, G&G 25(4) 1989, tr. 222, đã đọc PDF; đo bằng phổ kế Pye Unicam 8800). Cố ý **không** đặt tên hàng có chữ "quang phổ"/"phổ hấp thụ" vì `anh-xa-hang.ts` sẽ gắn nút "Đo" mở kính quang phổ cầm tay, mà bài không nói kính cầm tay thấy gì. Bài hội nghị IGC 2025 (Choudhary, giả larimar bằng thuỷ tinh) ghi "trơ dưới sóng dài", trái Woodruff & Fritsch: chưa đọc kỹ câu đó nói về larimar thật hay đồ giả, giữ số G&G 1989.
- **Thạch anh khói:** hàng Kính quang phổ "Không đặc trưng" đã có, IGS (đã có trong `nguon`) nói thẳng "Absorption spectrum: Not diagnostic". Không đổi.
- **nβ andalusite, iolite: không điền.** Handbook of Mineralogy cho andalusite một bộ số (α 1,632, β 1,636, γ 1,643) thấp hơn cả dải G&G 2009 của bài; cordierite là dải cả loài (β 1,532–1,574), rộng hơn dải GIA của iolite đá quý (chiết suất đổi theo Fe, G&G 53(1) 2017 tr. 91). Ghép hai nguồn thành một dải sẽ sai; không có nguồn nβ cho đúng vật liệu đá quý.
- **Vẫn chưa có nguồn nói thẳng:** quang phổ obsidian, uvarovite (chỉ có bài khoáng vật học đo UV-VIS); UV charoite (nguồn ngoài chuẩn mâu thuẫn), UV riêng thạch anh khói (IGS chỉ nói thạch anh nói chung "most varieties inert"); nhân đôi cạnh giác kunzite (đã xem GIA, IGS hai bài, Read *Gemmology* 2005 tr. 289, G&G 2013; Gemology Project chỉ nói diopside hiện đôi mạnh hơn). Google Books chặn (429) nên chưa tra Webster, O'Donoghue, Liddicoat.
- **Kho /da/ giả lập điện thoại (375×812, UA Android, cảm ứng) trên bản thật:** trang ngoài không cuộn (scrollY 0, chiều cao tài liệu bằng khung), lưới cuộn trong, ngăn kéo Thư mục mở/đóng được, kiểu xem bảng cuộn ngang. iOS Safari thật vẫn chưa thử.

### 2026-12-08 — Bao thể pyrite, uvarovite; nhân đôi cạnh giác kunzite (tìm lại)
- **Pyrite:** thêm dòng "Bao thể, bề mặt": đá đục nên chỉ tả bề mặt. Vân sọc theo đối xứng pyritohedron, bề mặt xỉn tối và óng ngũ sắc, theo Handbook of Mineralogy (đã có trong `nguon`). Bỏ ý "sọc hai mặt kề nhau vuông góc" vì chỉ thấy trong tóm tắt tìm kiếm, chưa đọc nguồn.
- **Uvarovite:** thêm dòng "Bao thể, cấu trúc" chỉ với điều Handbook of Mineralogy ghi: màu có thể chia vùng (lát mỏng), mọc cùng chromite trong serpentinit chứa chromite, đá vôi biến chất, skarn (bỏ diopside, zoisite mà Handbook cũng ghi: game che tên đá khác thành "(ẩn tên)", câu thành khó đọc). Không dùng Prestvik (Norsk Geologisk Tidsskrift 54, 1974, tr. 178): bao thể nâu bán đục ở đó thuộc grossular crom Velfjorden (26% uvarovite), không phải uvarovite. Câu "chromite là bao thể đặc trưng" chỉ có trong tóm tắt tìm kiếm nên không ghi.
- **Kunzite:** vẫn không viết "nhân đôi"/"hiện đôi". Nguồn mới tìm được (Tuzlukov và cs., G&G 56(2) Summer 2020, GNI tr. 303–306) chỉ ghi viên 3.051 ct "dị hướng qua kính lúp và kính hiển vi tới 70×", không nói cạnh giác hiện đôi; cùng loại bằng chứng gián tiếp đã loại ngày 2026-12-07. Đưa vào bài phần nguồn nói thẳng: dị hướng qua kính lúp, đa sắc tím–lục, bao thể (ống tăng trưởng, tinh thể trong suốt, vân tay tinh thể âm, mặt tự nhiên ở gờ). Không đặt câu "chưa có nguồn… hiện đôi" trong bài vì `RE_KHONG_NHAN_DOI` chỉ nhận tối đa ba chữ chen giữa, câu dài sẽ bật `nhanDoi`.

### 2026-12-08 — Làm nốt việc trong HANDOFF: sân khấu 3D đen, gộp Đợt C sau cờ, bao thể, ảnh tham chiếu
- **Sân khấu 3D đen/xám tới lần bấm đầu (có từ trước):** tái hiện trên bản thật (ca kiểm định jadeite bậc Vừa: HUD ghi 4 khung vẽ, 38 lệnh vẽ, màn vẫn đen; ép đổi cỡ khung 1 px thì cảnh hiện). Phần nền của `chuanBiCanh` chạy các lượt `render()` sau khung vẽ cuối mà không ai xin vẽ lại. Sửa chung ở `src/3d/nen/renderer.ts`: vòng vẽ ghi `renderer.info.render.frame` sau mỗi khung; khung sau thấy số đó đổi (có lượt render ngoài vòng vẽ) thì vẽ lại một khung. Đã kiểm trên Chrome thường: ca jadeite, ruby (Vừa, Cao), kính hiển vi lục bảo, kính lúp kim cương (Cao) hiện ngay; đứng yên 5 s số khung vẽ không tăng (không thành vòng vẽ liên tục), kể cả với `?hauky=pp`.
- **Dọn `rtCanh` của khúc xạ BVH:** bọc try/catch (lỗi `deallocateRenderTarget` chỉ thấy một lần ở dev). Không tái hiện được: rời trang kính lúp bậc Cao có theo dõi lỗi thì không có lỗi nào; ghi là "đã chặn, chưa tái hiện".
- **Nhánh `dot-c-thu` gộp vào main, vẫn sau cờ URL** (`?hauky=pp`, `?mayquay=cc`), mặc định không đổi. Lý do gộp: điều kiện quyết trong mục Đợt C là đo FPS trên điện thoại thật, việc này không làm được ở máy này; gộp sau cờ thì chủ dự án đo được ngay trên bản chạy thật mà người đọc thường không tải thêm gì. Đã kiểm với three 0.187: có cờ thì nạp đúng hai chunk lười và cảnh vẽ đúng, không cờ thì không tải. **Chưa quyết thay hẳn**: vẫn chờ số đo điện thoại (HANDOFF mục 1).
- **PWA không precache chunk chỉ nạp theo cờ** (`hau-ky-pp`, `may-quay-cc`, `go-loi`, `lil-gui`, `stats-gl`; `CHUNK_THEO_CO` trong `astro.config.mjs`): bộ dò precache đi theo cả import động, nếu không loại thì mọi người cài PWA đều tải các gói thử này.
- **Bao thể 5 đá (gộp nhánh agent, mục "Lấp bao thể cho 7 đá" bên dưới), đã đối chiếu nguồn gốc:** đọc PDF G&G 32(4) 1996: hematit đỏ nâu ở mép mỏng dưới đèn xiên (tr. 255), thay được thử vết vạch với vật liệu hạt mịn (tr. 256), dải onyx nổi chênh do cỡ hạt (tr. 253), dải onyx đen nhuộm chỉ lộ ở mép mỏng, 10× (tr. 255); Whitby Museum Jet FAQ (cấu trúc kiểu gỗ dưới kính hiển vi, lát mỏng 120×); G&G 2015 chrysocolla trong thạch anh (Globe, nhũ cắt ngang, Raman); G&G 2016 variscite Tajikistan (ẩn tinh, hiếm vi hạt, vỡ vỏ sò, lẫn ít thạch anh). Chưa xác nhận được số trang 61–62 của bài variscite nên ghi khoảng cả bài 60–65. Hàng chrysocolla thêm ý nền thạch anh, oxit Cu, Fe, Mn theo IGS (bài đã dẫn). Pyrite, uvarovite, nhân đôi cạnh kunzite: vẫn chưa có nguồn.
- **Gộp nhánh agent moissanite, cubic zirconia** (mục "Trang đá moissanite…" bên dưới): bút thử kim cương vào bàn đôi, hai trang đá mới (109 đá), kính lúp Xưởng vẽ dấu bề mặt ngọc trai. Đã xem số liệu (SiC, chiết suất 2,648–2,691, tỷ trọng 3,22, độ cứng 9,25 theo Nassau và cs., G&G 33(4) 1997) và chạy lại kiểm nội dung, kiểu, test, build trước khi gộp. Hai đá mới **vào cả nhóm mẫu của ca kiểm định** (có trong `du-lieu-ban.json`): giữ, vì tách moissanite, CZ khỏi kim cương là việc kiểm định thật; không có mỏ Việt Nam nên không vào ô Luyện theo mỏ. Phân bố độ khó của ca đổi nhẹ (thêm 2/109 đá), chưa chạy lại `mo-phong-ban.mts`.
- **Lỗi kéo sợi chỉ khúc xạ kế:** thử trên Chrome thường ở Xưởng (tourmaline, bậc Vừa): kéo từ sợi chỉ, kéo ra ngoài thị kính, kéo dọc từ chỗ trống đều đúng (sợi chỉ theo con trỏ, dừng ở 1,830 khi kéo quá đáy). Không tái hiện.
- **Ảnh tham chiếu 3D:** 5 ảnh WebP (tổng khoảng 48 KB) ở `docs/anh-tham-chieu-3d/` kèm URL dựng lại.

### 2026-12-07 — Trang chủ kiểu landing, kho /da/ toàn màn hình (chủ dự án yêu cầu)
- **Yêu cầu:** trang chủ chỉ dẫn đường như landing page; kho đá chỉ ở `/da/`, khung cố định trên trang, trang ngoài khoá cuộn, kéo chuột chỉ cuộn bên trong; sửa chữ gợi ý ô lọc bị cắt; thêm cải tiến, bớt rối.
- **Trang chủ:** bỏ kho. Đầu trang hai cột: lời dẫn + nút "Mở kho 107 loại đá" (nút chính) + "Đọc theo chủ đề" + ô tìm lớn có gợi ý (`goiYTim` trong Keystatic, trước đây chưa dùng); bên phải là **khay mẫu vật** nền tối (cùng màu lưới tệp của kho) bày 12 đá Nổi bật, rê chuột ô sáng theo màu đá. Đây là điểm nhấn duy nhất; phần dưới giữ ba thẻ "Bắt đầu theo nhu cầu", thêm dải tối Phòng kiểm định (nút vàng logo, vì vàng chỉ dùng trên nền tối), mỏ Việt Nam. Không dùng hiệu ứng trượt vào, không IN HOA, không "→".
- **/da/ toàn màn hình:** Base có prop `toanMan` (body flex một màn hình `100dvh`, `html` khoá cuộn, không chân trang, ẩn ô tìm/nút tìm ở đầu trang vì kho có ô lọc riêng và "Tìm trong cả sổ tay" ở trạng thái trống). Kho lấp phần còn lại; cây, lưới, khung xem trước cuộn riêng với `overscroll-behavior: contain`. Điện thoại cũng khoá (trước là trang dài + thanh dính), vì yêu cầu là "view bên ngoài khoá". Tiêu đề h1 "Đá quý" thành chữ ẩn cho trình đọc màn hình (menu đã đánh dấu trang, đường dẫn trong kho cho biết đang ở đâu).
- **Ô lọc bị cắt chữ:** nguyên nhân là ô rộng cố định 13rem mà gợi ý "Lọc theo tên, màu, mỏ" dài hơn. Ô giờ co giãn (tới 18rem), gợi ý ngắn "Tên, màu, mỏ…" (biểu tượng kính lúp đã nói đây là ô lọc; tên truy cập vẫn "Lọc đá trong kho"), đo trên 375px còn dư chỗ; ≤ 360px ô lọc một hàng riêng.
- **Bớt rối:** hai thanh công cụ gộp một; "Xem" (ô chọn) thành ba nút biểu tượng Lưới/Danh sách/Bảng (`aria-pressed`, nhãn ẩn + `title`); "Sắp theo" thành biểu tượng trong ô chọn; "Khung xem trước" thành nút biểu tượng cửa sổ có ngăn phải. Thanh trạng thái thay chữ "Kho Ngọc" bằng hướng dẫn thao tác. Phím `/` vào ô lọc (có nhãn phím ở mép ô). Điện thoại: nút Thư mục mang tên thư mục đang xem (thay đường dẫn), còn hai hàng công cụ. 820–896px: cây 11rem, khung xem trước 14rem để lưới giữa còn 3 cột.
- **Khung xem trước (chủ dự án: ba nút chồng nhau che phần đọc):** chỉ nút chính "Mở trang …" dính đáy, một hàng rộng hết khung; "Bàn thẩm định" và "Xưởng dụng cụ" thành hai chip nhỏ nằm trong nội dung sau đoạn mô tả, dưới dòng "Thử với viên này".
- **Dev server:** `astro.config.mjs` thêm `vite.server.watch.ignored` cho `.claude/**`, `.vercel/**`, `dist/**`: build trong worktree agent làm dev server nạp lại liên tục, không phục vụ được trang.

### 2026-12-07 — Lấp bao thể cho 7 đá và nhân đôi cạnh giác của kunzite
- **Thêm hàng "Bao thể, …" vào bảng "Nhận biết & kiểm định"** (khuôn malachite; `docBangKiemDinh` đọc hàng bảng khi bài không có mục `### Bao thể`, nên kính lúp, hiển vi ở Xưởng nhận ngay):
  - **Hematite** và **onyx**: Johnson, McClure, DeGhionno, "Some Gemological Challenges in Identifying Black Opaque Gem Materials", G&G 32(4) 1996, tr. 253–256. Hematit: mép mỏng hiện đỏ dưới đèn xiên góc thấp. Onyx: dải nổi chênh nhau dưới ánh phản xạ; onyx đen nhuộm có khi chỉ lộ dải ở mép mỏng dưới đèn sợi quang.
  - **Jet**: Whitby Museum, Jet FAQ: cấu trúc thớ gỗ, có khi thấy vòng năm, dưới kính hiển vi; lát mỏng 120 lần. Ghi rõ là kính hiển vi/lát mỏng, không phải lúp trên viên đánh bóng.
  - **Chrysocolla**: G&G 51(1) 2015, GNI "Chrysocolla in Quartz" (đã có trong nguồn, tr. 89–90). Chỉ tả mẫu chrysocolla trong thạch anh ở Globe (Arizona), có ghi rõ mẫu.
  - **Variscite**: Litvinenko và cộng sự, G&G 52(1) 2016, tr. 60–65 (cả bài; ẩn tinh, mọc xen strengit, đôi khi lẫn thạch anh) + IGS (vân mạng nhện, "amatrix" ở Ely, Nevada). Không dùng "G&G Spring 2024 tr. 58": mục đó là GNI về buôn bán (Out of Our Mines), không tả bao thể, không thấy số trang.
- **Bỏ qua, không có nguồn tả bao thể**: **pyrite** (bài G&G 1996 chỉ nói "vàng đồng dưới ánh phản xạ", quá mỏng), **uvarovite** (IGS chỉ nói đá "hiếm khi sạch", không tả bao thể). Không thêm hàng giữ chỗ vì hàng bảng nào cũng bị xuất thành bao thể thật.
- **Kunzite, nhân đôi cạnh giác: không thêm.** Chỉ có bằng chứng gián tiếp: The Gemology Project ghi diopside "nhân đôi cạnh sau mạnh hơn" (trong bảng tách hiddenite, không phải kunzite); gemdat ghi 0,005 mm/mm nhưng không dẫn nguồn. Thêm chữ "nhân đôi" vào bài sẽ bật `nhanDoi` cho 3D, nên chờ nguồn trực tiếp. Bài hiddenite (cùng loài) cũng không có câu này.

### 2026-12-07 — Trang đá moissanite, cubic zirconia; bút thử kim cương vào bàn đôi; dấu bề mặt ngọc trai ở kính lúp Xưởng
- **Hai trang đá mới** (`moissanite`, `cubic-zirconia`, tổng 109 đá): cần để bút thử kim cương có kết quả cho cả hai đá của một cặp. Số liệu chỉ lấy từ nguồn đã có trên site (Nassau và cs. 1997, G&G 33(4), số trang dùng lại như bài Máy thử kim cương), The Gemology Project, GIA "Introduction to Simulants". Bỏ ý nguồn ghi mơ hồ: bảng nguyên tố tạo màu CZ của Gemology Project ghi "cesium" (nhiều khả năng là cerium) nên không chép; phát quang CZ chỉ nêu cho loại ổn định bằng canxi oxit, không đưa vào bảng (để game không coi mọi CZ phát quang). Không có dòng "Bài gốc" (không có bài fanpage). `tenViet` để trống (không có tên Việt thông dụng có nguồn); CZ có `tenKhac: CZ`.
- **Khớp bảng bài Máy thử kim cương** theo `ten`, `tenViet`, `tenEn` và chấp nhận dấu phẩy sau tên (`thuKimCuongCua`): trước đây kim cương đổi `ten` thành "Diamond" nên không khớp hàng nào, phải vá bằng `slug === 'kim-cuong'` trong `canDuLieu` (đã bỏ). Hàng "Cubic zirconia, thuỷ tinh" tách làm hai hàng, nội dung không đổi.
- **Bút thử kim cương vào bàn đôi** (`NGOAI_BAN_DOI` rỗng): dụng cụ có chế độ hai viên trên giá, một lần chạm cho cả hai, mỗi viên một câu, không so hộ. Viên của mỗi đá chọn trong các viên bài ghi (kim cương: không màu, lam IIb; moissanite: viên dẫn, viên không dẫn), vì bài ghi 13/23 viên moissanite dẫn điện: không chọn hộ một viên. Hệ quả đúng như bài: CZ tách được bằng bút nhiệt; kim cương và moissanite chỉ tách bằng bút điện khi là viên moissanite dẫn điện.
- **Ngọc trai ở kính lúp Xưởng:** dữ liệu bao thể đã đọc được từ mục "Bao thể và bề mặt" (bản build có đủ ba câu; trang kính lúp đã hiện chữ) nên không sửa bộ rút dữ liệu hay bài. Chỗ thiếu thật là hình: `kieuBaoThe` không ra kiểu nào. Thêm `dauBeMat` (src/3d/xuong/thuan.ts, chỉ câu có chữ "bề mặt": chuỗi vết xước, chỗ dẹt, gờ gợn) và vẽ minh hoạ trên mặt cầu ở `src/3d/xuong/lup.ts`, chỉ Xưởng. Không thêm vào `kieuBaoThe` vì hàm đó dùng chung với bàn thẩm định và hình bao thể các đá khác. Lớp xà cừ, xà cừ mỏng không vẽ (không thấy từ bề mặt viên nguyên), vẫn ở "Xem trích từ bài".
- **Đảo ngược:** thêm lại `'thu-kim-cuong'` vào `NGOAI_BAN_DOI`; bỏ `beMat` trong `kinh-lup.ts` là hình ngọc trai về như cũ.

### 2026-12-07 — Làm các việc trong HANDOFF "Việc cần làm (cho phiên sau)" (chủ dự án: "làm hết", xong thì push main)
- **Việc 1, "Page already revealed":** đã kiểm trên Chrome thật (bản chạy thật): chuyển trang có view transition (`pageswap` có `viewTransition`), console không có lỗi này. Lỗi chỉ do khung trình duyệt kiểm thử không vẽ khung hình. **Giữ** `@view-transition` cả site, không thu hẹp.
- **Việc 2 (góp ý game) và việc 3 (xoá localStorage cũ):** không làm. Việc 2 chờ chủ dự án chơi thử. Việc 3 có điều kiện "sau vài tuần IndexedDB chạy không lỗi" mà IndexedDB mới lên hôm nay, và xoá là không đảo ngược được.
- **Việc 4, Đợt C:**
  - **three 0.181 → 0.187 (vào main).** Ở r187 PMREM là cube texture có mipmap (`isPMREMTexture`), không còn atlas `CubeUVReflectionMapping`; shader khúc xạ BVH đổi `sampler2D` + `textureCubeUV` sang `samplerCube` + `textureLod` (`ENVMAP_MAX_LOD`), khúc xạ giả đổi `ENVMAP_TYPE_CUBE_UV` sang `ENVMAP_TYPE_PMREM` (nếu không đổi, shader không lỗi mà âm thầm mất ánh môi trường). Dòng khuếch tán trong `RE_Direct_Physical` đổi thành `irradiance * diffuseBRDF * ( 1.0 - F )`: chỗ neo quấn sáng và ánh xuyên bán trong (`vat-lieu-da.ts`) đặt thành hằng `DONG_KHUECH_TAN` (khuc-xa-gia.ts), test 3D-Đ8 kiểm chỗ neo còn trong chunk. Các `#include` được vá đều còn trong template r187. So ảnh với bản thật trên Chrome: kim cương bậc Cao, ruby bậc Vừa, Kho, Xưởng (kính lúp, hiển vi, chất lỏng nặng) giống nhau, không lỗi shader (cảnh báo `f_kxgDi` có từ trước).
  - **PWA (vào main)**, chi tiết ở mục PWA ngay dưới.
  - **postprocessing, camera-controls: chỉ bản thử, nhánh `dot-c-thu`** (sau cờ `?hauky=pp`, `?mayquay=cc`, mục riêng nằm trong nhánh đó). Kế hoạch ghi "đo rồi mới quyết" và FPS trong khung trình duyệt kiểm thử không đáng tin; chưa đo trên điện thoại thật nên không gộp.
  - **Motion: không cài.** Kế hoạch ghi "chỉ khi có nhu cầu cụ thể"; chưa có.
- **Việc 5, khoảng trống:**
  - Bao thể: thêm cho 10/17 đá có nguồn mở được (charoite, lapis-lazuli, malachite, mắt hổ, ngọc bích nephrite, jadeite, ngọc lam, ngọc trai, sinhalite, sphalerite). Còn hematite, pyrite, uvarovite, jet, onyx, chrysocolla, variscite: chưa có nguồn nói về đặc điểm bên trong. Ngọc trai không có bảng nên ghi ở mục "Bao thể và bề mặt": game đọc được, kính lúp Xưởng chưa.
  - Hồ sơ mẫu vật cho mẫu của ca: dòng sổ của mẫu nằm trong bản ghi ca của sổ Lịch sử (`dongSo`), chỉ ghi sau khi đóng dấu, chỉ ca thường và làm lại; trang hồ sơ có phần "mẫu đã kiểm trong ca" theo đá. Không ghi vào `ngoc-ho-so` (một viên một lúc, không có luật gộp, sẽ đè hồ sơ Xưởng đang mở và lẫn hai viên). Không ghi gì trước khi đóng dấu vì sẽ lộ đáp án.
  - Bàn đôi: thêm thử độ cứng và hộp so màu, dùng đường "So với…" sẵn có của dụng cụ (một bộ điều khiển, hai đá). Hộp so màu dùng chung tông và độ bão hoà, mỗi đá chỉ khác sắc lấy từ bài (bài chỉ ghi tên màu). Bút thử kim cương để ngoài (`NGOAI_BAN_DOI`): trong các đá có trang chỉ kim cương có kết quả trong bài. Hệ quả: số bước bàn đôi dịch đi, link `?buoc=` cũ có thể mở dụng cụ khác.
  - Lỗi kéo sợi chỉ khúc xạ kế: thử kéo trong thị kính và thanh trượt ở Xưởng (tourmaline), không tái hiện được; không sửa mò.
  - Ảnh mẫu 3D để so: đã chụp so bản thật và three 0.187 (mục Đợt C ở trên); chưa lưu thành bộ ảnh tham chiếu trong repo.
- **Việc 6:**
  - Nghi vấn "Chưa rõ": cả năm dòng trong `nghi-van-xac-minh.md` đã có trạng thái "Đã sửa" từ phiên trước, không còn treo.
  - Đa sắc theo trục: iolite, topaz theo Handbook of Mineralogy (topaz chỉ ở lát dày, đúng như nguồn); tourmaline vốn đã có. Nhân đôi cạnh giác: diopside (Gemology Project, so với spodumene); tourmaline vốn đã có; kunzite chưa thấy nguồn nào nói, không ghi.
  - Cơ chế V17–V18: rà theo câu hỏi "có thêm phán đúng/sai, điểm, cửa qua chặng, hạng, huy hiệu không"; bảng giữ/bỏ ở `docs/game/co-che-moi.md` mục 7. Làm K1 (cạnh sau hiện đôi ở kính lúp Xưởng mọi bậc, chỉ đá bài ghi), K2 (chiếu ngang riêng ở kính hiển vi), K3 (một lọ chất lỏng nặng cho cả lô đá của mỏ, link ở trang mỏ, chỉ mỏ có ≥ 3 đá có tỷ trọng). Bỏ K4 (phép lab nâng cao: giá trị thấp).
- **Việc 7 (dọn ổ F:):** của chủ dự án, máy khác.

### 2026-12-07 — Đợt C: PWA chơi offline (@vite-pwa/astro 2.0.5; làm trên nhánh, đã gộp vào main cùng ngày)
- **Cập nhật bản mới:** `registerType: 'prompt'`, không `autoUpdate`. autoUpdate tự tải lại mọi tab khi có SW mới, cắt ngang ca chơi đang dở; designer lưu bài là Vercel build lại nên chuyện này xảy ra thường xuyên. Hộp "Có bản mới" + "Tải lại" ở góc dưới trái (Base.astro), có nút đóng; trang mở lâu thì mỗi giờ hỏi lại.
- **Không kẹt nội dung cũ:** chỉ precache "vỏ" Phòng kiểm định (HTML + JSON dữ liệu của `/phong-kiem-dinh/**` trừ Xưởng, `/ngoai-tuyen/`, JS/CSS/font các trang đó nạp). Mọi trang khác network-first: có mạng là bản mới nhất, không cần bấm gì; mất mạng thì bản đã xem; chưa xem thì `/ngoai-tuyen/`. Chờ mạng tối đa 5 s rồi mới lấy bản lưu (mạng rất chậm có thể thấy bản cũ một lần, bản lưu vẫn được cập nhật khi mạng về).
- **Loại trừ:** `/keystatic`, `/api/*`, `/pagefind/*` không khớp luật nào nên request đi thẳng ra mạng, không lưu. `navigateFallback: null` (plugin mặc định trả trang chủ cho mọi điều hướng, kể cả callback OAuth). Pagefind không cache cả kiểu network-first: tìm kiếm offline chỉ được một phần chỉ mục, dễ gây hiểu nhầm.
- **Precache:** 131 mục, ~3,2 MB chưa nén (~1,05 MB gzip). Lọc chunk `/_astro` theo đúng những gì các trang trong danh sách nạp (lần theo import), nên chunk Keystatic (`keystatic-page` 2,8 MB, React) không lọt vào. Trần một tệp 700 KB, vượt thì bỏ tệp đó (không làm hỏng build, vì `du-lieu.json` lớn dần theo nội dung); tổng vượt 4 MB thì cảnh báo lúc build. Xưởng (21 trang, ~650 KB HTML) không precache: trang nào đã mở thì luật runtime giữ.
- **Runtime:** `/_astro/` cache-first (tên có hash), ảnh/icon đá/bản đồ stale-while-revalidate (tối đa 200), trang tối đa 60; hết hạn 30 ngày.
- **Cấu hình kèm:** `build.client: './'` để thư mục tĩnh trùng `outDir` (plugin quét `outDir` khi `output` không phải 'server'); header `max-age=0, must-revalidate` cho `/sw.js` và `/manifest.webmanifest`. Icon PNG sinh từ `logo.svg` bằng `scripts/pwa/sinh-icon.mjs`, commit vào `public/pwa/`.

### 2026-12-07 — Đợt C (docs/nang-cap/thu-vien.md), bản thử trên nhánh: pmndrs/postprocessing và camera-controls sau cờ URL
- **Chưa thay gì mặc định.** Hai thư viện chỉ chạy khi URL có cờ, nạp bằng import động (chunk riêng, trang thường không tải): `?hauky=pp` (postprocessing 6.39.6, `src/3d/nen/hau-ky-pp.ts`) và `?mayquay=cc` (camera-controls 3.1.2, `src/3d/xuong/may-quay-cc.ts`). Chờ chủ dự án đo FPS trên điện thoại thật rồi mới quyết.
- **`?hauky=pp`:** `taoHauKy` giữ nguyên chữ ký; có cờ thì trả mặt tiền vẽ thẳng một hai khung trong lúc nạp, ghi lại trạng thái, nạp xong dựng bản pp và áp lại (nạp hỏng thì về bản tự viết). Bàn thẩm định và Xưởng không phải sửa. Chuỗi bậc Cao: RenderPass (HalfFloat, MSAA 4) → [EffectPass DoF, chỉ dựng ở lần soi lúp đầu] → EffectPass gộp (chặn NaN, bloom mipmap cộng, tone mapping Neutral) → ShaderPass dùng lại đúng shader hoàn thiện cũ (vignette, dither, khung thị kính), thêm bước đổi sRGB khi đọc. Vừa, Thấp như cũ (không composer, vignette CSS).
- **Khác bản tự viết (chấp nhận cho bản thử):** bloom không có trung bình Karis; cường độ đặt 3 × manh (1,05; UV 2,4) ước lượng bằng mắt, chỉnh được ở bảng "Hậu kỳ pp" của `?debug=gui`. Chặn NaN có ở lượt độ chói của bloom (vá shader pp) và lượt gộp, chưa có trong DoF; `?debug=nan-thu` thử trên đèn UV Xưởng: khung không đen. `?debug=nan` (đếm) chưa có ở bản pp. DoF của pp là bokeh theo khoảng cách thế giới (dải nét = 0,3 × khoảng cách tới điểm nét), không có trần nhoè trong đá; đã soi lúp một lần thì composer chép bộ đệm độ sâu mỗi khung tới khi đổi bậc. `chuanBi()` không biên dịch sẵn: khung đầu ở Cao có thể giật, không so được điểm này. Composer pp đặt `renderer.autoClear = false` cho cả renderer: trả lại ngay sau khi dựng và chỉ tắt trong lúc composer vẽ.
- **`?mayquay=cc`, thử trên sân khấu Xưởng** (`san-khau.ts`, máy quay quỹ đạo tự viết sẵn có, nên so được; không chọn xem trước của Kho vì Kho xoay đá chứ không có máy quay, đổi sang quay máy sẽ đổi quan hệ đá với đèn). `qDich` vẫn là trạng thái của API (quyDao, datQuyDao, veGoc, vuaKhung, phong, phím, sự kiện 'quy-dao'); camera-controls chỉ nhận kéo, chụm hai ngón, làm mượt. Giữ như cũ: bánh xe không chiếm cuộn trang (Ctrl hay khung đang chọn, qua `phong`), touch-action pan-y, kéo dọc một ngón trên màn cảm ứng không nghiêng, tốc độ kéo như cũ, hai ngón chỉ phóng (không trượt), `chanKeo` của dụng cụ chặn được cú kéo, giảm chuyển động thì smoothTime 0 và lệnh chuyển máy quay tức thì. Khác: làm mượt là smoothDamp (có đà nhẹ khi buông) thay cho tiến tới mũ; trong lúc nạp chunk máy quay tự viết vẫn chạy.
- **Dung lượng (gzip):** chunk lười `hau-ky-pp` 21,4 KB (90 KB thô), `may-quay-cc` 11,0 KB (46,6 KB thô); `lil-gui` tách thành chunk dùng chung 8,0 KB (trước nằm trong `go-loi`, nay `go-loi` 10,3 KB). Đường mặc định thêm: `hau-ky` +0,5 KB, `san-khau` +0,45 KB. Nếu thay hẳn: bỏ chuỗi tự viết (composer three/addons, bloom Kawase, CoC) bớt khoảng 7–8 KB (ước lượng), tức postprocessing thêm ròng ≈ 14 KB gzip; camera-controls thêm ròng ≈ 10 KB.
- **URL đo** (mở Chrome thật, thêm `&debug=gui` để có stats-gl; mỗi dòng đo cặp có cờ / không cờ, bậc `cao` và `vua`): `/phong-kiem-dinh/xuong/kinh-lup/?da=thach-anh-tim&bac=cao[&hauky=pp]` (bloom + DoF + khung thị kính khi soi), `/phong-kiem-dinh/xuong/uv/?da=ruby&bac=cao[&hauky=pp][&mayquay=cc]` (bloom UV, máy quay quỹ đạo), `/phong-kiem-dinh/xuong/luong-sac/?da=ruby&bac=cao[&mayquay=cc]`, `/phong-kiem-dinh/xuong/chat-long/?da=thach-anh-tim&bac=vua[&mayquay=cc]`, `/phong-kiem-dinh/xuong/phan-cuc/?da=thach-anh-tim&bac=cao[&hauky=pp]`, `/phong-kiem-dinh/ca-kiem-dinh/?bac=cao[&hauky=pp]` (bàn thẩm định, cảnh nặng nhất). Ở bậc `vua` `?hauky=pp` không đổi gì (không composer), dùng làm đối chứng.

### 2026-12-07 — Bàn thẩm định: bảng số chỉ hiện nghi vấn đang chọn (chủ dự án góp ý)
- **Vấn đề:** người chơi thả đá vào đủ bốn cốc chất lỏng nặng, bảng số hiện khoảng tỷ trọng của cả bốn nghi vấn ngay dưới, đối một lượt là ra đáp án.
- **Đã thử rồi bỏ:** giới hạn lượt đo mỗi mẫu. Chủ dự án chỉ ra: chỉ một cốc đầu cùng bảng bốn đá đã đủ lọc, nên chặn số lượt không giải quyết.
- **Chốt (theo chủ dự án):** bảng số giữ hàng Mẫu, chỉ thêm hàng của nghi vấn đang chọn; chưa chọn thì một dòng nhắc. Người chơi phải nghĩ tới một đá rồi mới xem số trong bài của đá đó. Màn kết vẫn hiện đủ bảng đối chiếu (đã kết luận xong). Áp dụng cho mọi cột, không riêng tỷ trọng, để luật như nhau.

### 2026-12-07 — Đợt B (docs/nang-cap/thu-vien.md): kho lớn sang IndexedDB (idb-keyval)
- **Kho chuyển:** sổ Lịch sử `ngoc-lich-su` (mọi ca, lượt, lần đo; docLichSu/ghiMau đọc ghi trong sổ này), hồ sơ mẫu vật `ngoc-ho-so`, phiếu bàn đôi `ngoc-ban-doi`, phiếu bàn phân cấp `ngoc-phieu-phan-cap`. Giữ localStorage: tiến độ điểm, tuỳ chọn, cờ hướng dẫn, đếm ca tập, Sổ mẫu (≤ 107 dòng), bậc 3D, khay bàn phân loại. Khoá cũ V15 `ngoc-pkd-lich-su` vẫn chỉ đọc từ localStorage để chuyển vào sổ.
- **Một lớp `src/game/kho-lon.ts`, API kiểu Storage đồng bộ:** đọc từ RAM, ghi vào RAM ngay rồi gộp ghi IndexedDB sau 120 ms (một giao dịch `setMany`), ghi ngay khi ẩn tab hay `pagehide`. luu.ts chỉ đổi hai khoá sang kho này; ban-doi.ts nhận kho qua tham số như cũ (trang truyền `khoLon` thay `localStorage`). Không phải sửa chỗ gọi `docSo`, `ghiDoXuong`…; chỉ trang đọc lúc tải thêm `await napKho()`.
- **Nạp:** module bắt đầu nạp ngay khi được import; trang chờ `napKho()` trước khi vẽ phần phụ thuộc (lich-su, ho-so, Xưởng [ma], trang mục Xưởng, bàn đôi, bàn phân cấp, ThuDungCu, trang Phòng kiểm định; game chờ song song với dữ liệu ca). Ghi trước khi nạp xong thì gộp với bản đọc được theo luật gộp của khoá (sổ: hợp theo id; bàn đôi: mỗi cặp lấy bản mới hơn; hồ sơ, phân cấp: bản mới thắng).
- **Di trú một lần:** lần nạp đầu có IndexedDB, khoá nào IndexedDB chưa có và chưa đánh dấu thì chép bản localStorage sang; danh sách đã chuyển ghi ở `ngoc-kho-da-chuyen` (trong IndexedDB). **Không xoá bản localStorage** đợt này để quay lại được (bản đó đứng yên, không cập nhật). Riêng nút "Xoá lịch sử" xoá cả bản sổ còn trong localStorage, vì người dùng chủ động xoá, để sổ cũ khỏi hiện lại nếu có lúc rơi về localStorage.
- **Không có IndexedDB** (node test, trình duyệt chặn, mở lỗi hay quá 2,5 s): kho đi thẳng localStorage như trước, kể cả lỗi đầy bộ nhớ (luu.ts vẫn cắt nửa sổ cũ khi đầy). IndexedDB từ chối một lần ghi thì ghi lần đó vào localStorage.
- **Nhiều tab:** ghi xong báo khoá qua BroadcastChannel `ngoc-kho`; tab kia đọc lại khoá đó từ IndexedDB và phát sự kiện `ngoc-kho` trên window (thay `storage` của localStorage) để lich-su, ho-so, thanh hồ sơ Xưởng, bàn đôi vẽ lại. Tab hiện lại (visibilitychange) cũng đọc lại mọi khoá. Khoá tab này đang ghi dở thì gộp thay vì đè.
- **Chấp nhận:** cặp bàn đôi vừa xoá ở tab này có thể quay lại nếu tab kia ghi đúng lúc (gộp không biết xoá); `await` cấp module trong script trang (đích build mặc định của Vite 8 hỗ trợ).

### 2026-12-07 — Đợt B (docs/nang-cap/thu-vien.md): chữ SDF troika chưa dùng; công cụ gỡ lỗi ?debug=gui
- **troika-three-text chưa thay atlas, giữ chữ canvas ở mọi chỗ.** troika 0.54 không đọc woff2 (FontParser ném "woff2 fonts not supported"; chỉ TTF/OTF/WOFF), mà site chỉ có woff2 do Fonts API của Astro sinh. Không truyền `font` thì troika tự tải font dự phòng từ CDN jsdelivr (unicode-font-resolver), tức gọi mạng ngoài lúc chạy, trái nguyên tắc tự host font. Trong repo không có TTF/WOFF nào dùng được (chỉ `kenpixel.ttf` kiểu pixel của three/examples). Cần một file Be Vietnam Pro TTF/WOFF (OFL, tập latin + vietnamese) đặt trong repo thì mới dùng được; việc thêm file font để chủ dự án/phiên chính quyết, phiên này không tự tải.
- **Chỗ nào đáng thay nếu có font:** thang số thị kính (`thi-kinh-gl.ts`) là quad phẳng song song màn hình, cỡ cố định ≈ 15 px CSS, atlas 128×68 ≈ 1 texel/px thiết bị: chụp 375 bậc Vừa và 1280 bậc Cao thấy số sắc, viền đen rõ; SDF không lợi gì, giữ atlas. Nhãn dụng cụ (atlas `veAtlasChu`, 2×) và nhãn mẫu vật (`veNhanMau` 512×256, anisotropy 8) nằm nghiêng trên bàn, chỉ phóng khi máy quay vào chế độ tập trung: đây là chỗ duy nhất SDF có lợi (mép chữ khi nhìn gần). Lợi nhỏ, không đáng một gói ~100 KB cộng file font; xếp sau.
- **Công cụ gỡ lỗi `?debug=gui`** (`src/3d/nen/go-loi.ts`, renderer.ts nạp bằng import động, chunk riêng: trang không có cờ không tải stats-gl, lil-gui): stats-gl (FPS, ms CPU, ms GPU qua timer query) bao đúng một lượt ve() mỗi khung, khởi tạo bằng context WebGL2 để stats-gl không vá renderer.render (hậu kỳ gọi render nhiều lần). lil-gui: Bậc (gọi datBac của renderer, không ghi khoá `ban3d-bac`), Vẽ liên tục (giuVe, để đo GPU khi cảnh đứng yên), Sáng ×, Tán sắc ×, Lượt nảy (0 = theo bậc; khúc xạ giả ≤ 4, BVH ≤ 5). Ghi đè chỉ trong lúc vẽ rồi trả giá trị cũ, nên không làm lệch trạng thái của bàn (bậc, phân cực, soi lúp). Đá nhận ra theo uniform (uKxgSacSai / uSoNay), quét lại mỗi 30 khung. Không gộp vào `?debug=hieu-nang` vì HUD đó cũng dùng truy vấn thời gian GPU.

### 2026-12-07 — Đợt A (docs/nang-cap/thu-vien.md): chuyển động bằng API trình duyệt, không thêm gói
- **Chuyển trang:** `@view-transition` bật cả site (trước chỉ kho và trang đá), trong `prefers-reduced-motion: no-preference`; cả trang hoà mờ 180 ms. Điều hướng thật, không `<ClientRouter>`, nên game, Xưởng, Pagefind chạy lại script như thường. Ô đá trong kho bay thành khung icon (`da-anh`) như cũ, thêm tên đá bay thành h1 (`da-ten`); hai tên chỉ gán lúc rời kho sang trang đá, đúng một phần tử mỗi tên, gỡ khi xong. Phần tử tên bị ngắt hai dòng (nhiều mảnh hộp) thì không gán, vì trình duyệt sẽ bỏ cả lượt.
- **Lỗi "Page already revealed":** khung trình duyệt kiểm thử không vẽ khung hình khi không chụp màn hình, nên trang cũ chụp ảnh chậm hơn trang mới hiện, Chrome bỏ lượt và in lỗi này ở mọi lượt chuyển trang, kể cả kho → trang đá vốn đã bật từ trước (lỗi không bắt được: promise không đưa ra cho trang). `<link rel="expect" blocking="render">` không đỡ, đã bỏ. Chưa thấy trên trình duyệt thường; nếu bản chạy thật có lỗi này thì thu hẹp lại `@view-transition` về kho và trang đá trong `Base.astro`.
- **Không giữ đầu trang đứng yên** (view-transition-name riêng cho header): trang cũ đã cuộn xuống thì header nằm ngoài màn hình, nhóm header sẽ trượt từ trên xuống, thành đúng kiểu "trượt vào" cần tránh.
- **Trong kho:** đổi thư mục, kiểu xem, cách xếp, bật/tắt khung xem trước, chọn đá xem trước thì bọc `document.startViewTransition` (hoà mờ 180 ms); gõ lọc và tra số đo cập nhật thẳng. Không có API, giảm chuyển động hay tab ẩn: cập nhật thẳng.
- **@starting-style:** hộp xem ảnh đã có từ trước; thêm hộp Mục lục (`HopMucLuc`) và chú giải thuật ngữ (popover `Tu.astro`, luật CSS đặt ở Base vì file Tu ngoài phạm vi đợt này).
- **Theo cuộn:** chỉ thanh tiến độ đọc 3px màu đá (trang đá) / màu link (trang chủ đề), `animation-timeline: scroll(root)` trong `@supports`. Tô mục đang đọc giữ JS hiện có (`scroll-target-group`/`::scroll-marker` chưa đủ phổ biến). Không làm hiện dần từng section.
- **linear():** không đổi; không có bảng easing tự viết nào trong phạm vi (đường cong của `da-anh` là cubic-bezier, giữ).

### 2026-12-07 — Kiểm kiểu bằng astro check (chủ dự án đồng ý cài typescript)
- Cài thêm (devDependencies): `typescript`, `@astrojs/check`, `@types/node`, `@types/three@~0.181` (khớp three 0.181; bản mới nhất 0.187 lệch API). Lệnh `npm run kieu`.
- Không gắn vào `npm run build`: build Vercel chậm thêm, và lỗi kiểu không làm hỏng trang chạy thật. Chạy tay trước khi commit thay đổi lớn.
- Sửa 31 lỗi còn lại sau khi có khai báo kiểu: chủ yếu thu hẹp kiểu (aria-* nhận 'true'/'false', số literal của uniform). `khuc-xa-bvh.ts`: `maxLeafSize` không có trong three-mesh-bvh 0.10 (tên đúng `targetLeafSize`, mặc định 10), vốn bị bỏ qua; bỏ tuỳ chọn, giữ mặc định để bậc Cao không đổi hình.

### 2026-12-07 — Xưởng: mẫu giả định và hồ sơ mẫu vật (review sản phẩm 3.4, 3.1)
- **Mẫu giả định là một DaGame tổng hợp** (`src/xuong/gia-dinh.ts`, slug `gia-dinh`, tên "Mẫu giả định", màu xám trung tính): dụng cụ chạy đúng nhánh vật lý đang có (vachKhucXa, noiChim, A ÷ (A − W), doSangPhanCucDu), không viết vật lý mới. Chỉ điền trường dụng cụ đó đọc; không có trích bài, không có tên đá.
- **Biến theo dụng cụ:** khúc xạ kế chiết suất 1,40–2,00 (bước 0,005) và lưỡng chiết 0–0,300 (bước 0,001); lưỡng chiết 0 là đẳng hướng, lớn hơn 0 là đơn trục dương (một ranh giới đứng yên, một ranh giới chạy khi xoay). Chất lỏng nặng, cân thuỷ tĩnh: tỷ trọng 2,00–5,00 (bước 0,01). Kính phân cực: đẳng hướng / đơn trục / lưỡng trục. Khoảng thanh là quy ước trang, không phải số ngọc học. Mặc định 1,600 / 0,010 / 3,00 / đơn trục (số tròn, không trùng đá nào).
- **Chỗ đặt:** nút "Mẫu giả định" là nhóm riêng dưới hàng chip đá (vùng D); bảng thanh trượt đứng trên bảng núm (cột phải) để kéo vẫn thấy dụng cụ, trên di động tính như núm (vùng nhìn dính). Nhãn "Mẫu giả định, không phải đá thật" do trang đặt trên vùng nhìn (dụng cụ không gỡ được), viền vùng nhìn nét đứt. Mẫu giả định tắt "So với…".
- **Không ghi Lịch sử, không ghi hồ sơ, không hiện "Đá nào có số này"** cho mẫu giả định: số tự đặt không gắn với đá nào. URL `?da=gia-dinh&cs=&lc=` / `&tt=` / `&qt=` chỉ ghi biến của dụng cụ đó.
- **Hồ sơ một lúc một viên** (localStorage `ngoc-ho-so`, helper trong `src/game/luu.ts`). "Mở hồ sơ mới" cho đá khác thay hồ sơ cũ (không hỏi lại); đóng hồ sơ thì thôi ghi nhưng phiếu vẫn xem được tới khi mở hồ sơ khác. Mỗi dụng cụ giữ lần đọc cuối.
- **Ghi gì:** câu kết quả dụng cụ đã đưa cho Lịch sử (qua `khaiDo.daDo`, nên chỉ ghi khi người dùng thật sự đo) kèm số đọc `baoSoDoc` khi có (khúc xạ kế, chất lỏng nặng, cân thuỷ tĩnh). Phân cực, lưỡng sắc, UV, Chelsea, quang phổ đã có câu định tính qua `baoTrangThai`, không cần khai báo thêm; 14 dụng cụ đều vào hồ sơ. Mẫu số "n/m" = dụng cụ có dữ liệu cho đá.
- **Trang `/phong-kiem-dinh/ho-so/`:** cột "Bài ghi" lấy chữ từ dữ liệu Xưởng (bao thể bản chưa che tên), không so, không tô. Link chia sẻ `#h=` (JSON gọn, base64url) mở ở chế độ chỉ xem; trình duyệt chặn chép thì đặt link lên thanh địa chỉ. `khongChiMuc` vì nội dung là của từng người. Chưa làm hồ sơ cho mẫu của ca kiểm định (3.1 nhắc tới, phạm vi file không cho sửa `src/game/ban*`).

### 2026-12-07 — Ca kiểm định: tủ dụng cụ phụ, thị kính lớn ở màn hẹp (review sản phẩm 2.7)
- **Dụng cụ trong tủ:** kính quang phổ (100 mẫu có kết quả), kính lọc Chelsea (13), cân thuỷ tĩnh (107). Không đưa kính hiển vi: trùng việc kính lúp và đọc bao thể nguyên văn chưa che tên; cân carat, hộp so màu, thử độ cứng, bút thử kim cương không giúp tách nghi vấn hoặc chỉ có một đá.
- **Không lộ tên mà không sửa `src/xuong/`:** dụng cụ nhận bản sao mẫu (tên "mẫu này", slug "mau", bỏ tên Việt/tiếng Anh; chữ bài quang phổ, Chelsea qua `taoCheTen` rồi bỏ "(ẩn tên)"; hàng quang phổ chỉ tả bằng chữ bị bỏ vì dụng cụ sẽ ghi "Bài chỉ tả bằng chữ"). Vùng "Vì sao" không gắn vào trang (cân thuỷ tĩnh vẽ khoảng tỷ trọng bài ghi ở đó, tức đáp án); khối "Xem trích từ bài" và link `/da/` ẩn bằng CSS.
- **doKho giữ theo 6 dụng cụ chính.** Tủ phụ không chấm điểm và không vào bảng số, nên `doKho` (số phép đo tối thiểu để còn một ứng viên) vẫn đúng nghĩa với bàn chính; tính lại sẽ đổi phân bố mẫu 3–5 và điểm kỳ vọng đã cân ở v7 mà không đổi cách chấm. Không cần chạy lại `mo-phong-ban.mts`. Hệ quả: người chơi dùng tủ phụ có thể kết luận với ít phép đo chính hơn `doKho`; chấp nhận vì điểm không thưởng ít phép đo.
- **Mẫu không có dữ liệu:** tủ báo "Dụng cụ này không cho kết quả với mẫu." (giống giá chính), không mở dụng cụ, để không in câu "Bài chưa ghi…" của Xưởng.
- **Dòng sổ tủ phụ không lưu** khi tải lại trang (`luu.ts` thuộc agent khác, chưa có trường). Ca tập không có tủ.
- **Thị kính lớn:** ≤ 900px, cầm dụng cụ quang không bị từ chối thì sân khấu chiếm cả bề ngang bàn, gần vuông (1 : 1,14, tối đa 80svh), giá dụng cụ xuống dưới bảng núm; thị kính 96% cạnh ngắn, chừa 3,25rem trên cùng cho nút "Rời mắt". Ở 375px khung tròn 230 → 300px, ở 800px 220 → 488px. Áp cả cảnh 3D (kính phân cực 3D không mở thị kính SVG, nên điều kiện là dụng cụ đang cầm chứ không phải thị kính đang hiện).

### 2026-12-07 — Bàn đôi: một cặp dễ nhầm qua chuỗi dụng cụ Xưởng (review-san-pham.md 3.5)
- **Trang:** `/phong-kiem-dinh/xuong/ban-doi/?a=&b=[&buoc=]`. Mỗi bước dựng đúng module dụng cụ (`napDungCu`) với `da = a`, `so = b`, như chế độ "So với…" của trang dụng cụ; không viết lại dụng cụ. Đo ở bàn đôi vẫn ghi Lịch sử chung (qua `khaiDo`, như trang dụng cụ). Dụng cụ xin đổi đá (`nc.doiDa`) thì bỏ qua: bàn giữ cố định cặp.
- **Chuỗi bước:** dụng cụ đã lên trang mục, có file, có dữ liệu cho cả hai đá, thứ tự DANH_MUC; không xếp theo khả năng tách cặp, không nói trước dụng cụ nào tách được. Bỏ hai bàn (phân loại, phân cấp) và ba dụng cụ chỉ vẽ một đá, không đọc `nc.so` (thử độ cứng, bút thử kim cương, hộp so màu): đặt vào bàn đôi sẽ chỉ thấy đá trái, như thể đá phải giống hệt. Danh sách ở `CHI_MOT_DA` (`src/xuong/ban-doi.ts`); dụng cụ nào thêm "So với…" thì bỏ khỏi đây. Kính hiển vi so bằng nút "Đang soi" (không đặt hai đá cạnh nhau), vẫn giữ.
- **Phiếu:** người dùng tự bấm "Thấy khác / Không thấy khác / Bỏ qua"; không chấm, không tô đúng sai. Lưu localStorage khoá `ngoc-ban-doi`, một phiếu cho một cặp không phân biệt trái phải, giữ 60 cặp gần nhất. Cuối trang tóm tắt ba nhóm (thấy khác, không thấy khác, chưa đánh dấu), mỗi mục bấm để quay lại bước đó; có nút xoá phiếu.
- **Ô chọn (khi thiếu hay sai a/b):** hai ô chọn (form GET, chạy cả khi không JS), chỉ đá có trang. Chưa chọn đá: 10 cặp hay nhầm (cùng cách chọn với chip ở `/so-sanh/`, chỉ cặp mở được). Chọn đá thứ nhất: các cặp deNham của đá đó (217 cặp hai chiều, quá dài nếu in hết).
- **Nhãn hai bên:** "Đặt: …" và "So với: …" (trùng chữ trang dụng cụ), không "Trái/Phải" vì kính hiển vi so bằng nút chuyển.
- **Lối vào:** nút "Mở bàn đôi" trong khối "Đặt cả hai lên dụng cụ" ở `/so-sanh/` (đổi đá thì đổi link), nút thứ ba ở mục "Dễ nhầm với" của trang đá, thẻ "Bàn đôi" trong nhóm "Phân loại và phân cấp" của trang mục Xưởng (dùng lại icon kính lưỡng sắc, không thêm file ảnh).

### 2026-12-07 — 3D: đá tối ở bậc Thấp, số thang thị kính khó đọc
- **Đá tối (kính lúp, bậc Thấp):** nguyên nhân là khúc xạ giả bậc Thấp chỉ nảy 2 lượt (Vừa 3), phần năng lượng còn kẹt trong đá sau lượt 2 bị coi là tối, nên nửa dưới viên đá (đáy giác) đen kịt; trường tối của kính lúp nhân thêm 0,15 làm cả viên gần như đen. Không tăng lên 3 lượt (mỗi lượt quét tới ~73 mặt giác mỗi điểm ảnh, nặng trên điện thoại): bù phần còn lại bằng một lần đọc môi trường theo hướng phản xạ cuối, hệ số `KXG_BU_THAP` 0,8 (< 1 để còn chút hoa văn tắt sáng). Chỉ đổi bậc Thấp; Vừa, Cao không đổi. Kho xem trước ở bậc Thấp cũng sáng lên theo.
- **Số thang khúc xạ kế (thị kính GL, bậc Cao/Vừa):** chữ cũ chỉ cao 40/96 ô atlas 80 × 48 px (≈ 10 px CSS ở thị kính 240 px của điện thoại, kéo giãn từ ~20 px atlas nên mờ). Nay ô 128 × 68 px (57 ô = 3876 px, dưới giới hạn texture 4096 của GPU điện thoại), chữ 61/96 ô, ô trong khung 19 × 10 đơn vị đặt ở x 18–37 (vạch bắt đầu ở 38): cỡ chữ ≈ 15 px CSS ở 375, ≈ 1 texel mỗi px thiết bị; thu nhỏ từ canvas veChu bằng `imageSmoothingQuality: 'high'`; viền đen 0,45 → 0,5. Vẫn một texture, không thêm draw call. Thị kính SVG của bậc Thấp (`src/game/ban-ui/thi-kinh.ts`) ngoài phạm vi đợt này, chưa đổi.

### 2026-12-07 — Cải tiến theo review sản phẩm: nối Đọc–Xưởng–Ca, tra theo số đo, bản đồ thông số
- **Nguồn:** báo cáo agent Product (`docs/nang-cap/review-san-pham.md`), không review nội dung. Hai nút thắt: ba phần Đọc bài, Xưởng, Ca kiểm định đứng rời; không tra ngược từ số đo ra đá. 10 agent làm theo nhóm file tách rời, main khớp chỗ nối và kiểm.
- **Quy ước URL chung:** `/da/?cs=&tt=` (dấu chấm), dung sai mặc định ±0,01 (chiết suất) / ±0,05 (tỷ trọng), cùng giá trị ở `src/tra-so.ts` và `src/thong-so/ban-do.ts`. Khoảng `a-b` = số giữa ± nửa khoảng (link chất lỏng nặng). Dung sai không vào URL.
- **Giữ luật không giải hộ:** nút "Đặt cả hai lên…" theo thứ tự `DANH_MUC`, không đánh dấu dụng cụ nào tách được cặp; "Đá nào có số này" dùng số người dùng tự đọc, không lấy số của bài; bàn phân loại chỉ làm mờ dụng cụ bài chưa ghi, vẫn bấm được.
- **Nút "Đo" ở bảng:** dựng lúc build qua biến Markdoc `doHang` chỉ trang đá truyền, nên bảng ở trang chủ đề không đổi. Ánh xạ nhãn hàng → dụng cụ ở `src/xuong/anh-xa-hang.ts`; hàng tán sắc, vết vỡ không có nút (Xưởng không có dụng cụ). Cát khai → kính lúp kể cả khi bài ghi "Không có".
- **Đo ở nhà:** chỉ làm cân thuỷ tĩnh tại nhà (có nguồn); kính phân cực bằng màn LCD và an toàn đèn UV chưa làm vì chưa có nguồn.
- **Để đợt sau:** hồ sơ mẫu vật (3.1), mẫu giả định (3.4), bàn đôi (3.5), dụng cụ phụ trên bàn thẩm định; dữ liệu kiểm định của /so-sanh/ đang nhúng trong HTML (~20 KB), có thể chuyển vào `du-lieu.json.ts`.

### 2026-12-07 — Sửa UI/UX theo lượt review toàn site; bao thể nằm trong đá
- **Review:** 7 agent Sonnet soát 7 vùng ở 1280 và 375, báo 61 lỗi (2 cao, 28 vừa, 31 thấp). Lỗi chung: phản hồi hiện xa chỗ thao tác. 6 agent sửa theo nhóm file tách rời; main đọc diff, kiểm lại trên trình duyệt.
- **Nguyên tắc chốt:** phản hồi hiện ngay cạnh chỗ bấm; Xưởng: sân khấu desktop cao vừa một màn cùng dòng kết quả, mobile sân khấu dính đầu màn (≈ 36svh) khi đang thao tác núm, chọn đá thì cuộn về sân khấu; nút bật/tắt đổi nhãn hoặc gợi ý theo trạng thái.
- **Menu điện thoại:** ≤ 40rem menu xuống hàng riêng dưới logo, 5 mục chia đều, không cuộn ngang (trước bị cắt 'Thuật', 'Kiểm định' ngoài màn).
- **Ca kiểm định:** tiêu đề màn kết 'Kết luận đúng: X' + dòng riêng về lời khai của khách; nút 'Kết luận' thay 'Đóng dấu'; bảng núm có dòng 'Đã ghi vào sổ…'; nút −/+ giữ để chạy, Shift + mũi tên bước 0,01. Bảng chiết suất nghi vấn (mục 48) giữ: người chơi tự so, đúng luật V15.
- **Bao thể lọt ngoài đá** (chủ dự án báo ở kính hiển vi, amethyst tinh thể): vùng rải cố định bán kính 0,55 tính cho viên giác tròn. `khungBaoThe` (lop-bao-the.ts) co theo từng trục theo hộp bao của khối rồi thử với mặt phẳng từng tam giác, co thêm tới khi mọi điểm mép nằm trong khối (lề 0,03); cabochon dời lên giữa khối. Áp ở `taoBaoThe` nên đúng cho kính hiển vi, kính lúp, bàn thẩm định. Kiểm: 14 kiểu cắt + 17 dạng thô × 5 hạt giống, 0 điểm ngoài khối; viên giác tròn giữ nguyên.
- **Không sửa:** kính lúp mobile đá tối ở bậc Thấp (vật liệu đá, cần đợt riêng); thang trong thị kính 3D (atlas WebGL).

### 2026-12-07 — Gỡ thước kẹp và mô hình giác cắt khỏi Xưởng (chủ dự án yêu cầu)
- **Chủ dự án yêu cầu** bỏ hoàn toàn hai dụng cụ. Gỡ khỏi `DANH_MUC`, `MaXuong`, `nen-thu.ts`, file `dung-cu/{thuoc-kep,giac-cat}.ts` và icon `public/xuong/`. Xưởng còn 14 dụng cụ.
- Bàn phân cấp bỏ trạm "Giác cắt" (chỉ dùng mô hình giác cắt), còn 5 trạm; trạm Khối lượng chỉ còn cân carat. Bàn 3D tự chia đều 5 trạm.
- URL cũ `/phong-kiem-dinh/xuong/{thuoc-kep,giac-cat}/` chuyển về danh mục Xưởng (bản ghi cũ ở Lịch sử có nút "Đo lại" trỏ tới đó). Thuật ngữ "Thước kẹp" giữ (là thuật ngữ ngọc học), chỉ bỏ nút mở dụng cụ. `quang-2d.ts`, `can-do-2d.ts` giữ vì dụng cụ khác còn dùng.
- Tài liệu kế hoạch cũ trong `docs/lab/` giữ nguyên làm lịch sử, chỉ sửa danh sách mã ở `xuong-hop-dong.md` và CLAUDE.md.

### 2026-12-07 — v8.6: sửa theo lượt review toàn bộ (agent Sonnet báo, 5 agent sửa)
- **Tìm kiếm:** `ChiMucTen` đưa tên (kèm bản bỏ dấu) vào `<data hidden value data-pagefind-meta="ten[value]">` thay cho `<p hidden>`, nên đoạn trích không còn lộ "Ngoc…". Truy vấn ≥ 2 chữ chạy thêm lượt tìm cụm `"q"`; có bài khớp cụm thì chỉ giữ bài đó. Ô lọc Kho khớp ĐỦ mọi chữ.
- **View Transition:** `@view-transition` chỉ bật ở `/`, `/da/` và trang đá (hiệu ứng ô đá bay); trang khác bỏ, vì Chrome vẫn in "Page already revealed" khi lượt chuyển bị bỏ dù đã bắt promise.
- **Game:** Sổ mẫu chỉ ghi ở ca `thuong` và `lam-lai` (tập, đo thử, luyện không ghi); mở lại mẫu đang đo không tính thêm "gặp"; `soCa` = `caTruc.length + 1`; `luu.ts` lấy localStorage làm gốc khi lần ghi trước thành công (nhiều tab). "Đúng 0/1" là tiến độ cộng dồn, giữ.
- **3D:** Kho xem trước dựng lại sân khấu khi context trở lại; `renderer.ts` đọc entry IntersectionObserver cuối. Bàn phân loại 3D: khung hẹp (w/h < 1,9) xếp khay 2 hàng, khung ≤ 40rem cao clamp(17.5rem, 80vw, 21rem), nhãn to theo khung; chọn khay thì máy quay chỉ trượt nhẹ và luôn thấy đủ bàn.
- **Trang, Xưởng:** ô chọn đá giữ focus sau khi dựng lại; trang dụng cụ khoá dựng (`choDung`) để đổi đá nhanh không dựng hai phiên; so sánh gộp "Cách phân biệt" của một cặp dưới một tiêu đề tên đầy đủ đúng thứ tự.
- **Nội dung:** tên chính trong bài garnet mangan là Spessartine (spessartite là tên thương mại, giữ ở tenKhac, slug giữ); thuật ngữ `khoi-nhan` = "Khối nhân (thể tù)"; viết "oxit", "phosphat"; mỏ ở tỉnh vừa sáp nhập ghi "Phú Thọ cũ", "Yên Bái cũ, nay thuộc Lào Cai"; Bình Thuận `phatHien` 1991; moissanite 9,25; howlite tenViet "Đá bạch tùng". Ngũ hành của hổ phách giữ (trong khung tín ngưỡng, có nguồn fanpage).

### 2026-12-07 — v8.5: lab không bôi chữ, 3D hai bàn, kính lúp như thật
- **Chủ dự án báo:** kéo chuột trong lab bôi xanh chữ; bàn phân loại, phân cấp thiếu animation (và yêu cầu 3D); kính lúp giả, khó thấy hiệu ứng.
- **Quyết định:** `.pkd, .xg` đặt `user-select: none` (ô nhập chữ vẫn chọn được), tắt kéo ảnh. Hai bàn thêm Web Animations 2D và một lớp 3D tải lười (`src/3d/xuong/ban-*.ts`): chỉ là lớp minh hoạ, thao tác vẫn qua nút DOM; không mở ở bậc Thấp, không WebGL2, giảm chuyển động, tiết kiệm dữ liệu; đứng yên không vẽ. Kính lúp Xưởng: chuyển đá sang chế độ soi (`datTruongLup`), độ sâu trường ảnh theo bậc, tween lấy nét/đổi trường ~210 ms, đèn bút theo con trỏ có đốm sáng, thị sai khi xoay (quy ước trình bày, không phải quang học thật).
- Sửa theo lượt test Sonnet: lỗi `baoTrangThai` ở trạm màu kim cương (dùng `taoTheoDoiDo` như trang dụng cụ), thước kẹp báo "chưa chạm" khi mở, khoảng trắng cho đoạn trích Pagefind, nuốt lỗi promise của View Transition bị huỷ, mẫu "Tsavorite (garnet lục)" chọn theo tên nhắc tới sớm nhất (sau đổi tên, "garnet" là tên chính của ngọc hồng lựu).

### 2026-12-07 — v8: tên Việt ở mọi chỗ chọn đá, luyện không biết trước đáp án, trang nhóm và mỏ, đá thô, bao thể (G1–G9) và kiểm (G10)
- **Quyết định:**
  - NC-1: khớp "Dễ nhầm với" đọc thêm `tenKhac` của đá và `tenViet`, `tenEn` của nhóm. Tên phụ xét sau mọi tên chính nên không chiếm tên chính của đá khác. Hàm thuần mới `taoKhopDeNham` trong `src/trang-da.ts`; `astro:content` nạp lười trong hàm để test node chạy được. Build v8: 98/354 `dt` không link (mốc 98). G10 thêm `nhom.tenViet` vào phép so "cùng loài" của `src/game/cau-hoi.ts` (sau đổi tên, nhóm thạch anh là "Quartz"); `tenKhac` chưa có trong `DaGame` nên `tenCua` chưa đọc, để đợt sau.
  - PD-1: `src/ten-da.ts`: `tenDayDu` ("Ruby (Hồng ngọc)") bỏ phần ngoặc khi `tenViet` trùng tên chính (không phân biệt hoa thường); `tenHaiDong` cho tên hai dòng. Kho: cây thư mục và cột Nhóm dùng tên nhóm đầy đủ ("Quartz (Thạch anh)"), nhãn trên tờ giấy giữ tên ngắn để không tràn; "Sắp theo Tên Việt" xếp đá không có tên Việt theo tên chính trong cùng dãy. G10 cho chip "Cặp hay nhầm" ở `/so-sanh/` dùng `tenDayDu` (thứ tự vẫn theo tên chính), thêm `tenViet` vào ô chọn ở trang mục Xưởng và bàn phân cấp, và vào `nhom` của `du-lieu.json` (ô Luyện hiện "Quartz (Thạch anh)").
  - PD-6: khi URL có `a` và `b`, giấu cả `#bang` lẫn `#phan-biet` (giữ chỗ) tới khi script điền xong hay tải hỏng, vì "Cách phân biệt" cũng nói về cặp mặc định.
  - PD-3: neo khối khung trang nhóm và mỏ đổi sang neo theo chữ (`da-trong-nhom`, `nhom-con-<slug>`, `o-viet-nam`, `dat-canh-nhau`, `da-khai-thac-o-day`, `doc-them-ve-mo-nay`); không giữ id cũ (`dt`, `vn`, `dcn`, `dk`) vì không có link nào tới chúng. Trang mỏ hiện nút Mục lục dính đáy ở mọi bề rộng (`HopMucLuc anTu=0`) vì cột bên là bản đồ. Trang nhóm dưới 66rem dùng mục lục gập ngay dưới đầu trang thay cho cột bên (cột bên nằm sau các khối khung trang). Build: 13/13 trang nhóm, 12/12 trang mỏ có nút.
  - PD-4: hàng "Đá" (chip icon + `tenDayDu`) thay hẳn ô "Đá: N loại" ở nhãn trang mỏ, không giữ số đếm.
  - PD-2: `catTrich` chỉ bỏ cụm tên ở đầu đoạn trích khi cụm kết thúc bằng dấu câu hoặc hết chuỗi; cụm đầu tiên được bỏ cả khi chỉ là đuôi trọn chữ của một tên (cửa sổ Pagefind có thể bắt đầu giữa tên). Rỗng thì lấy câu đầu của kết quả con. Script `/tim-kiem/` đổi từ `is:inline` sang module để import `src/tim-kiem/`.
  - PD-7: 404 xếp kết quả bằng `hangTen(…, tienTo=true)` (cụm gõ bắt đầu bằng tên bài thì bài đó lên trước); `/tim-kiem/` không dùng cờ này. 0 kết quả thì bớt dần chữ cuối của cụm. Tiêu đề khối: "Có thể bạn tìm".
  - PD-5: ở ≤ 30rem, ngoài nhãn ngắn "Kiểm định" còn giảm đệm nút menu 0,65rem → 0,5rem và gap 0,2rem → 0,15rem để đủ mức giảm ≥ 60 px. Tên truy cập của link vẫn là "Phòng kiểm định".
  - GD-1, luật `phaiCo`: đá đi cặp = đá dễ nhầm (cả hai chiều), chơi được, tách được khỏi X bằng dụng cụ của đá rời. Bên đáp án chọn 50/50 (X hay đá đi cặp); bên đó không dựng được thì thử bên kia. Bên nào cũng có X và ≥ 1 đá đi cặp trong nghi vấn. Build v8: 98 đá, đáp án là X 44–58%, 0 lỗi; 9 đá không có đá đi cặp (ametrine, carnelian, clinohumite, hambergite, hematite, ho-phach, moldavite, pyrite, san-ho) chạy chế độ `luyen`. Lộ nhỏ để theo dõi: khi đáp án là đá đi cặp Y mà nghi vấn có từ hai đá đi cặp của X trở lên thì X nhiều khả năng là đáp án.
  - GD-1, chế độ `luyen`: dùng khi đáp án đã biết trước: luyện một đá không có đá đi cặp, và `?dapan=` không kèm `thu=1` (trước đây được điểm). Không điểm, không vào ca trực, không `ghiMau`, không `ghiSoMau` nhận ra / nguồn gốc (không tính `daThamDinh`); vẫn lưu để mở lại khi rời trang. Ca `phaiCo` dựng được thì có điểm và nằm trong năm mẫu ca trực trên màn hình, nhưng `ghiMau` bỏ `viTri` khi có `phaiCo` nên không tính Bậc 2. "Luật chơi" ghi "Ca luyện một loại đá không tính."
  - GD-1, Sổ mẫu: nút "Ca mới với đá này" đổi thành "Luyện với đá này". `MauDaQua` thêm `phaiCo`, `nhom`; link mở lại thêm `&nhom=`, `&pc=` cùng thứ tự với `duoiLamLai` (`luu.ts` không import `ban.ts`).
  - GD-2: nhóm luyện được khi có ≥ 2 đá trong `daLuyenNhom`; bỏ corundum, chrysoberyl, spodumene (đá trong nhóm chỉ khác màu) và nhóm chỉ một đá. Build v8: 5 nhóm (beryl, feldspar, garnet, pyroxene, thạch anh) đều 300/300 ca có ≥ 2 nghi vấn thuộc nhóm. Nhóm không đạt bị bỏ khỏi ô Luyện; nếu `chonCaTruc({nhom})` trả null thì mẫu đó lấy ngẫu nhiên mọi đá. Luyện đá hay nhóm mà không dựng được ca khó thì ca thường vẫn giữ tập ưu tiên (mẫu 5 khi đó không +50); luyện mỏ giữ thứ tự cũ để bản lưu cũ dựng lại đúng.
  - GD-3: khách khai dùng `tenDayDu`; thẻ nghi vấn và các bảng màn kết dùng hai dòng (`tenHaiDong`); bảng số tham chiếu, nhãn Đóng dấu giữ tên chính. CSS `.bt-nv-viet`, `.mk-viet` ở `<style is:global>` của `ca-kiem-dinh.astro`. Chip Xưởng hiện tên Việt dòng hai, kiểu đặt thẳng trên phần tử (không sửa `xuong.css`).
  - GD-5: `tienDoBac` có thêm trường `bac`. Dòng tổng kết bỏ vế "Ca trước: x/5" của kế hoạch vì ca vừa xong đã nằm trong lịch sử, trùng hàng "Đúng" ngay trên. Chữ: "Bậc 2: n/3 ca trực liền đúng từ 4/5." hoặc "Đang ở Bậc 2: mẫu nào cũng cần ít nhất hai phép đo."
  - GD-6: `DA_TAP` đổi từ spinel + 3 thạch anh sang spinel, pyrope, hessonite (thạch anh không có đá sinh đôi nên không ra ca tập; zircon, titanite có chiết suất vượt thang khúc xạ kế). Số lần mở ca tập lưu ở khoá `pkd-lan-tap`; Xoá lịch sử không xoá khoá này. `?tap=1` không xoá ca đang lưu (ca tập không lưu).
  - 3D-2: không có composer (Vừa, Thấp) thì phần đầu `chuanBiCanh` chỉ biên dịch bản RT cho vật đục (`canBanRt`), lượt vẽ thử vẽ ra màn hình trong vùng cắt 1×1; phần nền vẫn đủ hai đích. Vật có `userData.chuanBiDau` (bao thể của mẫu) biên dịch ở phần đầu dù ẩn. Mẫu bày trong lúc đang chuẩn bị thì chuẩn bị lại một lần trước khi mở bàn.
  - 3D-4: vẽ thử xong thì nướng lại bóng ở trạng thái hiện/ẩn thật rồi tắt cờ; `chuanBi` của bàn không còn gọi `yeuCauBong`. HUD có `callsBong`.
  - 3D-6: Xưởng không import `huongDenBut` từ `ban/dung-cu/kinh-lup.ts` (kéo LineMaterial, LineSegments2, RoundedBox vào chunk Xưởng); dùng cùng hằng `HUONG_DEN_BUT` của `lop-bao-the.ts` qua hàm thuần `huongDenButXuong` (`xuong/thuan.ts`), kết quả trùng với bàn. Cảnh mốc Xưởng đổi trường chấm theo sắc độ ("≥ 30% ô đổi sắc độ"); phần ô đổi loé chỉ in.
  - NC-4, luật `mo`: chỉ ghi mỏ có đá này đạt chất lượng đá quý và đang được khai thác. Bài vẫn được link mỏ khác; cặp cố ý ghi vào `MIEN_LINK_MO` trong `kiem-noi-dung.mjs` kèm lý do (6 cặp: cassiterite→quy-chau, fluorite→thuong-xuan, ngoc-hong-luu→ham-rong-bien-ho, pyrope→ham-rong-bien-ho, pyrope→bao-yen, rhodolite→bao-yen). Áp luật: rhodolite bỏ `bao-yen`, pyrope bỏ `ham-rong-bien-ho`, ngoc-hong-luu thêm `bao-yen` (G&G 61(4) 2025). Việc này đảo quyết định v5 NC-25 (thêm Hàm Rồng – Biển Hồ cho pyrope), trở về quyết định gốc "pyrope chưa khai thác thương mại". Hệ quả: Hàm Rồng – Biển Hồ chỉ còn peridot, ô Luyện còn 7 mỏ (build v8: 7 mỏ đều 300/300). G10 thêm link [garnet](/da/ngoc-hong-luu/) vào trang mỏ Bảo Yên.
  - NC-4, chủ đề pegmatit: tên thống nhất "orthoclase xanh lục" theo "green orthoclase" trong tóm tắt G&G 48(3) 2012.
  - NC-2: đá chỉ có cấu trúc dải, vân (rhodochrosite, smithsonite) dùng nhãn "Bao thể, cấu trúc" như san hô; carnelian ghi "Không áp dụng (thể tập hợp vi tinh)" vì bán trong. Build v8: "Soi bao thể" 90/107. Chưa có nguồn: sinhalite, sphalerite, ngọc trai (không bịa). G10 thêm ranh giới chữ cho `hạt` và loại "vàng kim" khỏi `kim` trong `kieuBaoThe` (`ban.ts`), để "nhạt", "vàng kim" không vẽ thành tinh thể, kim.
- **Đảo ngược:** `src/ten-da.ts`; `taoKhopDeNham` trong `trang-da.ts`; neo trong `nhom/[slug].astro`, `mo/[slug].astro`; `anTu` của `HopMucLuc.astro`; `src/tim-kiem/`; `nhan-ngan` trong `Base.astro`; `phaiCo`, `daCapPhaiCo`, `luyenNhomDuoc`, `DA_TAP`, `kieuBaoThe` trong `ban.ts`; chế độ `luyen` trong `ban-tham-dinh.ts`; `tienDoBac`, `docLanTap`, `ghiMau` trong `luu.ts`; `canBanRt`, `laChuanBiDau`, `veMotDiem` trong `hieu-nang.ts`; `datNguonDen` trong `san-khau.ts`; `mo` của rhodolite, pyrope, ngoc-hong-luu và `MIEN_LINK_MO`.

### 2026-12-07 — Chủ dự án đổi: tên chính là tên quốc tế, tên Việt là tên phụ
- **Yêu cầu:** "Tên đá dùng tên khoa học. Tên Việt Nam tên phụ ở dưới. Không dùng tên Việt Nam làm tên chính."
- **Quyết định:** `ten` = tên đá quốc tế dùng trong ngọc học (GIA): Ruby, Emerald, Amethyst, Moonstone… Không dùng tên loài khoáng vật (corundum, beryl) làm tên chính, vì ruby và sapphire cùng là corundum; loài khoáng vật đã có ở dòng "Nhóm". Tên Việt chuyển sang trường mới `tenViet` (cả `da` và `nhom`), hiện ngay dưới tên chính ở trang đá, trang nhóm, thẻ đá, lưới Kho và khung xem trước; vào chỉ mục tìm kiếm và phần so khớp tên (dễ nhầm, game, che tên).
- 21 đá đổi tên chính (hong-ngoc → Ruby, thach-anh-tim → Amethyst, ngoc-bich-jadeite → Jadeite, ngoc-bich → Nephrite, ngoc-hong-luu → Garnet, jet → Jet…). Sapphire thêm tên phụ "Lam ngọc" (chuyển từ `tenKhac`). Spessartite đổi tên chính sang "Spessartine" (tên IMA), "Spessartite" vào `tenKhac`. Nhóm: Garnet (tên phụ Ngọc hồng lựu), Quartz (Thạch anh), Amphibole, Pyroxene.
- **Giữ nguyên:** slug và URL (vd. `/da/hong-ngoc/`), để link cũ không hỏng; thân bài vẫn viết tiếng Việt; chữ tự do trong `deNham` không đổi (đã khớp qua `tenViet`).

### 2026-12-07 — Chủ dự án đổi: bỏ "Saphia"
- Bỏ tên "Saphia" khỏi `tenKhac` của sapphire và bỏ dòng nguồn VnExpress (bài nói về đeo đá chữa bệnh, không đủ làm nguồn). Sapphire còn "Lam ngọc", "Xa-phia". Tiêu chí PD-1 "grep saphia ≥ 1" bỏ.

### 2026-12-07 — v7: tên ở chợ, Đọc tiếp, luyện mỏ, mắt mèo, số đầu trang (G1–G9) và kiểm (G10)
- **Quyết định:**
  - PD-1: Wikipedia tiếng Việt dùng làm nguồn cho tên gọi, không dùng cho số liệu. Tên ở chợ: jadeite gồm Phỉ thuý, Ngọc thạch cứng, Ngọc cẩm thạch (khối lưu ý thêm: "đá cẩm thạch" là đá hoa xanh, hay dùng làm jade giả); sapphire gồm Lam ngọc, Xa-phia, Saphia; mã não gồm Agat, A-gát (G10 thêm theo câu đầu bài Wikipedia tiếng Việt "Mã não"); hồng ngọc và ngọc lam để trống vì không có nguồn ("Huyết bồ câu" là tên loại màu, không phải tên khác; "đá Thổ Nhĩ Kỳ" chỉ là nghĩa gốc của chữ turquoise). "Saphia" chỉ thấy trên báo (VnExpress, bài nói về đeo đá chữa bệnh); G10 giữ tên này, dòng nguồn ghi rõ "(cách viết "saphia")", vì đây là cách người mua gõ. Muốn bỏ thì xoá cả tên và dòng nguồn VnExpress trong `sapphire.mdoc`. `ChiMucTen` thêm bản tách dấu cách cho tên có gạch nối ("Xa phia"), rồi bản bỏ dấu như v6. Dòng "Còn gọi" bỏ tên trùng `ten`/`tenEn`.
  - PD-4: giữ cả bốn neo cũ (`dn`, `xl`, `tn`, `cd`) bằng `<span id>` rỗng trước tiêu đề, để link cũ đã chia sẻ vẫn cuộn đúng.
  - PD-2: khối "Đọc tiếp" hiện khi đá có `nhom` hoặc `mo`, kể cả khi không còn đá nào để liệt kê (khi đó chỉ còn link "Xem nhóm" hoặc tên mỏ); 49 trang. Hàng nhóm xếp theo tên; hàng mỏ: đá chung nhiều mỏ trước, rồi theo tên; đá đã ở hàng nhóm không lặp ở hàng mỏ; bỏ đá có trong "Dễ nhầm với" theo `khopDeNham().trang`. "Đọc tiếp" không vào mục lục.
  - PD-5: chọn mục trong hộp Mục lục thì focus về tiêu đề (`tabindex="-1"`). Nút dính đáy ẩn từ 60rem ở trang đá, từ 66rem ở trang chủ đề (chỗ cột mục lục bên xuất hiện). Trang chủ đề dùng khi có ≥ 3 `h2`.
  - PD-3: đổi thứ tự DOM bằng script inline lúc dựng trang (không dùng `order`) để thứ tự Tab khớp thứ tự nhìn. Ô chọn gập trong `<details>` "Đổi đá"; lời dẫn cũng xuống cuối cùng "Cặp hay nhầm". Tham số không hợp lệ (id lạ, a = b) thì giữ bố cục cũ.
  - PD-7: `LUYEN_MO_TOI_THIEU` trong `src/game/luyen-mo.ts` lấy `DA_TOI_THIEU_MO` của `ban.ts`, để trang mỏ, Sổ mẫu và ô Luyện cùng một ngưỡng. 8 trang mỏ có nút.
  - NC-6: chỉ nối sang thuật ngữ khi không khớp đá và nhóm. Khớp trọn đoạn (phần đầu, đoạn tách dấu phẩy, đoạn trong ngoặc); khớp kiểu chứa chỉ cho khoá từ 3 chữ trở lên, tránh nối lỏng kiểu "ánh", "nhuộm". Bỏ tiền tố "phương pháp"/"synthetic" để "Verneuil", "Moissanite" khớp. Mục có chữ "tổng hợp" vẫn được nối sang trang thuật ngữ (trang phương pháp hoặc vật liệu, không phải trang đá tự nhiên). Mỗi mục một chỗ link ("Kim cương tổng hợp (HPHT, CVD)" chỉ link HPHT). Mốc trước khi sửa 116/354 `dt` không link; build v7 còn 98 (16 mục nối thuật ngữ, iolite và tanzanite nối sapphire). G10 thêm nhánh `d.thuatNgu` vào `dl.de-nham` của `da/[slug].astro` theo yêu cầu G3, không có nút So sánh.
  - GD-1: ca luyện mỏ cần ≥ 2 nghi vấn thuộc mỏ, kể cả đáp án. Ca thường khi luyện mỏ cho phép đá dễ nhầm cùng mỏ làm nghi vấn (hồng ngọc / spinel ở Quỳ Châu, Tân Hương; topaz / aquamarine ở Thạch Khoán, Thường Xuân); giữ luật "ca thường không có đá dễ nhầm" thì các mỏ này chỉ đạt 60/300. Ca đó không gắn cờ ca khó, không +50. Không truyền mỏ thì ca dựng từ hạt giống y như v6 (so 3000 hạt giống, lệch 0). Ca luyện mỏ dựng lại cần cả mỏ: link `/lich-su/` thêm `&mo=` chỉ cho dòng ghi từ v7 (cờ `moNghiVan`), dòng cũ dựng không mỏ. G10 thêm đọc `?mo=` ở đoạn "Làm lại" của `ban-tham-dinh.ts` theo yêu cầu G4. Build v7: 8 mỏ đều 300/300.
  - GD-2: mẫu 5 nhắm `doKho` ≥ 3, thử tối đa 3 đá × 12 hạt giống rồi nhận ca khó `doKho` 2 (build v7: 47,5%, mốc ≥ 35%). Không dùng danh sách cố định 34 đá vì việc bỏ qua đá không đạt tự nghiêng lượt chọn về các đá đó. Kiểm "đoán bừa sau 1 phép đo < 50" theo vị trí chỉ áp cho mẫu 3–5; mẫu 1–2 phần lớn giải bằng 1 phép đo, số 46–49, chỉ in.
  - GD-4: "mẫu nhầm" gồm mẫu chọn sai ít nhất một lần (cả khi lần cuối đúng) và mẫu trả lại; sai nguồn gốc không tính. Dụng cụ của dòng nhầm là dụng cụ có `kenhTach` gặp nhiều nhất, hoà thì theo thứ tự trên bàn; các mẫu nhầm khác dụng cụ thì câu ghi số mẫu ("khúc xạ kế tách được một mẫu"). Link Xưởng không kèm `?da=&so=` vì dòng gộp nhiều mẫu. Bản lưu cũ không có `kenhTach` thì chỉ có số mẫu, không link Xưởng. Tổng kết đổi link "Sổ mẫu" (trang chuyển hướng) thành một link "Lịch sử" (`/lich-su/`), hết hai link trùng. `man-ket.ts` import có đuôi `.ts` và hàm `tao` cục bộ để test node chạy được.
  - GD-7: "sổ trống" là `st.thuTu.length === 0`. Dòng "Sổ chưa có phép đo nào." chỉ hiện khi đã chọn nghi vấn. Ca tập giữ nhãn cũ; đo thử `?thu=1` dùng nhãn mới.
  - 3D-1: dải mắt mèo / sao tính theo c = chuẩn(Ei+Li)·T, Ei, Li là tia mắt và tia đèn khúc xạ vào đá. Độ hẹp `manhDai = goc/(1−1/n)²` để bề rộng dải trên vòm không đổi theo chiết suất; `goc` 200 cho mắt mèo, 260 cho sao (quy ước trình bày: đèn và mắt ở trên thì dải khoảng 11% bề ngang mắt mèo, khoảng 10% với sao). Mắt mèo có "sữa và mật": nửa vòm nghiêng về phía đèn trộn về xám nhạt mức 0,45, tắt cùng `datCuongDo`. Hàm thuần ở `src/3d/hop-dong.ts` vì `hieu-ung.ts` import three.
  - 3D-2: đèn chủ đạo là đèn bút khi ở kính lúp, đèn bàn ở chế độ khác, đèn rọi ở Kho. Opal, labradorite, ánh trăng, dải đều tắt dần khi |L+E| hay |Ei+Li| nhỏ (đèn sau đá, trường sáng của kính lúp). Xưởng (`src/3d/xuong/`) chưa nối `datHuongDen`, vẫn hướng mặc định: việc treo.
  - 3D-5 (quy ước chấm ảnh mốc): ánh trăng p98/trung vị ≥ 1,3, dời ≥ 10%; labrador ≥ 30% ô đổi loé; opal ≥ 30% ô đổi sắc độ ≥ 60°; mắt mèo bề rộng dải ≤ 15%, đỉnh/trung vị ≥ 1,6, dời ≥ 10%; alexandrite ở Kho sắc độ lệch ≥ 60°, ΔE ≤ 8 mỗi chế độ; đá thô đầu vỡ/mặt ≤ 0,85 (3D-Đ3).
  - 3D-6: cầm dụng cụ thì nhóm 'mau' vào phần đầu của chuẩn bị. Phần nền theo thứ tự nhóm → cả cảnh → từng đèn tắt → mọi vật bật → vẽ thử. HUD chỉ bọc `renderer.compile` khi bật debug.
  - NC-1: số đầu trang phải nằm trong dải từ số nhỏ nhất tới số lớn nhất của hàng cùng tên (mọi cột); số làm tròn được nới nửa đơn vị chữ số cuối. Miễn `da-mat-troi.doCung` (bảng ghi 6–6,5 cho từng feldspar, đầu trang lấy 6–7,2 của sunstone nói chung ở đoạn dưới bảng). spinel: đầu trang "1,712–1,720 (thường gặp)", bảng thêm 1,718 (GIA); game nhận dải. serpentine: thêm cột "Đá quý nói chung" thay câu dưới bảng. goshenite: dùng 1,562–1,602 và 2,60–2,90 của Ganoksin (Anthony).
  - NC-2: thêm amazonite vào `MIEN_NBETA_LECH_MEP` (HoM microcline nβ 1,518–1,533, bài 1,522–1,530; tiền lệ hiddenite). nβ còn 3 (da-mat-troi, andalusite, iolite), trên ngưỡng ≤ 2: số nguồn nằm ngoài dải chiết suất nên game sẽ ép nβ về mép; không bịa số. aventurine: hàng "Không áp dụng" dựa trên The Jade Enigma (G&G 1982) vì trang IGS Aventurine không tải được. tanzanite: 2V 29–33° theo Bocchio và cộng sự 2012 (Periodico di Mineralogia).
  - NC-3: dùng gemdat.org làm nguồn UV khi trang dẫn sách cụ thể (Schumann, *Gemstones of the World*, 2001), ghi "gemdat.org – <đá> (mục Fluorescence dẫn Schumann…)": hematite, pyrite, jet, mat-ho, thach-anh-vang, da-mat-troi. Đá IGS ghi "Opaque" thì hàng quang phổ "Không áp dụng (đá đục[, ánh kim])"; "Translucent to opaque" thì "Không áp dụng (đá mờ đến đục)" (malachite, ngọc trai); tugtupite theo G&G 1982. da-mat-troi: UV "Nâu đỏ sẫm" chỉ ở cột oligoclase. uvarovite để trống UV vì nguồn mâu thuẫn (Lazzarelli "Inert", Wikipedia phát quang đỏ). Quang phổ còn 4 đá (larimar, musgravite, obsidian, uvarovite), trên ngưỡng ≤ 3: không có nguồn về kính quang phổ cầm tay.
  - NC-4: giữ ba ảnh `chua-ro-*` trong `mau-sac-da-quy.mdoc`, chú thích thêm "(chưa xác định loài)"; không bỏ vì là ảnh của chính bài gốc fanpage.
  - NC-7: chỉ viết ý GIA garnet-quality-factor có nói. Pyrope, spessartite, hessonite không có ý khối lượng; spessartite, hessonite chỉ giữ ý kiểu cắt chung cho garnet.
- **Đảo ngược:** `tenKhac` trong Keystatic; `ChiMucTen.astro`; khối `doc-tiep` và `HopMucLuc.astro`; script inline `so-sanh/index.astro`; `luyen-mo.ts`; `taoTimThuatNgu` trong `trang-da.ts`; `MAU_5_NHAM`, `DA_THU_MAU_5`, tập ưu tiên trong `ban.ts`, `kiem-dinh.ts`; `kenhNham`, `dongNham`, `nhanDongDau` trong `man-ket.ts`; `THONG_SO_DAI`, `manhDai` trong `hop-dong.ts`; `MIEN_THONG_SO_LECH_BANG`, `MIEN_NBETA_LECH_MEP` trong `kiem-noi-dung.mjs`.

### 2026-12-07 — v6: dọn việc treo v2–v5, tìm không dấu, đánh giá chất lượng (F1–F9) và kiểm (F10)
- **Quyết định:**
  - PD-1: Pagefind 1.6 đã khớp chữ không dấu với chữ có dấu, nhưng bài đá và bài chủ đề cùng tên chỉ cách nhau 0,01–0,06 điểm, tăng `ranking.metaWeights` không đổi được thứ tự. `tim-kiem/index.astro` xếp lại 10 kết quả đầu ở trình duyệt: tên (meta `ten`) trùng nguyên cụm đã gõ, rồi tên bắt đầu bằng cụm, còn lại giữ thứ tự Pagefind. PagefindUI không có chỗ móc vào thứ tự kết quả nên dùng module blob bọc `pagefind.js` qua `bundlePath` (`blob:…#`). Sau này thêm Content-Security-Policy thì phải cho `script-src blob:`. Bản bỏ dấu trong `ChiMucTen.astro` giữ chữ hoa của tên gốc ("Ngoc luc bao").
  - 3D-Đ9: khúc xạ kế bớt lần vẽ, chấp nhận khác nhẹ về hình như v5: chùm sáng vẽ một lượt (`forceSinglePass`, trong suốt hai mặt trước đây tốn 2 lần vẽ); phần cao su (chân đế, chén mắt, nắp lọ) đổi sang nhựa đen, gộp vào thân; giọt dầu và chùm sáng chỉ hiện khi đang dùng. Bàn đứng yên ở Vừa trên dev: 43 xuống 39 lượt thường (57 xuống 52 tính cả lượt bóng); khúc xạ kế 9 xuống 5. Không phải sửa `chung.ts`.
  - Việc 17: ảnh mốc kính lúp mới `scripts/game/do-3d/moc/v6-kinh-lup.json` (bàn và Xưởng, sapphire và hồng ngọc, bậc Vừa, ba mức nét). `anh-moc.mts` thêm sapphire và cảnh `xuong-kinh-lup`. Bậc Cao chưa chụp.
  - v3 3D-Đ7: `renderer.ts` tắt lệnh xoá GL (`tatLenhXoa`) ngay lúc `webglcontextrestored`, không đợi `huy()`, vì cảnh cũ có thể dọn geometry/texture trước `nc.huy()` qua hàm nghe dispose của thế hệ context đã mất. Tài nguyên dùng chung mức module (`bong-nuong.ts`, `vat-lieu.ts`) là đối tượng three, không giữ handle GL; PMREM tạo lại mỗi cảnh. Thêm `?debug=mat-context` (mất rồi trả một lần mỗi lần nạp trang).
  - v5 3D-Đ12: `catBan` không phải sửa vì cờ `anhLabrador` đi theo phần còn lại của `DaGame`.
  - v5 NC-21: thư mục đá không có hệ tinh thể có từ V15 tên "Chưa ghi hệ", đổi thành "Khác / thể tập hợp", giữ mã `he:khac` để link `?thu-muc=he:khac` cũ vẫn chạy. `heTinhTheGhiChu` chỉ hiện khi `heTinhThe` trống: nhãn phụ ở kiểu Danh sách (chỉ trong thư mục này), cột Hệ tinh thể của kiểu Bảng và khung xem trước. Dạng thô 3D lấy theo `heId`, không đọc chữ trong ô.
  - PD-4: vùng bấm đo được là tên đá trong ô Sổ mẫu, cao tối thiểu 24px với chuột, 32px khi `pointer: coarse`. `contain-intrinsic-size` chỉ tăng ở `pointer: coarse` (21rem, 140rem); với chuột giữ 18rem, 120rem như v5.
  - PD-5: điểm ngắt của `.lon` ở `/chu-de/` là 36rem và 64rem. Ở khoảng 2 cột, số thẻ lẻ thì thẻ cuối trải hết hàng.
  - PD-2: mục lục trang đá chỉ nâng một tiêu đề `###` lên làm mục con là "Đánh giá chất lượng" (`MUC_CON` trong `da/[slug].astro`, prop `mucCon` của `MucLuc`). Các `###` khác không vào mục lục. Mục con không tính vào ngưỡng 3 mục hay số "N phần"; khi đang đọc phần con chỉ mục con được đánh dấu.
  - v5 PD-4: `kiem-tuong-phan.mjs --cap-that` đo 7 nền pha `--gem` có chữ trong 4 file × 107 màu: 0 cặp dưới 4,5:1, thấp nhất 4,81:1 (jet, chữ `--lien-ket` trên nút "Thử kiểm định viên này" khi rê chuột, gem 12% + trắng). 13 màu dưới 4,5:1 ở chế độ mặc định chỉ là chữ đặt thẳng lên `mau` thuần, site không đặt chữ như vậy nên giữ `mau`. Pha oklab đúng chuẩn; pha với `transparent` tính trên nền tệ hơn giữa `--nhan` và `--nen`; bỏ qua khối `.tam` (chỉ ảnh/icon). Đặt chữ lên nền pha `--gem` ở file khác thì thêm file đó vào `FILE_CAP_THAT`.
  - PD-3: kim cương đổi `## Bộ tiêu chuẩn 4C` thành `### Đánh giá chất lượng` (4 dòng, link `/chu-de/phan-cap-kim-cuong/`) thay vì thêm mục lặp nội dung. Ametrine gộp "Cách mài" vào "Đánh giá chất lượng". San hô bỏ ý độ trong vì không có nguồn nói về giá. Demantoid thêm `/garnet-quality-factor` vào dòng nguồn GIA Garnet. Trang GIA ametrine-quality-factor và kunzite-quality-factor trả 404 ngày 07/12/2026 nên dùng /ametrine, /ametrine-description, /kunzite, /kunzite-description.
  - NC-15, v4 PD-4: không dùng đa sắc X/Y/Z của HoM Chrysoberyl cho chrysoberyl mắt mèo (đó là màu alexandrite, do crom); thay bằng "lục và vàng, yếu" trên một cabochon lục nâu (G&G Lab Notes 58(4) 2022). Chữ "two shades of yellow", "different shades of pink/yellow" của IGS không coi là màu trục rõ ràng. Musgravite, orthoclase, taaffeite, thach-anh-hong, thach-anh-vang giữ "Không tách được" vì không có nguồn ghi màu từng trục. Ý Chelsea mới của jadeite (dolomit chứa fuchsit hoá đỏ) viết thành câu thứ hai, không có chữ "hiện", để `chelseaTuBai` không đọc thành jadeite hoá đỏ. Câu bao thể garnet đỏ ở rhodolite chuyển vào ý độ trong của "Đánh giá chất lượng".
  - NC-23: thêm 3 thuật ngữ `da-phien` (BGS RCS, geology.com, NPS), `da-tram-tich` (NPS Sedimentary Rocks), `chiet-suat-beta` (Gemology Project, Refractometer). Không gắn `da-phien` cho "đá phiến sét" (shale) và "đá phiến mica" (đã có `da-phien-mica`); trong "đá phiến lục", "đá phiến talc" chỉ bọc chữ "đá phiến". `da-tram-tich` chỉ gắn cụm "đá trầm tích". `chiet-suat-beta` gắn chữ nβ trong bảng chiết suất thân bài, trường `chietSuatBeta` không đổi. Hai bài nhóm `amphibole`, `zoisite` nhắc đá phiến nhưng chưa gắn vì `src/content/nhom/` không thuộc vùng file nào của v6.
  - NC-22: `khoi-nhan` đã có chỗ gắn ở `mo/ham-rong-bien-ho` (chuyển lên lần nhắc đầu), thêm 5 chỗ, tổng 6 file. "Khối nhân (nodule)" của mã não, howlite là hạch kết, không phải thể tù, nên không gắn. Thuật ngữ chưa bài nào gắn chỉ còn `anh` (giữ theo v5).
  - v5 NC-23: chốt quy ước `trang`: chỉ ghi trang được dẫn, cho cả sách lẫn bài tạp chí; bài tạp chí dẫn cả bài thì ghi khoảng trang; không ghép kiểu '233–245 (tr. 237)'. Skill và script nói cùng một luật, cảnh báo của script có ví dụ cách viết đúng.
  - Việc 15: hiddenite, kunzite, labradorite được miễn cảnh báo nβ lệch mép qua bảng `MIEN_NBETA_LECH_MEP` trong `scripts/kiem-noi-dung.mjs`, lý do như quyết định v4, không sửa số. Script in một dòng tổng "3 đá được miễn…". Muốn miễn thêm thì thêm vào bảng kèm lý do.
  - Việc 16: kính lúp và kính hiển vi nạp `/phong-kiem-dinh/du-lieu-bao-the-goc.json` (chỉ `baoTheGoc`); bàn phân loại giữ `du-lieu-bao-the.json`. `napBaoTheGoc()` dùng lại bản bổ sung đủ nếu trang đã tải.
  - F10: gắn thay F6, F7 ba chỗ `tu` F8 gửi (demantoid "đá phiến" chlorit, nβ ở kunzite và orthoclase).
- **Đảo ngược:** `sapLai`/`SO_XEP` trong `tim-kiem/index.astro`; `boDau` trong `ChiMucTen.astro`; `khuc-xa-ke.ts`; `MUC_CON`; `MIEN_NBETA_LECH_MEP`; `napBaoTheGoc` trong `nap.ts`; sửa bài trong Keystatic.

### 2026-12-07 — v5: khung trang, Kho, Xưởng, danh sách dài, ảnh (E1–E4) và kiểm (E10)
- **Quyết định:**
  - PD-1: "Tìm kiếm" ra khỏi menu cuộn. Dưới 64rem là nút tìm có biểu tượng, từ 64rem là ô tìm. Ở `/tim-kiem/` nút tìm luôn hiện và sáng. Từ 30rem trở xuống chữ "Ngọc" của logo chỉ ẩn khỏi mắt nhìn (vẫn là tên link). Chân trang vẫn có link Tìm kiếm. E10 thêm: menu căn mục đang xem lại sau `DOMContentLoaded` và `fonts.ready` (trừ khi người đọc đã tự cuộn), vì lúc script inline chạy nút tìm chưa dựng nên bề rộng menu còn sai.
  - PD-7: khi in, link nội bộ ghép tên miền `ngoc-gem-wiki.vercel.app` viết cứng trong CSS của `Base.astro`. Đổi tên miền thì sửa dòng đó.
  - PD-3: trong lưới Kho, mũi tên chỉ dời focus, không đổi khung xem trước. Chỉ phím cách hoặc bấm chuột mới chọn (đúng tiêu chí v5, tránh nạp lại 3D mỗi lần bấm mũi tên). Báo cho trình đọc màn hình bằng một dòng tóm tắt ẩn `#xt-bao` thay vì `aria-live` trên cả khung; lần chọn sẵn lúc nạp trang không báo. Cây thư mục bỏ details/summary, dùng mẫu tree của APG; tắt JS thì mọi nhánh mở (`@media (scripting: none)`); mục thư mục không đặt tabindex sẵn ở HTML để khi tắt JS vẫn Tab tới từng link.
  - 3D-Đ13 (nút): hai nút có `aria-pressed` ("Đèn ngày", "Đèn vàng") ở góc trên phải sân khấu, không dùng một nút đổi nhãn. E10 đổi `Reflect.get` thành import `doiMauTuBai`, `anhLabradorTuBai` và truyền `moTa` (hai màu đọc từ mô tả ngắn trước); Kho truyền thêm cờ `anhLabrador`.
  - PD-2: `du-lieu-bao-the.json` có hai phần: `baoTheGoc` (chỉ đá có câu khác bản đã che) và `deNham` (mục bản gọn bỏ, kèm vị trí i). Bàn phân loại cần đủ mục deNham cho khay mô phỏng và đúng vị trí cho id `deNham:<i>`, nên không dùng được chỉ `{slug: baoTheGoc}` như kế hoạch ghi. Khoảng 13,8 KB gzip so với 122 KB của `du-lieu.json`. Kiểu `'day-du'` vẫn giữ trong `nap.ts` nhưng trang Xưởng không gọi.
  - PD-5: nút "Tắt đèn phòng" (thu-kim-cuong) giữ chữ cố định cùng `aria-pressed`, bỏ đổi chữ "Bật/Tắt" để trình đọc màn hình không đọc ngược nghĩa (xoá một dòng, ngoài phạm vi "chỉ thêm thuộc tính").
  - Quang tính "Không áp dụng" (chuyển từ v4): E10 thêm `quangTinhKhongApDungTuBai` (`bang-kiem-dinh.ts`) và trường `DaGame.quangTinhKhongApDung` (chữ sau dấu ":" hay true). Có ở 7 đá: jasper, mã não, mắt hổ, onyx, ngọc lam, nephrit, jadeit. Kính phân cực ở Xưởng không vẽ chữ thập suy từ hệ tinh thể cho các đá này. Game giữ cách cũ.
  - PD-6: `content-visibility` đặt trên khối chữ cái (`/thuat-ngu/`), danh sách nơi trong từng nước (`/mo/`) và `.sm-luoi` (`/lich-su/`), không đặt trên `details.nuoc`. Chừa 4–8px padding bù lề âm để chứa vẽ không cắt viền focus và viền `:target`.
  - PD-8: thay 2/9 ảnh hẹp (staurolite-song-tinh-kola → File:Staurolite 002.jpg, CC0; smithsonite-hong-tsumeb → File:Smithsonite Tsumeb 21207.jpg, PD). 7 ảnh còn lại giữ nguyên vì trên Commons đã đúng cỡ gốc và không có ảnh thay cùng chủ đề, cùng nơi; demantoid "đuôi ngựa" chờ bản gốc từ chủ dự án. Tiêu chí PD-8 sửa thành "build chỉ còn 7 ảnh đã ghi ở đây"; không phóng to ảnh.
  - PD-4: `scripts/kiem-tuong-phan.mjs` chỉ in, không chặn build. Mọi cặp token chữ đạt ≥ 4,5:1 (thấp nhất `--phu` trên `--nen` 5,59:1). `--ke` trên `--nen` 1,44:1 là đường kẻ trang trí, chỉ để biết. 13/107 màu đá không đạt 4,5:1 với cả chữ trắng lẫn chữ `--muc` (ghi ở Nhận xét v5); chưa đổi màu nhận diện, để đợt sau.
- **Đảo ngược:** CSS và script đầu trang trong `Base.astro`; `NHANH`, `#xt-bao` trong `Kho.astro`; `src/xuong/bo-sung.ts`; danh sách ảnh trong `src/content/thu-vien/`.

### 2026-12-07 — v5: ca trực, Sổ mẫu, 3D, nội dung (E5–E9)
- **Quyết định:**
  - GD-9: `bacCaTruc` chỉ tính `ketQua === 'dung'` (gồm gửi lab đúng); sai nguồn gốc không tính đúng. Ca bỏ dở không tính, không cắt chuỗi. Đã lên bậc 2 thì giữ, không hạ. Ca thử từ bài (`?thu=1`) không áp bậc 2, vẫn là mẫu 1 dễ; chỉ ca trực thường ghi `viTri`. `chonCaTruc` hết lượt thử của một đá mà không đạt doKho thì đổi đá; quá 8 đá mới nhận ca gần nhất. Sửa lỗi cũ: mẫu đầu sau tổng kết bị tính viTri = 6 (ra ca khó), nay là mẫu 1.
  - GD-10: lai lịch ca luyện mỏ theo hình thức mẫu. Đá thô: "Lô đá thô từ bãi đãi ở {mỏ} ({tỉnh})." Đá rời: "Mài từ lô đá thô của bãi đãi ở …". Gắn nhẫn: "Đá trên nhẫn mài từ lô đá thô của bãi đãi ở …". Tỉnh trùng tên mỏ (Đắk Nông, Phú Thọ) thì bỏ ngoặc. Dùng `tinh` theo nguồn, không dùng `tinhNay`. Câu mỏ thay câu lai lịch thường và bỏ cờ đá mẹ. Nhóm "Mỏ Việt Nam" đứng đầu ô Luyện. Link mỏ ở màn kết là link phụ, chỉ hiện khi đúng loài. E10 sửa `catBan` (`cat-du-lieu.ts`) giữ `mo` của đá và danh sách `dl.mo`, nếu không ô Luyện không có nhóm mỏ. Sau khi pyrope thêm Hàm Rồng – Biển Hồ, có 8 mỏ luyện được.
  - Ca tập: thử hết lượt spinel trước, chỉ ra thạch anh khi spinel không dựng được.
  - GD-11: Sổ mẫu theo mỏ chỉ hiện mỏ có ít nhất 1 đá chơi được (hiện đủ 12 khối). Nút "Luyện mỏ này" chỉ ở mỏ có từ 2 đá chơi được trở lên, khớp luật ô Luyện. Đá không thuộc nhóm nào gom vào khối "Ngoài các nhóm trên", không có link. Nhóm chỉ xét `nhom` trực tiếp, không gộp theo `nhomCha`. Ô đá trong khối nhóm/mỏ link tới bài; lưới theo vần vẫn là nút lọc dòng thời gian. Cách xếp lưu trên URL `?xep=nhom|mo`, không dùng localStorage. Dòng "Mỏ Việt Nam" ở `/phong-kiem-dinh/` link tới `/lich-su/?xep=mo#sm-da`.
  - 3D-Đ13: "uNguonSang" làm bằng cách trộn giá trị uniform có sẵn ở phía JS (`uKxgHapThu`, `mauHapThu` của BVH, `attenuationColor`, màu thân), không thêm uniform hay nhánh shader: 0 chương trình mới. Đèn ngày dùng `doiMau.ngay` (lục lam #398274, từ mô tả ngắn), không dùng màu nhận diện #3E7C6B. Hai màu đọc mô tả ngắn trước rồi thân bài (thân bài ghi "lục đến lục lam", luật `mauTuCum` chỉ lấy vế đầu). Câu đổi màu có rào ("một số", "vài", "rất hiếm", "một biến thể", "một loại", "có viên"…) không bật cho cả loài: sapphire, demantoid, axinite, staurolite, petalite, pyrope không có `doiMau`. Đèn vàng Kho 2800 K cân trắng theo 6500 K (xấp xỉ Tanner Helland): quy ước trình bày. `du-lieu.json` chỉ ghi mã hai màu, không ghi câu, để khỏi lộ tên nhóm.
  - 3D-Đ12: thông số hiện tượng bề mặt (`THONG_SO_HT`, `hieu-ung.ts`) là quy ước trình bày: opal λ_ô 560–760 nm, 75% ô có lưới, ngưỡng loé 0,55; labradorite 455–615 nm, lệch về lam theo bài; ánh trăng #a9c8ff (giữ `sheenColor` cũ). Ánh labrador chỉ bật khi bài có cụm "ánh labrador" (chỉ labradorite). Bàn thẩm định chưa truyền cờ này (để v6).
  - 3D-Đ14: nhãn mẫu vật đặt trên tấm lót, trước mẫu (x 0, z 1,22, cỡ 0,84×0,42), không "cạnh khay": khung ngang chỉ thấy tới mép trước tấm lót, hai cánh là chỗ nghỉ của dụng cụ. Nhãn chỉ ghi "Mã ca <số>" và hình thức; không có mã ca (ca tập, đo thử) thì một dòng hình thức. E10 truyền `maCa: ca.hatGiong ?? null` từ `ban-tham-dinh.ts`. Nhãn MeshBasic sáng 0,86 để tương phản chữ không phụ thuộc đèn. Phông là quả cầu tô màu theo đỉnh, dùng chung màu nền cảnh: đỉnh #131a20 (0,45 × #2b3a46), chân trời 0,8 × #2b3a46.
  - 3D-Đ9: bớt draw call bằng đổi vật liệu, chấp nhận khác nhẹ về hình: quai và cần gạt đèn UV thành nhựa xám; vành đĩa phân cực thép sáng; thang góc #efe6cf → #ece4cf (chung vật liệu vạch đĩa); vân phân cực vẽ chung texture tấm lọc; thuỷ tinh lọ chất lỏng `forceSinglePass`. Còn 43 calls ở Vừa (gồm +2 của Đ14), chưa đạt mốc ≤ 40; phần còn lại dời sang đợt sau, ưu tiên `khuc-xa-ke.ts` (9 calls).
  - NC-21: giữ trống `heTinhThe` có chủ ý cho chrysocolla, da-mat-troi, lapis-lazuli, ngoc-trai, san-ho; lý do vật liệu ở `heTinhTheGhiChu`. Không ghi "Vô định hình" vì sai (ngọc trai là aragonit trực thoi, đá mặt trời là fenspat, lapis là đá nhiều khoáng vật). Gợi ý ngoài đợt: thư mục Hệ tinh thể ở Kho thêm mục "Khác / thể tập hợp".
  - NC-25: pyrope thêm `mo: ham-rong-bien-ho` (Kane và cs. 1991), không thêm bao-yen: đá Bảo Yên là pyrope–almandine (G&G 61(4) 2025, chiết suất 1,753–1,758) và đã nằm ở rhodolite.
  - NC-22: "dải màu" nghĩa là khoảng màu thì không gắn `dai-mau`; "tắt sáng" nghĩa là vùng tối khi mài giác thì không gắn `tat-sang` (mục này định nghĩa theo kính phân cực); "thuỷ tinh chì" làm đá giả thì không gắn `lap-thuy-tinh-chi`. Thuật ngữ `anh` (Ánh) không gắn vì chữ quá chung.
  - NC-23: trường `trang` của nguồn tạp chí ghi trang được dẫn, không dùng dạng "(tr. …)" vì `kiem-noi-dung` cảnh báo dạng đó. Skill `viet-bai-da-quy` còn cho phép `'233–245 (tr. 237)'`: cần thống nhất skill với script ở đợt sau. Bỏ "đá phiến", nβ, "đá trầm tích" vì chưa mở được nguồn định nghĩa.
- **Đảo ngược:** `doKhoMinMacDinh`, `bacCaTruc`, `BAC_2` (`ban.ts`, `luu.ts`); `laiLichMo`; `THONG_SO_HT`, `RAO_DOI_MAU`, `NHIET_DO_KHO`; `chuNhanMau`, `PHONG` (`ban-go.ts`); sửa bài trong Keystatic.

### 2026-12-07 — v4: nội dung có nguồn (N1–N5) và kiểm (N6)
- **Quyết định:**
  - nβ chỉ ghi khi số của nguồn khớp khoảng chiết suất của bài. Không ghi: amazonite (HoM Microcline 1,518–1,533), andalusite (HoM 1,636 < 1,637), iolite (HoM 1,532–1,574, giữa khoảng nằm ngoài chiết suất bài). Ngoại lệ: hiddenite, kunzite, labradorite lấy khoảng nβ cả loài theo HoM, lệch nhẹ mép khoảng chiết suất (3 cảnh báo `npm run kiem`), vì giữa khoảng nβ vẫn trong khoảng chiết suất nên `nBetaCa` vẫn hợp lý. Không sửa số cho hết cảnh báo.
  - Tanzanite: `chietSuat` nới thành "1,685–1,707 (thường 1,691–1,700)" để nβ 1,693–1,702 (Gemology Project) nằm trong khoảng. Tán sắc giữ 0,019 (IGS); 0,012 của Gemology Project nghi là đảo số, 0,030 (Schumann) chưa đối chiếu sách nên không ghi. `grep "0,012" tanzanite.mdoc` ra 0 dòng.
  - Quang tính: andalusite "Lưỡng trục âm (Handbook of Mineralogy ghi có mẫu dương), 2V 71–86°"; axinite đưa ý magnesioaxinite có thể dương vào ngoặc; bộ đọc bỏ phần trong ngoặc nên vẫn ra dấu âm. Sapphirine, vesuvianite, iolite, apophyllite, đá mặt trời để trống dấu (nguồn ghi cả hai dấu hoặc bài gồm nhiều khoáng vật).
  - 2V: amazonite giữ 66–103° như HoM Microcline (`phan-cuc.ts` đổi góc > 90° bằng min(v, 180 − v)). Rhodonite lấy HoM 63–87°, không lấy IGS 63–76°. Peridot nβ 1,657–1,673 theo bảng olivine đá quý của IGS, 2V 86° ghi kèm "(đá Mogok, Myanmar)". Tanzanite chưa có 2V (HoM zoisite 0–69°, bộ đọc cần đầu > 0); variscite chưa có (HoM chỉ ghi "Moderate").
  - Thể tập hợp: hàng Quang tính ghi "Không áp dụng: thể tập hợp vi tinh / sợi / hạt" (jasper, mã não, mắt hổ, onyx, ngọc lam, nephrit, jadeit), không ghi "đơn trục dương" để game khỏi hiểu là đơn tinh thể. N6 cho `kiem-noi-dung.mjs` nhận "Không áp dụng" ở hàng này (không cảnh báo); game suy từ hệ tinh thể như khi không có hàng. Đa sắc "Không áp dụng: …" (larimar, nephrit, ngọc lam) không tính vào tiêu chí "lop null ≤ 3" của `bao-cao-thong-so.mjs`; jadeit ghi "Không" theo IGS. Cát khai ở khối đá ghi "Không có ở khối đá".
  - N6 thêm hàng "Quang tính: Đẳng hướng" cho 6 đá lập phương còn thiếu (almandine, hessonite, kim cương, sodalite, spinel, uvarovite), đối chiếu "Optical Class: Isotropic" trong PDF HoM của từng loài; thêm nguồn HoM Diamond, HoM Spinel cho hai bài chưa có.
  - Quang phổ: da-mat-troi ghi "Không đặc trưng" cả ba cột theo câu chung của IGS Sunstone. Opal giữ câu IGS "có viên cho vạch 660 nm và ngưỡng cắt 470 nm" (IGS gọi là "green line", 660 nm thực ra ở vùng đỏ; bài không ghi màu). Fluorite "vùng hấp thụ trên 650 nm" đọc thành dải 650–700 với `denMep`; 700 là mép thị kính Xưởng, không phải số của đá; N6 cho `doc-quang.ts` ghi chữ "trên 650" thay cho "650–700". Số mẫu GIA Gübelin ghi trong `nguon` (goshenite 33001; heliodor 33034, 33043, 33046, 34281, 35274; jeremejevite 34702; labradorite 33096, 33097, 33138, 35197; fluorite 10 mẫu).
  - Đa sắc: phenakite viết hai vế ("Đá không màu: không có; tinh thể màu đậm…") để lớp là có + không. Topaz lấy bảng IGS cho đá lam nhạt; tourmaline lấy HoM Elbaite (hồng / không màu, khớp màu bài). Variscite có hàng Quang tính "Lưỡng trục âm (tinh thể; dạng khối là thể tập hợp)".
  - IGS (gemsociety.org) dùng làm nguồn cho quang phổ "không đặc trưng" và vạch nm như các đợt trước.
  - PD-5: KĐ7 dùng dải thuỷ nhiệt 1,569–1,579 như `ngoc-luc-bao.mdoc`, không dùng 1,566 (Linde, chưa đối chiếu). N6 sửa câu ngọc lục bảo tổng hợp trong `ngoc-luc-bao.mdoc` thành "Loại trợ dung có chiết suất… thấp hơn" cho khớp `deNham` cùng bài.
  - PD-6: trang `/thuat-ngu/<slug>/` không in nguồn; "Cùng nhóm" tối đa 10, xếp theo số bài dùng chung rồi theo tên; "Thử ở Xưởng" chỉ cho 12 thuật ngữ là dụng cụ (`DUNG_CU_CUA_TU`) và có `coTrenMuc`. `data-pagefind-body` chuyển từ trang mục sang từng trang riêng. N6 đổi bộ lọc Pagefind "Loại trang" trong `Base.astro` thành `/^\/thuat-ngu\/([^/]+\/?)?$/`. Tiêu chí `grep -L "Nguồn"` báo nhầm ở `den-natri` (định nghĩa bắt đầu bằng "Nguồn sáng"); kiểm bằng `grep -l "Nguồn tham khảo"` (rỗng).
  - PD-8: lộ trình đặt `## Tập ở Xưởng` trước "Lỗi hay gặp khi tự học" để không cắt chuỗi Giai đoạn 1–3. Bài Phòng lab hiện đại gắn quang phổ và bàn phân loại (hai dụng cụ gần nhất ở Xưởng).
  - Đối chiếu ngẫu nhiên của N6: 31 số, 0 sai (chi tiết ở `docs/kiem-tra/v4-kiem-nguon.md`).
- **Đảo ngược:** dễ, sửa bài trong Keystatic; luật "Không áp dụng" ở `scripts/kiem-noi-dung.mjs` và `scripts/game/bao-cao-thong-so.mjs`.

### 2026-12-07 — v4: ca kiểm định, màn kết, 3D (G1, G2, D1, D2)
- **Quyết định:**
  - GD-3: ba lớp theo `kieu` (giác, kể cả `tinh-the`; cabochon: `cabochon`, `cabochon-van`, `opal`, `mat-meo`, `anh-trang`, `sao`; hữu cơ: `ngoc-trai`), nhưng cabochon và hữu cơ chung nhóm nghi vấn "tròn": chỉ có một đá hữu cơ không mài giác, để riêng thì ngọc trai không có nghi vấn hoặc hễ là nghi vấn thì lộ đáp án. Nhãn nhóm tròn: "Đá rời, mặt tròn nhẵn", "Gắn trên nhẫn, mặt trên lộ", "Gắn trên nhẫn, chấu che mặt trên" (đúng cả ngọc trai không mài). Câu từ chối khúc xạ kế: "Chấu che mặt đá…". N6 nối `tenHinhThucCa` vào thẻ "Hình thức" và `moTa` của `ban-tham-dinh.ts`.
  - GD-2: ca tập dựng nghi vấn theo hạt giống (`boTap`): đáp án, một đá sinh đôi (chiết suất chồng, khác đẳng/dị hướng) và hai đá chiết suất xa, ngoài `deNham`. Trên dữ liệu hiện tại chỉ spinel làm được đáp án ca tập (thạch anh không có đá sinh đôi cùng nhóm hình dáng). Đóng dấu (kể cả sai) là kết luận, ẩn hướng dẫn và kết thúc ca tập; bấm "Loại" sớm thì nhảy qua bước Loại, sự kiện khác không nhảy bước.
  - GD-5: lời khách trùng mẫu trước thì lấy câu kế, không đổi số đo (`rand()` vẫn gọi một lần). N6 truyền `laiLichTruoc: s?.ca.laiLich` khi chọn mẫu kế. Link `?ca=` dựng lại cùng số đo, có thể khác câu bối cảnh; bản lưu có trường `l` để dựng đúng câu. Ca và link `?ca=` trước v4 có thể ra nghi vấn khác (đổi pool nghi vấn); khi đó `caTuLuu` trả null như với dữ liệu đổi.
  - GD-4: neo `#nhan-biet-kiem-dinh` áp cho mọi màn kết có `thu = true` (ca thử, ca tập, làm lại), vì `KetQuaMau` không tách ba chế độ.
  - GD-6: popover "Đẳng hướng và dị hướng" gắn ở tiêu đề cột "Phân cực" của bảng số lúc đo và bảng đối chiếu màn kết; ô trong bảng không bọc lại thuật ngữ. Ô UV hàng Mẫu khi chưa rõ ghi "–".
  - GD-7: link "So ở Xưởng bằng <dụng cụ>" chỉ nằm trong `<details>` "Cách phân biệt" (đóng sẵn), không có ở ca có bước nguồn gốc. Dụng cụ là kênh đầu tiên trên bàn tách được nghi vấn (`kenhTach`, dùng chung với `cauPhanBiet`); nghi vấn là lần đoán sai đầu tiên, không đoán sai thì là nghi vấn bảng chưa tách; không có cặp thì không có link.
  - Mốc v3 cho mục 9 của `mo-phong-ban.mts`: đá làm được đáp án ở vị trí 1–4 là 107/107, vị trí 5 là 78.
  - 3D-Đ8: cờ bán trong chỉ đọc câu nêu khoảng độ trong của chính loài (một đầu đục, một đầu bán trong / khá trong / trong mờ); câu lẻ về một loại riêng không tính. Ra 7 đá. Ngọc lam có cờ nhưng 3D không áp cho `cabochon-van` (vân đục là chính). Chrysoprase chưa bật vì bài không ghi độ trong. BT_CU_LY 0,4, BT_MUC 0,7, BT_XUYEN 0,35, BT_MEP_THAP 0,5, quãng hấp thụ khúc xạ giả ở tâm gấp 1,5 lần: quy ước trình bày. N6 truyền `banTrong` từ `Kho.astro` (qua `banTrongTuBai`) và từ `mauVat` của bàn.
  - 3D-Đ11: dạng thô 'cuoi', 'khoi' hoặc không rõ thì cụm dùng lăng trụ có mũi; cụm co giãn đều, phóng tối đa 1,6 lần; đá mẹ phình ±14%, màu #5c5148–#8b837a. Trên bàn, đá mẹ là cục bám ở đầu +x của mẫu thô, hạt giống riêng `hatSo + 1`. Cờ `ca.daMe` bật theo hai câu lai lịch đá thô (bám đất đỏ, dính đá mẹ), chỉ để vẽ; N6 truyền cờ vào `mauVat`.
  - 3D-Đ9: "chi tiết < 2% hộp bao bàn" lấy mốc vùng làm việc (đường kính tấm lót 3,2, `CO_VUNG_BAN`), không lấy mặt bàn 30×18 (2% ≈ 0,6 làm gần hết bộ phận mất bóng). Dụng cụ nghỉ chỉ gộp mesh đục cùng vật liệu, cùng thuộc tính position/normal/uv, không có onBeforeRender; mesh trong suốt không gộp. `?gop=0` tắt gộp để so số.
  - 3D-Đ10: đèn nhấn ở Thấp thay bằng `envMapIntensity` trên vật liệu riêng của dụng cụ đang dùng, hệ số 1 + 0,6 × phần đèn nhấn (`MT_NHAN`); không đụng vật liệu đá. `vat-lieu.ts` tạo ở Thấp dùng Standard cho nhung, thuỷ tinh; nâng bậc sau đó giữ Standard tới lần dựng cảnh sau.
  - `renderer.ts`: context từng mất thì `huy()` gán hàm rỗng cho `gl.delete*` trên context cũ trước khi dọn, bỏ cảnh báo "object does not belong to this context".
- **Đảo ngược:** `LAI_LICH`, `TEN_HINH_THUC_TRON`, `nhomHinhDang` (`ban.ts`); `BT_*` (`khuc-xa-gia.ts`); `MT_NHAN` (`tap-trung.ts`); `?gop=0`.

### 2026-12-07 — v3: số và nguồn đá quen (C8, C9)
- **Quyết định:**
  - Không mở được Anderson & Payne hay GIA Gem Reference Guide: số nm và phát quang lấy từ (a) phiếu PDF bộ Gübelin của GIA (mục Fluorescence, Absorption Spectrum), (b) trang thông số IGS (gemsociety.org), (c) G&G. Số viên Gübelin ghi trong chữ hàng ("năm viên mẫu của GIA…") để người đọc biết là kết quả trên vài viên.
  - IGS cho số mà phiếu Gübelin không thấy vạch (aquamarine, tanzanite, thạch anh tím, iolite): ghi cả hai, số nm trước, rồi "N viên mẫu của GIA không thấy vạch nào".
  - Thiếu nguồn, chưa ghi: Chelsea của jadeit (nguồn mâu thuẫn, cần Anderson, *Gem Testing*), Chelsea của aquamarine, số nm của kunzite (nguồn chỉ ghi "không đặc trưng"). nβ tanzanite (Gemology Project 1,693–1,702) chưa thêm vì vượt `chietSuat` 1,691–1,700; để v4 NC-16.
  - G&G 49(4), Zhang, Lu, Chen: trang đầu 246 khớp DOI 10.5741/GEMS.49.4.246; tác giả và vạch 437 nm (Fe³⁺) đã đối chiếu trên trang GIA. Trang cuối 251 chưa đối chiếu được (PDF trả 404).
  - Agent kiểm đối chiếu 9 số với nguồn, đều khớp: topaz nα/nβ/nγ (Gemology Project), kim cương 415,5/504 nm, aquamarine 427/456/537 nm, tanzanite 595/528/455 nm, jadeit 437/450/433 nm và phát quang trắng mờ sóng dài, Chelsea hồng ngọc/alexandrite/ngọc lục bảo (IGS), rhodochrosite đơn trục âm, pectolit lưỡng trục dương (HoM).
  - `--thieu` đọc thẳng `src/content`, không đọc `du-lieu.json` (chạy được khi chưa build; `du-lieu.json` không có slug của `deNham.da`). Cặp `deNham` coi là hai chiều khi B ghi lại A bằng slug hoặc bằng `deNham.nhom` chứa A (tính cả `nhomCha`). Cảnh báo một chiều gắn vào dòng `da: B` trong file của A; `--thieu` liệt kê ở đá B.
  - `--thieu` bỏ mục quang học ở đá không có hệ tinh thể; quang tính, đa sắc bỏ qua đá đẳng hướng; nβ, 2V chỉ xét đá lưỡng trục. Chelsea kiểm ở mọi đá (v4 tự lọc theo màu nếu cần). Hàng quang phổ "không có vạch đặc trưng" coi là đã có dữ liệu.
- **Đảo ngược:** dễ, sửa bài trong Keystatic; luật `--thieu` ở `scripts/game/bao-cao-thong-so.mjs`.

### 2026-12-07 — v3: 3D đá thô, bloom, dựng lại sau mất WebGL (C5, C6, C7)
- **Quyết định:**
  - 3D-Đ3, cạnh mục "Mô hình 3D đá thô" (quy ước trình bày, không phải số đo). Vân mặt theo dạng: `soc-ngang` thạch anh, thùng corundum, lập phương, tấm sinh ba, khối nghiêng; `soc-doc` lăng trụ sáu cạnh beryl, tourmaline, bốn phương, trực thoi topaz, lưỡi spodumene/kyanite, mười hai mặt garnet; `tam-giac` bát diện kim cương/spinel và tấm sáu cạnh ruby (chỉ mặt đáy); `mo-cat` cuội; `vo-sot` cục vỡ và dạng lạ.
  - Đầu vỡ (`aVo`) gồm mặt vỡ và dải chuyển tiếp, khoảng 7–19% diện tích; nhám ít nhất 0,6, truyền qua giảm 60%, tối hơn 20%. Bậc Thấp chỉ vẽ một tầng sọc hoặc trigon, `mo-cat`, `vo-sot` về mặt trơn; đổi bậc chỉ đổi uniform. GLSL vá đá thô đặt trong `hinh-tho.ts` để test node đọc được; vá bám hai dòng `totalDiffuse`, `outgoingLight` của three r181 (thiếu thì tự tắt).
  - 3D-Đ6: bloom bậc Cao đổi sang dual-Kawase 3 RT (½, ¼, ⅛), 5 lượt; ngưỡng 1,0, đầu gối mềm 0,15, áp ngưỡng từng mẫu trước trung bình Karis. Karis mức 0,25 (Karis đầy đủ nén chấm loé 2–4 quá mạnh), vẫn nén đom đóm 64 xuống dưới một phần ba. Ba mức cộng dồn trọng số 1 (tổng ≈ 3, gần 5 mức của UnrealBloomPass cũ ở radius 0,4) nên giữ `manh` 0,35, `manhUv` 0,8. Bloom cộng vào ảnh ngay trong OutputPass (vá shader), không thêm pass. HUD đo GPU bằng chuỗi truy vấn nối nhau theo lượt; lượt "hoàn thiện" gồm OutputPass và pass hoàn thiện.
  - 3D-Đ7: không làm `dungLai()` trong `ban/index.ts`. Dựng lại = huỷ cảnh đã mất, dựng cảnh mới bằng `taoCanhBan`, phát lại trạng thái từ UI, chờ `chuanBi()` rồi mới bỏ 2D. Cảnh đã mất giữ ẩn tới lúc trình duyệt trả context. Lần mất thứ ba trong 60 s thì ở hẳn 2D, radio về 2D nhưng không ghi khoá `ban3d-hinh`. Xưởng: sân khấu phát `san-khau-phuc-hoi`, `[ma].astro` dựng lại dụng cụ từ đầu (kể cả dụng cụ có `doiDa`).
  - PD-8: "Luật chơi" và "Tuỳ chọn" mở thành bảng nổi thả xuống, không đẩy bàn; một bảng mỗi lúc, Esc hoặc chạm ra ngoài thì đóng. PD-9: `[data-the-dc]` ẩn bằng CSS khi bóng hướng dẫn hiện; vùng trong của cảnh không đổi để mẫu không nhảy.
- **Đảo ngược:** `VAN_MAT_THEO_DANG` (`dang-tho.ts`), `BLOOM` (`hau-ky-thuan.ts`), `MS_DEM_MAT` (`ban-tham-dinh.ts`, `san-khau.ts`).

### 2026-12-07 — v3: Xưởng cho người mới (C1–C4)
- **Quyết định:**
  - PD-10: trạng thái là dữ liệu riêng của từng dụng cụ, khai bằng `KhaiDo { trangThaiDau, thaoTacDo, daDo }`. Khung ghi Lịch sử khi `daDo` đúng lần đầu cho mỗi đá, sau đó ghi lại khi câu đổi; gom 600 ms; gộp 30 phút như `ghiDoXuong`. `hop-dong.test.ts` vá import trong phạm vi test (thêm `.ts` cho import tương đối không đuôi, thay `import.meta.glob` bằng bảng rỗng) để khỏi sửa `luu.ts`, `nap.ts`.
  - Quy ước "đã đo": cân thuỷ tĩnh = đã bấm Tính; cân carat = đã bấm Ghi; thước kẹp = đủ ba chiều; chất lỏng nặng = đã thả xong; độ cứng = đã vạch ít nhất một lần; máy thử kim cương = đã chạm bút; sổ màu, giác cắt = đã chỉnh núm; kính lúp = đã thao tác; hiển vi = đã chỉnh tay và có một lớp nét. Lưỡng sắc tự ghi các màu đã hiện sau khi xoay kính hay đổi hướng. Phân cực ghi sau khi xoay đủ 360° hoặc đặt quả cầu. Chelsea: đổi đá mà kính lọc vẫn trước mắt tính là đã đo.
  - PD-1, trạng thái lúc mở và "Thử làm sai": quang phổ đèn 45°, khe vừa, nền nhung (sai: nền phản quang); khúc xạ kế đã nhỏ dầu (sai: bỏ dầu); Chelsea kính lọc trước mắt, đèn sợi đốt (sai: đèn huỳnh quang); UV hộp tối, đèn UV tắt (sai: bật đèn phòng); cân thuỷ tĩnh đá đã trên đĩa, số đứng, nhóm "Ghi số" trước "Đá", câu gợi ý "Đá đang nằm trên đĩa. Bấm "Ghi A" trước, rồi thả vào giỏ."
  - PD-3, khúc xạ kế: "Bạn đang thấy" tả ranh giới theo vạch 0,01 ("giữa 1,54 và 1,55", "ngay vạch 1,76"). Sợi chỉ người dùng kéo; Lịch sử chỉ ghi số 3 chữ số khi sợi chỉ nằm trên ranh giới, lệch cho phép 0,002 với đá giác, 0,01 khi đo điểm (quy ước trình bày). Không báo "sợi chỉ nằm trên ranh giới". Nút chọn hàng bài chỉ ghi "Hàng 1/2"; số chiết suất chuyển vào "Bài viết ghi gì".
  - Quang phổ: núm "độ rõ" cũ đổi thành "Khe sáng" theo bề rộng khe (hẹp thì tối, rộng thì nhoè); `doSangKhe`, `doNhoeKhe`, `phoRo` trong `doc-quang.ts` là quy ước trình bày.
  - PD-2: "Bài viết ghi gì" là `<details>` đóng ở cuối bảng núm. Nút đặt nhanh theo số của bài cũng vào khối gập (chiết suất ở giác cắt, màu ở sổ màu); hiển vi chuyển cả danh sách "Hình đang vẽ" (đọc ra tên bao thể). Bút thử kim cương: câu bút điện theo bài nằm trong khối gập theo viên đang chọn, đọc được cả trước khi chạm bút.
  - PD-4: chú giải tải định nghĩa lười từ `du-lieu-thuat-ngu.json` lúc bấm lần đầu, hiện câu đầu định nghĩa như sổ ghi của bàn. Từ chuyên môn nằm trong nhãn nút chọn không bọc được, nên thêm dòng "Từ khó: …" có `chuGiai` ở cuối bảng núm.
  - PD-7: trên di động, trần cao `min(45svh, 100vw)` áp cho vùng nhìn mọi lúc (bật dính không đổi cỡ canvas). Lúc bắt đầu chạm, núm nằm dưới vùng dính thì cuộn một lần cho núm ra dưới.
  - PD-5: 6 đá quen của "Thử theo đá" là kim cương, hồng ngọc, sapphire, ngọc lục bảo, thạch anh tím, ngọc bích jadeit. PD-6: bỏ hẳn nhãn "Bước n" trên thẻ dụng cụ, không đổi thành "Kiểm định n" (số bài đọc như thứ tự làm; trang dụng cụ đã có link "Đọc bài …").
  - PD-11: chưa thẩm định đá nào thì Sổ mẫu hiện một câu + nút "Chơi ca tập", lưới gập trong `<details>`, lần đầu có đá đã thẩm định thì tự mở. Menu: `/lich-su/` sáng "Phòng kiểm định", so theo pathname chuẩn hoá có `/` cuối.
- **Đảo ngược:** dễ: `khaiDo*` trong từng `src/xuong/dung-cu/*.ts`, `CHO_GHI_MS` (`hop-dong.ts`), CSS PD-7 trong `xuong.css`.

### 2026-12-06 — v2: số và nguồn (B9: NC-1…NC-8)
- **Quyết định:**
  - Alexandrite, chrysoberyl-mat-meo: mục "Stone-Sundberg, G&G 49(4) 2013" (trang web GIA tóm tắt, không số trang) thay bằng bài gốc Schmetzer, Bernhardt, Hainschwang, *The Journal of Gemmology* 33(5–6), 2013, trang 131–142 (đã đọc toàn văn, có đủ ý bài dùng). `src/content/nhom/chrysoberyl.mdoc` còn mục cũ, để đợt sau.
  - Hổ phách: mã bài PLoS ONE (e73150) ghi trong tên nguồn, không ghi vào `trang`, vì `NguonSach.astro` in "tr." trước `trang`.
  - Ngọc hồng lựu: `thongSo` chỉ giữ dải GIA (1,714–1,888; 3,47–4,15). Số mở rộng 1,895 (andradite, Stockton & Manson qua The Gemology Project) và 4,32 (almandine tinh khiết, Handbook of Mineralogy) chỉ ở hàng bảng, kèm nguồn riêng.
  - Almandine: ghi cả hai hệ số (Stockton & Manson 1,785–1,830; GIA 1,760–1,820); giữ ranh giới 1,785 almandine/rhodolite.
- **Đảo ngược:** dễ, sửa trong Keystatic.

### 2026-12-06 — v2: 3D ổn định và khung dọc (B7: 3D-Đ1, 3D-Đ2; B8: 3D-Đ4)
- **Quyết định:**
  - Chặn NaN/Inf bằng so bit mũ (`floatBitsToUint(x) & 0x7f800000`), không dùng `isnan`/`isinf`: HLSL của ANGLE (Windows) báo X3577, phép thử `isnan` có thể bị bỏ khi tối ưu. Trần sáng 64 (`TRAN_SANG`) cho mọi lần đọc ảnh cảnh ở hậu kỳ (high-pass bloom, CoC lượt xuống đầu và lượt ghép, pass hoàn thiện).
  - `?debug=nan` đếm bằng RT FloatType (không HalfFloat như `3d.md`): đọc RGBA/FLOAT chắc chắn được khi có `EXT_color_buffer_float`; máy không đọc được thì báo một lần rồi thôi đếm. `?debug=nan-thu` dựng NaN từ bit (`uintBitsToFloat(0x7fc00000u)`), vì 0.0/0.0 trên ANGLE không ra NaN; điểm 1 px thay quad (đo 3 điểm tối).
  - Nguyên nhân chương trình sinh sau `chuanBiCanh`: biên dịch trong cảnh trống; khoá chương trình three r181 gồm số đèn, số bóng kể cả ShaderMaterial. Mọi biên dịch trước đi qua `bienDichTruoc` (đèn của cảnh thật); mesh chỉ đổi sang shader BVH khi biên dịch xong.
  - Khung dọc là tỉ lệ < 0,9: hạ góc ngẩng 6° ngay dưới 0,9, tăng dần tới 10° ở 0,6; chỉ hạ vừa đủ để chân trời bàn về 13,5%, phần thiếu dời ảnh bằng `setViewOffset` (lấy phần lớn hơn của lệch `datVungTrong` và lệch khung dọc, trần 30%).
  - `RONG_CAN` dọc ở toàn bàn 2,75 (ngang giữ 2,4): 2,4 cắt khúc xạ kế và khay lọ khoảng 40%; 3,5 thấy trọn nhưng đá còn khoảng 18% bề ngang. 2,75: mọi dụng cụ thấy ≥ 70% bề ngang hộp bao, đá khoảng 22,5%.
  - Không áp khung dọc cho chất lỏng nặng (cần nhìn ngang thành lọ) và chế độ không lùi máy (kính lúp, ghé mắt). Hộp bao `HOP_DC` trong `bo-cuc.test.ts` đo từ mô hình `dung-cu/*.ts`; đổi mô hình thì đo lại.
- **Đảo ngược:** hằng `KHUNG_DOC`, `RONG_CAN_DOC` (`bo-cuc.ts`), `TRAN_SANG`, `GLSL_LOC_NAN` (`hau-ky-thuan.ts`).

### 2026-12-06 — v2: bàn và Lịch sử (B5: GD-1, 3D-Đ5; B6: GD-8)
- **Quyết định:**
  - GD-1: `.bt-san` từ 48rem có `width: 100%; min-width: 0`, giữ `min-height: 15rem` (không bỏ hẳn, để ở 1024 sân khấu không thấp còn 175px); khi bề rộng đã cố định thì `min-height` không kéo bề rộng.
  - 3D-Đ5: `choGanMan` gọi `dung3D` một lần khi sân khấu cách màn hình ≤ 1 chiều cao, lần chạm/phím đầu ở bất kỳ đâu, hoặc rảnh sau 4 s (`setTimeout` 4000 rồi `requestIdleCallback` hạn 1 s; gọi rIC ngay thì máy thường rảnh dưới 1 s, gần như tải sớm như cũ). Không tự chèn `modulepreload` (tên chunk có mã băm; preload-helper của Vite tự chèn khi `import()` chạy).
  - GD-8: dòng sổ `ca-kiem-dinh` có `ket: 'tra'` bị bỏ `moLai` ở mức dữ liệu, cả lúc đọc lẫn lúc ghi (`boMoLaiTra`), không chỉ ẩn trên giao diện; dữ liệu V15 trong `rieng` giữ nguyên. Dòng trả mẫu chỉ còn nút "Ca mới với đá này".
  - "Đã thẩm định n/m" dùng chung `demThamDinh(choiDuoc)`; `choiDuoc` lấy từ `slugChoiDuoc()` (cùng hàm `coTheLamDapAn` mà `ban.ts` xuất lại) để script trình duyệt không kéo `ban.ts` vào.
  - Sổ mẫu ở `/lich-su/`: trạng thái từng đá "n ca, đúng k" vẫn đếm cả ca trả mẫu; đây là đếm lần chơi, không phải dấu đã thẩm định.
- **Đảo ngược:** dễ: `choGanMan` (`ban-tham-dinh.ts`), `daThamDinh`/`boMoLaiTra` (`luu.ts`).

### 2026-12-06 — v2: lối vào và trang mỏ (B3: PD-5, PD-8; B4: PD-6)
- **Quyết định:**
  - "Ngọc collection" đổi tiêu đề thành "Thẻ giới thiệu tám loại đá (Ngọc collection)", giữ tên loạt fanpage trong ngoặc; slug giữ nguyên.
  - Khu "Học kiểm định" ở `/chu-de/`: hai thẻ link (Xưởng dụng cụ, rồi Phòng kiểm định) thay cho một thẻ hai link, vì `TheLienKet` và schema `lienKet` mỗi mục một đường dẫn. Chip lộ trình nền trắng viền 2px `--muc`, số bài màu `--muc` (vàng chỉ trên nền tối); giữ tên class `.toi`.
  - Trang chủ điện thoại (≤ 48rem): ba nút nhảy tới ba thẻ "Bắt đầu theo nhu cầu", chữ lấy từ `loiVao[].ten` (không thêm trường nhãn ngắn để khỏi đổi schema). Thẻ Học kiểm định: "Xưởng dụng cụ" rồi "Phòng kiểm định" ở cuối, theo thứ tự học.
  - `/mo/`: mỗi nước một `<details>`, chỉ Việt Nam mở sẵn. Chọn một đá thì mở mọi nước có đá đó; về "Tất cả" thì về mặc định (nước người đọc tự mở cũng gập lại). Summary hiện số nơi khớp bộ lọc. Từ 52rem bỏ cột tên nước 12rem, nơi xếp lưới 22rem. 12 mỏ Việt Nam thành danh sách kẻ dòng, hai cột từ 30rem. Tắt JS: các nước khác gập sẵn, lọc CSS vẫn chạy.
- **Đảo ngược:** dễ: `trang-chu.yaml`, `trang-chu-de.yaml` (Keystatic), CSS/script trong `src/pages/mo/index.astro`.

### 2026-12-06 — v2: tìm kiếm và trang bài (B1: PD-1, PD-2; B2: PD-3, PD-4, PD-7, PD-9, PD-10)
- **Quyết định:**
  - `ChiMucTen` dùng `<p hidden data-pagefind-weight="10">` thay cho lớp sr-only: đã thử Pagefind 1.6 vẫn chỉ mục phần tử `hidden`, và trình đọc màn hình không đọc lặp tên bài. Trang mỏ đưa thêm `tinh`, `tinhNay`. Thuật ngữ không gắn trọng số 10 (cả danh sách chung một trang, sẽ lấn bài đá); `tenEn` đã nằm trong h3 của vùng chỉ mục. Trang chủ đề chỉ có `ten` (schema `chuDe` không có `tenEn`).
  - (B10) Khối tên thêm `data-pagefind-meta="ten"`: chỉ trọng số 10 thì "ruby", "emerald" vẫn ra bài chủ đề ở kết quả 1; có trường meta (Pagefind 1.6 chỉ mục và cộng điểm riêng) thì cả "ruby", "emerald", "jade" ra bài đá ở kết quả 1. Không đổi `ranking` của Pagefind UI (thử `termSaturation`, `pageLength`, `termFrequency`, `metaWeights`: không cải thiện thêm).
  - Kết quả con giới hạn 2 bằng `processResult` (Pagefind UI cố định 3, không có tuỳ chọn). Chữ giao diện Pagefind theo chính tả "xoá", ngoặc kép “ ” quanh từ tìm.
  - PD-3: Mục lục ở cột bên dính từ cửa sổ cao 40rem, không phải 56rem: 1280×800 (800px < 56rem) sẽ trượt tiêu chí "cuộn tới Dễ nhầm với vẫn thấy Mục lục". Mục lục ngắn hơn cả cột cũ L18 đã chặn, vẫn giữ `max-height: calc(100dvh - 3rem)` kèm cuộn trong làm lưới an toàn.
  - PD-4: không có JS thì thanh hai nút ẩn, dùng mục lục gập và hộp Thông số mở sẵn như trước. Thanh và nút dính đáy chỉ ở trang đá.
  - PD-9: khối thử (Xưởng + "Thử kiểm định viên này") đặt ở cuối mục "Nhận biết & kiểm định", không ngay dưới bảng đầu.
  - PD-10: chạm nhận theo `pointerType` của `pointerdown` thay cho `matchMedia('(hover: none)')` (một số máy cảm ứng báo có hover). Chạm lần hai vẫn chỉ giữ chú giải; sang trang Thuật ngữ qua link "Xem trong Thuật ngữ" trong hộp.
- **Đảo ngược:** dễ: `ChiMucTen.astro`, `tim-kiem/index.astro`, CSS trong `da/[slug].astro`, `Tu.astro`.

### 2026-12-06 — Hình trong dụng cụ: quy ước của bàn (A9a đợt 2)
- **Quyết định:**
  - Khúc xạ kế: thị kính mở ở toàn thang 1,35 → giới hạn; kéo sợi chỉ, bấm −/+ hay "Đọc vạch bóng" thì chuyển 200 ms sang cửa sổ 0,10, giữ tới khi đổi dụng cụ. Thanh "Hướng đá" 0–180°, phím bước 5°; nút "Xoay đá 45°" và "Xoay kính" tween 300 ms. Cảnh tự đậy nắp khi ghé mắt nên chưa có vạch nhoè.
  - Phân cực: đá tập hợp không có phép thử xoay tấm trên 90° (tỉ số trung bình dễ đọc nhầm thành lưỡng chiết dị thường). Quả cầu hội tụ: hình theo quang tính bài ghi hoặc suy từ hệ tinh thể, họ thạch anh mắt bò; đá đẳng hướng, tập hợp, đục không có hình; không nhãn, không ghi sổ. Thị kính SVG chỉ mở ở 2D hoặc khi GL không vẽ được quả cầu.
- **Đảo ngược:** hằng `KX_*` và `hinhHoiTu` trong `src/game/ban-tham-dinh.ts`.

### 2026-12-06 — Hình trong dụng cụ: dữ liệu đa sắc, quang tính, nβ, kiểu bao thể (A1)
- **Bối cảnh:** `docs/3d/hinh-trong-dung-cu/ke-hoach.md` #1, #2, #5: dữ liệu đọc từ bài làm mất hiện tượng (9 đá đa sắc `lop` null, sapphire/diopside/andalusite thiếu quang tính, đá lưỡng trục không có nβ, dải màu tự nhiên vẽ thành vân cong Verneuil).
- **Quyết định:**
  - Đa sắc (`lopDaSac`): luật cũ giữ nguyên; câu không mở đầu bằng mức độ thì xét từng mệnh đề (";", "."), bỏ tiền tố loại mẫu ("Đá lam:", "Loại crom:"). Mệnh đề mở đầu bằng mức độ (cả khoảng "Yếu đến mạnh tuỳ màu") hoặc nêu hai tên màu nối "và" / "/" / "," → `co`; có thêm mệnh đề "không có / gần như không / phần lớn không" → `['co','khong']` (tuỳ mẫu). Kết quả: `lop` null còn 0/107.
  - Quang tính: không có hàng "Quang tính" thì đọc "đơn trục / lưỡng trục / hai trục" (kèm dấu) ở hàng Lưỡng chiết; không lấy "đẳng hướng" ở hàng này (thường là chữ giải thích trong ngoặc).
  - Trường tuỳ chọn `thongSo.chietSuatBeta` (Keystatic: "Chiết suất nβ"), chỉ điền khi sách nguồn ghi nβ. Chưa điền cho đá nào: không có số nguồn trong bài. `npm run kiem` báo lỗi nếu điền cho đá không lưỡng trục.
  - nβ của mẫu (`nBetaCa`, quy ước trình bày): đặt nβ cùng tỉ lệ trong [nα, nα + lưỡng chiết] của mẫu như giữa khoảng nβ bài ghi nằm trong khoảng chiết suất bài ghi.
  - Bao thể: thêm kiểu `dai-mau-thang`, `la-sen`, `ba-pha`, `hai-pha`, `ong`, `tinh-the-am`, `vanh-sao-tho`; `van-cong` chỉ khi chữ có "cong". "vằn hổ" (thạch anh) vẽ như vân tay. Bọt trong khoang hai/ba pha không vẽ thành bọt rời. Cờ `kim3Huong` khi bài ghi kim "đan chéo", "đan nhau", "ba hướng", "60°" (sapphire, hồng ngọc, almandine); "hai hệ cắt nhau 57–60°" (enstatite) không tính. "kim cương" không còn khớp kiểu kim.
- **Lý do:** Mọi lớp vẫn chỉ từ chữ bài; luật mới chỉ chạy khi luật cũ không xếp được, nên không đổi lớp của 98 đá đã xếp.
- **Phương án bỏ:** sửa chữ 9 bài qua Keystatic (chậm, phải thêm chữ mức độ không có trong nguồn); tự suy nβ từ khoảng chiết suất (bịa số).
- **Đảo ngược:** dễ: `lopDaSacMenh`, `quangTinhTuLuongChiet` (`bang-kiem-dinh.ts`), `kieuBaoThe`/`kim3Huong`/`nBetaCa` (`ban.ts`).

### 2026-12-06 — Thể tập hợp bán trong dưới kính phân cực: "luôn sáng", không bị từ chối (#21)
- **Bối cảnh:** Mã não, ngọc bích nằm chung danh sách "không dùng kính phân cực" với đá đục; bài Kiểm định 3 ghi thể tập hợp vi tinh "luôn sáng" khi xoay, vật đục "giữ tối mà không đẳng hướng". Carnelian, chrysoprase, aventurine (bài ghi "luôn sáng") lại đang được xếp dị hướng theo hệ ba phương, jasper, onyx (bài ghi đục) cũng vậy.
- **Quyết định:** `TAP_HOP_PHAN_CUC` = mã não, carnelian, chrysoprase, aventurine, ngọc bích (nephrite), ngọc bích jadeite: `DaGame.tapHop = true`, `dungCu.phanCuc.tapHop`; vẫn nằm trong `khongDung` (`dangHuong` null, không dùng để loại nghi vấn). Sổ ghi "Phân cực: sáng suốt vòng"; bàn và Xưởng vẽ đá sáng ở mọi góc (hạt Voronoi, shader của A3) thay cho lời từ chối. Jasper, onyx thêm vào nhóm đục.
- **Lý do:** Đúng bài (luôn sáng là kết quả đo, không phải "không đo được"); giữ luật loại nghi vấn chỉ theo đẳng hướng / dị hướng để khỏi thêm lớp thứ ba vào mọi chỗ so `dangHuong`.
- **Phương án bỏ:** thêm `dangHuong: 'tap-hop'` để loại nghi vấn (đụng khúc xạ kế, lưỡng sắc, Xưởng phân loại; để đợt sau nếu cần); giữ từ chối như đá đục (sai bài).
- **Đảo ngược:** dễ: hai hằng đầu `src/game/xuat-du-lieu.ts`.

### 2026-12-06 — Hình trong dụng cụ: quy ước trình bày (không phải số đo, không vào sổ)
- **Bối cảnh:** Kế hoạch `docs/3d/hinh-trong-dung-cu/ke-hoach.md` cần hằng hình ảnh cho kính lưỡng sắc, kính phân cực, kính lúp.
- **Quyết định:**
  - ΔE đích giữa hai ô kính lưỡng sắc (CIE76, ở θ = φ) theo chữ mức độ của bài: rất yếu 5, yếu 8, vừa (rõ, trung bình) 16, mạnh 28, rất mạnh 40; khoảng "X đến Y" nội suy theo cường độ chữ. Hai màu bài ghi đã gần hơn đích thì giữ nguyên, không đẩy xa hơn bài; bài không ghi mức độ thì giữ tương phản đầy đủ. Thay `tuongPhanDaSac` = 0,4 + 0,6 × cường độ.
  - `HE_SANG_ADR` ≈ 3,5: hệ số sáng của vệt căng (ADR) trên đá đẳng hướng, để phép thử song song / bắt chéo cho tỉ số ≥ 3 ở đá căng, ≤ 1,5 ở hồng ngọc.
  - Kính phân cực: một điều kiện ghi sổ cho mọi đá: đã xoay đủ 360° (bài Kiểm định 3: "xoay đá chậm một vòng 360°"). Không còn điều kiện riêng "qua góc tắt 2 lần" cho đá dị hướng, nên chữ tiến độ, tiếng tick, vạch loé giống nhau ở mọi đá.
  - Độ tách nhân đôi cạnh giác (kính lúp): chỉnh hệ số để ở phóng 2,5× bậc Cao zircon tách khoảng 3–4 px, peridot khoảng 2 px; lưỡng chiết ≤ 0,01 cho dưới 0,5 px (coi như không thấy); độ tách × |sin(góc trục c, hướng nhìn)|. Chỉ đá bài ghi nhân đôi (quyết định 4).
- **Lý do:** Mức yếu / rõ / mạnh là độ khác màu mắt thấy, nên định theo ΔE thay vì nhân hệ số vào hai mã màu từ điển (zircon "yếu" đang chênh hơn hồng ngọc "mạnh"). Điều kiện 360° chung để màn hình không lộ đáp án.
- **Phương án bỏ:** ΔE2000 (sát cảm nhận hơn, dài hơn; đổi sau nếu cần); giữ điều kiện "2 lần tắt" (lộ dị hướng).
- **Đảo ngược:** hằng nằm ở `src/3d/hieu-ung/cong-thuc.ts` (ΔE, độ tách), `src/3d/da/phan-cuc-da.ts` (`HE_SANG_ADR`), `src/game/ban-tham-dinh.ts` (360°).

### 2026-12-06 — Mô hình 3D đá thô theo dạng tinh thể
- **Bối cảnh:** Chủ dự án: hình 3D đa số là giác kim cương, cần thêm mô hình mẫu vật đá thô chưa chế tác để xem. Trước đây mọi đá thô dùng chung một khối gồ ghề.
- **Quyết định:** 15 dạng thô (`src/3d/da/hinh-tho.ts`, bảng loài `dang-tho.ts`): lăng trụ sáu cạnh (beryl), lăng trụ có mũi (thạch anh tím, vàng, khói, ametrine), thùng sáu cạnh (sapphire), tấm sáu cạnh (hồng ngọc, benitoite), bát diện (kim cương, spinel), mười hai mặt thoi (garnet), lập phương (fluorite, pyrite), lăng trụ ba cạnh bo tròn (tourmaline), lăng trụ vuông hai đầu chóp (zircon...), lăng trụ thoi đầu vát (topaz, tanzanite), tấm sinh ba (chrysoberyl), lăng trụ dẹt (kyanite, spodumene), khối nghiêng (feldspar), cuội mòn (ngọc bích, peridot, opal, hổ phách), cục vỡ (đá khối vi tinh thể). Không có trong bảng thì theo nhóm, rồi hệ tinh thể. Xem ở Kho: nút "Đá thô" trong khung xem trước, ghi "Minh hoạ dạng thô: …". Ca kiểm định đá thô cũng dùng hình này. Mặt tinh thể bóng (roughness 0,14), cuội mờ vừa, cục vỡ mờ.
- **Lý do:** Dạng tinh thể giúp người mới nhận ra đá ngoài tự nhiên và liên hệ với hệ tinh thể trong bài. Đây là quy ước trình bày (dạng quen gặp), không phải số đo, nên không cần nguồn từng số; ghi "Minh hoạ" ở giao diện.
- **Phương án bỏ:** Mô hình tải ngoài (glTF): nặng, vướng bản quyền. Cụm tinh thể nhiều trụ: nhiều draw call, để sau nếu cần.
- **Đảo ngược:** Xoá `dangTho` khỏi `mauVat` và nút `san-tho` trong `Kho.astro`; `khoiDa` tự quay về khối cũ.

### 2026-12-06 — Đợt hiệu ứng 3D: quy ước trình bày (quyết định 8) và sửa khi ghép
- **Bối cảnh:** Các vai A2–A9 đặt hằng hình ảnh không có trong bài; bước kiểm cuối tìm thêm vài chỗ lệch giữa các vai.
- **Quy ước trình bày (không phải số đo, không vào sổ):** δ phân cực dị hướng π/2, ADR 0,64, ADR yếu 0,4; 3D: δ mỗi điểm = δ × (0,5–1,5), `DELTA_ADR` 0,9 chỉ khi mẫu thiếu δ, `HE_SANG_PC` 1,7, `BU_PHOI_MAX` 2; ngưỡng phép thử 90° (tỉ số 3 / 1,5, mức 0,8 "chỗ sáng nhất"); quán tính xoay τ 0,16 s; độ tương phản đa sắc `tuongPhanDaSac` = 0,4 + 0,6 × cường độ chữ (`hieu-ung/cong-thuc.ts`); nhân đôi `HE_SO_NHAN_DOI` 1,5 (bao thể và tia BVH); bán kính nhoè bao thể 1,2% chiều cao khung (≥ 6 px), đèn bút `HUONG_DEN_BUT`/`CUONG_VET_SANG`; `IOR_VE_KHI_THIEU` khi bài thiếu chiết suất (chỉ để vẽ); `MAU_LONG_MINH_HOA`, `MUC_KHUC_XA_MINH_HOA` 1,5 (quyết định 9); mặt khum, gợn, bọt (`KHUM`, `GON`, `BOT`); nhịp ống đèn UV (`NHIP_DEN_UV`), `DEN_UV` (SpotLight 25°, penumbra 0,8), đá sáng 95% lúc 450 ms; `KHUNG_KINH`, `COC`, `PHAN_CHIEU`, `DEN_NHAN` (4500 K); bề rộng vạch chất lỏng 0,02 trên khúc xạ kế; máy quay kính phân cực, khe kính lưỡng sắc 5 mm, nhịp kính lúp (`LUP_MO`), `GHE_MAT`; điểm sáng môi trường `DIEM_SANG`, `LUA_BAO_HOA`; điểm nét CoC: mỗi 14 nấc núm ≈ 0,12 đơn vị khối.
- **Sửa khi ghép:**
  - Mặt cắt khúc xạ kế (`matCatKhucXa`) đảo lại theo bài Kiểm định 2 ("vùng tối phía trên và vùng sáng phía dưới"): dưới chiết suất đá tối, trên sáng; đá vượt thang tối tới vạch chất lỏng. SVG và thị kính GL cùng hàm nên cùng đổi.
  - Nhân đôi nhận cả chữ "hiện đôi" (bài zircon ghi "cạnh giác… hiện đôi" kèm liên kết thuật ngữ nhân đôi); câu phủ định vẫn loại; mục `deNham` không đọc.
  - Ba màu đa sắc: bài liệt kê ba màu trục ở hàng "Đa sắc" (dumortierite, hiddenite, malachite, rhodonite, sinhalite) coi như bài ghi ba màu; không bịa màu.
- **Lý do:** Giữ khớp 2D/3D bằng một hàm và không lấy số ngoài bài.
- **Đảo ngược:** hằng nằm ở file ghi trong ngoặc; đổi một chỗ.

### 2026-12-04 — Chủ dự án đổi hướng sau V15: bỏ V16, làm Xưởng dụng cụ, bài lab đầy đủ, một lịch sử
- **Chủ dự án quyết:**
  - Bỏ trò so màu alexandrite.
  - Bỏ V16 "Tự suy luận, tự cân đo".
  - Không làm "chạy lại ca sai": ôn tập hiện có đã đủ.
  - Không tạo thêm quiz ở bất cứ đâu.
  - Mọi dụng cụ phòng lab mang ra ngoài cho người dùng tự chơi, thực hành.
  - Bài Lab kiểm định, Phân loại, Phân cấp phải đầy đủ.
  - Một lịch sử duy nhất cho mọi trò và ca đã làm, không tách theo chế độ.
  - Làm thẳng trên main.
- **AI quyết theo đó:**
  - Phần A (căn cứ, sổ đối chiếu) và B (ôn ngắt quãng) của `docs/game/v16-dac-ta.md` bỏ hẳn.
  - Phần C (kính quang phổ, cân thuỷ tĩnh) không bỏ: hai dụng cụ này đưa vào danh mục dụng cụ của Xưởng.
  - Ba chế độ quiz cũ (Thật hay giả, Ôn thuật ngữ, Đá này từ đâu) giữ như hiện có, không mở rộng. Lịch sử chung có ghi lượt chơi của chúng.
  - Câu đố bao thể gộp vào dụng cụ kính hiển vi của Xưởng, không làm thành trò riêng.
- **Lý do:** chủ dự án thấy ôn tập đã đủ và muốn người học tự thao tác dụng cụ; quiz không nâng được hiểu biết.

### 2026-12-04 — Đợt hiệu ứng 3D: chín quyết định gộp (kế hoạch `docs/phien-ban/hieu-ung-3d-ke-hoach.md` mục 2)
- **Bối cảnh:** Gộp 8 báo cáo nghiên cứu (kính lúp, khúc xạ kế, phân cực, lưỡng sắc, chất lỏng nặng, UV, vật liệu đá, bàn và hậu kỳ) thành một đợt; các báo cáo đề xuất trùng hoặc trái nhau.
- **Quyết định:**
  1. Bậc Vừa bỏ composer: canvas `antialias`, vignette và dither bằng CSS hay vật liệu nền, bloom thay bằng sprite quầng. Hiệu ứng cần composer (độ sâu trường ảnh, bloom chùm sáng, pass khung kính) chỉ ở bậc Cao.
  2. Không dùng BokehPass. Độ sâu trường ảnh ở Cao là pass CoC tự viết đọc `DepthTexture` của composer.
  3. Mở lại D-7: tấm phân cực phía trên xoay được (dạy phép thử ADR của bài Kiểm định 3). Mặc định vẫn bắt chéo, có nấc khoá 0°/90°.
  4. Nhân đôi ảnh: chỉ khi bài có số lưỡng chiết > 0 **và** chữ "nhân đôi"/"doubling" nói về chính đá đó (bỏ câu phủ định, bỏ mục `deNham`). Không tự đặt ngưỡng lưỡng chiết.
  5. Quang tính đọc từ hàng "Quang tính" của bài; thiếu thì suy đơn / lưỡng trục / đẳng hướng từ hệ tinh thể, không đoán dấu. Một hàm `quangTinhCua(da)` (`src/game/kiem-dinh.ts`) cho khúc xạ kế, phân cực, lưỡng sắc.
  6. Một chủ emissive: chỉ `src/3d/hieu-ung/index.ts` ghi emissive.
  7. Một chủ vật liệu đá: mọi vá shader đá ở `src/3d/da/vat-lieu-da.ts`, một `customProgramCacheKey`, uniform khai báo sẵn.
  8. Quy ước trình bày (không phải số đo, không ghi vào sổ): chữ → cường độ "rất mạnh 1 / mạnh 0,8 / vừa 0,55 / yếu 0,3 / rất yếu 0,18" ("rõ", "trung bình" như vừa; "mờ" như yếu; "X đến Y" lấy trung bình); "mạnh hơn dưới sóng X" → sóng kia × 0,6; từ điển tên màu → sRGB cho đa sắc; δ phân cực, quang sai kính lúp, vị trí ba lớp bao thể.
  9. Chất lỏng nặng: chiết suất, màu, độ nhớt chưa có trong bài. Tới khi bảng của `kiem-dinh-4-ty-trong` có cột "Chiết suất" kèm nguồn: khúc xạ một mức chung ghi "minh hoạ", màu chất lỏng gần không màu, không làm hiệu ứng "đá tan biến".
- **Lý do:** Giữ khung hình ở bậc Vừa (điện thoại), một chủ cho mỗi tài nguyên dùng chung để khỏi đè nhau và biên dịch lại shader, và không lấy số không có trong bài.
- **Phương án bỏ:** bloom nửa độ phân giải ở Vừa (tốn một RT); ngưỡng lưỡng chiết 0,01 cho nhân đôi (số tự đặt); đoán dấu quang tính theo hệ tinh thể (sai cho nhiều đá).
- **Đảo ngược:** theo từng mục; dữ liệu ở `src/game/bang-kiem-dinh.ts`, `mau-da-sac.ts`, `xuat-du-lieu.ts`.

### 2026-12-04 — Đợt hiệu ứng 3D: dữ liệu suy từ chữ bài, không thêm trường Keystatic
- **Bối cảnh:** Kế hoạch nêu trường `quangTinh` và `phanCucDiThuong` (kèm `nguon`) cho schema. Khảo sát 107 bài: 62 bài đã có hàng "Quang tính"; 9 đá đẳng hướng đã ghi "lưỡng chiết / tắt sáng dị thường (bất thường)" trong mục "Nhận biết & kiểm định" (không chỉ sphalerite như kế hoạch ước).
- **Quyết định:** Không thêm trường vào `keystatic.config.ts` / `content.config.ts`. `xuat-du-lieu.ts` suy lúc build và đưa vào `du-lieu.json` (thêm trường, `PHIEN_BAN` giữ 2): `quangTinh`, `nhanDoi`, `phanCucDiThuong` (chỉ đá `dangHuong` đẳng hướng), `kiemDinh.daSacMau`, `kiemDinh.lanQuang`, `dungCu.khucXaKe.chatLongTiepXuc` (đọc "1,79 hoặc 1,81" ở bài Kiểm định 2), `chatLong[].chietSuat` (cột "Chiết suất" nếu bài thêm). Lân quang chỉ lấy câu không rào đón ("đôi khi", "có thể", "một số", "có viên"): hiện có sodalite, tugtupite. Đa sắc không tách được ≥ 2 màu (10/46 đá, vd. iolite "Ba màu, rất mạnh" không nêu màu) thì vẽ màu thân ± độ sáng, ghi "bài không ghi màu". `npm run kiem` cảnh báo (không chặn) khi hàng Quang tính không đọc được hay trái hệ tinh thể.
- **Lý do:** Bài đã là nguồn có trích dẫn; thêm trường bắt designer gõ lại cùng điều đó ở hai chỗ và dễ lệch. Suy từ chữ thì sửa bài là game đổi theo.
- **Phương án bỏ:** trường Keystatic `phanCucDiThuong` + `nguon` (trùng bài); lấy cả lân quang có rào đón (mẫu bất kỳ sẽ sáng điều bài chỉ nói "đôi khi").
- **Đảo ngược:** dễ: thêm trường vào hai file schema rồi ưu tiên trường đó trong `xuat-du-lieu.ts`.

### 2026-12-04 — Đợt hiệu ứng 3D: chưa thêm chiết suất chất lỏng nặng vào bài
- **Bối cảnh:** Kế hoạch mục 3.7 muốn thêm chiết suất, màu chất lỏng (CRC Handbook) vào bài `kiem-dinh-4-ty-trong`.
- **Quyết định:** Đợt 0 chỉ làm phần đọc (cột "Chiết suất" của bảng "Cách 2" → `chatLong[].chietSuat`). Chưa ghi số vào bài vì chưa tra được bản CRC có số trang; tới lúc đó áp quyết định 9 ("minh hoạ").
- **Lý do:** Không ghi số ngọc học / hoá học khi chưa đối chiếu nguồn (`CLAUDE.md`).
- **Đảo ngược:** thêm cột "Chiết suất" kèm `nguon` vào bảng; game tự đọc.


### 2026-12-04 — V15: sổ không ghi dòng "chưa ghi" khi bài không có dữ liệu (UV, khúc xạ kế)
- **Bối cảnh:** Đặc tả `v15-chot.md` mục 1.2 có dòng `Khúc xạ kế: bài chưa ghi` và `UV dài: chưa rõ`. Bảng số tham chiếu cũng để ô trống cho đá bài không ghi, nên dòng sổ "chưa ghi" cho biết ngay đáp án là đá có ô trống.
- **Quyết định:** Bài không có số chiết suất thì khúc xạ kế không ghi dòng nào. Một sóng UV không xếp được trơ / phát quang (`lopTheoSong` trả null) thì sóng đó không ghi dòng nào. Lưỡng chiết vượt thang cũng không ghi. Sửa hai dòng trong bảng của `v15-chot.md`.
- **Lý do:** Sổ không được lộ đáp án (trụ cột "suy luận không đoán mò"); im lặng giống nhau cho mọi đá không có dữ liệu.
- **Phương án bỏ:** Giữ dòng "chưa ghi" như V14 (lộ đáp án qua bảng số); bịa "trơ" cho đá không có dữ liệu (sai bài).
- **Đảo ngược:** dễ: `cauSoNgan` trong `src/game/ban.ts`.

### 2026-12-04 — V15: kết quả trong lịch sử: `tra` là sai hai lần, sai nguồn gốc là `sai`
- **Bối cảnh:** Lịch sử kiểm định cần ba kết quả cho Sổ mẫu (lọc theo kết quả) và cho trọng số chọn đá.
- **Quyết định:** `dung` = gọi đúng tên (kể cả con dấu gửi lab đúng); `sai` = đúng loài, sai nguồn gốc (giữ điểm loài, mất +30, chuỗi đúng không về 0); `tra` = chọn sai hai lần, trả mẫu (cùng chữ với con dấu "Trả mẫu"). Sổ mẫu lọc "Đúng / Sai nguồn gốc / Trả mẫu / Chưa thẩm định".
- **Lý do:** Sai nguồn gốc vẫn là nhận ra loài (review B-14: bước nguồn gốc bớt khắt khe); trả mẫu là thất bại thật.
- **Phương án bỏ:** Gộp `sai` và `tra` (mất phân biệt nhận ra loài hay không).
- **Đảo ngược:** dễ: `KetQuaLichSu` trong `src/game/luu.ts`, chỗ gọi `ghiMau` trong `ban-tham-dinh.ts`.

### 2026-12-04 — V15: lịch sử kiểm định và mã ca (hạt giống)
- **Bối cảnh:** Sổ mẫu (review B-5) cần biết đá nào đã gặp, kết quả ra sao, và người chơi muốn làm lại đúng một ca.
- **Quyết định:** Mỗi ca sinh từ một hạt giống 32 bit; 2 bit thấp gói hình thức mẫu, bit 2 gói ca khó, nên `?ca=<mã>&da=<slug>` dựng lại đúng ca (cùng nghi vấn, cùng giá trị đo, cùng lời khách) mà không cần nhớ tuỳ chọn. Lịch sử ở localStorage `ngoc-pkd-lich-su` (tối đa 500 dòng, đầy thì cắt nửa cũ): slug, lúc xong, kết quả, số phép đo, tối thiểu, điểm, khách khai, hình thức, nguồn gốc, mã ca. Ca thường và ca làm lại ghi lịch sử; ca tập và đo thử (`?thu=1`) không ghi. Trọng số chọn đáp án: chưa thẩm định 3, lần cuối sai hay trả mẫu 2, đã đúng 1, đúng từ 3 lần 0,5; có trong 5 mẫu gần nhất thì chia 10.
- **Lý do:** Làm lại đúng ca là cách học từ lỗi; ưu tiên đá chưa gặp giúp đi hết 107 đá.
- **Phương án bỏ:** Lưu cả object ca (nặng, vỡ khi đổi dữ liệu); mã ca dạng chuỗi riêng (thừa khi hạt giống đã đủ).
- **Đảo ngược:** dễ: `goiHatGiong`, `taoCaBan` trong `ban.ts`; `ghiMau`, `trongSoChon` trong `luu.ts`.

### 2026-12-04 — V15: nguồn chỉ in ở bài viết
- **Bối cảnh:** Chủ dự án thấy Phòng lab in dòng "Nguồn: …" là thừa chữ.
- **Quyết định:** Nguồn chỉ hiện ở trang đá và trang chủ đề. Game, trang thuật ngữ, so sánh không in danh sách nguồn, chỉ một link tới bài. Bỏ `nguon` khỏi `du-lieu.json` (phiên bản dữ liệu 2); `dungCu.*.nguon` đổi tên thành `bai`. Không đụng `nguon` trong `src/content/`.
- **Lý do:** Bài là nơi kiểm chứng; game chỉ dùng lại số đã có nguồn ở bài, link về bài là đủ.
- **Phương án bỏ:** Giữ nguồn trong `<details>` ở màn kết (vẫn thêm chữ, dữ liệu nặng hơn).
- **Đảo ngược:** dễ: `xuat-du-lieu.ts`, `kiem-dinh.ts` (`PHIEN_BAN`).

### 2026-12-04 — V15: bỏ tự gạch nghi vấn, người chơi tự loại
- **Bối cảnh:** Từ V12, nghi vấn không khớp số đo tự bị gạch. Chủ dự án: game giải hộ thì người chơi không học gì.
- **Quyết định:** Game không gạch, không đánh dấu khớp / không khớp trước khi đóng dấu. Sổ chỉ ghi kết quả đo ngắn (`cauSoNgan`). Thẻ nghi vấn có nút "Chọn" và "Loại" (ghi nháp); bảng số tham chiếu chỉ có cột kênh đã đo, không tô màu. Kết luận hai bước (Chọn, rồi "Đóng dấu: X"). Sai lần đầu chỉ báo "Sai: không phải X. Còn 1 lần.", không gợi ý dụng cụ. Bảng đối chiếu kênh nào loại nghi vấn nào chỉ hiện ở màn kết. Điểm 100 / 40 / 0, ca khó +50, nguồn gốc +30, bỏ thưởng chuỗi; 40 cho lần hai chọn theo mô phỏng (đoán bừa sau một phép đo kỳ vọng dưới 50).
- **Lý do:** Yêu cầu chủ dự án; người chơi tự so số với bảng mới là học đọc số đo.
- **Phương án bỏ:** Giữ gạch tự động (review D-1); thêm chế độ tự gạch tuỳ chọn (review C-2). Cả hai bác vì chủ dự án đã chốt.
- **Đảo ngược:** vừa: lấy lại `lyDoLoai`, `st.gach` của V14 (commit `ccaf0db`).

### 2026-12-04 — V15: gom toàn bộ 3D vào `src/3d/`
- **Bối cảnh:** V14 có `src/game/ban-3d.ts` (1299 dòng, một hàm) và `src/kho/da-3d.ts` viết riêng, hai vòng vẽ khác nhau. Chủ dự án: "gom hết 3D về source dễ quản lý".
- **Quyết định:** Cây `src/3d/`: `hop-dong.ts`, `hieu-nang.ts`, `nen/` (renderer, bậc, môi trường, đèn, hậu kỳ, vật liệu, chữ canvas, bóng, hoạt cảnh), `da/`, `ban/` (kèm `dung-cu/`), `hieu-ung/`, `kho/xem-truoc.ts`. Bàn và Kho dùng chung nền vẽ và viên đá. Cảnh 2D không phải 3D nên ở `src/game/ban-ui/`. Xoá `src/game/ban-3d.ts`, `src/kho/`.
- **Lý do:** Một chỗ sửa vật liệu đá cho cả hai nơi; chia file được theo agent.
- **Phương án bỏ:** Giữ 3D trong `src/game/` (review D-9).
- **Đảo ngược:** khó (nhiều file); không có lý do đảo.

### 2026-12-04 — V15: khúc xạ BVH chỉ ở bậc Cao (trái review)
- **Bối cảnh:** Review A-1/A-2 đề nghị gỡ `three-mesh-bvh` hoặc dời BVH sang bản sau vì nặng và rủi ro.
- **Quyết định:** Giữ khúc xạ BVH (three-mesh-bvh 0.10, MIT) nhưng chỉ cho đá giác trong suốt ở bậc Cao, chế độ thường (không ở phân cực, UV). Import động thành chunk riêng; bậc Vừa, Thấp và Kho dùng MeshPhysical; BVH lỗi thì giữ MeshPhysical.
- **Lý do:** Khúc xạ theo chiết suất là chỗ đá "thật" nhất trên máy bàn; máy yếu không tải gói.
- **Phương án bỏ:** Gỡ gói (mất hình ở máy bàn); BVH cho mọi bậc (điện thoại chậm).
- **Đảo ngược:** dễ: `muonBvh` trong `src/3d/da/vat-lieu-da.ts`.

### 2026-12-04 — V14 sửa sau review: bước nguồn gốc nói đúng điều quan sát được, sổ không lộ đáp án
- **Bối cảnh:** bốn agent review (logic, cảnh 3D, truy cập, ngọc học/thiết kế) thấy bước hai khẳng định quá điều bài viết nói và sổ ở bước loài lộ loài nào có biến thể.
- **Quyết định:**
  - Nhãn "Tự nhiên" đổi thành "Không thấy dấu hiệu tổng hợp hay xử lý" (Kiểm định 7: tin "không phát hiện xử lý" nghĩa là "chưa xử lý" là lỗi hay gặp). Dấu hiệu bài nêu có rào đón ("có thể chứa", "ở phần lớn vật liệu") thì mẫu không dấu vết ra "Chưa đủ căn cứ". Heliodor thêm câu bài "IGS ghi màu bền và không phát hiện được" (chiếu xạ) qua `THEM_KHONG_PHAT_HIEN`, build bỏ câu nếu bài không còn.
  - Đá ghép (doublet, triplet) không chơi ở bước hai (`laDaGhep`): Kiểm định 7 tách đá giả / đã xử lý, bài opal ghi đá ghép "không phải opal nguyên khối". Không thêm kết luận thứ năm "Đá ghép" (để sau nếu muốn).
  - Bỏ khỏi bước hai (`BO_BIEN_THE`, có trích câu): thạch anh tím nhuộm (bài tả đồ giả thạch anh tím), howlite nhuộm (bài ghi nhuộm xanh/đỏ, mẫu vẫn vẽ trắng; "phần lớn" là rào đón), rhodolite nung (màu nâu, hiếm, garnet lấp vết nứt không nêu cách nhận). Mục gộp "Tự nhiên, tổng hợp hay đã xử lý?" (hồng ngọc) không tạo biến thể; câu kính lúp "cần soi kỹ", "ngoài ra còn có…" không làm dấu hiệu. Còn 6 đá có bước hai: aventurine, heliodor, hồng ngọc, ngọc lục bảo, sapphire, tsavorite.
  - Bước loài: sổ và hình chỉ có bao thể tự nhiên; câu chấu che theo hình thức (mọi mẫu gắn chấu che). Bước hai mới hiện dấu vết trên mẫu và phải soi kính lúp lại (dòng "dauVet"). Sổ ghi mô tả trung tính rút từ câu bài ("vân tăng trưởng cong, bọt khí"), câu nguyên văn chỉ ở bảng bước hai và lời giải.
  - Đèn UV: bàn không ghi dòng gộp; mỗi sóng luôn một dòng cùng khuôn ("Dưới UV sóng …: mẫu trơ / mẫu phát quang / chưa đủ để nói…") theo đúng quy tắc loại nghi vấn (`lopTheoSong`). Đá chỉ phát sáng ở sóng bài ghi riêng là phát quang. Thay phần "không có thì ghi dòng gộp như cũ" của mục F3.
  - Biến thể bài ghi "hiếm" ra ít hơn (0,4 lần). Độ khó "giải được với ít nhất N" tính theo phép ghi được thật trên mẫu.
  - Âm thanh giữ tắt mặc định, lệch có chủ đích so với C6/tt4/tt10 của thiết kế gốc: trang là nơi đọc, tiếng bất ngờ khi mở trang làm phiền người đọc; công tắc ở ngay trên bàn. Âm nền (tt6) vẫn treo.
- **Lý do:** trụ cột "không khoa học giả" và "suy luận không đoán mò"; mô phỏng thêm phép đo độ lộ (khuôn dòng sổ không được chỉ thuộc nhóm đáp án có bước hai).
- **Đảo ngược:** `ban.ts` (`TEN_KET_LUAN_NG`, `raoDon`, `moTaDauVet`, `TRONG_SO_HIEM`), `kiem-dinh.ts` (`laDaGhep`), `bang-kiem-dinh.ts` (`BO_BIEN_THE`, `THEM_KHONG_PHAT_HIEN`).

### 2026-12-04 — V14 F1: kết luận nguồn gốc chỉ bằng kính lúp, là bước hai sau khi đúng loài
- **Bối cảnh:** v13 treo việc "tự nhiên / tổng hợp / đã xử lý"; khảo sát 107 bài cho thấy khoảng 20 đá có dấu hiệu nhìn được trên bàn, phần lớn bằng kính lúp.
- **Quyết định:** Bước hai chỉ hỏi khi đáp án có ít nhất một biến thể (đá tổng hợp hoặc đã xử lý, cùng loài) mà **mọi** dấu hiệu bài ghi đều là quan sát kính lúp, không cần lab, không ghi "không phát hiện được". Biến thể có dấu hiệu bằng số (chiết suất, tỷ trọng), đèn UV hay kính phân cực thì chưa đưa vào ca (vì mẫu vẫn đo theo khoảng số của đá tự nhiên, sẽ mâu thuẫn với bài). Dấu hiệu lấy tự động từ `deNham`, `xuLy` và mục `###` tổng hợp/xử lý của Nhận biết, kèm danh sách đối chiếu trong `xuat-du-lieu.ts` (lệch thì ghi `canhBao`). Chấm theo cặp: đúng loài mà sai nguồn gốc thì mẫu không tính (một lần chọn, không đoán lại). Tỷ lệ: đáp án có bước hai thì 50% tự nhiên, 50% chia đều cho các biến thể chơi được.
- **Lý do:** Đúng thiết kế gốc (R4 danh tính là cặp, R7/Q11 trục nguồn gốc giải bằng kính lúp, kênh thứ hai để sau); không bịa số cho đá tổng hợp.
- **Phương án bỏ:** Hỏi nguồn gốc cho mọi đá (khoảng 70 bài không có dữ liệu); dùng số chiết suất/tỷ trọng của đá tổng hợp (phải đổi cách lấy mẫu, rủi ro mâu thuẫn); hỏi cùng lúc với loài (lộ loài nào có biến thể).
- **Đảo ngược:** dễ: `choiDuocBienThe` trong `kiem-dinh.ts`, `XAC_SUAT_TU_NHIEN` trong `ban.ts`.

### 2026-12-04 — V14 F2: con dấu "Chưa đủ căn cứ, gửi phòng lab", lệch có chủ đích khỏi R8
- **Bối cảnh:** Thiết kế gốc (R8/D11) bắt mọi ca phải giải được, không có lựa chọn "không kết luận".
- **Quyết định:** Giữ R8 cho bước loài (vẫn luôn giải được). Con dấu chỉ có ở bước nguồn gốc và chỉ đúng khi tính được là bàn không đủ căn cứ: (a) loài có biến thể bài ghi cần lab (FTIR, phổ, phân tích nguyên tố, ngâm, nam châm, phòng kiểm định) hoặc "không phát hiện được", nên mẫu không thấy dấu vết vẫn không chứng minh được là tự nhiên; (b) mẫu gắn nhẫn chấu che mà dấu hiệu chỉ thấy từ cạnh bên (lớp ghép, quanh lỗ khoan). Sổ ghi luôn nêu lý do (câu trích của bài hoặc "chấu che kín cạnh"), nút chỉ mở sau khi đã soi kính lúp: người chơi chứng minh được là thiếu căn cứ, không đoán.
- **Lý do:** Đúng nghề thật (đá tự nhiên chưa xử lý thường phải có giấy lab); vẫn giữ trụ cột "suy luận không đoán mò" vì đáp án suy ra được từ sổ.
- **Phương án bỏ:** Không làm F2 (bỏ mất bài học "kính lúp có giới hạn"); cho con dấu ở bước loài (phá R8, phải sinh ca không giải được).
- **Đảo ngược:** dễ: `ketLuanNguonGocDung` trong `ban.ts`.

### 2026-12-04 — V14 F3: tách đèn UV sóng dài/sóng ngắn, luôn hiện cả hai nút
- **Bối cảnh:** Chỉ khoảng 13 bài ghi riêng từng sóng; 3 đá (andalusite, benitoite, danburite) có hai sóng khác nhau.
- **Quyết định:** Làm, giá rẻ: sửa lỗi "cực tím" khớp màu "tím", đọc nhãn "Huỳnh quang" và gạch đầu dòng "Phát quang:". Bàn luôn có hai nút sóng (không chỉ hiện khi đáp án có dữ liệu, để khỏi lộ). Đáp án có dữ liệu riêng sóng nào thì sổ ghi dòng sóng đó và không ghi dòng gộp; không có thì ghi dòng gộp như cũ. "Trơ" không kèm sóng áp cho cả hai sóng khi loại nghi vấn; "phát quang" không kèm sóng thì không suy ra từng sóng.
- **Lý do:** Bài viết là nguồn duy nhất; thiết kế gốc coi tách LW/SW là nửa sức mạnh của đèn UV.
- **Phương án bỏ:** Chỉ hiện công tắc khi có dữ liệu (lộ đáp án); bỏ F3 (mất 3 ca quyết định và 13 đá đọc được thêm).
- **Đảo ngược:** dễ: `lopTheoSong` trong `kiem-dinh.ts`.

### 2026-12-04 — V14 F4–F6: âm thanh tắt mặc định, Esc huỷ kéo, từ chối bằng hình
- **Quyết định:** Âm thanh Web Audio tự tổng hợp trong `src/game/am-thanh.ts` (10 tiếng, tắt mặc định, lưu trong localStorage riêng của module), không tiếng nào đổi theo dữ liệu ẩn; tiếng chạm sợi chỉ chỉ phát sau khi bấm đọc đúng; tiếng từ chối và dấu nhẹ không to hơn tiếng dụng cụ (tt5), đoán sai không có tiếng. Esc hoặc chuột phải lúc đang kéo trả góc/nét về lúc bắt đầu, không ghi; mất focus cửa sổ vẫn là kết thúc (giữ giá trị); Esc khi rảnh thì cất dụng cụ. Từ chối: dụng cụ vẫn tiến vào, đá thử áp rồi lùi ra (đá thô bập bênh tắt dần không nảy, chấu chạm kính hở khe sáng, nhẫn dừng ở miệng cốc loé kim loại), kèm dòng chữ; giảm chuyển động thì giữ một khung tĩnh 1 giây.
- **Bỏ:** âm nền tiệm, thanh âm lượng, tiếng gõ đá (không có dữ liệu); phím tắt chữ cái A–F (đụng phím số nghi vấn) nên bỏ chữ cái trên nút.
- **Đảo ngược:** dễ, mỗi việc nằm gọn trong một file.

### 2026-12-04 — V14: chia 4 agent theo file, F7 vào file chủ
- **Quyết định:** LOGIC (`ban.ts`, `kiem-dinh.ts`, `xuat-du-lieu.ts`, `bang-kiem-dinh.ts`), CANH3D (`ban-3d.ts`), GIAODIEN (`ban-tham-dinh.ts/.css`, hai trang astro), AMTHANH (`am-thanh.ts` mới). Hợp đồng API chốt trong đặc tả V14; không agent nào build, kiểm tích hợp làm một lần sau cùng. Không làm `InstancedMesh`/`compileAsync` (lợi nhỏ, rủi ro); có làm vẽ theo yêu cầu, bỏ MSAA khung mặc định, transmission chỉ trên đá, tầng máy nhẹ.
- **Đảo ngược:** dễ.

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

### 2026-12-04 — V15 bước SỬA (sau review ghép)
- **Thứ tự vẽ (chế độ tập trung):** three r181 sắp danh sách trong suốt theo groupOrder trước renderOrder, và Group có renderOrder đặt groupOrder cho con. Nên renderOrder chỉ đặt trên mesh. Thêm `LOP.LOE 4.2`, `LOP.NAP 4.5`, `LOP.KINH 4.7` (`src/3d/hop-dong.ts`). Nắp độ sâu là mesh trực tiếp. Mọi mesh dụng cụ (`luoi`), chất lỏng, thành lọ, gợn, bọt, vệt đỏ, quầng phát quang đều vẽ ở KINH, tức sau nắp: phần nằm sau mẫu bị mặt đá chặn, phần trước mẫu vẫn phủ lên (đúng vật lý, mọi bậc như nhau).
- **Kho:** tắt quầng Sprite sau đá (nền canvas đã có quầng; Sprite hoà màu đục lên đá trong). Kho cũng có nắp độ sâu, bóng tiếp xúc vẽ ở KINH. Kho tạo ngữ cảnh với `tuDieuChinh: false` để không ghi khoá bậc của bàn.
- **Bậc:** một hàm `apBac` đăng ký qua `nc.khiDoiBac`, chạy cả khi renderer tự hạ (vật liệu, BVH, bao thể, dụng cụ, hiệu ứng, tạo lại bộ điều tiết P12). Bộ điều tiết lấy pixelRatio do bên khác đặt làm trần mới (không nâng vượt mức P2 vừa hạ). Lên bậc thì trả pixelRatio của bậc mới.
- **Mở bàn 3D:** giữ hình 2D và chữ "Đang dựng bàn 3D…" tới khi `chuanBi()` xong (hạn 3 s); chỉ lần chuẩn bị đầu hoãn vẽ, mẫu sau vẫn vẽ.
- **Lấy nét 3D:** `datTieuCu(50 + net − netDung)`. Giữ luật ghi kính lúp một lớp (`doNet`) thay vì `lopNet` ba lớp: lớp giữa nét đúng ở netDung, khớp hình; ba lớp là thêm luật, để V16.
- **Phân cực:** độ sáng sin²2θ (Malus), dùng chung `sangPhanCuc` của `src/3d/hieu-ung/cong-thuc.ts` cho cả lớp game lẫn 3D. Loé vạch khắc ('cheo') ở góc tắt, không ở kính lúp.
- **Thị kính được phép che mẫu:** khi nhìn vào thị kính, cái người chơi xem chính là dụng cụ đang dùng. Nút "Rời mắt" cất dụng cụ như Esc.
- **Sổ mẫu, `ketQua`:** `tra` = trả mẫu (sai hai lần, như con dấu và luật chơi); `sai` = đúng loài, sai nguồn gốc (nhãn "Sai nguồn gốc"); `dung` gồm cả gửi lab đúng.
- **Ca làm lại có `?nguon=`:** lưu `nguonEp` vào lịch sử và ca đang chơi, `urlLamLai` thêm lại `&nguon=`.
- **Bài không có số cho dụng cụ:** sổ không ghi dòng ("bài chưa ghi" lộ đáp án qua ô trống), chỉ báo trung tính "Dụng cụ này không cho kết quả với mẫu."
- **Màn kết:** một link (Đọc bài), "Sổ mẫu" chỉ ở tổng kết ca trực và trang chọn chế độ. Giữ dòng rào "căng nội tại" (van-phong-lab.md mục 3).
- **Để V16:** kéo đá vào cốc bằng `ganKeo` (vẫn là nút); thị kính dùng `bienVachBong`. Xoá `src/3d/ban/cu-chi.ts` (không ai dùng, `ganKeo` thay). Giữ `moTaKetQua` vì `scripts/game/bao-cao-thong-so.mjs` còn dùng (không hiện cho người chơi).
