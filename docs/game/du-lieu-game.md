# Hợp đồng dữ liệu game

Đi kèm [thiet-ke-game.md](./thiet-ke-game.md). Đây là đề xuất, chưa có code.

## Nơi sinh và nơi đặt

- Nguồn: `src/pages/game/data.json.ts`, chạy lúc build (prerender), đọc `getCollection` của `da`, `nhom`, `mo`, `noiXuatHien`, `thuatNgu`.
- Đầu ra: `/game/data.json` (tĩnh, Vercel cache được). Không đọc file `.mdoc` trực tiếp, luôn đi qua schema Zod trong `src/content.config.ts` để giá trị enum (`heTinhThe`, `kieu`, `mauSac`) đã được kiểm.
- Không đưa vào: `tinNguong`, thân bài Markdoc, chủ đề `loai: tin-nguong`.

## Phiên bản

- `phienBan`: số nguyên, tăng khi đổi tên/xoá trường hoặc đổi nghĩa trường. Thêm trường mới thì **không** tăng.
- `taoLuc`: thời điểm build (ISO 8601).
- Game kiểm `phienBan`; khác thì hiện "Trò chơi đang được cập nhật, vui lòng tải lại trang".

## Cấu trúc

```json
{
  "phienBan": 1,
  "taoLuc": "2026-12-03T00:00:00Z",
  "da": [
    {
      "slug": "hong-ngoc",
      "ten": "Hồng ngọc",
      "tenEn": "Ruby",
      "nhom": "corundum",
      "mau": "#B3203A",
      "kieu": "tron",
      "mauSac": ["do"],
      "thongSo": {
        "congThuc": "Al₂O₃",
        "doCung": { "goc": "9", "min": 9, "max": 9 },
        "chietSuat": { "goc": "1,762–1,770", "min": 1.762, "max": 1.770 },
        "tyTrong": { "goc": "4,00 (±0,05)", "min": 3.95, "max": 4.05 },
        "heTinhThe": "Ba phương"
      },
      "dangHuong": "di-huong",
      "choiDuoc": { "doCung": true, "chietSuat": true, "tyTrong": true, "phanCuc": true },
      "deNham": [
        { "ten": "Spinel đỏ", "cachPhanBiet": "Spinel đơn chiết (đẳng hướng)…" }
      ],
      "xuLy": "Nung nhiệt: …",
      "mo": ["luc-yen", "quy-chau"],
      "noiXuatHien": ["mogok", "…"],
      "nguon": [{ "sach": "GIA Gem Encyclopedia – Ruby (gia.edu/ruby, …)" }]
    }
  ],
  "nhom": [{ "slug": "corundum", "ten": "…", "congThuc": "…" }],
  "mo": [{ "slug": "luc-yen", "ten": "Lục Yên", "tinh": "Yên Bái", "viDo": 22.11, "kinhDo": 104.77 }],
  "noiXuatHien": [{ "slug": "mogok", "ten": "Mogok", "quocGia": "Myanmar", "viDo": 22.92, "kinhDo": 96.51, "da": ["hong-ngoc"] }],
  "thuatNgu": [{ "slug": "da-sac", "ten": "…", "dinhNghia": "…" }],
  "canhBao": ["mat-ho: thiếu chietSuat, tyTrong"]
}
```

`noiXuatHien` của mỗi đá được tính ngược từ trường `da` trong collection `noiXuatHien` (hiện 53 điểm, phủ 11/16 đá).

## Quy tắc phân tích `thongSo`

| Dạng chuỗi (ví dụ có thật) | Kết quả |
|---|---|
| `9` | min = max = 9 |
| `7,5–8` | 7,5 đến 8 |
| `4,00 (±0,05)` (hồng ngọc) | 3,95 đến 4,05 |
| `2,15 (+0,08/−0,90)` (opal) | 1,25 đến 2,23 |
| `2,76 (+0,14/−0,36)` (ngọc lam) | 2,40 đến 2,90 |
| `1,714–1,888 (cả nhóm)` (ngọc hồng lựu) | 1,714 đến 1,888, gắn cờ `caNhom` |
| `1,518–1,568 (tuỳ loài)` (đá mặt trời) | 1,518 đến 1,568, gắn cờ `tuyLoai` |
| trống (mắt hổ) | `choiDuoc` của dụng cụ đó = false |
| không đọc được | giữ `goc`, `choiDuoc` = false, thêm vào `canhBao` |

Chấp nhận cả gạch nối `-`, gạch ngang `–` và dấu trừ `−`; đổi dấu phẩy thập phân sang dấu chấm chỉ ở trường số, chuỗi `goc` giữ nguyên để hiển thị đúng kiểu Việt.

## `dangHuong` suy từ `heTinhThe`

| `heTinhThe` | `dangHuong` |
|---|---|
| Lập phương, Vô định hình | `dang-huong` (giữ tối giữa hai kính phân cực bắt chéo) |
| Bốn phương, Sáu phương, Ba phương, Trực thoi, Một nghiêng, Ba nghiêng | `di-huong` |
| trống | không chơi được kính phân cực |

Đá tập hợp vi tinh thể (mắt hổ, howlite, ngọc lam) cho phản ứng khác trên kính phân cực; khi chưa có trường ghi đè `thongSo.dangHuong` (mục 5 tài liệu chính), game **không** dùng kính phân cực cho ba đá này.
