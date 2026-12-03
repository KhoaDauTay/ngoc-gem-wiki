// Tạo bản ảnh nhỏ (WebP 240px cho thẻ, 480px, 960px, 1280px) cho mọi ảnh trong public/images, chạy trước astro dev/build.
// Ảnh gốc rộng hơn 480 mà chưa tới 1280 → thêm một bản WebP đúng bề rộng gốc, để srcset không cần ảnh gốc JPG cỡ MB.
// Ảnh designer tải lên qua Keystatic cũng được xử lý vì Vercel chạy lại script này mỗi lần build.
// Kết quả: <ten>-<w>.webp cạnh ảnh gốc + src/anh-kich-thuoc.json (kích thước, bản có sẵn).
import sharp from 'sharp';
import { readdir, stat, writeFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';

const GOC = 'public/images';
const RONG = [240, 480, 960, 1280];
const LON_NHAT = RONG[RONG.length - 1];
const anhGoc = /\.(jpe?g|png)$/i;

async function* duyet(dir) {
  for (const d of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, d.name);
    if (d.isDirectory()) yield* duyet(p);
    else if (anhGoc.test(d.name)) yield p;
  }
}

const moiNhat = async (p) => (await stat(p).catch(() => null))?.mtimeMs ?? 0;
const ketQua = {};
let taoMoi = 0;

for await (const file of duyet(GOC)) {
  const meta = await sharp(file).metadata();
  const url = '/' + relative('public', file).replaceAll('\\', '/');
  const coBan = [];
  const tGoc = await moiNhat(file);
  // không phóng to ảnh nhỏ; ảnh 481–1280px thêm bản đúng bề rộng gốc
  const bac = RONG.filter((w) => meta.width > w);
  if (meta.width > 480 && meta.width <= LON_NHAT) bac.push(meta.width);
  for (const w of bac) {
    const ra = file.slice(0, -extname(file).length) + `-${w}.webp`;
    if ((await moiNhat(ra)) < tGoc) {
      await sharp(file).resize({ width: w }).webp({ quality: 78 }).toFile(ra); // cùng chất lượng cho mọi bậc
      taoMoi++;
    }
    coBan.push(w);
  }
  ketQua[url] = { w: meta.width, h: meta.height, nho: coBan };
}

await writeFile('src/anh-kich-thuoc.json', JSON.stringify(ketQua));
console.log(`anh-nho: ${Object.keys(ketQua).length} ảnh, tạo mới ${taoMoi} bản nhỏ`);
