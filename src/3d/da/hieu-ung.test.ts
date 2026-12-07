// v7 3D-1, 3D-2: hàm thuần của dải sáng mắt mèo / sao và hướng đèn (hop-dong.ts; shader ở hieu-ung.ts tính đúng các
// công thức này). Chạy: node --experimental-strip-types --test src/3d/da/hieu-ung.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  HUONG_DEN_MAC_DINH, THONG_SO_DAI, catDaiTrenVom, chuanHuongDen, doSangDai, khucXaVao, manhDai, nuaBeRongDai,
  type Vec3,
} from '../hop-dong.ts';

const LEN: Vec3 = [0, 1, 0];
const T: Vec3 = [1, 0, 0];
const dai = (v: Vec3) => Math.hypot(v[0], v[1], v[2]);
/** Quay quanh trục z (nghiêng ngang qua dải) một góc độ. */
const quay = (deg: number, v: Vec3): Vec3 => {
  const a = (deg * Math.PI) / 180;
  return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
};
/** Chrysoberyl mắt mèo: chiết suất mép thấp ≈ 1,746 (bài chrysoberyl-mat-meo). */
const N_CHRYSOBERYL = 1.746;

test('dải sáng nhất ở c = 0 và tối dần hai bên, đối xứng', () => {
  const m = manhDai(THONG_SO_DAI.matMeo.manh, N_CHRYSOBERYL);
  // Ei + Li hợp với T một góc: c = cos góc đó.
  const sang = (c: number) => {
    const s = Math.sqrt(1 - c * c);
    return doSangDai([c / 2, s / 2, 0], [c / 2, s / 2, 0], T, m);
  };
  assert.ok(Math.abs(sang(0) - 1) < 1e-12);
  let truoc = sang(0);
  for (const c of [0.01, 0.02, 0.05, 0.1, 0.3, 0.7]) {
    const v = sang(c);
    assert.ok(v < truoc, `c = ${c}`);
    assert.ok(Math.abs(v - sang(-c)) < 1e-12, `đối xứng ở c = ${c}`);
    truoc = v;
  }
  assert.ok(sang(0.3) < 1e-6);
});

test('không NaN khi Ei + Li = 0, khi T = 0, khi đầu vào không hữu hạn', () => {
  const m = manhDai(THONG_SO_DAI.matMeo.manh, N_CHRYSOBERYL);
  assert.equal(doSangDai([0, 1, 0], [0, -1, 0], T, m), 0);
  assert.equal(doSangDai([0, 0, 0], [0, 0, 0], T, m), 0);
  assert.ok(Number.isFinite(doSangDai([0, 1, 0], [0, 1, 0], [0, 0, 0], m)));
  assert.equal(doSangDai([Number.NaN, 1, 0], [0, 1, 0], T, m), 0);
  assert.ok(Number.isFinite(doSangDai([0, 1, 0], [0, 1, 0], T, Number.POSITIVE_INFINITY)));
  // Tia khúc xạ vào: vector đơn vị, cùng phía pháp tuyến.
  for (const e of [LEN, quay(40, LEN), quay(-85, LEN)]) {
    const ei = khucXaVao(e, LEN, 1 / N_CHRYSOBERYL);
    assert.ok(Math.abs(dai(ei) - 1) < 1e-9);
    assert.ok(ei[1] > 0);
  }
});

test('nửa bề rộng giảm khi độ hẹp tăng; manh ≤ 0 thì không có dải', () => {
  assert.ok(nuaBeRongDai(400) < nuaBeRongDai(100));
  assert.ok(Math.abs(Math.exp(-200 * nuaBeRongDai(200) ** 2) - 0.5) < 1e-9);
  assert.equal(nuaBeRongDai(0), 1);
  assert.equal(nuaBeRongDai(Number.NaN), 1);
  // Chiết suất cao hơn → khúc xạ ít lệch hơn so với 1 − 1/n → độ hẹp shader nhỏ hơn.
  assert.ok(manhDai(200, 2.4) < manhDai(200, 1.54));
  assert.ok(Number.isFinite(manhDai(200, null)) && Number.isFinite(manhDai(200, 1)));
});

test('trên vòm: dải hẹp (≤ 15% bề ngang) nằm ở đỉnh khi đèn, mắt ở trên', () => {
  for (const [k, n] of [['matMeo', N_CHRYSOBERYL], ['matMeo', 1.53], ['matMeo', 2.0], ['sao', 1.762]] as const) {
    const m = manhDai(THONG_SO_DAI[k].manh, n);
    const d = catDaiTrenVom(m, n, LEN, LEN);
    assert.ok(Math.abs(d.tam) < 0.01, `${k} n=${n}: tâm ${d.tam}`);
    assert.ok(d.rong > 0.03 && d.rong <= 0.15, `${k} n=${n}: rộng ${d.rong}`);
  }
});

test('trên vòm: nghiêng 20° thì dải dời ≥ 10% bề ngang, vẫn hẹp', () => {
  const m = manhDai(THONG_SO_DAI.matMeo.manh, N_CHRYSOBERYL);
  // Mắt phía trước, hơi cao; đèn trên-trái (như bàn thẩm định), hệ của đá.
  const e: Vec3 = [0, 0.28, 0.96], l: Vec3 = [-0.25, 0.93, 0.37];
  const a = catDaiTrenVom(m, N_CHRYSOBERYL, e, l);
  const b = catDaiTrenVom(m, N_CHRYSOBERYL, quay(20, e), quay(20, l));
  assert.ok(Math.abs(b.tam - a.tam) >= 0.1, `dời ${b.tam - a.tam}`);
  assert.ok(a.rong <= 0.15 && b.rong <= 0.15);
  assert.ok(Number.isFinite(a.tam) && Number.isFinite(b.tam));
});

test('hướng đèn đưa vào shader là vector đơn vị, không NaN', () => {
  assert.ok(Math.abs(dai(HUONG_DEN_MAC_DINH) - 1) < 1e-12);
  for (const v of [[3, 4, 0], [-1.6, 5.6, 2.4], [1e-3, 0, 0], [0.86, -0.3, -0.42]]) {
    const h = chuanHuongDen(v);
    assert.ok(Math.abs(dai(h) - 1) < 1e-12, String(v));
  }
  for (const v of [[0, 0, 0], [Number.NaN, 1, 0], [Number.POSITIVE_INFINITY, 0, 0], [1e-9, 0, 0]]) {
    assert.deepEqual(chuanHuongDen(v), [...HUONG_DEN_MAC_DINH], String(v));
  }
  // Giữ hướng cũ khi vector hỏng (vat-lieu-da.ts truyền hướng đang dùng làm dự phòng).
  assert.deepEqual(chuanHuongDen([0, 0, 0], [0, 0, -1]), [0, 0, -1]);
});
