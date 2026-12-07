// Thử phần thuần của hai bàn 3D Xưởng: node --experimental-strip-types --test src/3d/xuong/ban-thuan.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUOC_HANG, BUOC_KHAY, MAU_TOI_DA_KHAY, banKinhBan, nuaSauBan, soCotKhay, diemCung, emRa, emVaoRa, gocGanNhat, lechTheoTro, msBayTram, nhun, quyDaoTram, saoQuyDao,
  taoDongHo, tronQuyDao, viTriHat, viTriKhay, viTriMauTrongKhay, viTriTram, xungSang,
} from './ban-thuan.ts';

const gan = (a: number, b: number, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const huu = (...xs: number[]) => xs.forEach((x) => assert.ok(Number.isFinite(x), `không hữu hạn: ${x}`));

test('ease: hai đầu đúng 0 và 1, kẹp ngoài khoảng, NaN không lọt', () => {
  for (const f of [emVaoRa, emRa]) {
    gan(f(0), 0); gan(f(1), 1); gan(f(-3), 0); gan(f(7), 1); huu(f(NaN), f(Infinity));
  }
  gan(emVaoRa(0.5), 0.5);
});

test('khay: hàng đối xứng quanh 0, cách đều BUOC_KHAY, hai đầu lùi về sau', () => {
  const ds = [0, 1, 2, 3, 4].map((i) => viTriKhay(5, i));
  gan(ds[0]![0], -ds[4]![0]);
  gan(ds[1]![0] - ds[0]![0], BUOC_KHAY);
  gan(ds[2]![1], 0);
  assert.ok(ds[0]![1] < 0 && ds[4]![1] < 0);
  assert.deepEqual(viTriKhay(1, 0), [0, -0]);
  huu(...viTriKhay(NaN, NaN), ...viTriKhay(3, 99));
});

test('khay khung hẹp: từ 3 khay xếp hai hàng, lưới không trùng chỗ, bàn hẹp hơn một hàng', () => {
  assert.equal(soCotKhay(5, 3), 5);
  assert.equal(soCotKhay(2, 1), 2);
  assert.equal(soCotKhay(4, 1.2), 2);
  assert.equal(soCotKhay(5, 1.2), 3);
  const ds = [0, 1, 2, 3, 4].map((i) => viTriKhay(5, i, 3));
  assert.equal(new Set(ds.map((d) => d.join(','))).size, 5);
  gan(ds[3]![1] - ds[0]![1], BUOC_HANG);
  gan(ds[3]![0], -ds[4]![0]); // hàng cuối 2 khay căn giữa
  assert.deepEqual(viTriKhay(4, 2, 4), viTriKhay(4, 2));
  assert.ok(banKinhBan(5, 3) < banKinhBan(5));
  assert.ok(nuaSauBan(5, 3) > nuaSauBan(5));
  huu(...viTriKhay(5, 2, NaN), ...viTriKhay(5, 2, 0), banKinhBan(NaN, NaN), nuaSauBan(NaN, 0));
});

test('mẫu trong khay: không trùng chỗ, tối đa MAU_TOI_DA_KHAY', () => {
  for (let m = 1; m <= MAU_TOI_DA_KHAY; m++) {
    const ds = Array.from({ length: m }, (_, j) => viTriMauTrongKhay(m, j).join(','));
    assert.equal(new Set(ds).size, m);
  }
  huu(...viTriMauTrongKhay(9, 9), ...viTriMauTrongKhay(NaN, NaN));
});

test('đường cung: đúng hai đầu, đỉnh cao hơn hai đầu, không NaN', () => {
  const a = [0, 1, 0], b = [2, 0.2, 1];
  assert.deepEqual(diemCung(a, b, 0.5, 0), [0, 1, 0]);
  const c = diemCung(a, b, 0.5, 1);
  gan(c[0], 2); gan(c[1], 0.2); gan(c[2], 1);
  assert.ok(diemCung(a, b, 0.5, 0.4)[1] > 1 + (0.2 - 1) * emRa(0.4) + 0.4); // nhấc cao hơn đường thẳng
  huu(...diemCung([NaN, 0, 0], b, Infinity, NaN));
});

test('nhún và xung sáng về 0 ở cuối (vật về đúng chỗ)', () => {
  gan(nhun(0), 0); gan(nhun(1), 0); gan(nhun(2), 0);
  assert.ok(nhun(0.2) < 0);
  gan(xungSang(0), 0); gan(xungSang(1), 0); gan(xungSang(0.15), 1);
  huu(nhun(NaN), xungSang(NaN));
});

test('góc gần nhất và trộn quỹ đạo: không quay vòng dài', () => {
  gan(gocGanNhat(3, -3), 3 + (2 * Math.PI - 6));
  gan(gocGanNhat(0, 0.5), 0.5);
  const a = { nhin: [0, 0, 0] as [number, number, number], ngang: 3, cao: 0.5, cach: 3 };
  const b = { nhin: [1, 0, 1] as [number, number, number], ngang: -3, cao: 0.7, cach: 4 };
  const o = saoQuyDao(a);
  tronQuyDao(a, b, 1, o);
  gan(o.nhin[0], 1); gan(o.cach, 4); gan(Math.cos(o.ngang), Math.cos(-3), 1e-9);
  assert.ok(Math.abs(o.ngang - 3) < 0.3);
  tronQuyDao(a, b, NaN, o);
  huu(o.ngang, o.cao, o.cach, ...o.nhin);
});

test('lệch theo con trỏ: giới hạn nhỏ, kẹp ngoài khung', () => {
  const [x, y] = lechTheoTro(5, -5);
  gan(x, 0.22); gan(y, 0.1);
  huu(...lechTheoTro(NaN, Infinity));
});

test('trạm: các trạm cách đều trên vòng, máy quay ở phía ngoài, bay 500–700 ms', () => {
  const ds = Array.from({ length: 6 }, (_, i) => viTriTram(6, i));
  const r = ds.map(([x, z]) => Math.hypot(x, z));
  for (const x of r) gan(x, r[0]!);
  assert.ok(ds[0]![1] > 0);
  for (let i = 0; i < 6; i++) {
    const q = quyDaoTram(6, i);
    gan(Math.atan2(Math.sin(q.ngang), Math.cos(q.ngang)), Math.atan2(ds[i]![0], ds[i]![1]), 1e-9);
  }
  assert.equal(msBayTram(6, 0, 1), Math.round(500 + 200 / 3));
  assert.equal(msBayTram(6, 0, 3), 700);
  assert.equal(msBayTram(6, 2, 2), 500);
  for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) { const ms = msBayTram(6, a, b); assert.ok(ms >= 500 && ms <= 700); }
});

test('hạt trên dây: một hạt ở giữa đáy võng, chuỗi đối xứng', () => {
  const [x, y] = viTriHat(1, 0, 9, 1.6, 0.2);
  gan(x, 0); gan(y, -0.2);
  const a = viTriHat(4, 0, 9), b = viTriHat(4, 3, 9);
  gan(a[0], -b[0]); gan(a[1], b[1]);
  huu(...viTriHat(NaN, NaN, NaN));
});

test('đồng hồ: trễ, xong thì xoá, thay khoá gọi f(1) cái cũ', () => {
  const dh = taoDongHo();
  const ghi: number[] = [];
  dh.them('a', 100, (p) => ghi.push(p), 50);
  assert.equal(dh.buoc(0), true);
  assert.equal(ghi.at(-1), 0);
  dh.buoc(100);
  gan(ghi.at(-1)!, 0.5);
  assert.equal(dh.buoc(200), false);
  assert.equal(ghi.at(-1), 1);
  assert.equal(dh.so, 0);
  const cu: number[] = [];
  dh.them('b', 100, (p) => cu.push(p));
  dh.buoc(0);
  dh.them('b', 100, () => {});
  assert.equal(cu.at(-1), 1);
  dh.xongHet();
  assert.equal(dh.so, 0);
  assert.equal(dh.buoc(NaN), false);
});

test('cự ly vừa hộp: khung rộng không lùi theo chiều rộng, khung hẹp lùi xa hơn', async () => {
  const { cachVuaHop } = await import('./ban-thuan.ts');
  const rong = cachVuaHop(3, 0.8, 30, 3), hep = cachVuaHop(3, 0.8, 30, 1);
  assert.ok(hep > rong);
  const fv = Math.PI / 6;
  gan(cachVuaHop(0, 1, 30, 3, 1), 1 / Math.tan(fv / 2), 1e-9);
  huu(cachVuaHop(NaN, Infinity, NaN, NaN));
  assert.ok(cachVuaHop(0, 0, 30, 1) >= 0.5);
});

test('cachVuaDiem: mọi điểm chiếu vào trong khung ở mọi góc ngang cho trước, điểm gần máy đòi lùi xa hơn', async () => {
  const { cachVuaDiem } = await import('./ban-thuan.ts');
  const { viTriMay } = await import('./thuan.ts');
  const diem: [number, number, number][] = [[-3.7, 0, -0.4], [3.7, 0.4, -0.4], [-3.7, 0.1, 0.8], [3.7, 0, 0.8], [0, 0.4, -0.6]];
  const nhin: [number, number, number] = [0, 0.05, -0.15];
  const cao = 0.74, fov = 30, tiLe = 800 / 272, le = 0.94;
  const ngangs = [-0.22, 0, 0.22];
  const c = cachVuaDiem(diem, nhin, cao, ngangs, fov, tiLe, le);
  const tv = Math.tan((fov * Math.PI) / 360);
  for (const ng of ngangs) {
    const m = viTriMay({ nhin, ngang: ng, cao, cach: c });
    const f = [nhin[0] - m[0], nhin[1] - m[1], nhin[2] - m[2]];
    const n = Math.hypot(...f); const fw = f.map((x) => x / n);
    const r = [Math.cos(ng), 0, -Math.sin(ng)];
    const u = [r[1]! * fw[2]! - r[2]! * fw[1]!, r[2]! * fw[0]! - r[0]! * fw[2]!, r[0]! * fw[1]! - r[1]! * fw[0]!];
    for (const p of diem) {
      const d = [p[0] - m[0], p[1] - m[1], p[2] - m[2]];
      const dot = (a: number[]) => a[0]! * d[0]! + a[1]! * d[1]! + a[2]! * d[2]!;
      const sau = dot(fw);
      assert.ok(sau > 0);
      assert.ok(Math.abs(dot(r) / sau) <= tv * tiLe * le + 1e-9, 'tràn ngang');
      assert.ok(Math.abs(dot(u) / sau) <= tv * le + 1e-9, 'tràn dọc');
    }
  }
  // Có lệch ngang thì phải lùi xa hơn khi chỉ nhìn thẳng.
  assert.ok(c > cachVuaDiem(diem, nhin, cao, [0], fov, tiLe, le));
  huu(cachVuaDiem([[NaN, Infinity, 0]], [NaN, 0, 0], NaN, [NaN], NaN, NaN, NaN));
  assert.ok(cachVuaDiem([], [0, 0, 0], 0.7, [], 30, 2) >= 0.5);
});
