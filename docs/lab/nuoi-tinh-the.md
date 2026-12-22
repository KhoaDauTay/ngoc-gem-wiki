# Bàn nuôi tinh thể: yêu cầu và vòng làm

Đề xuất gốc: `nuoi-tinh-the-de-xuat.md`. File này ghi yêu cầu từng vòng (Req → Imple → Test → Review → Req).

## Chủ dự án chốt (2026-12-22)

1. Tách hai nhánh **Trong tự nhiên** / **Trong phòng lab** để học và theo dõi quá trình hình thành. Có **đồng hồ** để kéo dài (chạy chậm, tua) mà xem sự hình thành.
2. Chỉ xem và thử nghiệm. **Không lưu** đá nuôi ra (không hồ sơ mẫu vật, không dòng Lịch sử). Chọn "sai" ra đá khác thì người chơi học về đá đó, không lưu lại.
3. Quy trình làm: Req → Imple → Test → Review → lặp.

Agent tự quyết (ghi `decision.md`): nhánh tự nhiên gọi kệ là "Trong đá mẹ có" (không ai "thêm" crom ngoài tự nhiên); tên trang "Bàn nuôi tinh thể"; MVP chỉ dùng câu đã có nguồn trong bài, chưa chờ đợt nội dung mới.

## Vòng 1 (MVP 2D)

- Trang `/phong-kiem-dinh/nuoi-tinh-the/`: chọn nhánh (hai thẻ), dưới mỗi nhánh là các môi trường/phương pháp.
- Dữ liệu soạn qua Keystatic: collection `moiTruongNuoi` (`src/content/moi-truong-nuoi/*.yaml`): nhánh, kiểu cảnh, giai đoạn (cho đồng hồ), kệ chất (nấc mặc định), các kết quả theo điều kiện (thứ tự trên xuống, cái đầu tiên khớp thắng), bài đọc, nguồn.
- Hai môi trường: **Đá hoa Lục Yên** (ruby, ruby giàu sắt, spinel đỏ, spinel lam coban, sapphire lam, không có nhôm) và **Verneuil** (ruby, sapphire lam, spinel đỏ tổng hợp, không có nhôm oxit). Mỗi kết quả có câu giải thích lấy từ bài.
- Đồng hồ: chạy/dừng, ba tốc độ (chậm ×0,25, thường, nhanh ×4), thanh kéo thời gian, mặt đồng hồ quay, tên giai đoạn. Tinh thể chỉ lớn trong giai đoạn "mọc".
- Cảnh 2D SVG: khối đá hoa (vân) với tinh thể lớn dần; đèn khò Verneuil, bột rơi, bệ hạ dần, boule dài ra. Dạng: tấm lục giác, thùng lục giác, bát diện, boule.
- Kết quả: tên đá (link trang đá), màu, dấu vết bài ghi, "Soi dưới kính hiển vi" (Xưởng), "Đặt lên bàn thẩm định" (chỉ đá chơi được, `thu=1`, không điểm). Hỗn hợp bài không ghi: "Bài chưa ghi điều gì xảy ra với hỗn hợp này".
- URL chia sẻ: `?mt=<slug>&them=al2,cr1&t=100`. Không lưu gì vào trình duyệt.
- Câu cố định: đây là mô phỏng, không làm ở nhà.
- `kiem-noi-dung.mjs` kiểm slug đá, mã chất trong điều kiện.
- Chưa có: 3D (vòng sau), nút "Nuôi viên này" trên trang đá, lối vào từ Kho và trang mỏ.

## Vòng 1 xong, review, vòng 2 (2026-12-22)

- Test: 7 test `src/nuoi/logic.test.ts` (luật trên dữ liệu thật), `kiem` 0 lỗi, `kieu` 0 lỗi, build + `quet` 0 link hỏng, xem trình duyệt 1024 và 375 px, không lỗi console.
- Review code và review khoa học (chi tiết `decision.md` 2026-12-22): đã sửa hết ở vòng 2.
- Vòng 3 (gợi ý): sân khấu 3D theo `nuoi-tinh-the-de-xuat.md` mục 5; cảnh vẽ theo số giai đoạn bất kỳ; `kiem` báo kết quả không bao giờ tới được; môi trường mới cần câu có nguồn trước.

## Môi trường thêm ở vòng 3 (2026-12-22)

Ba môi trường mới, mỗi câu trong YAML lấy từ bài site (đường dẫn `bài:dòng`). Cảnh 2D mới trong `src/nuoi/canh-2d.ts` (`taoCanh` rẽ nhánh rõ theo kiểu cảnh; kiểu lạ vẽ nền trơn); dạng mới `lang-tru-luc-giac`, `lang-tru-chop`.

### Hốc pegmatit granit (`pegmatit-granit`, tự nhiên, `mo`: Thường Xuân, Thạch Khoán)

Kệ "Trong đá mẹ có": Fe²⁺, Fe³⁺, Mn²⁺, Cr. Mặc định Fe²⁺ chút ít ra aquamarine.

| Kết quả | Câu bài đỡ |
|---|---|
| Ngọc lục bảo (`khongMoc`) | `chu-de/da-quy-hinh-thanh-the-nao.mdoc:97–106` (Colombia: nước nóng mặn trong đá phiến sét; Zambia, Áo: đá phiến, đới phản ứng), `da/ngoc-luc-bao.mdoc:77, 96` |
| Morganite | `da/morganite.mdoc:53` (Mn²⁺), `:71` (pegmatit, tinh thể 10 kg), `:100` |
| Aquamarine | `da/aquamarine.mdoc:69, 77` (Fe²⁺, lăng trụ sáu cạnh), `:108–111, 154, 159` |
| Heliodor | `da/heliodor.mdoc:62` (Fe³⁺), `:72` (pegmatit), `:101` |
| Goshenite | `da/goshenite.mdoc:49, 63` |
| Giai đoạn | `chu-de/da-quy-pegmatit-bien-chat-mien-bac.mdoc:58, 70, 72`, `chu-de/da-quy-hinh-thanh-the-nao.mdoc:77`, `da/morganite.mdoc:71` |

Fe²⁺ và Fe³⁺ cùng lúc, hay sắt cùng mangan: "Bài chưa ghi" (`da/heliodor.mdoc:62` chỉ nói tỷ lệ các ion sắt quyết định lam, lục hay vàng).

### Kết tinh trong chất trợ dung (`tro-dung`, phòng lab)

Kệ: Al₂O₃, MgO, Cr, Fe, Ti. Mặc định ra hồng ngọc.

| Kết quả | Câu bài đỡ |
|---|---|
| Không thành hồng ngọc, sapphire hay spinel (`bai`: hồng ngọc) | `da/hong-ngoc.mdoc:84` (oxit nhôm), `da/spinel.mdoc:81` (oxit magie–nhôm) |
| Spinel tổng hợp đỏ (hai dòng: nhôm và magie cùng nấc, tỷ lệ 1 : 1) | `da/spinel.mdoc:35, 89, 178` |
| Hồng ngọc tổng hợp | `da/hong-ngoc.mdoc:30, 90, 170`, `chu-de/phuong-phap-tong-hop-da-quy.mdoc:71`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:78–79` |
| Sapphire lam tổng hợp | `da/sapphire.mdoc:98, 201`, `chu-de/phuong-phap-tong-hop-da-quy.mdoc:71`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:78` |
| Giai đoạn | `chu-de/phuong-phap-tong-hop-da-quy.mdoc:69`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:76` |

### Nồi hấp thuỷ nhiệt (`thuy-nhiet`, phòng lab)

Kệ: nguyên liệu thạch anh (SiO₂), nguyên liệu beryl (Be₃Al₂Si₆O₁₈, theo công thức trong bài), Al₂O₃, Cr, Ti. Mặc định ra ngọc lục bảo. Trộn hai loại nguyên liệu: "Bài chưa ghi".

| Kết quả | Câu bài đỡ |
|---|---|
| Không có gì kết tinh | `chu-de/phuong-phap-tong-hop-da-quy.mdoc:77, 79` |
| Thạch anh tổng hợp | `chu-de/phuong-phap-tong-hop-da-quy.mdoc:79, 81`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:94, 96` |
| Ngọc lục bảo tổng hợp | `da/ngoc-luc-bao.mdoc:21, 77, 124, 131, 143`, `chu-de/phuong-phap-tong-hop-da-quy.mdoc:79`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:91–96` |
| Beryl hồng, đỏ tổng hợp (Biron, titan) | `da/morganite.mdoc:108` |
| Hồng ngọc tổng hợp (Tairus) | `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:87, 91`, `da/hong-ngoc.mdoc:84, 90, 170` |
| Giai đoạn | `chu-de/phuong-phap-tong-hop-da-quy.mdoc:77`, `chu-de/bao-the-tu-nhien-va-tong-hop.mdoc:94` |

220/243 tổ hợp kệ rơi về "Bài chưa ghi" (mọi hỗn hợp hai nguyên liệu, beryl không màu, titan ngoài beryl…). Cảnh không tô đầu nồi nào nóng hơn: bài chỉ ghi "chênh lệch nhiệt độ giữa hai đầu nồi".

### Đã bỏ hoặc còn thiếu nguồn

- **Thạch anh tím trong hốc (tự nhiên):** bỏ. `da/thach-anh-tim.mdoc` không ghi chất tạo màu; câu "sắt + chiếu xạ" chỉ có ở `da/ametrine.mdoc:55`. Chiếu xạ cũng không phải một chất trên kệ (schema chưa có kiểu "điều kiện" ngoài chất), và chưa có kiểu cảnh hốc geode. Cần viết thêm vào bài thạch anh tím: nguyên nhân màu, môi trường hình thành.
- **Beryl đỏ:** màu do Mn³⁺, còn morganite do Mn²⁺; bài ghi beryl đỏ mọc trong rhyolit, không trong pegmatit (`da/beryl-do.mdoc:48`). Bỏ khỏi kệ pegmatit, vì phải tách hai dạng mangan và chưa có môi trường rhyolit.
- **Ngọc lục bảo, alexandrite, spinel lam trợ dung:** bài không ghi nguyên liệu của beryl và chrysoberyl trong trợ dung, cũng không ghi chất tạo màu của spinel trợ dung xanh. Cần thêm vào `phuong-phap-tong-hop-da-quy`.
- **Aquamarine tổng hợp thuỷ nhiệt:** `da/aquamarine.mdoc:29` không ghi chất tạo màu. Morganite:108 cho thấy chất tạo màu của beryl tổng hợp có thể khác đá tự nhiên, nên không suy ra từ đá tự nhiên.
- **Không ghi thời gian:** pegmatit Thường Xuân chưa có tuổi trong bài (30,58 triệu năm là pegmatit Minh Tiến, Lục Yên). Thuỷ nhiệt không có thời gian một mẻ.
- **Dạng tinh thể:** chỉ aquamarine (`:69`) và ngọc lục bảo (`:88`) ghi "lăng trụ sáu cạnh"; heliodor, morganite, goshenite và beryl Biron dùng cùng dạng minh hoạ. Thạch anh tổng hợp vẽ lăng trụ có chóp theo dạng quen của thạch anh (`da/thach-anh-tim.mdoc:104`), dù bài có ảnh "thanh thạch anh tổng hợp".
- **Dạng tinh thể phòng lab:** không câu nào ghi dạng của hồng ngọc, sapphire, spinel trợ dung hay hồng ngọc thuỷ nhiệt; dùng dạng minh hoạ như hai môi trường cũ.
- **Màu sapphire trợ dung:** sắt + titan lấy từ câu về sapphire tự nhiên (`da/sapphire.mdoc:98`), cùng cách suy như `verneuil.yaml`. Bài chưa ghi chất tạo màu riêng của sapphire trợ dung.
- **Schema:** không biểu diễn được "nhôm và magie cùng nấc" (tỷ lệ 1 : 1), nên spinel trợ dung là hai dòng cùng tên. Không có điều kiện ngoài chất (chiếu xạ, nhiệt độ).
- **3D:** sân khấu 3D (mặc định khi không `?canh=2d`) vẽ pegmatit bằng khối đá có hốc như đá hoa; cảnh 3D riêng cho pegmatit, thuỷ nhiệt, trợ dung là việc của `src/3d/nuoi/`.

## Vòng 3 (2026-12-22)

- Khung: `vaiTro` giai đoạn, hợp đồng cảnh `src/nuoi/canh.ts`, `khongMoc`/`moiTruongKhac`, `kiem` duyệt mọi tổ hợp (`--bang-nuoi`).
- 3D `src/3d/nuoi/` (kệ lọ, 5 bình chứa, tinh thể theo dạng), 3 môi trường mới, lối vào từ trang đá (một nút mỗi môi trường có đá), Kho (một chip), trang mỏ (mở kệ ra đá đầu tiên của mỏ có ở môi trường đó), `kiem-ks` mở YAML bàn nuôi.
- Review code (kính hiển vi mở đúng mẫu theo phương pháp, giữ cờ thử khi đổi nơi) và review khoa học (xem `decision.md`): đã sửa.
- Vòng 4 (gợi ý): viết thêm câu có nguồn vào bài (danh sách trong `decision.md`) rồi thêm môi trường; giữ một sân khấu 3D khi đổi nơi thay vì dựng lại; huỷ sân khấu đang dựng khi đổi nơi nhanh; xem 3D trên điện thoại thật.

## Vòng 4 (2026-12-22)

- Viết câu có nguồn vào bài trước (đã đọc toàn văn từng nguồn), rồi mới đưa lên bàn: Hốc thạch anh (cảnh `hoc-bazan`), Pegmatit gặp đá giàu crom (cảnh `doi-phan-ung`), trợ dung thêm ngọc lục bảo và alexandrite.
- 3D giữ một sân khấu khi đổi nơi, chỉ hiện khi khung đầu đúng trạng thái.
- Hai review độc lập (nội dung đối chiếu nguồn gốc, code 3D): đã sửa. Chi tiết `decision.md`.
- Vòng 5 (gợi ý): xem trên điện thoại thật; các ca còn "Bài chưa ghi" cần câu có nguồn (thạch anh tinh khiết, beryl không màu thuỷ nhiệt).

## Vòng 6 (2026-12-22)

- **Topaz trong pegmatit:** chất mới flo (`f`, hai nấc, mặc định không có). Có flo thì ra topaz (đứng sau ngọc lục bảo, trước các màu beryl). Nguồn: Handbook of Mineralogy (Topaz), Shigley & Kampf 1984 (Gems & Gemology 20(2)). Topaz vẽ lăng trụ có chóp (dạng minh hoạ; chưa có dạng trực thoi).
- **Ngọc lục bảo thuỷ nhiệt:** bỏ ràng buộc "không silic oxit, không nhôm oxit" (Schmetzer 1990: aquamarine Nga mọc từ oxit berili, nhôm, silic). Crom và titan cùng lúc vẫn "Bài chưa ghi".
- **Cách chọn lọ:** mỗi chất một nút hình lọ, bấm xoay vòng nấc (2 hay 3 nấc tự suy từ điều kiện), lọ 3D bấm được (hộp trúng trong `src/3d/nuoi/ke-lo.ts`; lọ khuất sau bình thì không nhận), đổi xong chờ 800ms mới mọc lại; "Đặt sẵn" sinh từ bảng kết quả (hiện "Về như đầu" và tối đa 3 nút, mỗi đá một nút trước; phần còn lại sau nút "Thêm n cách đặt", `chiaDatSan`), cuộn tới khi bấm, nhãn nổi tại chỗ chạm, vòng sáng khi rê.
- **Bazan Tây Nguyên** (`bazan-tay-nguyen`, tự nhiên, `thuTu` 5, `mo`: Đắk Nông, Di Linh, Bình Thuận, Krông Năng, Hàm Rồng – Biển Hồ). Kiểu cảnh mới `bazan-mang` (2D `canh-2d.ts`, 3D `binh.ts`, diễn biến chung `src/nuoi/bazan-mang.ts`, test `bazan-mang.test.ts`): mặt cắt đứng lớp phủ có khối nhân, túi bazan kiềm ở đáy, Moho, vỏ dưới có khối magma felsic kiềm (2D ghi "theo một mô hình đề xuất"), vùng zircon nét đứt "nơi kết tinh chưa rõ", vỏ trên, mặt đất có đồi và suối, một ống núi lửa. Tinh thể chỉ lớn ở giai đoạn mọc, tại chỗ dưới sâu; giai đoạn "sau" thứ nhất: tholeiit tràn từ khe nứt (không chở gì), rồi bazan kiềm dâng theo ống vớt đá lên (mặt đá rỗ dần); thứ hai: dung nham nguội đen, mục thành đất đỏ, đá xuống sa khoáng (sapphire, peridot ở sườn đồi, zircon ở lòng suối). Tắt bazan kiềm: ống tối mãi, đá nằm yên dưới sâu.
- Hai dạng mới: `lang-tru-bon-phuong` (zircon, `da/zircon.mdoc` "tinh thể bốn phương tự hình"), `manh-mon` (peridot, "chưa thấy tinh thể nguyên hình"). Sapphire dùng thùng lục giác, mặt rỗ khi bị chở (2D chấm tối, 3D tăng độ nhám).
- Hợp đồng cảnh thêm `trongVai` (phần đã qua của cả dãy giai đoạn cùng vai, `trongCungVai` trong `logic.ts`): môi trường có hai giai đoạn "sau" liền nhau thì cảnh biết đang ở nửa nào.

| Kết quả | Câu bài đỡ |
|---|---|
| Không có đá nào lên tới mặt đất | `da/sapphire.mdoc:171`, `da/zircon.mdoc:128` |
| Không có sapphire, zircon hay peridot | công thức ở `thongSo` của sapphire, zircon, peridot |
| Gộp (sapphire, zircon, peridot; từng cặp) | `mo/dak-nong.mdoc:31–48`, `da/sapphire.mdoc:175`, `da/zircon.mdoc:120`, `da/peridot.mdoc:92` |
| Sapphire lam đậm, lam, vàng lục, vàng | `da/sapphire.mdoc:105–109, 162–167, 171` |
| Zircon nâu đỏ | `da/zircon.mdoc:120–128` |
| Peridot | `da/peridot.mdoc:92–97` |
| Phân lớp theo tỷ trọng | `chu-de/da-quy-trong-bazan-mien-nam.mdoc:86` |

212/729 tổ hợp rơi về "Bài chưa ghi" (nhôm không có sắt hay titan: bài miền Nam không ghi sapphire không màu; magie không sắt; nhôm cùng zirconi mà thiếu sắt hoặc titan…). Ánh xạ "titan chút ít" = "chút cặp sắt–titan" là suy diễn minh hoạ của bàn, bài không cho ngưỡng số.

