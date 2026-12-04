// Kính phân cực để bàn (P3, V15): đế hộp nhựa có đèn, tấm phân cực dưới đứng yên (vân chỉ phương dao động),
// đĩa mẫu xoay riêng có vạch khắc 0/90/180/270° (sáng lên khi qua góc tắt), cột thép, tấm phân tích trên vành tròn,
// luôn bắt chéo (không có datGocTren). Tấm trên gần trong để máy quay nhìn từ trên vẫn thấy mẫu.
// Draw call: đế 1, cửa sáng 1, tấm lọc 1, vân 1, thép tĩnh 1, đĩa xoay 1, vạch khắc 1, bóng 1 = 8.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { DungCu3D, NguCanh, VatLieuChung } from '../../hop-dong';
import { tween } from '../../nen/hoat-canh';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, luoi, taoVatLieuRieng } from './chung';

/** Độ cao mặt đĩa mẫu (toạ độ cục bộ, tỉ lệ 1): lớp ghép đặt đáy mẫu (hoặc đai nhẫn) ở đây. */
export const MAT_DIA_PC = 0.47;
/** Độ cao tấm phân tích trên. */
export const TAM_TREN_PC = 1.9;

export type PhanCuc3D = DungCu3D & {
  /** Độ sáng cửa đèn theo độ sáng của đá giữa hai kính (0–1). */
  datSang(s: number): void;
  /** Góc xoay của đĩa mẫu (rad), cùng góc xoay mẫu. */
  datGoc(rad: number): void;
  /** Vạch khắc loé lên một nhịp khi đá qua góc tắt (≤ 300 ms; giảm chuyển động: không loé dần, chỉ sáng rồi tắt). */
  loeVach(): void;
  /** Vật liệu cửa sáng (vòng vẽ của lớp ghép đổi độ sáng theo chế độ). */
  vlSang: THREE.MeshStandardMaterial;
};

/** Vân tấm phân cực: các vạch mảnh song song + mũi tên chỉ phương dao động (không chữ). */
function veVan(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,0.09)';
  g.lineWidth = 2;
  for (let x = 4; x < 256; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.strokeStyle = g.fillStyle = 'rgba(255,236,190,0.8)';
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(128, 24); g.lineTo(128, 232); g.stroke();
  for (const [y, h] of [[14, 1], [242, -1]]) {
    g.beginPath(); g.moveTo(128, y); g.lineTo(115, y + 22 * h); g.lineTo(141, y + 22 * h); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function dungPhanCuc(nc: NguCanh, vl: VatLieuChung): PhanCuc3D {
  const r = taoVatLieuRieng(vl);
  const g = new THREE.Group();

  // Đế hộp đèn nhựa xám đen + chân cột.
  const de = luoi(gop([
    dat(new RoundedBoxGeometry(2.5, 0.34, 2.3, 3, 0.07), [0, 0.17, 0]),
    dat(new RoundedBoxGeometry(0.34, 0.12, 0.34, 2, 0.04), [-1.35, 0.4, 0]),
  ]), r.nhuaDen, 'de');

  // Cửa sáng của đèn đế.
  const sangKinhPC = new THREE.MeshStandardMaterial({ color: '#2a2720', emissive: '#fff1d6', emissiveIntensity: 0.35 });
  const cuaSang = luoi(new THREE.CircleGeometry(0.95, 48), sangKinhPC, 'cuaSang');
  cuaSang.rotation.x = -Math.PI / 2;
  cuaSang.position.y = 0.342;

  // Tấm lọc: dưới tối (polarizer); trên gần trong (analyzer) vật liệu riêng, chỉ còn chút phản xạ, để nhìn từ trên
  // không làm tối thêm mẫu (giữ tương phản tắt/sáng sin²2θ).
  const vlLoc = new THREE.MeshPhysicalMaterial({
    color: '#22252e', roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, clearcoat: 0.6, envMapIntensity: 1.2, depthWrite: false,
  });
  const vlLocTren = new THREE.MeshPhysicalMaterial({
    color: '#22252e', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.15, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false,
  });
  const loc = luoi(new THREE.CylinderGeometry(1.0, 1.0, 0.025, 48).translate(0, 0.37, 0), vlLoc, 'tamLoc');
  const locTren = luoi(new THREE.CylinderGeometry(0.98, 0.98, 0.012, 48).translate(0, TAM_TREN_PC, 0), vlLocTren, 'tamLocTren');
  // Vân chỉ phương: dưới dọc (0°), trên ngang (90°): hai tấm bắt chéo. Vòng mảnh nên không che mẫu.
  const van = veVan();
  const vanDuoi = new THREE.CircleGeometry(0.98, 48);
  vanDuoi.rotateX(-Math.PI / 2);
  vanDuoi.translate(0, 0.385, 0);
  const vanTren = new THREE.RingGeometry(0.8, 0.96, 48, 1);
  vanTren.rotateZ(Math.PI / 2);
  vanTren.rotateX(-Math.PI / 2);
  vanTren.translate(0, TAM_TREN_PC + 0.008, 0);
  const vanM = luoi(gop([vanDuoi, vanTren]), new THREE.MeshBasicMaterial({ map: van, transparent: true, depthWrite: false, opacity: 0.9 }), 'van');
  vanM.userData.texRieng = true;

  // Thép tĩnh: cột, tay đỡ, vành tấm trên, vành tấm dưới.
  const vanhTren = new THREE.TorusGeometry(1.0, 0.04, 10, 64);
  vanhTren.rotateX(Math.PI / 2);
  const vanhDuoi = new THREE.TorusGeometry(1.02, 0.03, 8, 64);
  vanhDuoi.rotateX(Math.PI / 2);
  const thep = luoi(gop([
    dat(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 16), [-1.35, 1.2, 0]),
    dat(new RoundedBoxGeometry(0.42, 0.07, 0.12, 2, 0.025), [-1.17, TAM_TREN_PC, 0]),
    dat(vanhTren, [0, TAM_TREN_PC, 0]),
    dat(vanhDuoi, [0, 0.37, 0]),
  ]), r.thepSang, 'thep');

  // Đĩa mẫu xoay: vành thép mỏng trên tấm dưới, mang bốn vạch khắc.
  const dia = new THREE.Group();
  dia.position.y = MAT_DIA_PC - 0.02;
  const vanhDia = new THREE.TorusGeometry(0.62, 0.022, 8, 56);
  vanhDia.rotateX(Math.PI / 2);
  const diaM = luoi(gop([
    vanhDia,
    dat(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), [0.62, -0.06, 0]),
    dat(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 10), [-0.62, -0.06, 0]),
  ]), r.thep, 'diaMau');
  const vlVach = new THREE.MeshStandardMaterial({ color: '#e9e1cf', emissive: '#ffe7a8', emissiveIntensity: 0, roughness: 0.4 });
  const vach = luoi(gop([0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2;
    return dat(new THREE.BoxGeometry(0.16, 0.012, 0.03), [Math.cos(a) * 0.72, 0.012, -Math.sin(a) * 0.72], [0, a, 0]);
  })), vlVach, 'vach');
  dia.add(diaM, vach);

  g.add(de, cuaSang, loc, locTren, vanM, thep, dia, bongDuoi(nc, 2.8, 2.6, 'chu-nhat', 0.55));
  bong(g);
  khongBong(cuaSang, loc, locTren, vanM, vach);

  let loe: { huy(): void } | null = null;
  const dc = goiDungCu(nc, 'phan-cuc', g, {
    boPhan: { tamDuoi: loc, tamTren: locTren, cuaSang, diaMau: dia, vach },
    huy() { loe?.huy(); },
  });
  return {
    ...dc,
    vlSang: sangKinhPC,
    datSang(s) { sangKinhPC.emissiveIntensity = 0.15 + s * 0.3; nc.yeuCauVe(); },
    datGoc(rad) {
      if (dia.rotation.y === rad) return;
      dia.rotation.y = rad;
      nc.yeuCauVe();
    },
    loeVach() {
      loe?.huy();
      if (nc.giam.matches) {
        // Giảm chuyển động: sáng tức thì rồi tắt, không mờ dần.
        vlVach.emissiveIntensity = 1.2;
        nc.yeuCauVe();
        const id = setTimeout(() => { vlVach.emissiveIntensity = 0; nc.yeuCauVe(); }, 250);
        loe = { huy() { clearTimeout(id); vlVach.emissiveIntensity = 0; } };
        return;
      }
      loe = tween(nc, 300, (p) => { vlVach.emissiveIntensity = 1.6 * (1 - p); nc.yeuCauVe(); });
    },
  };
}
