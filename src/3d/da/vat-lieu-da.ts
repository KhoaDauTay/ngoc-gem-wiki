// Vật liệu viên đá. Đường chính là MeshPhysicalMaterial (mọi bậc, cũng là fallback của khúc xạ BVH):
//   - màu đá trong suốt nằm ở độ hấp thụ (attenuation); attenuationDistance tự bù theo tỉ lệ hiển thị nên ruby,
//     sapphire, ngọc lục bảo giữ màu khi đổi từ toàn bàn sang kính lúp (datTiLe để ép tay);
//   - tán sắc = dispersionTuBG(số B–G trong bài, chiết suất); bài không có số → 0 (không bịa);
//   - bậc Thấp: không transmission, chỉ phản chiếu môi trường theo chiết suất;
//   - cabochon: thân mờ, clearcoat, ánh sáng "quấn" (wrap) giả tán xạ dưới bề mặt; mắt mèo, sao qua hieu-ung.ts;
//   - khối thô: nhám, bề mặt sần (normal map nhiễu sinh bằng code);
//   - giữa hai kính phân cực và dưới đèn UV: tắt khúc xạ, màu phát ra do người chơi điều khiển, UV dùng emissive 1,8.
// Bậc Cao + đá giác trong suốt: thử khúc xạ BVH (khuc-xa-bvh.ts, import động, chunk riêng); lỗi thì giữ MeshPhysical.
//
// Thứ tự vẽ (chế độ tập trung, bao thể theo độ sâu): viên đá KHÔNG ghi độ sâu khi còn nhìn xuyên được
// (đá trong suốt ở danh sách transmissive, đá đục và shader BVH ở danh sách trong suốt), nên bao thể bên trong
// (bao-the.ts, depthTest: true) vẫn bị nhẫn, chấu, dụng cụ che đúng chiều sâu mà không bị mặt đá che.
// Sau bao thể, một "nắp độ sâu" (mesh con chỉ ghi depth, renderOrder LOP.NAP đặt thẳng trên mesh, groupOrder 0) điền lại
// độ sâu mặt trước của đá, để nhãn và mọi thứ vẽ sau nằm phía sau mẫu bị mẫu che.
import * as THREE from 'three';
import { LOP, type Bac, type KhoiDa, type MaDungCu, type NguCanh, type ThongSoDa, type VatLieuDa } from '../hop-dong';
import type { BoLerp } from '../nen/hoat-canh';
import { dispersionTuBG } from './tan-sac';
import { ganHieuUng, type HieuUngVatLieu } from './hieu-ung';

const TRANG = new THREE.Color('#fff');
/** Cự ly hấp thụ ở tỉ lệ 1 (đơn vị cục bộ của đá). 0,8 ở tỉ lệ 0,62 của V14 → giữ màu V14 ở góc toàn bàn. */
const CU_LY_GOC = 1.29;
/** Phát quang dưới UV (đặc tả 1,5–2). */
const UV_SANG = 1.8;
/** Độ "quấn" ánh sáng của cabochon (giả tán xạ dưới bề mặt). */
const WRAP = 0.4;

export type CheDoDa = 'thuong' | 'phan-cuc' | 'uv';

export type VatLieuDaV14 = VatLieuDa & {
  /** Vật liệu MeshPhysical (mesh dựng bằng vật liệu này; khi BVH sẵn sàng, mesh được đổi sang shader BVH tự động). */
  vatLieu: THREE.MeshPhysicalMaterial;
  /** Độ truyền qua gốc (0 = đục). */
  truyenQuaGoc: number;
  mauGoc: THREE.Color;
  /** Màu bề mặt đá trong suốt (gần trắng). */
  mauBeMat: THREE.Color;
  /** Màu phát sáng giữa hai kính phân cực. */
  mauPC: THREE.Color;
  /** Vật liệu đang gắn trên mesh (MeshPhysical hoặc shader BVH). */
  readonly vatLieuHien: THREE.Material;
  /**
   * Gắn mesh của viên đá: đặt renderOrder, thêm nắp độ sâu, cho phép đổi sang shader BVH.
   * Không gọi thì tự gắn ở khung vẽ đầu tiên (qua onBeforeRender).
   */
  ganMesh(m: THREE.Mesh): void;
  /** Nhánh vật liệu đá của vòng vẽ V14 (vẫn dùng được; tương đương datCheDo + capNhat). */
  capNhatV14(o: { cheDo: MaDungCu | 'nghi'; toi: boolean; uvCoMau: boolean; mauUv: THREE.Color; sangPC: number; k: number; l: BoLerp }): void;
  /** Có hiệu ứng mắt mèo / sao không (thông tin cho lớp ghép). */
  hieuUng: boolean;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Hàm tải BVH của từng vật liệu (taoVatLieuDa chờ nó). */
const TAI_BVH = new WeakMap<object, () => Promise<void>>();

/** Normal map nhiễu cao tần cho mặt vỡ của khối thô (64 px, hạt giống cố định, không tải file). */
function taoNhieuNormal(): THREE.DataTexture {
  const n = 64;
  const d = new Uint8Array(n * n * 4);
  let s = 12345;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const h = new Float32Array(n * n);
  for (let i = 0; i < h.length; i++) h[i] = r();
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = y * n + x;
      const dx = h[y * n + ((x + 1) % n)] - h[y * n + ((x + n - 1) % n)];
      const dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x];
      const nx = -dx * 0.9, ny = -dy * 0.9, nz = 1;
      const l = Math.hypot(nx, ny, nz);
      d[i * 4] = ((nx / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 1] = ((ny / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 2] = ((nz / l) * 0.5 + 0.5) * 255;
      d[i * 4 + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

/** Đá có được dùng shader khúc xạ BVH không (đá giác trong suốt, không mài tròn, không quá tối, không thô). */
export function hopKhucXa(ts: ThongSoDa, khoi: KhoiDa): boolean {
  if (ts.tho || khoi.mai) return false;
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(ts.mau).getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.l >= 0.12 && ts.kieu !== 'anh-trang' && ts.kieu !== 'opal';
}

/**
 * Dựng vật liệu ngay (đồng bộ). nc (tuỳ chọn) cho bậc chất lượng và khúc xạ BVH chạy nền ở bậc Cao:
 * có nc và bậc Cao thì shader BVH được tải lười, mesh đổi sang khi sẵn sàng (gọi nc.yeuCauVe()).
 */
export function taoVatLieuDaDongBo(ts: ThongSoDa, khoi: KhoiDa, nc?: NguCanh): VatLieuDaV14 {
  const { mai } = khoi;
  const laTho = ts.tho;
  let bac: Bac = nc?.bac ?? 'vua';
  const coNen = nc ? nc.canh.background != null : true; // Kho: nền trong suốt
  const mauGoc = new THREE.Color(ts.mau);
  const hsl = { h: 0, s: 0, l: 0 };
  mauGoc.getHSL(hsl, THREE.SRGBColorSpace); // độ sáng theo sRGB (như mắt thấy); V14 đo trong không gian tuyến tính nên đá lục, lam đậm bị coi là đen
  const toiDen = hsl.l < 0.12; // đá đen/rất sẫm: không cho ánh sáng đi qua
  const iorThat = ts.ior ?? 1.55;
  const ior = Math.min(2.333, Math.max(1.3, iorThat));
  const thau = !mai && !toiDen;
  const laAnhTrang = ts.kieu === 'anh-trang';
  const laOpal = ts.kieu === 'opal';
  const truyenQuaDay = laTho ? (thau ? 0.35 : 0) : thau ? 1 : laAnhTrang ? 0.3 : laOpal ? 0.35 : 0;
  const truyenQuaBac = (b: Bac) => (b === 'thap' ? 0 : truyenQuaDay);
  let truyenQuaGoc = truyenQuaBac(bac);
  const tanSac = thau && !laTho ? dispersionTuBG(ts.tanSac, iorThat) : 0;
  const mauBeMat = mauGoc.clone().lerp(TRANG, 0.12);
  const mauPC = mauGoc.clone().lerp(TRANG, 0.5);
  const nhieu = laTho ? taoNhieuNormal() : null;

  const vatLieu = new THREE.MeshPhysicalMaterial({
    // Màu của đá trong suốt nằm ở độ hấp thụ (attenuation), bề mặt gần trắng để giác phản chiếu sạch.
    color: truyenQuaGoc > 0.5 ? mauBeMat : mauGoc,
    transmission: truyenQuaGoc,
    ior,
    thickness: 1.4,
    attenuationColor: mauGoc,
    attenuationDistance: CU_LY_GOC * 0.62,
    dispersion: tanSac,
    roughness: laTho ? 0.7 : mai ? (laAnhTrang ? 0.5 : 0.4) : 0.0,
    metalness: toiDen && !mai ? 0.25 : 0,
    clearcoat: mai ? 1 : 0,
    clearcoatRoughness: 0.03,
    sheen: ts.kieu === 'ngoc-trai' ? 1 : laAnhTrang ? 0.8 : 0,
    sheenColor: laAnhTrang ? '#a9c8ff' : '#f6e8ff',
    sheenRoughness: laAnhTrang ? 0.5 : 1,
    iridescence: ts.kieu === 'ngoc-trai' ? 0.6 : laOpal ? 1 : 0,
    specularIntensity: 1,
    envMapIntensity: thau ? 2.4 : 1.4,
    flatShading: !mai,
    emissive: '#000000',
    normalMap: nhieu,
    normalScale: new THREE.Vector2(0.6, 0.6),
  });

  // ---- Bản vá shader: wrap lighting cho cabochon, dải mắt mèo / sao ----
  const hu: HieuUngVatLieu | null = ganHieuUng(ts.kieu);
  const vaWrap = mai && !laTho;
  if (vaWrap || hu) {
    vatLieu.onBeforeCompile = (s) => {
      if (vaWrap) {
        // Quấn sáng phần khuếch tán: max(0,(N·L+w)/(1+w)) thay N·L (sửa đúng một dòng của RE_Direct_Physical, three r181);
        // phần phản xạ gương giữ nguyên. Không tìm thấy dòng (three đổi) thì bỏ qua, không hỏng shader.
        s.fragmentShader = s.fragmentShader.replace(
          '#include <lights_physical_pars_fragment>',
          `#define DA_WRAP ${WRAP.toFixed(2)}
` + THREE.ShaderChunk.lights_physical_pars_fragment.replace(
            'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
            'reflectedLight.directDiffuse += saturate( ( dot( geometryNormal, directLight.direction ) + DA_WRAP ) / ( 1.0 + DA_WRAP ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );',
          ),
        );
      }
      hu?.va(s);
    };
    vatLieu.customProgramCacheKey = () => `da:${vaWrap ? 'w' : ''}:${hu?.khoa ?? ''}`;
  }

  // ---- Trạng thái chế độ (datCheDo / capNhatV14 dùng chung) ----
  let cheDo: CheDoDa = 'thuong';
  let sangPC = 0;
  const mauUv = new THREE.Color();
  let coMauUv = false;
  let tiLeTay: number | null = null;

  // ---- Mesh, nắp độ sâu, BVH ----
  let mesh: THREE.Mesh | null = null;
  let nap: THREE.Mesh | null = null;
  const vlNap = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true });
  let bvh: THREE.ShaderMaterial | null = null;
  let bvhHuy: (() => void) | null = null;
  let huaBvh: Promise<void> | null = null;
  let daHuy = false;
  const hopBvh = hopKhucXa(ts, khoi);

  const dongDoSau = () => {
    // Đá còn nhìn xuyên được (transmission > 0, hay đá đục vẽ trong danh sách trong suốt): không ghi độ sâu.
    vatLieu.depthWrite = !(vatLieu.transmission > 0 || vatLieu.transparent);
  };
  // Đá đục (không bao giờ có transmission): vẽ trong danh sách trong suốt, sau vật đục, để bao thể và nắp độ sâu
  // vẽ sau nó. Đá trong suốt giữ transparent = false (danh sách transmissive), tránh alpha của RT khúc xạ.
  const datDanhSach = () => {
    vatLieu.transparent = truyenQuaGoc === 0 && coNen;
    vatLieu.opacity = 1;
    vatLieu.needsUpdate = true;
    dongDoSau();
  };
  datDanhSach();

  function ganMesh(m: THREE.Mesh) {
    if (mesh === m) return;
    mesh = m;
    m.renderOrder = LOP.MAU;
    // Kho cũng cần nắp: bóng tiếp xúc trong suốt phía sau đá không được hoà lên mặt đá trong suốt.
    nap?.removeFromParent();
    // Mesh (không bọc Group): Group có renderOrder sẽ đặt groupOrder, đẩy nắp xuống cuối danh sách, vô tác dụng.
    const n = new THREE.Mesh(m.geometry, vlNap);
    n.renderOrder = LOP.NAP; // sau bao thể và điểm loé, trước kính dụng cụ, hiệu ứng, nhãn
    n.raycast = () => {};
    n.castShadow = false;
    n.receiveShadow = false;
    nap = n;
    m.add(nap);
  }

  const thuocTiLe = (o: THREE.Object3D) => {
    const e = o.matrixWorld.elements;
    return Math.hypot(e[0], e[1], e[2]);
  };
  vatLieu.onBeforeRender = (_r, _s, _c, _g, obj) => {
    if (!mesh && (obj as THREE.Mesh).isMesh) ganMesh(obj as THREE.Mesh);
    // Bù cự ly hấp thụ theo tỉ lệ hiển thị: quãng tia trong three = thickness × tỉ lệ, nên chia cùng tỉ lệ thì
    // màu (hấp thụ trên quãng đi) không đổi khi đá phóng to hay thu nhỏ.
    const k = tiLeTay ?? thuocTiLe(obj);
    if (k > 0) vatLieu.attenuationDistance = CU_LY_GOC * k;
  };

  const muonBvh = () => !!bvh && bac === 'cao' && cheDo === 'thuong';
  function capVatLieuMesh() {
    if (!mesh) return;
    const dich = muonBvh() ? bvh! : vatLieu;
    if (mesh.material !== dich) {
      mesh.material = dich;
      nc?.yeuCauVe();
    }
  }

  function taiBvh(): Promise<void> {
    if (huaBvh) return huaBvh;
    if (!nc || bac !== 'cao' || !hopBvh || bvh || daHuy) return Promise.resolve();
    huaBvh = import('./khuc-xa-bvh')
      .then((m) => m.taoKhucXa(nc, khoi, ts))
      .then((sm) => {
        huaBvh = null;
        if (!sm) return;
        if (daHuy || bac !== 'cao') { sm.dispose(); return; }
        bvh = sm;
        bvhHuy = () => sm.dispose();
        capVatLieuMesh();
        nc.yeuCauVe();
      })
      .catch((e) => {
        huaBvh = null;
        baoLoiBvh(e);
      });
    return huaBvh;
  }

  // ---- Áp chế độ (một bước lerp với hệ số k) ----
  function apDung(k: number, l?: BoLerp): boolean {
    const toi = cheDo === 'uv';
    // Giữa hai kính phân cực và dưới đèn UV, ánh sáng đi qua đá do người chơi điều khiển (sáng/tối, phát quang),
    // nên tắt khúc xạ để màu phát ra đọc được. Gần tới đích thì gán thẳng (0 thật thì three bỏ lượt vẽ khúc xạ).
    const dichT = cheDo === 'phan-cuc' || toi ? 0 : truyenQuaGoc;
    const dT = Math.abs(dichT - vatLieu.transmission);
    l?.ghi(dT);
    // (MeshPhysicalMaterial tự tăng version khi transmission qua 0, three đổi chương trình đúng lúc.)
    vatLieu.transmission = dT < 1e-3 ? dichT : lerp(vatLieu.transmission, dichT, k);
    dongDoSau();
    let dong = dT >= 1e-3;
    const Le = (a: number, b: number) => {
      if (l) return l.L(a, b, k);
      const d = Math.abs(b - a);
      if (d < 1e-3) return b;
      dong = true;
      return lerp(a, b, k);
    };
    if (toi && coMauUv) {
      // Cùng cách ghi với hiệu ứng phát quang P10 (emissive = màu × 1,8, cường độ 1): khi P10 tăng dần xong và
      // trả quyền ghi về đây, độ sáng không nhảy (trước đây cường độ bị kéo từ 1 lên 1,8: tụt sáng rồi lên lại).
      vatLieu.emissive.copy(mauUv).multiplyScalar(UV_SANG);
      vatLieu.emissiveIntensity = Le(vatLieu.emissiveIntensity, 1);
      vatLieu.color.copy(mauGoc).multiplyScalar(0.3);
    } else if (cheDo === 'phan-cuc') {
      vatLieu.emissive.copy(mauPC);
      vatLieu.emissiveIntensity = sangPC * 1.4;
      vatLieu.color.copy(mauGoc).multiplyScalar(0.15 + sangPC * 0.85);
    } else {
      vatLieu.emissiveIntensity = Le(vatLieu.emissiveIntensity, 0);
      vatLieu.color.copy(truyenQuaGoc > 0.5 ? mauBeMat : mauGoc);
    }
    hu?.datCuongDo(cheDo === 'thuong' ? 1 : 0);
    capVatLieuMesh();
    return dong;
  }

  const ketQua: VatLieuDaV14 = {
    vatLieu, mauGoc, mauBeMat, mauPC,
    get truyenQuaGoc() { return truyenQuaGoc; },
    get vatLieuHien() { return (mesh?.material as THREE.Material | undefined) ?? vatLieu; },
    get khucXa() { return !!mesh && !!bvh && mesh.material === bvh; },
    hieuUng: !!hu,
    ganMesh,
    datTiLe(k: number) { tiLeTay = k > 0 ? k : null; },
    datCheDo(c, t) {
      cheDo = c;
      if (t?.sang != null) sangPC = t.sang;
      if (t && 'mauUv' in t) {
        coMauUv = !!t.mauUv;
        if (t.mauUv) mauUv.set(t.mauUv);
      }
      capVatLieuMesh();
      nc?.yeuCauVe();
    },
    capNhat(dt: number) {
      const k = 1 - Math.exp(-Math.max(0, dt) * 10);
      return apDung(nc?.giam.matches ? 1 : k);
    },
    capNhatV14({ cheDo: cd, toi, uvCoMau, mauUv: mUv, sangPC: s, k, l }) {
      cheDo = toi ? 'uv' : cd === 'phan-cuc' ? 'phan-cuc' : 'thuong';
      sangPC = s;
      coMauUv = uvCoMau;
      mauUv.copy(mUv);
      apDung(k, l);
    },
    doiBac(b: Bac) {
      if (b === bac) return;
      bac = b;
      const moi = truyenQuaBac(b);
      if (moi !== truyenQuaGoc) {
        truyenQuaGoc = moi;
        vatLieu.transmission = cheDo === 'thuong' ? moi : 0;
        datDanhSach();
      }
      if (b !== 'cao' && bvh) {
        if (mesh && mesh.material === bvh) mesh.material = vatLieu;
        bvhHuy?.();
        bvh = null;
        bvhHuy = null;
      }
      void taiBvh();
      nc?.yeuCauVe();
    },
    huy() {
      daHuy = true;
      if (mesh && bvh && mesh.material === bvh) mesh.material = vatLieu;
      nap?.removeFromParent();
      nap = null;
      vlNap.dispose();
      bvhHuy?.();
      bvh = null;
      hu?.huy();
      nhieu?.dispose();
      vatLieu.dispose();
    },
  };
  TAI_BVH.set(ketQua, taiBvh);
  void taiBvh();
  return ketQua;
}

let daBaoLoi = false;
function baoLoiBvh(e: unknown) {
  if (daBaoLoi) return;
  daBaoLoi = true;
  console.info('[da-3d] khúc xạ BVH không dùng được, dùng vật liệu thường:', e);
}

/**
 * Vật liệu đá theo hợp đồng V15: bậc Cao thử khúc xạ BVH (import động khuc-xa-bvh.ts, chunk riêng);
 * lỗi thì dùng MeshPhysical, không ném lỗi. Promise xong khi BVH đã sẵn (hoặc đã biết là không dùng).
 */
export async function taoVatLieuDa(nc: NguCanh, ts: ThongSoDa, khoi: KhoiDa): Promise<VatLieuDaV14> {
  const v = taoVatLieuDaDongBo(ts, khoi, nc);
  try {
    await TAI_BVH.get(v)?.();
  } catch (e) {
    baoLoiBvh(e);
  }
  return v;
}
