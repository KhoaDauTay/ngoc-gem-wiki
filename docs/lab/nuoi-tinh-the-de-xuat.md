# Đề xuất: Bàn nuôi tinh thể (phòng lab hoá học)

Soạn 2026-12-22 từ 5 báo cáo nghiên cứu (địa hoá tự nhiên, tổng hợp nhân tạo, trải nghiệm, 3D, nội dung–Keystatic). Chưa có dòng code nào. Đây là bản để chủ dự án chọn hướng.

**Ý của chủ dự án:** người dùng bỏ các chất (và điều kiện) tạo nên một loại đá, nhìn tinh thể lớn lên trong cảnh 3D như Phòng kiểm định.

## 1. Tóm tắt một đoạn

Làm được, và nối rất chặt với phần đã có: viên nuôi xong mang sang kính hiển vi Xưởng hay bàn thẩm định để **soi đúng dấu vết của cách nuôi** (vân cong, bọt khí của Verneuil; vân tay trợ dung; vân chữ V của thuỷ nhiệt). Điểm phải chốt: ví dụ "Al₂O₃ + chút crom → ruby" là **cách làm trong nhà máy (Verneuil)**, không phải cách tự nhiên tạo ruby. Vì vậy bàn tách ngay bước đầu thành hai nhánh **"Trong tự nhiên"** và **"Trong phòng lab"**, để không dạy sai rằng "trộn bột là ra đá".

## 2. Vòng chơi

1. **Chọn nơi:** hai thẻ lớn "Trong tự nhiên" / "Trong phòng lab".
2. **Chọn môi trường hoặc phương pháp:**
   - Tự nhiên: đá hoa biến chất (Lục Yên), pegmatit (Thường Xuân), magma sâu + bazan chở lên (Tây Nguyên), nhiệt dịch/hốc geode, lớp phủ (kim cương).
   - Phòng lab: Verneuil (ngọn lửa), trợ dung (nồi bạch kim), thuỷ nhiệt (nồi hấp), HPHT/CVD (kim cương).
3. **Thêm chất từ kệ:** lọ 3D có nhãn tên Việt + ký hiệu ("Crom (Cr)"). Mỗi lọ ba nấc: không / chút ít / nhiều. Kệ chỉ bày chất mà bài của môi trường đó nhắc tới; 3–4 lọ chính, nút "Chất khác" mở phần còn lại.
4. **Kéo thời gian:** tinh thể lớn theo tay kéo (tua được). Nhiệt độ, áp suất đi kèm môi trường, chỉ in số khi bài có số (vd. ruby Lục Yên 620–670 °C).
5. **Mẫu vật ra lò:** thẻ nhãn bảo tàng: tên đá, màu, tự nhiên hay tổng hợp + phương pháp, dấu vết bên trong, link "Đọc bài …".
6. **Mang đi soi:** "Soi dưới kính hiển vi" (Xưởng) hoặc "Đặt lên bàn thẩm định" (`?dapan=&nguon=tong-hop&thu=1`, không điểm).
7. **Ghi Lịch sử chung** `/lich-su/` với link "Mở lại" = URL chia sẻ (`?noi=&moi-truong=&them=cr1,fe2&t=100`).

## 3. "Trộn sai" mà không thành quiz

Không có đúng/sai, không đá đích, không điểm. Mọi kết quả là "tự nhiên (hay lò) sẽ cho ra thế này", chỉ dùng các ca có nguồn:

| Thay đổi | Kết quả | Có trong bài |
|---|---|---|
| Đá hoa: thêm magie | Ra **spinel** thay ruby | hong-ngoc, spinel-viet-nam |
| Ruby: thêm sắt | Đỏ sậm hơn, phát quang yếu (kiểu ruby bazan) | hong-ngoc |
| Corundum: Fe + Ti thay Cr | **Sapphire lam** | sapphire |
| Spinel: Co | Lam rực (Lục Yên) | spinel-viet-nam |
| Beryl pegmatit: Fe²⁺ / Fe³⁺ / Mn²⁺ / không gì | Aquamarine / heliodor / morganite / goshenite | nhom/beryl |
| Beryl: Cr/V | Ngọc lục bảo, kèm câu "không có mỏ ở Việt Nam, môi trường khác hẳn" | ngoc-luc-bao |
| Thạch anh: Fe + **bức xạ** → nung | Amethyst → citrine | ametrine |
| Garnet: đổi Mg / Fe / Mn / Ca | Pyrope / almandine / spessartine / grossular | các bài garnet |
| Verneuil: thêm TiO₂, ủ | Ruby/sapphire **sao** | cần thêm vào bài (G&G 2017) |
| Thuỷ nhiệt: mầm nghiêng > 35° | Không có vân chữ V | cần thêm vào bài (Schmetzer 1997) |

Hỗn hợp bài chưa ghi: hiện "Bài chưa ghi điều gì xảy ra với hỗn hợp này" + link bài gần nhất. **Không vẽ** đá nứt, đục hay "không kết tinh" khi không chỉ ra được câu trong bài.

## 4. Bố cục (giữ khung Xưởng)

| Vùng | Nội dung |
|---|---|
| A. Nhìn | Sân khấu tối: lò, hốc đá hay ngọn lửa, tinh thể lớn dần. 2D (SVG) có trước, 3D tải lười theo bậc Cao/Vừa/Thấp |
| B. Núm | Thanh thời gian, "Làm lại" |
| C. Vì sao | Sơ đồ: nguyên tố vào chỗ nào trong mạng tinh thể (crom thay nhôm → đỏ) |
| D. Kệ chất | Thay vùng "chọn đá" của Xưởng; điện thoại: dải chip cuộn ngang |
| E. Điều nên thử | Gập, mỗi dòng có nút "Đặt sẵn" (vd. "Thêm magie vào đá hoa") |

Lối vào: trang `/phong-kiem-dinh/nuoi-tinh-the/` (bàn thứ ba cạnh phân loại, phân cấp; không làm dụng cụ thứ 15), nút "Nuôi viên này" trên trang đá có công thức, chip ở Kho, link ở trang mỏ, khối chèn trong bài chủ đề. Chạm lọ rồi chạm bình (kéo thả chỉ là cách phụ), mọi thao tác có nút DOM, phím Tab/Enter/←→, giảm chuyển động thì nhảy thẳng trạng thái cuối.

## 5. Kỹ thuật 3D

- Dùng lại khoảng 60%: renderer theo bậc, `hieu-nang.ts` (biên dịch sẵn), vật liệu đá (đổi màu chỉ đổi uniform), 15 dạng đá thô, bao thể (`van-cong`, `bot`, `tan-du`, `luoi` có sẵn), cốc chất lỏng, bọt instanced, nhãn canvas, cảnh 2D.
- **Tinh thể mọc** bằng giao các mặt phẳng (kinetic Wulff): mặt mọc chậm ở lại, mặt mọc nhanh biến mất, đúng ý "dạng quen do mặt chậm quyết định". Tự viết (≤ 30 mặt, < 0,2 ms), buffer cấp sẵn, không biên dịch lại. Verneuil là khối boule (`LatheGeometry`). Ghi rõ "minh hoạ dạng quen", tốc độ mặt không phải số đo.
- Mới phải làm: lọ hoá chất, chén nung, nồi hấp, ngọn lửa, hạt bột/bọt/tia lửa, dòng rót giả, phát sáng theo nhiệt; bao thể mới: chữ V, gai đầu đinh, tấm mầm, mảnh bạch kim, bao thể kim loại.
- Ngân sách: < 50 draw call bậc Vừa, < 35 bậc Thấp; tắt khúc xạ BVH khi hình đang đổi; chặn NaN như quy ước.
- Thư mục: `src/tong-hop/` (thuần, test node) và `src/3d/tong-hop/`.
- Công sức thô: 6–9 tuần-agent cho ba phương pháp; MVP khoảng 2–3 tuần-agent.

## 6. Dữ liệu (designer soạn được qua Keystatic)

- Collection mới **`congThucNuoi`** (`src/content/cong-thuc-nuoi/<da>--<phuong-phap>.yaml`): đá, môi trường/phương pháp, bài đọc, thành phần (hoá chất + vai trò + lượng ít/vừa/nhiều), chất tạo màu → màu, nhiệt độ/áp suất (khoảng, có thể trống), thời gian (thang chữ), "khi thay đổi" (tình huống → kết quả → đá), dấu hiệu, ô "Đã đối chiếu nguồn", `nguon`. Lab chỉ hiện công thức đã tick.
- Collection mới **`hoaChat`**: tên, công thức, loại, vai trò, màu/dạng hiện trong 3D, cảnh báo, `nguon`.
- `kiem-noi-dung.mjs` kiểm slug, `min ≤ max`, đã tick thì phải có nguồn.

**Độ sẵn sàng của 109 bài đá:** 109 có công thức hoá học, 97 nêu môi trường, 83 nêu chất tạo màu, **chỉ 3 bài có số nhiệt độ/áp suất** (beryl đỏ, peridot, zircon). Thạch anh tím, ứng viên tự nhiên nhất, lại thiếu cả chất tạo màu lẫn môi trường. Phần lớn công việc là **nội dung có nguồn**, không phải code.

## 7. Thứ tự làm đề xuất

1. **Nội dung trước** (chặn mọi thứ khác): bổ sung số liệu có nguồn vào `phuong-phap-tong-hop-da-quy` (Schmetzer 1997, Kane 1983, Nassau 1981, G&G 2017, Palke & Shigley 2024), bảng nhiệt độ/áp suất vào `da-quy-hinh-thanh-the-nao`; viết bài mới "Chất tạo màu", "Tinh thể mọc lên thế nào"; lấp bài thạch anh tím. Thêm ~10 thuật ngữ (mầm tinh thể, quá bão hoà, nồi hấp, chất khoáng hoá, nguyên tố vết…).
2. **MVP:** collection `congThucNuoi`, `hoaChat`; trang bàn với hai nhánh, mỗi nhánh một cách: **đá hoa Lục Yên** (ruby ↔ spinel, thêm sắt) và **Verneuil** (ruby, sapphire lam, ruby sao); bản 2D; ghi Lịch sử, URL chia sẻ, "Soi dưới kính hiển vi".
3. **3D:** sân khấu, lõi hình học mọc tinh thể, ngọn lửa Verneuil, lọ hoá chất.
4. **Mở rộng:** pegmatit beryl (Thường Xuân), thuỷ nhiệt (lục bảo, thạch anh), trợ dung, garnet đổi cation, peridot (thanh Mg↔Fe), thạch anh + bức xạ, kim cương HPHT/CVD.

## 8. Loại hẳn (theo luật đã chốt)

Điểm, sao, huy hiệu, "đã nuôi N/109", mở khoá; câu hỏi "chất nào tạo màu đỏ?", đoán trước khi kéo; thanh trượt nhiệt độ/áp suất tự do ra số bài không có; kết quả tự suy khi bài không ghi; lịch sử riêng; in nguồn trên bàn; giọng "tự làm ở nhà" hay chữ "công thức" theo nghĩa pha chế (ghi lượng gam, trình tự).

Câu cố định trên trang: "Đây là mô phỏng. Trong tự nhiên quá trình này mất hàng nghìn tới hàng triệu năm; trong nhà máy cần lò hàng nghìn độ, nồi áp suất và hoá chất độc, không thể làm ở nhà."

## 9. Bẫy khoa học phải tránh

- Chất tạo màu chỉ ở mức vết, không ngang hàng thành phần chính; cùng crom cho đỏ ở corundum, lục ở beryl.
- Bazan, kimberlit chỉ **chở** đá lên; sapphire miền Nam kết tinh trong magma sâu, kim cương trong lớp phủ.
- Corundum cần môi trường nghèo silic; ruby và spinel chung mỏ nhưng hầu như không chung mẫu.
- Peridot, almandine màu tự thân; thạch anh hồng màu do sợi khoáng; opal màu do cấu trúc: không vẽ như "đá + ion".
- Amethyst, thạch anh khói cần bức xạ; nhiệt độ xử lý (nung, HPHT) không phải điều kiện hình thành.
- Jadeite là khối nhiều tinh thể; ngọc trai là sinh học, không "nuôi bằng hoá chất".
- Đá nuôi là **tổng hợp**, không phải "giả"; cubic zirconia là đá mô phỏng.

## 10. Cần chủ dự án chốt

1. Đồng ý tách hai nhánh **Tự nhiên / Phòng lab** ngay bước đầu?
2. Nhánh tự nhiên có cho "thêm chất" không (trong tự nhiên không ai thêm crom; có thể đổi thành "đá mẹ có gì")?
3. Tên: "Bàn nuôi tinh thể" hay "Lò tinh thể"?
4. Có lưu viên nuôi vào Hồ sơ mẫu vật không?
5. Đồng ý làm **nội dung trước** (bước 1) rồi mới MVP?

## Nguồn ngoài đã đọc

- Giuliani & Groat 2019, G&G 55(4): https://www.gia.edu/gems-gemology/winter-2019-geology-of-corundum-and-emerald-gem-deposits
- Palke & Shigley 2024, "Colored Stones Unearthed: Laboratory Growth", G&G 60(2), 238–251
- Schmetzer và cộng sự 1997, "Characterization of Chinese Hydrothermal Synthetic Emerald", G&G 33(4), 276–291
- Nassau 1981, "Cubic Zirconia: An Update", G&G Spring 1981
- Kane 1983, "The Ramaura Synthetic Ruby", G&G 1983
- G&G Fall 2017, sapphire/ruby sao tổng hợp: https://www.gia.edu/gems-gemology/fall-2017-synthetic-star-sapphires-rubies
- Chỉ đọc tóm tắt, phải kiểm trước khi dùng: Shirey & Shigley 2013 G&G 49(4) (kim cương); Harlow, Sisson, Sorensen, Geologica Acta (jadeite)
- Tham khảo cấu trúc (không chép): Krystall (Bảo tàng ĐH Bergen), Australian Museum "Making Minerals", NetLogo CrystallizationMoving, DoITPOMS (trang "giới hạn của mô phỏng"), Field Day Lab Rock Cycle Simulation
- Hình học mọc tinh thể: https://en.wikipedia.org/wiki/Wulff_construction
