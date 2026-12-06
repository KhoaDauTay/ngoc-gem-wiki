# Mốc TRƯỚC: không giật, 375px (bản deploy)

Đo 2026-12-06 trên https://ngoc-gem-wiki.vercel.app (bản đang chạy, commit `daf1c53`), trang `/phong-kiem-dinh/ca-kiem-dinh/?thu=1&dapan=hong-ngoc&canh=2d&dc=<dụng cụ>`, script `scripts/game/do-3d/do-giat.js`. Chỉ đo cảnh 2D, bậc mặc định. Built-in browser, DPR 1 (ảnh 375 chụp DPR 2).
Pane bị ẩn khi đo nên trang vẽ ≈ 1 khung/giây (`rafLo` > 0): số đo vị trí đúng, layout-shift có thể bị gán sang nhóm thao tác kế tiếp.

Ảnh (jpg do công cụ chụp xuất ra): `truoc-hong-ngoc-<dụng cụ>-2d-<1280|375>.jpg` trong thư mục này. Ảnh 1280 là khung 1280×800 thu về 800 px.

## 1280×800

| Dụng cụ | Thao tác | Lệch > 1px | Layout-shift |
|---|---|---|---|
| Phân cực | Kéo "Tấm trên" 0→90 | `output[data-so-tren]`: x lệch 48px, rộng lệch 48px ("90°, bắt chéo" rộng 96 → "5°" rộng ≈ 48). Thanh không lệch | 0 |
| Phân cực | Đổi qua 6 dụng cụ | Nút đầu tiên đứng yên (0 / 0 / 0) | 0 |
| Khúc xạ kế | Kéo "Sợi chỉ"; bấm −, +, Ánh trắng, Xoay đá, Kính phân cực, Đọc vạch bóng ×4 | Không | 0,0041 (xem dưới) |
| Kính lúp | Kéo "Lấy nét", "Phóng"; bấm Trường sáng ×4 | Không | 0,0041 (xem dưới) |
| Lưỡng sắc | Bấm "Đổi hướng" ×4 | Không | 0,0041 (xem dưới) |

- Layout-shift 0,0041 ở cả ba lần: nguồn là `div.bt-2d` (cảnh 2D) nhảy dọc 39px (y 562,8 ↔ 601,8) khi đổi dụng cụ (phân cực có hàng chữ phụ cao hơn). Bị gán vào nhóm bấm/kéo vì trang vẽ chậm.
- `scrollWidth` 1265 (= 1280 trừ thanh cuộn), không tràn. Thị kính: phân cực 237,8px, khúc xạ kế 253px, lưỡng sắc 249,3px.
- Màn phân cực vẫn hiện "Qua góc tắt 0/2" (xem ảnh 1280).

## 375×812

| Dụng cụ | Thao tác | Lệch > 1px | Layout-shift |
|---|---|---|---|
| Phân cực | Kéo "Tấm trên" 0→90 | Thanh `#bt-tren` nhảy dọc 23,8px (y 1286,4 → 1262,6). Số `output[data-so-tren]` chạy ngang 33,1px, rộng 81,5 → 48,4 ("90°, bắt chéo" xuống 2 dòng, "5°" một dòng). Số góc `bt-so-goc` và "Đặt lại" nhảy dọc 11,9px. Cả 6 nút giá nhảy dọc 23,8px | 0 (pane vẽ chậm, xem trên) |
| Phân cực | Đổi qua 6 dụng cụ | Nút đầu tiên (Kính lúp) nhảy dọc tới **130,5px**: lúp +130,5; khúc xạ kế +92,1; lưỡng sắc −34,1; chất lỏng −17,4; UV −47,6 (so với lúc cầm phân cực) | 0 (vẽ chậm) |
| Khúc xạ kế | Kéo "Sợi chỉ" | Không | 0 |
| Khúc xạ kế | Bấm "−" ×4 | Cả 6 nút giá nhảy dọc 253,7px (lần bấm đầu, giá nằm dưới bảng) | 0,2546 (giá `ul[data-gia]` y 637 → 384, `div.bt-ben` y 811 → 558) |
| Khúc xạ kế | +, Ánh trắng, Xoay đá, Kính phân cực, Đọc vạch bóng ×4 | Không | 0 |
| Kính lúp | Kéo "Lấy nét", "Phóng"; Trường sáng ×4 | Không | 0,2932 (giá y 384 → 676 khi đổi sang lúp) |
| Lưỡng sắc | Bấm "Đổi hướng" ×4 | Cả 6 nút giá nhảy dọc 127,5px | 0,1944 (0,0617 + 0,1327; giá y 676 → 511 → 384) |

- `scrollWidth` = 375 ở mọi trạng thái đã đo (đạt).
- Thị kính nhỏ nhất 230px ở phân cực, khúc xạ kế, lưỡng sắc (đúng ngưỡng ≥ 230).
- Layout-shift ở 375 chủ yếu do giá dụng cụ nằm dưới bảng (L6): bảng đổi cao khi đổi dụng cụ hay mở/đóng thị kính thì giá nhảy 92–254px.

## Vùng bấm < 44px trong bàn (cả hai khung)

| Phần tử | Cỡ |
|---|---|
| Link "Kiểm định 7", "Kiểm định đá quý" (đầu bàn) | cao 19px |
| Ô chọn `data-kho`, `data-am-thanh`, `data-hinh` ×2 (Tuỳ chọn), `data-phim-so` (chỉ 1280) | 20×20 |
| Link "Đọc bài" trong bảng dụng cụ | 29,7×41 |

## Chưa đo

- Cảnh 3D và bậc C/V/T: pane ẩn chỉ vẽ ≈ 1 khung/giây, không đo được layout-shift đáng tin; nên đo lại khi pane hiện.
- Bật/tắt kính phân cực trên khúc xạ kế đã gộp trong nhóm "bam Kính phân cực" (không lệch ở cả hai khung).
