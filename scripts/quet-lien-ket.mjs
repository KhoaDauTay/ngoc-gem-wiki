// Quét link nội bộ trong bản build (không đọc dev server: ở V9 dev trả 200 cho bản cũ).
//
//   npm run build && npm run quet
//   node scripts/quet-lien-ket.mjs [thư-mục]   mặc định .vercel/output/static
//
// Mỗi href/src nội bộ phải có file tương ứng (x/ → x/index.html); neo #id phải có trên trang đích.
// Bỏ qua /keystatic, /api; với /_astro/ và /pagefind/ chỉ kiểm thư mục có tồn tại.
// Có link hỏng thì thoát mã 1.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, resolve, extname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const GOC = fileURLToPath(new URL('..', import.meta.url));
const thamSo = process.argv.slice(2).find((a) => !a.startsWith('--'));
const THU_MUC = resolve(thamSo ?? join(GOC, '.vercel', 'output', 'static'));
const NGUON_SITE = 'https://ngoc-gem-wiki.vercel.app';

if (!existsSync(THU_MUC)) {
  console.error(`Không thấy thư mục ${THU_MUC}. Chạy "npm run build" trước.`);
  process.exit(1);
}

function dsHtml(thuMuc, ket = []) {
  for (const e of readdirSync(thuMuc, { withFileTypes: true })) {
    const p = join(thuMuc, e.name);
    if (e.isDirectory()) {
      if (e.name === '_astro' || e.name === 'pagefind') continue;
      dsHtml(p, ket);
    } else if (e.name.endsWith('.html')) ket.push(p);
  }
  return ket;
}

const giaiThucThe = (s) =>
  s
    .replace(/&amp;|&#0*38;|&#x0*26;/gi, '&')
    .replace(/&quot;|&#0*34;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'");
const giaiUrl = (s) => {
  try { return decodeURIComponent(s); } catch { return s; }
};
const laFile = (p) => existsSync(p) && statSync(p).isFile();
const laThuMuc = (p) => existsSync(p) && statSync(p).isDirectory();

// Đường dẫn URL của một file HTML: a/index.html → /a/, a/b.html → /a/b.html
const urlCuaFile = (f) => {
  const r = '/' + relative(THU_MUC, f).replaceAll('\\', '/');
  return r.endsWith('/index.html') ? r.slice(0, -'index.html'.length) : r;
};

// Đường dẫn URL → file trong bản build (hoặc null).
function fileCuaUrl(duong) {
  const p = join(THU_MUC, giaiUrl(duong));
  if (duong.endsWith('/')) return laFile(join(p, 'index.html')) ? join(p, 'index.html') : null;
  if (laFile(p)) return p;
  if (!extname(duong)) {
    if (laFile(join(p, 'index.html'))) return join(p, 'index.html');
    if (laFile(p + '.html')) return p + '.html';
  }
  return null;
}

const boiNho = new Map(); // file HTML → nội dung đã bỏ script/style
const docHtml = (f) => {
  if (!boiNho.has(f)) {
    const chu = readFileSync(f, 'utf8')
      .replace(/<script\b([^>]*)>[\s\S]*?<\/script>/gi, '<script$1></script>')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '<style></style>')
      .replace(/<!--[\s\S]*?-->/g, '');
    boiNho.set(f, chu);
  }
  return boiNho.get(f);
};
const boiNhoId = new Map();
const idCua = (f) => {
  if (!boiNhoId.has(f)) {
    const ids = new Set();
    for (const m of docHtml(f).matchAll(/\s(?:id|name)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) ids.add(giaiThucThe(m[1] ?? m[2] ?? m[3]));
    boiNhoId.set(f, ids);
  }
  return boiNhoId.get(f);
};

const BO_QUA = ['/keystatic', '/api'];
const CHI_THU_MUC = ['/_astro/', '/pagefind/'];

const trang = dsHtml(THU_MUC);
const urlDaKiem = new Map(); // url (có neo) → lý do hỏng hoặc ''
const hong = []; // { trang, url, lyDo }

function kiemUrl(urlGoc, trangUrl) {
  let url = giaiThucThe(urlGoc.trim());
  if (!url || /^(mailto:|tel:|javascript:|data:|blob:)/i.test(url)) return null;
  if (url.startsWith(NGUON_SITE)) url = url.slice(NGUON_SITE.length) || '/';
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith('//')) return null; // link ngoài
  // Tuyệt đối hoá link tương đối, bỏ ?query.
  const [phanDau, ...neoPhan] = url.split('#');
  const neo = neoPhan.join('#');
  let duong = phanDau.split('?')[0];
  if (!duong) duong = trangUrl;
  else if (!duong.startsWith('/')) duong = posix.join(trangUrl.endsWith('/') ? trangUrl : posix.dirname(trangUrl) + '/', duong) + (duong.endsWith('/') ? '/' : '');
  duong = duong.replace(/\/{2,}/g, '/');
  if (BO_QUA.some((b) => duong === b || duong.startsWith(b + '/'))) return null;
  const khoa = duong + (neo ? '#' + neo : '');
  if (urlDaKiem.has(khoa)) return urlDaKiem.get(khoa);

  let lyDo = '';
  const chiThuMuc = CHI_THU_MUC.find((b) => duong.startsWith(b));
  if (chiThuMuc) {
    if (!laThuMuc(join(THU_MUC, chiThuMuc))) lyDo = `không có thư mục ${chiThuMuc}`;
  } else {
    const f = fileCuaUrl(duong);
    if (!f) lyDo = 'không có file';
    else if (neo && f.endsWith('.html') && !idCua(f).has(giaiUrl(neo))) lyDo = `không có neo #${neo}`;
  }
  urlDaKiem.set(khoa, lyDo);
  return lyDo;
}

for (const f of trang) {
  const trangUrl = urlCuaFile(f);
  for (const m of docHtml(f).matchAll(/\s(?:href|src)=(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi)) {
    const lyDo = kiemUrl(m[1] ?? m[2] ?? m[3], trangUrl);
    if (lyDo) hong.push({ trang: trangUrl, url: giaiThucThe(m[1] ?? m[2] ?? m[3]), lyDo });
  }
}

const tuongDoi = relative(GOC, THU_MUC).replaceAll('\\', '/') || THU_MUC;
const neoHong = hong.filter((h) => h.lyDo.startsWith('không có neo')).length;
if (hong.length) {
  console.log(`Link hỏng (${hong.length}):`);
  for (const h of hong) console.log(`  ${h.trang}  ${h.url}  (${h.lyDo})`);
}
console.log(
  `Quét ${tuongDoi}: ${trang.length} trang, ${urlDaKiem.size} URL nội bộ, ${hong.length} link hỏng (trong đó ${neoHong} neo hỏng).`,
);
if (hong.length) process.exitCode = 1;
