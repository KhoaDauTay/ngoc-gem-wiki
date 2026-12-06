// Thử bố cục máy quay và tư thế dụng cụ (A8): node --experimental-strip-types --test src/3d/ban/bo-cuc.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  GHE_MAT, KHE_LS, LUP_FOV, LUP_LECH, LUP_MO, LUP_PHONG_MAX, RONG_CAN, TI_LE_PHAN_CUC, VI_TRI_CAMERA, fovLup, khopRong, pQuaKinh,
  tiLeLup, tuTheKinhChan, tuTheLuongSac,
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
  void fov;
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

/** Chiếu điểm thế giới bằng máy quay ở pos nhìn nhin; trả nửa bề rộng, nửa chiều cao (đơn vị chiều cao khung = 1). */
function nuaKhung(pos: THREE.Vector3, nhin: THREE.Vector3, fov: number, aspect: number, diem: THREE.Vector3[]) {
  const cam = new THREE.PerspectiveCamera(fov, aspect, 0.05, 60);
  cam.position.copy(pos);
  cam.lookAt(nhin);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
  const v = new THREE.Vector3();
  for (const p of diem) {
    v.copy(p).project(cam);
    x1 = Math.min(x1, v.x); x2 = Math.max(x2, v.x); y1 = Math.min(y1, v.y); y2 = Math.max(y2, v.y);
  }
  return { w: ((x2 - x1) / 2) * aspect, h: (y2 - y1) / 2, cx: ((x1 + x2) / 2) * aspect, cy: (y1 + y2) / 2 };
}

test('kính phân cực (#4): vành tấm trên 60–75% cạnh ngắn, đá 30–40%, ở 16:10, 4:3, điện thoại dọc', () => {
  const [x, y, z, fov] = VI_TRI_CAMERA['phan-cuc'];
  const s = TI_LE_PHAN_CUC;
  const cy = MAT_DIA + 0.01 + DAY * s;
  const nhin = new THREE.Vector3(0, cy, 0);
  const vanh: THREE.Vector3[] = [], da: THREE.Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    vanh.push(new THREE.Vector3(Math.cos(a), TAM_TREN, Math.sin(a)));
    da.push(new THREE.Vector3(Math.cos(a) * s, cy, Math.sin(a) * s));
    da.push(new THREE.Vector3(Math.cos(a) * s * 0.57, cy + DINH * s, Math.sin(a) * s * 0.57));
  }
  da.push(new THREE.Vector3(0, cy - DAY * s, 0));
  for (const aspect of [1280 / 800, 1024 / 768, 375 / 812]) {
    const pos = khopRong(new THREE.Vector3(x, y, z), nhin, fov, aspect, RONG_CAN['phan-cuc']);
    const ngan = Math.min(1, aspect);
    const v = nuaKhung(pos, nhin, fov, aspect, vanh), d = nuaKhung(pos, nhin, fov, aspect, da);
    const pv = Math.max(v.w, v.h) / ngan, pd = Math.max(d.w, d.h) / ngan;
    assert.ok(pv >= 0.6 && pv <= 0.75, `${aspect.toFixed(2)}: vành chiếm ${(pv * 100).toFixed(1)}% cạnh ngắn`);
    assert.ok(pd >= 0.3 && pd <= 0.4, `${aspect.toFixed(2)}: đá chiếm ${(pd * 100).toFixed(1)}% cạnh ngắn`);
  }
});

test('kính lúp (#16): phóng chỉ hẹp góc nhìn; ở 2,5× đá nằm trọn trong vòng thị kính (88% nửa cạnh ngắn)', () => {
  const nhin = new THREE.Vector3(0, 1.05, 0);
  const pos = nhin.clone().add(LUP_LECH);
  for (const r of [1, 1.25, 0.9]) {
    const s = tiLeLup(r);
    // Mẫu: cầu bán kính r·s quanh tâm (bao mọi hình cắt), lấy mẫu theo kinh tuyến/vĩ tuyến.
    const cau: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) for (let j = 1; j < 12; j++) {
      const a = (i / 24) * Math.PI * 2, b = (j / 12) * Math.PI;
      cau.push(new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)).multiplyScalar(r * s).add(nhin));
    }
    for (const aspect of [1280 / 800, 1, 375 / 812]) {
      const ngan = Math.min(1, aspect);
      let truoc = 0;
      for (const phong of [1, 1.6, LUP_PHONG_MAX]) {
        const k = nuaKhung(pos, nhin, fovLup(phong, aspect), aspect, cau);
        const p = Math.max(k.w, k.h) / ngan;
        assert.ok(p > truoc, 'phóng to thì đá lớn hơn');
        truoc = p;
        assert.ok(p < 0.88, `r ${r}, ${aspect.toFixed(2)}, ${phong}×: đá chiếm ${(p * 100).toFixed(1)}% nửa cạnh ngắn (vòng 88%)`);
      }
      // 2,5× gần chạm vòng (đá đủ to để soi), 1× vẫn thấy rõ đá.
      assert.ok(truoc > 0.75, `2,5× chỉ ${(truoc * 100).toFixed(0)}%`);
    }
  }
  // Phóng thật: tan(fov/2) tỉ lệ nghịch độ phóng.
  const t1 = Math.tan((fovLup(1, 1.6) * Math.PI) / 360), t25 = Math.tan((fovLup(2.5, 1.6) * Math.PI) / 360);
  assert.ok(Math.abs(t1 / t25 - 2.5) < 1e-9);
  assert.equal(fovLup(1, 1.6), LUP_FOV);
});
