// Thử hàm thuần của hậu kỳ kính lúp: node --experimental-strip-types --test src/3d/nen/hau-ky.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COC, KHUNG_KINH, banKinhCoC, heSoMeo, toiKhungKinh, tronMucCoC } from './hau-ky-thuan.ts';

test('mặt nạ khung kính khớp nền CSS .bt-kinh: trong tới 88%, 0,6 ở 92%, đen ở 100%', () => {
  assert.equal(toiKhungKinh(0), 0);
  assert.equal(toiKhungKinh(0.88), 0);
  assert.ok(Math.abs(toiKhungKinh(0.92) - 0.6) < 1e-9);
  assert.equal(toiKhungKinh(1), 1);
  assert.equal(toiKhungKinh(1.4), 1);
  let truoc = -1;
  for (let r = 0; r <= 1.2; r += 0.005) {
    const t = toiKhungKinh(r);
    assert.ok(t >= truoc - 1e-12, `không giảm ở r=${r}`);
    truoc = t;
  }
});

test('méo thùng: tâm không đổi, mép lấy mẫu xa hơn đúng 3%, đơn điệu', () => {
  assert.equal(heSoMeo(0), 1);
  assert.ok(Math.abs(heSoMeo(1) - (1 + KHUNG_KINH.meo)) < 1e-12);
  let truoc = 0;
  for (let r = 0; r <= 1; r += 0.01) {
    const x = r * heSoMeo(r);
    assert.ok(x >= truoc);
    truoc = x;
  }
});

test('CoC: điểm nét 0 px; xa tiêu điểm nhoè tăng dần tới trần', () => {
  const zNet = 2.5, zTam = 2.5, bk = 0.3;
  assert.equal(banKinhCoC(zNet, zNet, zTam, bk), 0);
  // Trong vùng nét (|1 − zNet/z| < vungNet) vẫn 0.
  assert.equal(banKinhCoC(zNet * (1 + COC.vungNet * 0.5), zNet, zTam, bk), 0);
  // Nền bàn sau đá: nhoè rõ (≥ 4 px), không quá trần.
  const nen = banKinhCoC(3.6, zNet, zTam, bk);
  assert.ok(nen >= 4 && nen <= COC.muc[1], `nền ${nen}`);
  assert.equal(banKinhCoC(60, zNet, zTam, bk), COC.muc[1]);
  let truoc = 0;
  for (let z = zTam + bk + 0.01; z < 10; z += 0.05) {
    const r = banKinhCoC(z, zNet, zTam, bk);
    assert.ok(r >= truoc - 1e-12);
    truoc = r;
  }
});

test('CoC trong đá giới hạn tranTrongDa: nét vào lớp sâu thì mặt giác trước chỉ hơi mềm', () => {
  const zTam = 2.5, bk = 0.3;
  const zNetSau = zTam + 0.25; // nét vào lớp sâu
  const matTruoc = banKinhCoC(zTam - 0.28, zNetSau, zTam, bk);
  assert.ok(matTruoc > 0, 'mặt giác trước có nhoè khi nét sâu');
  assert.ok(matTruoc <= COC.tranTrongDa);
  // Nét vào mặt trước: mặt trước nét.
  assert.equal(banKinhCoC(zTam - 0.28, zTam - 0.28, zTam, bk), 0);
});

test('trộn mức: tổng 1, 0 px chỉ ảnh nét, trần chỉ mức ¼, liên tục', () => {
  const o: [number, number, number] = [0, 0, 0];
  assert.deepEqual(tronMucCoC(0, o), [1, 0, 0]);
  assert.deepEqual(tronMucCoC(COC.muc[0], o), [0, 1, 0]);
  assert.deepEqual(tronMucCoC(COC.muc[1], o), [0, 0, 1]);
  assert.deepEqual(tronMucCoC(99, o), [0, 0, 1]);
  let truoc = tronMucCoC(0, [0, 0, 0]).slice();
  for (let r = 0.01; r <= COC.muc[1] + 1; r += 0.01) {
    const w = tronMucCoC(r, o);
    assert.ok(Math.abs(w[0] + w[1] + w[2] - 1) < 1e-9);
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(w[i] - truoc[i]) < 0.02, `nhảy ở r=${r}`);
    truoc = w.slice();
  }
});
