// Thử sổ lịch sử chung: node --test src/game/luu.test.ts (Node ≥ 23.6 bỏ kiểu sẵn; Node 22: thêm --experimental-strip-types)
// localStorage giả trong bộ nhớ. luu.ts import không đuôi ('./lien-ket-url') như Vite cho phép, nên móc resolve
// thêm '.ts' rồi mới nạp luu.ts (import động, sau khi đăng ký móc).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(spec, ctx, next) {
    try {
      return next(spec, ctx);
    } catch (e) {
      if (spec.startsWith('.') && !/\.[cm]?[jt]s$/.test(spec)) return next(`${spec}.ts`, ctx);
      throw e;
    }
  },
});

class KhoGia {
  m = new Map<string, string>();
  /** Đặt số để setItem ném lỗi khi chuỗi dài hơn (giả bộ nhớ đầy). */
  han = Infinity;
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  setItem(k: string, v: string) {
    if (v.length > this.han) throw new Error('QuotaExceededError');
    this.m.set(k, String(v));
  }
  removeItem(k: string) { this.m.delete(k); }
  clear() { this.m.clear(); }
}
const kho = new KhoGia();
const phien = new KhoGia();
Object.assign(globalThis, { localStorage: kho, sessionStorage: phien });

const L = await import('./luu.ts');
type MauDaQua = import('./luu.ts').MauDaQua;

const HINH = ['roi', 'tho', 'gan-lo', 'gan-che'] as const;
const KQ = ['dung', 'sai', 'tra'] as const;
const GOC = Date.UTC(2026, 10, 1);
function mau(i: number): MauDaQua {
  return {
    slug: `da-${i % 37}`, ngay: GOC + i * 60_000, ketQua: KQ[i % 3], soDo: 3 + (i % 5), toiThieu: 3, diem: (i % 3) * 50,
    khachKhai: `da-${(i + 1) % 37}`, hinhThuc: HINH[i % 4], hatGiong: (i * 2654435761) >>> 0,
    ...(i % 7 === 0 ? { kho: true } : {}), ...(i % 11 === 0 ? { nguonGoc: 'tong-hop' as never, nguonEp: 'tong-hop' } : {}),
  };
}
const datCu = (ds: unknown[]) => kho.setItem('ngoc-pkd-lich-su', JSON.stringify({ phienBan: 1, ds }));
const docSoTho = () => JSON.parse(kho.getItem('ngoc-lich-su') ?? 'null');

beforeEach(() => {
  kho.clear();
  kho.han = Infinity;
  phien.clear();
  L.xoaLichSu();
});

test('chuyển 500 dòng cũ không mất, docLichSu trả đúng MauDaQua', () => {
  const cu = Array.from({ length: 500 }, (_, i) => mau(i));
  datCu(cu);
  const ls = L.docLichSu();
  assert.equal(ls.length, 500);
  assert.deepEqual(ls, cu);
  assert.equal(L.docSo().length, 500);
  assert.ok(kho.getItem('ngoc-pkd-lich-su'), 'không xoá khoá cũ ở bản này');
  const so = docSoTho();
  assert.equal(so.ds.length, 500);
  assert.deepEqual(so.daChuyen, ['ngoc-pkd-lich-su']);
});

test('chuyển hai lần không trùng', () => {
  const cu = Array.from({ length: 500 }, (_, i) => mau(i));
  datCu(cu);
  L.docSo();
  // Lần hai: bỏ cờ daChuyen như khi lần đầu ghi hỏng giữa chừng, khoá cũ vẫn còn.
  const so = docSoTho();
  kho.setItem('ngoc-lich-su', JSON.stringify({ ...so, daChuyen: [] }));
  assert.equal(L.docSo().length, 500);
  assert.equal(new Set(L.docSo().map((b) => b.id)).size, 500);
  // Ghi lại một mẫu đã chuyển (ghiMau cùng ngay + hatGiong) cũng không thêm dòng.
  L.ghiMau(cu[10]);
  assert.equal(L.docSo().length, 500);
  assert.deepEqual(L.docLichSu(), cu);
});

test('dòng cũ hỏng bị bỏ, dòng hợp lệ giữ', () => {
  datCu([mau(1), { slug: '', ngay: 1 }, null, mau(2), { ...mau(3), hinhThuc: 'la' }]);
  assert.deepEqual(L.docLichSu(), [mau(1), mau(2)]);
});

test('cắt còn 1000 dòng mới nhất', () => {
  datCu(Array.from({ length: 1200 }, (_, i) => mau(i)));
  const ls = L.docLichSu();
  assert.equal(ls.length, 1000);
  assert.equal(ls[0].ngay, mau(200).ngay);
});

test('ghi không vừa bộ nhớ thì cắt nửa cũ', () => {
  datCu(Array.from({ length: 400 }, (_, i) => mau(i)));
  kho.han = 60_000;
  L.docSo();
  const so = docSoTho();
  assert.ok(so && so.ds.length > 0 && so.ds.length < 400);
  assert.equal(so.ds.at(-1).cuoi, mau(399).ngay, 'giữ dòng mới nhất');
});

test('ghiBanGhi cùng id cập nhật, không thêm dòng', () => {
  const id = L.ghiBanGhi({ tro: 'that-gia', ket: 'do', tom: 'Dừng ở câu 0/10' });
  L.ghiBanGhi({ id, tro: 'that-gia', ket: 'xong', tom: '7/10 đúng', diem: 70 });
  const so = L.docSo();
  assert.equal(so.length, 1);
  assert.equal(so[0].tom, '7/10 đúng');
  assert.equal(so[0].ket, 'xong');
});

test('mã trò xuong, phan-loai, phan-cap ghi được; ca, lượt, lần đo cùng một sổ', () => {
  L.ghiMau(mau(1));
  L.ghiBanGhi({ tro: 'thuat-ngu', ket: 'xong', tom: '5/10 đúng' });
  for (const tro of ['xuong', 'phan-loai', 'phan-cap'] as const) L.ghiDoXuong({ tro, dungCu: tro === 'xuong' ? 'khuc-xa-ke' : tro, da: 'hong-ngoc', tom: 'n 1,762–1,770' });
  assert.deepEqual(L.docSo().map((b) => b.tro).sort(), ['ca-kiem-dinh', 'phan-cap', 'phan-loai', 'thuat-ngu', 'xuong']);
  assert.equal(L.TEN_TRO['phan-loai'], 'Bàn phân loại');
  assert.equal(L.locSo({ da: 'hong-ngoc' }).length, 3);
});

test('ghiDoXuong gộp cùng dụng cụ + cùng đá trong 30 phút', (t) => {
  let bay = GOC;
  t.mock.method(Date, 'now', () => bay);
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'hong-ngoc', tom: 'n 1,762' });
  bay += 10 * 60_000;
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'hong-ngoc', tom: 'n 1,762–1,770' });
  let so = L.docSo();
  assert.equal(so.length, 1);
  assert.equal(so[0].tom, 'n 1,762–1,770');
  assert.equal(so[0].rieng?.soLan, 2);
  assert.equal(so[0].luc, GOC);
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'lam-ngoc', tom: 'n 1,760' });
  bay += 31 * 60_000;
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'hong-ngoc', tom: 'n 1,770' });
  so = L.docSo();
  assert.equal(so.length, 3);
  assert.equal(so.at(-1)?.rieng?.soLan, 1);
});

test('trả mẫu không vào daThamDinh; dung và sai (sai nguồn gốc) có', () => {
  const tra: MauDaQua = { ...mau(0), slug: 'tourmaline', ketQua: 'tra', diem: 0 };
  L.ghiMau(tra);
  assert.equal(L.daThamDinh(undefined, {}).size, 0, 'một lần trả mẫu tourmaline không tính là đã thẩm định');
  assert.deepEqual(L.demThamDinh(['tourmaline', 'hong-ngoc'], L.daThamDinh(undefined, {})), { n: 0, tong: 2 });
  L.ghiMau({ ...mau(1), slug: 'hong-ngoc', ketQua: 'sai' });
  L.ghiMau({ ...mau(2), slug: 'spinel', ketQua: 'dung' });
  assert.deepEqual([...L.daThamDinh(undefined, {})].sort(), ['hong-ngoc', 'spinel']);
  // Đá không làm đáp án được (spinel không có trong danh sách) không vào tử số.
  assert.deepEqual(L.demThamDinh(['tourmaline', 'hong-ngoc'], L.daThamDinh(undefined, {})), { n: 1, tong: 2 });
  // Sổ mẫu đã nhận ra vẫn tính.
  const so = { tourmaline: { gap: 1, nhanRa: 1, nguonGoc: 0, lanCuoi: 1 } };
  assert.ok(L.daThamDinh(undefined, so).has('tourmaline'));
});

test('ca trả mẫu không có link mở lại ca (?ca=), kể cả dòng ghi trước v2', () => {
  L.ghiMau({ ...mau(0), ketQua: 'tra' });
  L.ghiMau({ ...mau(1), ketQua: 'dung' });
  const [tra, dung] = L.docSo();
  assert.equal(tra.ket, 'tra');
  assert.equal(tra.moLai, undefined);
  assert.match(dung.moLai ?? '', /\?ca=/);
  // Dòng cũ trong sổ còn moLai: đọc lại thì bỏ.
  const tho = docSoTho();
  tho.ds[0].moLai = `/phong-kiem-dinh/ca-kiem-dinh/?ca=1&da=${tra.da}`;
  kho.setItem('ngoc-lich-su', JSON.stringify(tho));
  assert.equal(L.docSo()[0].moLai, undefined);
  // Ghi lại cùng id (gộp với bản cũ) cũng không mang moLai về.
  kho.setItem('ngoc-lich-su', JSON.stringify(tho));
  L.ghiMau({ ...mau(0), ketQua: 'tra' });
  assert.equal(docSoTho().ds.find((b: { id: string }) => b.id === tra.id).moLai, undefined);
});

test('GD-9: bacCaTruc lên 2 sau 3 ca trực liền đúng ≥ 4/5, ca bỏ dở không cắt chuỗi', () => {
  let i = 0;
  const ca = (dung: number, du = 5): MauDaQua[] => Array.from({ length: du }, (_, k) => ({
    ...mau(i++), ketQua: k < dung ? 'dung' : 'tra', viTri: k + 1,
  }));
  assert.equal(L.bacCaTruc([]), 1);
  assert.equal(L.bacCaTruc([...ca(5), ...ca(4)]), 1, 'mới hai ca');
  assert.equal(L.bacCaTruc([...ca(5), ...ca(4), ...ca(4)]), 2);
  assert.equal(L.bacCaTruc([...ca(5), ...ca(3), ...ca(4), ...ca(5)]), 1, 'ca 3/5 cắt chuỗi');
  assert.equal(L.bacCaTruc([...ca(5), ...ca(3), ...ca(4), ...ca(5), ...ca(4)]), 2);
  assert.equal(L.bacCaTruc([...ca(5), ...ca(5, 2), ...ca(4), ...ca(5)]), 2, 'ca bỏ dở sau mẫu 2 không tính, không cắt');
  assert.equal(L.bacCaTruc([...ca(5), ...ca(5), ...ca(5), ...ca(0)]), 2, 'đã lên bậc 2 thì giữ');
  // Sai nguồn gốc (ketQua sai) không tính là đúng.
  const saiNg = ca(5).map((m, k) => (k < 2 ? { ...m, ketQua: 'sai' as const } : m));
  assert.equal(L.bacCaTruc([...ca(5), ...ca(5), ...saiNg]), 1);
  // Mẫu không có viTri (làm lại, bản ghi cũ) bỏ qua, không cắt ca đang dở.
  const a = ca(5);
  assert.equal(L.bacCaTruc([...ca(5), ...ca(5), ...a.slice(0, 2), mau(999), ...a.slice(2)]), 2);
});

test('GD-9: viTri và mo ghi vào sổ, đọc lại qua docLichSu; viTri sai bị bỏ', () => {
  L.ghiMau({ ...mau(1), viTri: 3, mo: 'luc-yen' });
  const ls = L.docLichSu();
  assert.equal(ls.length, 1);
  assert.equal(ls[0].viTri, 3);
  assert.equal(ls[0].mo, 'luc-yen');
  L.ghiMau({ ...mau(2), viTri: 7 });
  assert.equal(L.docLichSu().length, 1);
});

test('v8 GD-5: tienDoBac khớp bacCaTruc với 0, 1, 2, 3 ca đạt; ca bỏ dở không cắt chuỗi', () => {
  let i = 0;
  const ca = (dung: number, du = 5): MauDaQua[] => Array.from({ length: du }, (_, k) => ({
    ...mau(i++), ketQua: k < dung ? 'dung' : 'tra', viTri: k + 1,
  }));
  const kiem = (ls: MauDaQua[]) => {
    const t = L.tienDoBac(ls);
    assert.equal(t.bac, L.bacCaTruc(ls));
    assert.equal(t.can, 3);
    return t;
  };
  assert.deepEqual(kiem([]), { bac: 1, lien: 0, can: 3, caTruoc: null });
  assert.deepEqual(kiem(ca(5, 3)), { bac: 1, lien: 0, can: 3, caTruoc: null }, 'ca dở chưa có ca trước');
  assert.deepEqual(kiem(ca(4)), { bac: 1, lien: 1, can: 3, caTruoc: { dung: 4, tong: 5 } });
  assert.deepEqual(kiem([...ca(5), ...ca(4)]), { bac: 1, lien: 2, can: 3, caTruoc: { dung: 4, tong: 5 } });
  assert.deepEqual(kiem([...ca(5), ...ca(5), ...ca(5, 2), ...ca(4)]), { bac: 2, lien: 3, can: 3, caTruoc: { dung: 4, tong: 5 } });
  assert.deepEqual(kiem([...ca(5), ...ca(5), ...ca(3)]), { bac: 1, lien: 0, can: 3, caTruoc: { dung: 3, tong: 5 } });
  // Đã lên Bậc 2 thì giữ, kể cả ca sau 0/5.
  assert.equal(kiem([...ca(5), ...ca(5), ...ca(5), ...ca(0)]).bac, 2);
});

test('v8 GD-1: ca luyện một đá (phaiCo) không có viTri, không đẩy bậc; link mở lại mang phaiCo', () => {
  const ds: MauDaQua[] = Array.from({ length: 15 }, (_, k) => ({
    ...mau(k * 3), ketQua: 'dung', viTri: (k % 5) + 1, phaiCo: 'hong-ngoc',
  }));
  for (const m of ds) L.ghiMau(m);
  const ls = L.docLichSu();
  assert.equal(ls.length, 15);
  assert.ok(ls.every((m) => m.viTri === undefined && m.phaiCo === 'hong-ngoc'));
  assert.equal(L.bacCaTruc(), 1);
  assert.equal(L.tienDoBac().lien, 0);
  assert.ok(L.docSo().every((b) => b.moLai?.endsWith('&pc=hong-ngoc')));
  L.ghiMau({ ...mau(5), phaiCo: '' });
  assert.equal(L.docLichSu().length, 15, 'phaiCo rỗng bị bỏ');
});

test('v8 GD-2: ca luyện nhóm ghi nhom, link mở lại mang &nhom=', () => {
  L.ghiMau({ ...mau(1), nhom: 'garnet' });
  assert.equal(L.docLichSu()[0].nhom, 'garnet');
  assert.ok(L.docSo()[0].moLai?.endsWith('&nhom=garnet'));
});

test('v8 GD-6: đếm lần mở ca tập', () => {
  kho.removeItem('pkd-lan-tap');
  assert.equal(L.docLanTap(), 0);
  assert.equal(L.tangLanTap(), 1);
  assert.equal(L.tangLanTap(), 2);
  assert.equal(L.docLanTap(), 2);
  kho.setItem('pkd-lan-tap', '"hỏng"');
  assert.equal(L.docLanTap(), 2, 'giá trị hỏng thì dùng số trong phiên');
});

test('docDaThu: dấu "đã thử" cho thẻ Thử dụng cụ, ưu tiên đúng đá, hai bàn khớp theo trò', (t) => {
  let bay = GOC;
  t.mock.method(Date, 'now', () => bay);
  assert.equal(L.docDaThu('khuc-xa-ke', 'hong-ngoc'), null, 'sổ trống');
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'hong-ngoc', tom: 'n 1,762–1,770' });
  bay += 60_000;
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'khuc-xa-ke', da: 'lam-ngoc', tom: 'n 1,760' });
  // Ca kiểm định và dụng cụ khác không tính.
  L.ghiMau(mau(1));
  L.ghiDoXuong({ tro: 'xuong', dungCu: 'phan-cuc', da: 'hong-ngoc', tom: 'sáng tối 4 lần' });
  assert.deepEqual(L.docDaThu('khuc-xa-ke', 'hong-ngoc'), { tom: 'n 1,762–1,770', cuoi: GOC, cungDa: true });
  assert.deepEqual(L.docDaThu('khuc-xa-ke'), { tom: 'n 1,760', cuoi: GOC + 60_000, cungDa: true }, 'thẻ không gắn đá: lần mới nhất');
  assert.equal(L.docDaThu('khuc-xa-ke', 'spinel')?.cungDa, false, 'chỉ thử đá khác');
  assert.equal(L.docDaThu('uv', 'hong-ngoc'), null);
  L.ghiDoXuong({ tro: 'phan-loai', dungCu: 'kinh-lup', da: 'hong-ngoc', tom: 'Kính lúp, khay tổng hợp, Ruby: vân cong' });
  assert.equal(L.docDaThu('phan-loai', 'hong-ngoc')?.cungDa, true);
  assert.equal(L.docDaThu('kinh-lup', 'hong-ngoc'), null, 'lần dùng kính lúp trên bàn phân loại không tính cho thẻ kính lúp');
});

test('rutGon cắt ở ranh giới chữ, thêm dấu ba chấm', () => {
  assert.equal(L.rutGon('n 1,762–1,770'), 'n 1,762–1,770');
  const dai = 'Kính lúp, khay tổng hợp, Ruby: vân cong, bọt khí tròn, vết trợ dung, đường sinh trưởng thẳng góc cạnh rõ';
  const r = L.rutGon(dai);
  assert.ok(r.length <= L.TOM_NGAN, r);
  assert.ok(r.endsWith('…'));
  assert.ok(dai.startsWith(r.slice(0, -1)));
  assert.ok(!/[, ]…$/.test(r));
});

test('hồ sơ mẫu vật: mở, ghi phép đo chỉ cho đúng đá, đóng vẫn đọc được, mở đá khác thì thay', () => {
  assert.equal(L.docHoSo(), null);
  const h = L.moHoSo('hong-ngoc', GOC)!;
  assert.deepEqual(h, { phienBan: 1, da: 'hong-ngoc', moLuc: GOC, dangMo: true, phepDo: {} });
  assert.equal(L.ghiPhepDoHoSo('spinel', 'khuc-xa-ke', { doc: 'Sợi chỉ ở ranh giới: 1,718' }), null, 'đá khác không ghi');
  L.ghiPhepDoHoSo('hong-ngoc', 'khuc-xa-ke', { doc: 'Sợi chỉ ở ranh giới: 1,762', cs: 1.762 }, GOC + 1);
  L.ghiPhepDoHoSo('hong-ngoc', 'chat-long', { doc: 'Methylen iodua 3,33: chìm' }, GOC + 2);
  // Số đọc tới sau, không kèm câu: giữ câu cũ.
  L.ghiPhepDoHoSo('hong-ngoc', 'chat-long', { ttTu: 3.33, ttDen: 4.2 }, GOC + 3);
  // Lần đọc mới thay lần cũ của cùng dụng cụ.
  L.ghiPhepDoHoSo('hong-ngoc', 'khuc-xa-ke', { doc: 'Sợi chỉ ở ranh giới: 1,762 và 1,770', cs: 1.77 }, GOC + 4);
  const d = L.docHoSo()!;
  assert.deepEqual(d.phepDo['khuc-xa-ke'], { doc: 'Sợi chỉ ở ranh giới: 1,762 và 1,770', luc: GOC + 4, cs: 1.77 });
  assert.deepEqual(d.phepDo['chat-long'], { doc: 'Methylen iodua 3,33: chìm', luc: GOC + 3, ttTu: 3.33, ttDen: 4.2 });
  assert.equal(L.hoSoDangMo('hong-ngoc')?.da, 'hong-ngoc');
  assert.equal(L.hoSoDangMo('spinel'), null);
  L.dongHoSo();
  assert.equal(L.hoSoDangMo(), null);
  assert.equal(L.docHoSo()?.dangMo, false, 'đóng rồi vẫn còn phiếu');
  assert.equal(L.ghiPhepDoHoSo('hong-ngoc', 'uv', { doc: 'Sóng dài: đỏ' }), null, 'đã đóng thì không ghi');
  // Mở lại cùng đá: giữ phép đo.
  assert.equal(Object.keys(L.moHoSo('hong-ngoc')!.phepDo).length, 2);
  // Đá khác: hồ sơ mới.
  assert.deepEqual(L.moHoSo('spinel', GOC + 9)!.phepDo, {});
  assert.equal(L.moHoSo('Không hợp lệ'), null);
});

test('hồ sơ mẫu vật: link chia sẻ mã hoá rồi giải được, chữ có dấu nguyên vẹn, chuỗi hỏng thì null', () => {
  L.moHoSo('ngoc-luc-bao', GOC);
  const h = L.ghiPhepDoHoSo('ngoc-luc-bao', 'luong-sac', { doc: 'Hai màu: lục ánh vàng, lục ánh lam — ữ ặ ễ ỹ ở Ộ Ữ' }, GOC + 5)!;
  const s = L.maHoaHoSo(h);
  assert.match(s, /^[A-Za-z0-9_-]+$/, 'an toàn cho phần # của URL');
  const g = L.giaiMaHoSo(s)!;
  assert.equal(g.dangMo, false, 'hồ sơ từ link chỉ để xem');
  assert.equal(g.da, 'ngoc-luc-bao');
  assert.deepEqual(g.phepDo, h.phepDo);
  assert.equal(L.giaiMaHoSo('khong-phai-ho-so'), null);
  assert.equal(L.giaiMaHoSo(''), null);
  // Dữ liệu lạ trong link bị lọc.
  const la = btoa(JSON.stringify({ v: 1, d: 'ruby', m: 1, p: { 'khuc-xa-ke': { doc: 'x', luc: 1, cs: 'abc' }, '../x': { doc: 'y', luc: 1 } } }));
  assert.deepEqual(L.giaiMaHoSo(la)?.phepDo, { 'khuc-xa-ke': { doc: 'x', luc: 1 } });
});

test('hopNhatSo: gộp sổ hai tab theo id, bản RAM thắng khi trùng id, daChuyen hợp lại, bản hỏng thì lấy bản kia', () => {
  const b = (id: string, cuoi: number, tom = id) => ({ id, tro: 'xuong', luc: cuoi, cuoi, ket: 'do', tom });
  const nen = JSON.stringify({ phienBan: 1, ds: [b('a', 1), b('c', 3, 'c cũ')], daChuyen: ['ngoc-pkd-lich-su'] });
  const ram = JSON.stringify({ phienBan: 1, ds: [b('b', 2), b('c', 4, 'c mới')], daChuyen: [] });
  const g = JSON.parse(L.hopNhatSo(nen, ram));
  assert.deepEqual(g.ds.map((x: { id: string }) => x.id), ['a', 'b', 'c']);
  assert.equal(g.ds[2].tom, 'c mới');
  assert.deepEqual(g.daChuyen, ['ngoc-pkd-lich-su']);
  assert.equal(L.hopNhatSo('{hỏng', ram), ram);
  assert.equal(L.hopNhatSo(nen, 'null'), nen);
});

test('không có IndexedDB (node): sổ và hồ sơ ghi thẳng localStorage như trước, napKho xong ngay', async () => {
  await L.napKho();
  L.ghiBanGhi({ tro: 'thuat-ngu', ket: 'xong', tom: '1/10 đúng' });
  assert.equal(docSoTho().ds.length, 1);
  L.moHoSo('hong-ngoc', GOC);
  assert.equal(JSON.parse(kho.getItem('ngoc-ho-so') ?? 'null')?.da, 'hong-ngoc');
});

// --- Hồ sơ mẫu vật cho mẫu của ca (2026-12-07): dòng sổ đi kèm bản ghi ca trong Lịch sử, không đụng ngoc-ho-so ---
test('dongSo: ghi kèm ca, đọc lại qua docLichSu; dòng hỏng bị bỏ, không mất cả ca', () => {
  const dongSo = [
    { dc: 'khuc-xa-ke', chu: 'Khúc xạ kế: 1,762 – 1,770' },
    { dc: 'chat-long', chu: 'Chất lỏng 3,32: chìm' },
    { dc: 'KHONG HOP LE', chu: 'x' }, { dc: 'uv', chu: '   ' }, 'rac',
  ] as never;
  L.ghiMau({ ...mau(1), dongSo });
  const [m] = L.docLichSu();
  assert.deepEqual(L.dongSoCuaMau(m!), [
    { dc: 'khuc-xa-ke', chu: 'Khúc xạ kế: 1,762 – 1,770' }, { dc: 'chat-long', chu: 'Chất lỏng 3,32: chìm' },
  ]);
  assert.equal(m!.dongSo?.length, 2, 'ghi bản đã làm sạch');
  // Quá 40 dòng, chữ quá dài: cắt.
  L.ghiMau({ ...mau(2), dongSo: Array.from({ length: 60 }, (_, i) => ({ dc: 'uv', chu: `${i}`.padEnd(300, 'ữ') })) });
  const m2 = L.docLichSu().find((x) => x.ngay === mau(2).ngay)!;
  assert.equal(L.dongSoCuaMau(m2).length, 40);
  assert.equal(L.dongSoCuaMau(m2)[0]!.chu.length, 200);
  // Không có dòng nào hợp lệ: không ghi trường.
  L.ghiMau({ ...mau(3), dongSo: [] });
  assert.equal('dongSo' in L.docLichSu().find((x) => x.ngay === mau(3).ngay)!, false);
});

test('dongSo: dòng ghi cũ (không có trường) và trường hỏng trong sổ vẫn đọc được cả ca', () => {
  L.ghiMau(mau(1));
  assert.deepEqual(L.dongSoCuaMau(L.docLichSu()[0]!), []);
  const so = docSoTho();
  so.ds[0].rieng.dongSo = 'hong';
  kho.setItem('ngoc-lich-su', JSON.stringify(so));
  L.xoaLichSu(); // xoá bản trong phiên
  kho.setItem('ngoc-lich-su', JSON.stringify(so));
  const ls = L.docLichSu();
  assert.equal(ls.length, 1, 'trường hỏng không loại ca khỏi Lịch sử');
  assert.deepEqual(L.dongSoCuaMau(ls[0]!), []);
  assert.equal(L.bacCaTruc(ls), 1);
});

test('dongSo: hopNhatSo giữ trường; ghi ca không đụng hồ sơ Xưởng', () => {
  const h = L.moHoSo('spinel', GOC)!;
  L.ghiPhepDoHoSo('spinel', 'khuc-xa-ke', { doc: 'Sợi chỉ ở ranh giới: 1,718', cs: 1.718 }, GOC + 1);
  const truoc = kho.getItem('ngoc-ho-so');
  L.ghiMau({ ...mau(1), slug: 'spinel', dongSo: [{ dc: 'phan-cuc', chu: 'Phân cực: tối suốt vòng' }] });
  assert.equal(kho.getItem('ngoc-ho-so'), truoc, 'ngoc-ho-so giữ nguyên từng byte');
  assert.equal(L.docHoSo()?.da, h.da);
  const nen = kho.getItem('ngoc-lich-su')!;
  const gop = JSON.parse(L.hopNhatSo(nen, nen));
  assert.deepEqual(gop.ds[0].rieng.dongSo, [{ dc: 'phan-cuc', chu: 'Phân cực: tối suốt vòng' }]);
});
