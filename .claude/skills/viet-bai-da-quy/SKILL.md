---
name: viet-bai-da-quy
description: Use when writing, editing, or reviewing a Vietnamese article about a gemstone or gemology topic for this website (bài đá quý, viết bài ngọc, trang chi tiết đá, thạch anh, ruby, sapphire, ngọc bích, spinel, gemstone page, mineral article). Gives the fixed article template, sourcing rules, Vietnamese terminology, and how to separate science from cultural belief.
---

# Viết bài đá quý (tiếng Việt)

Mỗi bài = một file `src/content/da/<slug>.mdoc` (Markdoc). Designer soạn qua trang **/keystatic** (`npm run dev`); khi Claude viết bài thì tạo đúng file đó với frontmatter khớp `keystatic.config.ts` và `src/content.config.ts`. Nội dung lấy **từ sách** (ngọc học quốc tế: GIA, Gems & Gemology…), viết lại bằng lời mình. Nhóm khoáng vật viết ở `src/content/nhom/`, mỏ Việt Nam ở `src/content/mo/` — cùng quy tắc nguồn.

## Quy trình
1. Xác định **nguồn sách** (tên sách, tác giả, trang); danh sách gợi ý ở [sach-tham-khao.md](sach-tham-khao.md). Không có nguồn thì hỏi, không viết từ trí nhớ.
2. Số liệu ngọc học (công thức, độ cứng Mohs, chiết suất RI, tỷ trọng SG, hệ tinh thể) **chỉ** lấy từ nguồn. Thiếu thì để trống trường đó, không đoán.
3. Viết phần thân theo khung bên dưới; chi tiết chưa kiểm chứng thì bỏ ra và báo lại cho chủ dự án (Markdoc không có comment ẩn kiểu HTML).
4. Ảnh: chèn inline theo thứ tự đọc `![chú thích](/images/thu-vien/<ma>/anh.jpg)` (tự thành `<figure>` bấm phóng to) và để `thuVien: []`; hoặc ghi mã ảnh (tên file trong `src/content/thu-vien/`, bỏ `.yaml`) vào `thuVien` để hiện ở "Bộ ảnh". Ảnh mới thì thêm một mục vào thư viện trước.
5. Bài thuộc loạt: **không** gõ tay mục "Trong loạt bài" — thêm bài vào loạt ở Keystatic > Sắp xếp > Loạt bài (file `src/content/loat-bai/<loat>.yaml`, mục `{discriminant: da|chuDe|nhom, value: <slug>}` đúng vị trí). Trang tự hiện danh sách đánh số + bài trước/sau. Cuối thân bài giữ dòng `Bài gốc: [..](link fanpage)` nếu có.
6. Chạy `npm run build` để chắc schema hợp lệ, rồi rà checklist cuối file.

## Frontmatter (khớp schema — đổi schema thì sửa cả hai file config)
```yaml
---
ten: Thạch anh tím
tenEn: Amethyst
nhom: thach-anh                # slug trong src/content/nhom/ (bỏ trống nếu là loài riêng)
moTa: 1–2 câu hiện ở thẻ danh sách.
mau: '#7B4FA0'                 # màu nhận diện lấy từ viên đá
kieu: tinh-the                 # kiểu icon, xem KIEU_CAT trong src/lua-chon.ts
mauSac: [tim]                  # giá trị trong MAU_SAC (src/lua-chon.ts), dùng cho bộ lọc màu
thuVien: []
thongSo:                       # khối KHOA HỌC — chỉ số liệu từ sách
  congThuc: SiO₂
  doCung: '7'
  chietSuat: '1,544–1,553'
  tyTrong: '2,65'
  heTinhThe: Ba phương         # một trong các lựa chọn trong keystatic.config.ts
  anh: ánh thuỷ tinh
mo: [luc-yen]                  # slug trong src/content/mo/
deNham:                        # đá dễ nhầm + cách phân biệt (có nguồn)
  - ten: Fluorite tím
    cachPhanBiet: Mềm hơn nhiều (Mohs 4), chiết suất thấp hơn.
xuLy: Nung nhiệt phổ biến; có thạch anh tím tổng hợp.
tinNguong: |-                  # khối TÍN NGƯỠNG — hiện trong khung riêng có lời lưu ý
  Theo quan niệm phong thủy…
nguon:
  - sach: Gemstones of the World
    tacGia: Schumann, Walter
    trang: '12–15'
---
```
(Số trên chỉ minh hoạ định dạng — luôn thay bằng số trong sách.)

**Quy ước trường `trang`:**
- Luôn là chuỗi. Giá trị chỉ gồm chữ số **bắt buộc** có nháy (`trang: '142'`), vì không nháy thì YAML đọc thành số và build hỏng. Khoảng trang dùng gạch "–" (en dash), không dùng "-", không viết "tr." hay "pp.": `'233–245'`.
- Chỉ ghi trang được dẫn: sách và bài tạp chí đều ghi trang chứa ý được dẫn (`'237'`). Bài tạp chí dẫn cả bài thì ghi khoảng trang của bài (`'233–245'`). Không ghép hai dạng trong một giá trị; `npm run kiem` cảnh báo khi có "tr."/"pp." hay gạch "-".
- Nguồn không có số trang (trang web GIA, LMHC Information Sheet, văn bản pháp luật) thì bỏ trường `trang`.
- Chỉ ghi số trang đã thấy tận mắt trong bản gốc; không thấy thì để trống.

Chạy `npm run kiem` trước khi lưu bài (phải không có lỗi).

`deNham` và `xuLy` đã là trường riêng thì thân bài chỉ viết thêm chi tiết, không lặp lại.

## Khung phần thân (giữ thứ tự, dùng `##` cho từng mục)
Thông số, tín ngưỡng và nguồn đã là trường riêng, **không** viết lại trong thân bài.
1. **Mở đầu** — 2–3 câu, không cần tiêu đề: viên đá này là gì, vì sao đáng biết.
2. **Màu sắc** — nguyên tố gây màu, xử lý nhiệt/nhân tạo thường gặp.
3. **Hình thành & nguồn gốc** — magma / biến chất / trầm tích; mỏ thế giới; mỏ ở Việt Nam nếu có (chọn ở trường `mo`).
4. **Nhận biết & phân biệt** — bao thể đặc trưng, đá tổng hợp (tóm ý ở `deNham`, `xuLy`).
5. **Lịch sử** (tuỳ chọn) — viên nổi tiếng, chuyện thú vị; chi tiết Việt Nam chỉ khi có nguồn, không bắt buộc.
6. **Chăm sóc** — vệ sinh, tránh nhiệt/hoá chất, cách cất giữ.

## Khối chèn trong thân bài (nút "+" hoặc "/" trong Keystatic)
Tên thẻ ở `markdoc.config.mjs` phải trùng `keystatic.config.ts` (`khoiChen`).
- **Thuật ngữ** (mark inline): `{% tu muc="bao-the" %}bao thể{% /tu %}` — `muc` là slug trong `src/content/thuat-ngu/`; thuật ngữ chưa có thì thêm file yaml (ten, tenEn, dinhNghia, nguon) trước. Đánh dấu lần đầu xuất hiện.
- **Chú thích**: `{% chuThich loai="meo" %}…{% /chuThich %}`, `loai` = `luu-y` | `meo` | `canh-bao` (cảnh báo khi mua).
- **Thẻ đá**: `{% theDa da="opal" /%}` — thẻ tóm tắt, link sang trang đá.
- **So sánh đá**: `{% soSanh da=["thach-anh-tim", "thach-anh-vang"] /%}` — bảng thông số 2–3 đá, tự lấy từ trang đá.

Trường `tinNguong`: mệnh ngũ hành, luân xa, cung hoàng đạo. Không viết "chữa bệnh", "trị mất ngủ" như sự thật — dùng "theo quan niệm…". Trang tự thêm câu lưu ý "không phải kết luận khoa học".

## Bài chủ đề (`src/content/chu-de/<slug>.mdoc`)
Dùng khi nội dung chung cho nhiều loại đá (hiệu ứng quang học, luân xa, đá tháng sinh…). Bài về một nhóm khoáng vật (garnet, beryl…) viết ở `src/content/nhom/`, không phải chủ đề.
- `loai`: `khoa-hoc` | `van-hoa` | `tin-nguong`. Chủ đề phong thủy/luân xa/cung hoàng đạo **luôn** là `tin-nguong`.
- `thuVien`: mã ảnh trong Thư viện ảnh (ưu tiên). `boAnh` chỉ dùng cho ảnh tải riêng cho bài; chú thích đặt trong ngoặc kép.
- `daLienQuan`: slug các bài trong `src/content/da/`; trang đá sẽ tự hiện link ngược.
- Thân bài vẫn theo quy tắc nguồn sách và giọng văn bên dưới.

## Thuật ngữ
- Lần đầu nhắc: tên Việt + tên Anh trong ngoặc — "thạch anh tím (amethyst)". Sau đó chỉ tên Việt.
- Dùng dấu phẩy thập phân kiểu Việt: `2,65`, `1,544`.
- Bảng tên thống nhất (bổ sung từ sách khi gặp):

| Việt | Anh |
|---|---|
| Hồng ngọc | Ruby |
| Lam ngọc | Sapphire |
| Ngọc lục bảo | Emerald |
| Thạch anh tím | Amethyst |
| Spinel (giữ tên gốc) | Spinel |
| Ngọc bích (jadeit / nephrit) | Jade |
| Ánh sao | Asterism |
| Mắt mèo | Chatoyancy |
| Bao thể | Inclusion |
| Chiết suất | Refractive index |
| Tỷ trọng | Specific gravity |

## Giọng văn
- Câu ngắn, chủ động, như người kể chuyện am hiểu — không văn quảng cáo bán đá.
- Mỗi đoạn ≤ 4 câu. Dùng tiêu đề phụ để người đọc lướt được.
- Không dùng tiếng lóng thị trường ("đá xịn", "hàng víp").

## Checklist trước khi xong
- [ ] Có nguồn sách cho mọi số liệu; không còn số "từ trí nhớ".
- [ ] Đã điền `nhom`, `mauSac`, `mo` (nếu có); thuật ngữ khó đã gắn mark Thuật ngữ.
- [ ] Bài thuộc loạt đã được thêm vào Loạt bài (không gõ tay danh sách).
- [ ] Khoa học và tín ngưỡng nằm ở hai khối tách biệt.
- [ ] Dấu tiếng Việt đầy đủ, không lỗi chính tả.
- [ ] Không chép nguyên văn từ GIA / gemologyproject / sách — viết lại bằng lời mình, trích dẫn ngắn có ghi nguồn.
- [ ] Ảnh có chữ thay thế (alt) đúng nội dung; `npm run build` chạy qua.
