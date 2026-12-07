// "Đá nào có số này" (review 2.9): link Kho từ số người dùng tự đọc ở Xưởng.
// Chạy: node --experimental-strip-types --test src/xuong/khung.test.ts
import { register } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';

// luu.ts import tương đối không đuôi (Vite tự thêm): trong node thử thêm '.ts'.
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

const { urlTraSo, soDocTuCacLo } = await import('./khung.ts');

test('urlTraSo: số dấu chấm, bỏ số 0 thừa', () => {
  assert.equal(urlTraSo({ cs: 1.762 }), '/da/?cs=1.762');
  assert.equal(urlTraSo({ cs: 1.76 }), '/da/?cs=1.76');
  assert.equal(urlTraSo({ tt: 3.3300000001 }), '/da/?tt=3.33');
  assert.equal(urlTraSo({ tt: 4 }), '/da/?tt=4');
  assert.equal(urlTraSo({ cs: 1.544, tt: 2.65 }), '/da/?cs=1.544&tt=2.65');
});

test('urlTraSo: khoảng giữa hai lọ', () => {
  assert.equal(urlTraSo({ ttTu: 3.05, ttDen: 3.33 }), '/da/?tt=3.05-3.33');
  assert.equal(urlTraSo({ ttTu: 3.33, ttDen: 3.05 }), null);
});

test('urlTraSo: không có số thì null', () => {
  assert.equal(urlTraSo(null), null);
  assert.equal(urlTraSo({}), null);
  assert.equal(urlTraSo({ cs: Number.NaN }), null);
  assert.equal(urlTraSo({ tt: 0 }), null);
});

test('soDocTuCacLo: lơ lửng thì lấy đúng lọ đó', () => {
  assert.deepEqual(soDocTuCacLo([{ tyTrong: 2.65, ket: 'chim' }, { tyTrong: 3.05, ket: 'lo-lung' }]), { tt: 3.05 });
});

test('soDocTuCacLo: chìm lọ nhẹ, nổi lọ nặng thì ra khoảng hẹp nhất', () => {
  assert.deepEqual(soDocTuCacLo([
    { tyTrong: 2.65, ket: 'chim' }, { tyTrong: 4.2, ket: 'noi' }, { tyTrong: 3.33, ket: 'noi' }, { tyTrong: 2.88, ket: 'chim' },
  ]), { ttTu: 2.88, ttDen: 3.33 });
});

test('soDocTuCacLo: chưa đủ hai phía hoặc mâu thuẫn thì null', () => {
  assert.equal(soDocTuCacLo([]), null);
  assert.equal(soDocTuCacLo([{ tyTrong: 3.33, ket: 'chim' }]), null);
  assert.equal(soDocTuCacLo([{ tyTrong: 2.65, ket: 'noi' }, { tyTrong: 3.33, ket: 'chim' }]), null);
});

test('soDocTuCacLo: thả lại cùng lọ thì lấy lần cuối', () => {
  assert.equal(soDocTuCacLo([{ tyTrong: 3.05, ket: 'lo-lung' }, { tyTrong: 3.05, ket: 'chim' }]), null);
  assert.deepEqual(soDocTuCacLo([{ tyTrong: 3.05, ket: 'chim' }, { tyTrong: 3.05, ket: 'lo-lung' }]), { tt: 3.05 });
});
