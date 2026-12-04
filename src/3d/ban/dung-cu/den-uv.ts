// Đèn UV cầm tay (P3, V15): thân nhựa xám bo cạnh, quai cao su, mặt dưới là cửa kính Wood tím gần đen, ống đèn
// nằm sau cửa (tím: sóng dài, lam: sóng ngắn). Mặt trước có công tắc gạt và nhãn "dài / ngắn" (nhãn chỉ hiện khi dùng).
// Gốc toạ độ ở tâm thân (như V14) để tư thế nghỉ/dùng của bo-cuc.ts giữ nguyên.
// Draw call: thân 1, cửa Wood 1, ống đèn 1, quai 1, cần gạt 1, nhãn 1, bóng 1 = 7.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DungCu3D, NguCanh, SongUV, VatLieuChung } from '../../hop-dong';
import { veChu } from '../../nen/chu-canvas';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, laNhan, luoi, taoVatLieuRieng } from './chung';

/** Màu ống đèn theo sóng (trang trí; đá phát quang hay không do vật liệu đá quyết). */
const MAU_ONG: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#9a6bff'), ngan: new THREE.Color('#6fb0ff') };
/** Góc cần gạt: nghiêng về chữ của sóng đang chọn. */
const GOC_GAT: Record<SongUV, number> = { dai: 0.5, ngan: -0.5 };

export type DenUv3D = DungCu3D & {
  datUv(bat: boolean, song: SongUV): void;
  /** Vật liệu ống đèn (vòng vẽ của lớp ghép đổi độ sáng khi bật). */
  vlOng: THREE.MeshStandardMaterial;
};

export function dungDenUv(nc: NguCanh, vl: VatLieuChung): DenUv3D {
  const r = taoVatLieuRieng(vl);
  const nhua = r.nhuaDen as THREE.MeshStandardMaterial;
  nhua.color.set('#3a3d43'); // bản sao riêng: nhựa xám
  const g = new THREE.Group();

  const than = luoi(gop([
    dat(new RoundedBoxGeometry(1.4, 0.26, 0.5, 3, 0.07), [0, 0, 0]),
    dat(new RoundedBoxGeometry(0.34, 0.08, 0.05, 2, 0.02), [0.32, 0, 0.255]), // đế công tắc ở mặt trước
  ]), nhua, 'than');

  // Ống đèn sau cửa Wood.
  const ongUv = new THREE.MeshStandardMaterial({ color: '#2a1f44', emissive: MAU_ONG.dai.clone(), emissiveIntensity: 0.12 });
  const ong = luoi(dat(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 16), [0, -0.1, 0], [0, 0, Math.PI / 2]), ongUv, 'ong');
  ong.userData.boQuaSang = true; // màu do datUv, độ sáng do lớp ghép

  // Cửa kính Wood: tím gần đen, trong mờ để thấy ống đèn khi bật.
  const cua = luoi(dat(new RoundedBoxGeometry(1.12, 0.03, 0.3, 2, 0.012), [0, -0.135, 0]), new THREE.MeshPhysicalMaterial({
    color: '#22123a', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.05,
    envMapIntensity: 1.4, depthWrite: false,
  }), 'cuaWood');

  // Quai cao su trên lưng.
  const quai = luoi(dat(new THREE.TorusGeometry(0.28, 0.045, 10, 28, Math.PI), [0, 0.12, 0]), r.caoSu, 'quai');

  // Cần gạt crôm, quay quanh trục z ở giữa đế công tắc.
  const can = luoi(dat(new RoundedBoxGeometry(0.03, 0.12, 0.03, 2, 0.01), [0, 0.06, 0]), r.thepSang, 'canGat');
  const congTac = new THREE.Group();
  congTac.position.set(0.32, -0.03, 0.29);
  congTac.add(can);
  congTac.rotation.z = GOC_GAT.dai;

  // Nhãn giấy mặt trước: "dài" bên trái, "ngắn" bên phải cần gạt.
  const tex = veChu('dài          ngắn', { font: 'be-vietnam', co: 44, mau: '#e9e4da', rong: 384 });
  const nhanChu = laNhan(luoi(new THREE.PlaneGeometry(0.62, 0.155), new THREE.MeshStandardMaterial({
    map: tex, transparent: true, alphaTest: 0.05, roughness: 0.8, depthWrite: false,
  }), 'nhanSong'));
  nhanChu.position.set(0.32, 0.075, 0.252);

  g.add(than, ong, cua, quai, congTac, nhanChu);
  bong(g);
  khongBong(ong, cua, nhanChu);
  const b = bongDuoi(nc, 1.5, 0.6, 'chu-nhat', 0.55);
  b.position.y = -0.15; // dưới cửa Wood (gốc ở tâm thân)
  g.add(b);

  let song: SongUV = 'dai';
  const dc = goiDungCu(nc, 'uv', g, { nhan: [nhanChu], boPhan: { ong, congTac, cuaWood: cua, quai } });
  return {
    ...dc,
    vlOng: ongUv,
    /** Sóng đổi màu ống đèn và gạt cần (tức thì: cảm giác công tắc); độ sáng khi bật do lớp ghép lerp. */
    datUv(_bat: boolean, s: SongUV) {
      if (s === song) return;
      song = s;
      ongUv.emissive.copy(MAU_ONG[s]);
      congTac.rotation.z = GOC_GAT[s];
      nc.yeuCauVe();
    },
  };
}
