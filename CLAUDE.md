# Ngọc — website phổ biến kiến thức đá quý (tiếng Việt)

## Mục tiêu
Đưa kiến thức đá quý **từ sách** lên web bằng **tiếng Việt**, dễ đọc, hiện đại, gắn với **văn hoá Việt Nam**
(địa danh mỏ đá như Lục Yên – Yên Bái, Quỳ Châu – Nghệ An; ca dao, tục ngữ, phong tục, cổ vật, ngũ hành).
Người đọc: người yêu đá, người mới học ngọc học, người mua trang sức. Việc chính của trang: **đọc và tra cứu**.
Người đăng bài là **designer, không viết code** → mọi nội dung phải soạn được qua trang quản trị, không bắt sửa file.

## Stack
- **Astro 7** + **Keystatic** (trang soạn bài) + **Markdoc** cho thân bài, deploy **Vercel** (`@astrojs/vercel`).
- Repo: https://github.com/KhoaDauTay/ngoc-gem-wiki — commit bằng tài khoản cá nhân (`user.name/email` đặt ở git config **local** của repo), **không** dùng tài khoản công ty.
- Keystatic `storage: github`: designer bấm Lưu → Keystatic commit thẳng vào `main` → Vercel tự build lại.
- Bản chạy thật: https://ngoc-gem-wiki.vercel.app — soạn bài online ở https://ngoc-gem-wiki.vercel.app/keystatic. GitHub App phải có callback `https://ngoc-gem-wiki.vercel.app/api/keystatic/github/oauth/callback` (giữ cả callback `127.0.0.1:4321` cho máy local).
- Cần 4 biến môi trường (trong `.env` local, đã gitignore, và trên Vercel): `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`, `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`. Không bao giờ commit `.env`.
- `npm run dev` → site http://localhost:4321, soạn bài http://127.0.0.1:4321/keystatic (đăng nhập GitHub).
- `npm run build` → `.vercel/output`. Docs: https://docs.astro.build · https://keystatic.com/docs

## Cấu trúc
| Đường dẫn | Vai trò |
|---|---|
| `keystatic.config.ts` | Form soạn bài (nhãn tiếng Việt). Đổi trường ở đây thì **sửa cả** `src/content.config.ts` |
| `src/content.config.ts` | Schema Zod cho 2 collection `da` và `chuDe` |
| `src/content/da/*.mdoc` | Mỗi loại đá một file |
| `src/content/chu-de/*.mdoc` | Chủ đề chung nhiều loại đá (hiệu ứng quang học, luân xa, ngũ hành…), có `loai` = khoa-hoc / van-hoa / tin-nguong, bộ ảnh và danh sách đá liên quan |
| `src/content/thu-vien/*.yaml` + `public/images/thu-vien/<ma>/anh.jpg` | **Thư viện ảnh** dùng chung: 72 post đã nạp sẵn. Bài đá/chủ đề chọn ảnh qua trường `thuVien` (danh sách mã ảnh); `src/thu-vien.ts` đổi mã → ảnh, `BoAnh.astro` hiển thị lưới + hộp xem ảnh (`<dialog>` + View Transitions, nền pha màu đá, ←/→/vuốt/Esc) |
| `src/lua-chon.ts` | Danh sách lựa chọn dùng chung (kiểu icon, loại chủ đề) |
| `src/pages/index.astro` | Trang chủ + lưới bộ sưu tập |
| `src/pages/da/[slug].astro` | Trang chi tiết đá (tự hiện "Chủ đề liên quan") |
| `src/pages/chu-de/` | Danh sách chủ đề (nhóm theo loại) + trang chi tiết |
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
- **viet-bai-da-quy** — viết/sửa bài về một loại đá hay chủ đề ngọc học.
- **frontend-design** — dựng hoặc đổi giao diện.
- **modern-web-guidance** (user-level) — tra best practice HTML/CSS/JS trước khi viết code web.
- **web-design-guidelines** — review UI sau khi dựng.

## Hệ thiết kế hiện tại
- Màu: nền đá vôi `#edf0ee`, chữ đá phiến `#1d2a2f`, phụ `#56676c`, kẻ `#c8d1cd`, liên kết ngọc bích `#17675a`; mỗi trang đá dùng `--gem` = màu nhận diện.
- Chữ: **Fraunces** (tiêu đề) + **Be Vietnam Pro** (thân), đều có subset tiếng Việt.
- Tránh: nhãn IN HOA trên tiêu đề, chuỗi "A · B · C", mũi tên "→" sau link, hiệu ứng trượt vào từng section.

## Ràng buộc bắt buộc
- `<html lang="vi">`. Toàn bộ chữ giao diện và nhãn Keystatic là tiếng Việt có dấu đầy đủ.
- Font mới phải hỗ trợ đủ dấu tiếng Việt — thử `ữ ặ ễ ỹ ở Ộ Ữ`; thân bài `line-height` ≥ 1.6.
- Tách rõ **khoa học** (`thongSo`) với **tín ngưỡng** (`tinNguong`, hiện trong khung riêng có lời lưu ý). Chủ đề `loai: tin-nguong` tự hiện lời lưu ý.
- Giá trị YAML có dấu `:` phải đặt trong ngoặc kép (vd. chú thích ảnh).
- **Ảnh chèn inline** trong thân bài theo thứ tự đọc: `![chú thích](/images/thu-vien/<ma>/anh.jpg)`; để `thuVien: []` để khỏi lặp lại ở "Bộ ảnh" cuối trang. Bài thuộc loạt kết thúc bằng mục "## Trong loạt bài …" (danh sách đánh số, bài hiện tại in đậm) và dòng "Bài gốc: [..](link fanpage)".
- Ảnh dùng lại nhiều bài → thêm vào Thư viện ảnh, không chép file trùng vào từng bài. `images/` + `images/DANH-MUC.md` là bản gốc để tra cứu. Không trình bày công dụng chữa bệnh như sự thật.
- Mọi số liệu ngọc học phải có nguồn sách (`nguon`); không bịa.
- Bài thật hiện có: đá `hong-ngoc`, `ngoc-luc-bao`, `thach-anh-tim`, `topaz`; 21 chủ đề, **mỗi chủ đề = một bài (hoặc một phần của loạt bài) trên fanpage**, không gom nhiều bài vào một trang. Loạt bài: Ý nghĩa biểu tượng (`bieu-tuong-va-ho-menh`, `da-quy-theo-cung-hoang-dao`, `da-quy-theo-thang-sinh`, `da-quy-theo-ngu-hanh`), Những loại đá phổ biến (`nhom-spodumene`, đá `topaz`), Hiệu ứng quang học (`hieu-ung-quang-hoc`, `hieu-ung-phan-xa`, `hieu-ung-khuc-xa`), Viên đá của… (9 bài `vien-da-*`); bài lẻ `luan-xa`, `mau-sac-da-quy`, `garnet`, `ngoc-collection`; `nhom-khoang-vat` là bài tổng hợp từ GIA. Nguồn chủ yếu là GIA Gem Encyclopedia, Gems & Gemology và bài trên fanpage của chủ dự án — khi có sách, bổ sung số trang.
