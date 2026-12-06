# Đo "Không giật" và "375px" (bàn thẩm định)

Tiêu chí ở mục 4 của `docs/3d/hinh-trong-dung-cu/ke-hoach.md`. Script `do-giat.js` chạy trong trang, không cần cài gì.

## Dùng

1. Mở `/phong-kiem-dinh/ca-kiem-dinh/?thu=1&dapan=hong-ngoc&dc=phan-cuc&canh=2d` (hoặc `canh=3d`, `bac=cao|vua|thap`) trên bản build hay bản deploy, không dùng dev server.
2. Đặt khung: 1280×800 hoặc 375×812 (`resize_window` của built-in browser, hoặc DevTools).
3. Tuỳ chọn, chạy trước: `window.DO_GIAT_OPT = { dc: 'phan-cuc', doiDungCu: true }`.
4. Dán cả `do-giat.js` vào `javascript_tool` (hoặc console). Kết quả trả về ngay nếu xong trong 40 s; nếu không thì đọc `window.DO_GIAT_KQ` sau.
5. Đo dụng cụ khác không cần dán lại: `await window.doGiat({ dc: 'khuc-xa-ke' })`.

Tuỳ chọn: `dc` (mã dụng cụ trên giá), `doiDungCu` (đổi qua 6 dụng cụ, đo nút đầu tiên), `soDungCu` (mặc định 6), `nutLap` (mặc định 4), `buocToiDa` (số nấc tối đa mỗi thanh, mặc định 120), `nguong` (px, mặc định 1), `boQua` (selector nút không bấm, mặc định `[data-tra-ve], .tk-roi`).

## Script làm gì

- Theo dõi mọi `input[type=range]`, `button`, `output`, `label`, `.bt-num` trong `[data-bang-dc]` và các nút trên giá `[data-gia]`. Mỗi phần tử có khoá ổn định (thẻ, id, thuộc tính `data-*`, class, thứ tự) nên vẫn so được khi bảng dựng lại.
- Kéo từng thanh từ `min` tới `max` từng nấc (gán `value` rồi phát `input`), trả về giá trị cũ.
- Bấm mỗi nút trong bảng dụng cụ 4 lần (trừ "Đặt lại"); nút mở thị kính thì bấm "Rời mắt" sau đó.
- `doiDungCu`: bấm lần lượt 6 dụng cụ trên giá, ghi độ lệch của nút đầu tiên.
- Ghi `PerformanceObserver('layout-shift')`, `scrollWidth` lớn nhất, bề rộng thị kính nhỏ nhất (`.tk-o`), vùng bấm < 44px trong bàn.

## Đọc kết quả

- `nhom[].vuot1px`: phần tử lệch > 1px (x, y theo trang, rộng) so với lúc bắt đầu nhóm, kèm ví dụ trước/sau và chữ đã hiện. Mảng rỗng = đạt.
- `nhom[].layoutShift`, `layoutShiftTong`: tổng điểm layout-shift (đích 0).
- `doiDungCu.nutDau`: lệch lớn nhất của nút dụng cụ đầu tiên; `tung[]` từng dụng cụ.
- `scrollWidthMax` so với `innerWidth` (ở 1280 có thanh cuộn nên nhỏ hơn 15px là bình thường).
- `thiKinhMin` (đích ≥ 230 ở 375), `vungBamNho` (đích rỗng).
- `rafLo` > 0: trang vẽ chậm (pane bị ẩn chỉ vẽ ≈ 1 khung/giây). Số đo `getBoundingClientRect` vẫn đúng vì đo đồng bộ, nhưng layout-shift có thể bị gán sang nhóm kế tiếp. Muốn layout-shift đúng nhóm thì để pane hiện khi đo.
