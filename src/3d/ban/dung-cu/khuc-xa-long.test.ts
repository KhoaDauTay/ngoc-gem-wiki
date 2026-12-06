// Thử khúc xạ chất lỏng và mặt thoáng: node --experimental-strip-types --test src/3d/ban/dung-cu/khuc-xa-long.test.ts
// Tiêu chí: docs/phien-ban/hieu-ung-3d-ke-hoach.md mục 3.7 (mặt khum, gợn có pháp tuyến giải tích, khúc xạ trụ).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { doCaoMat, GON, hapThuTuMau, KHUM, lechKhucXa, MUC_KHUC_XA_MINH_HOA } from './khuc-xa-long.ts';

const R = 0.354;
const KHOANG = 1.15;
const O = { x0: -2 * KHOANG, khoang: KHOANG, r: R, gon: true };
type Nguon = [number, number, number, number];

test('mặt khum: mép cao KHUM.cao, giữa phẳng, cong lên đơn điệu về mép', () => {
  for (const xc of [-2 * KHOANG, 0, 2 * KHOANG]) {
    assert.ok(Math.abs(doCaoMat(xc + R, 0, 0, [], O)[0] - KHUM.cao) < 1e-9);
    assert.ok(Math.abs(doCaoMat(xc, 0, 0, [], O)[0]) < 1e-6);
    let truoc = -1;
    for (let r = 0; r <= R; r += R / 50) {
      const h = doCaoMat(xc + r * 0.6, r * 0.8, 0, [], O)[0];
      assert.ok(h >= truoc - 1e-12);
      truoc = h;
    }
  }
});

test('pháp tuyến giải tích khớp sai phân (khum + 3 nguồn gợn)', () => {
  const nguon: Nguon[] = [[0, 0, 0, GON.bienDo], [0.05, -0.04, 0.15, GON.bienDo * 0.5], [KHOANG, 0, 0.1, GON.bienDo]];
  const e = 1e-5;
  let maxLech = 0;
  for (let i = 0; i < 400; i++) {
    const lo = (i % 3) - 1;
    const a = i * 2.399, r = R * Math.sqrt(((i * 37) % 100) / 100) * 0.999;
    const x = lo * KHOANG + Math.cos(a) * r, z = Math.sin(a) * r;
    const t = 0.05 + (i % 9) * 0.1;
    const [, hx, hz] = doCaoMat(x, z, t, nguon, O);
    const sx = (doCaoMat(x + e, z, t, nguon, O)[0] - doCaoMat(x - e, z, t, nguon, O)[0]) / (2 * e);
    const sz = (doCaoMat(x, z + e, t, nguon, O)[0] - doCaoMat(x, z - e, t, nguon, O)[0]) / (2 * e);
    maxLech = Math.max(maxLech, Math.abs(hx - sx), Math.abs(hz - sz));
  }
  assert.ok(maxLech < 1e-3, `lệch ${maxLech}`);
});

test('gợn: chỉ trong lọ của nguồn, tắt sau GON.song, biên độ ≤ bienDo, tắt nhánh gợn thì chỉ còn khum', () => {
  const nguon: Nguon[] = [[0, 0, 0, GON.bienDo]];
  const khum = (x: number, z: number) => doCaoMat(x, z, 0, [], O)[0];
  // Lọ bên cạnh không gợn.
  assert.equal(doCaoMat(KHOANG + 0.05, 0, 0.1, nguon, O)[0], khum(KHOANG + 0.05, 0));
  // Sau thời gian sống: hết.
  assert.equal(doCaoMat(0.1, 0, GON.song + 0.01, nguon, O)[0], khum(0.1, 0));
  // Có sóng thấy được ở 0,2 s, không vượt biên độ.
  let lon = 0;
  for (let r = 0; r < R; r += 0.002) lon = Math.max(lon, Math.abs(doCaoMat(r, 0, 0.2, nguon, O)[0] - khum(r, 0)));
  assert.ok(lon > GON.bienDo * 0.1 && lon <= GON.bienDo, `biên độ ${lon}`);
  assert.equal(doCaoMat(0.1, 0, 0.2, nguon, { ...O, gon: false })[0], khum(0.1, 0));
});

test('khúc xạ trụ: giữa không lệch, mép kéo ảnh về trục (ảnh giãn ngang), tăng dần ra mép; n = 1 không lệch', () => {
  const eta = 1 / MUC_KHUC_XA_MINH_HOA;
  const v: [number, number, number] = [0, 0, 1];
  assert.deepEqual(lechKhucXa([0, 0, 1], v, eta, 0.3).map((x) => Math.abs(x)), [0, 0]);
  let truoc = 0;
  for (let doGoc = 5; doGoc <= 80; doGoc += 5) {
    const a = (doGoc * Math.PI) / 180;
    const s = R * Math.cos(a); // quãng tới tâm cột = R·N·V
    const [dx] = lechKhucXa([Math.sin(a), 0, Math.cos(a)], v, eta, s);
    assert.ok(dx < 0, `mép phải phải lệch về trái (${doGoc}°)`);
    const x = R * Math.sin(a), xMau = x + dx; // điểm ảnh tại x lấy mẫu ở xMau: |xMau| < x → ảnh giãn
    assert.ok(xMau > 0 && xMau < x);
    assert.ok(xMau > truoc, 'ánh xạ đơn điệu (ảnh không lật)');
    truoc = xMau;
  }
  const [dx1] = lechKhucXa([Math.sin(0.5), 0, Math.cos(0.5)], v, 1, 0.3);
  assert.ok(Math.abs(dx1) < 1e-12);
});

test('hấp thụ theo màu chất lỏng: qua quãng chuẩn ra đúng màu; trắng không hấp thụ', () => {
  const c = new THREE.Color(0.9, 0.8, 0.7);
  const s = hapThuTuMau(c, 0.7, new THREE.Vector3());
  assert.ok(Math.abs(Math.exp(-s.x * 0.7) - 0.9) < 1e-9);
  assert.ok(Math.abs(Math.exp(-s.z * 0.7) - 0.7) < 1e-9);
  const w = hapThuTuMau(new THREE.Color(1, 1, 1), 0.7, new THREE.Vector3());
  assert.deepEqual([w.x, w.y, w.z].map((x) => Math.abs(x)), [0, 0, 0]);
});
