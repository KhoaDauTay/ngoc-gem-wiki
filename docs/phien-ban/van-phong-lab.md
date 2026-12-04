# Đặc tả chữ Phòng kiểm định (Phòng lab)

Soạn ngày 2026-12-04 theo nhận xét của chủ dự án: "Nội dung, câu hỏi, chữ nghĩa dài dòng. Review lại."
Gộp từ bốn bản review chỉ đọc: game designer (câu hỏi), UX writer, UI (mật độ chữ), biên tập ngọc học.

Tài liệu này **chỉ đặc tả**, chưa sửa code. Phạm vi: chữ hiển thị trong các file đang do workflow V14 giữ
(`src/pages/phong-kiem-dinh/index.astro`, `ca-kiem-dinh.astro`, `src/game/ban.ts`, `ban-tham-dinh.ts`, `kiem-dinh.ts`).
Ai làm sau V14 thì áp bảng ở mục 2; ba chế độ trắc nghiệm (`cau-hoi.ts`, `do-vui.ts`, `KhungDoVui.astro`,
`that-hay-gia.astro`, `thuat-ngu.astro`, `nguon-goc.astro`) do việc khác lo, không nằm trong bảng này.

## 0. Cách dùng bảng

- Cột "Chuỗi hiện tại" chép **nguyên văn** từ ổ đĩa lúc soạn (sau commit `ccaf0db`, cây làm việc sạch) để tìm bằng
  Grep. Phần `${…}` giữ nguyên biến; khi tìm, dùng đoạn chữ cố định trước hoặc sau biến.
- Cột "V14?" đánh giá khả năng V14 (hoặc V15 theo `docs/phien-ban/v15-ke-hoach.md`) đã đổi chuỗi trước khi áp:
  - **Cao**: chuỗi mới thêm hoặc vừa sửa ở commit V14 (`ccaf0db`), hoặc nằm trong phần V15 định làm lại
    (`thaoTac`, câu aria-live sau mỗi lần đo, hộp chữ mở đầu ca, nhãn trên giá dụng cụ).
  - **Thấp**: chuỗi có từ trước V14 và V14 không nhắc tới.
  - Chuỗi Cao: nếu không còn tìm thấy nguyên văn thì đọc bản mới, áp **ý** của cột "Lý do", không ép chữ.
- Không đổi số liệu, ngưỡng, tên đá. Mọi câu mới chỉ rút gọn hoặc sửa thuật ngữ cho khớp bài.

## 1. Quy tắc giọng văn chung cho Phòng lab

1. **Ngắn.** Đề hỏi ≤ 12 chữ. Hướng dẫn ≤ 20 chữ, mỗi câu một ý. Không dùng ";" để nối hai ý: tách thành hai câu.
2. **Mở đầu trang 1–2 câu.** Luật chơi, cách tính điểm, định nghĩa: gập vào `<details><summary>Luật chơi</summary>`
   (hoặc "Bốn khả năng là gì?"). Trên màn 375px, câu hỏi hoặc bàn thẩm định phải thấy được mà không cuộn qua cả đoạn chữ.
3. **Nút và nhãn bắt đầu bằng động từ** (Đo, Xoay, Kéo, Chọn, Xoá, Đọc) hoặc là danh từ ngắn ≤ 4 chữ. Các nút cùng nhóm dài xấp xỉ nhau.
4. **Chủ động.** Gọi người chơi là "bạn" hoặc bỏ chủ ngữ. Tránh "được + động từ" ("đã được úp", "được cộng thêm").
5. **Không lặp điều màn hình đã hiện.** Không nhắc lại tên dụng cụ (giá đã ghi tên), không "theo bài viết" ở mỗi câu
   (mở đầu đã nói), không chép lại tiêu đề kết quả vào dòng giải thích.
6. **Phản hồi theo khuôn:** kết quả (một dòng, có điểm) rồi một lý do then chốt (có con số nếu có) rồi một link "Đọc bài …".
   Trích dài, bảng số liệu, cách phân biệt: gập vào `<details>`.
7. **aria-live** dưới 15 chữ, tối đa hai mệnh đề. Câu dài để trong sổ ghi, không đọc lại.
8. **Đúng chữ của bài.** Thuật ngữ trên bàn phải trùng bài loạt Kiểm định:
   - "vạch bóng" (bài kiem-dinh-2), không dùng "mép bóng";
   - "chất lỏng tiếp xúc", không dùng "dung dịch tiếp xúc";
   - không thấy vạch dưới giới hạn thang: "kết quả âm" (tên gọi của bài);
   - "không thấy lưỡng chiết / đa sắc / dấu hiệu", không viết "không có" khi quan sát không chứng minh được điều đó.
9. **Giữ lời rào khoa học, chỉ rút chữ:**
   - "Không thấy dấu hiệu" không có nghĩa là "chưa xử lý" (Kiểm định 7, mục lỗi hay gặp).
   - "Chưa đủ căn cứ, gửi phòng lab" là một kết luận đúng (Kiểm định 7, mục Giới hạn).
   - Tối suốt vòng xoay có thể do căng nội tại (Kiểm định 3: lưỡng chiết dị thường là bẫy với spinel, garnet).
   - Bản đồ chỉ ghi nơi bài viết đã nhắc, không phải mọi nơi có đá.
10. **Quy ước CLAUDE.md:** tiếng Việt có dấu, không IN HOA nhãn, không chuỗi "A · B · C", không "→" sau link, không đậm 700.

## 2. Bảng thay chữ

### 2.1. `src/pages/phong-kiem-dinh/index.astro`

| Chuỗi hiện tại (nguyên văn để tìm) | Chuỗi mới | Lý do | V14? |
|---|---|---|---|
| `Bàn thẩm định 3D: khách mang tới một viên đá và nói tên của nó. Xoay đá dưới kính lúp, kéo sợi chỉ khúc xạ kế, xoay giữa hai kính phân cực, thả vào chất lỏng nặng, bật đèn UV, rồi kết luận khách nói đúng hay nhầm, và với một số loại đá, mẫu là tự nhiên, tổng hợp hay đã xử lý.` (moTa, dòng 15) | `Khách đưa một viên đá và nói tên. Đo bằng dụng cụ trên bàn, rồi kết luận khách đúng hay nhầm.` | ~60 chữ, liệt kê 5 thao tác trên một thẻ chọn chế độ. Thẻ chỉ cần một ý. | Cao (V14 sửa dòng này) |
| `Đọc biên bản kiểm định của một mẫu đá và quyết định nó thuộc khả năng nào trong bốn khả năng của bước cuối cùng.` | `Đọc đoạn mô tả một mẫu đá, chọn: tự nhiên, tổng hợp, giả hay đã xử lý.` | "bước cuối cùng" khó hiểu khi chưa đọc loạt bài. Nội dung lấy từ `cachPhanBiet`, không phải biên bản: thống nhất gọi "đoạn mô tả" (đồng bộ với `that-hay-gia.astro`). | Thấp |
| `Từ mục "Dễ nhầm với" và mục bao thể của các bài đá` | `Từ mục Dễ nhầm và bao thể` | Dòng phụ, rút còn một cụm. | Thấp |
| `Đọc định nghĩa hay tên tiếng Anh, chọn thuật ngữ tiếng Việt. Vài phút mỗi ngày để quen tiếng nói của người giám định.` | `Đọc định nghĩa hay tên tiếng Anh, chọn thuật ngữ tiếng Việt.` | Câu thứ hai là câu trang trí. | Thấp |
| `Loại đá nào có ở Lục Yên? Spinel được ghi nhận ở đâu? Trả lời rồi xem các điểm trên bản đồ.` | `Lục Yên có đá gì? Spinel có ở đâu? Trả lời rồi xem bản đồ.` | Bỏ bị động "được ghi nhận". | Thấp |
| `Bạn là thực tập sinh của một phòng giám định đá quý. Mọi câu hỏi được dựng từ chính các bài trên trang,` … `không có con số nào ngoài bài viết; mỗi kết quả đều dẫn về bài để đọc kỹ hơn. Lộ trình đọc đi kèm là loạt bài{' '}` | `Bạn là thực tập sinh phòng giám định. Mọi câu hỏi lấy từ bài trên trang, đọc kèm loạt bài{' '}` + link giữ nguyên `Kiểm định đá quý` + `.` | Một câu dài nối bằng ";". Giữ ý "mọi số liệu từ bài" và link loạt bài. | Thấp |
| `` `Điểm ${td.diem}, đúng ${td.dung}/${td.tong}, kỷ lục chuỗi đúng ${td.chuoiCao}` `` | `` `${td.diem} điểm, đúng ${td.dung}/${td.tong}, chuỗi cao nhất ${td.chuoiCao}` `` | Kỷ lục chuỗi chỉ hiện ở đây (bảng điểm trong lúc chơi sẽ bỏ, xem việc của `do-vui.ts`), nên giữ, chỉ rút chữ. | Thấp |
| `Tiến độ được lưu trên trình duyệt này.` | `Tiến độ lưu trên trình duyệt này.` | Bỏ bị động. | Thấp |
| `Xoá tiến độ, chơi lại từ đầu` | `Xoá tiến độ` | Nút ngắn; hộp xác nhận đã nói rõ hậu quả. | Thấp |
| `Xoá điểm và tiến độ của cả bốn chế độ trên trình duyệt này?` | giữ nguyên | Đủ rõ, là câu xác nhận. | Thấp |
| `description="Trò chơi học ngọc học: kiểm định một viên đá lạ bằng dụng cụ ảo, phân biệt đá thật, tổng hợp, giả, đã xử lý, ôn thuật ngữ và nơi xuất hiện. Mọi câu hỏi lấy từ các bài trên trang."` | giữ nguyên | Meta description cho máy tìm kiếm, độ dài hợp lý. | Thấp |

### 2.2. `src/pages/phong-kiem-dinh/ca-kiem-dinh.astro`

| Chuỗi hiện tại (nguyên văn để tìm) | Chuỗi mới | Lý do | V14? |
|---|---|---|---|
| Đoạn `pkd-mo-dau` bắt đầu `Một khách mang tới viên đá và nói tên của nó. Dùng dụng cụ trên bàn để đo, kết quả tự ghi vào sổ,` … kết thúc `Cách đo theo loạt bài <a href="/chu-de/kiem-dinh-da-quy/">Kiểm định đá quý</a>.` | Mở đầu: `Khách đưa đá và nói tên. Đo bằng dụng cụ trên bàn, sổ tự ghi và gạch nghi vấn không khớp.` Dưới đó `<details class="pkd-luat"><summary>Luật chơi</summary><ul>` với 4 dòng: `Đá thô hay đá gắn nhẫn không dùng được mọi dụng cụ: xem hình thức mẫu trước.` / `Một số đá còn bước nguồn gốc: tự nhiên, tổng hợp hay đã xử lý.` / `Chưa đủ căn cứ thì đóng dấu "Chưa đủ căn cứ, gửi phòng lab": đó cũng là kết luận đúng (` + link `Kiểm định 7` + `).` / `Cách đo theo loạt bài ` + link `Kiểm định đá quý` + `.` | ~90 chữ, 5 câu, 3 link trước khi tới bàn; trên điện thoại phải cuộn. **Không được bỏ** ý "gửi phòng lab cũng là kết luận đúng" (nguyên tắc Kiểm định 7, mục Giới hạn). V15 định bỏ hẳn hộp chữ mở đầu (ca tập); nếu V15 làm thì details này chuyển thành nút "Luật chơi". | Cao (V14 sửa; V15 định làm lại) |
| `Ca khó: nghi vấn là những đá dễ nhầm với mẫu (+50 điểm)` | `Ca khó (+50): nghi vấn dễ nhầm hơn` | Nhãn checkbox, đưa điểm lên trước. | Thấp |
| `Dùng phím số 1–6 để chuyển tới nghi vấn` | `Phím 1–6 chọn nghi vấn` | Ngắn. Ẩn cả nhãn này khi `@media (pointer: coarse)` (đi kèm CSS, không thuộc bảng chữ). | Thấp |
| `Âm thanh dụng cụ` | `Âm thanh` | Đủ nghĩa trong nhóm tuỳ chọn. Gợi ý UI: gom ba tuỳ chọn vào `<details><summary>Tuỳ chọn</summary>`. | Cao (V14 thêm) |
| `Đang dọn bàn thẩm định…` | giữ nguyên | Ngắn, có không khí. | Thấp |
| `Trò chơi cần bật JavaScript. Bạn vẫn đọc được loạt bài` | giữ nguyên | | Thấp |
| `Dụng cụ bày ở mép bàn. Chọn một dụng cụ trên giá để đưa vào giữa.` (dòng 41, trùng `ban-tham-dinh.ts:582`) | `Chọn một dụng cụ trên giá.` | Câu đầu tả điều người chơi đã thấy. Sửa cả hai chỗ cho giống nhau. | Cao |
| `Phím 1–6 chuyển tới nghi vấn. ` (trong `data-goi-y-phim`) | `Phím 1–6 chọn nghi vấn. ` | Đồng bộ nhãn checkbox. | Thấp |
| `Giá trị trong bài của mỗi nghi vấn chỉ hiện sau khi bạn đã đo kênh đó.` | `Đo xong một kênh, số liệu trong bài của kênh đó mới hiện.` | Bỏ "chỉ … sau khi bạn đã", câu ngắn hơn. | Thấp |
| `description="Bàn thẩm định ảo: xoay đá dưới kính lúp, kéo sợi chỉ khúc xạ kế, …` | `description="Bàn thẩm định ảo: đo một viên đá lạ bằng kính lúp, khúc xạ kế, kính phân cực, chất lỏng nặng, đèn UV để gọi đúng tên. Số liệu lấy từ các bài trên trang."` | Rút nhẹ, vẫn đủ từ khoá. Không bắt buộc. | Thấp |

### 2.3. `src/game/ban.ts`

| Chuỗi hiện tại (nguyên văn để tìm) | Chuỗi mới | Lý do | V14? |
|---|---|---|---|
| cachDung kính lúp: `Kéo ngang trên viên đá để xoay, chỉnh núm lấy nét cho ảnh rõ (hoặc lăn chuột trên khung). Bao thể và mặt cát khai chỉ hiện khi vừa đúng nét vừa đúng góc bắt sáng; buông tay khi đã thấy để ghi vào sổ.` | `Kéo để xoay đá, chỉnh núm cho rõ nét. Bao thể chỉ hiện khi rõ nét và đúng góc bắt sáng. Thấy rồi thì buông tay để ghi.` | ~45 chữ, 3 ý nối bằng ";". Giữ ý "đúng nét và đúng góc" vì đó là luật tìm bao thể. | Cao (V15: thaoTac/gợi ý) |
| cachDung khúc xạ kế: `Đá đã được úp mặt bàn lên lăng kính, có giọt dung dịch tiếp xúc. Nhìn qua thị kính (thang bên dưới), kéo sợi chỉ tới mép bóng. Đá lưỡng chiết cho hai mép.` | `Kéo sợi chỉ tới vạch bóng trên thang. Đá lưỡng chiết cho hai vạch.` | Câu đầu bị động và trùng `thaoTac`. "mép bóng" sửa thành "vạch bóng", "dung dịch tiếp xúc" thành "chất lỏng tiếp xúc" (chữ của bài kiem-dinh-2). | Cao |
| cachDung kính phân cực: `Kéo để xoay đá giữa hai kính phân cực bắt chéo. Xoay ít nhất nửa vòng rồi mới kết luận.` | `Kéo để xoay đá giữa hai kính bắt chéo, ít nhất nửa vòng.` | Gộp thành một câu. | Thấp |
| cachDung lưỡng sắc: `Nhìn qua kính (hai ô bên dưới): hai ô cạnh nhau cùng màu hay khác màu. Kéo để xoay kính ít nhất 90°.` | `Kéo để xoay kính ít nhất 90°. Xem hai ô cùng màu hay khác màu.` | Động từ lên đầu. | Thấp |
| cachDung chất lỏng: `Thả đá vào từng cốc chất lỏng đã biết tỷ trọng: nổi, lơ lửng hay chìm.` | `Thả đá vào từng cốc: nổi, lơ lửng hay chìm.` | Nhãn cốc đã ghi tỷ trọng. | Thấp |
| cachDung UV: `Bật đèn sóng dài hoặc sóng ngắn trong phòng tối: đá trơ hay phát quang.` | `Bật sóng dài hoặc sóng ngắn: đá trơ hay phát quang.` | Ngắn. | Cao (V14 thêm hai sóng) |
| thaoTac: `Kính lúp 10×: kéo ngang để xoay đá, lăn chuột để lấy nét` | `Kéo ngang để xoay đá, lăn chuột để lấy nét` | Bỏ tên dụng cụ ở đầu: giá đã hiện tên. Áp cho cả 6 thaoTac (bỏ tiền tố `Tên dụng cụ: `). | Cao (V15 dùng thaoTac làm gợi ý lần đầu) |
| thaoTac: `Khúc xạ kế: đá úp mặt bàn lên lăng kính, đèn vàng chiếu từ phía sau` | `Đá úp mặt bàn lên lăng kính, đèn vàng chiếu từ sau` | Như trên. | Cao |
| thaoTac: `Kính phân cực: đá nằm giữa hai tấm lọc vuông góc, kéo ngang để xoay` | `Kéo ngang để xoay đá giữa hai tấm lọc vuông góc` | Như trên, động từ lên đầu. | Cao |
| thaoTac: `Kính lưỡng sắc: ống kính hướng vào đá, kéo ngang để xoay kính` | `Kéo ngang để xoay kính` | Như trên. | Cao |
| thaoTac: `Chất lỏng nặng: mỗi cốc ghi tỷ trọng của chất lỏng` | `Mỗi cốc ghi tỷ trọng của chất lỏng` | Như trên. | Cao |
| thaoTac: `Đèn UV: treo trên đá, bật đèn thì phòng tắt sáng` | `Bật đèn thì phòng tối lại` | Như trên. | Cao |
| `Kim loại của ổ nhẫn làm sai phép thử tỷ trọng: phải tháo đá ra mới thả vào chất lỏng.` | `Đá còn gắn nhẫn: kim loại làm sai tỷ trọng. Tháo đá trước.` | Hiện trong khung nhỏ trên điện thoại. | Cao (V14 thêm) |
| `Đá thô chưa có mặt phẳng đánh bóng, không áp sát được lên mặt kính khúc xạ kế.` | `Đá thô chưa có mặt phẳng để áp lên khúc xạ kế.` | Ngắn, giữ lý do. | Cao |
| `Chấu giữ đá che mất mặt bàn, không áp được mặt phẳng nào lên kính.` | `Chấu che mặt bàn, không áp được đá lên kính.` | Ngắn. | Cao |
| TEN_KET_LUAN_NG `'Không thấy dấu hiệu tổng hợp hay xử lý'` | `'Không thấy dấu hiệu'` | Nhãn nút 8 chữ, dài gấp đôi ba nút kia. Ý "không thấy dấu hiệu ≠ chưa xử lý" vẫn giữ ở phản hồi (xem 2.4, chuỗi dòng 1415) và ở `NHAC_NG`. Nếu nhãn đứng một mình ở bảng tổng kết thì dùng TEN_NGAN_NG (đã là `không thấy dấu hiệu`). | Cao (V14 thêm) |
| `'Chưa đủ căn cứ, gửi phòng lab'` | giữ nguyên | Chữ con dấu, là nguyên tắc Kiểm định 7. | Cao |
| `` `Không thấy mép bóng nào dưới ${L}: chiết suất vượt thang đo.` `` | `` `Không thấy vạch bóng dưới ${L}: kết quả âm (chiết suất cao hơn chất lỏng tiếp xúc).` `` | Thống nhất với `kiem-dinh.ts` và bài kiem-dinh-2 ("kết quả âm"). `L` = 1,81 lấy từ dữ liệu, không ghi cứng. | Cao |
| `` `Mép bóng ở ${soViet(qs.ri.gt, 3)}.` `` | `` `Vạch bóng ở ${soViet(qs.ri.gt, 3)}.` `` | Thuật ngữ của bài. | Cao |
| `'Chỉ một mép bóng: không thấy lưỡng chiết.'` | `'Chỉ một vạch bóng: không thấy lưỡng chiết.'` | Thuật ngữ. **Kiểm logic:** nhánh `'otl' in qs.ri` cũng rơi vào câu này dù khi đó không thấy vạch nào. Nếu nhánh đó chạy được (hiện `luongChiet === null` thường trả `''` trước), tách riêng thành `'Không đọc được lưỡng chiết: chiết suất vượt thang.'` | Cao |
| `` `Mép thứ hai ở ${…}: lưỡng chiết ${…}.` `` | `` `Vạch thứ hai ở ${…}: lưỡng chiết ${…}.` `` | Thuật ngữ. | Cao |
| `'Tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình).'` (dòng 279) | `'Tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình), trừ khi bị căng.'` và gắn link thuật ngữ căng nội tại nếu khung sổ cho phép | Khẳng định quá chắc: bài kiem-dinh-3 gọi lưỡng chiết dị thường là bẫy lớn với spinel, garnet. Thêm 4 chữ, giữ đúng khoa học. Đồng bộ với `kiem-dinh.ts`. | Thấp |
| `'Bài viết về mẫu này chưa ghi chiết suất.'` và các câu `Bài viết về mẫu này chưa ghi …` | `'Bài chưa ghi chiết suất.'` (tương tự cho tỷ trọng, đa sắc) | Sổ ghi đã là của mẫu này. | Thấp |
| `` `Dưới UV ${ten}: chưa đủ để nói trơ hay phát quang, chưa dùng để loại.${trich(c)}` `` | `` `UV ${ten}: tuỳ mẫu, chưa dùng để loại.${trich(c)}` `` | Ngắn, giống câu đa sắc. | Cao (V14 thêm) |
| `` `Dưới UV ${ten}: mẫu ${…}.${trich(c)}` `` | giữ nguyên | Đủ ngắn. | Cao |
| `` ` Bài viết ghi: “${chu}”.` `` (hàm `trich`) | `` ` Bài ghi: “${chu}”.` `` | Bỏ "viết", đồng bộ với "Bài ghi:" ở danh sách nghi vấn. | Thấp |

### 2.4. `src/game/ban-tham-dinh.ts`

| Chuỗi hiện tại (nguyên văn để tìm) | Chuỗi mới | Lý do | V14? |
|---|---|---|---|
| `NHAC_NG` = `'Soi kính lúp lại để tìm dấu vết tổng hợp hay xử lý, rồi mới kết luận nguồn gốc.'` | `'Soi kính lúp lại tìm dấu vết tổng hợp hay xử lý, rồi kết luận.'` | Ngắn. Chuỗi này cũng đọc qua aria-live (dòng 1368). | Cao (V14 thêm) |
| `'Cảnh 3D bị gián đoạn, chuyển sang hình 2D. Lần thả vào chất lỏng chưa xong nên chưa ghi: thả lại.'` | `'Cảnh 3D gián đoạn, đã chuyển sang 2D. Thả lại vào chất lỏng.'` | aria-live, dưới 15 chữ. | Cao |
| `'Ca khó: nghi vấn là những đá dễ nhầm với nhau'` | `'Ca khó: nghi vấn dễ nhầm hơn'` | Đồng bộ nhãn checkbox. | Thấp |
| `' (không áp được với mẫu này)'` | giữ nguyên | Chữ ẩn cho trình đọc màn hình, đủ rõ. | Cao |
| `'Chọn một dụng cụ trên giá để soi mẫu.'` / `'Dụng cụ bày ở mép bàn. Chọn một dụng cụ trên giá để đưa vào giữa.'` (dòng 582) | cả hai: `'Chọn một dụng cụ trên giá.'` | Xem 2.2. | Cao |
| `` `${g.ten}: không áp được lên mẫu này.` `` | giữ nguyên | Lý do chi tiết đã ở câu từ chối. | Cao |
| `'Ảnh còn mờ: chỉnh núm lấy nét.'` / `'Ảnh đã rõ. Buông tay để ghi vào sổ.'` | `'Ảnh mờ: chỉnh núm lấy nét.'` / `'Đã rõ. Buông tay để ghi.'` | Ngắn. | Cao (V15 sửa dòng ghi nổi) |
| aria-live sau mỗi lần đo (dòng 675–676): `` `Đã ghi: ${cau.join(' ')} ${…`Gạch: ${…}.` : 'Chưa gạch thêm nghi vấn nào.'}${moNg}` `` với `moNg` = `' Đã có thể chọn kết luận nguồn gốc ở phần phản hồi.'` | `` `Đã ghi. ${…`Gạch: ${…}.` : 'Chưa gạch thêm.'}` `` ; `moNg` = `' Mở được bước nguồn gốc.'` | Câu đọc lại cả dòng sổ cộng ba mệnh đề. Câu sổ đã hiện trong sổ ghi; aria-live chỉ báo kết quả. V15 có tiêu chí "mỗi phép đo đọc đúng một câu": nếu V15 đã làm thì bỏ qua dòng này. | Cao |
| `'Chọn một dụng cụ trên giá. Đo bao nhiêu lần cũng được, thứ tự là tuỳ bạn; xem hình thức mẫu trước, vì không phải dụng cụ nào cũng áp được.'` (dòng 692) | `'Chọn một dụng cụ trên giá.'` | ~35 chữ; ý "hình thức mẫu" đã vào details Luật chơi (2.2) và tự báo khi bấm dụng cụ bị chặn. | Thấp |
| `'Thử dụng cụ khác trên giá.'` | giữ nguyên | | Cao |
| `'Kéo trên khung, hoặc dùng thanh trượt bên dưới (phím mũi tên).'` | `'Kéo trên khung, hoặc dùng thanh trượt (phím mũi tên).'` | Bỏ "bên dưới". | Cao |
| `'Trả về như trước'` | `'Đặt lại'` | Nút, động từ ngắn. | Cao |
| `'Bài viết về mẫu này chưa ghi chiết suất, nên thang đo không có gì để đọc.'` | `'Bài chưa ghi chiết suất của mẫu này.'` | Ngắn. | Thấp |
| `'Đọc mép bóng'` | `'Đọc vạch bóng'` | Thuật ngữ bài kiem-dinh-2. | Cao |
| `'Còn mép thứ hai.'` | `'Còn vạch thứ hai.'` | Thuật ngữ. | Cao |
| `'Chưa thấy mép bóng ở chỗ sợi chỉ. Kéo hết thang rồi đọc lại.'` (dòng 997) | `'Sợi chỉ chưa ở vạch bóng. Kéo hết thang rồi đọc lại.'` | Thuật ngữ, câu chủ động. | Cao |
| `` `Đèn UV sóng ${…}: dòng này đã có trong sổ.` `` | `'Dòng này đã có trong sổ.'` | Tên sóng đang hiện trên nút. | Cao |
| `'Chưa có dòng nào. Mỗi phép đo xong sẽ tự ghi vào đây.'` | `'Chưa có dòng nào. Đo xong sẽ tự ghi vào đây.'` | Ngắn. | Thấp |
| `` ` Gạch ${g.length}: ${g.join(', ')}.` `` / `' Chưa gạch thêm nghi vấn nào.'` | giữ / `' Chưa gạch thêm.'` | Ngắn. | Thấp |
| `'Đã đoán, không đúng.'` | `'Đoán sai.'` | Ngắn. | Thấp |
| `` `Bài ghi: ${dong.join('; ')}.` `` | giữ nguyên | Danh sách số liệu, ";" ở đây là ngăn mục, không nối hai ý. | Thấp |
| `` `+${diem} điểm (${chiTiet}).` `` với chiTiet `trừ … cho lần đoán sai`, `cộng 50 cho ca khó`, `` `cộng ${thuongChuoi} thưởng chuỗi đúng` `` | tiêu đề gộp: `` `Đúng: ${dapAn.ten}, +${diem}` `` ; chi tiết điểm: `-30 đoán sai`, `+50 ca khó`, `` `+${thuongChuoi} chuỗi` `` | Một dòng kết quả có điểm (quy tắc 6). | Thấp |
| `` `Đúng: mẫu này là ${dapAn.ten}.` `` | `` `Đúng: ${dapAn.ten}.` `` | Ngắn. | Thấp |
| `` `Chưa đúng: mẫu này không phải ${d.ten}.` `` | `` `Chưa đúng: không phải ${d.ten}.` `` | Ngắn. | Thấp |
| `'Đã đoán sai hai lần nên mẫu này không tính điểm, chuỗi đúng về 0.'` | `'Sai hai lần: mẫu này 0 điểm, mất chuỗi.'` | Ngắn. | Thấp |
| `` `Gợi ý: ${dungCu.join(', ')} tách được mẫu này với ${d.ten}.` `` | `` `Gợi ý: ${dungCu.join(', ')} tách được với ${d.ten}.` `` | Ngắn. | Thấp |
| `` `Sổ ghi đã đủ để loại ${d.ten}. Đọc lại sổ.` `` | giữ nguyên | Ổn. | Thấp |
| `` `Bạn còn ${…} lần đoán.` `` | `` `Còn ${…} lần.` `` | Ngắn. | Thấp |
| `` `Đúng loài: ${da.ten}. Còn nguồn gốc của mẫu.` `` | `` `Đúng loài: ${da.ten}. Còn bước nguồn gốc.` `` | Gọi đúng tên bước. | Cao (V14 thêm) |
| `` `Điểm loài: +${st.diemLoai} (${st.chiTietLoai}). Kết luận đúng nguồn gốc được cộng thêm ${DIEM_NGUON_GOC}; kết luận sai thì mẫu không tính điểm. Chỉ được chọn một lần.` `` (dòng 1341) | `` `+${st.diemLoai} điểm loài (${st.chiTietLoai}). Đúng nguồn gốc +${DIEM_NGUON_GOC}, sai thì mất cả mẫu. Chọn một lần.` `` | 3 ý, ~35 chữ, bị động. Ba review cùng đề xuất. | Cao (V14 thêm) |
| `` `Bài viết về ${da.ten} nêu dấu hiệu nhận ra:` `` | `` `Dấu hiệu theo bài ${da.ten}:` `` | Ngắn. | Cao |
| `'Bài viết cũng ghi:'` | `'Bài còn ghi:'` | Ngắn. | Cao |
| `'Cách nhận ra đá tổng hợp và đá đã xử lý: '` + link `'Kiểm định 7: Tự nhiên, tổng hợp, giả hay đã xử lý'` | `'Đọc '` + link `'Kiểm định 7'` | Link đầy đủ tên bài dài một dòng điện thoại; một link ngắn đủ (quy tắc 6). | Cao |
| `` `Đúng: mẫu này là ${ten}, ${thuong(TEN_KET_LUAN_NG[x])}.` `` | `` `Đúng: ${ten}, ${thuong(TEN_KET_LUAN_NG[x])}.` `` | Ngắn. Khi nhãn tu-nhien rút còn "Không thấy dấu hiệu" (2.3), câu thành "Đúng: ruby, không thấy dấu hiệu." vẫn đọc được. | Cao |
| `` `+${diem} điểm (${st.chiTietLoai}, cộng ${DIEM_NGUON_GOC} cho nguồn gốc).` `` | `` `+${diem} điểm (${st.chiTietLoai}, +${DIEM_NGUON_GOC} nguồn gốc).` `` | Ngắn. | Cao |
| `` `Đúng loài ${ten}, nhưng nguồn gốc chưa đúng.` `` | giữ nguyên | | Cao |
| `` `Bạn chọn “${…}”, kết luận đúng là “${…}”. Mẫu này không tính điểm, chuỗi đúng về 0.` `` (dòng 1403) | `` `Đúng là “${TEN_KET_LUAN_NG[dapAnNg]}”. Mẫu này 0 điểm, mất chuỗi.` `` | Người chơi vừa bấm, không cần nhắc lựa chọn của họ. | Cao |
| `'Mẫu không có dấu hiệu nào trong số bài viết nêu. Không thấy dấu hiệu chưa chứng minh được đá chưa qua xử lý; dấu hiệu bài viết nêu:'` (dòng 1415) | `'Không thấy dấu hiệu nào bài viết nêu. Dù vậy, chưa thể nói đá chưa xử lý. Các dấu hiệu:'` | Phủ định kép rất khó đọc. **Bắt buộc giữ** ý "không thấy dấu hiệu chưa chứng minh chưa xử lý" (Kiểm định 7). | Cao (V14 thêm) |
| `'Trên bàn chưa đủ căn cứ, vì bài viết ghi:'` | `'Chưa đủ căn cứ trên bàn. Bài ghi:'` | Ngắn. | Cao |
| `'Nguồn gốc của mẫu'` (h4) | giữ nguyên | | Cao |
| `` `Bài ${ten}` `` (footer blockquote, tối đa 5 trích) | giữ chữ; gập các blockquote vào `<details><summary>Trích bài</summary>` và giảm còn 3 | Quy tắc 6, mật độ trên điện thoại. | Cao |
| `'Đọc thêm: '` + link Kiểm định 7 tên dài | `'Đọc '` + link `'Kiểm định 7'` | Như trên. | Cao |
| Dấu kết luận: `` `Chưa đủ căn cứ, gửi phòng lab: ${dapAn.ten}` `` / `` `Đã thẩm định: ${…}` `` / `` `Đúng loài ${dapAn.ten}, nguồn gốc chưa đúng: trả mẫu` `` | giữ hai câu đầu; câu ba: `` `${dapAn.ten}: sai nguồn gốc, trả mẫu` `` | Chữ trên con dấu phải ngắn. | Cao |
| `'Khách khai đúng tên đá.'` / `` `Khách khai sai: đây không phải ${ca.khachNoi.ten}.` `` (dòng 1456) | bỏ câu này | Lặp đúng nội dung bảng "Khách khai / Kết quả đo" ngay dưới. | Thấp |
| `` `Bạn đã ghi ${st.thuTu.length} phép đo; mẫu này giải được với ít nhất ${ca.doKho}.` `` (dòng 1461) | `` `Bạn đo ${st.thuTu.length} lần, ít nhất cần ${ca.doKho}.` `` | Bỏ ";". | Cao (V14 sửa) |
| `` `Bài ${t.cua.ten}, mục “${t.ten}”` `` + blockquote cách phân biệt | giữ chữ; gập vào `<details><summary>Cách phân biệt</summary>` | Mật độ. | Thấp |
| `` `Số liệu của ${dapAn.ten} trên trang:` `` + bảng | `<details><summary>Số liệu của ${dapAn.ten}</summary>` + bảng | Mật độ; bảng vẫn còn cho người cần. Dòng `Nguồn: …` giữ nguyên, để ngoài details. | Thấp |
| `'Xem tổng kết ca trực'` / `'Mẫu tiếp theo'` | `'Xem tổng kết'` / `'Mẫu tiếp'` | Nút ngắn. | Thấp |
| `` `Đọc bài ${dapAn.ten}` `` | giữ nguyên | Link duy nhất của phản hồi. | Thấp |
| `'không hỏi'`, `` `đúng (${…})` ``, `` `sai: chọn “${…}”, đúng là “${…}”` `` (cột Nguồn gốc bảng tổng kết) | `'–'`, giữ, `` `sai (đúng: ${…})` `` | Ô bảng hẹp trên điện thoại. | Cao |
| `` `đúng loài, sau ${d.doanSai} lần sai` `` | `` `đúng, sai ${d.doanSai} lần` `` | Ô bảng. | Thấp |
| `` `Thẩm định đúng ${dung}/${caTruc.length} mẫu. Khách khai sai ${khaiSai} lần, bạn phát hiện ${batSai}. ${gon} mẫu giải bằng số phép đo ít nhất.` `` (dòng 1529) | `<dl>` ba dòng: `Đúng` / `` `${dung}/${caTruc.length}` ``; `Bắt được khai sai` / `` `${batSai}/${khaiSai}` ``; `Ít phép đo nhất` / `` `${gon} mẫu` `` | Ba câu số liệu liền nhau khó đọc. | Thấp |
| `'Mỗi tên đá dẫn tới bài viết của nó, để đọc lại điều vừa đo.'` | bỏ | Link tự nói điều đó. | Thấp |
| `'Mở ca trực mới'` | giữ nguyên | | Thấp |
| `'Không tạo được ca mới. Tải lại trang để thử lại.'` | `'Không tạo được ca mới. Tải lại trang.'` | Ngắn. | Thấp |

### 2.5. `src/game/kiem-dinh.ts` (chữ dấu hiệu theo nghi vấn, hiện ở "Bài ghi" và chế độ cũ)

| Chuỗi hiện tại (nguyên văn để tìm) | Chuỗi mới | Lý do | V14? |
|---|---|---|---|
| `'Không đọc được: chiết suất của mẫu vượt thang khúc xạ kế.'` | `'Không đọc được: chiết suất vượt thang.'` | Ngắn. | Cao |
| `'Bài viết về mẫu này chưa ghi kết quả của dụng cụ này.'` | `'Bài chưa ghi kết quả này.'` | Ngắn. | Thấp |
| `` `Không thấy vạch bóng nào dưới ${L}: chiết suất cao hơn chất lỏng tiếp xúc (kết quả âm).` `` | `` `Không thấy vạch bóng dưới ${L}: kết quả âm (chiết suất cao hơn chất lỏng tiếp xúc).` `` | Đưa tên gọi của bài lên trước; dùng **cùng một câu** với `ban.ts` (2.3). | Cao |
| `` ` Có mẫu không thấy vạch nào dưới ${L} (chiết suất vượt thang đo).` `` | `` ` Có mẫu cho kết quả âm.` `` | Thống nhất cách gọi vượt thang. | Cao |
| `'Chỉ một vạch bóng, không đổi khi xoay mẫu: không có lưỡng chiết.'` | `'Chỉ một vạch bóng, không đổi khi xoay mẫu: không thấy lưỡng chiết.'` | Bài kiem-dinh-2 cảnh báo một vạch chưa chắc đẳng hướng: "không thấy", không phải "không có". | Cao |
| `' Có nguồn ghi không có lưỡng chiết.'` | giữ nguyên | Đây là chuyện nguồn ghi, đúng. | Thấp |
| `'Giữ tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình).'` | `'Tối suốt vòng xoay: đá đẳng hướng (hệ lập phương hoặc vô định hình), trừ khi bị căng.'` | Đồng bộ với `ban.ts` (2.3) và lời rào ở quy tắc 9. | Thấp |
| `'Sáng tối bốn lần mỗi vòng: đá dị hướng (không thuộc hệ lập phương).'` | giữ nguyên, và sửa `ban.ts` cho giống câu này | Hai file đang lệch nhau ("(không thuộc hệ lập phương)" chỉ có ở đây). | Thấp |
| `'Mẫu trơ dưới đèn UV, không phát quang.'` | `'Mẫu trơ dưới đèn UV.'` | "trơ" đã nghĩa là không phát quang. | Cao |
| `'Thấy mặt cát khai phẳng dưới kính lúp: cát khai rõ.'` | giữ nguyên | | Thấp |
| `'Kết quả tuỳ mẫu hoặc các nguồn ghi khác nhau, chưa dùng để loại nghi vấn.'` | `'Tuỳ mẫu hoặc nguồn ghi khác nhau, chưa dùng để loại.'` | Ngắn. | Thấp |
| `` `Tuỳ mẫu: có thể ${…}, vì khoảng tỷ trọng của loại đá này trùm mức ${d}.` `` | `` `Tuỳ mẫu: có thể ${…} (tỷ trọng quanh ${d}).` `` | Vế "trùm mức" khó hiểu. | Thấp |

## 3. Điều không được đổi khi rút gọn

- Mọi con số (chiết suất, tỷ trọng, giới hạn thang `L`, điểm 100/30/50) giữ nguyên, lấy từ biến.
- Ba lời rào ở quy tắc 9: "không thấy dấu hiệu ≠ chưa xử lý", "gửi phòng lab là kết luận đúng", "đẳng hướng có thể do căng".
- Câu chủ quyền Hoàng Sa, Trường Sa ở chú thích bản đồ (chế độ Đá này từ đâu).
- Link về bài nguồn: mỗi phản hồi còn ít nhất một link.

## 4. Kiểm sau khi áp

1. `grep -rn "mép bóng\|dung dịch tiếp xúc" src/game src/pages/phong-kiem-dinh` trả rỗng.
2. Chơi một ca ở 375px: thấy bàn thẩm định mà không cuộn qua đoạn mở đầu; phản hồi mỗi mẫu tới nút "Mẫu tiếp" trong một màn hình khi các details đóng.
3. Trình đọc màn hình: mỗi lần đo đọc một câu ngắn.
4. `npm run kiem` và `npm run build` xanh.
