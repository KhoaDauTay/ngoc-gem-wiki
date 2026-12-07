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
const { NGOAI_BAN_DOI } = await import('./ban-doi.ts');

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

test('bàn đôi chỉ để ngoài bút thử kim cương', () => {
  assert.deepEqual([...NGOAI_BAN_DOI], ['thu-kim-cuong']);
});
