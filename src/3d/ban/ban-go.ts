// Mặt bàn gỗ óc chó phủ dầu và tấm lót soi đá ở giữa. P4 (V15).
// - Mặt bàn: khối bo cạnh (mép vát tròn), vân gỗ thủ tục (map + normal 0,35 + roughness), clearcoat 0,35/0,4;
//   vệt mòn sáng hơn ở vùng làm việc tính trong shader theo toạ độ (không thêm draw call, không texture riêng).
// - Tấm lót: Lathe dày ~0,04 (mép bo), nỉ đen #141416, sheen 0,6.
// Không thêm vật dụng phụ (v15-chot.md mục 7.7). Mặt trên bàn ở y = 0; mặt trên tấm lót ở y = DAY_LOT.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LOP, type Bac, type NguCanh, type PhanCanh, type VatLieuChung } from '../hop-dong';
import { taoTextureThuTuc, type BoTexture } from '../nen/vat-lieu';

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

export type Ban3D = PhanCanh & { nhom: THREE.Group; tamLot: THREE.Object3D };

function apLap(t: BoTexture) {
  for (const x of [t.map, t.normalMap, t.roughnessMap]) x?.repeat.set(LAP[0], LAP[1]);
}

export function dungBan(nc: NguCanh, vl: VatLieuChung): Ban3D {
  void vl;
  const nhom = new THREE.Group();
  nhom.name = 'ban';

  // ---- Mặt bàn ----
  // Bậc Cao: dựng ngay bằng vân 256 px rồi nâng lên 512 px lúc rảnh (giữ phần sinh texture chặn luồng dưới 30 ms).
  const go = taoTextureThuTuc(nc, 'go', 256);
  apLap(go);
  const vlBan = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: go.map, normalMap: go.normalMap, normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 1, roughnessMap: go.roughnessMap, metalness: 0,
    clearcoat: nc.bac === 'thap' ? 0 : 0.35, clearcoatRoughness: 0.4,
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
  });
  const tamLot = new THREE.Mesh(hinhLot, vlLot);
  tamLot.receiveShadow = true;
  tamLot.renderOrder = LOP.BAN;
  tamLot.name = 'tam-lot';
  nhom.add(tamLot);

  return {
    nhom, tamLot,
    doiBac(b: Bac) {
      vlBan.clearcoat = b === 'thap' ? 0 : 0.35;
      vlLot.sheen = b === 'thap' ? 0 : 0.6;
    },
    huy() {
      huy = true;
      const cic = (globalThis as { cancelIdleCallback?: (h: number) => void }).cancelIdleCallback;
      if (hen) (cic ? cic(hen) : clearTimeout(hen));
      hinhBan.dispose();
      vlBan.dispose();
      hinhLot.dispose();
      vlLot.dispose();
      // Texture thủ tục là đồ dùng chung của nc: huyVatLieu(nc) dọn.
    },
  };
}
