// A10 (đợt hiệu ứng 3D): so mốc TRƯỚC (Đợt 0) với mốc SAU cho ba bản ghi của script node:
//   tiêu chí số (kiem-tieu-chi.mts --ghi), hằng số (quet-hang-so.mts --ghi), dữ liệu 107 đá (quet-du-lieu.mts --ghi).
// Ảnh và số đo trình duyệt so bằng anh-moc.mts --cham <sau> --truoc <truoc>.
//
// Dùng: node scripts/game/do-3d/so-moc.mts [--truoc moc/truoc] [--sau moc/sau]
//   đọc <tiền tố>-tieu-chi.json, <tiền tố>-hang-so.json, <tiền tố>-du-lieu.json (thiếu file nào thì bỏ phần đó).
// v8 3D-1: node scripts/game/do-3d/so-moc.mts --hien-tuong moc/v7-hien-tuong.json --sau-ht <kq.json>
//   so một lần đo cảnh hiện tượng (sau khi sửa shader) với mốc pixel v7: chấm lại cả hai bằng anh-moc.mts chamKetQua,
//   in dòng đổi đạt ↔ trượt, dòng mới, cảnh thiếu. Thoát mã 1 khi có dòng trượt mới (mốc đạt hay chưa có mà nay trượt).
import { existsSync, readFileSync } from 'node:fs';
import { chamKetQua, type Dong, type KetQuaCanh } from './anh-moc.mts';

type Ket = { nhom: string; ten: string; trangThai: 'dat' | 'truot' | 'chua-co'; chiTiet?: string };
type TieuChi = { dem: Record<string, number>; ket: Ket[] };
type HangSo = { tong: number; chuaDuyet: { file: string; loai: string; doan: string }[]; thua?: unknown[]; chuaDatDk?: unknown[] };
type DuLieu = { doPhu: Record<string, { bai: number; code: number | null }>; loi: { muc: string; slug: string; chu: string }[]; canhBao: { muc: string; slug: string }[] };

const CHU = { dat: 'đạt', truot: 'trượt', 'chua-co': 'chưa có' } as const;

export function soTieuChi(a: TieuChi, b: TieuChi): string[] {
  const ra: string[] = [`Tiêu chí số: trước ${a.dem.dat} đạt / ${a.dem.truot} trượt / ${a.dem['chua-co']} chưa có; sau ${b.dem.dat} / ${b.dem.truot} / ${b.dem['chua-co']}.`];
  const khoa = (k: Ket) => `${k.nhom} · ${k.ten}`;
  const truoc = new Map(a.ket.map((k) => [khoa(k), k]));
  for (const k of b.ket) {
    const t = truoc.get(khoa(k));
    if (!t) ra.push(`  mới    [${CHU[k.trangThai]}] ${khoa(k)}`);
    else if (t.trangThai !== k.trangThai) ra.push(`  đổi    ${CHU[t.trangThai]} → ${CHU[k.trangThai]}: ${khoa(k)}`);
  }
  const sau = new Set(b.ket.map(khoa));
  for (const k of a.ket) if (!sau.has(khoa(k))) ra.push(`  bỏ     ${khoa(k)}`);
  return ra;
}

export function soHangSo(a: HangSo, b: HangSo): string[] {
  const khoa = (c: { file: string; doan: string }) => `${c.file}: ${c.doan}`;
  const A = new Set(a.chuaDuyet.map(khoa)), B = new Set(b.chuaDuyet.map(khoa));
  const ra = [`Hằng số chưa có lý do: trước ${A.size}, sau ${B.size}${b.chuaDatDk?.length ? `; điều kiện cho phép chưa đạt ${b.chuaDatDk.length}` : ''}.`];
  for (const k of A) if (!B.has(k)) ra.push(`  hết    ${k}`);
  for (const k of B) if (!A.has(k)) ra.push(`  mới    ${k}`);
  return ra;
}

export function soDuLieu(a: DuLieu, b: DuLieu): string[] {
  const ra = [`Dữ liệu 107 đá: lỗi trước ${a.loi.length}, sau ${b.loi.length}; cảnh báo trước ${a.canhBao.length}, sau ${b.canhBao.length}.`];
  for (const [ten, x] of Object.entries(b.doPhu)) {
    const y = a.doPhu[ten];
    if (!y || y.bai !== x.bai || y.code !== x.code) ra.push(`  độ phủ ${ten}: code ${y?.code ?? '—'} → ${x.code ?? '—'}`);
  }
  const khoa = (m: { muc: string; slug: string }) => `[${m.muc}] ${m.slug}`;
  const A = new Set(a.loi.map(khoa)), B = new Set(b.loi.map(khoa));
  for (const k of A) if (!B.has(k)) ra.push(`  hết lỗi ${k}`);
  for (const k of B) if (!A.has(k)) ra.push(`  lỗi mới ${k}`);
  return ra;
}

type DoHienTuong = { canh: Record<string, KetQuaCanh> };
const CHU_OK = (ok: boolean | null) => (ok === null ? 'in' : ok ? 'đạt' : 'trượt');

/**
 * v8 3D-1: so lần đo `sau` với mốc pixel (cùng dạng { canh }, mốc ghi bằng anh-moc.mts --ghi-moc). Chỉ so cảnh có ở cả
 * hai; cảnh của mốc không đo lại thì báo thiếu. truotMoi: dòng nay trượt mà ở mốc đạt, chỉ in hay không có.
 */
export function soHienTuong(moc: DoHienTuong, sau: DoHienTuong): { dong: string[]; truotMoi: number } {
  const chung = Object.keys(sau.canh).filter((id) => id in moc.canh);
  const chon = (x: DoHienTuong) => ({ canh: Object.fromEntries(chung.map((id) => [id, x.canh[id]!])) });
  const a = new Map(chamKetQua(chon(moc)).map((d) => [d.id, d] as [string, Dong]));
  const b = chamKetQua(chon(sau));
  const dong: string[] = [];
  let truotMoi = 0, giu = 0;
  for (const d of b) {
    const t = a.get(d.id);
    if (d.ok === false && t?.ok !== false) { truotMoi++; dong.push(`  TRƯỢT MỚI ${d.id}: ${d.chu} (mốc: ${t ? `${CHU_OK(t.ok)}, ${t.chu}` : 'không có'})`); }
    else if (t && t.ok === false && d.ok === true) dong.push(`  hết trượt ${d.id}: ${t.chu} → ${d.chu}`);
    else if (t && t.chu !== d.chu) dong.push(`  đổi số    ${d.id}: ${t.chu} → ${d.chu}`);
    else giu++;
  }
  const thieu = Object.keys(moc.canh).filter((id) => !(id in sau.canh));
  dong.unshift(`Hiện tượng: so ${chung.length} cảnh với mốc, ${truotMoi} trượt mới, ${giu} dòng giữ nguyên${thieu.length ? `; chưa đo lại ${thieu.length}: ${thieu.join(', ')}` : ''}.`);
  return { dong, truotMoi };
}

if (import.meta.main) {
  const doiSo = process.argv.slice(2);
  const lay = (k: string, mac: string) => { const i = doiSo.indexOf(k); return i >= 0 ? doiSo[i + 1]! : mac; };
  if (doiSo.includes('--hien-tuong')) {
    const fMoc = lay('--hien-tuong', 'moc/v7-hien-tuong.json'), fSau = lay('--sau-ht', '');
    const docF = (f: string) => JSON.parse(readFileSync(existsSync(f) ? f : new URL(f, new URL('./', import.meta.url)), 'utf8'));
    if (!fSau) { console.log('Thiếu --sau-ht <kq.json>.'); process.exit(2); }
    const r = soHienTuong(docF(fMoc), docF(fSau));
    for (const d of r.dong) console.log(d);
    process.exit(r.truotMoi ? 1 : 0);
  }
  const goc = new URL('./', import.meta.url);
  const tTruoc = lay('--truoc', 'moc/truoc'), tSau = lay('--sau', 'moc/sau');
  const doc = (tien: string, loai: string) => {
    const p = new URL(`${tien}-${loai}.json`, goc);
    return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
  };
  const PHAN: [string, (a: any, b: any) => string[]][] = [['tieu-chi', soTieuChi], ['hang-so', soHangSo], ['du-lieu', soDuLieu]];
  for (const [loai, f] of PHAN) {
    const a = doc(tTruoc, loai), b = doc(tSau, loai);
    if (!a || !b) { console.log(`(bỏ ${loai}: thiếu ${!a ? tTruoc : tSau}-${loai}.json)\n`); continue; }
    console.log(f(a, b).join('\n') + '\n');
  }
}
