// Tạo bản ảnh nhỏ (WebP 240px cho thẻ, 480px, 960px, 1280px) cho mọi ảnh trong public/images, chạy trước astro dev/build.
// Ảnh gốc rộng hơn 480 mà chưa tới 1280 → thêm một bản WebP đúng bề rộng gốc, để srcset không cần ảnh gốc JPG cỡ MB.
// Ảnh designer tải lên qua Keystatic cũng được xử lý vì Vercel chạy lại script này mỗi lần build.
// Kết quả: <ten>-<w>.webp cạnh ảnh gốc + src/anh-kich-thuoc.json (kích thước, bản có sẵn, bề rộng thật của bản lớn).
import sharp from 'sharp';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { availableParallelism } from 'node:os';

const GOC = 'public/images';
const BANG = 'src/anh-kich-thuoc.json';
const RONG = [240, 480, 960, 1280];
const LON_NHAT = RONG[RONG.length - 1];
const anhGoc = /\.(jpe?g|png)$/i;

// Bản lớn (1280 và bản "đúng bề rộng gốc" 481–1280): khung tối đa 1280×1600, nén từ q72,
// file trên 300 KB thì hạ 6 bậc một lần, thấp nhất q48. Bản 240/480/960 giữ q78.
// Đổi PHIEN_BAN_NEN khi đổi cách nén bản lớn → lần chạy sau tạo lại mọi bản lớn, không cần xoá file tay.
const PHIEN_BAN_NEN = 'v9';
const KHOA_PHIEN_BAN = '#phienBanNen'; // khoá riêng trong BANG, không phải đường dẫn ảnh
const KHUNG = { width: LON_NHAT, height: 1600, fit: 'inside', withoutEnlargement: true };
const Q_DAU = 72, Q_BUOC = 6, Q_THAP = 48, TRAN = 300 * 1024;

async function* duyet(dir) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) yield* duyet(p);
    else if (anhGoc.test(d.name)) yield p;
  }
}

const moiNhat = async (p) => (await stat(p).catch(() => null))?.mtimeMs ?? 0;
const bangCu = JSON.parse(await readFile(BANG, 'utf8').catch(() => '{}'));
const nenLai = bangCu[KHOA_PHIEN_BAN] !== PHIEN_BAN_NEN;
const ketQua = {};
let taoMoi = 0;

async function banLon(file, ra) {
  const anh = sharp(file).resize(KHUNG);
  let q = Q_DAU, buf, info;
  for (;;) {
    ({ data: buf, info } = await anh.clone().webp({ quality: q, effort: 6 }).toBuffer({ resolveWithObject: true }));
    if (buf.length <= TRAN || q <= Q_THAP) break;
    q = Math.max(Q_THAP, q - Q_BUOC);
  }
  await writeFile(ra, buf);
  return info.width;
}

async function xuLy(file) {
  const meta = await sharp(file).metadata();
  const url = '/' + relative('public', file).replaceAll('\\', '/');
  const coBan = [];
  const rongThat = {};
  const tGoc = await moiNhat(file);
  // không phóng to ảnh nhỏ; ảnh 481–1280px thêm bản đúng bề rộng gốc
  const bac = RONG.filter((w) => meta.width > w);
  if (meta.width > 480 && meta.width <= LON_NHAT) bac.push(meta.width);
  for (const w of bac) {
    const ra = file.slice(0, -extname(file).length) + `-${w}.webp`;
    const lon = w > 960;
    const cu = (await moiNhat(ra)) < tGoc;
    if (lon) {
      let that;
      if (cu || nenLai) {
        that = await banLon(file, ra);
        taoMoi++;
      } else {
        that = (await sharp(ra).metadata()).width;
      }
      if (that !== w) rongThat[w] = that; // bị giới hạn chiều cao 1600 → hẹp hơn tên file
    } else if (cu) {
      await sharp(file).resize({ width: w }).webp({ quality: 78 }).toFile(ra);
      taoMoi++;
    }
    coBan.push(w);
  }
  ketQua[url] = { w: meta.width, h: meta.height, nho: coBan, ...(Object.keys(rongThat).length ? { rong: rongThat } : {}) };
}

// Nén song song vài ảnh một lúc (bộ mã WebP chủ yếu chạy một luồng mỗi ảnh).
const ds = [];
for await (const f of duyet(GOC)) ds.push(f);
let i = 0;
const luong = Math.max(2, Math.min(8, availableParallelism()));
await Promise.all(Array.from({ length: luong }, async () => {
  while (i < ds.length) await xuLy(ds[i++]);
}));

const sapXep = Object.fromEntries(Object.keys(ketQua).sort().map((k) => [k, ketQua[k]]));
await writeFile(BANG, JSON.stringify({ [KHOA_PHIEN_BAN]: PHIEN_BAN_NEN, ...sapXep }));
console.log(`anh-nho: ${Object.keys(ketQua).length} ảnh, tạo mới ${taoMoi} bản nhỏ${nenLai ? ` (nén lại bản lớn theo ${PHIEN_BAN_NEN})` : ''}`);

// Cảnh báo (không chặn build): ảnh Thư viện hẹp hơn 480px sẽ nhỏ hơn cột chữ và mờ trong hộp xem ảnh.
const NHO = 480;
const nho = Object.entries(sapXep).filter(([k, v]) => k.startsWith('/images/thu-vien/') && v.w < NHO);
if (nho.length) {
  console.warn(`anh-nho: ${nho.length} ảnh Thư viện hẹp hơn ${NHO}px, nên tìm bản lớn hơn:`);
  for (const [k, v] of nho) console.warn(`  ${v.w}×${v.h}  ${k}`);
}
