// Hai đá ở thử độ cứng, hộp so màu (bàn đôi, "So với…"): phần thuần của hai dụng cụ.
// Chạy: node --experimental-strip-types --test src/xuong/hai-da.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// Như hop-dong.test.ts: import tương đối không đuôi thử thêm '.ts'; import.meta.glob thay bằng hàm trả bảng rỗng.
const MOC = `
const DUOI = ['.ts', '.mts', '.js', '.mjs', '.json'];
export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) {
    const tuongDoi = s.startsWith('./') || s.startsWith('../');
    if (e && e.code === 'ERR_MODULE_NOT_FOUND' && tuongDoi && !DUOI.some((d) => s.endsWith(d))) return next(s + '.ts', c);
    throw e;
  }
}
export async function load(u, c, next) {
  const r = await next(u, c);
  if (!u.endsWith('.ts') || r.source == null) return r;
  const src = typeof r.source === 'string' ? r.source : new TextDecoder().decode(r.source);
  if (!src.includes('import.meta.glob')) return r;
  return { ...r, source: src.split('import.meta.glob').join('globalThis.__xgGlob') };
}`;
register(`data:text/javascript,${encodeURIComponent(MOC)}`);
(globalThis as Record<string, unknown>).__xgGlob = () => ({});

const { ketQuaVach } = await import('./dung-cu/do-cung.ts');
const { mauTrongThang, tenMauBai, chiaDong } = await import('./dung-cu/so-mau.ts');
const { NGOAI_BAN_DOI, buocCuaCap } = await import('./ban-doi.ts');
const { vienCuaDa, ketQuaBut } = await import('./dung-cu/thu-kim-cuong.ts');
const { thuKimCuongCua, docBaiThuKimCuong } = await import('../game/doc-xuong.ts');
const { readFileSync } = await import('node:fs');

test('ketQuaVach: khoáng cao hơn khoảng thì để vết, thấp hơn thì đá vạch khoáng, trong khoảng thì ngang', () => {
  const spinel = { min: 7.5, max: 8 };
  const ruby = { min: 9, max: 9 };
  assert.equal(ketQuaVach(9, spinel), 'da');
  assert.equal(ketQuaVach(9, ruby), 'ngang');
  assert.equal(ketQuaVach(8, ruby), 'khoang');
  assert.equal(ketQuaVach(8, spinel), 'ngang');
  assert.equal(ketQuaVach(7, spinel), 'khoang');
  assert.equal(ketQuaVach(5, null), null);
});

test('mauTrongThang: chỉ màu có trong thang sắc, giữ thứ tự bài, không lặp', () => {
  assert.deepEqual(mauTrongThang(['trang', 'vang', 'nau', 'lam', 'vang']), ['vang', 'lam']);
  assert.deepEqual(mauTrongThang(['den', 'trang']), []);
});

test('tenMauBai: mọi màu bài ghi, chữ thường; trắng ghi là không màu', () => {
  assert.deepEqual(tenMauBai(['trang', 'vang', 'nau']), ['không màu', 'vàng', 'nâu']);
  assert.deepEqual(tenMauBai(['nhieu-mau']), ['nhiều màu']);
});

test('chiaDong cắt theo từ, quá số dòng thì thêm dấu lửng', () => {
  assert.deepEqual(chiaDong('Bài ghi: đỏ, hồng', 26), ['Bài ghi: đỏ, hồng']);
  assert.deepEqual(chiaDong('aa bb cc dd', 5), ['aa bb', 'cc dd']);
  assert.deepEqual(chiaDong('aa bb cc dd ee ff gg', 5, 2), ['aa bb', 'cc dd…']);
});

test('bàn đôi không để dụng cụ nào ngoài (bút thử kim cương đã vào)', () => {
  assert.deepEqual([...NGOAI_BAN_DOI], []);
});

test('bút thử: kim cương, moissanite, cubic zirconia đều có viên trên khay; kết quả đúng như bảng bài', () => {
  for (const slug of ['kim-cuong', 'moissanite', 'cubic-zirconia']) assert.ok(vienCuaDa(slug).length > 0, slug);
  assert.equal(vienCuaDa('zircon').length, 0);
  const vien = (id: string) => [...vienCuaDa('kim-cuong'), ...vienCuaDa('moissanite'), ...vienCuaDa('cubic-zirconia')].find((m) => m.id === id)!;
  const khac = (a: string, b: string, cd: 'nhiet' | 'dien') => ketQuaBut(vien(a), cd) !== ketQuaBut(vien(b), cd);
  // CZ: bút nhiệt tách khỏi cả kim cương lẫn moissanite.
  for (const x of ['kc', 'mo-dan', 'mo-khong']) assert.ok(khac('cz', x, 'nhiet'), x);
  // Kim cương và moissanite: bút nhiệt báo kim cương cho cả hai.
  assert.ok(!khac('kc', 'mo-dan', 'nhiet') && !khac('kc', 'mo-khong', 'nhiet'));
  // Bút điện: tách kim cương không màu khỏi viên moissanite dẫn điện; viên không dẫn thì không ("chưa loại được moissanite").
  assert.ok(khac('kc', 'mo-dan', 'dien'));
  assert.ok(!khac('kc', 'mo-khong', 'dien'));
  assert.deepEqual(vienCuaDa('moissanite').map((m) => ketQuaBut(m, 'dien')).sort(), ['dẫn điện', 'không dẫn']);
});
test('bảng bài Máy thử kim cương khớp trang đá theo tên quốc tế hoặc tên Việt', () => {
  const than = readFileSync(new URL('../content/chu-de/may-thu-kim-cuong.mdoc', import.meta.url), 'utf8');
  const hang = docBaiThuKimCuong(than);
  const ten = (ds: (string | undefined)[]) => thuKimCuongCua(ds, hang).map((h) => h.ten);
  assert.equal(ten(['Diamond', 'Kim cương', 'Diamond']).length, 3);
  assert.deepEqual(ten(['Moissanite', undefined, 'Synthetic moissanite']), ['Moissanite tổng hợp']);
  assert.deepEqual(ten(['Cubic zirconia', undefined, 'Cubic zirconia']), ['Cubic zirconia']);
  assert.deepEqual(ten(['Zircon']), []);
  // Hàng gộp kiểu "A, B" vẫn khớp A; tên chỉ là phần đầu một từ thì không khớp.
  const gop = [{ ten: 'Cubic zirconia, thuỷ tinh', butNhiet: 'x', butDien: null, tachTiep: null }];
  assert.equal(thuKimCuongCua('Cubic zirconia', gop).length, 1);
  assert.equal(thuKimCuongCua('Cubic zirc', gop).length, 0);
});

test('bàn đôi: cặp hai đá cùng có dữ liệu bút thử thì có bước bút thử', () => {
  const dc = ['kinh-lup', 'thu-kim-cuong'];
  const coDl = { 'kim-cuong': [0, 1], moissanite: [0, 1], zircon: [0] };
  assert.deepEqual(buocCuaCap(dc, coDl, 'kim-cuong', 'moissanite'), ['kinh-lup', 'thu-kim-cuong']);
  assert.deepEqual(buocCuaCap(dc, coDl, 'kim-cuong', 'zircon'), ['kinh-lup']);
});