// Nhíp hạ đá vào chất lỏng nặng (đợt hiệu ứng 3D, mục 3.7; A7). Bài kiem-dinh-4-ty-trong: dùng nhíp hạ đá tới mặt
// chất lỏng rồi mới thả, không ném đá từ trên cao xuống. Hai càng thép thuôn, khớp ở trên; mở bằng cách xoay hai
// càng quanh khớp. Gốc toạ độ ở khớp, càng chĩa xuống −y, mở theo trục x (máy quay nhìn từ +z thấy hình chữ V).
// Draw call: càng trái (kèm khớp) 1, càng phải 1 = 2; chỉ hiện khi đang thả. Không đổ bóng (vật nhỏ, đi nhanh).
import * as THREE from 'three';
import type { VatLieuChung } from '../../hop-dong';
import { taoVatLieuRieng } from './chung';

/** Chiều dài càng (đơn vị cục bộ của dãy lọ). */
export const DAI_CANG = 0.92;
const DAY_CANG = 0.022;
const RONG_CANG = 0.07;
/** Góc mở thêm khi thả (rad). */
const GOC_MO = 0.16;

export type Nhip3D = {
  nhom: THREE.Group;
  /** Nửa khoảng cách hai mũi càng lúc kẹp (nửa bề ngang viên đá). */
  datKep(nuaRong: number): void;
  /** 0 = đang kẹp, 1 = mở hẳn. */
  datMo(k: number): void;
  /** Độ cao từ khớp xuống mũi càng lúc kẹp (để đặt khớp sao cho mũi ngang tâm đá). */
  caoMui(): number;
  huy(): void;
};

/** Càng đơn: thuôn dần về mũi, mũi gập vào trong một chút; khớp ở y = 0. dau = +1 càng phải, −1 càng trái. */
function hinhCang(dau: 1 | -1, coKhop: boolean): THREE.BufferGeometry {
  const h = new THREE.BoxGeometry(DAY_CANG, DAI_CANG, RONG_CANG, 1, 10, 1);
  h.translate(0, -DAI_CANG / 2, 0);
  const p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const u = -y / DAI_CANG; // 0 ở khớp, 1 ở mũi
    p.setZ(i, p.getZ(i) * (1 - 0.55 * u));
    // mũi gập vào trong (về phía viên đá) ở 12% cuối
    const gap = u > 0.88 ? (u - 0.88) / 0.12 : 0;
    p.setX(i, p.getX(i) * (1 - 0.3 * u) - dau * gap * 0.018);
  }
  h.computeVertexNormals();
  if (!coKhop) return h;
  // Khớp: khối nhỏ nối hai càng (đi theo càng trái; lệch tâm nên đặt ở x = +nửa khoảng mở ban đầu sẽ hở, nên giữ nhỏ).
  const khop = new THREE.BoxGeometry(0.05, 0.05, RONG_CANG * 1.05);
  khop.translate(0, 0.01, 0);
  const a = h.toNonIndexed(), b = khop.toNonIndexed();
  const g = new THREE.BufferGeometry();
  // Giữ cả uv: thép sáng ở Vừa/Cao có normalMap + anisotropy, khung tiếp tuyến lấy từ đạo hàm uv. Thiếu uv thì đạo hàm
  // bằng 0, normalize(0) ra NaN, bloom ở bậc Cao loang NaN ra cả khung (màn hình đen lúc thả đá vào chất lỏng).
  for (const ten of ['position', 'normal', 'uv'] as const) {
    const x = a.attributes[ten].array as Float32Array, y = b.attributes[ten].array as Float32Array;
    const z = new Float32Array(x.length + y.length);
    z.set(x);
    z.set(y, x.length);
    g.setAttribute(ten, new THREE.BufferAttribute(z, a.attributes[ten].itemSize));
  }
  for (const x of [h, khop, a, b]) x.dispose();
  return g;
}

export function dungNhip(vl: VatLieuChung): Nhip3D {
  const r = taoVatLieuRieng(vl);
  const vlThep = r.thepSang;
  const nhom = new THREE.Group();
  nhom.name = 'nhipHaDa';
  const trai = new THREE.Mesh(hinhCang(-1, true), vlThep);
  const phai = new THREE.Mesh(hinhCang(1, false), vlThep);
  trai.name = 'cangTrai';
  phai.name = 'cangPhai';
  for (const m of [trai, phai]) {
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.boQuaHop = true; // không làm to hitbox / khung tập trung của dãy lọ
    m.userData.boQuaSang = true; // không tối đi khi dãy lọ ở trạng thái 'cat' (nhíp chỉ hiện khi đang thả)
    nhom.add(m);
  }
  nhom.visible = false;

  let goc0 = 0.08;
  let mo = 0;
  const ap = () => {
    const a = goc0 + GOC_MO * mo;
    trai.rotation.z = -a;
    phai.rotation.z = a;
  };
  ap();

  return {
    nhom,
    datKep(nuaRong) {
      goc0 = Math.asin(Math.min(0.6, Math.max(0.01, (nuaRong + DAY_CANG / 2) / DAI_CANG)));
      ap();
    },
    datMo(k) {
      mo = Math.min(1, Math.max(0, k));
      ap();
    },
    caoMui: () => DAI_CANG * Math.cos(goc0),
    huy() {
      trai.geometry.dispose();
      phai.geometry.dispose();
      vlThep.dispose();
    },
  };
}
