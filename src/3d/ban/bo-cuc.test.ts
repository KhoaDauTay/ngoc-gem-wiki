// Thử bố cục máy quay và tư thế dụng cụ (A8): node --experimental-strip-types --test src/3d/ban/bo-cuc.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  GHE_MAT, KHE_LS, LUP_MO, TI_LE_PHAN_CUC, VI_TRI_CAMERA, pQuaKinh, tuTheKinhChan, tuTheLuongSac,
} from './bo-cuc.ts';

// Khớp dung-cu/phan-cuc.ts (MAT_DIA_PC, TAM_TREN_PC, vành vân tấm trên 0,8) và brilliant da/hinh.ts (đỉnh 0,3255,
// đáy 0,893, bán kính gờ 1). Chép số vì phan-cuc.ts không nạp được trong node (import không đuôi .ts).
const MAT_DIA = 0.47, TAM_TREN = 1.9, VANH_VAN = 0.8;
const DINH = 0.3255, DAY = 0.893;

test('kính phân cực: thấy cả đá lẫn trường tối, mọi tia tới đá đi qua tấm phân tích, không qua vành vân', () => {
  const [x, y, z, fov] = VI_TRI_CAMERA['phan-cuc'];
  const s = TI_LE_PHAN_CUC;
  const cy = MAT_DIA + 0.01 + DAY * s; // may-quay.ts tinhDich: đáy đá đặt trên mặt đĩa
  const may = new THREE.Vector3(x, y, z);
  const diem: [number, number, number][] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    diem.push([Math.cos(a) * s, cy, Math.sin(a) * s]); // gờ
    diem.push([Math.cos(a) * s * 0.57, cy + DINH * s, Math.sin(a) * s * 0.57]); // mép mặt bàn
  }
  diem.push([0, cy - DAY * s, 0]); // chóp đáy
  for (const p of diem) {
    const t = (TAM_TREN - may.y) / (p[1] - may.y);
    const r = Math.hypot(may.x + t * (p[0] - may.x), may.z + t * (p[2] - may.z));
    assert.ok(r < VANH_VAN, `tia tới (${p.map((v) => v.toFixed(2))}) cắt tấm trên ở r = ${r.toFixed(3)}`);
  }
  // Đá chiếm 25–45% chiều cao khung: đủ thấy giác và trường tối quanh đá (bản V15 ≈ 60%: một mảng phẳng).
  const kc = may.distanceTo(new THREE.Vector3(0, cy, 0));
  const phan = (2 * s) / (2 * kc * Math.tan((fov * Math.PI) / 360));
  assert.ok(phan > 0.25 && phan < 0.45, `đá chiếm ${(phan * 100).toFixed(0)}% chiều cao khung`);
  // Nhìn chếch (thấy mặt vương miện), không nhìn thẳng từ trên.
  const nghieng = (Math.atan2(may.z, may.y - cy) * 180) / Math.PI;
  assert.ok(nghieng > 15 && nghieng < 30, `chếch ${nghieng.toFixed(1)}°`);
});

test('kính lưỡng sắc áp sát: lỗ vào cách mặt đá đúng KHE_LS, trục ống qua tâm đá', () => {
  for (const [tamY, tiLe, r] of [[0.85, 0.62, 0.65], [1.6, 0.62, 0.68], [0.85, 0.62, 0.8]] as const) {
    const tam = new THREE.Vector3(0, tamY, 0);
    const p = tuTheLuongSac(tam, tiLe, r, { x: 0, y: 0, z: 0, s: 1, ry: 0 });
    // Lỗ vào ở (−0,6; 0,1; 0) trong hệ mô hình (dung-cu/luong-sac.ts DAU_VAO_LS, trục ống cao 0,1).
    const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.ry, 0)), new THREE.Vector3(1, 1, 1));
    const loVao = new THREE.Vector3(-0.6, 0.1, 0).applyMatrix4(m);
    const duoiTruc = new THREE.Vector3(-5, 0.1, 0).applyMatrix4(m); // điểm xa trên trục ống, phía đá
    const kcNgang = Math.hypot(loVao.x - tam.x, loVao.z - tam.z);
    assert.ok(Math.abs(kcNgang - (r + KHE_LS)) < 1e-9, `lỗ vào cách tâm ${kcNgang}`);
    // Trục nằm ngang, đi qua đúng trục đứng của đá.
    assert.ok(Math.abs(loVao.y - duoiTruc.y) < 1e-9);
    const huong = duoiTruc.clone().sub(loVao).normalize();
    const tuTam = new THREE.Vector3(tam.x - loVao.x, 0, tam.z - loVao.z).normalize();
    assert.ok(huong.dot(tuTam) > 0.9999, 'ống hướng vào tâm đá');
    assert.ok(loVao.y < tam.y && loVao.y > tam.y - 0.62 * DAY, 'trục ngang thân đá (giữa mặt bàn và chóp đáy)');
  }
});

test('kính lúp chắn đường: tâm kính nằm trên quãng máy quay, mặt kính vuông góc với quãng', () => {
  const tu = new THREE.Vector3(0, 2.5, 5.6), toi = new THREE.Vector3(0, 2.35, 2.2);
  for (const s of [1, 0.8]) {
    const pos = new THREE.Vector3(), q = new THREE.Quaternion();
    tuTheKinhChan(tu, toi, s, pos, q);
    const tam = new THREE.Vector3(...LUP_MO.tamKinh).multiplyScalar(s).applyQuaternion(q).add(pos);
    const mong = tu.clone().lerp(toi, LUP_MO.phanQuang);
    assert.ok(tam.distanceTo(mong) < 1e-9, `tâm kính lệch ${tam.distanceTo(mong)}`);
    const n = new THREE.Vector3(0, -Math.sin(LUP_MO.nghieng), Math.cos(LUP_MO.nghieng)).applyQuaternion(q);
    const duong = tu.clone().sub(toi).normalize();
    assert.ok(n.dot(duong) > 0.9999, 'pháp tuyến mặt kính dọc quãng đi');
  }
  // easeOutCubic(pQua) = phanQuang: máy quay qua mặt kính đúng lúc báo 'qua-kinh'.
  const p = pQuaKinh();
  assert.ok(Math.abs(1 - (1 - p) ** 3 - LUP_MO.phanQuang) < 1e-12);
  // Kính bay xong trước khi máy quay qua.
  assert.ok(LUP_MO.msBay < LUP_MO.treMay + p * 450);
});

test('ghé mắt khúc xạ kế: mắt sau chén mắt trên trục ống, nhìn vào trong ống', () => {
  const tx = -Math.sin(GHE_MAT.gocOng), ty = Math.cos(GHE_MAT.gocOng);
  const chen = new THREE.Vector3(...GHE_MAT.chenMat);
  const mat = chen.clone().add(new THREE.Vector3(tx, ty, 0).multiplyScalar(GHE_MAT.lui));
  assert.ok(mat.y > chen.y && mat.x > chen.x, 'mắt ở phía trên-phải chén mắt (ống chếch lên phải)');
  // Chén bán kính 0,16 phủ kín khung (nửa góc nhìn < góc chén chắn).
  assert.ok(Math.atan(0.16 / GHE_MAT.lui) > (GHE_MAT.fov * Math.PI) / 360);
});
