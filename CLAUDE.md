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
- `npm run dev`/`build` chạy trước `scripts/anh-nho.mjs`: sinh `-480.webp`/`-960.webp` cạnh ảnh + `src/anh-kich-thuoc.json` (đều gitignore); `src/anh.ts` `thongTinAnh` trả srcset/width/height.
- `npm run build` → `.vercel/output`, rồi Pagefind tạo chỉ mục vào `.vercel/output/static/pagefind` (chỉ phần tử có `data-pagefind-body`). `/tim-kiem/` **không chạy** trong `npm run dev`. Docs: https://docs.astro.build · https://keystatic.com/docs

## Cấu trúc
| Đường dẫn | Vai trò |
|---|---|
| `keystatic.config.ts` | Form soạn bài (nhãn tiếng Việt). Đổi trường ở đây thì **sửa cả** `src/content.config.ts`; đổi khối chèn (`khoiChen`) thì sửa cả `markdoc.config.mjs` (tên thẻ phải trùng) |
| `src/content.config.ts` | Schema Zod: `da`, `chuDe`, `nhom`, `mo`, `loatBai`, `thuatNgu`, `thuVien` |
| `markdoc.config.mjs` | Thẻ khối chèn `chuThich` (loai luu-y/meo/canh-bao), `theDa`, `soSanh`, inline `tu` (thuật ngữ: `{% tu muc="slug" %}từ{% /tu %}`); ảnh thân bài → `AnhBai.astro` (`<figure>` + hộp xem ảnh `HopAnh.astro` trong `[data-bo-anh]`) |
| `src/content/da/*.mdoc` | Mỗi loại đá một file. `nhom` = quan hệ tới nhóm, `mo` = nhiều mỏ, `mauSac` (lọc màu), `deNham` (ten + cachPhanBiet), `xuLy` |
| `src/content/nhom/*.mdoc` | Nhóm khoáng vật (corundum, beryl, garnet…) |
| `src/content/mo/*.mdoc` | Mỏ Việt Nam, `viDo`/`kinhDo` để chấm lên bản đồ `BanDoMo.astro` (Natural Earth 1:50m, có Hoàng Sa, Trường Sa) |
| `src/content/noi-xuat-hien/*.yaml` | Nơi xuất hiện trên thế giới (ten, quocGia gõ y hệt để gom nhóm, viDo/kinhDo ước lượng, `da` nhiều đá, nguon). Bản đồ `BanDoTheGioi.astro` (Equal Earth, khung phóng to Đông Nam Á có Hoàng Sa, Trường Sa) ở `/mo/` và trang chủ; đường viền sinh bằng `scripts/ban-do/sinh-duong-vien.mjs` từ Natural Earth 1:50m. Mỏ VN lấy tự động từ `mo` |
| `docs/game/` | Tài liệu thiết kế game web (MVP "Phòng kiểm định"). Bản chơi thử đợt 1: `/phong-kiem-dinh/` (noindex, không có trong menu), code ở `src/game/`, dữ liệu `/phong-kiem-dinh/du-lieu.json`, báo cáo độ phủ `node scripts/game/bao-cao-thong-so.mjs` |
| `src/content/loat-bai/*.yaml` | Loạt bài: danh sách có thứ tự `{discriminant: da\|chuDe\|nhom, value: slug}`. `LoatBai.astro` + `src/loat-bai.ts` tự hiện danh sách đánh số + bài trước/sau |
| `src/content/thuat-ngu/*.yaml` | Thuật ngữ (ten, tenEn, dinhNghia), dùng cho mark Thuật ngữ và trang `/thuat-ngu/` |
| `src/content/chu-de/*.mdoc` | Chủ đề chung nhiều loại đá (hiệu ứng quang học, luân xa…), có `loai` = khoa-hoc / van-hoa / tin-nguong, ảnh bìa `anhBia` (mã ảnh thư viện; `anh` chỉ cho ảnh tải lên vào `public/images/chu-de/` — trường ảnh Keystatic **xoá** đường dẫn ngoài thư mục của nó khi lưu), bộ ảnh và danh sách đá liên quan |
| `src/content/thu-vien/*.yaml` + `public/images/thu-vien/<ma>/anh.jpg` | **Thư viện ảnh** dùng chung: 72 post đã nạp sẵn. Bài đá/chủ đề chọn ảnh qua trường `thuVien` (danh sách mã ảnh); `src/thu-vien.ts` đổi mã → ảnh, `BoAnh.astro` hiển thị lưới + hộp xem ảnh (`<dialog>` + View Transitions, nền pha màu đá, ←/→/vuốt/Esc) |
| `src/lua-chon.ts` | Danh sách lựa chọn dùng chung (kiểu icon, loại chủ đề, hệ tinh thể, màu, loại chú thích, loại bài) |
| `src/pages/index.astro` | Trang chủ + lưới bộ sưu tập |
| `src/pages/da/` | Danh sách đá có bộ lọc (màu, độ cứng tách số từ chữ, nhóm, hệ tinh thể) + trang chi tiết (tự hiện "Chủ đề liên quan") |
| `src/pages/chu-de/` | Danh sách chủ đề (nhóm theo loại) + trang chi tiết |
| `src/pages/{nhom,mo,loat-bai,thuat-ngu,so-sanh,tim-kiem}` | Nhóm khoáng vật, mỏ + bản đồ, loạt bài, thuật ngữ, so sánh đá, tìm kiếm (Pagefind) |
| `src/components/GemSprite.astro` | Icon đá 2D **tự vẽ** bằng SVG, 6 kiểu cắt (`src/lua-chon.ts`), tô theo màu nhận diện. Xem trước ở `/icon` |
| `public/logo.svg`, `public/favicon.svg` | Logo (bầu dục đen `#000`, sao 6 cánh vàng `#F6F019`), đồ lại SVG từ `images/logo.jpg` |
| `public/images/da/<slug>/`, `public/images/chu-de/<slug>/` | Ảnh của từng bài |
| `images/` | 72 post infographic **do chủ dự án tự thiết kế**, được phép đăng. Chỉ là bản 206×206 px, cần bản gốc độ phân giải cao trước khi đăng |

## Trang tham khảo (chỉ học cấu trúc/phong cách — không chép chữ, không lấy ảnh)
| Trang | Học điều gì |
|---|---|
| https://www.gia.edu/amethyst | Bố cục trang chi tiết từng loại đá |
| https://www.gemologyproject.com/wiki/ | Độ sâu kiến thức: thành tạo khoáng vật, tính chất quang học |
| https://gemcrust.fandom.com/wiki/Gemstones | Phong cách minh hoạ 2D dạng game — **không tải/chép ảnh** (tài sản game có bản quyền); icon của site tự vẽ |
| https://www.gia.edu/library-recommended-books-gemology | Danh sách sách nguồn → `.claude/skills/viet-bai-da-quy/sach-tham-khao.md` |

## Skill dùng khi nào
- **tu-quyet-dinh** — mọi lựa chọn thường ngày (phạm vi, tên, nguồn mâu thuẫn, thiết kế): tự quyết (hỏi advisor nếu lớn), ghi vào `decision.md`, không hỏi chủ dự án.
- **viet-bai-da-quy** — viết/sửa bài về một loại đá hay chủ đề ngọc học.
- **frontend-design** — dựng hoặc đổi giao diện.
- **modern-web-guidance** (user-level) — tra best practice HTML/CSS/JS trước khi viết code web.
- **web-design-guidelines** — review UI sau khi dựng.

## Hệ thiết kế hiện tại
- Màu (token trong `Base.astro`): nền `--nen #f2f4f1`, thẻ/nhãn `--nhan #fff`, chữ `--muc #13212a`, phụ `--phu #52646b`, kẻ `--ke #c5cfcb`, liên kết `--lien-ket #0e6b5b`, vàng logo `--vang #f6f019` (chỉ trên nền tối); mỗi trang đá dùng `--gem` = màu nhận diện.
- Chữ: **Literata** (tiêu đề, 500/600, nghiêng cho tên tiếng Anh/tên loài qua class `.ten-kh`) + **Be Vietnam Pro** (thân), đều có subset tiếng Việt. Không dùng đậm 700.
- Motif: **nhãn mẫu vật bảo tàng** — đầu trang đá là thẻ trắng viền kép (viền 2px + outline 1px lùi vào), tấm nền pha màu `--gem` đặt icon đá, hàng thông số (Nhóm, Công thức, Độ cứng, Mỏ ở Việt Nam). Thẻ danh sách: nền `--nhan`, viền 1px `--ke`, bo 4px.
- Link: **không gạch chân**. Menu là nút bo tròn (trang đang xem = nền tối); link giữa đoạn văn (trong `.noi-dung`, `.dan`) có dải màu nhạt ở chân chữ — giữ dải này vì màu link so với chữ chỉ 2,6:1. Thẻ, danh sách hàng, mục lục, chip dùng nền/viền khi rê chuột thay cho gạch chân.
- Khối theo vai trò, không cùng một hộp trắng: khay nhung tối có đèn rọi theo màu đá (trang chủ, lưới tự xuống dòng, tối đa 12 ô — **không** dùng thanh cuộn ngang); loạt bài = khối tối, số thứ tự trong vòng tròn; tín ngưỡng = nền giấy ấm + dải trái nét đứt; chủ đề liên quan = chip; mục lục = đường ray dọc; trang `/loat-bai/` = thẻ có đường ray đánh số + icon đá; bảng so sánh = mỗi cột một dải màu đá; trang chủ đề có ảnh bìa cạnh tiêu đề (≥52rem); chân trang có logo + điều hướng.
- Tránh: nhãn IN HOA trên tiêu đề, chuỗi "A · B · C", mũi tên "→" sau link, hiệu ứng trượt vào từng section.

## Ràng buộc bắt buộc
- `<html lang="vi">`. Toàn bộ chữ giao diện và nhãn Keystatic là tiếng Việt có dấu đầy đủ.
- Font mới phải hỗ trợ đủ dấu tiếng Việt — thử `ữ ặ ễ ỹ ở Ộ Ữ`; thân bài `line-height` ≥ 1.6.
- Tách rõ **khoa học** (`thongSo`) với **tín ngưỡng** (`tinNguong`, hiện trong khung riêng có lời lưu ý). Chủ đề `loai: tin-nguong` tự hiện lời lưu ý.
- Giá trị YAML có dấu `:` phải đặt trong ngoặc kép (vd. chú thích ảnh).
- **Ảnh chèn inline** trong thân bài theo thứ tự đọc: `![chú thích](/images/thu-vien/<ma>/anh.jpg)`; để `thuVien: []` để khỏi lặp lại ở "Bộ ảnh" cuối trang. Bài thuộc loạt: **không** gõ tay mục "Trong loạt bài" — thêm bài vào Keystatic > Sắp xếp > Loạt bài (trang tự hiện); cuối bài vẫn giữ dòng "Bài gốc: [..](link fanpage)".
- Ảnh dùng lại nhiều bài → thêm vào Thư viện ảnh, không chép file trùng vào từng bài. `images/` + `images/DANH-MUC.md` là bản gốc để tra cứu. Không trình bày công dụng chữa bệnh như sự thật.
- Mọi số liệu ngọc học phải có nguồn sách (`nguon`); không bịa.
- Bài hiện có — đá (83): 11 bài theo post fanpage (`hong-ngoc`, `ngoc-luc-bao`, `thach-anh-tim`, `topaz`, `opal`, `ngoc-hong-luu`, `da-mat-trang`, `thach-anh-vang`, `howlite`, `ngoc-lam`, `mat-ho`) + 5 đá từ thẻ "Ngọc collection" (`aquamarine`, `da-mat-troi`, `fluorite`, `peridot`, `apatite`) + 19 đá **không có post fanpage** (viết theo yêu cầu chủ dự án, nguồn GIA/G&G/Handbook, **không** có dòng "Bài gốc", chưa có ảnh): `sapphire`, `spinel`, `tourmaline`, `zircon`, `alexandrite`, `chrysoberyl-mat-meo`, `morganite`, `kim-cuong`, `tanzanite`, `ngoc-bich-jadeite`, `ngoc-bich` (nephrite) — quy ước: "ngọc bích" là tên chung của jade, ghi thêm tên khoáng vật (URL cũ `/da/ngoc-phi-thuy/` chuyển hướng), `iolite`, `thach-anh-hong`, `ngoc-trai`, `ho-phach`, `lapis-lazuli`, `malachite`, `ma-nao`, `labradorite`; thêm 18 đá đợt 3 (garnet tsavorite/demantoid/spessartite/rhodolite, titanite, andalusite, thạch anh khói, ametrine, carnelian, aventurine, onyx, jasper, amazonite, rhodochrosite, sodalite, obsidian, san-ho, kyanite); thêm 30 đá đợt 4 (kunzite, hiddenite, heliodor, beryl-do, goshenite, hessonite, pyrope, almandine, uvarovite, diopside, benitoite, sinhalite, kornerupine, taaffeite, danburite, epidote, vesuvianite, scapolite, enstatite, prehnite, chrysoprase, rhodonite, chrysocolla, variscite, larimar, ammolite, jet = "huyền", moldavite, hematite, pyrite). Nhóm (13): `garnet`, `spodumene`, `corundum`, `beryl`, `thach-anh`, `feldspar`, `spinel`, `tourmaline`, `chrysoberyl`, `zoisite`, `pyroxene`, `amphibole`, `olivine`. Mỏ VN (12): `luc-yen`, `quy-chau`, `thuong-xuan`, `tan-huong-truc-lau`, `ham-rong-bien-ho`, `dak-nong`, `di-linh`, `binh-thuan`, `krong-nang`, `bao-yen`, `thach-khoan`, `phu-tho` (trường `tinh` theo tên tỉnh trong nguồn; tên sau sáp nhập 2025 ghi ở thân bài). Chủ đề (50) gồm loạt **Kiến thức nền về đá quý** (6 bài) và loạt **Lộ trình kiểm định đá quý** (`kiem-dinh-da-quy`, `kiem-dinh-1…7`, `lo-trinh-hoc-kiem-dinh`), cùng 5 loạt đợt 4: **Đá tổng hợp & xử lý** (`tong-hop-xu-ly`), **Đá quý nổi tiếng** (`da-quy-noi-tieng`), **Chăm sóc đá quý** (`cham-soc-da-quy`), **Đá quý Việt Nam** (`da-quy-viet-nam`), **Tinh thể học** (`tinh-the-hoc`). Thuật ngữ: 123. Loạt bài: 11 file trong `loat-bai/`. Nơi xuất hiện: 192 file; trang `/mo/` hiện 12 đá nhiều nơi nhất làm nút lọc, còn lại trong `<details>` "Thêm … loại đá" (mở tự động khi `?da=` trỏ tới đá ẩn). `thongSo` chỉ có công thức/độ cứng/chiết suất/tỷ trọng/hệ tinh thể/ánh; lưỡng chiết, đa sắc, phát quang, cát khai nằm trong bảng ở thân bài mục "Nhận biết & kiểm định". Kiểu icon cabochon mới: `mat-meo`, `opal`, `anh-trang`, `sao`, `cabochon-van`. Quy tắc "mỗi bài = một post fanpage" áp dụng cho bài có post; đá viết thêm thì không có dòng "Bài gốc".
- Loạt bài và chuyển hướng: **Mỗi bài = một bài (hoặc một phần của loạt bài) trên fanpage**, không gom nhiều bài vào một trang. 4 loạt bài gốc fanpage: Ý nghĩa biểu tượng (4 chủ đề `bieu-tuong-va-ho-menh`, `da-quy-theo-*`), Những loại đá phổ biến (nhóm `spodumene`, đá `topaz`), Hiệu ứng quang học (`hieu-ung-quang-hoc`, `-phan-xa`, `-khuc-xa`), Viên đá của… (9 trang đá). Chủ đề lẻ `luan-xa`, `mau-sac-da-quy`, `ngoc-collection`; `nhom-khoang-vat` tổng hợp từ GIA. URL cũ `/chu-de/vien-da-*`, `/chu-de/garnet`, `/chu-de/nhom-spodumene` chuyển hướng bằng trang tĩnh `src/pages/[...cu].astro` (không dùng `redirects` của Astro: trên Vercel nó không khớp dạng có `/` cuối). Nguồn chủ yếu là GIA Gem Encyclopedia, Gems & Gemology và bài trên fanpage của chủ dự án — khi có sách, bổ sung số trang.
