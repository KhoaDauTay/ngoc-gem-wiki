// Kiểm tương phản WCAG (v5 PD-4): cặp token màu trong src/layouts/Base.astro và chữ trắng / chữ --muc trên màu
// nhận diện (`mau`) của từng đá. In cặp dưới 4,5:1 và màu chữ nên dùng. Chỉ in, không chặn build.
// --cap-that (v6): đo cặp chữ / nền thật trên trang. Site gần như không đặt chữ lên `mau` thuần mà lên
// color-mix(in oklab, var(--gem) N%, …); chế độ này đọc các color-mix đó trong CSS của FILE_CAP_THAT, tìm màu chữ
// đặt lên, pha đúng oklab cho từng màu đá rồi in cặp dưới 4,5:1. Thoát 1 khi có cặp không đạt.
// Chạy: node scripts/kiem-tuong-phan.mjs [--tat-ca] [--cap-that]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const GOC = decodeURIComponent(new URL('..', import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');
const tatCa = process.argv.includes('--tat-ca');
const capThat = process.argv.includes('--cap-that');

const hex = (s) => {
  let h = s.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const tuyen = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
// Nhận chuỗi hex hoặc mảng sRGB [0..1].
const rgb = (s) => (Array.isArray(s) ? s : hex(s));
const doSang = (s) => {
  const [r, g, b] = rgb(s).map(tuyen);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const tiSo = (a, b) => {
  const [x, y] = [doSang(a), doSang(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
// sRGB <-> OKLab (Björn Ottosson), để pha màu như color-mix(in oklab, …) của trình duyệt.
const sangOklab = (s) => {
  const [r, g, b] = rgb(s).map(tuyen);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q,
  ];
};
const tuOklab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const q = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q,
  ].map((c) => Math.min(1, Math.max(0, gamma(Math.max(0, c)))));
};
// color-mix(in oklab, a p%, b): p là phần của a (0..1).
export const phaOklab = (a, b, p) => {
  const [x, y] = [sangOklab(a), sangOklab(b)];
  return tuOklab(x.map((v, i) => v * p + y[i] * (1 - p)));
};
// color-mix(in oklab, a p%, transparent) = a với độ đục p; trình duyệt chồng lên nền trong sRGB.
const chong = (a, p, nen) => rgb(a).map((v, i) => v * p + rgb(nen)[i] * (1 - p));
const hexCua = (c) => '#' + rgb(c).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
const so = (n) => n.toFixed(2).replace('.', ',');

// ---------- Token trong Base.astro ----------
const base = readFileSync(join(GOC, 'src/layouts/Base.astro'), 'utf8');
const token = Object.fromEntries([...base.matchAll(/--([a-z-]+):\s*(#[0-9a-fA-F]{3,6})\b/g)].map((m) => [m[1], m[2]]));
// Cặp chữ / nền thật sự dùng. `ke` là đường kẻ trang trí (mốc 3:1 chỉ để biết), `vang` chỉ trên nền tối.
const CAP = [
  ['muc', 'nen', 4.5, 'chữ thân trên nền trang'],
  ['muc', 'nhan', 4.5, 'chữ thân trên thẻ'],
  ['phu', 'nen', 4.5, 'chữ phụ trên nền trang'],
  ['phu', 'nhan', 4.5, 'chữ phụ trên thẻ'],
  ['lien-ket', 'nen', 4.5, 'link trên nền trang'],
  ['lien-ket', 'nhan', 4.5, 'link trên thẻ'],
  ['#ffffff', 'muc', 4.5, 'chữ trắng trên nút tối (menu đang xem)'],
  ['vang', 'muc', 4.5, 'vàng logo trên nền tối'],
  ['vang', '#2b3a46', 4.5, 'vàng trên lưới Kho'],
  ['ke', 'nen', 3, 'đường kẻ trang trí: chỉ để biết, viền ô nhập dùng #788883'],
];
const lay = (k) => (k.startsWith('#') ? k : token[k]);
console.log('Token (Base.astro):');
let thieuToken = 0;
for (const [chu, nen, moc, ghi] of CAP) {
  const a = lay(chu), b = lay(nen);
  if (!a || !b) { console.log(`  thiếu token ${!a ? chu : nen}`); thieuToken++; continue; }
  const t = tiSo(a, b);
  console.log(`  ${t >= moc ? 'đạt ' : 'THẤP'} ${so(t).padStart(5)}:1  (mốc ${so(moc)})  ${chu} trên ${nen}: ${ghi}`);
}

// ---------- Màu nhận diện của đá ----------
const thuMuc = join(GOC, 'src/content/da');
const da = readdirSync(thuMuc).filter((f) => f.endsWith('.mdoc')).map((f) => {
  const s = readFileSync(join(thuMuc, f), 'utf8');
  const mau = s.match(/^mau:\s*['"]?(#[0-9a-fA-F]{3,6})/m)?.[1];
  const ten = s.match(/^ten:\s*['"]?(.+?)['"]?\s*$/m)?.[1] ?? f;
  return { slug: f.replace(/\.mdoc$/, ''), ten, mau };
}).filter((d) => d.mau);

const muc = token.muc ?? '#13212a';
let canTrang = 0, canMuc = 0, khongDat = 0;
const hang = da.map((d) => {
  const trang = tiSo('#ffffff', d.mau), toi = tiSo(muc, d.mau);
  const nen = trang >= toi ? 'trắng' : '--muc';
  if (nen === 'trắng') canTrang++; else canMuc++;
  if (Math.max(trang, toi) < 4.5) khongDat++;
  return { ...d, trang, toi, nen };
});
console.log(`\nMàu nhận diện của ${da.length} đá (chữ trắng / chữ --muc ${muc} trên nền \`mau\`):`);
for (const h of hang) {
  const xau = h.trang < 4.5 && h.toi < 4.5;
  if (!tatCa && !xau) continue;
  console.log(`  ${xau ? 'THẤP' : 'đạt '} ${h.slug.padEnd(24)} ${h.mau}  trắng ${so(h.trang).padStart(5)}  --muc ${so(h.toi).padStart(5)}  nên dùng chữ ${h.nen}`);
}
if (!tatCa) {
  // Mặc định chỉ in đá cả hai màu chữ đều dưới 4,5:1; với đá khác in danh sách màu chữ nên dùng gọn.
  const trangDs = hang.filter((h) => h.nen === 'trắng').map((h) => h.slug);
  console.log(`  Chữ trắng tốt hơn (${trangDs.length}): ${trangDs.join(', ') || '(không)'}`);
  console.log(`  Chữ --muc tốt hơn: ${canMuc} đá còn lại. Thêm --tat-ca để in từng đá.`);
}
console.log(`\nKiểm tương phản: ${CAP.length} cặp token, ${da.length} màu đá; ${khongDat} màu đá không đạt 4,5:1 với cả hai màu chữ.`);
if (thieuToken) console.log(`Thiếu ${thieuToken} token.`);

// ---------- --cap-that: chữ trên nền pha màu đá ----------
if (capThat) {
  const FILE_CAP_THAT = ['src/pages/da/[slug].astro', 'src/components/BangSoSanh.astro', 'src/components/LuoiDa.astro', 'src/pages/nhom/[slug].astro'];
  // Khối chỉ đặt ảnh hoặc icon, không có chữ (tấm màu đá của nhãn và thẻ).
  const KHONG_CHU = /\.tam\b/;
  const GIA_LOP = /:(hover|focus-visible|focus|active)\b/g;

  // Tách CSS thành luật { sel, khai } phẳng, đi xuyên @media. Chỉ đủ cho CSS trong file Astro của site.
  const tachLuat = (css) => {
    const ra = [];
    const di = (s) => {
      let i = 0;
      while (i < s.length) {
        const mo = s.indexOf('{', i);
        if (mo < 0) break;
        const dau = s.slice(i, mo).trim();
        let sau = 1, j = mo + 1;
        while (j < s.length && sau) { if (s[j] === '{') sau++; else if (s[j] === '}') sau--; j++; }
        const than = s.slice(mo + 1, j - 1);
        if (dau.startsWith('@')) di(than);
        else ra.push({ sel: dau, khai: than });
        i = j;
      }
    };
    di(css.replace(/\/\*[\s\S]*?\*\//g, ''));
    return ra;
  };
  // Tách theo dấu phẩy ở mức ngoài cùng (bỏ qua phẩy trong ngoặc).
  const tachPhay = (s) => {
    const ra = []; let sau = 0, dau = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') sau++; else if (s[i] === ')') sau--;
      else if (s[i] === ',' && !sau) { ra.push(s.slice(dau, i)); dau = i + 1; }
    }
    ra.push(s.slice(dau));
    return ra.map((x) => x.trim()).filter(Boolean);
  };
  const boGlobal = (s) => s.replace(/:global\(((?:[^()]|\([^()]*\))*)\)/g, '$1').replace(/\s+/g, ' ').trim();
  const giaTri = (khai, ten) => khai.match(new RegExp(`(?:^|;)\\s*${ten}\\s*:\\s*([^;]+)`))?.[1].trim();
  const giaiMau = (v) => {
    if (!v) return undefined;
    const t = v.match(/^var\(--([a-z-]+)/);
    if (t) return token[t[1]];
    if (/^#[0-9a-f]{3,6}$/i.test(v)) return v;
    return undefined;
  };

  const MIX = /color-mix\(in oklab,\s*var\(--gem[^)]*\)\s*(\d+(?:\.\d+)?)%\s*,\s*(var\(--[a-z-]+\)|#[0-9a-fA-F]{3,6}|transparent)\s*\)/;
  const nen = []; // { file, sel, p, voi, chu: [{ ten, mau }] }
  let boQua = 0;
  for (const f of FILE_CAP_THAT) {
    const src = readFileSync(join(GOC, f), 'utf8');
    const css = [...src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
    const luat = tachLuat(css).flatMap((l) => tachPhay(l.sel).map((sel) => ({ sel: boGlobal(sel), khai: l.khai })));
    const mauChu = (sel) => {
      const l = luat.findLast((x) => x.sel === sel && giaTri(x.khai, 'color'));
      return l && giaTri(l.khai, 'color');
    };
    for (const l of luat) {
      for (const tt of ['background', 'background-color', 'box-shadow']) {
        const v = giaTri(l.khai, tt);
        const m = v?.match(MIX);
        if (!m) continue;
        if (tt === 'box-shadow' && !/\binset\b/.test(v)) continue;
        if (KHONG_CHU.test(l.sel.split(' ').pop())) { boQua++; continue; }
        const goc = l.sel.replace(GIA_LOP, '');
        // Màu chữ: cùng luật, rồi luật gốc (bỏ :hover…), rồi luật con bên trong (vd. `thead th a`), cuối cùng --muc.
        let chu = giaTri(l.khai, 'color') ? [giaTri(l.khai, 'color')] : [];
        if (!chu.length && mauChu(goc)) chu = [mauChu(goc)];
        if (!chu.length) chu = [...new Set(luat.filter((x) => x.sel.replace(GIA_LOP, '').startsWith(goc + ' ') && giaTri(x.khai, 'color')).map((x) => giaTri(x.khai, 'color')))];
        if (!chu.length) chu = ['var(--muc)'];
        nen.push({ file: f, sel: l.sel, p: Number(m[1]) / 100, voi: m[2], chu: chu.map((c) => ({ ten: c, mau: giaiMau(c) ?? token.muc })) });
      }
    }
  }

  console.log(`\nCặp thật (--cap-that): ${nen.length} nền pha màu đá có chữ trong ${FILE_CAP_THAT.length} file (bỏ qua ${boQua} khối chỉ ảnh/icon), ${da.length} màu đá.`);
  let thap = 0, nhoNhat = Infinity, choNhoNhat = '';
  for (const n of nen) {
    for (const c of n.chu) {
      const loi = [];
      for (const d of da) {
        // Pha với transparent: chồng lên cả --nhan và --nen, lấy nền xấu hơn.
        const cacNen = n.voi === 'transparent'
          ? [chong(d.mau, n.p, token.nhan), chong(d.mau, n.p, token.nen)]
          : [phaOklab(d.mau, giaiMau(n.voi) ?? n.voi, n.p)];
        const t = Math.min(...cacNen.map((b) => tiSo(c.mau, b)));
        if (t < nhoNhat) { nhoNhat = t; choNhoNhat = `${d.slug}, chữ ${c.ten} trên ${n.sel}`; }
        if (t < 4.5) loi.push(`${d.slug} ${so(t)}:1 (nền ${hexCua(cacNen[0])})`);
      }
      const dau = `${n.file}  ${n.sel}  gem ${Math.round(n.p * 100)}% + ${n.voi}, chữ ${c.ten}`;
      if (loi.length) { thap += loi.length; console.log(`  THẤP ${dau}: ${loi.length} đá\n       ${loi.join(', ')}`); }
      else if (tatCa) console.log(`  đạt  ${dau}`);
    }
  }
  console.log(`Cặp thật: ${thap} cặp chữ dưới 4,5:1. Thấp nhất ${so(nhoNhat)}:1 (${choNhoNhat}).`);
  if (thap) process.exitCode = 1;
}
