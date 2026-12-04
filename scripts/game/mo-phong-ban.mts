// Mô phỏng bàn thẩm định V15 (luật mới: game không tự gạch nghi vấn; người chơi tự loại theo số đo).
// Chạy sau npm run build:
//   node scripts/game/mo-phong-ban.mts [.vercel/output/static/phong-kiem-dinh/du-lieu.json]
// Kiểm:
//  1. 5000 ca (3000 ngẫu nhiên, 4×500 ép hình thức): mọi nghi vấn sai đều tách được bằng phép đo ghi được (phanBiet);
//     đáp án không bao giờ bị loại oan.
//  2. Với tập phép đo tối thiểu doKho, chỉ còn đúng 1 ứng viên khớp mọi giá trị (người chơi tự loại được).
//  3. Điểm kỳ vọng khi đoán bừa sau 0, 1, 2 phép đo (người chơi tự loại đúng mọi nghi vấn không khớp) so với đo đủ,
//     với vài mức điểm lần chọn thứ hai; chọn mức để đoán bừa sau 1 phép đo < 50% điểm đo đủ.
//  4. Mẫu tập: 100% giải được bằng khúc xạ kế + kính phân cực, đúng 4 nghi vấn, đá rời.
//  5. Phân bố doKho theo vị trí mẫu trong ca trực (chonCaTruc).
//  6. Cùng hạt giống + cùng đáp án → cùng ca (đáp án, nghi vấn, giá trị đo, hình thức, lời khách); bản lưu dựng lại đúng.
//  7. Sổ ghi: mọi dòng ≤ 10 chữ (bao thể, dấu vết ≤ 14); không còn chữ "Gạch", "Còn khả năng", "Không khớp".
import fs from 'node:fs';
import {
  taoCaBan, chonCaTruc, mauTap, caThanhLuu, caTuLuu, khopQuanSat, cauSoNgan, phepDoGhiDuoc, GIA_DUNG_CU, tuChoiCua,
  CHI_DUNG_TAP, DIEM, SAI_TOI_DA, goiHatGiong, hatGiongMoi, type CaBan, type HinhThuc,
} from '../../src/game/ban.ts';
import type { DuLieuGame, MaPhepDo } from '../../src/game/kiem-dinh.ts';

const duongDan = process.argv[2] ?? '.vercel/output/static/phong-kiem-dinh/du-lieu.json';
const dl: DuLieuGame = JSON.parse(fs.readFileSync(duongDan, 'utf8'));
const dc = dl.dungCu;
let loi = 0;
const bao = (dk: boolean, msg: string) => {
  if (!dk) {
    loi++;
    if (loi <= 30) console.log('LỖI:', msg);
  }
};
const HINH: HinhThuc[] = ['roi', 'tho', 'gan-lo', 'gan-che'];
const ghiDuoc = (c: CaBan): MaPhepDo[] =>
  GIA_DUNG_CU.filter((g) => !tuChoiCua(c.hinhThuc, g.ma)).flatMap((g) => phepDoGhiDuoc(c, g.ma, dc));
const khop = (c: CaBan, d: CaBan['dapAn'], ds: MaPhepDo[]) => ds.every((m) => khopQuanSat(d, m, c.quanSat, dc) !== false);
const conLai = (c: CaBan, ds: MaPhepDo[]) => c.nghiVan.filter((d) => khop(c, d, ds)).length;

function* toHop<T>(a: T[], k: number, tu = 0, dang: T[] = []): Generator<T[]> {
  if (dang.length === k) { yield dang; return; }
  for (let i = tu; i < a.length; i++) yield* toHop(a, k, i + 1, [...dang, a[i]]);
}

// ---------- 1 + 2 + 3 + 7 ----------
const MUC_LAN_2 = [40, 30, 20, 10, 0];
const kyVong: Record<number, number[]> = { 0: [], 1: [], 2: [] }; // số ứng viên còn lại c sau k phép đo ngẫu nhiên
let tong = 0, rong = 0, dongDai = 0, dongCam = 0;
const RE_CAM = /Gạch|Còn khả năng|Không khớp|mép bóng|Bài viết/;
function kiemCa(c: CaBan, nhan: string) {
  tong++;
  const ghi = ghiDuoc(c);
  bao(ghi.every((m) => khopQuanSat(c.dapAn, m, c.quanSat, dc) !== false), `${nhan}: loại oan đáp án ${c.dapAn.slug}`);
  for (const d of c.nghiVan) {
    if (d.slug === c.dapAn.slug) continue;
    bao(ghi.some((m) => khopQuanSat(d, m, c.quanSat, dc) === false), `${nhan}: không tách được ${d.slug} khỏi ${c.dapAn.slug} (${c.hinhThuc})`);
  }
  // 2. tập tối thiểu
  let coTap = false;
  for (const tap of toHop(ghi, c.doKho)) {
    if (conLai(c, tap) === 1) { coTap = true; break; }
  }
  bao(coTap, `${nhan}: không có tập ${c.doKho} phép đo nào chỉ còn 1 ứng viên (${c.dapAn.slug})`);
  // 3. đoán bừa sau k phép đo ngẫu nhiên (thứ tự ngẫu nhiên các phép ghi được)
  const tron = [...ghi].sort(() => Math.random() - 0.5);
  for (const k of [0, 1, 2]) kyVong[k].push(conLai(c, tron.slice(0, k)));
  // 7. sổ ghi
  for (const m of [...ghi, 'dauVet' as MaPhepDo]) {
    const cau = cauSoNgan(c.dapAn, m, c.quanSat, dc);
    if (!cau) continue;
    const chu = cau.split(/\s+/).length;
    const tran = m === 'baoThe' || m === 'dauVet' ? 14 : 10;
    if (chu > tran) { dongDai++; bao(false, `${nhan}: dòng sổ ${chu} chữ: ${cau}`); }
    if (RE_CAM.test(cau)) { dongCam++; bao(false, `${nhan}: chữ cấm trong sổ: ${cau}`); }
  }
}
for (let i = 0; i < 3000; i++) {
  const c = taoCaBan(dl, Math.random, { kho: i % 2 === 0 });
  if (!c) { rong++; continue; }
  kiemCa(c, 'ngau-nhien');
}
for (const h of HINH) for (let i = 0; i < 500; i++) {
  const c = taoCaBan(dl, Math.random, { hinhThuc: h, kho: i % 2 === 0 });
  if (!c) { rong++; continue; }
  kiemCa(c, `ep-${h}`);
}
console.log('1–2. Ca:', tong, 'không tạo được:', rong, 'dòng sổ quá dài:', dongDai, 'chữ cấm:', dongCam, 'lỗi tới đây:', loi);

// 3. kỳ vọng điểm: người chơi tự loại đúng, đoán đều trong c ứng viên còn lại; sai thì đoán lại trong c − 1.
const evCua = (c: number, p2: number) => (c <= 1 ? DIEM.LAN_1 : (DIEM.LAN_1 + (SAI_TOI_DA >= 2 ? p2 : 0)) / c);
console.log('3. Kỳ vọng điểm khi đoán bừa (so với đo đủ = 100):');
for (const p2 of MUC_LAN_2) {
  const dong = [0, 1, 2].map((k) => (kyVong[k].reduce((s, c) => s + evCua(c, p2), 0) / kyVong[k].length).toFixed(1));
  console.log(`   lần 2 = ${String(p2).padStart(2)}: sau 0 phép đo ${dong[0]}, sau 1 phép đo ${dong[1]}, sau 2 phép đo ${dong[2]}`);
}
const tb = (k: number) => (kyVong[k].reduce((s, c) => s + c, 0) / kyVong[k].length).toFixed(2);
console.log(`   số ứng viên còn lại trung bình: sau 0 ${tb(0)}, sau 1 ${tb(1)}, sau 2 ${tb(2)}`);
const ev1 = kyVong[1].reduce((s, c) => s + evCua(c, DIEM.LAN_2), 0) / kyVong[1].length;
bao(ev1 < 50, `điểm lần 2 = ${DIEM.LAN_2}: đoán bừa sau 1 phép đo kỳ vọng ${ev1.toFixed(1)} ≥ 50`);
console.log(`   mức chốt (DIEM.LAN_2 = ${DIEM.LAN_2}): sau 1 phép đo ${ev1.toFixed(1)} (< 50)`);

// ---------- 4. mẫu tập ----------
let tap = 0, tapLoi = 0;
const daTap: Record<string, number> = {};
for (let i = 0; i < 200; i++) {
  const c = mauTap(dl);
  if (!c) { tapLoi++; bao(false, 'mẫu tập null'); continue; }
  tap++;
  daTap[c.dapAn.slug] = (daTap[c.dapAn.slug] ?? 0) + 1;
  const ghi = ghiDuoc(c);
  const ok = c.hinhThuc === 'roi' && c.nghiVan.length === 4 && ghi.every((m) => CHI_DUNG_TAP.includes(m))
    && c.nghiVan.every((d) => d.slug === c.dapAn.slug || ghi.some((m) => khopQuanSat(d, m, c.quanSat, dc) === false));
  if (!ok) { tapLoi++; bao(false, `mẫu tập không giải được bằng khúc xạ kế + phân cực: ${c.dapAn.slug}`); }
  const lai = caTuLuu(dl, caThanhLuu(c));
  bao(!!lai && lai.tap === true && JSON.stringify(lai.quanSat) === JSON.stringify(c.quanSat), 'mẫu tập không dựng lại được từ bản lưu');
}
console.log('4. Mẫu tập:', tap, 'lỗi:', tapLoi, JSON.stringify(daTap));

// ---------- 5. ca trực ----------
const pbKho: Record<number, Record<number, number>> = {};
const pbHinh: Record<number, Record<string, number>> = {};
let caTrucLap = 0;
for (let n = 0; n < 400; n++) {
  const daCo = new Set<string>();
  for (let vt = 1; vt <= 5; vt++) {
    const c = chonCaTruc(dl, Math.random, { viTri: vt, tranh: daCo });
    if (!c) { bao(false, `ca trực: không chọn được mẫu ${vt}`); continue; }
    if (daCo.has(c.dapAn.slug)) caTrucLap++;
    daCo.add(c.dapAn.slug);
    (pbKho[vt] ??= {})[c.doKho] = (pbKho[vt][c.doKho] ?? 0) + 1;
    (pbHinh[vt] ??= {})[c.hinhThuc] = (pbHinh[vt][c.hinhThuc] ?? 0) + 1;
    if (vt <= 2) bao(c.hinhThuc === 'roi', `ca trực mẫu ${vt} không phải đá rời`);
    if (vt === 5) bao(c.kho, 'ca trực mẫu 5 không phải ca khó');
    kiemCa(c, `ca-truc-${vt}`);
  }
}
bao(caTrucLap === 0, `ca trực lặp đáp án ${caTrucLap} lần`);
console.log('5. doKho theo vị trí (vị trí: {doKho: số ca}):');
for (const vt of [1, 2, 3, 4, 5]) console.log(`   mẫu ${vt}: ${JSON.stringify(pbKho[vt])} hình thức ${JSON.stringify(pbHinh[vt])}`);

// ---------- 6. hạt giống ----------
let hg = 0;
const van = (c: CaBan | null) => c && JSON.stringify({
  da: c.dapAn.slug, nv: c.nghiVan.map((d) => d.slug), qs: c.quanSat, h: c.hinhThuc, k: c.khachNoi.slug, kho: c.kho,
  doKho: c.doKho, goc: c.gocCuaSo, net: c.netDung, ll: c.laiLich, ng: c.dapAnNguonGoc, bt: c.bienThe?.id ?? null,
});
for (let i = 0; i < 1000; i++) {
  const c = chonCaTruc(dl, Math.random, { viTri: 1 + (i % 5) });
  if (!c || c.hatGiong === undefined) { bao(false, 'ca không có hạt giống'); continue; }
  hg++;
  const lai = taoCaBan(dl, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug });
  bao(van(lai) === van(c), `hạt giống ${c.hatGiong}/${c.dapAn.slug} dựng ra ca khác`);
  const luu = caTuLuu(dl, JSON.parse(JSON.stringify(caThanhLuu(c))));
  bao(van(luu) === van(c), 'bản lưu dựng ra ca khác');
}
// Hạt giống gói hình thức và ca khó.
for (const h of HINH) for (const kho of [false, true]) {
  const s = goiHatGiong(hatGiongMoi(), { hinhThuc: h, kho });
  const c = taoCaBan(dl, undefined, { hatGiong: s, dapAn: 'spinel' });
  bao(!c || c.kho === kho || !kho, `hạt giống không giữ ca khó (${h})`);
}
console.log('6. Hạt giống: thử', hg, 'ca, lỗi tới đây:', loi);

console.log(loi ? `\n${loi} LỖI` : '\n0 lỗi');
process.exitCode = loi ? 1 : 0;
