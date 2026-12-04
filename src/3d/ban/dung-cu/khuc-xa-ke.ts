// Khúc xạ kế (P3, V15): hộp nhựa đen bo cạnh trên đế cao su, tấm thép có bán trụ thuỷ tinh ở giữa (mặt phẳng
// trên cùng ở MAT_LANG_KINH, đá úp lên đây), giọt dầu tiếp xúc, nắp bản lề lật ra sau, thị kính chếch 35° ở bên
// phải, đèn LED 589 nm rời bên trái chiếu vào cửa sau, lọ dung dịch nâu. Đèn natri bật sẵn (datDen('natri')).
// Draw call: thân + nắp + đèn rời (nhựa) 1, thép 1, bán trụ 1, giọt 1, kính đèn 1, cao su 1, lọ 1, bóng 1 = 8.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { tween } from '../../nen/hoat-canh';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Độ cao mặt lăng kính (toạ độ cục bộ của dụng cụ, tỉ lệ 1). Mốc của V14: máy quay, từ chối dùng số này. */
export const MAT_LANG_KINH = 0.66;

const MAU_DEN = { natri: new THREE.Color('#ffb52e'), trang: new THREE.Color('#fff4e6') } as const;

export type KhucXaKe3D = DungCu3D & {
  matLangKinh: number;
  datDen(d: 'natri' | 'trang'): void;
  /** Khoảnh khắc 'cham': giọt dầu loang ra dưới mặt đá (≤ 350 ms; giảm chuyển động: tức thì). */
  cham(): void;
  /** Vật liệu kính đèn natri (vòng vẽ của lớp ghép đổi độ sáng theo chế độ). */
  vlDenNatri: THREE.MeshStandardMaterial;
};

export function dungKhucXaKe(nc: NguCanh, vl: VatLieuChung): KhucXaKe3D {
  const r = taoVatLieuRieng(vl);
  const nhua = r.nhuaDen;
  const thepSang = r.thepSang;
  const caoSu = r.caoSu;
  const g = new THREE.Group();

  // Thân, nắp bản lề, hộp đèn rời: cùng nhựa đen.
  const nap = new RoundedBoxGeometry(0.78, 0.04, 0.58, 2, 0.015);
  nap.translate(0, 0, -0.29); // bản lề ở mép sau
  const than = luoi(gop([
    dat(new RoundedBoxGeometry(2.0, 0.5, 1.2, 3, 0.08), [0, 0.28, 0]),
    dat(nap, [0, MAT_LANG_KINH + 0.005, -0.3], [-1.15, 0, 0]),
    dat(new RoundedBoxGeometry(0.3, 0.36, 0.3, 2, 0.05), [-1.4, 0.18, 0]), // đèn LED rời
    dat(new THREE.CylinderGeometry(0.12, 0.14, 0.62, 24), [1.18, 0.66, 0.16], [0, 0, -0.96]), // ống thị kính
  ]), nhua, 'than');

  // Thép sáng: tấm mặt trên, vành thị kính, núm thang.
  const thep = luoi(gop([
    dat(new RoundedBoxGeometry(0.9, 0.06, 0.72, 2, 0.02), [0, 0.55, 0]),
    dat(new THREE.CylinderGeometry(0.145, 0.145, 0.06, 24), [1.38, 0.8, 0.16], [0, 0, -0.96]),
    dat(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20), [0.7, 0.3, 0.62], [Math.PI / 2, 0, 0]),
  ]), thepSang, 'thep');

  // Bán trụ thuỷ tinh (N-LaSF): nửa trụ nằm dọc trục z, mặt phẳng ngửa lên ở MAT_LANG_KINH.
  const trU = new THREE.CylinderGeometry(0.16, 0.16, 0.5, 32, 1, false, -Math.PI / 2, Math.PI);
  trU.rotateX(Math.PI / 2);
  const matPhang = new THREE.PlaneGeometry(0.32, 0.5);
  matPhang.rotateX(-Math.PI / 2);
  const langKinh = luoi(dat(gop([trU, matPhang]), [0, MAT_LANG_KINH, 0]), new THREE.MeshPhysicalMaterial({
    color: '#e3f1fb', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.55, ior: 1.88,
    envMapIntensity: 2.6, clearcoat: 1, clearcoatRoughness: 0.04, depthWrite: false,
  }), 'langKinh');

  // Giọt dầu tiếp xúc (n ≈ 1,79): đĩa mỏng trên mặt lăng kính, loang khi đá chạm.
  const vlGiot = new THREE.MeshPhysicalMaterial({
    color: '#fff3c4', roughness: 0, transparent: true, opacity: 0.5, envMapIntensity: 2.4, clearcoat: 1, depthWrite: false,
  });
  const giot = luoi(new THREE.CircleGeometry(0.075, 28), vlGiot, 'giot');
  giot.rotation.x = -Math.PI / 2;
  giot.position.y = MAT_LANG_KINH + 0.002;

  // Kính đèn LED 589 nm, hướng vào cửa sau của thân.
  const denNatri = new THREE.MeshStandardMaterial({ color: '#2b2010', emissive: MAU_DEN.natri, emissiveIntensity: 2.2 });
  const kinhDen = luoi(new THREE.CircleGeometry(0.1, 24), denNatri, 'denNatri');
  kinhDen.rotation.y = Math.PI / 2;
  kinhDen.position.set(-1.245, 0.22, 0);
  kinhDen.userData.boQuaSang = true; // màu đèn do datDen, độ sáng do lớp ghép

  // Cao su: chân đế, chén mắt thị kính, nắp lọ.
  const chan: THREE.BufferGeometry[] = [];
  for (const [x, z] of [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]]) chan.push(dat(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), [x, 0.015, z]));
  const caoSuM = luoi(gop([
    ...chan,
    dat(new THREE.CylinderGeometry(0.16, 0.13, 0.12, 24), [1.47, 0.86, 0.16], [0, 0, -0.96]),
    dat(new THREE.CylinderGeometry(0.045, 0.05, 0.08, 16), [-0.68, 0.84, 0.36]),
  ]), caoSu, 'caoSu');

  // Lọ dung dịch tiếp xúc: thuỷ tinh nâu sẫm.
  const lo = luoi(dat(new THREE.LatheGeometry([
    new THREE.Vector2(0, 0), new THREE.Vector2(0.075, 0), new THREE.Vector2(0.085, 0.02), new THREE.Vector2(0.085, 0.2),
    new THREE.Vector2(0.06, 0.25), new THREE.Vector2(0.045, 0.27), new THREE.Vector2(0.045, 0.3),
  ], 20), [-0.68, 0.53, 0.36]), new THREE.MeshPhysicalMaterial({
    color: '#4a2a12', roughness: 0.12, metalness: 0, clearcoat: 0.8, envMapIntensity: 1.6,
  }), 'lo');

  g.add(than, thep, langKinh, giot, kinhDen, caoSuM, lo, bongDuoi(nc, 3.0, 1.5, 'chu-nhat', 0.55));
  bong(g);
  khongBong(giot, langKinh, kinhDen);

  let den: 'natri' | 'trang' = 'natri';
  let loang: { huy(): void } | null = null;
  const datGiot = (s: number) => { giot.scale.set(s, s, 1); vlGiot.opacity = 0.5 - (s - 1) * 0.25; nc.yeuCauVe(); };

  const dc = goiDungCu(nc, 'khuc-xa-ke', g, {
    boPhan: { langKinh, giot, nap: than, thiKinh: caoSuM, denNatri: kinhDen, lo },
    khiDoi(t) {
      if (t !== 'dang-dung') { loang?.huy(); loang = null; datGiot(1); }
    },
    huy() { loang?.huy(); },
  });
  return {
    ...dc,
    matLangKinh: MAT_LANG_KINH,
    vlDenNatri: denNatri,
    datDen(d) {
      if (d === den) return;
      den = d;
      denNatri.emissive.copy(MAU_DEN[d]);
      nc.yeuCauVe();
    },
    cham() {
      loang?.huy();
      datGiot(1);
      loang = tween(nc, 320, (p) => datGiot(1 + 0.75 * p));
    },
  };
}
