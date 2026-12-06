# Kính lúp 10×: hình nhìn qua kính (nghiên cứu, chưa sửa code)

Ngày 2026-12-06. Chỉ đọc: không sửa `src/`, `scripts/`, `decision.md`.
Phản hồi của chủ dự án: "animation hơi kém, khó nhận biết loại đá".

## 0. Cách xem và một lưu ý quan trọng

- Đã xem bản đang chạy `https://ngoc-gem-wiki.vercel.app/phong-kiem-dinh/ca-kiem-dinh/?dapan=<slug>&thu=1&dc=kinh-lup&bac=cao&nguon=tu-nhien`
  với sapphire, peridot, zircon, ngoc-luc-bao, thach-anh-tim. Mỗi đá: dò núm lấy nét tới "ảnh rõ", phóng 2,5×, xoay
  bằng phím mũi tên (5°/lần) tới cửa sổ "Bắt sáng", rồi chụp màn hình.
- **Bản trên Vercel cũ hơn cây làm việc.** Trên web núm chỉ có **một** dải nét (9 nấc, vd. sapphire 44–52),
  không có nút "Trường sáng". Cây làm việc local (chưa commit) đã có ba lớp theo độ sâu (`lop-bao-the.ts`, `LECH_LOP ±14`),
  đèn bút trường sáng/tối, nhoè theo RT ¼ (`bao-the.ts`), pass CoC (`nen/hau-ky.ts`), nhân đôi bao thể lớp sâu và nhân đôi
  cạnh giác bằng BVH (`da/khuc-xa-bvh.ts`). Phần "hiện trạng" dưới đây = ảnh chụp bản web + đọc code local. Những lỗi
  gốc (mục 1) vẫn còn nguyên trong code local, vì chúng nằm ở chỗ *suy hình từ chữ* và *hình dạng từng kiểu bao thể*,
  không ở phần nhoè/ánh sáng mà đợt local đã làm.

## 1. Chẩn đoán: vì sao khó nhận biết đá

Ảnh chụp (mô tả bằng lời):

| Đá | Thấy gì qua kính (bản web, bậc Cao, đúng nét, đúng cửa sổ) |
|---|---|
| sapphire | Bàn đá lam tối; khi vào cửa sổ, *bật ra cùng lúc* ~36 thanh kem dày như que tăm cắt chéo nhiều hướng, 4 cung tròn trắng mảnh, 2–3 tấm chữ nhật trắng mờ, vài khối tám mặt nâu to. Ra khỏi cửa sổ (lệch > 30°) thì trống trơn, chỉ còn một chấm loé. |
| zircon | (gắn nhẫn) Hai chấu vàng to che hai bên; bên trong **giống hệt sapphire**: thanh kem dày, cung tròn, tấm trắng. Không thấy cạnh giác nhân đôi trong ảnh tĩnh. |
| peridot | Đĩa vàng ô liu; vài tấm chữ nhật trắng đục lớn, ô vuông tối mờ. Không có "lá sen", không thấy cạnh giác đôi. |
| ngọc lục bảo | Đĩa lục sẫm phẳng (gần như không thấy giác); đĩa tròn trắng đặc (bọt), tấm vuông trắng, khối tám mặt tối, chấm li ti. Không có khoang ba pha. |
| thạch anh tím | Khối tím tối, chỉ vài ô vuông tối mờ; hình đá lộn xộn khó đọc. Vặn lệch nét 9 nấc: bao thể tan đi nhưng **cạnh giác vẫn sắc nguyên** (nét chỉ là độ mờ đục của bao thể). |

Nguyên nhân (theo thứ tự ảnh hưởng):

1. **Chữ → hình quá thô** (`src/game/ban.ts` `kieuBaoThe`, dòng ~475). 13 kiểu chung cho mọi đá, dò bằng regex:
   - "dải màu" khớp `van-cong` → sapphire, hồng ngọc, zircon (đá tự nhiên, dải màu **thẳng, góc cạnh**) được vẽ thành **cung cong**,
     đúng là dấu hiệu của corundum Verneuil tổng hợp (bài sapphire dòng 40, hồng ngọc dòng 27). Khi sang bước nguồn gốc,
     `kieuHienThi` gộp bằng `Set` nên đá tổng hợp và đá tự nhiên có cùng hình cung: hình **nói ngược** với bài.
   - "Lá sen" (peridot), "khu vườn", "ba pha", "ống tăng trưởng" (ngọc lục bảo), "vằn hổ", "tinh thể âm" (thạch anh tím),
     "vành sao Thổ" (spinel) không khớp regex nào → mất hẳn đặc điểm nhận dạng.
   - "kim rutil đan chéo" (sapphire) và "tơ" (zircon) cùng ra `kim` → cùng 36 thanh.
2. **Hình dạng từng kiểu không giống thật** (`src/3d/da/bao-the.ts` `taoBaoThe`): kim dài 0,25–0,6 đơn vị khối (≈ 1/4 đường kính đá),
   bán kính tối thiểu 1,5 px nên ở phóng 2,5× thành que; bọt khí là cầu `MeshBasicMaterial` trắng đặc (thật: viền tối dày, tâm sáng);
   vết nứt là `PlaneGeometry` trắng đục (thật: mặt mỏng, chỉ loé khi gặp góc phản xạ, có vân giao thoa); tinh thể là bát diện nâu đều.
3. **Cửa sổ góc bật/tắt cả bộ** (`ban-tham-dinh.ts` `doRo`, `W_DU = 20°`, `W_MO = 10°`, `gocCuaSo` 30–150°): mọi bao thể chỉ hiện
   trong 50° mỗi 180°. Thật thì tinh thể, bọt, lá sen thấy ở mọi góc; chỉ mặt phản xạ (tơ rutil, vết lành, cát khai) mới loé theo góc.
   Người chơi xoay mà không thấy gì rồi bỗng thấy tất cả: cảm giác "animation kém".
4. **Lấy nét không chạm tới đá** (bản web): núm chỉ đổi độ mờ đục của bao thể; cạnh giác, mặt bàn không đổi. Local đã có CoC
   ở bậc Cao, nhưng Vừa/Thấp vẫn vậy.
5. **Nhân đôi khó thấy**: local có hai đường (bao thể lớp sâu lệch, cạnh giác BVH khi đứng yên), nhưng hệ số trình bày nhỏ
   (zircon sâu 0,4 → lệch 0,035 đơn vị ≈ 1,7% đường kính) và cạnh giác đáy gần như không đọc được vì đá nhìn tối (ảnh peridot, lục bảo).

Kết luận: sửa nhoè/đèn không đủ. Phải (a) suy hình **chi tiết hơn từ chính câu chữ bài**, (b) vẽ mỗi kiểu bao thể theo đúng
hình học thật, (c) để bao thể luôn hiện, chỉ phần *phản xạ* mới theo góc, (d) cho nhân đôi cạnh giác thành dấu hiệu nhìn ra được.

## 2. Đề xuất

Quy ước chi phí: **Cao** = WebGL2, BVH, composer; **Vừa** = WebGL không composer; **Thấp** = không RT, ít draw call.
"Draw call" tính thêm so với hiện tại. Mọi tham số hình là *quy ước trình bày* (ghi vào `decision.md` khi làm, theo skill tu-quyet-dinh);
mọi số ngọc học lấy từ `DaGame` (`xuat-du-lieu.ts`: `thongSo.chietSuat`, `kiemDinh.luongChiet`, `nhanDoi`, `kiemDinh.baoThe`).

### Đ1. Bảng từ khoá chi tiết hơn, tách kiểu "tự nhiên" và "tổng hợp"

- **Thật**: dải màu ở corundum tự nhiên thẳng, gặp nhau theo góc lục giác; vân cong và chuỗi bọt cong là dấu hiệu Verneuil
  (bài sapphire dòng 40, hồng ngọc dòng 27; GIA Gem Encyclopedia, mục Sapphire/Ruby, "Synthetics"; Hughes, *Ruby & Sapphire:
  A Gemologist's Guide*, 2017, chương bao thể). Lá sen peridot = đĩa nứt tròn quanh tinh thể cromit (bài peridot dòng 120;
  Gübelin & Koivula, *Photoatlas of Inclusions in Gemstones*, tập 1). Ba pha ngọc lục bảo = khoang răng cưa chứa lỏng, bọt, lập phương muối
  (bài ngọc lục bảo, mục Bao thể).
- **Hiện trạng**: xem mục 1.1.
- **Cách làm**: `src/game/ban.ts`
  - Thêm kiểu vào `KieuBaoThe`: `'dai-mau-thang'`, `'la-sen'`, `'ba-pha'`, `'hai-pha'`, `'ong'` (ống tăng trưởng), `'tinh-the-am'`,
    `'vanh-sao-tho'` (spinel). Giữ tên kiểu cũ cho phần còn lại.
  - Trong `kieuBaoThe(chu, dauVet)`: khi `!dauVet`, "dải màu|vân màu|dải thẳng" → `dai-mau-thang` (không còn vào `van-cong`);
    `van-cong` chỉ khi có chữ "cong". "lá sen" → `la-sen`; "ba pha" → `ba-pha` (ưu tiên trước `bot`, `tinh-the`); "hai pha" → `hai-pha`;
    "ống" → `ong`; "tinh thể âm" → `tinh-the-am`; "sao Thổ" → `vanh-sao-tho`. Regex giữ dạng hiện có (`/u`, `toLocaleLowerCase('vi')`).
  - Hướng kim: "đan chéo|ba hướng|60" → cờ `kim3Huong` (sapphire, hồng ngọc); "song song|mắt mèo" → `kimSongSong` (zircon hiếm).
    Đưa cờ qua `MauVat` (`ban/index.ts`) tới `taoBaoThe` (tham số `quang` hoặc tham số mới `kieuChiTiet`).
  - Sổ (`TEN_BAO_THE`) thêm tên ngắn ("dải màu thẳng", "lá sen", "ba pha"…), vẫn ≤ 14 chữ (luật V15). Không ghi tên đá.
  - `scripts/kiem-noi-dung.mjs`/`bao-cao-thong-so.mjs`: báo đá có hàng bao thể mà không ra kiểu nào (để biết bài nào cần chữ rõ hơn).
- **Chi phí**: 0 ở cả ba bậc (chỉ logic).
- **Kiểm xong**: test node cho `kieuBaoThe`: sapphire ra `dai-mau-thang` + `kim` (3 hướng), **không** `van-cong`; peridot ra `la-sen`;
  ngọc lục bảo ra `ba-pha`; corundum biến thể Verneuil (bước hai) ra `van-cong`. `bao-cao-thong-so.mjs` không còn đá nào có hàng
  bao thể mà rỗng kiểu, trừ khi bài thật sự chỉ ghi "sạch".

### Đ2. Vẽ lại từng kiểu bao thể theo hình thật

Chung cho mọi kiểu (`src/3d/da/bao-the.ts`): toạ độ trong khối như hiện tại; giữ ba lớp độ sâu, `renderOrder`, nhân đôi, trường sáng/tối.
Bỏ `MeshBasicMaterial` trắng đặc cho bọt/nứt, thay bằng vật liệu vá nhỏ (giống `ganVetSang`) có thêm số hạng viền.

| Kiểu | Thật (nguồn) | Vẽ thế nào | Tham số từ dữ liệu |
|---|---|---|---|
| `kim` (tơ rutil) | Kim rất mảnh, ngắn, dày đặc, nằm trong mặt phẳng song song mặt bàn, **ba hướng cách 60°**; dưới đèn bút loé trắng bạc theo góc (Hughes 2017; GIA Gem Encyclopedia, Sapphire) | `InstancedMesh` 1 draw call, 150–300 kim (Cao), 80 (Vừa), 40 (Thấp); dài 0,04–0,12 (≈ 1/10 hiện nay), xếp thành 2–4 *đám* phẳng ở cùng y. Hướng: `kim3Huong` → 0°/60°/120° quanh trục c (trục y khối); không cờ → một hướng ngẫu nhiên mỗi đám. Vệt sáng giữ `ganVetSang` nhưng cửa sổ góc **riêng của kim** (xem Đ3). | `kim3Huong`, `kimSongSong` (Đ1) |
| `dai-mau-thang` | Dải màu song song, thẳng, đổi hướng ở góc 120° (lục giác) (Hughes 2017) | 3–5 dải phẳng (quad dài, mỏng 0,03–0,08) màu `mau` ×0,6, `opacity` 0,25, xếp song song thành nửa lục giác; thấy rõ nhất ở **trường sáng** (đèn sau đá). | `mau` của đá |
| `van-cong` (chỉ tổng hợp) | Vân cong đồng tâm như rãnh đĩa hát, thường kèm bọt tròn/bọt kéo dài (bài sapphire dòng 40) | Giữ `TorusGeometry` nhưng 8–12 cung, khoảng cách đều, dạng dải màu (không phải sợi trắng), đặt chung tâm ngoài đá để cong nhẹ; thêm 3–6 bọt dẹt dọc cung. | — |
| `bot` | Bọt khí tròn: **viền tối dày, tâm sáng** do phản xạ toàn phần ở mép (Gübelin & Koivula, tập 1) | Vẫn cầu, vật liệu vá: `alpha = smoothstep(0.2, 0.7, 1 - |dot(N, V)|)` cho viền tối, tâm cộng sáng nhẹ hướng đèn bút. Trường sáng: viền đen rõ, tâm trong. 1 draw call (`InstancedMesh`). | `ri` (viền dày hơn khi RI đá cao: chênh lệch RI đá–khí lớn) |
| `ba-pha` / `hai-pha` | Khoang răng cưa chứa chất lỏng + bọt khí (+ lập phương muối ở ba pha) (bài ngọc lục bảo) | 3–6 khoang: vỏ dẹt răng cưa (`ExtrudeGeometry` từ đa giác 6–9 đỉnh lởm chởm, viền tối mảnh), bên trong 1 bọt (kiểu `bot`) và với ba pha thêm 1 hộp lập phương sáng nhỏ. | — |
| `ong` | Ống tăng trưởng song song trục c, mảnh, dày như rừng tre (bài ngọc lục bảo) | `InstancedMesh` trụ mảnh song song trục y khối, dài 0,2–0,5. | — |
| `van-tay` (vết lành) | Mặt phẳng cong nhẹ phủ giọt lỏng li ti kiểu vân tay/lông vũ; loé khi gặp góc (Gübelin & Koivula) | Giữ `Points` nhưng uốn trên mặt cong (`PlaneGeometry` 16×16 bẻ hình yên ngựa), chấm xếp theo đường đồng mức (vân tay), mật độ dày ở giữa thưa ra mép. Độ hiện nhân thêm `phanXaMat` (Đ3). | — |
| `vet-nut` | Mặt nứt mỏng, gần như vô hình khi nhìn chính diện, **loé trắng/ánh cầu vồng** khi gặp góc phản xạ (GIA, "Fractures and Feathers") | `PlaneGeometry` → hình viền răng cưa (`ShapeGeometry`), vật liệu cộng sáng, `opacity = baseline 0,08 + phanXaMat`; trường tối thêm ánh giao thoa nhẹ (dùng lại LOE_A/LOE_B nhưng hệ số 0,3). | — |
| `la-sen` | Đĩa nứt tròn phẳng có vân tròn, tâm là tinh thể cromit đen (bài peridot dòng 120) | `CircleGeometry` r 0,08–0,18 với texture vòng đồng tâm vẽ bằng canvas (`chu-canvas`-kiểu, 64 px), tâm 1 bát diện đen; 2–4 đĩa ở các độ sâu khác nhau, nghiêng ngẫu nhiên ≤ 35°. | — |
| `tinh-the` | Tinh thể khoáng vật nhỏ, có cạnh rõ, đôi khi kèm quầng nứt | Giữ bát diện nhưng nhỏ lại (0,015–0,04), `MeshStandard` tối có viền sáng theo đèn bút; tuỳ chữ "quầng nứt" thì thêm đĩa `vet-nut` nhỏ quanh. | — |
| `tinh-the-am` | Hốc rỗng hình tinh thể chủ (thạch anh: lục giác) chứa lỏng/khí | Lăng trụ lục giác nhỏ, viền tối như `bot`. | — |

- **Chi phí**: Cao +4–6 draw call (mỗi kiểu 1 `InstancedMesh`), Vừa như Cao nhưng ít instance, Thấp: tơ 40 kim, bỏ texture lá sen
  (thay bằng đĩa + vòng `RingGeometry`). Không RT mới.
- **Kiểm xong**: chụp 5 đá ở cùng góc, cùng nét, bậc Cao và Thấp; đưa 5 ảnh không tên cho một người chưa xem code: họ phải ghép
  được sapphire↔"tơ ba hướng", peridot↔"lá sen", lục bảo↔"khoang ba pha", và **không** nhầm sapphire với zircon. Kim ≤ 3 px rộng
  ở phóng 2,5× (đo bằng zoom ảnh chụp). Test node: `taoBaoThe` với `kim3Huong` cho ba góc quay đúng 0/60/120°.

### Đ3. Bỏ cửa sổ góc chung, chỉ phần phản xạ theo góc

- **Thật**: soi bằng lúp + đèn bút, tinh thể, bọt, khoang lỏng thấy ở mọi góc; tơ rutil, vết lành, cát khai, vết nứt **loé** khi mặt
  phản xạ hướng ánh đèn về mắt, nên phải nghiêng/xoay đá (GIA, "Darkfield and fiber-optic illumination"; Gübelin & Koivula).
- **Hiện trạng**: `doRo(yaw, gocCuaSo)` × `doNet` → `canh.hienBaoThe(v)` bật/tắt toàn bộ lớp; ảnh sapphire ngoài cửa sổ: trống.
- **Cách làm**:
  - `ban-tham-dinh.ts` `capNhatLup`: `hienBaoThe(net)` (chỉ theo nét). Điều kiện ghi sổ vẫn giữ `doRo` (luật "xoay đủ" để không ghi quá dễ),
    nhưng đổi tiến độ chữ thành không nhắc độ góc ("Đã rõ. Xoay đá" thay "Xoay 95° / 180°" — chữ gọn).
  - `bao-the.ts`: thêm `phanXaMat` cho vật liệu mặt (kim, vet-nut, van-tay, cát khai): trong shader vá, `pow(max(0, dot(reflect(-L, N), V)), 8)` với
    `L = HUONG_DEN_BUT[truong]`. Vì N gắn với vật (xoay đá thì N quay), loé tự đến/đi theo tay người chơi, **mỗi đám một lúc**, không bật cả bộ.
    `gocCuaSo` của ca dùng làm pha ban đầu của pháp tuyến đám tơ (để vẫn có "cửa sổ" thật nhưng do vật lý).
- **Chi phí**: 0 draw call; thêm 1 phép tính mỗi fragment bao thể. Ba bậc như nhau.
- **Kiểm xong**: ở 0°, 45°, 90°, 135° luôn thấy tinh thể/bọt/lá sen (ảnh chụp); tơ rutil loé ở ít nhất 2 trong 4 góc nhưng không loé cả 4;
  điều kiện ghi sổ không đổi (test `doRo` cũ vẫn qua).

### Đ4. Lấy nét đúng nghĩa: độ sâu trường ảnh nông, quét qua từng lớp

- **Thật**: lúp 10× có độ sâu trường ảnh chỉ cỡ vài phần mười mm; muốn xem bao thể ở độ sâu khác phải đưa lúp lại gần/xa, mặt bàn và
  cạnh giác cũng mờ/nét theo (GIA, "How to use a loupe"; GIA Gem Encyclopedia, "Clarity"). Vật ở sâu d trông như ở d/RI (local đã có `doSauBieuKien`).
- **Hiện trạng**: web: một dải nét, đá luôn sắc (ảnh thạch anh tím lệch 9 nấc). Local: ba lớp, CoC chỉ bậc Cao.
- **Cách làm**:
  - Giữ ba lớp (`lop-bao-the.ts`) nhưng **tăng tách lớp** `LECH_LOP` từ ±14 lên ±20 và `NET_DU_LOP` 4 → 3 để mỗi lớp có cảm giác "chạm nét" riêng.
  - Thêm **lớp bề mặt**: núm ở đầu thang (≈ `tamLop(netDung, 0) − 20`) làm nét mặt bàn: vết xước đánh bóng, bụi (chấm `Points` nằm đúng mặt `dinh`),
    cạnh giác trên. Đây là mốc "đã chạm mặt đá" người chơi tự định vị (thật cũng vậy).
  - Bậc Vừa: không có CoC; thay bằng nhoè **riêng viên đá** khi lệch nét: một tham số `uMoDa` trong `vat-lieu-da.ts` hạ độ sắc phản chiếu và cộng
    `roughness` (đã có đường uniform), khỏi RT mới. Bậc Thấp: CSS `filter: blur` của canvas 2D (đã có ở `canh-2d.ts`), áp cả đá.
  - Độ dời biểu kiến theo RI giữ nguyên; thêm **thị sai**: khi rê chuột (như thị kính khúc xạ kế, ≤ 6% đường kính), lớp nông dịch nhiều hơn lớp sâu
    (`ap()` cộng `offset × (1 − y/dinh)`), giúp đọc độ sâu không cần chữ "Nông/Giữa/Sâu". Giảm chuyển động: tắt thị sai.
- **Chi phí**: Cao 0 thêm (CoC sẵn); Vừa 0 RT, 1 uniform; Thấp 0.
- **Kiểm xong**: quét núm 0→100 ở bậc Cao/Vừa: ảnh chụp cho thấy 4 trạng thái khác nhau (mặt bàn nét → lớp nông → giữa → sâu), cạnh giác
  mờ ở hai đầu; ở thạch anh tím (RI 1,544) và zircon (RI cao) các lớp dồn khác nhau (dời biểu kiến). `lop-bao-the.test.ts` cập nhật hằng số.

### Đ5. Nhân đôi cạnh giác thành dấu hiệu nhìn ra được

- **Thật**: đá lưỡng chiết lớn nhìn qua mặt bàn thấy cạnh giác đáy (và bao thể, vết đánh bóng) thành hai đường; peridot 0,035–0,038, zircon cao
  ~0,059 thấy rõ bằng lúp; sapphire 0,008–0,010, thạch anh 0,009 gần như không thấy ở 10×; đá đẳng hướng không bao giờ (bài peridot dòng 25, 27, 107;
  zircon dòng 27; GIA Gem Encyclopedia, Zircon, Peridot). Độ tách tăng theo quãng đường trong đá và giảm khi nhìn dọc trục quang.
- **Hiện trạng**: web: không thấy trong ảnh tĩnh (peridot, zircon). Local: `khuc-xa-bvh.ts` hai tia `ior` và `ior + Δ·1,5`, trọng số 0,5, **chỉ khi đứng yên**, chỉ bậc Cao;
  bao thể lớp sâu có bản sao lệch `HE_SO_NHAN_DOI = 1,5`.
- **Cách làm**:
  - Vẽ **đường cạnh giác đáy** riêng khi soi lúp: `EdgesGeometry` của khối đá (ngưỡng góc 20°), chỉ các cạnh dưới gờ (y < 0), vẽ thành `LineSegments2`
    mảnh màu tối pha `mau` (opacity 0,6) — nhìn qua mặt bàn đã khúc xạ: dịch toạ độ bằng `dichBieuKien` như bao thể. Đá lưỡng chiết (`nhanDoi` và
    `luongChiet`): vẽ **hai bản**, lệch theo `lechNhanDoi(y, dinh, luongChiet)` với hướng lệch vuông góc trục quang chiếu lên mặt nhìn; độ tách = 0 khi trục c
    trùng hướng nhìn (dùng `xoay` quaternion: `|sin(góc giữa trục c và V)|`). Như vậy xoay/nghiêng đá thấy hai đường **tách ra, chập lại**: hiện tượng tự nhận ra, không chữ.
  - Tăng `HE_SO_NHAN_DOI` để zircon tách ≈ 3–4 px ở phóng 2,5× bậc Cao (đo trên màn hình), peridot ≈ 2 px, Δ ≤ 0,01 < 0,5 px (coi như không thấy, đúng thật).
    Ghi là quy ước trình bày (quyết định 8).
  - Không phụ thuộc BVH: chạy cả bậc Vừa và Thấp (1–2 draw call). Bậc Cao giữ thêm hai tia BVH.
  - Chỉ đá bài ghi `nhanDoi`: giữ nguyên luật "không bịa".
- **Chi phí**: Cao/Vừa/Thấp +2 draw call (`LineSegments2` × 2), geometry tính một lần mỗi mẫu.
- **Kiểm xong**: chụp peridot, zircon, spinel ở cùng góc: zircon/peridot thấy hai đường song song ở cạnh đáy, spinel một đường; xoay 90° thì khoảng tách đổi;
  test node cho hàm độ tách (Δ = 0 → 0; zircon > peridot > sapphire; nhìn dọc trục c → 0).

### Đ6. Trường tối / trường sáng rõ khác nhau (local đã có nút)

- **Thật**: trường tối (đèn chiếu ngang qua đá, nền đen): bao thể sáng lên như sao; trường sáng (đèn sau đá): bao thể thành bóng tối, dải màu và vân cong
  thấy rõ nhất (GIA, "Gem microscope lighting techniques").
- **Hiện trạng** (local): `TOI_TRUONG_SANG = 0,2` nhân màu; nền đá không đổi giữa hai trường.
- **Cách làm**: `bao-the.ts` + `vat-lieu-da.ts` khi soi lúp: trường tối hạ phần truyền qua của đá (nền sau đá gần đen, `uTruongToi` 0,15), trường sáng nâng nền thành
  đĩa sáng đều (đèn sau) và để `dai-mau-thang`/`van-cong` hiện mạnh hơn (hệ số 1,6), `bot`/`tinh-the` thành bóng.
- **Chi phí**: 1 uniform, 0 draw call.
- **Kiểm xong**: hai ảnh cùng mẫu sapphire: trường tối thấy tơ loé, dải màu mờ; trường sáng thấy dải màu thẳng rõ, tơ thành sợi tối.

## 3. Thứ tự làm đề xuất

1. Đ1 + Đ3 (chỉ logic, rẻ, sửa lỗi "hình nói ngược bài" và "trống trơn").
2. Đ2 cho `kim`, `bot`, `vet-nut`, `dai-mau-thang`, `la-sen`, `ba-pha` (6 kiểu phủ phần lớn các đá có hàng bao thể).
3. Đ5 (nhân đôi cạnh giác bằng đường, mọi bậc).
4. Đ4, Đ6.

Mỗi bước: kiểm bằng ảnh chụp 5 đá trên bản build (không dùng dev server), test node trong `src/3d/da/*.test.ts`, `node scripts/game/bao-cao-thong-so.mjs`.

## 4. Nguồn tài liệu

- Chính các bài trong repo (đã có nguồn sách): `src/content/da/sapphire.mdoc` (dòng 40, mục Bao thể), `hong-ngoc.mdoc` (dòng 27, 33), `peridot.mdoc`
  (dòng 25, 27, 107, 120), `zircon.mdoc` (dòng 27, 157), `ngoc-luc-bao.mdoc` (mục Bao thể của đá tự nhiên), `thach-anh-tim.mdoc` (mục Bao thể), `spinel.mdoc` (dòng 152).
- GIA Gem Encyclopedia: các trang Sapphire, Ruby, Peridot, Zircon, Emerald (gia.edu).
- E. J. Gübelin, J. I. Koivula, *Photoatlas of Inclusions in Gemstones*, tập 1–3 (ABC Edition / Opinio).
- R. W. Hughes, *Ruby & Sapphire: A Gemologist's Guide* (2017), chương về bao thể và dải màu.
- Chỉ học hiện tượng; không lấy ảnh. Mọi hình vẽ bằng hình học/shader tự làm.
