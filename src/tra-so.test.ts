// Thử tra theo số đo: node --experimental-strip-types --test src/tra-so.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docSoNhap, docSoTruong, doanThongSo, doanCuaDa, khopDoan, khopDa, urlTraSo, docTraSoUrl, coSoTra, DUNG_SAI } from './tra-so.ts';

test('docSoNhap nhận dấu phẩy và dấu chấm', () => {
  assert.equal(docSoNhap('1,76'), 1.76);
  assert.equal(docSoNhap(' 1.76 '), 1.76);
  assert.equal(docSoNhap('4'), 4);
  assert.equal(docSoNhap('1.'), 1);
  assert.equal(docSoNhap(''), null);
  assert.equal(docSoNhap('abc'), null);
  assert.equal(docSoNhap('1,7,6'), null);
  assert.equal(docSoNhap('-1'), null);
  assert.equal(docSoNhap('0'), null);
  assert.equal(docSoNhap(null), null);
});

test('docSoTruong bỏ số ngoài khoảng hợp lý', () => {
  assert.equal(docSoTruong('cs', '1,544'), 1.544);
  assert.equal(docSoTruong('cs', '17'), null);
  assert.equal(docSoTruong('tt', '3,52'), 3.52);
  assert.equal(docSoTruong('tt', '40'), null);
});

test('doanThongSo đọc dải lệch và đoạn phụ', () => {
  assert.deepEqual(doanThongSo('1,762–1,770'), [{ min: 1.762, max: 1.77 }]);
  assert.deepEqual(doanThongSo('2,15 (+0,08/−0,90)'), [{ min: 1.25, max: 2.23 }]);
  assert.deepEqual(doanThongSo('1,50 (đôi khi 1,67)'), [{ min: 1.5, max: 1.5 }, { min: 1.67, max: 1.67 }]);
  assert.equal(doanThongSo(''), null);
  assert.equal(doanThongSo('Không đo được bằng khúc xạ kế'), null);
});

test('khopDoan: giao với [số − dung sai, số + dung sai], chạm mép cũng tính', () => {
  const ruby = doanThongSo('1,762–1,770');
  assert.ok(khopDoan(ruby, 1.76, 0.01));
  assert.ok(khopDoan(ruby, 1.78, 0.01)); // chạm mép 1,770
  assert.ok(!khopDoan(ruby, 1.781, 0.01));
  assert.ok(!khopDoan(ruby, 1.75, 0.01));
  assert.ok(khopDoan(ruby, 1.75, 0.02));
  assert.ok(!khopDoan(null, 1.76, 0.01));
  // Dải lệch: 2,15 (+0,08/−0,90) → 1,25–2,23
  assert.ok(khopDoan(doanThongSo('2,15 (+0,08/−0,90)'), 1.3, 0.05));
});

test('khopDa: cần khớp mọi số đang tra; thiếu số thì không khớp', () => {
  const ruby = doanCuaDa({ chietSuat: '1,762–1,770', tyTrong: '4,00 (±0,05)' });
  assert.ok(khopDa(ruby, { cs: 1.765 }));
  assert.ok(khopDa(ruby, { tt: 4.0 }));
  assert.ok(khopDa(ruby, { cs: 1.765, tt: 4.0 }));
  assert.ok(!khopDa(ruby, { cs: 1.765, tt: 3.5 }));
  assert.ok(!khopDa(ruby, {}));
  const khongCs = doanCuaDa({ chietSuat: '', tyTrong: '2,6' });
  assert.ok(!khopDa(khongCs, { cs: 1.55, tt: 2.6 }));
  assert.ok(khopDa(khongCs, { tt: 2.6 }));
  assert.ok(khopDa(ruby, { tt: 4.1 }, { ...DUNG_SAI, tt: 0.05 }));
  assert.ok(!khopDa(ruby, { tt: 4.11 }, { ...DUNG_SAI, tt: 0.05 }));
});

test('urlTraSo và docTraSoUrl', () => {
  assert.equal(urlTraSo({ cs: 1.76, tt: 4 }), '/da/?cs=1.76&tt=4');
  assert.equal(urlTraSo({ cs: 1.76 }), '/da/?cs=1.76');
  assert.equal(urlTraSo({ tt: 3.52 }), '/da/?tt=3.52');
  assert.equal(urlTraSo({}), '/da/');
  assert.equal(urlTraSo({ cs: 1.7600000001 }), '/da/?cs=1.76');
  assert.equal(urlTraSo({ cs: 1.54 }, '/ban-do-thong-so/'), '/ban-do-thong-so/?cs=1.54');
  assert.deepEqual(docTraSoUrl(new URLSearchParams('cs=1,76&tt=4.0')), { cs: 1.76, tt: 4, dungSai: {} });
  assert.deepEqual(docTraSoUrl(new URLSearchParams('cs=x')), { cs: null, tt: null, dungSai: {} });
  // Khoảng từ chất lỏng nặng: số giữa ± nửa khoảng
  assert.deepEqual(docTraSoUrl(new URLSearchParams('tt=3.05-3.33')), { cs: null, tt: 3.19, dungSai: { tt: 0.14 } });
  assert.ok(coSoTra({ tt: 2 }));
  assert.ok(!coSoTra({ cs: null }));
});
