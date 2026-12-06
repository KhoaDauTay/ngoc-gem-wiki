// Môi trường phản chiếu (PMREM) dựng bằng code, không HDRI (đặc tả mỹ thuật mục 3.1):
// hộp nền gần đen #0b0a09, một softbox ấm 2800 K (3×1,5, trên-trái, cường độ 6), hai dải đèn mảnh trung tính hai bên
// (cường độ 3) để mặt giác có dải sáng tối xen nhau, tấm phản quang yếu phía trước (0,8), một ô cửa sổ lạnh rất nhỏ
// (1,5) là chỗ hue lạnh duy nhất. Kiểu 'kho': softbox trắng trung tính; nền cảnh trong suốt (renderer alpha).
// Đợt hiệu ứng 3D (3.2 "lửa theo phổ"): thêm ĐIEM_SANG, ba điểm sáng nhỏ rất mạnh (như bóng đèn halogen nhỏ): giác
// đá bắt được thành tia sáng gọn, đủ mạnh để tách màu khi đi qua đá có tán sắc. diem-loe.ts đọc cùng bảng này.
// Lọc xong thì dispose cảnh phòng và PMREMGenerator: chỉ giữ texture.
import * as THREE from 'three';
import type { NguCanh, PhanCanh } from '../hop-dong';

/** environmentIntensity mặc định theo kiểu (den.ts dùng làm mức "bình thường" khi lerp theo dụng cụ). */
export const CUONG_DO_MT = { ban: 0.95, kho: 1 } as const;

const MAU_NEN = '#0b0a09';
const SOFTBOX_AM = '#ffb27a'; // ≈ 2800 K
const TRUNG_TINH = '#f4efe8';
const CUA_SO = '#cfdcff';

/**
 * Điểm sáng nhỏ rất mạnh trong phòng studio (vị trí trong cảnh phòng; mẫu ở y ≈ 0,5). Quy ước trình bày.
 * Cạnh 0,16, cường độ 30: tổng năng lượng nhỏ (≈ 3% softbox), chỉ thêm tia loé, không đổi tông cảnh.
 */
export const DIEM_SANG: readonly { viTri: readonly [number, number, number]; canh: number; cuong: number }[] = [
  { viTri: [1.8, 4.3, 2.6], canh: 0.16, cuong: 30 },
  { viTri: [-0.9, 4.9, -2.5], canh: 0.16, cuong: 30 },
  { viTri: [3.6, 2.6, 2.2], canh: 0.16, cuong: 30 },
];

function tam(phong: THREE.Scene, mau: string, cuongDo: number, rong: number, cao: number, viTri: [number, number, number], nhin: [number, number, number] = [0, 0.5, 0]) {
  const vl = new THREE.MeshBasicMaterial({ color: new THREE.Color(mau).multiplyScalar(cuongDo), side: THREE.DoubleSide, toneMapped: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(rong, cao), vl);
  m.position.set(...viTri);
  m.lookAt(...nhin);
  phong.add(m);
}

/** Dựng cảnh phòng studio (chỉ để lọc PMREM). */
function dungPhong(kieu: 'ban' | 'kho'): THREE.Scene {
  const phong = new THREE.Scene();
  const hop = new THREE.Mesh(
    new THREE.BoxGeometry(14, 9, 14),
    new THREE.MeshBasicMaterial({ color: MAU_NEN, side: THREE.BackSide, toneMapped: false }),
  );
  hop.position.y = 3.5;
  phong.add(hop);
  // Softbox chính trên-trái (cùng phía với đèn bàn của den.ts), nghiêng xuống mẫu.
  tam(phong, kieu === 'ban' ? SOFTBOX_AM : TRUNG_TINH, 6, 3, 1.5, [-2.6, 4.6, 1.8]);
  // Hai dải mảnh hai bên.
  tam(phong, TRUNG_TINH, 3, 0.25, 3.6, [-5.5, 2.2, -0.6]);
  tam(phong, TRUNG_TINH, 3, 0.25, 3.6, [5.5, 2.2, -0.6]);
  // Tấm phản quang yếu phía trước, thấp.
  tam(phong, TRUNG_TINH, 0.8, 3.2, 1.2, [0, 0.9, 6.2]);
  // Ô cửa sổ lạnh rất nhỏ phía sau-phải: điểm bắt sáng trên kính và crôm.
  tam(phong, CUA_SO, 1.5, 0.7, 0.9, [3.4, 3, -5.2]);
  // Điểm sáng nhỏ (lửa, điểm loé gọn).
  for (const d of DIEM_SANG) tam(phong, TRUNG_TINH, d.cuong, d.canh, d.canh, [d.viTri[0], d.viTri[1], d.viTri[2]]);
  return phong;
}

function donPhong(phong: THREE.Scene) {
  phong.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
}

export function taoMoiTruong(nc: NguCanh, kieu: 'ban' | 'kho'): PhanCanh & { texture: THREE.Texture; datCuongDo(k: number): void } {
  const pmrem = new THREE.PMREMGenerator(nc.renderer);
  const phong = dungPhong(kieu);
  const rt = pmrem.fromScene(phong, 0.035);
  donPhong(phong);
  pmrem.dispose();
  const texture = rt.texture;
  nc.canh.environment = texture;
  nc.canh.environmentIntensity = CUONG_DO_MT[kieu];
  nc.yeuCauVe();
  return {
    texture,
    datCuongDo(k: number) {
      nc.canh.environmentIntensity = k;
      nc.yeuCauVe();
    },
    huy() {
      if (nc.canh.environment === texture) nc.canh.environment = null;
      rt.dispose();
    },
  };
}
