// Kiểm tương phản WCAG (v5 PD-4): cặp token màu trong src/layouts/Base.astro và chữ trắng / chữ --muc trên màu
// nhận diện (`mau`) của từng đá. In cặp dưới 4,5:1 và màu chữ nên dùng. Chỉ in, không chặn build.
// Chạy: node scripts/kiem-tuong-phan.mjs [--tat-ca]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const GOC = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const tatCa = process.argv.includes('--tat-ca');

const hex = (s) => {
  let h = s.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const tuyen = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const doSang = (s) => {
  const [r, g, b] = hex(s).map(tuyen);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const tiSo = (a, b) => {
  const [x, y] = [doSang(a), doSang(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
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
