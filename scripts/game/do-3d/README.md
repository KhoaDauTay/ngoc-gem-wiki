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

# Ảnh mốc hiện tượng và chuẩn bị cảnh (v7: 3D-5, 3D-6)

- `node scripts/game/do-3d/anh-moc.mts` in ma trận cảnh (dòng cuối: số cảnh). Thêm ở v7: 5 hiện tượng (mắt mèo, opal, ánh trăng, ánh labrador, đổi màu) × Kho, bàn × Vừa, Thấp (`<đá>/<bậc>/ht-kho`, `ht-ban`); 3 đá thô `?hinh=tho` ở kính lúp 1,0× (`tho-lup`); 4 cảnh 375×812 (`375-…`); opal ở kính lúp đổi đèn bút, Vừa và Cao (`kinh-lup-den-but`). Sao chưa có đá mang kiểu `sao` (3D-4) nên chỉ chấm bằng hàm thuần trong `kiem-tieu-chi.mts` (nhóm "hiện tượng").
- Chụp: dán `trong-trang.js`, `__do3d.batDau()`, rồi `__do3d.chup({ luoi: [{ ten: 'da', x, y, w, h, nx: 32, ny: 32 }] })` với khung ôm sát viên đá (tỉ lệ 0–1 của canvas, đặt theo lần chụp đầu, giữ nguyên cho các lần sau của cùng cảnh). Mỗi ô có độ chói tuyến tính, sắc độ (null khi gần xám), độ bão hoà. Tên lần chụp theo cột "do" của ma trận (`xoay-0`, `xoay-20`, `xoay-0`…`xoay-90`, `den-ngay`, `den-vang`, `lup`, `den-but-toi`, `den-but-sang`).
- Ghi file kết quả `{ ghiChu, canh: { [id]: { ketQua: __do3d.ketQua(), chup: { [ten]: … } } } }` rồi `node scripts/game/do-3d/anh-moc.mts --cham moc/v7-hien-tuong.json`. Bỏ trường `anh` (dataURL) khỏi file nếu không cần, file mốc nhỏ hơn.
- Số đo (hàm thuần trong `anh-moc.mts`, test ở `do-3d.test.mts`): `doDai` (bề rộng dải theo phương vuông góc, đỉnh / trung vị), `doiDai` (dải dời khi xoay), `doiThuy` (thuỳ ánh trăng dời), `soDinhVong` (số đỉnh sáng quanh vòng: một dải 2, sao 6), `phanODoiSac` (ô đổi sắc độ ≥ 60°), `phanODoiLoe` (ô đổi trạng thái loé), `lechChuanChoi` (vân dọc trục c của đá thô).
- 3D-6: `programMoi` của `__do3d` chỉ đếm `linkProgram` ngoài lúc biên dịch trước (cờ chung `globalThis.__chuanBi3d` của `src/3d/hieu-nang.ts` `trongChuanBi`; HUD bọc `renderer.compile` để mọi lời biên dịch trước đều mang cờ); lúc chuẩn bị đếm ở `programChuanBi`. Mỗi đoạn có `hnMoi` (HUD "mới sau chuẩn bị" tăng trong đoạn), `--cham` so hai số. LoAF chỉ ghi khi trang hiện và `blockingDuration` > 50 ms. `ketQua().hn`: `msChuanBi` (phần đầu), `msChuanBiNen`, `msToiKhungDau`, `khungDaiChuanBi` (chặn > 100 ms lúc chuẩn bị).

# Mốc pixel hiện tượng v7 và so mỗi lần sửa shader (v8: 3D-1, 3D-6)

- `node scripts/game/do-3d/anh-moc.mts --chon v7 --goc https://ngoc-gem-wiki.vercel.app` in riêng 33 cảnh của mốc (`canhMocV7`): mọi `ht-kho`/`ht-ban`, `tho-lup`, 4 cảnh `375-…`, `kinh-lup-den-but` (bàn), kính lúp Xưởng bậc Cao (`xuong-kinh-lup`), opal đổi trường ở kính lúp Xưởng (`xuong-kinh-lup-den-but`, Vừa và Cao).
- Ghi mốc: dán kết quả các cảnh vào một file `{ ghiChu, canh }` (như trên), rồi `node scripts/game/do-3d/anh-moc.mts --cham <kq.json> --ghi-moc scripts/game/do-3d/moc/v7-hien-tuong.json --chi-v7 --ghi-chu "deploy <commit>, ngày, máy, dpr"`. Bản ghi bỏ ảnh, giữ `ketQua`, `dungYen`, vùng và lưới, kèm `cham` (dòng chấm lúc ghi). Không sửa tay số trong mốc; không sửa file mốc cũ (`v6-kinh-lup.json`, `truoc-*`, `sau-*`).
- So sau khi sửa shader: đo lại các cảnh liên quan, `node scripts/game/do-3d/so-moc.mts --hien-tuong moc/v7-hien-tuong.json --sau-ht <kq.json>`. In "TRƯỢT MỚI" (mốc đạt hay chỉ in mà nay trượt), "hết trượt", "đổi số", cảnh chưa đo lại; thoát mã 1 khi có trượt mới.
- `node scripts/game/do-3d/kiem-tieu-chi.mts --moc moc/sau-tieu-chi.json`: chỉ chặn tiêu chí trượt mà ở mốc không trượt (hai dòng khúc xạ kế, phân cực ADR đã trượt từ trước).
- 3D-6: kính lúp Xưởng gọi `vatLieu.datHuongDen` mỗi khung qua `san-khau.ts` `datNguonDen`: hướng đèn bút của trường đang chọn (`xuong/thuan.ts` `huongDenButXuong`, cùng hằng `HUONG_DEN_BUT` với kính lúp của bàn), dụng cụ khác dùng đèn rọi của sân khấu. Cảnh `opal/<bậc>/xuong-kinh-lup-den-but`: chup "truong-toi", "truong-sang" cùng lưới; chấm ≥ 30% ô đổi sắc độ ≥ 60°, in kèm phần ô đổi loé; đoạn "doi-truong" `programMoi` 0.
