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
//  v4: 8. (GD-3) 0 nghi vấn khác nhóm hình dáng với đáp án ngoài deNham. 4. (GD-2) mẫu tập doKho = 2, cần đúng khúc xạ
//      kế + kính phân cực. 5. (GD-5) 1000 ca trực: 0 lần trùng câu lai lịch giữa hai mẫu liền nhau.
//      9. Số đá làm được đáp án ở mỗi vị trí ca trực (so với mốc v3 in kèm: không giảm quá 10%).
//  v5: 5. (GD-9) 1000 lượt ca trực = 5000 mẫu: tỉ lệ doKho = 1 ở mẫu 3–5 ≤ 5%; bậc 2 (doKhoMin 2) mẫu 1–2 doKho = 2.
//      10. (GD-10) Luyện mỏ: mỗi mỏ chơi được 100 lượt ca trực, đáp án thuộc mỏ, lai lịch có tên mỏ, 0 lỗi kiemCa.
//  v7: 10. (GD-1) mỗi mỏ 60 lượt = 300 ca: số ca có ≥ 2 nghi vấn thuộc mỏ (kể cả đáp án), phải 300/300 (MOC_MO_V7 ghi
//      ngưỡng thấp hơn của từng mỏ, có lý do trong decision.md); ca luyện mỏ dựng lại đúng từ bản lưu và từ hạt giống + mỏ.
//      3, 5. (GD-2) đoán bừa sau 1 phép đo theo vị trí ca trực, kiểm < 50 ở mẫu 3–5; mẫu 5 doKho ≥ 3 từ 35%.
//  v8: 4. (GD-6) mẫu tập theo lan 0…3 (mauTap(dl, rand, lan)): mỗi lan 100% caTapDung, lan 0…3 ra ≥ 2 đáp án.
//      10. (GD-2) Luyện nhóm: mỗi nhóm luyện được (nhomChoiDuoc) 60 lượt = 300 ca, ≥ 2 nghi vấn thuộc nhóm 300/300,
//      dựng lại đúng; nhóm không luyện được trả null.
//      11. (GD-1) Luyện một loại đá (phaiCo): 200 ca mỗi đá chơi được, X có trong nghi vấn 100%, đáp án là X ở 30–70% ca
//      với mọi đá có đá đi cặp (daCapPhaiCo); đá không có đá đi cặp trả null (chế độ luyện).
import fs from 'node:fs';
import {
  taoCaBan, chonCaTruc, mauTap, caThanhLuu, caTuLuu, khopQuanSat, cauSoNgan, phepDoGhiDuoc, GIA_DUNG_CU, tuChoiCua,
  CHI_DUNG_TAP, DIEM, SAI_TOI_DA, goiHatGiong, hatGiongMoi, caTapDung, nhomHinhDang, moChoiDuoc, locMo, timMo,
  laiLichMo, soNghiVanMo, NGHI_VAN_MO_TOI_THIEU, nhomChoiDuoc, soNghiVanNhom, NGHI_VAN_NHOM_TOI_THIEU, daCapPhaiCo, datPhaiCo,
  type CaBan, type HinhThuc,
} from '../../src/game/ban.ts';
import { coTheLamDapAn, daDeNham, type DuLieuGame, type MaPhepDo } from '../../src/game/kiem-dinh.ts';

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
let tong = 0, rong = 0, dongDai = 0, dongCam = 0, khacHinh = 0;
const RE_CAM = /Gạch|Còn khả năng|Không khớp|mép bóng|Bài viết/;
function kiemCa(c: CaBan, nhan: string) {
  tong++;
  const ghi = ghiDuoc(c);
  bao(ghi.every((m) => khopQuanSat(c.dapAn, m, c.quanSat, dc) !== false), `${nhan}: loại oan đáp án ${c.dapAn.slug}`);
  for (const d of c.nghiVan) {
    if (d.slug === c.dapAn.slug) continue;
    bao(ghi.some((m) => khopQuanSat(d, m, c.quanSat, dc) === false), `${nhan}: không tách được ${d.slug} khỏi ${c.dapAn.slug} (${c.hinhThuc})`);
  }
  // 8. nghi vấn cùng nhóm hình dáng (GD-3)
  const nham = new Set(daDeNham(dl, c.dapAn));
  for (const d of c.nghiVan) {
    if (d.slug === c.dapAn.slug || nham.has(d.slug) || nhomHinhDang(d) === nhomHinhDang(c.dapAn)) continue;
    khacHinh++;
    bao(false, `${nhan}: nghi vấn ${d.slug} (${d.kieu}) khác hình dáng đáp án ${c.dapAn.slug} (${c.dapAn.kieu})`);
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
console.log('1–2. Ca:', tong, 'không tạo được:', rong, 'dòng sổ quá dài:', dongDai, 'chữ cấm:', dongCam,
  'nghi vấn khác hình dáng:', khacHinh, 'lỗi tới đây:', loi);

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
  if (c.doKho !== 2 || !caTapDung(c, dc)) { tapLoi++; bao(false, `mẫu tập không cần đúng hai dụng cụ (doKho ${c.doKho}): ${c.dapAn.slug}`); }
  const lai = caTuLuu(dl, caThanhLuu(c));
  bao(!!lai && lai.tap === true && JSON.stringify(lai.quanSat) === JSON.stringify(c.quanSat), 'mẫu tập không dựng lại được từ bản lưu');
}
console.log('4. Mẫu tập:', tap, 'lỗi:', tapLoi, JSON.stringify(daTap));
// v8 GD-6: mở lại ca tập (lan = số lần đã mở) bắt đầu từ đá khác, vẫn chỉ nhận ca caTapDung.
const daTapLan: Record<number, Record<string, number>> = {};
for (let lan = 0; lan < 4; lan++) {
  for (let i = 0; i < 50; i++) {
    const c = mauTap(dl, Math.random, lan);
    if (!c) { bao(false, `mẫu tập lan ${lan}: null`); continue; }
    (daTapLan[lan] ??= {})[c.dapAn.slug] = (daTapLan[lan][c.dapAn.slug] ?? 0) + 1;
    bao(caTapDung(c, dc) && c.hinhThuc === 'roi' && c.dapAnNguonGoc === null, `mẫu tập lan ${lan}: ${c.dapAn.slug} không đạt caTapDung`);
  }
}
const dauLan = new Set(Object.values(daTapLan).flatMap((m) => Object.keys(m)));
bao(dauLan.size >= 2, `mẫu tập lan 0…3 chỉ ra ${[...dauLan]}`);
console.log('4. (GD-6) Mẫu tập theo lan:', JSON.stringify(daTapLan));

// ---------- 5. ca trực ----------
const pbKho: Record<number, Record<number, number>> = {};
// v7 GD-2: điểm kỳ vọng khi đoán bừa sau 1 phép đo ngẫu nhiên, theo vị trí mẫu.
const ev1ViTri: Record<number, number[]> = {};
const doanBua1 = (c: CaBan) => {
  const ghi = ghiDuoc(c);
  return evCua(conLai(c, ghi.length ? [ghi[Math.floor(Math.random() * ghi.length)]] : []), DIEM.LAN_2);
};
const pbHinh: Record<number, Record<string, number>> = {};
let caTrucLap = 0, laiLichLap = 0;
for (let n = 0; n < 1000; n++) {
  const daCo = new Set<string>();
  let truoc: string | undefined;
  for (let vt = 1; vt <= 5; vt++) {
    const c = chonCaTruc(dl, Math.random, { viTri: vt, tranh: daCo, laiLichTruoc: truoc });
    if (!c) { bao(false, `ca trực: không chọn được mẫu ${vt}`); continue; }
    if (c.laiLich === truoc) laiLichLap++;
    truoc = c.laiLich;
    if (daCo.has(c.dapAn.slug)) caTrucLap++;
    daCo.add(c.dapAn.slug);
    (pbKho[vt] ??= {})[c.doKho] = (pbKho[vt][c.doKho] ?? 0) + 1;
    (pbHinh[vt] ??= {})[c.hinhThuc] = (pbHinh[vt][c.hinhThuc] ?? 0) + 1;
    if (vt <= 2) bao(c.hinhThuc === 'roi', `ca trực mẫu ${vt} không phải đá rời`);
    if (vt === 5) bao(c.kho, 'ca trực mẫu 5 không phải ca khó');
    (ev1ViTri[vt] ??= []).push(doanBua1(c));
    kiemCa(c, `ca-truc-${vt}`);
  }
}
bao(caTrucLap === 0, `ca trực lặp đáp án ${caTrucLap} lần`);
bao(laiLichLap === 0, `ca trực: ${laiLichLap} lần hai mẫu liền nhau cùng câu lai lịch`);
console.log('5. Ca trực: 1000 lượt, trùng câu lai lịch liền nhau:', laiLichLap);
console.log('5. doKho theo vị trí (vị trí: {doKho: số ca}):');
for (const vt of [1, 2, 3, 4, 5]) console.log(`   mẫu ${vt}: ${JSON.stringify(pbKho[vt])} hình thức ${JSON.stringify(pbHinh[vt])}`);
// v5 GD-9: mẫu 3–5 cần ≥ 2 phép đo.
const mau35 = [3, 4, 5].reduce((s, vt) => s + Object.values(pbKho[vt] ?? {}).reduce((a, b) => a + b, 0), 0);
const mot35 = [3, 4, 5].reduce((s, vt) => s + (pbKho[vt]?.[1] ?? 0), 0);
bao(mot35 / mau35 <= 0.05, `mẫu 3–5 doKho = 1: ${mot35}/${mau35} > 5%`);
console.log(`5. (GD-9) mẫu 3–5 doKho = 1: ${mot35}/${mau35} (${((100 * mot35) / mau35).toFixed(1)}%, mốc ≤ 5%)`);
// v7 GD-2: mẫu 5 (ca khó) cần nhiều phép đo hơn mẫu 3–4.
const tongMau5 = Object.values(pbKho[5] ?? {}).reduce((a, b) => a + b, 0);
const kho3 = Object.entries(pbKho[5] ?? {}).reduce((s, [k, n]) => s + (Number(k) >= 3 ? n : 0), 0);
bao(kho3 / tongMau5 >= 0.35, `mẫu 5 doKho ≥ 3: ${kho3}/${tongMau5} < 35%`);
console.log(`5. (GD-2) mẫu 5 doKho ≥ 3: ${kho3}/${tongMau5} (${((100 * kho3) / tongMau5).toFixed(1)}%, mốc ≥ 35%)`);
const ev1Dong = [1, 2, 3, 4, 5].map((vt) => {
  const ds = ev1ViTri[vt] ?? [];
  const ev = ds.reduce((s, x) => s + x, 0) / Math.max(1, ds.length);
  // Mẫu 1–2 phần lớn giải bằng 1 phép đo (doKho 1) nên chỉ in; mẫu 3–5 cần ≥ 2 phép đo thì kiểm.
  if (vt >= 3) bao(ev < 50, `mẫu ${vt}: đoán bừa sau 1 phép đo kỳ vọng ${ev.toFixed(1)} ≥ 50`);
  return `mẫu ${vt} ${ev.toFixed(1)}`;
});
console.log(`3. (GD-2) đoán bừa sau 1 phép đo theo vị trí ca trực (mẫu 3–5 mốc < 50): ${ev1Dong.join(', ')}`);
// Bậc 2: mẫu 1–2 cũng ≥ 2 phép đo, vẫn đá rời ≤ 2.
const pbBac2: Record<number, number> = {};
for (let i = 0; i < 1000; i++) {
  const c = chonCaTruc(dl, Math.random, { viTri: 1 + (i % 2), doKhoMin: 2 });
  if (!c) { bao(false, 'bậc 2: không chọn được mẫu'); continue; }
  pbBac2[c.doKho] = (pbBac2[c.doKho] ?? 0) + 1;
  bao(c.hinhThuc === 'roi' && c.doKho <= 2, `bậc 2 mẫu ${1 + (i % 2)}: ${c.hinhThuc}, doKho ${c.doKho}`);
  kiemCa(c, 'bac-2');
}
console.log(`5. (GD-9) bậc 2, mẫu 1–2 (1000 mẫu) doKho: ${JSON.stringify(pbBac2)}`);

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

// ---------- 9. số đá làm được đáp án theo vị trí ----------
// Một đá "làm được" ở vị trí vt nếu chonCaTruc ép đáp án đó trả ca đạt điều kiện vị trí (mẫu 1–2: đá rời, doKho ≤ 2;
// mẫu 5: ca khó) trong 3 lần thử. Mốc v3 (du-lieu.json build 06/12/2026, trước GD-3): xem MOC_V3.
const MOC_V3: Record<number, number> = { 1: 107, 2: 107, 3: 107, 4: 107, 5: 78 };
const daDuoc: Record<number, number> = {};
const choi = dl.da.filter(coTheLamDapAn);
for (let vt = 1; vt <= 5; vt++) {
  let n = 0;
  for (const d of choi) {
    for (let lan = 0; lan < 3; lan++) {
      const c = chonCaTruc(dl, Math.random, { viTri: vt, dapAn: d.slug });
      if (c && (vt > 2 || (c.hinhThuc === 'roi' && c.doKho <= 2)) && (vt < 5 || c.kho)) { n++; break; }
    }
  }
  daDuoc[vt] = n;
  if (MOC_V3[vt]) bao(n >= 0.9 * MOC_V3[vt], `vị trí ${vt}: ${n} đá làm được đáp án, mốc v3 ${MOC_V3[vt]} (giảm quá 10%)`);
}
console.log(`9. Đá làm được đáp án (trên ${choi.length}) theo vị trí: ${JSON.stringify(daDuoc)}; mốc v3 ${JSON.stringify(MOC_V3)}`);

// ---------- 10. luyện mỏ (v5 GD-10) ----------
const dsMo = moChoiDuoc(dl);
bao(dsMo.length > 0, 'không có mỏ chơi được (du-lieu.json thiếu mo?)');
const loiTruocMo = loi;
const pbMo: Record<string, Record<string, number>> = {};
// v7 GD-1: số ca có ≥ 2 nghi vấn thuộc mỏ, trên số ca. Mỏ nào không đạt 300/300 thì ghi ngưỡng ở đây kèm lý do.
const MOC_MO_V7: Record<string, number> = {};
const haiMo: Record<string, [number, number]> = {};
for (const m of dsMo) {
  const mo = timMo(dl, m.slug)!;
  for (let n = 0; n < 60; n++) {
    const daCo = new Set<string>();
    let truoc: string | undefined;
    for (let vt = 1; vt <= 5; vt++) {
      const c = chonCaTruc(dl, Math.random, { viTri: vt, loc: locMo(m.slug), mo, tranh: daCo, laiLichTruoc: truoc });
      if (!c) { bao(false, `mỏ ${m.slug}: không chọn được mẫu ${vt}`); continue; }
      daCo.add(c.dapAn.slug);
      truoc = c.laiLich;
      bao(c.dapAn.mo.includes(m.slug), `mỏ ${m.slug}: đáp án ${c.dapAn.slug} không thuộc mỏ`);
      bao(c.laiLich === laiLichMo(mo, c.hinhThuc) && c.laiLich.includes(mo.ten), `mỏ ${m.slug}: lai lịch "${c.laiLich}"`);
      (pbMo[m.slug] ??= {})[c.dapAn.slug] = (pbMo[m.slug][c.dapAn.slug] ?? 0) + 1;
      const dem = (haiMo[m.slug] ??= [0, 0]);
      dem[1]++;
      if (soNghiVanMo(c, m.slug) >= NGHI_VAN_MO_TOI_THIEU) dem[0]++;
      // Dựng lại: bản lưu (caTuLuu) và hạt giống + đáp án + mỏ cho đúng ca này.
      const luu = caTuLuu(dl, JSON.parse(JSON.stringify(caThanhLuu(c))));
      bao(van(luu) === van(c) && luu?.mo?.slug === m.slug, `mỏ ${m.slug}: bản lưu dựng ra ca khác`);
      const lai = taoCaBan(dl, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, mo });
      bao(van(lai) === van(c), `mỏ ${m.slug}: hạt giống + mỏ dựng ra ca khác`);
      kiemCa(c, `mo-${m.slug}-${vt}`);
    }
  }
}
for (const m of dsMo) {
  const [co, tongMo] = haiMo[m.slug] ?? [0, 0];
  const nguong = MOC_MO_V7[m.slug] ?? tongMo;
  bao(co >= nguong, `mỏ ${m.slug}: ${co}/${tongMo} ca có ≥ 2 nghi vấn thuộc mỏ (ngưỡng ${nguong})`);
}
console.log(`10. Luyện mỏ: ${dsMo.length} mỏ × 60 lượt, lỗi: ${loi - loiTruocMo}`);
for (const m of dsMo) {
  const [co, tongMo] = haiMo[m.slug] ?? [0, 0];
  console.log(`   ${m.slug}: ≥ 2 nghi vấn thuộc mỏ ${co}/${tongMo}; đáp án ${JSON.stringify(pbMo[m.slug])}`);
}

// ---------- 10. luyện nhóm (v8 GD-2) ----------
const dsNhom = nhomChoiDuoc(dl);
const loiTruocNhom = loi;
const haiNhom: Record<string, [number, number]> = {};
const pbNhom: Record<string, Record<string, number>> = {};
for (const n of dsNhom) {
  for (let lan = 0; lan < 60; lan++) {
    const daCo = new Set<string>();
    let truoc: string | undefined;
    for (let vt = 1; vt <= 5; vt++) {
      const c = chonCaTruc(dl, Math.random, { viTri: vt, nhom: n.slug, tranh: daCo, laiLichTruoc: truoc });
      const dem = (haiNhom[n.slug] ??= [0, 0]);
      dem[1]++;
      if (!c) { bao(false, `nhóm ${n.slug}: không chọn được mẫu ${vt}`); continue; }
      daCo.add(c.dapAn.slug);
      const llTruoc = truoc;
      truoc = c.laiLich;
      bao(c.dapAn.nhom === n.slug, `nhóm ${n.slug}: đáp án ${c.dapAn.slug} không thuộc nhóm`);
      if (soNghiVanNhom(c, n.slug) >= NGHI_VAN_NHOM_TOI_THIEU) dem[0]++;
      (pbNhom[n.slug] ??= {})[c.dapAn.slug] = (pbNhom[n.slug][c.dapAn.slug] ?? 0) + 1;
      const luu = caTuLuu(dl, JSON.parse(JSON.stringify(caThanhLuu(c))));
      bao(van(luu) === van(c) && luu?.nhomLuyen === n.slug, `nhóm ${n.slug}: bản lưu dựng ra ca khác`);
      // Câu lai lịch tránh câu mẫu trước (laiLichTruoc): dựng lại từ hạt giống cũng truyền câu đó, như bản lưu giữ chỉ số câu.
      const lai = taoCaBan(dl, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, nhom: n.slug, laiLichTruoc: llTruoc });
      bao(van(lai) === van(c), `nhóm ${n.slug}: hạt giống + nhóm dựng ra ca khác`);
      kiemCa(c, `nhom-${n.slug}-${vt}`);
    }
  }
}
for (const n of dsNhom) {
  const [co, tongN] = haiNhom[n.slug] ?? [0, 0];
  bao(co === tongN && tongN === 300, `nhóm ${n.slug}: ${co}/${tongN} ca có ≥ 2 nghi vấn thuộc nhóm`);
}
const nhomBo = ((dl.nhom as { slug: string }[] | undefined) ?? []).map((n) => n.slug).filter((s) => !dsNhom.some((n) => n.slug === s));
for (const s of nhomBo) bao(chonCaTruc(dl, Math.random, { viTri: 1, nhom: s }) === null, `nhóm ${s} không luyện được mà vẫn ra ca`);
console.log(`10. (GD-2) Luyện nhóm: ${dsNhom.length} nhóm × 60 lượt, lỗi: ${loi - loiTruocNhom}; không luyện được: ${nhomBo.join(', ')}`);
for (const n of dsNhom) {
  const [co, tongN] = haiNhom[n.slug] ?? [0, 0];
  console.log(`   ${n.slug}: ≥ 2 nghi vấn thuộc nhóm ${co}/${tongN}; đáp án ${JSON.stringify(pbNhom[n.slug])}`);
}

// ---------- 11. luyện một loại đá (v8 GD-1) ----------
const loiTruocPc = loi;
const khongCap: string[] = [];
const tiLeX: number[] = [];
let caPc = 0;
for (const x of choi) {
  const cap = daCapPhaiCo(dl, x.slug);
  if (!cap.length) {
    khongCap.push(x.slug);
    bao(chonCaTruc(dl, Math.random, { viTri: 1, phaiCo: x.slug }) === null, `phaiCo ${x.slug}: không có đá đi cặp mà vẫn ra ca`);
    continue;
  }
  let laX = 0, co = 0;
  for (let i = 0; i < 200; i++) {
    const c = chonCaTruc(dl, Math.random, { viTri: 1 + (i % 5), phaiCo: x.slug });
    if (!c) { bao(false, `phaiCo ${x.slug}: không chọn được mẫu ${1 + (i % 5)}`); continue; }
    co++;
    caPc++;
    if (c.dapAn.slug === x.slug) laX++;
    bao(datPhaiCo(dl, c, x.slug, cap), `phaiCo ${x.slug}: X hay đá đi cặp không có trong ${c.nghiVan.map((d) => d.slug)}`);
    if (i % 20 === 0) {
      const luu = caTuLuu(dl, JSON.parse(JSON.stringify(caThanhLuu(c))));
      bao(van(luu) === van(c) && luu?.phaiCo === x.slug, `phaiCo ${x.slug}: bản lưu dựng ra ca khác`);
      const lai = taoCaBan(dl, undefined, { hatGiong: c.hatGiong, dapAn: c.dapAn.slug, phaiCo: x.slug });
      bao(van(lai) === van(c), `phaiCo ${x.slug}: hạt giống + phaiCo dựng ra ca khác`);
    }
    kiemCa(c, `phaiCo-${x.slug}`);
  }
  const p = co ? laX / co : 0;
  tiLeX.push(p);
  bao(p >= 0.3 && p <= 0.7, `phaiCo ${x.slug}: đáp án là X ở ${(100 * p).toFixed(0)}% ca (mốc 30–70%)`);
}
const tlMin = Math.min(...tiLeX), tlMax = Math.max(...tiLeX);
console.log(`11. (GD-1) Luyện một loại đá: ${choi.length - khongCap.length} đá × 200 ca = ${caPc} ca, đáp án là X ${(100 * tlMin).toFixed(0)}–${(100 * tlMax).toFixed(0)}%, lỗi: ${loi - loiTruocPc}`);
console.log(`   không có đá đi cặp (chế độ luyện, không điểm): ${khongCap.length} đá: ${khongCap.join(', ')}`);

console.log(loi ? `\n${loi} LỖI` : '\n0 lỗi');
process.exitCode = loi ? 1 : 0;
