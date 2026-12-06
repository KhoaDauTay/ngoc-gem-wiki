// Kính lúp 10× triplet gấp (P3, V15): vỏ nhôm anod đen nằm trên bàn, vành crôm mở nghiêng quanh chốt,
// thấu kính ba lớp thấy được ở mép (mép ánh lục). Hiện ở góc toàn bàn; khi dùng ('dang-dung') máy quay nhìn qua
// kính nên mô hình ẩn (hitbox vẫn giữ). 5 draw call: vỏ, crôm, thấu kính, mép lục, bóng nướng.
// Hiệu ứng 3D (A4): thêm đèn bút nằm cạnh vỏ (thân gộp vào lưới vỏ, đầu đèn gộp vào lưới crôm: không thêm draw call).
// Đèn bút là nguồn sáng của trường tối / trường sáng khi soi; hướng chiếu trong hệ máy quay ở HUONG_DEN_BUT
// (da/lop-bao-the.ts), bao thể đọc trực tiếp (bao-the.ts datTruong).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi } from './chung';

/** Tâm thân đèn bút trong hệ của kính lúp (nằm trên bàn, sát cạnh sau vỏ). */
const DEN_BUT_TAM: [number, number, number] = [-0.04, 0.022, -0.2];

export function dungKinhLup(nc: NguCanh, vl: VatLieuChung): DungCu3D {
  void vl; // mọi vật liệu là của riêng kính lúp
  const anod = new THREE.MeshStandardMaterial({ color: '#17181b', metalness: 0.6, roughness: 0.38 });
  const crom = new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.08 });
  const kinh = new THREE.MeshPhysicalMaterial({
    color: '#f4fbf8', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.28, ior: 1.52,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, depthWrite: false,
  });
  const mepLuc = new THREE.MeshStandardMaterial({ color: '#d8efe6', roughness: 0.15, transparent: true, opacity: 0.7 });

  const mo = new THREE.Group(); // phần nhìn thấy, ẩn khi máy quay nhìn qua kính
  // Vỏ: hai má gấp nằm chồng trên bàn, chốt ở đầu +x.
  const vo = luoi(gop([
    dat(new RoundedBoxGeometry(0.62, 0.05, 0.3, 2, 0.022), [0, 0.025, 0]),
    dat(new RoundedBoxGeometry(0.58, 0.04, 0.27, 2, 0.018), [-0.01, 0.07, 0]),
    // Thân đèn bút: ống nằm dọc cạnh sau vỏ, nút bấm nhỏ ở đuôi.
    dat(new THREE.CylinderGeometry(0.022, 0.022, 0.4, 20), DEN_BUT_TAM, [0, 0, Math.PI / 2]),
    dat(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12), [DEN_BUT_TAM[0] - 0.08, DEN_BUT_TAM[1] + 0.024, DEN_BUT_TAM[2]]),
  ]), anod, 'vo');
  // Vành thấu kính mở nghiêng ra phía trước, đứng trên chốt.
  const tam: [number, number, number] = [0.36, 0.2, 0.02];
  const nghieng: [number, number, number] = [-0.42, 0, 0];
  const cromG = luoi(gop([
    dat(new THREE.TorusGeometry(0.15, 0.028, 12, 48), tam, nghieng),
    dat(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 16), [0.31, 0.05, 0], [Math.PI / 2, 0, 0]), // chốt
    dat(new RoundedBoxGeometry(0.06, 0.16, 0.05, 2, 0.015), [0.34, 0.1, 0.0], [-0.42, 0, 0]), // tay đỡ vành
    // Đầu đèn bút: vòng crôm loe ra ở đầu −x (đầu chiếu), kẹp crôm dọc thân.
    dat(new THREE.CylinderGeometry(0.03, 0.023, 0.05, 20), [DEN_BUT_TAM[0] - 0.225, DEN_BUT_TAM[1], DEN_BUT_TAM[2]], [0, 0, Math.PI / 2]),
    dat(new THREE.BoxGeometry(0.12, 0.008, 0.012), [DEN_BUT_TAM[0] + 0.06, DEN_BUT_TAM[1] + 0.024, DEN_BUT_TAM[2]]),
  ]), crom, 'vanh');
  // Thấu kính triplet: ba đĩa sát nhau (thấy ba lớp ở mép).
  const lop = [-0.024, 0, 0.024].map((dz) => {
    const g = new THREE.CylinderGeometry(0.13, 0.13, 0.02, 40);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, dz);
    return dat(g, tam, nghieng);
  });
  const thauKinh = luoi(gop(lop), kinh, 'thauKinh');
  const mep = luoi(dat(new THREE.CylinderGeometry(0.133, 0.133, 0.066, 40, 1, true), tam, [nghieng[0] + Math.PI / 2, 0, 0]), mepLuc, 'mep');
  mo.add(vo, cromG, thauKinh, mep, bongDuoi(nc, 0.9, 0.5, 'chu-nhat', 0.5));
  bong(mo);
  khongBong(thauKinh, mep);

  const g = new THREE.Group();
  g.add(mo);
  const dc = goiDungCu(nc, 'kinh-lup', g, {
    boPhan: { vo, vanh: cromG, thauKinh },
    khiDoi(t) { mo.visible = t !== 'dang-dung'; nc.yeuCauVe(); },
  });
  return dc;
}
