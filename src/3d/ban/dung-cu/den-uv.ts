// Đèn UV cầm tay (P3, V15): thân nhựa xám bo cạnh, quai cùng nhựa, mặt dưới là cửa kính Wood tím gần đen, ống đèn
// nằm sau cửa (tím: sóng dài, lam: sóng ngắn). Mặt trước có công tắc gạt và nhãn "dài / ngắn" (nhãn chỉ hiện khi dùng).
// Gốc toạ độ ở tâm thân (như V14) để tư thế nghỉ/dùng của bo-cuc.ts giữ nguyên.
// Draw call: thân + quai + cần gạt 1 (gộp khi nghỉ; đang dùng thì 3), cửa Wood 1, ống đèn 1, nhãn 1, bóng 1; khi bật thêm vệt sáng trên nỉ 1 và
// nón sáng 1 (bậc Cao, Vừa) = tối đa 9 (mục 3.8: tăng ≤ 2).
//
// Đợt hiệu ứng 3D (A7, mục 3.8, chỉ phần dụng cụ):
// - Bật: ống đèn nháy 2 lần trong 200 ms (trang trí, như ống huỳnh quang mồi) rồi sáng dần; tắt: tắt trong 120 ms.
//   Chỉ chạy khi người chơi gạt công tắc; giảm chuyển động: sáng/tắt ngay, không nháy.
// - Nón sáng dưới cửa Wood (cộng màu, depthWrite false; bậc Cao, Vừa) và vệt tròn trên tấm nỉ (mọi bậc), màu ánh UV
//   bão hoà thấp của den.ts, độ đậm theo độ sáng ống đèn. Cả hai dùng MeshBasicMaterial có map + trong suốt (cùng
//   biến thể shader với vệt đỏ của hieu-ung/index.ts) và chỉ hiện khi đèn sáng: tắt thì không tốn draw call.
// - SpotLight UV chiếu đá nằm ở nen/den.ts (A5); đá phát quang do hieu-ung/index.ts (một chủ emissive).
// Độ sáng ống đèn do file này ghi (capNhat chạy sau lớp ghép trong cùng khung).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LOP, type Bac, type DungCu3D, type NguCanh, type SongUV, type VatLieuChung } from '../../hop-dong';
import { veChu } from '../../nen/chu-canvas';
import { ANH_UV, ONG_UV } from '../../nen/den';
import { DAY_LOT } from '../ban-go';
import { bong, bongDuoi, dat, gop, goiDungCu, khongBong, laNhan, luoi, taoVatLieuRieng } from './chung';

/** Góc cần gạt: nghiêng về chữ của sóng đang chọn. */
const GOC_GAT: Record<SongUV, number> = { dai: 0.5, ngan: -0.5 };

/** Nhịp bật/tắt (trang trí, không phải số đo). */
export const NHIP_DEN_UV = {
  /** Hai lần nháy trong 200 ms: [bắt đầu sáng, bắt đầu tắt] ms, rồi sáng dần từ 200 ms. */
  nhay: [[0, 45], [95, 140]] as const,
  msNhay: 200,
  /** Sáng dần sau nháy, tới 95% sau ≈ 250 ms. */
  tauSang: 0.085,
  /** Tắt: 120 ms tới 95%. */
  tauTat: 0.04,
  ongTat: 0.12,
  ongBat: 4,
  /** Độ đục tối đa của nón và vệt trên nỉ (đá phát quang phải là chỗ sáng nhất). */
  ducNon: 0.07,
  ducVet: 0.32,
} as const;

/**
 * Mức sáng ống đèn 0–1 tại t ms sau khi gạt bật (hàm thuần, cho test). Trong 200 ms đầu nháy hai lần, sau đó tiến
 * về 1 theo hàm mũ. giam = true: 1 ngay.
 */
export function mucOngBat(tMs: number, giam = false): number {
  if (giam) return 1;
  const N = NHIP_DEN_UV;
  if (tMs < N.msNhay) {
    for (const [a, b] of N.nhay) if (tMs >= a && tMs < b) return 0.55;
    return 0;
  }
  return 1 - Math.exp(-(tMs - N.msNhay) / 1000 / N.tauSang);
}

export type DenUv3D = DungCu3D & {
  /** Gạt công tắc. Bật: ống đèn nháy rồi sáng, nón và vệt sáng hiện; tắt: tắt trong 120 ms. Sóng đổi màu ngay. */
  datUv(bat: boolean, song: SongUV): void;
  /** Vật liệu ống đèn (độ sáng do capNhat của file này ghi). */
  vlOng: THREE.MeshStandardMaterial;
  /** Mức sáng hiện tại của ống 0–1 (cho đèn nhấn, HUD). */
  mucSang(): number;
  /**
   * Hướng (thế giới, đơn vị) từ điểm `diem` tới cửa Wood, ghi vào out. Dùng cho phát quang có chiều sâu của vật liệu
   * đá (vat-lieu-da.ts datPhatQuangSau): mặt đá quay về đèn sáng hơn.
   */
  huongToiDen(diem: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
};

/** Dải dọc: alpha cao ở trên (sát cửa Wood), mờ dần xuống dưới, mép mềm. */
function taoTexNon(): THREE.DataTexture {
  const w = 4, h = 64;
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const v = y / (h - 1); // 0 dưới, 1 trên (uv.y của CylinderGeometry)
    const a = Math.pow(v, 1.4) * Math.min(1, (1 - v) * 12);
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Vệt tròn mềm (smoothstep), rìa sáng hơn một chút như vệt đèn qua cửa kính. */
function taoTexVet(px = 64): THREE.DataTexture {
  const d = new Uint8Array(px * px * 4);
  const c = (px - 1) / 2;
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const r = Math.hypot((x - c) / c, (y - c) / c);
      const v = Math.max(0, 1 - r);
      const a = v * v * (3 - 2 * v) * (0.85 + 0.15 * Math.sin(Math.min(1, r) * Math.PI));
      const i = (y * px + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255;
      d[i + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(d, px, px, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Nón đơn vị: đỉnh (miệng cửa Wood, elip dẹt) ở y = 0, đáy (elip rộng) ở y = −1. */
function hinhNon(): THREE.BufferGeometry {
  const h = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true);
  const p = h.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const tren = p.getY(i) > 0;
    p.setXYZ(i, p.getX(i) * (tren ? 0.5 : 0.62), p.getY(i) - 0.5, p.getZ(i) * (tren ? 0.12 : 0.5));
  }
  h.computeVertexNormals();
  return h;
}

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
  const ongUv = new THREE.MeshStandardMaterial({ color: '#2a1f44', emissive: ONG_UV.dai.clone(), emissiveIntensity: NHIP_DEN_UV.ongTat });
  const ong = luoi(dat(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 16), [0, -0.1, 0], [0, 0, Math.PI / 2]), ongUv, 'ong');
  ong.userData.boQuaSang = true; // màu, độ sáng do file này

  // Cửa kính Wood: tím gần đen, trong mờ để thấy ống đèn khi bật.
  const cua = luoi(dat(new RoundedBoxGeometry(1.12, 0.03, 0.3, 2, 0.012), [0, -0.135, 0]), new THREE.MeshPhysicalMaterial({
    color: '#22123a', roughness: 0.08, metalness: 0, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.05,
    envMapIntensity: 1.4, depthWrite: false,
  }), 'cuaWood');

  // Quai trên lưng và cần gạt (quay quanh trục z ở giữa đế công tắc) cùng nhựa xám với thân: v5 (3D-Đ9) bỏ cao su,
  // crôm riêng để khi nghỉ cả đèn gộp thành một lần vẽ đục (chung.ts taoGopNghi gộp theo vật liệu).
  const quai = luoi(dat(new THREE.TorusGeometry(0.28, 0.045, 10, 28, Math.PI), [0, 0.12, 0]), nhua, 'quai');
  const can = luoi(dat(new RoundedBoxGeometry(0.03, 0.12, 0.03, 2, 0.01), [0, 0.06, 0]), nhua, 'canGat');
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

  // ---- Nón sáng và vệt trên nỉ (chỉ hiện khi ống sáng) ----
  const texNon = taoTexNon();
  const texVet = taoTexVet();
  const vlNon = new THREE.MeshBasicMaterial({
    map: texNon, color: ANH_UV.dai.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const non = new THREE.Mesh(hinhNon(), vlNon);
  non.name = 'nonUv';
  non.position.y = -0.15;
  non.renderOrder = LOP.KINH; // sau nắp độ sâu của mẫu: phần nón sau viên đá bị che
  const hinhVet = new THREE.PlaneGeometry(1, 1);
  hinhVet.rotateX(-Math.PI / 2);
  const vlVet = new THREE.MeshBasicMaterial({
    map: texVet, color: ANH_UV.dai.clone(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const vet = new THREE.Mesh(hinhVet, vlVet);
  vet.name = 'vetUv';
  vet.renderOrder = LOP.DUNG_CU;
  for (const m of [non, vet]) {
    m.visible = false;
    m.frustumCulled = false;
    m.userData.boQuaHop = true; // không tính vào hộp bao, hitbox, khung tập trung
    m.userData.boQuaSang = true;
    m.userData.texRieng = true; // huy() của goiDungCu dispose map
  }

  g.add(than, ong, cua, quai, congTac, nhanChu, non, vet);
  bong(g);
  khongBong(ong, cua, nhanChu, non, vet);
  const b = bongDuoi(nc, 1.5, 0.6, 'chu-nhat', 0.55);
  b.position.y = -0.15; // dưới cửa Wood (gốc ở tâm thân)
  g.add(b);

  let song: SongUV = 'dai';
  let bat = false;
  let bac: Bac = nc.bac;
  /** Mức sáng ống 0–1 hiện tại; tBat: ms kể từ lúc gạt bật (−1 = đang tắt). */
  let muc = 0;
  let tBat = -1;
  let dong = false;
  const vTam = new THREE.Vector3();
  const vDay = new THREE.Vector3();

  /** Đặt nón chạm tấm nỉ và vệt ngay dưới đèn (đèn do bo-cuc.ts đặt, có thể đang di chuyển). */
  function datNonVet() {
    g.updateWorldMatrix(true, false);
    vTam.setFromMatrixPosition(g.matrixWorld);
    vDay.set(vTam.x, DAY_LOT + 0.004, vTam.z);
    g.worldToLocal(vDay);
    const s = g.getWorldScale(vTam).y || 1;
    vet.position.copy(vDay);
    const coVet = 1.15 / s;
    vet.scale.set(coVet, 1, coVet * 0.8);
    const dai = Math.max(0.05, non.position.y - vDay.y);
    non.scale.set(1, dai, 1);
  }

  function apMuc() {
    const N = NHIP_DEN_UV;
    ongUv.emissiveIntensity = N.ongTat + (N.ongBat - N.ongTat) * muc;
    const hien = muc > 0.003;
    vlVet.opacity = N.ducVet * muc;
    vet.visible = hien;
    vlNon.opacity = N.ducNon * muc;
    non.visible = hien && bac !== 'thap';
    if (hien) datNonVet();
  }

  function apSong() {
    ongUv.emissive.copy(ONG_UV[song]);
    vlNon.color.copy(ANH_UV[song]);
    vlVet.color.copy(ANH_UV[song]);
    congTac.rotation.z = GOC_GAT[song];
  }

  const dc = goiDungCu(nc, 'uv', g, { nhan: [nhanChu], boPhan: { ong, congTac, cuaWood: cua, quai, non, vet } });
  return {
    ...dc,
    vlOng: ongUv,
    mucSang: () => muc,
    huongToiDen(diem, out) {
      g.updateWorldMatrix(true, false);
      g.localToWorld(out.set(0, -0.135, 0)).sub(diem);
      return out.lengthSq() > 1e-12 ? out.normalize() : out.set(0, 1, 0);
    },
    /** Sóng đổi màu ống đèn và gạt cần (tức thì: cảm giác công tắc). */
    datUv(b: boolean, s: SongUV) {
      if (s !== song) {
        song = s;
        apSong();
      }
      if (b !== bat) {
        bat = b;
        if (nc.giam.matches) {
          tBat = bat ? 0 : -1;
          muc = bat ? 1 : 0;
          dong = false;
        } else {
          tBat = bat ? 0 : -1;
          dong = true;
          nc.giuVe('den-uv', true);
        }
      }
      apMuc();
      nc.yeuCauVe();
    },
    capNhat(dt: number) {
      if (!dong) {
        // Giữ độ sáng ống (lớp ghép có thể ghi đè trong khung) và bám nón/vệt theo đèn khi đèn đang di chuyển.
        if (muc > 0.003 || ongUv.emissiveIntensity !== NHIP_DEN_UV.ongTat) apMuc();
        return false;
      }
      const N = NHIP_DEN_UV;
      if (bat) {
        tBat += dt * 1000;
        const dich = mucOngBat(tBat);
        // Sau pha nháy, sáng dần từ mức đang có (bật lại khi chưa tắt hẳn không tối sập).
        muc = tBat < N.msNhay ? dich : Math.max(muc, dich);
        if (tBat >= N.msNhay && muc > 0.999) { muc = 1; dong = false; }
      } else {
        muc *= Math.exp(-dt / N.tauTat);
        if (muc < 0.003) { muc = 0; dong = false; }
      }
      apMuc();
      if (!dong) nc.giuVe('den-uv', false);
      nc.yeuCauVe();
      return dong;
    },
    doiBac(b: Bac) {
      bac = b;
      apMuc();
    },
    huy() {
      nc.giuVe('den-uv', false);
      dc.huy(); // dispose hình, vật liệu, texture riêng (texRieng)
    },
  };
}
