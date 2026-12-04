// Kính lưỡng sắc calcite (P3, V15): ống nhôm anod đen dọc trục x, lỗ vào chữ nhật ở đầu -x (hướng vào đá),
// hai nhẫn crôm, thị kính bọc cao su khía ở đầu +x. Nằm nghỉ trên hai gối cao su nhỏ để không lăn.
// Draw call: ống 1, crôm 1, cao su 1, lỗ vào 1, bóng 1 = 5.
import * as THREE from 'three';
import type { DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Toạ độ x cục bộ của lỗ vào (đầu hướng vào đá). */
export const DAU_VAO_LS = -0.6;

export function dungLuongSac(nc: NguCanh, vl: VatLieuChung): DungCu3D {
  const r = taoVatLieuRieng(vl);
  const anod = new THREE.MeshStandardMaterial({ color: '#16171a', metalness: 0.65, roughness: 0.36 });
  const crom = new THREE.MeshStandardMaterial({ color: '#d6dade', metalness: 1, roughness: 0.1 });
  const g = new THREE.Group();
  // Thân Lathe dựng theo trục y rồi quay nằm theo trục x (đầu -x là lỗ vào).
  const P = (x: number, y: number) => new THREE.Vector2(x, y);
  const than = new THREE.LatheGeometry([
    P(0, -0.6), P(0.085, -0.6), P(0.092, -0.585), P(0.092, -0.5), P(0.1, -0.48), P(0.1, 0.5), P(0.094, 0.53), P(0, 0.53),
  ], 32);
  than.rotateZ(Math.PI / 2); // y → -x: đầu y = -0,6 thành x = +0,6, nên lật lại
  than.rotateY(Math.PI);
  const ong = luoi(dat(than, [0, 0.1, 0]), anod, 'ong');
  const nhan = (x: number, rr: number, dai: number) => dat(new THREE.CylinderGeometry(rr, rr, dai, 32), [x, 0.1, 0], [0, 0, Math.PI / 2]);
  const cromM = luoi(gop([nhan(-0.46, 0.106, 0.035), nhan(0.2, 0.106, 0.035), nhan(0.47, 0.104, 0.05)]), crom, 'crom');
  // Thị kính cao su khía + hai gối đỡ.
  const khia: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 4; i++) khia.push(nhan(0.56 + i * 0.035, 0.125, 0.026));
  const caoSu = luoi(gop([
    ...khia,
    dat(new THREE.CylinderGeometry(0.12, 0.11, 0.04, 24), [0.7, 0.1, 0], [0, 0, Math.PI / 2]),
    dat(new THREE.BoxGeometry(0.08, 0.02, 0.16), [-0.3, 0.01, 0]),
    dat(new THREE.BoxGeometry(0.08, 0.02, 0.16), [0.32, 0.01, 0]),
  ]), r.caoSu, 'caoSu');
  // Lỗ vào chữ nhật 2×4 mm (phóng như thân), ánh lam nhạt của calcite bên trong.
  const loVao = luoi(new THREE.PlaneGeometry(0.06, 0.11), new THREE.MeshStandardMaterial({ color: '#223', emissive: '#7fa2c4', emissiveIntensity: 0.4 }), 'loVao');
  loVao.rotation.y = -Math.PI / 2;
  loVao.position.set(DAU_VAO_LS - 0.002, 0.1, 0);
  g.add(ong, cromM, caoSu, loVao, bongDuoi(nc, 1.5, 0.4, 'chu-nhat', 0.5));
  bong(g);
  khongBong(loVao);
  return goiDungCu(nc, 'luong-sac', g, { boPhan: { thiKinh: caoSu, vatKinh: loVao, ong } });
}
