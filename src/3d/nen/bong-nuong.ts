// Bóng tiếp xúc nướng sẵn: mặt phẳng nằm sát mặt bàn, texture gradient 128 px (vẽ một lần mỗi phiên).
// Dùng dưới dụng cụ (để không trông lơ lửng, kể cả ở bậc Thấp không có shadow map) và dưới đá trong suốt
// (bóng nhạt pha màu đá thay cho bóng đặc; bậc Cao thêm một đốm hội tụ sáng nhỏ ở giữa).
// Bóng đặt y = 0 cục bộ: lớp gọi gắn vào nhóm của vật, đặt ngay trên mặt đỡ (≈ +0,002) để không nhấp nháy.
import * as THREE from 'three';
import { LOP, type NguCanh } from '../hop-dong';
import { danhDauTextureChung } from './vat-lieu';

const PX = 128;
const TRANG = new THREE.Color(0xffffff);
const anhCache = new Map<string, HTMLCanvasElement>();

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Ảnh bóng: đậm ở lõi, nhạt dần ra mép (độ mờ kiểu bóng tiếp xúc). 'chu-nhat' dùng hàm khoảng cách tới hình chữ nhật
 * bo góc nên mép mềm đều; 'hoi-tu' là đốm sáng nhỏ cho đá trong suốt.
 */
function anh(hinh: 'tron' | 'chu-nhat' | 'hoi-tu'): HTMLCanvasElement {
  let c = anhCache.get(hinh);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = PX;
  const g = c.getContext('2d')!;
  const img = g.createImageData(PX, PX);
  const d = img.data;
  for (let y = 0; y < PX; y++) {
    for (let x = 0; x < PX; x++) {
      const u = ((x + 0.5) / PX) * 2 - 1;
      const v = ((y + 0.5) / PX) * 2 - 1;
      let a: number;
      if (hinh === 'chu-nhat') {
        // Khoảng cách tới chữ nhật lõi (0,62 × 0,62, bo 0,18), mờ trong 0,3 mép.
        const qx = Math.abs(u) - 0.62 + 0.18;
        const qy = Math.abs(v) - 0.62 + 0.18;
        const ngoai = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 0.18;
        a = 1 - smooth(-0.12, 0.36, ngoai);
      } else if (hinh === 'tron') {
        const r = Math.hypot(u, v);
        a = (1 - smooth(0.15, 1, r)) * (0.75 + 0.25 * (1 - smooth(0, 0.45, r)));
      } else {
        const r = Math.hypot(u, v);
        a = Math.pow(1 - smooth(0, 0.55, r), 2);
      }
      const i = (y * PX + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = a * 255;
    }
  }
  g.putImageData(img, 0, 0);
  anhCache.set(hinh, c);
  return c;
}

/** Texture bóng dùng chung cả phiên (ba ảnh 128 px): material.dispose hay donNhom đều không dọn, nên không rò khi đổi mẫu. */
const textureCache = new Map<string, THREE.CanvasTexture>();
function textureBong(hinh: 'tron' | 'chu-nhat' | 'hoi-tu') {
  let t = textureCache.get(hinh);
  if (!t) {
    t = danhDauTextureChung(new THREE.CanvasTexture(anh(hinh)));
    t.colorSpace = THREE.SRGBColorSpace;
    textureCache.set(hinh, t);
  }
  return t;
}

function vatLieuBong(hinh: 'tron' | 'chu-nhat' | 'hoi-tu', mau: THREE.ColorRepresentation, dam: number, cong = false) {
  const t = textureBong(hinh);
  return new THREE.MeshBasicMaterial({
    map: t, color: mau, transparent: true, opacity: dam, depthWrite: false, toneMapped: !cong,
    blending: cong ? THREE.AdditiveBlending : THREE.NormalBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

function mat(rong: number, sau: number, vl: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rong, sau), vl);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.002;
  m.renderOrder = LOP.BAN;
  m.castShadow = false;
  m.receiveShadow = false;
  m.name = 'bong-nuong';
  return m;
}

/**
 * Bóng tiếp xúc dưới một vật. rong × sau: kích thước vùng bóng (lớn hơn đế khoảng 30%). dam: độ đậm 0,5–0,7.
 * Geometry và vật liệu thuộc lớp gọi (donNhom hoặc dispose tay); texture dùng chung, không cần dọn.
 */
export function bongNuong(nc: NguCanh, hinh: 'tron' | 'chu-nhat', rong: number, sau: number, dam = 0.6): THREE.Mesh {
  void nc;
  return mat(rong, sau, vatLieuBong(hinh, 0x000000, Math.max(0.5, Math.min(0.7, dam))));
}

/**
 * Bóng dưới đá trong suốt: vệt nhạt pha màu đá (opacity 0,25), không bóng đặc. Bậc Cao thêm đốm hội tụ cộng sáng
 * (con của mesh trả về, cùng dọn). Đặt mesh ngay dưới đá, cỡ khoảng 1,6 lần bề rộng đá (lớp gọi chỉnh scale).
 */
export function bongDaTrong(nc: NguCanh, mau: string): THREE.Mesh {
  const c = new THREE.Color(mau);
  const toi = c.clone().multiplyScalar(0.55);
  const m = mat(1.6, 1.6, vatLieuBong('tron', toi, 0.25));
  if (nc.bac === 'cao') {
    const sang = c.clone().lerp(TRANG, 0.35);
    const hoiTu = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), vatLieuBong('hoi-tu', sang, 0.22, true));
    hoiTu.position.z = 0.001; // trong hệ của mặt phẳng đã xoay: nhích lên khỏi bóng
    hoiTu.renderOrder = LOP.BAN;
    hoiTu.name = 'hoi-tu';
    m.add(hoiTu);
  }
  return m;
}

/** Đổi màu bóng đá trong suốt khi đổi mẫu (không tạo lại mesh). */
export function doiMauBongDa(m: THREE.Mesh, mau: string): void {
  const c = (m.material as THREE.MeshBasicMaterial).color;
  c.set(mau).multiplyScalar(0.55);
  const hoiTu = m.getObjectByName('hoi-tu') as THREE.Mesh | undefined;
  if (hoiTu) (hoiTu.material as THREE.MeshBasicMaterial).color.set(mau).lerp(TRANG, 0.35);
}
