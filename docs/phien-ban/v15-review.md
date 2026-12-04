# Review kế hoạch V15 (gộp 6 báo cáo, 2026-12-04)

Nguồn: 2 báo cáo Product Design (mục tiêu site; 5 phút đầu của người đọc), 2 báo cáo Game Design (vòng lặp và cân bằng; cảm giác dụng cụ), 2 báo cáo UI/UX (bố cục và luồng; truy cập, chữ, trạng thái tải). Cả sáu chỉ đọc code (kể cả diff V14 chưa commit) và `v15-ke-hoach.md`.

Viết tắt nguồn: **PM** = product-muc-tieu, **PN** = product-nguoi-dung, **GV** = game-vong-lap, **GC** = game-cam-giac, **UB** = uiux-bo-cuc, **UT** = uiux-truy-cap. Mã agent theo kế hoạch: A1 cảnh, A2 ánh sáng, A3 vật liệu đá, A4 quang học, A5 bàn/chữ canvas, A6 dụng cụ, A7 tương tác, A8 giao diện, A9 thị kính/ca tập, A10 kiểm cuối, A11 tài liệu.

## Nhận định chung

Sáu báo cáo đồng ý ở ba điểm:
1. V15 dồn sức vào độ thật hình ảnh (BVH, cabochon, vật liệu thủ tục), trong khi thứ phục vụ thẳng việc chính của site là **đường nối bài viết với game** thì chưa có. Trang đá, Kho và bài Kiểm định 1–6 không link vào game; vào game rồi bấm "Đọc bài" thì mất ca.
2. Ca tập, bố cục điện thoại và thị kính (mục 8 của đặc tả) có giá trị cho người mới hơn các mục 7, 9, 11, 12, 13.
3. Hợp đồng V15 có vài chỗ làm thao tác **khó hơn hoặc chậm hơn mà không dạy thêm gì** (sai số khúc xạ kế tính theo chiết suất, đếm 4 lần tắt, lấy nét theo lớp, chuỗi hoạt cảnh khoảng 1,1 s).

Ngoài ra kế hoạch chưa nhắc `Kho.astro` và `src/kho/da-3d.ts`, dù định gom module 3D dùng chung (chưa có chữ `src/3d` nào trong kế hoạch).

## Đề xuất thêm một agent: A12 "Hành trình bài và game"

Phần lớn mục B dưới đây không thuộc file của A1–A9 (trang đá, Kho, trang chọn chế độ, Sổ mẫu). Thêm **A12**, làm song song ở Giai đoạn 1, sở hữu: `src/pages/da/[slug].astro` (chỉ chèn khối link), `src/pages/phong-kiem-dinh/index.astro`, trang mới `src/pages/phong-kiem-dinh/so-mau.astro`, module mới `src/game/so-mau.ts`, `src/game/luu-ca.ts` (lưu ca trong sessionStorage). Phần nút trong khung xem trước của Kho đi cùng việc `src/3d/` (xem A-10).

---

## (A) Phải sửa trong kế hoạch V15 trước khi làm

**A-1. Đối chiếu với V14 trước khi giao việc** (PM3). V14 đã vẽ theo yêu cầu (`canVe`, `ban-3d.ts` khoảng dòng 506 và 1003), đã thêm `three-mesh-bvh` vào `package.json`, và đã bỏ phím chữ A–F (`decision.md` dòng 30). Kế hoạch vẫn giao A1 việc "vẽ theo yêu cầu" và giao A8 phím "A–F chọn dụng cụ".
- Sửa: Giai đoạn 0 có bảng "V14 đã có"; xoá phím A–F khỏi A8; A1 chỉ rà lại `canVe`, không viết mới.
- Vì BVH dời sang bản sau (A-2), A10 gỡ `three-mesh-bvh` khỏi `package.json` nếu V14 không dùng gói này. Quyền sửa `package.json` chuyển từ A4 sang A10.
- Ảnh hưởng: A1, A4, A8, A10.

**A-2. Thu gọn phạm vi V15** (PM2, PN9, đặc tả mục 8 tự đề xuất tách 12–13).
- V15 gồm: tải nhẹ (A-3), hành trình bài và game (A12), ca tập, các mục 1–6 của đặc tả, mục 8 (thị kính, bố cục điện thoại), mục 10 (lấy nét theo độ sâu, đã đơn giản hoá ở A-6).
- Dời sang V16: mục 7 (vật liệu thủ tục), 9 (raycaster, viền, đường cung), 11 (vignette, grain, sương), 12 (BVH), 13 (cabochon, chất lỏng có khum và gợn).
- Ảnh hưởng: A4 chỉ còn `diem-loe.ts`, `bao-the.ts` (bỏ `khuc-xa-bvh`, `khuc-xa-glsl`); A3 bỏ `cabochon-glsl.ts`; A5 bỏ `vat-lieu-thu-tuc.ts` (giữ bóng nướng, chữ canvas, kẹp nhẫn); A6 giữ mô hình hiện có, bỏ khum/gợn; A7 chỉ làm xoay và cử chỉ (A-6, A-8), bỏ viền rê chuột và đường cung; A2 bỏ pass hoàn thiện. Tiêu chí A10 bỏ phần kiểm BVH và giấy phép GLSL.
- Lý do chọn: mục tiêu site là đọc và tra cứu, người dùng hay vào bằng điện thoại; độ thật kiểu BVH tốn công cao nhất và cần đo trên máy thật mà dự án chưa có.

**A-3. Đổi thứ tự khởi động: chữ và 2D trước, 3D sau** (PN1, PM8, UT1, UT2).
- Hiện `ban-tham-dinh.ts:435-446` đợi `await import('./ban-3d')` rồi mới `caMoi`; trước đó chỉ có dòng "Đang dọn bàn thẩm định…" (bản build cũ: `du-lieu.json` khoảng 543 KB, chunk three khoảng 543 KB).
- Sửa: hiện phiếu, lời khách, nghi vấn và cảnh 2D ngay; 3D tải xong thì thay vào. Màn cảm ứng ở bậc Thấp mặc định 2D, có nút "Xem 3D". Tách `du-lieu.json` theo chế độ. Đoạn tải có `role="status"`, báo hai nấc ("Đang tải dữ liệu…", "Đang dựng bàn 3D…"). Khi lỗi thì có nút "Thử lại". Khi tự lùi về 2D thì báo một câu. Tuỳ chọn "Hình: 3D / 2D nhẹ" lưu cùng `ban3d-bac`. A10 đặt ngân sách tải cho trang và kiểm khi build.
- Ảnh hưởng: A1 và A8 ở Giai đoạn 0 (thay đổi lớp ghép), A10.

**A-4. Khúc xạ kế: sai số theo pixel, buông tay để ghi, ghi luôn hai mép** (GC1–GC4, UB5).
- Hiện `KHOP_CHI = 0.004` trên thang 1,40–1,81 (`ban-tham-dinh.ts:42-43`), tức khoảng ±3 px; thang 1,30–1,81 trong thị kính 280 px của A9 còn khoảng ±2 px. Phải bấm "Đọc mép bóng" (`docMep`), mép hai bắt đọc riêng.
- Sửa hợp đồng: thị kính chỉ hiện cửa sổ thang khoảng 0,10 trượt theo sợi chỉ, tỉ lệ cố định khoảng 1 px = 0,0005–0,001; vùng khớp tối thiểu 8 px với chuột, 16 px với cảm ứng. Buông trong vùng thì sợi chỉ hút vào mép trong 150 ms, phát tiếng, ghi sổ cả hai mép (in số lưỡng chiết). Xoay đá làm vạch dịch chỉ để minh hoạ. Đèn natri bật sẵn; ánh trắng là nút "xem thử". Thêm hai nút −/+ 0,001 cao ≥ 44 px và ô số lớn cho bàn phím; nút "Đọc mép bóng" chỉ còn cho bàn phím.
- Lý do gộp: GC đề xuất sai số theo px, UB đề xuất tỉ lệ cố định cộng nút tinh chỉnh. Hai cách không loại nhau: cửa sổ thang giải quyết tỉ lệ, nút giải quyết bàn phím và tay run.
- Ảnh hưởng: A9 (`thi-kinh.ts`), A8 (`datGiaTri('chi-so', v, xong)` phải mang nghĩa "buông tay"), A6 (`datDen` mặc định natri).

**A-5. Kính phân cực đếm lần tắt sáng, không đếm độ xoay** (GC8).
- Hiện ghi khi `daXoay >= 180` (lắc qua lại cũng tính); đồng hồ "Sáng tối n/4" của A9 bắt xoay đủ 360°.
- Sửa: đá dị hướng ghi sau 2 lần tắt (đồng hồ "n/2 trong nửa vòng"); đá đẳng hướng ghi sau 180° tối suốt. Mỗi lần qua góc tắt có tiếng tick khẽ và vạch khắc sáng lên. Không cho xoay kính trên (`datGocTren`), luôn bắt chéo.
- Ảnh hưởng: A9, A6.

**A-6. Kính lúp: ghi khi bất kỳ lớp nào nét; một ngón chỉnh cả góc và nét** (GC5, GC6, UB4, UT10).
- Sửa A4 và A9: ghi khi bất kỳ bao thể nào vừa nét vừa đúng cửa sổ góc; dải nét chuẩn hoá tương đương ±4/100 hiện tại (`NET_DU`).
- Sửa A7: trong chế độ kính lúp, kéo ngang để xoay, kéo dọc để lấy nét. Bỏ nghiêng ±25° ở kính lúp và phân cực. Tắt quán tính 300 ms ở mọi dụng cụ cần chính xác. Không thêm véo để phóng (núm phóng V13 giữ nguyên, xem D-6).
- `touch-action`: giữ `pan-y` khi chưa cầm dụng cụ; chỉ đặt `none` khi đang cầm dụng cụ có thao tác kéo hai chiều. Kế hoạch A7 và mục 6 đặt `none` suốt lúc khu chơi mở sẽ giam thao tác cuộn trang.
- Ảnh hưởng: A4, A7, A8, A9.

**A-7. Chuyển dụng cụ ≤ 450 ms, chạy song song, ngắt được** (GC11).
- Máy quay 450 ms, dụng cụ đi vào 400 ms, thị kính mở 250 ms, cộng khoảng 1,1 s mỗi lần; khoảng 30 lần mỗi ca trực.
- Sửa: ba hoạt cảnh chạy song song, tổng ≤ 450 ms, thao tác được ngay; lần thứ hai trong cùng mẫu cắt còn 150 ms. Bỏ máy quay lệch ±40° rồi tự về (PM13).
- Ảnh hưởng: A1 (`may-quay.ts`, `hoat-canh.ts`), A6, A9.

**A-8. Bố cục điện thoại: thêm tiêu chí 375×667, nghi vấn trước sổ ghi, lớp phủ một hàng** (UB2, UB3, UB6, UB7, PN10).
- Thêm tiêu chí "Xong khi" ở 375×667. Sân khấu `clamp(240px, 50svh, 56dvh)` (dvh đổi theo thanh địa chỉ Safari).
- Nghi vấn đứng trên sổ ghi ở mọi bề rộng; dòng sổ mới nhất lên đầu hoặc tự cuộn tới.
- Lớp phủ `.bt-bang` chỉ giữ một hàng (thanh trượt, ô số, nút chính); `cachDung` và link "Đọc bài" vào nút "?" cạnh tên dụng cụ. Mức 30% chiều cao không chứa nổi nội dung khúc xạ kế hiện tại (khoảng 220 px).
- Vùng chạm ≥ 44 px, nút "Kết luận" dính đáy (đã có trong A8, giữ).
- Ảnh hưởng: A8, A9.

**A-9. Truy cập: một vùng live, Esc không xử lý hai lần, phím chỉ bắt khi focus trên sân khấu** (UT3, UT4, UT5).
- Chỉ giữ `[data-thong-bao]` là vùng live; dòng ghi nổi của A8 đặt `aria-hidden`. `aria-label` của canvas chỉ tả tĩnh (mẫu, hình thức, dụng cụ đang cầm), không cập nhật theo khung hình.
- Handler Esc chung (`ban-tham-dinh.ts` khoảng dòng 1098) bỏ qua khi `e.defaultPrevented` hoặc có `dialog[open]`; đặt các dialog ngoài `[data-khu-choi]`; đóng dialog thì trả focus về nút đã mở.
- Mũi tên, PgUp/PgDn, Home chỉ bắt khi focus nằm trên sân khấu (`tabindex="0"`, nhãn "Mẫu vật, dùng mũi tên để xoay"). Bảng phím tắt "?" dời sang bản sau (C-9).
- Ảnh hưởng: A8, A9, A1 (`moTa()`).

**A-10. Thêm `src/3d/` dùng chung, chỉ gồm phần đem lại giá trị cho Kho** (UB13, UB14, UT13, PM11).
- Giai đoạn 0 (A1 làm, A3 điền vật liệu): `src/3d/da.ts` (khối đá và vật liệu đá), `src/3d/kha-nang.ts` (dò WebGL2 có `failIfMajorPerformanceCaveat`, nhãn "Đang dựng hình 3D…", kiểu báo lỗi chung), `src/3d/giam.ts` (giảm chuyển động dùng chung, nghe sự kiện `change`).
- Kho dùng bậc "Nhẹ": môi trường studio, tán sắc theo số có nguồn, MSAA, không composer; vẽ theo yêu cầu thay vòng rAF liên tục (đèn `loe` vẫn quay cả khi giảm chuyển động); canvas Kho đổi `touch-action: none` sang `pan-y`; chỉ để vùng live trên tên đá, không trên cả `aside.xem-truoc`; thêm nút "Đặt lên bàn thẩm định".
- Phần riêng của bàn vẫn nằm ở `src/game/ban-3d/` như kế hoạch.
- Ảnh hưởng: A1, A3, `src/kho/da-3d.ts` và `Kho.astro` (giao cho A1, vì A1 làm `src/3d/`).

**A-11. Tán sắc: đá không có số có nguồn thì đặt 0** (PM10).
- Quyết định 9 ("chưa có số thì đặt 0,1 kèm ghi chú 'minh hoạ'") vi phạm luật nguồn, vì ghi chú không hiện trong cảnh.
- Sửa: chưa có số B–G có nguồn thì tán sắc bằng 0. Số B–G đưa vào dữ liệu bài (trường mới kèm `nguon`, soạn được qua Keystatic), không để trong bảng riêng của game.
- Ảnh hưởng: A3, A11 (`decision.md`). Kế hoạch chưa có chủ cho `keystatic.config.ts` và `src/content.config.ts`: giao A3, sửa cả hai file theo CLAUDE.md.

**A-12. Chữ trong canvas dùng font của site** (UT9).
- `ban-3d.ts` dòng 96 dùng `'600 52px system-ui'`. A5 (`chu-canvas.ts`) chờ `document.fonts.load('600 52px "Be Vietnam Pro"')`, vẽ lại khi `fonts.ready`; mọi số trong canvas có bản sao trong DOM.
- Ảnh hưởng: A5, A10 (kiểm dấu `ữ ặ ễ ỹ ở Ộ Ữ`).

---

## (B) Thêm vào V15

**B-1. Từ bài đá, bài Kiểm định và Kho vào game** (PM1, PN8). Cao, S. A12.
Trang đá: cuối mục "Nhận biết & kiểm định" có link "Thử kiểm định viên này", mở `?dapan=<slug>` ở chế độ đo thử (biết trước đáp án, không tính điểm). Bài Kiểm định 1–5 link tới bàn với dụng cụ đã cầm sẵn (tham số mới `?dc=`, A8 đọc tham số). Thêm link qua Keystatic vào bài (designer tự soạn được), không sửa tay `.mdoc` hàng loạt.

**B-2. Không mất ca khi rời trang đọc bài** (PN2, UB9, GV9). Cao, S. A12 (`luu-ca.ts`), A8 gọi.
Lưu ca đang chơi và `caTruc` vào sessionStorage khi `pagehide`, khôi phục khi quay lại.
Mâu thuẫn: GV muốn localStorage, UB nêu thêm phương án mở tab mới. Chọn sessionStorage: đủ cho lượt đi đọc bài rồi bấm quay lại, không để lại ca dở dang vô thời hạn. Mở tab mới thì phá nút quay lại trên điện thoại (xem D-2).

**B-3. Ca tập làm trước, trên bàn hiện tại** (PM4, PN3). Cao, M. A9.
Không đợi thị kính. Mỗi bước gợi ý có link sang bài "Kiểm định n" tương ứng. Rút lời mở đầu `ca-kiem-dinh.astro` còn 1–2 câu, phần còn lại vào `<details>` "Cách chơi"; ba ô tuỳ chọn vào nút "Tuỳ chọn"; ẩn gợi ý "phím 1–6" khi `pointer: coarse` (UB1; A8). Trong ca trực, mẫu 1–2 là mẫu rời có `doKho ≤ 2`, mẫu 3–4 có thể gắn hoặc thô, mẫu 5 lấy nghi vấn từ `deNham` (GV7). Không lặp đáp án trong 10 mẫu gần nhất (GV10). A9 được nới quyền ở `ban.ts` cho phần chọn mẫu này.

**B-4. Màn kết dạy cả khi đoán đúng** (PN5, PN7, PM7, PM12, GV2). Cao, M. A9.
- Khối "Đường giải ngắn nhất" (ví dụ: khúc xạ kế loại A và B; kính phân cực loại C), luôn trích một câu `cachPhanBiet` giữa đáp án và nghi vấn gần nhất.
- Link về bài neo đúng mục "Nhận biết & kiểm định" (kiểm id thật), kèm link bài Kiểm định của dụng cụ quyết định.
- Dấu "Giải gọn" trên phiếu khi `soDo ≤ doKho + 1`, không trừ điểm.
- Tổng kết ca trực có đoạn "Rút ra" (giới hạn dụng cụ cầm tay, lúc nào cần giấy lab, link Kiểm định 7) và gợi ý đúng một bài đọc tiếp.

**B-5. Sổ mẫu đã thẩm định thay điểm làm tiến độ chính** (PM5, PN12, GV6, GV8). Vừa, M. A12.
localStorage: mỗi đá có trạng thái đã gặp, đã nhận ra, đã nhận ra nguồn gốc. Trang `/phong-kiem-dinh/so-mau/` liệt kê đá, link sang `/da/<slug>/`, đá chưa gặp để mờ. Trang chọn chế độ hiện "Đã nhận ra N/107 loại đá"; điểm thành dòng phụ. Bỏ phần cộng điểm của chuỗi, chuỗi chỉ để hiển thị. Ưu tiên rút đá chưa có trong Sổ mẫu (GV10).

**B-6. Kết luận hai bước, gợi ý tách khỏi lần đoán** (UB10, GV3). Vừa, S. A8, A9.
Chạm nghi vấn để chọn, bấm "Đóng dấu: X" để chốt. Còn hơn một nghi vấn chưa gạch thì hỏi xác nhận "Kết luận dù còn N khả năng?". Gợi ý dụng cụ (`goiY`, dòng 1213–1218) chuyển thành nút "Hỏi trưởng phòng", không tự hiện khi đoán sai. Cuộn phiếu vào khung trước khi đóng dấu, đợi khoảng 400 ms rồi mới chuyển focus (UB8).

**B-7. Thuật ngữ trong sổ ghi giải thích tại chỗ** (PN4, UT11). Cao, S–M. A9.
Từ khoá trong sổ ("dị hướng", "lưỡng chiết"…) mở popover một dòng lấy từ collection `thuatNgu`, kèm link `/thuat-ngu/`. Lập bảng chữ giao diện so với thuật ngữ (ví dụ "Đèn natri (vàng)", "đa sắc" thay "lưỡng sắc" cho kết quả). "Nghi vấn" và "bắt sáng" nếu cần mục thuật ngữ thì A11 ghi việc treo, không tự viết định nghĩa không nguồn.

**B-8. Lời khách mang thông tin** (GV5, PN13). Vừa, M. A9.
Khi khai sai, lấy tên từ `deNham` của đáp án (đá hay bị mạo danh ngoài đời). Phát hiện khai sai mở link tới đoạn `cachPhanBiet`. Phiếu đối chiếu của A9 dùng lại dữ liệu này.

**B-9. Chữ hướng dẫn theo loại con trỏ, lời từ chối có bước tiếp** (UB11, UT6, UT7). Vừa, S. A9 (`ban.ts`).
Mỗi dụng cụ có hai chuỗi (chuột: "bấm vào khung rồi lăn chuột"; cảm ứng), bỏ từ chỉ vị trí ("bên dưới"). Lời từ chối thêm vế "thử… hoặc gửi phòng lab"; nút bị chặn có chữ "(không dùng được)" và `aria-describedby`, không chỉ dựa vào viền nét đứt. Nếu V14 chưa merge thì báo V14 làm luôn.

**B-10. Khoảnh khắc và âm thanh** (GC7, GC9, GC12). Thấp–vừa, S. A9, A6.
Bắt sáng lần đầu: chấm mực ở viền thị kính, điểm loé đúng bao thể, tiếng rất khẽ (gain ≤ 0,04). Kính lưỡng sắc: lúc lệch màu cực đại thì viền giữa đậm lên và hiện tên màu. Thêm tiếng `cham` (đá chạm lăng kính) và `tick` (qua góc tắt); tiếng `nut` khi lăn chuột chỉ phát mỗi 3 nấc. `am-thanh.ts` là file V14: sau khi V14 merge, giao A9 làm chủ để thêm tiếng. Chất lỏng nặng: thời lượng kẹp 0,5–1,4 s, hướng chìm hay nổi rõ trong 0,3 s đầu, bấm cốc khác để bỏ qua hoạt cảnh (GC10; A6).

**B-11. Chữ và token màu của bàn** (UT8, UB12). Thấp, S. A8.
Cỡ chữ tối thiểu 0,8125rem trên bàn, bỏ opacity trên chữ. Khai báo token `--ban-*` thay khoảng 10 mã màu viết thẳng; nhãn "Bắt sáng" nền vàng đổi thành chữ nhỏ để viên đá giữ màu đậm nhất. A11 ghi vào `decision.md` lý do bàn tông ấm, Kho tông lạnh.

**B-12. Trang chọn chế độ chỉ đường cho người mới** (PM9, PN11). Vừa, S. A12.
Nút chính "Chơi ca tập"; mỗi chế độ một câu mô tả và một dòng "Hợp với…" kèm thời lượng ước tính (ca trực khoảng 10 phút).

**B-13. Người thật chơi thử trước khi chốt** (GC13, PM6). Cao, S. Chủ dự án, A11 ghi kết quả.
Chủ dự án chơi 10 phút theo bốn câu của tool-feel-spike, trên máy bàn và điện thoại 390 px; nếu được thì thêm 5 người mới. Đích: ca tập ≤ 3 phút, mỗi mẫu ≤ 4 phút, người chơi kể lại được phép đo nào loại nghi vấn nào. Ghi vào `decision.md`.

**B-14. Bước nguồn gốc bớt khắt khe** (GV4). Vừa, S. Điểm nối V14, A9.
Sai nguồn gốc vẫn giữ điểm loài, chỉ mất phần cộng +30, không reset chuỗi; có lý do trong bài thì "gửi lab" luôn được coi là an toàn. Báo workflow V14 trước; nếu V14 đã chốt thì A9 sửa.

---

## (C) Để bản sau (V16 trở đi)

- C-1. Mục 7, 9, 11, 12, 13 của đặc tả (xem A-2); BVH chỉ làm khi đã đo trên máy thật.
- C-2. Chế độ "Ca khó": người chơi tự gạch nghi vấn (GV1, xem D-1).
- C-3. "Điều người mua nên làm" gắn với lai lịch mẫu (PN6): cần viết trước một bài chủ đề có nguồn về giấy chứng nhận.
- C-4. Lai lịch ghép từ hình thức và mỏ hoặc nơi xuất hiện, câu chuyện khách ở Lục Yên, Quỳ Châu (GV10).
- C-5. Danh hiệu theo Sổ mẫu (Thực tập sinh, Thẩm định viên, Trưởng phòng), không tiền tệ, không mở khoá dụng cụ (GV12).
- C-6. Ghi số ca phải lùi điều kiện màu vào `bao-cao-thong-so.mjs` (GV11).
- C-7. Đếm lượt bằng `?tu=ban` hoặc Vercel Web Analytics không cookie (PM6): bật trên Vercel là cài đặt tài khoản, phải hỏi chủ dự án; log Vercel giữ ngắn nên chưa đáng làm.
- C-8. Nâng độ khó qua nhiều ca theo Sổ mẫu; ô "Ca khó" thành "nhảy cóc" (GV7, phần dài hạn).
- C-9. Bảng phím tắt "?" (PM13, UT4).

## (D) Bác bỏ

- D-1. **Bỏ gạch nghi vấn tự động làm mặc định** (GV1). Người đọc là người mới học; chọn dụng cụ nào để đo vẫn là suy luận, còn dòng "Không khớp: giá trị đo so với khoảng của bài" chính là thứ dạy cách đọc số. Chip "Còn N nghi vấn" (A8) cũng dựa trên gạch tự động. Giữ mặc định, tự gạch để ở C-2.
- D-2. **Mở link bài trong tab mới** (PN2, UB9 phương án hai). Phá nút quay lại trên điện thoại; B-2 đã giữ được ca.
- D-3. **Rung `navigator.vibrate`** (PM13). Giá trị thấp, iOS không hỗ trợ; bỏ khỏi Tuỳ chọn A8.
- D-4. **Nhãn 3D trên màn cảm ứng** (A8, PM13). Trùng với hàng nút HTML; chữ 12 px dưới mức tối thiểu (UT8).
- D-5. **Bụi trong chóp đèn, máy quay lệch ±40° rồi tự về** (PM13). Thêm chuyển động, không dạy gì.
- D-6. **Bỏ núm phóng kính lúp** (GC6). Núm đã có từ V13 và không cản lối chơi; chỉ không thêm véo phóng mới.
- D-7. **Cho xoay kính phân cực phía trên** (`datGocTren`, A6). Người mới không cần; luôn bắt chéo (A-5).
- D-8. **Analytics có cookie hoặc theo dõi người dùng.** Site không kiếm tiền; đo bằng buổi chơi thử (B-13).
- D-9. **Chuyển toàn bộ code bàn thẩm định vào `src/3d/`.** Gom code tự nó không giúp người đọc; chỉ gom phần Kho dùng lại (A-10).
