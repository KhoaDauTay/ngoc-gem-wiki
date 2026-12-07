# Hợp đồng kiểu của Xưởng

Cho agent trang (B), dụng cụ (C, D), dữ liệu (E), liên kết (F). Kế hoạch: `ke-hoach.md` mục 1–2; bố cục: `ux-xuong.md`; từng dụng cụ: `dung-cu.md`.

## File

| File | Vai trò |
|---|---|
| `src/xuong/hop-dong.ts` | Kiểu `MaXuong`, `ThongTinDungCu`, `DungCuXuong`, `DuLieuXuong`; danh mục `DANH_MUC`, `THEO_MA`, `TEN_NHOM`; `laMaXuong`, `soDaCoDuLieu`, `coTrenMuc` |
| `src/xuong/nap.ts` | `napDuLieu(kieu?)`, `napBoSung()`, `napBaoTheGoc()`, `napDuLieuBoSung()`, `napDungCu(ma)`, `coDungCu(ma)` |
| `src/xuong/bo-sung.ts` | Hàm thuần `taoBoSung(dl)` (dựng `du-lieu-bao-the.json`), `taoBaoTheGoc(dl)` (dựng `du-lieu-bao-the-goc.json`), `ghepBoSung(da, bs)` (bản gọn + bổ sung = bản đầy đủ cho bao thể và deNham) |
| `src/xuong/dung-cu/<ma>.ts` | Mỗi dụng cụ một file, `export default` một `DungCuXuong` |

Cả hai file thuần TS, không import three.js. Import kèm đuôi `.ts` để script Node đọc được.

## Mã

`kinh-lup`, `khuc-xa-ke`, `phan-cuc`, `luong-sac`, `chat-long`, `uv` (trùng `MaDungCu` của `ban.ts`), `can-thuy-tinh`, `can-carat`, `quang-pho`, `chelsea`, `hien-vi`, `thu-kim-cuong`, `so-mau`, `do-cung`, `phan-loai`, `phan-cap`. Mã = `<ma>` trong URL `/phong-kiem-dinh/xuong/<ma>/` và tên file dụng cụ.

## Danh mục

`ThongTinDungCu`: `ma`, `ten`, `nhom` (`nhin` | `anh-sang` | `nang-nhe` | `mau-phat-quang` | `ban`), `choBiet` (câu dưới thẻ), `buoc?` (số bước loạt Kiểm định), `bai {ten, href}` (link "Đọc bài …", không in nguồn), `can3d`, `canDuLieu(d)`, `sapCo?`.

- `nhom: 'ban'` thêm cho hai bàn phân loại, phân cấp; trang mục xếp riêng.
- Thẻ có link khi `coTrenMuc(t, da)`: không `sapCo` và ≥ 3 đá có dữ liệu (hoặc `khayRieng`: khay mẫu riêng theo bài, chỉ cần ≥ 1 đá; hiện là `thu-kim-cuong`). Đợt ghép nối 2026-12-06 đã bỏ `sapCo` của `hien-vi`, `thu-kim-cuong`, `chelsea` vì bài nguồn đã có (`kiem-dinh-6-bao-the`, `may-thu-kim-cuong`, `kiem-dinh-5-quang-pho-va-uv`).
- `quang-pho`, `chelsea`, `thu-kim-cuong` dò trường `quangPho`, `chelsea`, `thuKimCuong` trên `DaGame`. Agent E thêm trường đó vào `xuat-du-lieu.ts` (và `kiem-dinh.ts`) là dụng cụ tự sáng; bỏ `sapCo` khi bài có nguồn.
- Độ phủ lúc viết (du-lieu-ban.json): kinh-lup 104, khuc-xa-ke 106, phan-cuc 95, luong-sac 90, uv 85, hien-vi 76, phan-loai 5, quang-pho 0, chelsea 0; còn lại 107. Sau khi agent E thêm trường (mục Dữ liệu): quang-pho 51 (29 có số nm), chelsea 7, thu-kim-cuong 1.

## Dữ liệu

`napDuLieu()` tải `/phong-kiem-dinh/du-lieu-ban.json` một lần (cache theo kiểu, lỗi thì thử lại được). Dụng cụ cần chữ bao thể chưa che tên hay đủ mục `deNham` dùng `napBoSung()` (tải `/phong-kiem-dinh/du-lieu-bao-the.json`, khoảng 14 KB gzip: `baoTheGoc` của đá có câu khác bản đã che, và các mục `deNham` bản gọn bỏ kèm vị trí `i`) hoặc `napDuLieuBoSung()` (bản gọn đã ghép bổ sung). Kính lúp, kính hiển vi dùng `napBaoTheGoc()` (v6 #16: tải `/phong-kiem-dinh/du-lieu-bao-the-goc.json`, chỉ `baoTheGoc`, khoảng 7 KB chưa nén; trang đã tải bản bổ sung đủ thì dùng lại bản đó); bàn phân loại dùng `napDuLieuBoSung()`. `napDuLieu('day-du')` (tải `du-lieu.json`) vẫn còn nhưng trang Xưởng không gọi (v5 PD-2).

Kiểm: `node --experimental-strip-types --test src/xuong/bo-sung.test.ts` (hai test dùng `.vercel/output/static/phong-kiem-dinh/du-lieu.json`, chưa build thì bỏ qua); `node scripts/kiem-nhan-num.mjs` báo núm thiếu nhãn hay thiếu `aria-pressed`.

`DuLieuXuong`: `phienBan`, `taoLuc`, `dungCu` (`DungCu`: giới hạn khúc xạ kế, chất lỏng tiếp xúc, danh sách chất lỏng nặng, đá không dùng phân cực), `da: DaGame[]`, `theoSlug: Map`, `dayDu`.

Chữ trích từ bài trong bản gọn đã che tên đá (ký hiệu `AN_TEN` của `bang-kiem-dinh.ts`). Xưởng hiện tên đá công khai, nên dụng cụ cần chữ nguyên văn thì nạp bản đầy đủ.

Không có số trong dữ liệu thì không vẽ: ghi "Bài chưa ghi … cho đá này" và làm mờ.

### Trường thêm cho Xưởng (agent E)

Đọc trong `src/game/doc-xuong.ts` (thuần TS, kiểu `ThemXuongDa`, `ThemXuongDungCu`), gắn vào dữ liệu ở `xuat-du-lieu.ts`. Có trong cả `du-lieu.json` và `du-lieu-ban.json`. Bàn thẩm định không đọc, `MaDungCu` và `kiem-dinh.ts` không đổi. Kiểu `DaGame` chưa khai báo các trường này: đọc bằng `d as DaGame & ThemXuongDa` (`import type` từ `../game/doc-xuong.ts`). Trường vắng = bài không ghi. Chữ (`chu`, `dieuKien`) giữ nguyên tên đá, bỏ phần trong ngoặc.

| Trường | Từ đâu | Độ phủ (06/12) |
|---|---|---|
| `quangPho.hang[]` `{dieuKien, kieu, net[], khongChanDoan?, chu}` | Hàng "Kính quang phổ" / "Quang phổ" / "Phổ hấp thụ" ở mục "Nhận biết & kiểm định"; không có hàng thì dòng liệt kê "- Kính quang phổ: …" | 51 đá, 29 có số nm chắc chắn |
| `chelsea.hang[]` `{dieuKien, phanUng, mau[], yeu?, rao?, nhuom?, chu}` | Hàng / dòng "Kính lọc Chelsea" | 7 đá |
| `goc2V` `{min, max, gan?}` (độ) | "2V …" ở hàng Quang tính, chỉ khi bài ghi lưỡng trục | 15/33 đá lưỡng trục |
| `thuKimCuong[]` `{ten, butNhiet, butDien, tachTiep}` | Hàng của bảng bài máy thử kim cương có tên bắt đầu bằng tên đá | kim-cuong (3 hàng) |
| `dungCu.carat` `{bai, heSo[{hinh, cachDo, heSo}], motCarat[{slug[], ten, tyTrong, theTich, duongKinh, ghiChu}]}` | Hai bảng bài `carat-kich-thuoc-va-can-nang` | 8 hình, 9 hàng |
| `dungCu.thuKimCuong` `{bai, hang[]}` | Bảng "Đá, Bút nhiệt, Bút điện, Cách tách tiếp" bài `may-thu-kim-cuong` | 6 hàng; khớp trang đá kim-cuong, moissanite, cubic-zirconia theo `ten`/`tenViet`/`tenEn` (`thuKimCuongCua`) |

Quang phổ:
- `net[]`: `kieu` `vach` (hẹp), `dai` (rộng), `tat` (tắt từ đầu tím tới `nm`); `nm`, `den?` (khoảng 680–690), `muc?` `manh` | `yeu` (yếu, mờ), `rao?` (câu "có thể", "đôi khi", "thường", "có viên": chỉ vẽ khi người dùng bật "có khi thấy").
- `kieu` của hàng: `co-so` có nét chắc chắn; `rao` chỉ có nét trong câu rào; `khong` bài ghi không có vạch, không đặc trưng; `thieu-so` bài tả bằng chữ, không có số nm (ngọc lục bảo, chrysoprase, painite, tanzanite…): không vẽ, hiện `chu`.
- Bỏ câu số máy đo (heliodor), cực đại/cực tiểu (moldavite), đá nhuộm, tổng hợp. Một đá có thể nhiều hàng theo `dieuKien` (pyrope 3 hàng, hessonite "Viên nhạt" / "viên cam đậm").

Chelsea: `mau` đúng chữ bài (`đỏ`, `hồng`, `lục`, `cam`, `đỏ cam`…), dụng cụ tự đổi sang màu vẽ (minh hoạ). `nhuom` = điều kiện là đá nhuộm (jasper), ghi rõ.

Kích thước mẫu: bài đá không ghi kích thước; thước kẹp, cân carat dùng `thongSo.tyTrong` + `dungCu.carat`.

`node scripts/game/bao-cao-thong-so.mjs` in độ phủ (mục "Dữ liệu Xưởng") và kiểm mỗi số nm, mỗi màu có trong chữ bài; `--chi-tiet` in từng hàng.

## Dụng cụ

```ts
import type { DungCuXuong, KhaiDo } from '../hop-dong.ts';
// v3 PD-10: hàm thuần, trạng thái là dữ liệu thường; test node (hop-dong.test.ts) kiểm cả 16 dụng cụ.
export const khaiDoX: KhaiDo<{ daKeo: boolean }> = {
  trangThaiDau: { daKeo: false },          // mở ra đã đo được (PD-1) nhưng chưa thao tác: daDo = false
  thaoTacDo: (t) => ({ ...t, daKeo: true }), // một thao tác đo mẫu, không sửa t
  daDo: (t) => t.daKeo,
};
const dungCu: DungCuXuong = {
  khaiDo: khaiDoX,
  async gan(vung, nc) {
    // vung.nhin: vùng A (nền #2b3a46); vung.num: vùng B (núm); vung.viSao: vùng C (sơ đồ "vì sao")
    // nc.da, nc.so (đá "So với…", có thể null), nc.duLieu
    // nc.baoTrangThai(trangThai, 'n 1,762–1,770'): gọi mỗi khi trạng thái hay câu đổi; khung gom 600 ms,
    //   chỉ ghi Lịch sử khi khaiDo.daDo đúng, ghi lại khi câu đổi, gộp 30 phút. Đổi đá thì khung tự đặt lại.
    // nc.ghiDo(tom): đường cũ, khung bỏ qua với dụng cụ có khaiDo
    // Điều bài viết ghi: datBaiGhi(vung.num, noiDung) (khung.ts), gập sẵn, không in cạnh núm.
    // Từ chuyên môn: chuGiai('lưỡng chiết', 'luong-chiet') (slug có trong src/content/thuat-ngu; không đặt trong label/summary)
    // nc.doiDa(slug): xin trang đổi đá
    // 3D: const { ... } = await import('../../3d/xuong/...') bên trong gan(), có nhánh 2D chạy trước
    return { huy() { /* gỡ sự kiện, dispose renderer */ }, doiDa(d, so) { /* tuỳ chọn, giữ núm */ } };
  },
};
export default dungCu;
```

Trang `[ma].astro` sở hữu vùng D (chọn đá, "So với…"), vùng E ("Điều nên thử"), dòng "Bạn đang thấy" (`aria-live`), URL `?da=&so=`. Dụng cụ chỉ vẽ trong ba vùng được giao.

`napDungCu(ma)` dùng `import.meta.glob('./dung-cu/*.ts')` (lazy): mỗi file một chunk, file chưa viết thì trả `null` thay vì làm hỏng build. `coDungCu(ma)` cho biết file đã có chưa.
