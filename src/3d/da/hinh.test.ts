// Thử hình khối và khúc xạ giả: node --experimental-strip-types --test src/3d/da/hinh.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { cabochon, giacBac, giacBrilliant, khoi, khoiDa, khoiTho, TI_LE_BRILLIANT } from './hinh.ts';
import { duongTiaKxg, matPhangLoi, KXG_TOI_DA } from './khuc-xa-gia.ts';

const doTheo = (r: number) => (r * 180) / Math.PI;

test('brilliant: 57 giác + 16 mặt gờ, đúng góc vương miện, đáy, mặt bàn, gờ', () => {
  const mp = matPhangLoi(giacBrilliant());
  assert.ok(mp, 'brilliant phải lồi');
  assert.equal(mp.soDay, 24, '8 giác đáy chính + 16 giác gờ dưới');
  assert.equal(mp.soGo, 16, 'gờ 16 mặt đứng');
  assert.equal(mp.soTong - mp.soDay - mp.soGo, 33, 'mặt bàn + 8 sao + 8 bezel + 16 gờ trên');
  assert.equal(mp.soTong - mp.soGo, 57);
  const mat = Array.from({ length: mp.soTong }, (_, i) => new THREE.Vector4(...mp.mat.slice(i * 4, i * 4 + 4)));
  const nghieng = (v: THREE.Vector4) => doTheo(Math.acos(Math.min(1, Math.abs(v.y))));
  const phuongVi = (v: THREE.Vector4) => ((doTheo(Math.atan2(v.z, v.x)) % 45) + 45) % 45;
  // Đáy chính: phương vị trùng góc mặt bàn (bội 45°), nghiêng đúng 40,8°.
  const dayChinh = mat.filter((v) => v.y < -0.1 && Math.min(phuongVi(v), 45 - phuongVi(v)) < 0.5);
  assert.equal(dayChinh.length, 8);
  for (const v of dayChinh) assert.ok(Math.abs(nghieng(v) - TI_LE_BRILLIANT.day) < 0.05, `đáy ${nghieng(v)}`);
  // Bezel: cùng phương vị, nghiêng 34,5°.
  const bezel = mat.filter((v) => v.y > 0.1 && v.y < 0.99 && Math.min(phuongVi(v), 45 - phuongVi(v)) < 0.5);
  assert.equal(bezel.length, 8);
  for (const v of bezel) assert.ok(Math.abs(nghieng(v) - TI_LE_BRILLIANT.vuongMien) < 0.05, `bezel ${nghieng(v)}`);
  // Mặt bàn ngang.
  assert.equal(mat.filter((v) => v.y > 0.999).length, 1);
  const k = khoiDa({ mau: '#ffffff', kieu: 'tron' as const, tho: false, ior: null, tanSac: null }, () => 0.5);
  const yBan = TI_LE_BRILLIANT.go + (1 - TI_LE_BRILLIANT.ban) * Math.tan((34.5 * Math.PI) / 180);
  assert.ok(Math.abs(k.dinh - yBan) < 1e-4);
  assert.ok(Math.abs(k.day - (0.03 + Math.tan((40.8 * Math.PI) / 180))) < 1e-4);
  // Bán kính gờ 1 (mũi nhíp, đĩa phân cực tính theo bán kính 1).
  k.hinh.computeBoundingBox();
  assert.ok(Math.abs(k.hinh.boundingBox!.max.x - 1) < 1e-6);
});

test('mốc đỉnh/đáy gần V15 (bao thể, nhẫn, nhíp không lệch)', () => {
  const k = khoiDa({ mau: '#ffffff', kieu: 'tron' as const, tho: false, ior: null, tanSac: null }, () => 0.5);
  assert.ok(k.dinh > 0.28 && k.dinh < 0.36, `đỉnh ${k.dinh}`); // chấu che phủ mép mặt bàn ở 0,36
  assert.ok(k.dinh > 0.17 + 0.05, 'chấu lộ (đỉnh 0,17) thấp hơn mặt bàn');
  assert.ok(k.day > 0.8 && k.day < 0.95, `đáy ${k.day}`);
});

/** Đếm số lần mỗi cạnh được dùng sau khi gộp đỉnh trùng vị trí. Kín nước = mọi cạnh đúng 2 tam giác. */
function canhHo(h: THREE.BufferGeometry): number {
  const pos = h.getAttribute('position');
  const idx = h.getIndex();
  const ma = new Map<string, number>();
  const id = (i: number) => {
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    if (!ma.has(k)) ma.set(k, ma.size);
    return ma.get(k)!;
  };
  const dem = new Map<string, number>();
  const n = idx ? idx.count : pos.count;
  for (let t = 0; t < n; t += 3) {
    const v = [0, 1, 2].map((j) => id(idx ? idx.getX(t + j) : t + j));
    if (v[0] === v[1] || v[1] === v[2] || v[0] === v[2]) continue; // tam giác suy biến ở cực
    for (let j = 0; j < 3; j++) {
      const a = v[j], b = v[(j + 1) % 3];
      const k = a < b ? `${a}-${b}` : `${b}-${a}`;
      dem.set(k, (dem.get(k) ?? 0) + 1);
    }
  }
  let ho = 0;
  for (const c of dem.values()) if (c !== 2) ho++;
  return ho;
}

test('cabochon kín (xoay 360° không lộ lỗ), đáy phẳng quay xuống, giữ mốc cao 0,55 đáy 0', () => {
  for (const kieu of ['cabochon', 'mat-meo', 'sao', 'opal', 'anh-trang', 'cabochon-van']) {
    const { hinh, mai } = khoi(kieu);
    assert.ok(mai);
    assert.equal(canhHo(hinh), 0, `${kieu} hở`);
    hinh.computeBoundingBox();
    assert.ok(Math.abs(hinh.boundingBox!.min.y) < 1e-6);
    assert.ok(Math.abs(hinh.boundingBox!.max.y - 0.55) < 1e-6);
    // Pháp tuyến đáy hướng xuống.
    const pos = hinh.getAttribute('position'), nor = hinh.getAttribute('normal');
    let day = 0;
    for (let i = 0; i < pos.count; i++) if (Math.abs(pos.getY(i)) < 1e-6 && nor.getY(i) < -0.99) day++;
    assert.ok(day > 60, `${kieu}: đáy phẳng`);
    // Vòm và gờ: pháp tuyến quay ra ngoài (cùng phía với vị trí so với trục đứng, hoặc lên trên ở đỉnh).
    for (let i = 0; i < pos.count; i++) {
      if (pos.getY(i) < 1e-6) continue;
      const ra = pos.getX(i) * nor.getX(i) + pos.getZ(i) * nor.getZ(i) + nor.getY(i) * 0.5;
      assert.ok(ra > 0, `${kieu}: pháp tuyến quay vào trong ở đỉnh ${i}`);
    }
  }
  assert.equal(canhHo(cabochon(0.8)), 0);
});

test('khúc xạ giả: khối lồi có mặt phẳng, khối thô và cabochon dùng kiểu chung', () => {
  assert.ok(matPhangLoi(giacBac()));
  const tron = khoi('kieu-khac').hinh; // giác tròn 16 cạnh của Kho
  const mpT = matPhangLoi(tron);
  assert.ok(mpT && mpT.soTong <= KXG_TOI_DA);
  let s = 3;
  assert.equal(matPhangLoi(khoiTho(() => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32))), null);
  assert.equal(matPhangLoi(cabochon()), null);
});

/**
 * Bắn tia từ máy quay qua lưới điểm ảnh tới khối lồi (cùng đường tia với shader). "Tắt sáng": ánh sáng quay lên
 * (ló mặt trên) dưới 30%. "Cửa sổ": phần ánh sáng lọt xuống dưới đáy ở vùng giữa (bán kính < 0,3).
 */
function tatSang(ior: number, may: THREE.Vector3) {
  const mp = matPhangLoi(giacBrilliant())!;
  const n = new THREE.Vector3(), nVao = new THREE.Vector3();
  let tong = 0, tat = 0, giua = 0, giuaXuyen = 0;
  for (let x = -0.95; x <= 0.95; x += 0.025) {
    for (let z = -0.95; z <= 0.95; z += 0.025) {
      const d0 = new THREE.Vector3(x, 0.2, z).sub(may).normalize();
      let tVao = -1e9, tRa = 1e9;
      for (let j = 0; j < mp.soTong; j++) {
        n.set(mp.mat[j * 4], mp.mat[j * 4 + 1], mp.mat[j * 4 + 2]);
        const dn = n.dot(d0);
        const t = (mp.mat[j * 4 + 3] - n.dot(may)) / dn;
        if (dn < 0 && t > tVao) { tVao = t; nVao.copy(n); } else if (dn > 0) tRa = Math.min(tRa, t);
      }
      if (tVao > tRa || nVao.y < 0.1) continue;
      const p = may.clone().addScaledVector(d0, tVao);
      const lo = duongTiaKxg(mp, ior, p, d0, nVao, 3);
      const len = lo.filter((l) => l.huong.y > 0.2).reduce((a, b) => a + b.nangLuong, 0);
      const xuong = lo.filter((l) => l.huong.y < -0.2).reduce((a, b) => a + b.nangLuong, 0);
      tong++;
      if (len < 0.3) tat++;
      if (Math.hypot(p.x, p.z) < 0.3) { giua++; giuaXuyen += xuong; }
    }
  }
  return { tat: tat / tong, cuaSo: giuaXuyen / giua };
}

test('đo riêng 3.2: kim cương và thạch anh khác nhau ≥ 10 điểm % tắt sáng; thạch anh có cửa sổ ở giữa', () => {
  // Nhìn thẳng từ trên và nghiêng ~31° (góc toàn bàn).
  for (const may of [new THREE.Vector3(0, 6, 0.01), new THREE.Vector3(0, 5, 3)]) {
    const kc = tatSang(2.417, may);
    const ta = tatSang(1.544, may);
    assert.ok(Math.abs(kc.tat - ta.tat) >= 0.1, `tắt sáng: kim cương ${kc.tat.toFixed(3)}, thạch anh ${ta.tat.toFixed(3)}`);
    assert.ok(ta.cuaSo > kc.cuaSo + 0.3, `cửa sổ: thạch anh ${ta.cuaSo.toFixed(3)}, kim cương ${kc.cuaSo.toFixed(3)}`);
  }
});

test('nhân đôi cạnh đáy (quyết định 4): chỉ khi bài ghi nhân đôi và có số lưỡng chiết; tia thứ hai lệch thấy được', async () => {
  const { lechNhanDoiBvh } = await import('./khuc-xa-gia.ts');
  assert.equal(lechNhanDoiBvh({}), 0);
  assert.equal(lechNhanDoiBvh({ luongChiet: 0.059 }), 0, 'có số mà bài không ghi nhân đôi: không vẽ');
  assert.equal(lechNhanDoiBvh({ nhanDoi: true, luongChiet: null }), 0, 'không có số: không bịa');
  assert.equal(lechNhanDoiBvh({ nhanDoi: true, luongChiet: 0 }), 0);
  const z = lechNhanDoiBvh({ nhanDoi: true, luongChiet: 0.059 });
  assert.ok(Math.abs(z - 0.059 * 1.5) < 1e-12);
  // Zircon (1,925 / +Δ) nhìn thẳng qua mặt bàn lệch tâm: tia ló của hai chiết suất lệch nhau rõ (> 1°), cùng một tia
  // không nhân đôi thì trùng.
  const mp = matPhangLoi(giacBrilliant())!;
  const p = new THREE.Vector3(0.2, 0.6, 0.1), d = new THREE.Vector3(0.05, -1, 0.02).normalize(), n = new THREE.Vector3(0, 1, 0);
  const k = khoiDa({ mau: '#ffffff', kieu: 'tron' as const, tho: false, ior: null, tanSac: null }, () => 0.5);
  p.y = k.dinh;
  const a = duongTiaKxg(mp, 1.925, p, d, n, 3)[0]!, b = duongTiaKxg(mp, 1.925 + z, p, d, n, 3)[0]!;
  const goc = doTheo(a.huong.angleTo(b.huong));
  assert.ok(goc > 1, `lệch ${goc.toFixed(2)}°`);
  const c = duongTiaKxg(mp, 1.925, p, d, n, 3)[0]!;
  assert.ok(a.huong.angleTo(c.huong) < 1e-9);
});
