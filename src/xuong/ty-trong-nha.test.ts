// Chạy: node --experimental-strip-types --test src/xuong/ty-trong-nha.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { docSo, tinhTyTrong, soViet, soUrl, chenhToiThieu, NGUONG_RONG } from './ty-trong-nha.ts';

test('docSo nhận dấu phẩy, dấu chấm, rỗng, chữ', () => {
  assert.equal(docSo('3,52'), 3.52);
  assert.equal(docSo(' 3.52 '), 3.52);
  assert.equal(docSo('.5'), 0.5);
  assert.equal(docSo(''), null);
  assert.equal(docSo('   '), null);
  assert.ok(Number.isNaN(docSo('abc')));
  assert.ok(Number.isNaN(docSo('3,5,2')));
  assert.equal(docSo('-1'), -1);
});

test('tỷ trọng đúng A ÷ (A − W), khoảng bao giá trị', () => {
  const k = tinhTyTrong(4, 3, 0.001);
  assert.ok(k.ok);
  if (!k.ok) return;
  assert.equal(k.sg, 4);
  assert.ok(k.thap < 4 && k.cao > 4);
  // Trường hợp xấu nhất: (4,001)/(4,001−2,999) và (3,999)/(3,999−3,001).
  assert.ok(Math.abs(k.thap - 4.001 / 1.002) < 1e-12);
  assert.ok(Math.abs(k.cao - 3.999 / 0.998) < 1e-12);
  assert.equal(k.rong, false);
  assert.equal(k.soLe, 3);
});

test('cân thô với viên nhỏ: khoảng rộng, có cảnh báo', () => {
  const k = tinhTyTrong(1, 0.75, 0.01);
  assert.ok(k.ok);
  if (!k.ok) return;
  assert.equal(k.sg, 4);
  assert.equal(k.rong, true);
  assert.equal(k.soLe, 2);
});

test('A − W không quá hai bước cân: không tính được', () => {
  assert.deepEqual(tinhTyTrong(0.3, 0.1, 0.1), { ok: false, loi: 'qua-nho' });
  assert.deepEqual(tinhTyTrong(0.03, 0.01, 0.01), { ok: false, loi: 'qua-nho' });
});

test('kiểm tra đầu vào', () => {
  assert.equal((tinhTyTrong(null, 1, 0.01) as { loi: string }).loi, 'thieu');
  assert.equal((tinhTyTrong(2, null, 0.01) as { o: string }).o, 'w');
  assert.equal((tinhTyTrong(NaN, 1, 0.01) as { loi: string }).loi, 'so-sai');
  assert.equal((tinhTyTrong(0, 0, 0.01) as { loi: string }).loi, 'a-khong-duong');
  assert.equal((tinhTyTrong(-2, 1, 0.01) as { loi: string }).loi, 'a-khong-duong');
  assert.equal((tinhTyTrong(2, -1, 0.01) as { loi: string }).loi, 'w-am');
  assert.equal((tinhTyTrong(2, 2, 0.01) as { loi: string }).loi, 'w-khong-nho-hon-a');
  assert.equal((tinhTyTrong(2, 3, 0.01) as { loi: string }).loi, 'w-khong-nho-hon-a');
});

test('W = 0 (gần như không nặng hơn nước) vẫn tính, cận dưới không âm', () => {
  const k = tinhTyTrong(2, 0, 0.01);
  assert.ok(k.ok);
  if (k.ok) assert.ok(k.thap >= 1 - 1e-12 && k.sg === 1);
});

test('định dạng số', () => {
  assert.equal(soViet(3.9876, 2), '3,99');
  assert.equal(soViet(4, 3), '4,000');
  assert.equal(soUrl(3.996), '4');
  assert.equal(soUrl(2.654), '2.65');
});

test('chenhToiThieu khớp ngưỡng cảnh báo (xấp xỉ bậc một)', () => {
  const r = 0.01, sg = 4;
  const d = chenhToiThieu(r, sg);
  // Ngay trên ngưỡng: không cảnh báo; thấp hơn rõ: cảnh báo.
  // A − W = k·d, A = sg·(A − W).
  const tren = tinhTyTrong(sg * d * 1.1, sg * d * 1.1 - d * 1.1, r);
  const duoi = tinhTyTrong(sg * d * 0.8, sg * d * 0.8 - d * 0.8, r);
  assert.ok(tren.ok && !tren.rong);
  assert.ok(duoi.ok && duoi.rong);
  assert.ok(NGUONG_RONG > 0 && d > 0);
});
