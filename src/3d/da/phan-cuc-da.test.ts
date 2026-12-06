// Thử lượt vẽ phân cực và đa sắc: node --experimental-strip-types --test src/3d/da/phan-cuc-da.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buPhoi, cheDoPhanCuc, damTheta, deltaAdrDiem, doSangDiem, hatDuPhong, thetaTuMaTran, trucAdr, DELTA_ADR, HE_SANG_ADR } from './phan-cuc-da.ts';
import { doSangPhanCucDu, mauTheoHuongNhin } from '../hieu-ung/cong-thuc.ts';
import { mauHapTheoHuong, mauHapThu, trongSoPho } from './khuc-xa-gia.ts';
import { BUOC_SONG_6 } from './tan-sac.ts';

const R = (d: number) => (d * Math.PI) / 180;

test('chọn chế độ: theo phanCuc của bài, thiếu thì suy từ quang tính, không có gì thì dùng độ sáng giao diện', () => {
  assert.equal(cheDoPhanCuc({ phanCuc: { diHuong: null } }), -1);
  assert.equal(cheDoPhanCuc({ phanCuc: { diHuong: true } }), 1);
  assert.equal(cheDoPhanCuc({ phanCuc: { diHuong: false } }), 2);
  assert.equal(cheDoPhanCuc({ phanCuc: { diHuong: false, diThuong: true } }), 3);
  assert.equal(cheDoPhanCuc({ quangTinh: { loai: 'dang-huong', dau: null, suy: true } }), 2);
  assert.equal(cheDoPhanCuc({ quangTinh: { loai: 'don-truc', dau: null, suy: true } }), 1);
  assert.equal(cheDoPhanCuc({}), 0);
});

test('θ đọc từ ma trận bằng yaw của giao diện (cùng hàm doSangPhanCucDu, khớp ±0,01)', () => {
  const o = new THREE.Object3D();
  o.scale.setScalar(0.5);
  for (let d = 0; d <= 360; d += 15) {
    o.rotation.set(0, R(d), 0);
    o.updateMatrixWorld(true);
    const th = thetaTuMaTran(o.matrixWorld.elements);
    for (const beta of [90, 60, 30, 0]) {
      const a = doSangDiem(1, th, R(beta))!;
      const b = doSangPhanCucDu(R(d), R(beta), true)!;
      assert.ok(Math.abs(a - b) <= 0.01, `yaw ${d} β ${beta}: ${a} ≠ ${b}`);
    }
  }
});

test('dị hướng bắt chéo: tắt ở 0/90/180/270°, sáng nhất ở 45°; đẳng hướng tối; song song + đẳng hướng = 1', () => {
  for (const d of [0, 90, 180, 270]) assert.ok(doSangDiem(1, R(d), R(90))! <= 0.02);
  assert.ok(doSangDiem(1, R(45), R(90))! >= 0.95);
  assert.equal(doSangDiem(2, R(30), R(90)), doSangPhanCucDu(R(30), R(90), false));
  assert.ok(doSangDiem(2, R(30), R(90))! < 1e-9);
  assert.ok(Math.abs(doSangDiem(2, R(30), 0)! - 1) < 1e-9);
  assert.equal(doSangDiem(-1, 0, R(90)), null);
  assert.equal(doSangDiem(0, 0, R(90), { sangNgoai: 0.42 }), 0.42);
});

test('ADR: xoay tấm trên sang song song thì sáng lên ≥ 3 lần; dị hướng ở vị trí sáng nhất thì không (≤ 1,5)', () => {
  // Trung bình trên các điểm (φ, δ ngẫu nhiên như nhiễu của shader), ở hướng đá sáng nhất khi bắt chéo.
  let s = 7;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  // δ của mẫu: mặc định DELTA_ADR, và hai số giao diện gửi xuống (ADR 0,64, yếu 0,4).
  for (const delta of [DELTA_ADR, 0.64, 0.4]) {
    const diem = Array.from({ length: 400 }, () => ({ phi: r() * Math.PI, deltaDiem: deltaAdrDiem(delta, r()) }));
    const tb = (beta: number, th: number) => diem.reduce((a, p) => a + doSangDiem(3, th, beta, p)!, 0) / diem.length;
    let thSang = 0, max = -1;
    for (let d = 0; d < 180; d += 5) { const v = tb(R(90), R(d)); if (v > max) { max = v; thSang = R(d); } }
    assert.ok(tb(0, thSang) / tb(R(90), thSang) >= 3, `ADR δ ${delta}: song song / bắt chéo`);
    // Trung bình δ của các điểm bằng δ của mẫu (±3%).
    const tbD = diem.reduce((a, p) => a + p.deltaDiem, 0) / diem.length;
    assert.ok(Math.abs(tbD / delta - 1) < 0.03);
  }
  for (const delta of [Math.PI, Math.PI / 2]) {
    const cheo = doSangDiem(1, R(45), R(90), { delta })!, songSong = doSangDiem(1, R(45), 0, { delta })!;
    assert.ok(songSong / cheo <= 1.5, `dị hướng δ ${delta}: song song / bắt chéo`);
  }
});

test('đa sắc: màu hấp thụ theo hướng nhìn đúng công thức mauTheoHuongNhin; nhìn dọc trục c ra màu O', () => {
  const ds = { mau: ['#b3203a', '#d0a040'] as const, tuongPhan: 1, phi: 0.7 };
  const O = mauHapThu('#b3203a'), E = mauHapThu('#d0a040');
  const c = new THREE.Vector3(Math.sin(0.7), 0, Math.cos(0.7)); // trục c trong hệ đá
  const m = mauHapTheoHuong(ds, c);
  assert.ok(Math.abs(m[0]! - O.r) < 1e-6 && Math.abs(m[1]! - O.g) < 1e-6 && Math.abs(m[2]! - O.b) < 1e-6);
  const tren = mauHapTheoHuong(ds, new THREE.Vector3(0, 1, 0));
  assert.ok(Math.abs(tren[0]! - (O.r + E.r) / 2) < 1e-6 && Math.abs(tren[2]! - (O.b + E.b) / 2) < 1e-6);
  // Ba màu: so trực tiếp với hàm chung.
  const ds3 = { mau: ['#3050c0', '#c040a0', '#40a060'] as const, tuongPhan: 0.6, phi: 1.1 };
  const v = new THREE.Vector3(0.3, -0.5, 0.8);
  const X = mauHapThu(ds3.mau[0]), Y = mauHapThu(ds3.mau[1]), Z = mauHapThu(ds3.mau[2]);
  const a = mauHapTheoHuong(ds3, v);
  const cph = Math.cos(1.1), sph = Math.sin(1.1);
  const vc = [cph * v.x - sph * v.z, v.y, sph * v.x + cph * v.z];
  const b = [0, 0, 0];
  mauTheoHuongNhin(vc[0]!, vc[1]!, vc[2]!, [X.r, X.g, X.b, Y.r, Y.g, Y.b, Z.r, Z.g, Z.b], 0.6, b);
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(a[k]! - b[k]!) < 1e-9);
  // Hai màu bằng nhau (đá không đa sắc) → màu không đổi theo hướng.
  const dsKhong = { mau: ['#b3203a', '#b3203a'] as const, tuongPhan: 1, phi: 0 };
  const p = mauHapTheoHuong(dsKhong, new THREE.Vector3(1, 0, 0)), q = mauHapTheoHuong(dsKhong, new THREE.Vector3(0, 1, 0.4));
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(p[k]! - q[k]!) < 1e-9);
});

test('lửa: trọng số phổ không âm, mỗi kênh cộng đúng 1 (ánh trắng không tán sắc vẫn trắng)', () => {
  const w = trongSoPho(BUOC_SONG_6);
  assert.equal(w.length, 6);
  for (const v of w) for (const x of v) assert.ok(x >= 0);
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(w.reduce((a, v) => a + v[c]!, 0) - 1) < 1e-9);
  // Bước sóng ngắn nặng về lam, dài nặng về đỏ.
  assert.ok(w[0]![2]! > w[0]![0]! && w[5]![0]! > w[5]![2]!);
});

test('δ của mẫu (π/2): khớp thị kính 2D ±0,01; bù phơi sáng đưa 45° bắt chéo về như δ = π, trần 2', () => {
  for (let d = 0; d <= 180; d += 15) for (const b of [90, 45, 0]) {
    const a = doSangDiem(1, R(d), R(b), { delta: Math.PI / 2 })!;
    assert.ok(Math.abs(a - doSangPhanCucDu(R(d), R(b), true, Math.PI / 2)!) <= 0.01);
  }
  assert.ok(Math.abs(doSangDiem(1, R(45), R(90), { delta: Math.PI / 2 })! * buPhoi(1, Math.PI / 2) - 1) < 1e-9);
  assert.equal(buPhoi(1, Math.PI), 1);
  assert.equal(buPhoi(1, 0.1), 2);
  assert.equal(buPhoi(3, 0.4), 1);
  assert.equal(buPhoi(2, Math.PI / 2), 1);
});

test('thể tập hợp (#21): tapHop → chế độ 4; trung bình nhiều hạt gần như không đổi khi xoay (< 10%), song song vẫn sáng', () => {
  assert.equal(cheDoPhanCuc({ tapHop: true, phanCuc: { diHuong: null } }), 4);
  assert.equal(cheDoPhanCuc({ tapHop: true, phanCuc: { diHuong: true } }), 4);
  let s = 3;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const hat = Array.from({ length: 600 }, () => r() * Math.PI);
  const tb = (th: number, beta: number) => hat.reduce((a, phi) => a + doSangDiem(4, th, beta, { phi })!, 0) / hat.length;
  const ds: number[] = [];
  for (let d = 0; d < 360; d += 10) ds.push(tb(R(d), R(90)));
  const lo = Math.min(...ds), hi = Math.max(...ds), giua = ds.reduce((a, b) => a + b, 0) / ds.length;
  assert.ok((hi - lo) / giua < 0.1, `dao động ${(hi - lo) / giua}`);
  assert.ok(giua > 0.2 && giua < 0.3, `trung bình bắt chéo ${giua}`); // 0,5 · sin²(π/4) = 0,25
  assert.ok(tb(0, 0) > giua);
});

test('ADR (#17): HE_SANG_ADR đưa vệt bắt chéo lên thấy được nhưng vẫn ≤ 1; dị hướng không bị nhân', () => {
  const thuong = doSangPhanCucDu(R(45), R(90), true, 0.64)!;
  assert.ok(Math.abs(doSangDiem(3, R(45), R(90), { phi: 0, deltaDiem: 0.64 })! - Math.min(1, HE_SANG_ADR * thuong)) < 1e-9);
  assert.ok(doSangDiem(3, R(45), R(90), { phi: 0, deltaDiem: 0.64 })! >= 0.3);
  assert.equal(doSangDiem(3, 0, 0, { phi: 0, deltaDiem: 0.64 }), 1);
  assert.equal(doSangDiem(1, R(45), R(90), { delta: Math.PI }), doSangPhanCucDu(R(45), R(90), true, Math.PI));
});

test('trục vệt căng: đơn vị, vuông góc, cùng hạt cùng trục, khác hạt khác trục', () => {
  for (const h of [0, 1, 42, 123456789, 2 ** 32 - 1]) {
    const { a, b } = trucAdr(h);
    assert.ok(Math.abs(Math.hypot(...a) - 1) < 1e-9 && Math.abs(Math.hypot(...b) - 1) < 1e-9);
    assert.ok(Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) < 1e-9);
    assert.deepEqual(trucAdr(h), { a, b });
  }
  assert.notDeepEqual(trucAdr(1).a, trucAdr(2).a);
  assert.ok(trucAdr(NaN).a.every(Number.isFinite));
  assert.equal(hatDuPhong('#b3203a', 1.76), hatDuPhong('#b3203a', 1.76));
});

test('làm mượt θ (#17): quay chậm hoặc giảm chuyển động thì gán thẳng; quay nhanh thì trễ rồi đuổi kịp; không NaN', () => {
  // Chậm: 1°/khung ở 60 Hz = 60°/s < 90°/s.
  assert.equal(damTheta(0, R(1), 0, 1 / 60), R(1));
  // Nhanh: 5°/khung = 300°/s → trễ, nằm giữa cũ và mới.
  const h = damTheta(0, R(5), 0, 1 / 60);
  assert.ok(h > 0 && h < R(5));
  assert.equal(damTheta(0, R(5), 0, 1 / 60, true), R(5));
  // Đá dừng (θ thật không đổi): khung sau gán thẳng, hết trễ.
  assert.equal(damTheta(h, R(5), R(5), 1 / 60), R(5));
  // Khoảng nghỉ dài (vòng vẽ đứng yên) → gán thẳng.
  assert.equal(damTheta(0, R(5), 0, 2), R(5));
  // Qua mốc ±π không quay vòng ngược.
  const q = damTheta(Math.PI - 0.01, -Math.PI + 0.05, Math.PI - 0.01, 1 / 60);
  assert.ok(Math.abs(Math.sin(q - (-Math.PI + 0.05))) < 0.06);
  for (const v of [damTheta(NaN, 1, 0, 0.016), damTheta(0, NaN, 0, 0.016), damTheta(0, 1, NaN, NaN)]) assert.ok(Number.isFinite(v));
});
