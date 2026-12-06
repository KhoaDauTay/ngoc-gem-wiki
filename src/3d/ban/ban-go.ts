// Mặt bàn gỗ óc chó phủ dầu và tấm lót soi đá ở giữa. P4 (V15).
// - Mặt bàn: khối bo cạnh (mép vát tròn), vân gỗ thủ tục (map + normal 0,35 + roughness), clearcoat 0,35/0,4;
//   vệt mòn sáng hơn ở vùng làm việc tính trong shader theo toạ độ (không thêm draw call, không texture riêng).
// - Tấm lót: Lathe dày ~0,04 (mép bo), nỉ đen #141416, sheen 0,6.
// - Cả hai vật liệu dithering: true (dither thay pass hoàn thiện ở Vừa, Thấp: hau-ky.ts).
// Không thêm vật dụng phụ (v15-chot.md mục 7.7). Mặt trên bàn ở y = 0; mặt trên tấm lót ở y = DAY_LOT.
// - Phản chiếu đá trên tấm lót (đợt hiệu ứng 3D, mục 3.1): một tấm phẳng sát mặt nỉ, gradient tròn pha màu đá, cộng
//   sáng mờ (không dùng Reflector: không thêm lượt vẽ cảnh). Một draw call, chỉ hiện khi bên gọi đặt (datPhanChieu).
// - Bóng nướng dưới đá khi không có shadow map (bậc Thấp; mục 3.1 "T vẫn ra chất đá"): vệt tối tròn (bong-nuong.ts)
//   cùng chỗ với vệt phản chiếu, nằm dưới nó. Một draw call, chỉ ở bậc không bóng. Cả hai tấm có sẵn trong cảnh từ đầu
//   (ẩn) nên chuanBiCanh biên dịch sẵn; đổi bậc chỉ đổi visible.
// - v5 (3D-Đ14): phông sau bàn xanh xám tối cùng họ sân khấu Kho (#2b3a46), gradient dọc bằng màu đỉnh (không
//   texture): quả cầu mặt trong bao cảnh, vẽ trước mọi vật, không ghi độ sâu. Màu vật liệu là chính màu nền của cảnh
//   (nc.canh.background) nên khi lớp ghép đổi nền (đèn UV tắt sáng phòng) phông tối theo. Một draw call.
// - Nhãn mẫu vật trên tấm lót, trước mẫu (3D-Đ14): thẻ trắng viền kép như nhãn trang đá, chữ vẽ canvas 512×256 (chu-canvas.ts
//   veNhanMau), chỉ mã ca và hình thức. Không chiếu sáng (MeshBasic) để tương phản chữ giữ như trên trang. Một draw
//   call, có sẵn trong cảnh từ đầu (ẩn tới khi có chữ); lớp ghép ẩn khi dùng dụng cụ.
import * as THREE from 'three';
import { bongNuong } from '../nen/bong-nuong';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LOP, type Bac, type NguCanh, type PhanCanh, type VatLieuChung } from '../hop-dong';
import { taoTextureThuTuc, type BoTexture } from '../nen/vat-lieu';
import { veNhanMau } from '../nen/chu-canvas';

/** Độ dày tấm lót: vật đặt trên tấm lót thì cộng thêm số này vào y. */
export const DAY_LOT = 0.038;
/** Bán kính tấm lót. */
export const BAN_KINH_LOT = 1.6;
/** Mép trước của mặt bàn (z). Sau mép là khoảng tối; P5 dùng khi đặt máy quay lùi xa. */
export const MEP_TRUOC = 5;

const RONG = 30;
const SAU = 18;
const DAY = 0.4;
const LAP: [number, number] = [5, 3]; // số lần lặp vân trên mặt bàn (ô vân ~6 × 6 đơn vị)

/**
 * Phông sau bàn (3D-Đ14): màu Kho #2b3a46 giảm sáng (hệ số nhân trên kênh sRGB): sáng nhất ở chân trời (sau mép bàn),
 * tối dần lên đỉnh. `nen` = màu ở đỉnh, cũng là màu nền cảnh (index.ts truyền vào taoNguCanh).
 */
export const PHONG = { mau: [0x2b, 0x3a, 0x46], chanTroi: 0.8, dinh: 0.45, banKinh: 30, nen: '#131a20' } as const;
/**
 * Nhãn mẫu vật: tâm (x, z) trên tấm lót, trước mẫu như nhãn trong tủ bảo tàng (khung ngang thấy tới mép trước tấm
 * lót, chỗ nghỉ của dụng cụ ở hai cánh); cỡ (tỉ lệ 2:1 như texture), góc quay, hệ số sáng vật liệu.
 */
export const NHAN_MAU = { x: 0, z: 1.22, rong: 0.84, cao: 0.42, ry: 0, sang: 0.86 } as const;

/** Hệ số sáng sRGB của phông theo cao độ chuẩn hoá yn (−1…1) trên quả cầu. Hàm thuần. */
export function sangPhong(yn: number): number {
  const t = Math.min(1, Math.max(0, (yn + 0.05) / 0.6));
  const s = t * t * (3 - 2 * t);
  return PHONG.chanTroi + (PHONG.dinh - PHONG.chanTroi) * s;
}

/** Phản chiếu đá trên tấm lót: màu đá, tâm (x, z thế giới), bán kính viên đá. */
export type PhanChieuDa = { mau: string; x: number; z: number; banKinh: number };
/** Quy ước trình bày (quyết định 8): độ đậm phản chiếu và cỡ vệt so với bán kính đá. */
export const PHAN_CHIEU = { doDam: 0.16, heSoCo: 2.4 } as const;
/** Quy ước trình bày (quyết định 8): bóng nướng dưới đá ở bậc không bóng, độ đậm và cỡ so với bán kính đá. */
export const BONG_DA = { doDam: 0.55, heSoCo: 2.2 } as const;

export type Ban3D = PhanCanh & {
  nhom: THREE.Group;
  tamLot: THREE.Object3D;
  /** Đặt (hoặc tắt, null) vệt phản chiếu của đá trên tấm lót. Gọi khi đổi mẫu, khi đá dời chỗ, khi nhấc đá khỏi lót. */
  datPhanChieu(pc: PhanChieuDa | null): void;
  /** Nhãn mẫu vật (3D-Đ14). Lớp ghép đặt visible theo chế độ; datNhanMau tự ẩn khi không có chữ. */
  nhanMau: THREE.Object3D;
  /** Chữ trên nhãn (chu-canvas.ts chuNhanMau). Mảng rỗng = ẩn nhãn. */
  datNhanMau(dong: readonly string[]): void;
  /** Nhãn có chữ để hiện. */
  coNhanMau(): boolean;
};

/** Quả cầu phông: màu đỉnh (vertex color) = tỉ lệ tuyến tính so với màu đỉnh, nhân màu vật liệu (= màu nền cảnh). */
function hinhPhong(): THREE.BufferGeometry {
  const h = new THREE.SphereGeometry(PHONG.banKinh, 32, 16);
  const p = h.attributes.position;
  const mau = new Float32Array(p.count * 3);
  const [r, g, b] = PHONG.mau;
  const dinh = new THREE.Color().setRGB((r * PHONG.dinh) / 255, (g * PHONG.dinh) / 255, (b * PHONG.dinh) / 255, THREE.SRGBColorSpace);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const s = sangPhong(p.getY(i) / PHONG.banKinh);
    c.setRGB((r * s) / 255, (g * s) / 255, (b * s) / 255, THREE.SRGBColorSpace);
    mau[3 * i] = c.r / Math.max(dinh.r, 1e-4);
    mau[3 * i + 1] = c.g / Math.max(dinh.g, 1e-4);
    mau[3 * i + 2] = c.b / Math.max(dinh.b, 1e-4);
  }
  h.setAttribute('color', new THREE.Float32BufferAttribute(mau, 3));
  return h;
}

/** Gradient tròn mềm (trắng, tô màu bằng color của vật liệu). */
function anhPhanChieu(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  if (!g) return null;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function apLap(t: BoTexture) {
  for (const x of [t.map, t.normalMap, t.roughnessMap]) x?.repeat.set(LAP[0], LAP[1]);
}

export function dungBan(nc: NguCanh, vl: VatLieuChung): Ban3D {
  void vl;
  const nhom = new THREE.Group();
  nhom.name = 'ban';

  // ---- Phông sau bàn (3D-Đ14) ----
  const hinhPh = hinhPhong();
  const nenCanh = nc.canh.background instanceof THREE.Color ? nc.canh.background : null;
  const vlPhong = new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.BackSide, depthWrite: false, fog: false, dithering: true,
  });
  // Dùng chính đối tượng màu nền: lớp ghép lerp nền (đèn UV) thì phông đổi theo, không cần gọi thêm.
  if (nenCanh) vlPhong.color = nenCanh;
  else vlPhong.color.set(PHONG.nen);
  const phong = new THREE.Mesh(hinhPh, vlPhong);
  phong.name = 'phong';
  phong.renderOrder = -1; // vẽ trước mọi vật đục
  phong.frustumCulled = false;
  phong.castShadow = phong.receiveShadow = false;
  phong.matrixAutoUpdate = false;
  nhom.add(phong);

  // ---- Mặt bàn ----
  // Bậc Cao: dựng ngay bằng vân 256 px rồi nâng lên 512 px lúc rảnh (giữ phần sinh texture chặn luồng dưới 30 ms).
  const go = taoTextureThuTuc(nc, 'go', 256);
  apLap(go);
  const vlBan = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: go.map, normalMap: go.normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 1, roughnessMap: go.roughnessMap, metalness: 0,
    clearcoat: nc.bac === 'thap' ? 0 : 0.35, clearcoatRoughness: 0.4,
    // Vừa, Thấp không có pass hoàn thiện (hau-ky.ts): dither ngay trong vật liệu để nền gỗ tối không bị dải màu.
    // Bật ở mọi bậc để đổi bậc không làm đổi chương trình shader.
    dithering: true,
  });
  const tam = new THREE.Vector2(0, 4 + 0.3); // tâm vùng làm việc trong toạ độ cục bộ của khối bàn (bàn lệch z −4)
  vlBan.onBeforeCompile = (sh) => {
    sh.uniforms.uTamMon = { value: tam };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMon;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMon = position.xz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMon;\nuniform vec2 uTamMon;')
      .replace(
        '#include <map_fragment>',
        '#include <map_fragment>\nfloat mon = 1.0 - smoothstep(1.2, 4.4, length(vMon - uTamMon));\ndiffuseColor.rgb *= 1.0 + 0.2 * mon;',
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= 1.0 - 0.18 * mon;');
  };
  vlBan.customProgramCacheKey = () => 'ban-go-mon';
  const hinhBan = new RoundedBoxGeometry(RONG, DAY, SAU, 3, 0.07);
  const ban = new THREE.Mesh(hinhBan, vlBan);
  ban.position.set(0, -DAY / 2, MEP_TRUOC - SAU / 2);
  ban.receiveShadow = true;
  ban.renderOrder = LOP.BAN;
  ban.name = 'mat-ban';
  nhom.add(ban);

  let hen = 0;
  let huy = false;
  if (nc.bac === 'cao') {
    const nang = () => {
      if (huy) return;
      const to = taoTextureThuTuc(nc, 'go', 512);
      apLap(to);
      vlBan.map = to.map ?? null;
      vlBan.normalMap = to.normalMap;
      vlBan.roughnessMap = to.roughnessMap;
      nc.yeuCauVe();
    };
    const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    hen = ric ? ric(nang, { timeout: 1500 }) : (setTimeout(nang, 300) as unknown as number);
  }

  // ---- Tấm lót ----
  const r = BAN_KINH_LOT;
  const d = DAY_LOT;
  const bien = [
    [0, 0], [r - 0.02, 0], [r, 0.006], [r + 0.008, d * 0.45], [r - 0.004, d * 0.88], [r - 0.03, d], [0, d],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const hinhLot = new THREE.LatheGeometry(bien, 72);
  // UV phẳng theo x, z (Lathe cho UV vòng quanh trục, làm méo vân nỉ ở mặt trên).
  {
    const p = hinhLot.attributes.position;
    const uv = hinhLot.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * r) + 0.5, p.getZ(i) / (2 * r) + 0.5);
    uv.needsUpdate = true;
  }
  const ni = taoTextureThuTuc(nc, 'nhung', 128);
  const vlLot = new THREE.MeshPhysicalMaterial({
    color: '#141416', roughness: 0.92, metalness: 0,
    normalMap: ni.normalMap, normalScale: new THREE.Vector2(0.5, 0.5),
    sheen: nc.bac === 'thap' ? 0 : 0.6, sheenColor: new THREE.Color('#3a3f48'), sheenRoughness: 0.6,
    dithering: true,
  });
  const tamLot = new THREE.Mesh(hinhLot, vlLot);
  tamLot.receiveShadow = true;
  tamLot.renderOrder = LOP.BAN;
  tamLot.name = 'tam-lot';
  nhom.add(tamLot);

  // ---- Phản chiếu đá trên tấm lót ----
  const texPc = anhPhanChieu();
  const hinhPc = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const vlPc = new THREE.MeshBasicMaterial({
    color: '#ffffff', map: texPc, transparent: true, opacity: PHAN_CHIEU.doDam, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: true,
  });
  const phanChieu = new THREE.Mesh(hinhPc, vlPc);
  phanChieu.name = 'phan-chieu-da';
  phanChieu.position.y = DAY_LOT + 0.0015;
  phanChieu.renderOrder = LOP.BAN;
  phanChieu.visible = false;
  nhom.add(phanChieu);

  // ---- Bóng nướng dưới đá (chỉ khi không có shadow map) ----
  const bongDa = bongNuong(nc, 'tron', 1, 1, BONG_DA.doDam);
  bongDa.name = 'bong-da';
  bongDa.position.y = DAY_LOT + 0.001; // dưới vệt phản chiếu (+0,0015)
  bongDa.visible = false;
  nhom.add(bongDa);
  // ---- Nhãn mẫu vật (3D-Đ14) ----
  const coDom = typeof document !== 'undefined';
  const nhanTex = coDom ? veNhanMau([], () => nc.yeuCauVe()) : null;
  const hinhNhan = new THREE.PlaneGeometry(NHAN_MAU.rong, NHAN_MAU.cao).rotateX(-Math.PI / 2);
  const vlNhan = new THREE.MeshBasicMaterial({ map: nhanTex?.tex ?? null, toneMapped: true });
  vlNhan.color.setScalar(NHAN_MAU.sang); // trắng hơi dịu: không chói trên bàn tối, chữ vẫn ≥ 4,5:1
  const nhanMau = new THREE.Mesh(hinhNhan, vlNhan);
  nhanMau.name = 'nhan-mau';
  nhanMau.position.set(NHAN_MAU.x, DAY_LOT + 0.002, NHAN_MAU.z); // trên mặt nỉ, trên vệt phản chiếu và bóng nướng
  nhanMau.rotation.y = NHAN_MAU.ry;
  nhanMau.renderOrder = LOP.BAN;
  nhanMau.visible = false;
  nhom.add(nhanMau);
  let coChu = false;

  let pcHien: PhanChieuDa | null = null;
  const apBongDa = () => {
    const hien = !!pcHien && !nc.renderer.shadowMap.enabled;
    if (hien && pcHien) {
      bongDa.position.x = pcHien.x;
      bongDa.position.z = pcHien.z;
      bongDa.scale.setScalar(pcHien.banKinh * BONG_DA.heSoCo);
    }
    if (hien !== bongDa.visible) nc.yeuCauVe();
    bongDa.visible = hien;
  };

  return {
    nhom, tamLot, nhanMau,
    datNhanMau(dong) {
      coChu = !!nhanTex && dong.length > 0;
      if (nhanTex && coChu) nhanTex.ve(dong);
      if (!coChu) nhanMau.visible = false;
      nc.yeuCauVe();
    },
    coNhanMau: () => coChu,
    datPhanChieu(pc) {
      const hien = !!(pc && texPc && pc.banKinh > 0);
      if (hien && pc) {
        vlPc.color.set(pc.mau);
        phanChieu.position.x = pc.x;
        phanChieu.position.z = pc.z;
        phanChieu.scale.setScalar(pc.banKinh * PHAN_CHIEU.heSoCo);
      }
      if (hien !== phanChieu.visible || hien) nc.yeuCauVe();
      phanChieu.visible = hien;
      pcHien = pc && pc.banKinh > 0 ? { ...pc } : null;
      apBongDa();
    },
    doiBac(b: Bac) {
      vlBan.clearcoat = b === 'thap' ? 0 : 0.35;
      vlLot.sheen = b === 'thap' ? 0 : 0.6;
      apBongDa(); // renderer.ts đã đặt shadowMap.enabled của bậc mới trước khi gọi
    },
    huy() {
      huy = true;
      const cic = (globalThis as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback;
      if (hen) (cic ? cic(hen) : clearTimeout(hen));
      hinhBan.dispose();
      vlBan.dispose();
      hinhLot.dispose();
      vlLot.dispose();
      hinhPc.dispose();
      vlPc.dispose();
      hinhPh.dispose();
      vlPhong.dispose();
      hinhNhan.dispose();
      vlNhan.dispose();
      nhanTex?.tex.dispose();
      bongDa.geometry.dispose();
      (bongDa.material as THREE.Material).dispose();
      texPc?.dispose();
      // Texture thủ tục là đồ dùng chung của nc: huyVatLieu(nc) dọn.
    },
  };
}
