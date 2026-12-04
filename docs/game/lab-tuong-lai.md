# Lab tương lai: bàn phân cấp chất lượng (thiết kế)

Chế độ sau V16. Dựa trên ghi chép `lab-tuong-lai-nghien-cuu.md`. Chưa có code.

## Mục tiêu

Ca kiểm định hỏi "đá gì". Bàn phân cấp hỏi "đá này tốt tới đâu": màu, độ sạch, giác cắt, khối lượng. Người chơi học đọc báo cáo kim cương và cách đánh giá đá màu, rồi đọc tiếp bài trên site.

## Nguyên tắc

- **Nguồn ở bài.** Thang cấp, tên cấp, kỳ vọng độ sạch theo loài phải có trong bài trước (`danh-gia-chat-luong-da-mau`, `doc-bao-cao-kim-cuong`, `carat-kich-thuoc-va-can-nang`, `mau-sac-da-quy`, `kieu-cat-da-quy`), có `nguon`. Game chỉ đọc lại và link về bài, không in nguồn.
- **Không bịa.** Bài chưa có thang thì game không chấm phần đó. Kim cương màu (Fancy…) chưa có đủ bậc trong nguồn nên chưa làm.
- **Cấp trong game.** Phiếu ghi "Phiếu luyện tập, không phải chứng thư". Không ghi "cấp GIA", không dùng logo hay tên bộ màu thương mại (GemSet, GemeWizard).
- **Màu mẫu là minh hoạ.** Đá mẫu so màu sinh bằng code, ghi rõ là xấp xỉ.
- Giữ luật V15: game không chấm hộ giữa chừng, sổ chỉ ghi kết quả đo, phản hồi sau khi chốt.

## Vòng chơi (một mẫu, 1–2 phút)

1. Nhận mẫu đã biết tên (đá rời, đã mài). Phiếu ghi loài, kiểu cắt.
2. Qua bốn trạm theo thứ tự bất kỳ. Mỗi trạm ghi một dòng sổ.
3. Chốt phiếu: một cấp cho mỗi yếu tố.
4. Màn kết: bảng "bạn chấm / cấp của mẫu", lệch bao nhiêu bậc, một link bài.

## Bốn trạm

| Trạm | Dụng cụ | Người chơi làm | Chấm |
|---|---|---|---|
| Màu | Hộp đèn nền xám trung tính, đèn cố định, môi trường 3D tắt | Kim cương: kéo mẫu dọc khay đá mẫu, đặt vào chỗ khớp nhất. Đá màu: chọn ô gần nhất trong lưới tông × độ bão hoà của một sắc | Đúng nếu lệch ≤ 1 bậc |
| Độ sạch | Kính lúp lấy nét (dùng lại bàn thẩm định) | Tìm bao thể, đánh dấu trên sơ đồ mặt trên, rồi chọn cấp | Kim cương theo thang FL…I3; đá màu theo kỳ vọng của loài (Type I/II/III, theo bài) |
| Giác cắt | Cảnh khúc xạ hiện có, đáy nông hoặc sâu | Xoay đá, chọn "cửa sổ / tắt sáng nhiều / cân đối" | Chỉ ba bậc thô; không giả thang Excellent–Poor |
| Khối lượng | Cân carat, thước kẹp | Cân, đọc số; tuỳ chọn ước khối lượng từ kích thước và `tyTrong` rồi so với cân | Đúng nếu đọc và làm tròn đúng; dạy carat là khối lượng |

Mẫu sinh từ hạt giống như Ca kiểm định (`?ca=<mã>`), để làm lại đúng mẫu.

## Dữ liệu

- Đọc từ bài: thang màu kim cương D–Z, thang độ sạch, ba yếu tố màu (sắc, tông, độ bão hoà), lỗi cửa sổ và tắt sáng.
- Trường mới trong Keystatic (nhóm "Phân cấp (game)", sửa cả `keystatic.config.ts` và `src/content.config.ts`), chỉ điền khi bài có nguồn:
  - `loaiDoSach`: I / II / III / nhiều loại; `loaiDoSachGhiChu` cho đá chia theo màu (tourmaline).
  - `baoTheDienHinh`: danh sách {kieu, moTa} lấy từ mục "Nhận biết & kiểm định".
- Collection `mauSoMau` cho đá mẫu so màu (tên bậc, màu hex, ghi chú "màu minh hoạ"), để designer chỉnh qua giao diện.
- Thuật ngữ cần thêm (kiểm trùng trước): tông, độ bão hoà, cửa sổ, vùng tắt sáng, đá mẫu so màu, Dcl.

## Bản đầu

Kim cương không màu (màu, độ sạch, khối lượng) và đá màu Type I (màu, độ sạch). Giác cắt sau, khi cảnh khúc xạ đổi được độ sâu đáy.

## Còn treo

- Bảng Type I/II/III mới có bản tóm tắt của IGS; tìm trang GIA hoặc G&G trước khi điền `loaiDoSach`.
- Trang GIA "Colored Gemstone Value Factors" cần đọc lại trước khi dùng.
- Cách đặt kim cương khi so màu (úp mặt bàn trên nền trắng) cần nguồn trước khi viết vào bài.
