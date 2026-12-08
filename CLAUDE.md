# Ngọc — website phổ biến kiến thức đá quý (tiếng Việt)

## Mục tiêu
Đưa kiến thức **ngọc học quốc tế** (GIA, sách chuyên ngành) lên web bằng **tiếng Việt**, dễ đọc, hiện đại, chuẩn khoa học.
Gắn với Việt Nam qua **mỏ đá** (Lục Yên – Yên Bái, Quỳ Châu – Nghệ An, Thường Xuân – Thanh Hoá). Không làm khung "văn hoá Việt", không lọc theo ngũ hành/tháng sinh.
Người đọc: người yêu đá, người mới học ngọc học, người mua trang sức. Việc chính của trang: **đọc và tra cứu**.
Người đăng bài là **designer, không viết code** → mọi nội dung phải soạn được qua trang quản trị, không bắt sửa file.

## Stack
- **Astro 7** + **Keystatic** (trang soạn bài) + **Markdoc** cho thân bài, deploy **Vercel** (`@astrojs/vercel`).
- Repo: https://github.com/KhoaDauTay/ngoc-gem-wiki — commit bằng tài khoản cá nhân (`user.name/email` đặt ở git config **local** của repo), **không** dùng tài khoản công ty.
- Keystatic `storage: github`: designer bấm Lưu → Keystatic commit thẳng vào `main` → Vercel tự build lại.
- Bản chạy thật: https://ngoc-gem-wiki.vercel.app — soạn bài online ở https://ngoc-gem-wiki.vercel.app/keystatic. GitHub App phải có callback `https://ngoc-gem-wiki.vercel.app/api/keystatic/github/oauth/callback` (giữ cả callback `127.0.0.1:4321` cho máy local).
- Cần 4 biến môi trường (trong `.env` local, đã gitignore, và trên Vercel): `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`. Không bao giờ commit `.env`.
- `npm run dev` → site http://localhost:4321, soạn bài http://127.0.0.1:4321/keystatic (đăng nhập GitHub).
- `npm run kiem` (`scripts/kiem-noi-dung.mjs`) kiểm tham chiếu mà Zod không thấy (slug, ảnh, mã thuật ngữ, link nội bộ). Chạy trước `build` và **chặn build khi có lỗi**; `dev` chạy với `--khong-chan` (chỉ in).
- `npm run kiem-ks` (`scripts/kiem-keystatic.mjs`, chạy tay, khoảng nửa phút) mở mọi bài `.mdoc` bằng bộ đọc thân bài của Keystatic: bắt lỗi build không thấy mà trang soạn bài báo (vd. "tag has unexpected children"). Khối `{% chuThich %}` phải để nội dung ở dòng riêng; viết liền một dòng thì Keystatic không mở được bài (`kiem` chặn).
- `npm run quet` (`scripts/quet-lien-ket.mjs`) quét link/neo nội bộ trong `.vercel/output/static`, chạy sau `npm run build` (không dùng dev server: dev có thể trả bản cũ).
- `npm run kieu` (`astro check`, cần `typescript`, `@astrojs/check`, `@types/node`, `@types/three` khớp bản three) kiểm kiểu toàn dự án; chạy tay, không gắn vào build. Hiện 0 lỗi, giữ như vậy.
- `node scripts/kiem-nhan-num.mjs` kiểm nhãn núm Xưởng (range/nút thiếu nhãn, `aria-pressed`); `node scripts/kiem-tuong-phan.mjs [--tat-ca]` in tỉ số tương phản WCAG của token và 109 màu đá. Cả hai chỉ in, không chặn build.
- `dev`/`build` chạy `scripts/anh-nho.mjs`: sinh WebP 240/480/960/1280 (thêm bản đúng bề rộng gốc nếu 481–1280) cạnh ảnh + `src/anh-kich-thuoc.json` (đều gitignore). Bậc lớn khung 1280×1600, nén q72 hạ dần tới q48; đổi `PHIEN_BAN_NEN` để tạo lại. `src/anh.ts` `thongTinAnh` trả srcset/width/height.
- Font **tự host** bằng Fonts API của Astro (`astro.config.mjs`), tập latin + vietnamese, phục vụ từ `/_astro/fonts`, không gọi Google Fonts lúc chạy.
- `npm run build` → `.vercel/output`, rồi Pagefind tạo chỉ mục vào `.vercel/output/static/pagefind` (chỉ phần tử có `data-pagefind-body`). `/tim-kiem/` **không chạy** trong `npm run dev`. Hàm dùng chung ở `src/tim-kiem/` (`cat-trich.ts` cắt khối tên ẩn khỏi đoạn trích, `nap-pagefind.ts` nạp và xếp lại kết quả); trang 404 dùng chung phần nạp Pagefind để gợi ý bài theo đường dẫn. Docs: https://docs.astro.build · https://keystatic.com/docs

## Cấu trúc
| Đường dẫn | Vai trò |
|---|---|
| `keystatic.config.ts` | Form soạn bài (nhãn tiếng Việt). Đổi trường ở đây thì **sửa cả** `src/content.config.ts`; đổi khối chèn (`khoiChen`) thì sửa cả `markdoc.config.mjs` (tên thẻ phải trùng) |
| `src/content.config.ts` | Schema Zod: `da`, `chuDe`, `nhom`, `mo`, `noiXuatHien`, `loatBai`, `thuatNgu`, `thuVien` + 2 singleton |
| `src/content/trang-chu.yaml` | Singleton `trangChu` (Keystatic > Trang chủ): `noiBat`, `loiVao`, `moTieuBieu`, `goiYTim` |
| `src/content/trang-chu-de.yaml` | Singleton `trangChuDe`: 7 khu của trang `/chu-de/`, mỗi khu một danh sách chủ đề |
| `markdoc.config.mjs` | Thẻ `chuThich` (luu-y/meo/canh-bao), `theDa`, `soSanh`, inline `tu` (`{% tu muc="slug" %}từ{% /tu %}`); ảnh thân bài → `AnhBai.astro` + hộp xem ảnh `HopAnh.astro` |
| `src/content/da/*.mdoc` | Mỗi loại đá một file: `ten` = **tên quốc tế** (Ruby, Amethyst; không dùng tên Việt làm tên chính), `tenViet` = tên Việt (tên phụ, hiện dưới tên chính), `nhom`, `mo` (chỉ mỏ có đá này đạt chất lượng đá quý và đang khai thác; link `/mo/x/` ngoài `mo` phải vào `MIEN_LINK_MO` của `kiem-noi-dung.mjs` kèm lý do), `tenKhac` (tên ở chợ, có nguồn; vào chỉ mục tìm kiếm và dòng "Còn gọi"), `mauSac`, `deNham` (ten, da, `nhom` khi nhầm với cả nhóm, cachPhanBiet), `xuLy`, `anhBia`/`anhThe` (mã Thư viện), `heTinhTheGhiChu` |
| `src/content/nhom/*.mdoc` | Nhóm khoáng vật; `nhomCha` = nhóm lớn hơn (vd. spodumene thuộc pyroxen) |
| `src/content/mo/*.mdoc` | Mỏ Việt Nam: `viDo`/`kinhDo` (bản đồ `BanDoMo.astro`, có Hoàng Sa, Trường Sa), `tinh` theo nguồn, `tinhNay` (tỉnh sau sáp nhập 2025), `phatHien`, `kieuMo` |
| `src/content/noi-xuat-hien/*.yaml` | Nơi xuất hiện trên thế giới (ten, quocGia gõ y hệt để gom nhóm, viDo/kinhDo ước lượng, `da`, nguon). Bản đồ `BanDoTheGioi.astro` ở `/mo/` và game; mỏ VN lấy tự động từ `mo` |
| `public/ban-do/{the-gioi,dong-nam-a}.svg` | Đường viền bản đồ (Equal Earth + khung Đông Nam Á có Hoàng Sa, Trường Sa), sinh bằng `scripts/ban-do/sinh-duong-vien.mjs` từ Natural Earth 1:50m |
| `src/content/loat-bai/*.yaml` | Loạt bài: danh sách có thứ tự `{discriminant: da\|chuDe\|nhom, value: slug}`; `LoatBai.astro` tự hiện danh sách đánh số + bài trước/sau |
| `src/content/thuat-ngu/*.yaml` | Thuật ngữ (ten, tenEn, dinhNghia) cho mark `tu` và trang `/thuat-ngu/` |
| `src/content/chu-de/*.mdoc` | Chủ đề chung, `loai` = khoa-hoc / van-hoa / tin-nguong, ảnh bìa `anhBia` (mã Thư viện; `anh` chỉ cho ảnh tải lên `public/images/chu-de/` — trường ảnh Keystatic **xoá** đường dẫn ngoài thư mục của nó khi lưu) |
| `src/content/thu-vien/*.yaml` + `public/images/thu-vien/<ma>/anh.jpg` | **Thư viện ảnh** dùng chung: infographic fanpage + ảnh Wikimedia Commons có ghi công. Bài chọn ảnh qua `thuVien`/`anhBia`/`anhThe`; `src/thu-vien.ts` đổi mã → ảnh, `BoAnh.astro` hiện lưới + hộp xem ảnh |
| `src/lua-chon.ts` | Lựa chọn dùng chung: `KIEU_CAT` (11 kiểu icon), loại chủ đề, hệ tinh thể, màu, `KIEU_MO`, loại chú thích |
| `src/components/Kho.astro` | **Kho đá** kiểu trình duyệt tệp (V11), chỉ ở `/da/` và **toàn màn hình** (Base `toanMan`: trang ngoài khoá cuộn, không chân trang, ô tìm đầu trang ẩn, phím `/` vào ô lọc; chỉ cây, lưới, khung xem trước cuộn bên trong; một thanh công cụ, kiểu xem là 3 nút biểu tượng; điện thoại: nút Thư mục mang tên thư mục đang xem): cây thư mục (Nổi bật, Nhóm, Màu, Độ cứng, Hệ tinh thể, Mỏ; link sang Chủ đề/Thuật ngữ…), 3 kiểu xem (lưới, danh sách, bảng), xem trước đá 3D (`src/3d/kho/xem-truoc.ts`, three.js tải lười; đá chơi được có link "Đặt lên bàn thẩm định"). Link cũ `/da/?mau=…` tự đổi sang thư mục |
| `src/pages/` | Trang chủ kiểu landing (lời dẫn, nút "Mở kho", ô tìm + gợi ý, khay mẫu vật tối bày đá Nổi bật, lời vào theo nhu cầu, dải Phòng kiểm định, mỏ; không có kho), `da/` (kho), `chu-de/`, `nhom/`, `mo/`, `loat-bai`, `thuat-ngu/`, `so-sanh/`, `tim-kiem/`. URL cũ chuyển hướng bằng trang tĩnh `[...cu].astro` (không dùng `redirects` của Astro: trên Vercel không khớp dạng có `/` cuối) |
| `/phong-kiem-dinh/` | Game "Phòng kiểm định", **có trong menu**, 4 chế độ (ca kiểm định, thật hay giả, ôn thuật ngữ, đá này từ đâu) + **Lịch sử** `/lich-su/` (`so-mau/` cũ chuyển hướng về đây; mọi lần chơi, đo ở Xưởng, hai bàn; nút "Đo lại"). Ca kiểm định là **bàn thẩm định 3D** (V12–V15): logic `src/game/ban.ts`, giao diện `ban-tham-dinh.ts` + `src/game/ban-ui/` (cảnh 2D, màn kết, thị kính, ca tập, thao tác kéo), cảnh 3D trong `src/3d/`, âm thanh `am-thanh.ts` (tắt mặc định), lưu `luu.ts` (kho lớn: Lịch sử, hồ sơ, phiếu bàn đôi/phân cấp ở IndexedDB qua `src/game/kho-lon.ts`, trang đọc lúc tải phải `await napKho()`; thứ nhỏ ở localStorage). Luật V15: game **không tự gạch** nghi vấn, sổ chỉ ghi kết quả đo ngắn, người chơi tự bấm "Loại"; điểm 100 / 40 / 0, ca khó +50, nguồn gốc +30. Mỗi ca có **mã ca** (hạt giống): `?ca=<mã>&da=<slug>` dựng lại đúng ca. Thử bằng `?hinh=tho`, `?dapan=<slug>` (`&thu=1` đo thử, không điểm), `?dc=<dụng cụ>`, `?nguon=tu-nhien\|tong-hop\|xu-ly`, `?canh=2d`, `?bac=cao\|vua\|thap`, `?debug=tap-trung\|hieu-nang\|mat-context\|gui` (`gui`: stats-gl + lil-gui, `src/3d/nen/go-loi.ts`). Thiết kế `docs/game/thiet-ke-game.md`, độ phủ `node scripts/game/bao-cao-thong-so.mjs`, mô phỏng `node scripts/game/mo-phong-ban.mts` (sau build) |
| `/phong-kiem-dinh/xuong/` | **Xưởng dụng cụ**: 14 dụng cụ tự thao tác, không chấm điểm, không in nguồn (chỉ link "Đọc bài …"). Hợp đồng `src/xuong/hop-dong.ts` (`DANH_MUC`, `coTrenMuc`), nạp `src/xuong/nap.ts` (dữ liệu `du-lieu-ban.json`, module lười; `napBoSung()`/`napDuLieuBoSung()` thêm `/phong-kiem-dinh/du-lieu-bao-the.json` cho kính lúp, hiển vi, bàn phân loại, hàm thuần `src/xuong/bo-sung.ts`; trang Xưởng không tải `du-lieu.json`), mỗi dụng cụ một file `src/xuong/dung-cu/<ma>.ts`; trang `[ma].astro` 5 vùng (nhìn, núm, Vì sao, chọn đá + "So với…", Điều nên thử), `?da=&so=`. Sân khấu 3D `src/3d/xuong/`. Bàn phân loại `phan-loai.astro` (`src/xuong/phan-loai.ts`), bàn phân cấp `phan-cap.astro` (5 trạm, `?tram=`). Bài chèn nút qua khối "Thử dụng cụ" (`ThuDungCu.astro`); trang đá tự có "Thử trong Xưởng". Mô tả `docs/lab/xuong-hop-dong.md`, kế hoạch `docs/lab/ke-hoach.md` |
| `/ban-do-thong-so/` | **Bản đồ thông số**: hộp chiết suất × tỷ trọng của mọi đá (`BanDoThongSo.astro`, hàm thuần `src/thong-so/`), kéo khung vùng đo, `?cs=&tt=` (số hoặc khoảng `a-b`), `?da=a,b`. Tra số dùng chung `src/tra-so.ts` (Kho thư mục "Tra theo số đo" `/da/?cs=&tt=`, dung sai ±0,01 / ±0,05); tìm kiếm nhận số qua `src/tim-kiem/tra-so.ts`. Trang thuật ngữ đo được và trang nhóm có thang `ThangThongSo.astro`. Trang đá có nút "Đo" ở bảng kiểm định (`src/xuong/anh-xa-hang.ts`, biến Markdoc `doHang`). Xưởng có trang `/phong-kiem-dinh/xuong/o-nha/` (cân thuỷ tĩnh tại nhà, `src/xuong/ty-trong-nha.ts`) |
| Phòng lab mở rộng | `/phong-kiem-dinh/ho-so/` hồ sơ mẫu vật (`src/xuong/ho-so.ts`, lưu ở `luu.ts`, chia sẻ `#h=`); `/phong-kiem-dinh/xuong/ban-doi/?a=&b=` bàn đôi (`src/xuong/ban-doi.ts`, khoá `ngoc-ban-doi`); mẫu giả định `?da=gia-dinh&cs=&lc=&tt=&qt=` ở khúc xạ kế, chất lỏng nặng, cân thuỷ tĩnh, phân cực (`src/xuong/gia-dinh.ts`); tủ dụng cụ phụ trong ca kiểm định (`src/game/ban-ui/tu-phu.ts`, không chấm điểm, `doKho` vẫn theo 6 dụng cụ chính) |
| `src/3d/` | Toàn bộ 3D (bàn thẩm định + xem trước Kho), Three.js tải lười. `hop-dong.ts` (kiểu chung, `LOP`, bậc), `hieu-nang.ts`; `nen/` (renderer vẽ theo yêu cầu, bậc Cao/Vừa/Thấp, môi trường, đèn, hậu kỳ, vật liệu, chữ canvas, bóng nướng, hoạt cảnh); `da/` (hình giác, vật liệu đá, tán sắc, khúc xạ BVH chỉ bậc Cao, bao thể theo độ sâu, điểm loé); `ban/` (lớp ghép `index.ts`, bố cục, máy quay, chế độ tập trung, tương tác, từ chối, giá đỡ, `dung-cu/`); `hieu-ung/` (gợn, bọt, loé, phát quang); `kho/xem-truoc.ts`. Khoá localStorage `ban3d-bac`, `ban3d-hinh` |
| `src/components/GemSprite.astro` | Icon đá 2D **tự vẽ** bằng SVG, tô theo màu nhận diện, xem trước ở `/icon`. Bản tĩnh `/icon-da/<id>.svg` dùng ở `/nhom/`, `/so-sanh/`, game |
| PWA (`astro.config.mjs`, `@vite-pwa/astro`) | Service worker `/sw.js` + `/manifest.webmanifest`. Precache chỉ vỏ Phòng kiểm định (trừ Xưởng) + `/ngoai-tuyen/`; trang khác network-first; **không đụng** `/keystatic`, `/api`, `/pagefind`. Bản mới: hộp "Có bản mới" trong `Base.astro`. Icon `public/pwa/` từ `scripts/pwa/sinh-icon.mjs`. Lý do ở `decision.md` |
| `public/logo.svg`, `public/favicon.svg` | Logo (bầu dục đen `#000`, sao 6 cánh vàng `#F6F019`) |
| `public/images/da/`, `public/images/chu-de/` | Gần như rỗng; ảnh bài nằm trong Thư viện |
| `images/` + `images/DANH-MUC.md` | 72 infographic gốc **do chủ dự án tự thiết kế**, được phép đăng (bản 206×206 px, cần bản gốc độ phân giải cao) |

## Trang tham khảo (chỉ học cấu trúc/phong cách — không chép chữ, không lấy ảnh)
| Trang | Học điều gì |
|---|---|
| https://www.gia.edu/amethyst | Bố cục trang chi tiết từng loại đá |
| https://www.gemologyproject.com/wiki/ | Độ sâu kiến thức: thành tạo khoáng vật, tính chất quang học |
| https://gemcrust.fandom.com/wiki/Gemstones | Phong cách minh hoạ 2D dạng game — **không tải/chép ảnh** (tài sản game có bản quyền); icon của site tự vẽ |
| https://www.gia.edu/library-recommended-books-gemology | Danh sách sách nguồn → `.claude/skills/viet-bai-da-quy/sach-tham-khao.md` |

## Skill và quy trình
- **Bàn giao giữa các phiên**: đọc `docs/HANDOFF.md` trước (trạng thái hiện tại, việc đang treo, cách làm việc với chủ dự án).
- **tu-quyet-dinh** (`.claude/skills/tu-quyet-dinh/SKILL.md`) — mọi lựa chọn thường ngày (phạm vi, tên, nguồn mâu thuẫn, thiết kế): tự quyết (hỏi advisor nếu lớn), ghi vào `decision.md` ở gốc repo, không hỏi chủ dự án.
- **viet-bai-da-quy** — viết/sửa bài về một loại đá hay chủ đề ngọc học.
- **frontend-design** — dựng hoặc đổi giao diện. **modern-web-guidance** (user-level) — tra best practice HTML/CSS/JS trước khi viết code web. **web-design-guidelines** — review UI sau khi dựng.
- Quy trình phiên bản (kế hoạch, chia file theo agent, nhận xét sau khi lên): xem `docs/phien-ban/README.md`. Các đợt nâng cấp sau V15: `docs/nang-cap/` (`v2.md`…`v5.md`, tài liệu gốc `nghien-cuu.md`, `game.md`, `3d.md`).

## Hệ thiết kế hiện tại
- Màu (token trong `Base.astro`): nền `--nen #f2f4f1`, thẻ/nhãn `--nhan #fff`, chữ `--muc #13212a`, phụ `--phu #52646b`, kẻ `--ke #c5cfcb`, liên kết `--lien-ket #0e6b5b`, vàng logo `--vang #f6f019` (chỉ trên nền tối); mỗi trang đá dùng `--gem` = màu nhận diện.
- Chữ: **Literata** (tiêu đề, 500/600, nghiêng cho tên tiếng Anh/tên loài qua class `.ten-kh`) + **Be Vietnam Pro** (thân). Không dùng đậm 700.
- Motif: **nhãn mẫu vật bảo tàng** — đầu trang đá là thẻ trắng viền kép (viền 2px + outline 1px lùi vào), tấm nền pha màu `--gem` đặt icon đá, hàng thông số (Nhóm, Công thức, Độ cứng, Mỏ ở Việt Nam). Thẻ danh sách: nền `--nhan`, viền 1px `--ke`, bo 4px.
- Link: **không gạch chân**. Menu là nút bo tròn (trang đang xem = nền tối); link giữa đoạn văn (trong `.noi-dung`, `.dan`) có dải màu nhạt ở chân chữ — giữ dải này vì màu link so với chữ chỉ 2,6:1. Thẻ, danh sách hàng, mục lục, chip dùng nền/viền khi rê chuột thay cho gạch chân.
- Khối theo vai trò, không cùng một hộp trắng: cửa sổ kho (trang chủ, `/da/`): khung trắng bo 12px, cây thư mục nền `--nen`, lưới tệp nền tối `#2b3a46` (tờ giấy gập góc + nhãn màu đá), khung xem trước có sân khấu tối đèn rọi màu đá; loạt bài = khối tối, số thứ tự trong vòng tròn; tín ngưỡng = nền giấy ấm + dải trái nét đứt; chủ đề liên quan = chip; mục lục = đường ray dọc; bảng so sánh = mỗi cột một dải màu đá; trang chủ đề có ảnh bìa cạnh tiêu đề (≥52rem); chân trang có logo + điều hướng.
- Tránh: nhãn IN HOA trên tiêu đề, chuỗi "A · B · C", mũi tên "→" sau link, hiệu ứng trượt vào từng section.

## Ràng buộc bắt buộc
- `<html lang="vi">`. Toàn bộ chữ giao diện và nhãn Keystatic là tiếng Việt có dấu đầy đủ.
- Font mới phải hỗ trợ đủ dấu tiếng Việt — thử `ữ ặ ễ ỹ ở Ộ Ữ`; thân bài `line-height` ≥ 1.6.
- Tách rõ **khoa học** (`thongSo`) với **tín ngưỡng** (`tinNguong`, hiện trong khung riêng có lời lưu ý). Chủ đề `loai: tin-nguong` tự hiện lời lưu ý. Không trình bày công dụng chữa bệnh như sự thật.
- Mọi số liệu ngọc học phải có nguồn sách (`nguon`); không bịa. Nguồn chủ yếu: GIA Gem Encyclopedia, Gems & Gemology, Handbook of Mineralogy, LMHC và bài fanpage của chủ dự án.
- **Nguồn chỉ in ở bài viết** (trang đá, trang chủ đề). Game, trang thuật ngữ, so sánh và mọi chỗ dùng lại số liệu không in danh sách nguồn, chỉ link tới bài.
- `trang` trong `nguon` (Q1): chuỗi, chỉ có chữ số thì **bắt buộc** nháy (`'142'`), khoảng trang dùng "–", không viết "tr."/"pp."; nguồn không có số trang thì bỏ trường.
- `thongSo` chỉ có công thức/độ cứng/chiết suất/tỷ trọng/hệ tinh thể/ánh; lưỡng chiết, đa sắc, phát quang, cát khai nằm trong bảng ở thân bài mục "Nhận biết & kiểm định".
- Giá trị YAML có dấu `:` phải đặt trong ngoặc kép (vd. chú thích ảnh).
- **Ảnh chèn inline** trong thân bài theo thứ tự đọc: `![chú thích](/images/thu-vien/<ma>/anh.jpg)`; để `thuVien: []` để khỏi lặp lại ở "Bộ ảnh" cuối trang. Ảnh dùng lại nhiều bài → thêm vào Thư viện ảnh, không chép file trùng. Ảnh ngoài chỉ từ Wikimedia Commons (CC0/PD/CC BY/CC BY-SA), có ghi công.
- **Mỗi bài = một bài (hoặc một phần của loạt bài) trên fanpage**, không gom nhiều bài vào một trang; cuối bài giữ dòng "Bài gốc: [..](link fanpage)". Đá viết thêm không có post thì không có dòng "Bài gốc". Bài thuộc loạt: **không** gõ tay mục "Trong loạt bài" — thêm vào Keystatic > Sắp xếp > Loạt bài.
- Quy ước tên: tên chính (`ten`) là tên quốc tế, tên Việt để ở `tenViet` (tên phụ). Slug giữ tiếng Việt như cũ: `ngoc-bich-jadeite` = Jadeite, `ngoc-bich` = Nephrite, `jet` = Jet (huyền). Chỗ hiện tên đá dùng `src/ten-da.ts`: `tenDayDu` ("Ruby (Hồng ngọc)") cho ô chọn, nút lọc, danh sách một dòng; `tenHaiDong` cho tên hai dòng (thẻ, bảng, chip). Đổi slug thì thêm URL cũ vào `[...cu].astro`.
- Hiện có (theo `npm run kiem` và `ls src/content/<thư mục>`): đá 109, chủ đề 73, nhóm 13, mỏ 12, thuật ngữ 206, nơi xuất hiện 258, loạt bài 16, Thư viện ảnh 393. Xưởng: 14 dụng cụ (đã gỡ thước kẹp, mô hình giác cắt), 2 bàn (phân loại, phân cấp). Ô Luyện có 7 mỏ Việt Nam (mỏ có ≥ 2 đá chơi được) và 5 nhóm (`luyenNhomDuoc`: beryl, feldspar, garnet, pyroxene, thạch anh). Trang `/mo/` hiện 12 đá nhiều nơi nhất làm nút lọc, còn lại trong `<details>` (mở tự động khi `?da=` trỏ tới đá ẩn).
