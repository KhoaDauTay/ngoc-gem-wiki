// Hồ sơ mẫu vật cho mẫu của ca kiểm định: mã dụng cụ của dòng sổ, thứ tự sổ, gom theo dụng cụ, lọc theo đá.
// Chạy: node --experimental-strip-types --test src/xuong/ho-so-ca.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const MOC = `
const DUOI = ['.ts', '.mts', '.js', '.mjs', '.json'];
export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) {
    const tuongDoi = s.startsWith('./') || s.startsWith('../');
    if (e && e.code === 'ERR_MODULE_NOT_FOUND' && tuongDoi && !DUOI.some((d) => s.endsWith(d))) return next(s + '.ts', c);
    throw e;
  }
}`;
register(`data:text/javascript,${encodeURIComponent(MOC)}`);

const C = await import('./ho-so-ca.ts');
const { DUNG_CU_HO_SO } = await import('./ho-so.ts');
const { MA_TU_PHU } = await import('../game/ban-ui/tu-phu-thuan.ts');
const { GIA_DUNG_CU, phepDoCua } = await import('../game/ban.ts');
const { urlHoSoCa } = await import('../game/lien-ket-url.ts');
type MauDaQua = import('../game/luu.ts').MauDaQua;
type DungCu = import('../game/kiem-dinh.ts').DungCu;

test('dungCuCuaDong: mọi phép đo của giá chính và tủ phụ ra một dụng cụ có trong hồ sơ', () => {
  const coTrongHoSo = new Set<string>(DUNG_CU_HO_SO.map((t) => t.ma));
  const dc = { chatLong: { danhSach: [{ tyTrong: 2.62 }, { tyTrong: 3.32 }] } } as unknown as DungCu;
  for (const g of GIA_DUNG_CU) {
    for (const ma of [...phepDoCua(g.ma, dc), ...(g.ma === 'kinh-lup' ? ['dauVet'] : [])]) {
      assert.equal(C.dungCuCuaDong(ma), g.ma, `${ma} thuộc ${g.ma}`);
    }
    assert.ok(coTrongHoSo.has(g.ma), g.ma);
  }
  for (const ma of MA_TU_PHU) {
    assert.equal(C.dungCuCuaDong(ma), ma);
    assert.ok(coTrongHoSo.has(ma), ma);
  }
  for (const ma of ['phatQuang', 'chatLong-12', 'doCung']) assert.ok(C.dungCuCuaDong(ma), ma);
  for (const ma of ['', 'toString', 'constructor', 'chatLong-', 'phan-loai', 'la']) assert.equal(C.dungCuCuaDong(ma), null, ma);
});

test('dongSoTuBan: cùng thứ tự sổ trên bàn (tủ phụ chen đúng chỗ), dòng rỗng bỏ', () => {
  const thuTu = ['chietSuat', 'luongChiet', 'chatLong-1', 'phatQuangDai'];
  const ghi = new Map([
    ['chietSuat', 'Khúc xạ kế: 1,718'], ['luongChiet', 'Khúc xạ kế: một vạch'], ['chatLong-1', 'Chất lỏng 3,32: chìm'],
    ['phatQuangDai', ''],
  ]);
  const phu = new Map([['quang-pho', { chu: 'Kính quang phổ: vạch hấp thụ ở đỏ', sau: 2 }]]);
  assert.deepEqual(C.dongSoTuBan(thuTu, ghi, phu), [
    { dc: 'khuc-xa-ke', chu: 'Khúc xạ kế: 1,718' },
    { dc: 'khuc-xa-ke', chu: 'Khúc xạ kế: một vạch' },
    { dc: 'quang-pho', chu: 'Kính quang phổ: vạch hấp thụ ở đỏ' },
    { dc: 'chat-long', chu: 'Chất lỏng 3,32: chìm' },
  ]);
  assert.deepEqual(C.dongSoTuBan([], new Map(), new Map()), []);
});

test('hangMauCa: gom theo dụng cụ, thứ tự trang mục Xưởng, bỏ dòng trùng', () => {
  const hang = C.hangMauCa([
    { dc: 'uv', chu: 'UV dài: trơ' }, { dc: 'khuc-xa-ke', chu: 'Khúc xạ kế: 1,718' },
    { dc: 'chat-long', chu: 'Chất lỏng 2,62: chìm' }, { dc: 'chat-long', chu: 'Chất lỏng 3,32: chìm' },
    { dc: 'uv', chu: 'UV dài: trơ' }, { dc: 'khong-co', chu: 'x' },
  ]);
  const thuTu = DUNG_CU_HO_SO.map((t) => t.ma as string);
  assert.deepEqual(hang.map((h) => h.ma), ['khuc-xa-ke', 'chat-long', 'uv'].sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b)));
  assert.deepEqual(hang.find((h) => h.ma === 'chat-long')?.dong, ['Chất lỏng 2,62: chìm', 'Chất lỏng 3,32: chìm']);
  assert.deepEqual(hang.find((h) => h.ma === 'uv')?.dong, ['UV dài: trơ']);
});

test('mauCaCuaDa, daCoMauCa: chỉ ca có dòng sổ, mới nhất trước, giới hạn số mẫu', () => {
  const m = (slug: string, ngay: number, co = true): MauDaQua => ({
    slug, ngay, ketQua: 'dung', soDo: 2, toiThieu: 2, diem: 0, khachKhai: slug, hinhThuc: 'roi', hatGiong: ngay,
    ...(co ? { dongSo: [{ dc: 'uv', chu: 'UV dài: trơ' }] } : {}),
  });
  const ls = [m('spinel', 1), m('hong-ngoc', 2), m('spinel', 3, false), m('spinel', 4), m('topaz', 5, false)];
  assert.deepEqual(C.mauCaCuaDa(ls, 'spinel').map((x) => x.ngay), [4, 1]);
  assert.deepEqual(C.mauCaCuaDa(ls, 'spinel', 1).map((x) => x.ngay), [4]);
  assert.deepEqual(C.mauCaCuaDa(ls, 'topaz'), []);
  assert.deepEqual(C.daCoMauCa(ls), ['spinel', 'hong-ngoc']);
  // Dòng hỏng hay dụng cụ lạ: không thành khối rỗng.
  const hong = { ...m('topaz', 9, false), dongSo: [{ dc: 'khong-co', chu: 'x' }, 'rac'] as never };
  assert.deepEqual(C.mauCaCuaDa([...ls, hong], 'topaz'), []);
  assert.deepEqual(C.daCoMauCa([...ls, hong]), ['spinel', 'hong-ngoc']);
});

test('urlHoSoCa: link tới phần mẫu đã kiểm của đá', () => {
  assert.equal(urlHoSoCa('hong-ngoc'), '/phong-kiem-dinh/ho-so/?da=hong-ngoc#mau-ca');
});
