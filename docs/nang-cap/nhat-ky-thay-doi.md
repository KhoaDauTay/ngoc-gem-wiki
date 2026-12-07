# Nhật ký thay đổi v7 → v8.6

Tất cả lên `main` ngày 2026-12-07. Bản deploy v8.6 chưa được xem lại.

| Tag | Commit | Tệp đổi | Dòng thêm / bớt |
|---|---|---|---|
| v7 | 72642a9 | 83 | +2665 / −357 |
| v8 | 7975d7e (gồm 57e8c30, 4e04611, 959a2fb) | 108 | +2255 / −322 |
| v8.5 | 676958f | 20 | +1851 / −59 |
| v8.6 | 322f1c9 | 50 | +555 / −155 |

## v7 (72642a9)
- Luyện mỏ có nghi vấn là đá ngoài mỏ.
- Tên ở chợ (`tenKhac`), mục "Đọc tiếp", mục lục nổi.
- Số ở đầu trang đá khớp với bảng thông số.
- Mắt mèo chạy theo đèn thật.

## Giữa v7 và v8
- **57e8c30** Sapphire: bỏ tên "Saphia" và nguồn VnExpress.
- **4e04611** Tên đá: tên chính là tên quốc tế (Ruby, Amethyst, Jadeite…), tên Việt (`tenViet`) hiện dưới.
  - 21 đá đổi tên, thêm Sapphire có tên Việt "Lam ngọc".
  - Bài garnet mangan dùng tên Spessartine.
  - Nhóm cũng có `tenViet`: Garnet, Quartz, Amphibole, Pyroxene.
  - Game và tìm kiếm nhận cả tên Việt.
- **959a2fb** Kho: tên Việt dưới tên chính ở kiểu danh sách và bảng.

## v8 (7975d7e)
- Tên Việt hiện khắp trang và trong game (`src/ten-da.ts`: `tenDayDu`, `tenHaiDong`).
- Luyện theo nhóm khoáng vật.
- Mục lục ở trang nhóm và trang mỏ.
- Tìm kiếm: đoạn trích không lộ khối chữ bỏ dấu.
- Trang 404 gợi ý bài theo đường dẫn.
- Đá thô dựng nhanh hơn.

## v8.5 (676958f)
- **Lab không bôi chữ khi kéo:** trong game và Xưởng, rê hay kéo chuột không còn bôi xanh chữ, ảnh không bị kéo ra ngoài. Ô nhập chữ vẫn chọn được.
- **Bàn phân loại, bàn phân cấp:**
  - có animation khi thả đá, chuyển trạm;
  - có lớp 3D mới (khay, đá, máy quay);
  - tự tắt 3D khi máy yếu, không có WebGL2, bật giảm chuyển động hoặc tiết kiệm dữ liệu.
- **Kính lúp như thật:** đổi tiêu cự có độ nhoè sâu, đèn soi chạy theo con trỏ, thị sai khi xoay, viền tối quanh thị trường.
- **Sửa theo lượt test:**
  - bàn phân cấp hết lỗi `baoTrangThai is not a function`;
  - thước kẹp luôn báo số đo;
  - nhãn của so màu không tràn khung;
  - Tsavorite không còn bị nhận nhầm là Garnet;
  - khoảng trắng trong thẻ đá và tiêu đề thuật ngữ.

## v8.6 (322f1c9)
- **Tìm kiếm:**
  - đoạn trích không còn lộ chữ bỏ dấu;
  - gõ hai từ trở lên thì bài có đủ cụm đứng đầu;
  - ô lọc Kho chỉ ra đá có đủ mọi chữ đã gõ.
- **Chuyển trang:** hiệu ứng chuyển cảnh chỉ bật ở trang chủ, `/da/` và trang đá, để hết lỗi "Page already revealed".
- **Game:**
  - đo thử, ca tập, luyện không ghi vào Sổ mẫu;
  - thả chất lỏng lỗi giữa chừng không khoá nút;
  - nhiều tab không ghi đè tiến độ nhau.
- **3D:**
  - Kho xem trước dựng lại khi mất WebGL;
  - bàn phân loại ở màn 375 xếp 2 hàng khay, nhãn to hơn, máy quay không cắt khay.
- **Trang và Xưởng:**
  - giữ focus bàn phím khi đổi đá;
  - đổi đá nhanh không dựng chồng hai phiên;
  - trang so sánh gộp "Cách phân biệt" theo cặp;
  - `/mo/` không lỗi khi `#` sai dạng.
- **Nội dung:**
  - moissanite độ cứng 9,25;
  - thuật ngữ "Khối nhân (thể tù)";
  - Bình Thuận phát hiện năm 1991;
  - Phú Thọ theo tỉnh sau sáp nhập 2025;
  - howlite có tên Việt "Đá bạch tùng";
  - sửa chính tả oxit/phosphat và khoảng 10 lỗi câu chữ.

## Sau v8.6 (4ba5e9e)
- **Bàn phân loại dễ dùng hơn:**
  - kết quả hiện ngay dưới mẫu vừa đo, có mũi nhọn chỉ lên mẫu, không dồn xuống cuối bàn;
  - bấm mẫu khi chưa cầm dụng cụ: lời nhắc cũng hiện ngay dưới mẫu;
  - màn rộng: cột dụng cụ dính đầu màn khi cuộn qua các khay;
  - điện thoại: dụng cụ thành dải nút cuộn ngang dính đầu màn;
  - sửa lỗi có sẵn: vùng khay ở điện thoại bị cắt chiều cao;
  - link "Mở đèn UV" giữ đúng chữ hoa.

## Gỡ hai dụng cụ Xưởng
- Bỏ hẳn **thước kẹp** và **mô hình giác cắt**: Xưởng còn 14 dụng cụ.
- Bàn phân cấp còn 5 trạm (bỏ trạm Giác cắt); trạm Khối lượng chỉ còn cân carat.
- Link cũ của hai dụng cụ chuyển về trang Xưởng.

## Sửa UI/UX theo lượt review toàn site
- 7 agent soát ở màn rộng và điện thoại, tìm ra 61 lỗi; phần lớn là phản hồi hiện xa chỗ thao tác.
- **Menu điện thoại:** xuống hàng riêng, đủ 5 mục, không cuộn ngang.
- **Xưởng:**
  - sân khấu và dòng kết quả vừa một màn; điện thoại có sân khấu dính đầu màn khi đang chỉnh núm;
  - chọn đá thì cuộn về sân khấu; "So với…" chỉ còn một danh sách;
  - nhãn kính lọc Chelsea, kính hiển vi, cân carat rõ trạng thái.
- **Hai bàn:**
  - kết quả bàn phân loại trải đủ bề rộng; máy quay 3D thấy đủ khay và nhãn;
  - bàn phân cấp trên điện thoại gọn hơn; nút kính lúp đổi nhãn theo trạng thái.
- **Ca kiểm định:**
  - đầu trang gọn; màn kết ghi rõ kết luận và lời khai của khách, nút "Mẫu tiếp" lên trên;
  - bảng núm báo "Đã ghi vào sổ"; nút −/+ giữ để chạy nhanh;
  - "Kết luận" thay "Đóng dấu".
- **Kho:** nút mở trang luôn hiện trong khung xem trước; bảng gọn cột khi có khung xem trước; danh sách thẳng hàng; ngăn kéo thư mục khoá cuộn.
- **Trang khác:** so sánh không tràn ở 375; bảng nhóm gọn cột nhãn; Lịch sử có tên dụng cụ trên dòng, ô lọc phản hồi khi gõ; nút Mục lục nổi tự ẩn khi cuộn xuống.
- **Bao thể nằm trong đá:** vùng bao thể co theo đúng khối đá (tinh thể dài, đá thô nằm ngang, cabochon); đã kiểm mọi dạng khối.

## Mỏ, bản đồ, thuật ngữ (e550f91)
- **/mo/:** chọn đá ở phần "Thêm" thì cuộn tới bản đồ; danh sách mỏ Việt Nam nổi hoặc mờ theo đá đang lọc.
- **Bản đồ thế giới:** chạm gần chấm là chọn; thẻ nơi đó hiện ngay dưới bản đồ.
- **Bản đồ mỏ Việt Nam:** nhãn mỏ gần nhau xếp thành cột, không đè nhau.
- **/thuat-ngu/:** thanh A–Z nhảy đúng chỗ, đánh dấu chữ đang đọc.
- **Đá này từ đâu:** bản đồ kết quả phóng vào các chấm; nhãn link đúng đích.

## Nối Đọc – Xưởng – Ca, tra theo số đo
Làm theo báo cáo review sản phẩm (`docs/nang-cap/review-san-pham.md`).
- **Bản đồ thông số `/ban-do-thong-so/`:** 107 đá thành hộp trên hai trục chiết suất × tỷ trọng; kéo khung "vùng đo của tôi" để thấy đá nào còn lại. Nhận `?cs=&tt=` (số hoặc khoảng) và `?da=a,b`.
- **Tra theo số đo trong Kho:** thư mục mới, `/da/?cs=1.76&tt=4`; dung sai sửa được; nhận khoảng `tt=3.05-3.33` (từ chất lỏng nặng). Ô lọc tìm cả tên ở chợ.
- **Trang đá:** nút "Đo" ở mỗi hàng đo được trong bảng kiểm định, mở thẳng dụng cụ Xưởng; mục Dễ nhầm có "Đặt cạnh nhau trong Xưởng"; khối Thử trong Xưởng xếp theo thứ tự bảng của bài.
- **So sánh:** khối "Đặt cả hai lên dụng cụ"; dải chiết suất, tỷ trọng trên cùng một trục; thêm hàng lưỡng chiết, đa sắc, phát quang, cát khai.
- **Xưởng:** sau khi tự đọc ra số, có link "Đá nào có số này" (theo số người dùng đọc). Trang mới **Đo ở nhà**: cân thuỷ tĩnh bằng cân của mình, có sai số.
- **Nối:** thẻ Thử dụng cụ trong bài hiện dấu đã thử; loạt bài kiểm định có dòng "Tự đo ở Xưởng"; màn kết khi kết luận sai có link so sánh hai đá; Thật hay giả có "Soi ở kính hiển vi".
- **Thang số:** trang thuật ngữ đo được (chiết suất, tỷ trọng…) và trang nhóm có thang các đá; gõ "1,76" ở ô tìm kiếm có dòng tra đá theo số.
- **Lịch sử:** kiểu xem "Theo đá", mỗi đá một thẻ, ô trống là dụng cụ chưa thử.
- **Hai bàn:** bàn phân loại làm mờ dụng cụ bài chưa ghi; phiếu bàn phân cấp được lưu, in được.

## Sửa sau lượt kiểm bản chạy thật (7bf5c20)
- Kho báo bằng chữ khi số đo ngoài khoảng hợp lý.
- Dung sai đi theo link dưới dạng khoảng (`?tt=3.93-4.07`), Kho và bản đồ thông số ra đúng kết quả đã thấy.
- Thang số không còn lọt vào đoạn trích tìm kiếm.

## Phòng lab trên web: mẫu giả định, hồ sơ, bàn đôi, tủ phụ
- **Mẫu giả định** ở khúc xạ kế, chất lỏng nặng, cân thuỷ tĩnh, kính phân cực: tự kéo chiết suất, lưỡng chiết, tỷ trọng, quang tính để xem dụng cụ phản ứng. Nhãn "không phải đá thật" luôn hiện; không ghi Lịch sử.
- **Hồ sơ mẫu vật** (`/phong-kiem-dinh/ho-so/`): một viên đi qua mọi dụng cụ; phiếu đặt cột "Bạn đọc" cạnh "Bài ghi" để tự so, không chấm; in và chia sẻ bằng link.
- **Bàn đôi** (`/phong-kiem-dinh/xuong/ban-doi/?a=&b=`): một cặp dễ nhầm qua chuỗi dụng cụ, tự đánh dấu "Thấy khác / Không thấy khác"; vào từ so sánh, trang đá, Xưởng.
- **Ca kiểm định:** tủ dụng cụ phụ (quang phổ, Chelsea, cân thuỷ tĩnh), tên mẫu được che, kết quả ghi Sổ, không chấm điểm, giữ được khi tải lại; màn hẹp có thị kính lớn chiếm cả bàn.
- **3D:** đá không còn tối trong kính lúp ở bậc Thấp; số trên thang thị kính khúc xạ kế lớn và sắc hơn.
- **/mo/?da=** mở thẳng đá ở phần "Hiện thêm" thì cuộn tới bản đồ.

## Kiểm kiểu
- Cài `typescript`, `@astrojs/check`, `@types/node`, `@types/three` (chỉ lúc phát triển). Lệnh mới `npm run kieu`.
- Lần chạy đầu 458 lỗi, phần lớn do thiếu khai báo kiểu; sửa hết còn 0. Một lỗi thật: tuỳ chọn `maxLeafSize` của three-mesh-bvh không tồn tại nên vốn bị bỏ qua; bỏ đi, hình 3D không đổi.

## Thư viện đợt A và B (theo docs/nang-cap/thu-vien.md)
- **Chuyển trang:** cả site hoà mờ ngắn giữa hai trang (View Transitions, không thêm gói). Từ kho vào trang đá thì icon và tên đá bay lên đầu trang. Người bật giảm chuyển động thì không có hiệu ứng.
- **Kho:** đổi thư mục, kiểu xem, cách xếp, bật/tắt xem trước, chọn đá thì hoà mờ; gõ lọc vẫn cập nhật thẳng.
- **Hộp Mục lục, chú giải thuật ngữ:** hiện/ẩn hoà mờ. **Thanh tiến độ đọc** 3px ở đỉnh trang đá (màu đá) và trang chủ đề.
- **Lưu trữ:** Lịch sử, hồ sơ mẫu vật, phiếu bàn đôi, phiếu bàn phân cấp chuyển sang IndexedDB (`idb-keyval`, `src/game/kho-lon.ts`), tự chép dữ liệu cũ, giữ bản localStorage; nhiều tab tự đồng bộ.
- **Gỡ lỗi 3D:** `?debug=gui` hiện FPS, thời gian CPU/GPU (`stats-gl`) và bảng chỉnh bậc, độ sáng, tán sắc, lượt nảy (`lil-gui`); chỉ tải khi có cờ.
- **Không dùng troika-three-text:** không đọc được font woff2 của site, thiếu font thì tải từ CDN; chữ canvas hiện đã đủ sắc.

## Còn treo
- Chưa xem bản deploy v8.6.
- Chưa chụp ảnh mẫu 3D để so sánh.
- 17 đá chưa có bao thể vì chưa có nguồn.
- Lỗi kéo sợi chỉ ở khúc xạ kế chưa tái hiện được.
- Hồ sơ mẫu vật chưa dùng cho mẫu của ca kiểm định.
- Chuyển trang in "Page already revealed" ở console trong khung trình duyệt kiểm thử; chưa thấy trên Chrome thường. Nếu có thì thu hẹp lại về kho và trang đá (`Base.astro`).
- Bàn đôi chưa có thử độ cứng, bút thử kim cương, hộp so màu (ba dụng cụ chỉ vẽ một đá).
