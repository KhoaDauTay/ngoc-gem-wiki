// Bao thể trong viên đá (kim, bọt khí, tinh thể, vân tay, vân cong, vết nứt, loé màu, màu tụ, đốm đen, lớp ghép,
// lưới, kim uốn, mặt cát khai, dải màu thẳng, lá sen, khoang hai/ba pha, ống tăng trưởng, tinh thể âm, vành sao Thổ).
//   - depthTest: true. Viên đá không ghi độ sâu khi nhìn xuyên được và có "nắp độ sâu" vẽ SAU bao thể (vat-lieu-da.ts),
//     nên bao thể hiện trong đá nhưng bị nhẫn, chấu, dụng cụ che đúng chiều sâu. renderOrder LOP.BAO_THE (+0,01 mỗi
//     lớp từ sâu lên nông) đặt trên từng mesh, nhóm để 0 (Group có renderOrder đổi groupOrder của three).
//   - Ba lớp theo độ sâu (lop-bao-the.ts). datTieuCu(z): lớp nào lệch tiêu cự thì nhoè:
//       Cao: mỗi lớp lệch vẽ vào một RT ¼ riêng, nhoè đĩa, ghép lại bằng một tấm quay mặt về máy quay ở tâm đá.
//       Vừa: mọi lớp lệch gộp một RT ¼, nhoè một lượt.
//       Thấp: không RT: lớp lệch to ra (uTo quanh tâm từng instance) và nhạt đi; chấm (Points) dùng sprite tròn mềm.
//   - Độ sâu biểu kiến: vật ở sâu d dưới mặt bàn dời lên còn d / RI (bài không ghi RI thì không dời).
//   - Nhân đôi (quyết định 4, chỉ khi bài ghi nhanDoi, bậc Cao và Vừa): bản sao lớp sâu lệch ngang theo lưỡng chiết.
//   - Đèn bút: trường tối (mặc định) bao thể sáng, kim loé vệt sáng; trường sáng bao thể thành bóng, dải màu rõ hơn.
// Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/kinh-lup.md, ke-hoach.md #6, #15, #18):
//   - #6: không còn cửa sổ góc bật/tắt cả bộ. Bao thể khối (tinh thể, bọt, lá sen, khoang, ống) luôn hiện khi nét;
//     chỉ mặt phản xạ (tơ, vết lành, vết nứt, loé màu, cát khai) loé theo pow(max(0, dot(reflect(−L, N), V)), mũ)
//     với L = hướng đèn bút (HUONG_DEN_BUT, hệ máy quay). N quay theo đá nên mỗi đám loé một lúc, theo tay người chơi.
//   - #15: mỗi kiểu dựng bằng InstancedMesh (một draw call mỗi kiểu mỗi lớp) hoặc hình gộp; kim mảnh 1,5–3 px
//     (uniform uDay, không đổi ma trận instance mỗi khung), đám phẳng 0/60/120° khi kim3Huong.
//   - #18: lớp bề mặt (bụi, xước trên mặt bàn) nét ở tam + LECH_BE_MAT; thị sai lớp khi rê chuột (datThiSai).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LOP, type Bac, type BaoThe3D, type KhoiDa, type KieuBaoThe, type NguCanh } from '../hop-dong';
import { donNhom } from '../nen/vat-lieu';
import {
  CUONG_VET_SANG, DO_MO_BAN_SAO, HUONG_DEN_BUT, LECH_BE_MAT, LECH_LOP, MU_PHAN_XA, MU_PHAN_XA_KIM, MU_VET_SANG,
  NEN_PHAN_XA, NET_DU_LOP, NET_MO_LOP, SO_KIM, TI_LE_RT_NHOE, TOI_TRUONG_SANG, TRUONG_SANG_DAI, banKinhNhoe, cachVeLop,
  bocCumKim, dichBieuKien, gocKim, heSoDayKim, heSoHienKimRt, khungBaoThe, lechNhanDoi, lopCuaY, soTheoBac, tamLop, thiSaiLop, type TruongSang,
} from './lop-bao-the';

const LOE_A = new THREE.Color('#3fa0ff');
const LOE_B = new THREE.Color('#ff9a3c');

export type { TruongSang };

/** Thông số quang học của mẫu cho bao thể (MauVat của ban/index.ts có đủ các trường này). */
export type QuangBaoThe = {
  /** Chiết suất mép thấp trong bài; null = không dời độ sâu biểu kiến. */
  ri?: number | null;
  /** Lưỡng chiết bài ghi. */
  luongChiet?: number | null;
  /** Bài có số lưỡng chiết VÀ chữ "nhân đôi" (quyết định 4). */
  nhanDoi?: boolean;
  /** Kim xếp ba hướng 0/60/120° (kim3HuongCa của game/ban.ts). */
  kim3Huong?: boolean;
  /** Kim song song một hướng cho mọi đám. */
  kimSongSong?: boolean;
  /** Mẫu thô (không có mặt bàn): không dựng lớp bề mặt. */
  tho?: boolean;
};

export type BaoTheV14 = BaoThe3D & {
  /** Phần bao thể của vòng vẽ V14: độ hiện của mọi vật liệu, màu loé đổi lam ↔ cam theo góc xoay (radian). */
  capNhatV14(gocYaw: number): void;
  /** Vị trí núm (0–100) làm lớp giữa nét; mặc định 50. */
  datTam(z: number): void;
  /** Trường sáng / trường tối của đèn bút (mặc định 'toi'). */
  datTruong(t: TruongSang): void;
  doiBac(b: Bac): void;
  /** Biên dịch trước chương trình của lượt vẽ RT nhoè (khác lượt chính: không đèn, không tone mapping). */
  chuanBi(): Promise<void>;
  /**
   * Thị sai khi rê chuột (#18): x, y = vị trí con trỏ so với tâm khung, −1…1 (y lên trên). Lớp nông dời cùng chiều,
   * lớp sâu ngược chiều. Giảm chuyển động: bỏ qua. Gọi (0, 0) khi con trỏ rời khung.
   */
  datThiSai(x: number, y: number): void;
  /**
   * Trộn trường tối (0) ↔ trường sáng (1) liên tục, cho tween khi đổi đèn bút (Xưởng kính lúp). datTruong đặt thẳng 0/1.
   * Chỉ đổi uniform và màu vật liệu, không biên dịch lại.
   */
  datTronTruong?(k: number): void;
  /**
   * Hướng tới đèn bút (hệ máy quay, x phải, y lên, máy nhìn −z) thay cho HUONG_DEN_BUT của trường đang chọn: đèn bút đi
   * theo tay người dùng. null = về hướng mặc định. Vectơ không hợp lệ (NaN, dài 0) bị bỏ qua.
   */
  datHuongDen?(v: readonly [number, number, number] | null): void;
  /** Nhân bán kính nhoè của lớp lệch nét (mặc định 1; kính lúp Xưởng dùng > 1 cho độ sâu trường ảnh nông kiểu 10×). */
  datHeSoNhoe?(k: number): void;
  /**
   * K2: bọt khí loé ở mép quay về phía đèn (theo datHuongDen), 0–1. Mặc định 0 = như cũ (bàn thẩm định không gọi);
   * kính hiển vi Xưởng bật khi chiếu ngang. Chỉ đổi uniform, không biên dịch lại.
   */
  datLoeBotTheoDen?(k: number): void;
};

/** Bán kính kim tơ (đơn vị khối) trước khi kẹp bề rộng trên màn (heSoDayKim). */
const BAN_KINH_KIM = 0.0016;
/** Nửa cạnh tấm ghép (đơn vị khối): phủ hết đá (bao thể nằm trong bán kính 0,95) cộng lề nhoè. */
const NUA_TAM_GHEP = 1.25;
/** y đại diện của ba lớp (để tính thị sai). */
const Y_LOP = [0.16, 0, -0.2] as const;
// Biến tạm dùng lại (không cấp phát trong vòng vẽ).
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector2();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const _r = new THREE.Vector3();
const _u = new THREE.Vector3();
const _m = new THREE.Matrix4();
const TRUC_Y = new THREE.Vector3(0, 1, 0);

// ---- Vá vật liệu bao thể: vệt sáng, loé mặt phản xạ (#6), viền bọt, vòng lá sen, co giãn instance ----
type TuyChonVa = {
  /** Vệt sáng cộng (đèn bút) trên kim, tinh thể. */
  vetSang?: boolean;
  /** Mặt phản xạ: độ hiện nền 0–1 khi không loé (NEN_PHAN_XA); thiếu = luôn hiện. */
  phanXa?: number;
  /** Mũ loé (mặc định MU_PHAN_XA). */
  mu?: number;
  /** Viền tối, tâm sáng (bọt, tinh thể âm). */
  bot?: boolean;
  /** Vòng đồng tâm theo uv (lá sen, vành sao Thổ). */
  vong?: boolean;
  /** InstancedMesh: co giãn quanh tâm từng instance (uTo) và bề dày kim (uDay). */
  the?: boolean;
};
/** uBotDen: K2, bọt loé ở phía đèn (0 = tắt, mặc định: hình như cũ; chỉ kính hiển vi Xưởng bật khi chiếu ngang). */
type UniformChung = { uKimDen: { value: THREE.Vector3 }; uKimLoe: { value: number }; uSang: { value: number }; uBotDen: { value: number } };
type UniformRieng = { uTo: { value: number }; uDay: { value: number } };

function khoaVa(t: TuyChonVa) {
  return `bao-the-v2|${t.vetSang ? 1 : 0}|${t.phanXa ?? -1}|${t.mu ?? MU_PHAN_XA}|${t.bot ? 1 : 0}|${t.vong ? 1 : 0}|${t.the ? 1 : 0}`;
}

function vaVatLieu(v: THREE.Material, t: TuyChonVa, uc: UniformChung, ur: UniformRieng) {
  const dn: string[] = [];
  if (t.vetSang) dn.push('#define BT_VET_SANG');
  if (t.phanXa != null) dn.push('#define BT_PHAN_XA', `#define BT_NEN ${t.phanXa.toFixed(3)}`, `#define BT_MU ${(t.mu ?? MU_PHAN_XA).toFixed(1)}`);
  if (t.bot) dn.push('#define BT_BOT');
  if (t.vong) dn.push('#define BT_VONG');
  if (t.the) dn.push('#define BT_THE');
  const dau = dn.join('\n');
  v.onBeforeCompile = (s) => {
    s.uniforms.uKimDen = uc.uKimDen;
    s.uniforms.uKimLoe = uc.uKimLoe;
    s.uniforms.uSang = uc.uSang;
    s.uniforms.uBotDen = uc.uBotDen;
    s.uniforms.uTo = ur.uTo;
    s.uniforms.uDay = ur.uDay;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
${dau}
uniform float uTo;
uniform float uDay;
varying vec3 vBtN;
varying vec3 vBtV;
varying vec2 vBtUv;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef BT_THE
transformed *= uTo;
transformed.xz *= uDay;
#endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec3 nBt = normal;
  #ifdef USE_INSTANCING
  nBt = mat3( instanceMatrix ) * nBt;
  #endif
  vBtN = normalMatrix * nBt; // chuẩn hoá ở fragment (Points không có normal: 0, không dùng)
  vBtV = - mvPosition.xyz;
  vBtUv = uv;
}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
${dau}
uniform vec3 uKimDen;
uniform float uKimLoe;
uniform float uSang;
uniform float uBotDen;
varying vec3 vBtN;
varying vec3 vBtV;
varying vec2 vBtUv;`)
      .replace('#include <opaque_fragment>', `{
  vec3 nB = normalize( vBtN );
  vec3 vB = normalize( vBtV );
  float nv = dot( nB, vB );
  if ( nv < 0.0 ) { nB = -nB; nv = -nv; }
  #ifdef BT_VET_SANG
  float vs = pow( max( 0.0, dot( reflect( -uKimDen, nB ), vB ) ), ${MU_VET_SANG.toFixed(1)} );
  outgoingLight += vec3( 1.0, 0.97, 0.9 ) * ( vs * uKimLoe );
  #endif
  #ifdef BT_PHAN_XA
  float px = pow( max( 0.0, dot( reflect( -uKimDen, nB ), vB ) ), BT_MU );
  diffuseColor.a *= BT_NEN + ( 1.0 - BT_NEN ) * min( 1.0, px * 1.5 );
  #endif
  #ifdef BT_BOT
  float vien = smoothstep( 0.3, 0.85, 1.0 - nv );
  outgoingLight = mix( outgoingLight * mix( 1.0, 0.25, uSang ), vec3( 0.02 ), vien );
  diffuseColor.a *= mix( mix( 0.4, 0.1, uSang ), 1.0, vien );
  if ( uBotDen > 0.0 ) {
    // K2 chiếu ngang: mép bọt quay về phía đèn loé sáng (quy ước trình bày).
    float phia = pow( max( 0.0, dot( nB, normalize( uKimDen ) ) ), 4.0 ) * uBotDen;
    outgoingLight += vec3( 1.0, 0.97, 0.9 ) * ( phia * 1.6 );
    diffuseColor.a = max( diffuseColor.a, min( 1.0, phia ) );
  }
  #endif
  #ifdef BT_VONG
  float rV = length( vBtUv - 0.5 ) * 2.0;
  diffuseColor.a *= ( 0.3 + 0.35 * ( 1.0 + cos( rV * 34.0 ) ) ) * ( 1.0 - smoothstep( 0.8, 1.0, rV ) );
  #endif
}
#include <opaque_fragment>`);
  };
  const khoa = khoaVa(t);
  v.customProgramCacheKey = () => khoa;
}

// ---- Tấm ghép lớp nhoè: đọc RT ¼, nhoè đĩa 12 mẫu + tâm (premultiplied), tone mapping như lượt chính ----
const VS_GHEP = /* glsl */ `
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`;
const FS_GHEP = /* glsl */ `
uniform sampler2D tAnh;
uniform vec2 uManHinh;
uniform vec2 uTexel;
uniform float uBanKinh;
uniform float uBat;
const vec2 DIA[12] = vec2[12](
  vec2(-0.326, -0.406), vec2(-0.840, -0.074), vec2(-0.696, 0.457), vec2(-0.203, 0.621),
  vec2(0.962, -0.195), vec2(0.473, -0.480), vec2(0.519, 0.767), vec2(0.185, -0.893),
  vec2(0.507, 0.064), vec2(0.896, 0.412), vec2(-0.322, -0.933), vec2(-0.792, -0.598)
);
void main() {
  if ( uBat < 0.5 ) discard;
  vec2 uv = gl_FragCoord.xy / uManHinh;
  vec4 c = texture2D( tAnh, uv );
  vec2 r = uTexel * uBanKinh;
  for ( int i = 0; i < 12; i ++ ) c += texture2D( tAnh, uv + DIA[ i ] * r );
  c /= 13.0;
  if ( c.a < 0.002 ) discard;
  gl_FragColor = vec4( c.rgb / c.a, min( 1.0, c.a ) );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Hình gộp: bỏ chỉ số, giữ position/normal/uv (+ color nếu mọi mảnh có), gộp thành một BufferGeometry. */
function gopHinh(ds: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const coMau = ds.every((g) => !!g.attributes.color);
  const chuan = ds.map((g) => {
    const h = g.index ? g.toNonIndexed() : g;
    if (h !== g) g.dispose();
    for (const ten of Object.keys(h.attributes)) {
      if (ten !== 'position' && ten !== 'normal' && ten !== 'uv' && !(coMau && ten === 'color')) h.deleteAttribute(ten);
    }
    h.clearGroups();
    return h;
  });
  const kq = mergeGeometries(chuan, false) ?? new THREE.BufferGeometry();
  for (const g of chuan) g.dispose();
  return kq;
}

/**
 * Dựng lớp bao thể. mau = màu nhận diện của đá (gân màu tụ, dải màu). khoi: lấy mặt bàn (dinh) để tính độ sâu biểu
 * kiến và nhân đôi. quang: RI, lưỡng chiết, cờ nhân đôi, hướng kim của bài (thiếu thì không dời, không nhân đôi,
 * kim một hướng mỗi đám).
 */
export function taoBaoThe(
  nc: NguCanh, ds: KieuBaoThe[], catKhaiRo: boolean, khoi: KhoiDa | null, rand: () => number, mau = '#ffffff',
  quang: QuangBaoThe = {},
): BaoTheV14 {
  const dinh = khoi?.dinh ?? 0.3;
  const baoThe = new THREE.Group();
  const vatLieuBaoThe: THREE.Material[] = [];
  const matLoe: THREE.MeshBasicMaterial[] = [];
  let hien = 0;
  let bac: Bac = nc.bac;
  let truong: TruongSang = 'toi';
  const uc: UniformChung = {
    uKimDen: { value: new THREE.Vector3(...HUONG_DEN_BUT.toi) }, uKimLoe: { value: CUONG_VET_SANG.toi }, uSang: { value: 0 },
    uBotDen: { value: 0 },
  };
  /** Tuỳ chọn vá của từng vật liệu gốc (bản sao theo lớp vá lại với uniform riêng). */
  const vaCua = new Map<THREE.Material, TuyChonVa>();
  const urCua = new Map<THREE.Material, UniformRieng>();
  const va = (v: THREE.Material, t: TuyChonVa) => {
    const ur: UniformRieng = { uTo: { value: 1 }, uDay: { value: 1 } };
    vaVatLieu(v, t, uc, ur);
    vaCua.set(v, t);
    urCua.set(v, ur);
    return v;
  };
  // Chấm tròn mềm cho Points (thay ô vuông của PointsMaterial). Bị donNhom huỷ cùng lớp bao thể.
  const tron = taoChamTron();
  const vl = (m: THREE.ColorRepresentation, them: Partial<THREE.MeshBasicMaterialParameters> = {}, t: TuyChonVa = {}) => {
    const v = new THREE.MeshBasicMaterial({ color: m, transparent: true, opacity: 0, depthWrite: false, ...them });
    // Tấm phẳng hai mặt: một lượt vẽ là đủ (three mặc định vẽ hai lượt cho vật trong suốt DoubleSide).
    if (v.side === THREE.DoubleSide) v.forceSinglePass = true;
    vatLieuBaoThe.push(v);
    va(v, t);
    return v;
  };
  const vlDiem = (m: string, co: number, t: TuyChonVa = {}) => {
    const v = new THREE.PointsMaterial({ color: m, size: co * (tron ? 1.6 : 1), map: tron, transparent: true, opacity: 0, depthWrite: false });
    vatLieuBaoThe.push(v);
    va(v, t);
    return v;
  };
  const diem = (pts: number[], m: string, co: number, t: TuyChonVa = {}, phap?: number[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    if (phap) g.setAttribute('normal', new THREE.Float32BufferAttribute(phap, 3));
    return new THREE.Points(g, vlDiem(m, co, t));
  };
  const trong = () => {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.55;
    return new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 0.4, Math.sin(a) * r);
  };
  const quayNgauNhien = (q: THREE.Quaternion) => q.setFromEuler(new THREE.Euler(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2));

  // ---- Kho dựng: instance theo loại, mảnh hình theo vật liệu; chia lớp khi chốt (mỗi loại một draw call mỗi lớp) ----
  type Loai = { vl: THREE.Material; hinh: THREE.BufferGeometry; ds: { m: THREE.Matrix4; y: number }[]; theoBac: boolean };
  const loai = new Map<string, Loai>();
  const themThe = (ma: string, tao: () => Omit<Loai, 'ds'>, p: THREE.Vector3, q: THREE.Quaternion, s: THREE.Vector3) => {
    let L = loai.get(ma);
    if (!L) { L = { ...tao(), ds: [] }; loai.set(ma, L); }
    L.ds.push({ m: new THREE.Matrix4().compose(p, q, s), y: p.y });
  };
  type Manh = { vl: THREE.Material; ds: { g: THREE.BufferGeometry; y: number }[] };
  const manh = new Map<string, Manh>();
  const themManh = (ma: string, tao: () => THREE.Material, g: THREE.BufferGeometry) => {
    let M = manh.get(ma);
    if (!M) { M = { vl: tao(), ds: [] }; manh.set(ma, M); }
    g.computeBoundingSphere();
    M.ds.push({ g, y: g.boundingSphere ? g.boundingSphere.center.y : 0 });
  };
  const _pp = new THREE.Vector3(), _qq = new THREE.Quaternion(), _ss = new THREE.Vector3();

  // Loại instance dùng chung giữa các kiểu.
  const loaiBot = () => ({ vl: vl('#eef4ff', {}, { bot: true, the: true }), hinh: new THREE.SphereGeometry(1, 14, 10), theoBac: false });
  const loaiTamDen = () => ({ vl: vl('#0a0908', {}, { vetSang: true, the: true }), hinh: new THREE.OctahedronGeometry(1), theoBac: false });
  const vlDia = () => {
    const v = vl('#f6f1de', { side: THREE.DoubleSide }, { vong: true });
    v.userData.he = 0.75;
    return v;
  };
  const themBot = (p: THREE.Vector3, r: number, keo?: THREE.Quaternion, dai = 1) =>
    themThe('bot', loaiBot, p, keo ?? _qq.identity(), _ss.set(r * dai, r, r));

  /** Mặt nứt răng cưa (vết nứt, loé màu): hình đa giác dẹt quay ngẫu nhiên. */
  const matNut = (ma: string, tao: () => THREE.Material) => {
    for (let i = 0; i < 3; i++) {
      const rx = 0.15 + rand() * 0.15, ry = 0.06 + rand() * 0.08, n = 7 + Math.floor(rand() * 4);
      const sh = new THREE.Shape();
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, j = 0.6 + rand() * 0.4;
        if (k === 0) sh.moveTo(Math.cos(a) * rx * j, Math.sin(a) * ry * j);
        else sh.lineTo(Math.cos(a) * rx * j, Math.sin(a) * ry * j);
      }
      const g = new THREE.ShapeGeometry(sh);
      g.applyMatrix4(_m.compose(trong(), quayNgauNhien(_qq), _ss.set(1, 1, 1)));
      themManh(ma, tao, g);
    }
  };
  /** Vết lành dạng vân tay: chấm trên mặt cong yên ngựa, xếp theo đường đồng mức, dày ở giữa thưa ra mép. */
  const vanTay = (m: string) => {
    const pts: number[] = [], phap: number[] = [];
    const a = 0.35 + rand() * 0.3;
    quayNgauNhien(_qq);
    const tam = trong();
    for (let i = 0; i < 520; i++) {
      const u = (rand() - 0.5) * 0.9, w = (rand() - 0.5) * 0.6;
      const r = Math.hypot(u / 0.45, w / 0.3);
      if (r > 1 || Math.abs(Math.sin(Math.hypot(u, w * 1.3) * 48 + Math.atan2(w, u) * 0.5)) < 0.55) continue;
      if (rand() > 1 - 0.7 * r) continue;
      _v.set(u, a * (u * u - w * w), w).applyQuaternion(_qq).add(tam);
      pts.push(_v.x, _v.y, _v.z);
      _v.set(-2 * a * u, 1, 2 * a * w).normalize().applyQuaternion(_qq);
      phap.push(_v.x, _v.y, _v.z);
    }
    baoThe.add(diem(pts, m, 0.018, { phanXa: NEN_PHAN_XA['van-tay'] }, phap));
  };
  /** Khoang lỏng răng cưa (hai/ba pha): viền tối mảnh, lòng nhạt; bọt khí bên trong, ba pha thêm lập phương muối. */
  const khoang = (baPha: boolean) => {
    const so = 3 + Math.floor(rand() * 4);
    for (let i = 0; i < so; i++) {
      const rx = 0.06 + rand() * 0.06, rz = 0.03 + rand() * 0.03, n = 7 + Math.floor(rand() * 3);
      const vo: number[][] = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + (rand() - 0.5) * 0.3, j = k % 2 ? 0.7 + rand() * 0.15 : 0.95 + rand() * 0.1;
        vo.push([Math.cos(a) * rx * j, Math.sin(a) * rz * j]);
      }
      const pos: number[] = [], mauV: number[] = [];
      const LONG = [0.86, 0.9, 0.95, 0.22], VIEN = [0.06, 0.07, 0.08, 0.85];
      const dinhV = (x: number, z: number, c: number[]) => { pos.push(x, 0, z); mauV.push(...c); };
      for (let k = 0; k < n; k++) {
        const [ax, az] = vo[k], [bx, bz] = vo[(k + 1) % n];
        const t = 0.82;
        dinhV(0, 0, LONG); dinhV(ax * t, az * t, LONG); dinhV(bx * t, bz * t, LONG);
        dinhV(ax, az, VIEN); dinhV(bx, bz, VIEN); dinhV(bx * t, bz * t, VIEN);
        dinhV(ax, az, VIEN); dinhV(bx * t, bz * t, VIEN); dinhV(ax * t, az * t, VIEN);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, j) => (j % 3 === 1 ? 1 : 0)), 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0.5), 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(mauV, 4));
      const p = trong();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 1, rand() * Math.PI * 2, (rand() - 0.5) * 1, 'YXZ'));
      g.applyMatrix4(_m.compose(p, q, _ss.set(1, 1, 1)));
      themManh('khoang', () => vl('#ffffff', { side: THREE.DoubleSide, vertexColors: true }), g);
      themBot(_pp.set(rx * 0.35, 0.004, 0).applyQuaternion(q).add(p).clone(), rz * 0.35);
      if (baPha) {
        themThe('lap-phuong', () => ({ vl: vl('#f7f3e8', {}, { vetSang: true, the: true }), hinh: new THREE.BoxGeometry(1, 1, 1), theoBac: false }),
          _pp.set(-rx * 0.35, 0.004, 0).applyQuaternion(q).add(p).clone(), q.clone().multiply(_qq.setFromAxisAngle(TRUC_Y, rand())), _ss.setScalar(rz * 0.5).clone());
      }
    }
  };

  const k3 = !!quang.kim3Huong;
  for (const k of ds) {
    if (k === 'kim') {
      // Tơ: đám phẳng song song mặt bàn, kim ngắn mảnh. kim3Huong / kimSongSong: chung một hướng gốc cho mọi đám.
      const soCum = 2 + Math.floor(rand() * 3);
      const gocChung = rand() * Math.PI;
      const moiCum = Math.round(SO_KIM.cao / soCum);
      const tao = () => {
        const v = vl('#f6ead0', {}, { vetSang: true, phanXa: NEN_PHAN_XA.kim, mu: MU_PHAN_XA_KIM, the: true });
        v.userData.day = true;
        return { vl: v, hinh: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), theoBac: true };
      };
      // Đám đầu ở lớp giữa (nét khi núm ở 50), đám sau xen kẽ nông / sâu; mật độ cố định (bocCumKim, CUM_KIM).
      const cum = bocCumKim(soCum, rand);
      for (let c = 0; c < soCum; c++) {
        const { x: cx, y: cy, z: cz, r: banKinh } = cum[c];
        const goc0 = k3 || quang.kimSongSong ? gocChung : rand() * Math.PI;
        for (let i = 0; i < moiCum; i++) {
          const g = gocKim(goc0, k3, rand()) + (rand() - 0.5) * 0.04;
          const b = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * banKinh;
          _v.set(Math.cos(g), (rand() - 0.5) * 0.06, Math.sin(g)).normalize();
          _qq.setFromUnitVectors(TRUC_Y, _v);
          themThe('kim', tao, _pp.set(cx + Math.cos(b) * rr, cy + (rand() - 0.5) * 0.02, cz + Math.sin(b) * rr), _qq,
            _ss.set(BAN_KINH_KIM, 0.04 + rand() * 0.08, BAN_KINH_KIM));
        }
      }
    } else if (k === 'bot') {
      for (let i = 0; i < 14; i++) themBot(trong(), 0.012 + rand() * 0.028);
    } else if (k === 'tinh-the') {
      const tao = () => ({ vl: vl('#2b2420', {}, { vetSang: true, the: true }), hinh: new THREE.OctahedronGeometry(1), theoBac: false });
      for (let i = 0; i < 8; i++) themThe('tinh-the', tao, trong(), quayNgauNhien(_qq), _ss.setScalar(0.015 + rand() * 0.025));
    } else if (k === 'tinh-the-am') {
      // Hốc âm hình tinh thể chủ (lăng trụ sáu cạnh), viền tối như bọt.
      const tao = () => ({ vl: vl('#f2f6ff', {}, { bot: true, the: true }), hinh: new THREE.CylinderGeometry(1, 1, 1, 6), theoBac: false });
      for (let i = 0; i < 8; i++) {
        const r = 0.02 + rand() * 0.015;
        _qq.setFromEuler(new THREE.Euler((rand() - 0.5) * 0.4, rand() * Math.PI, (rand() - 0.5) * 0.4));
        themThe('tinh-the-am', tao, trong(), _qq, _ss.set(r, r * (1.4 + rand()), r));
      }
    } else if (k === 'van-tay') {
      vanTay('#fff4e0');
    } else if (k === 'tan-du') {
      // Tàn dư chất trợ dung: dạng vân tay nhưng ánh vàng.
      vanTay('#ffe6a8');
    } else if (k === 'van-cong') {
      // Vân cong Verneuil: 10 cung đồng tâm (tâm ngoài đá, cong nhẹ), dải màu đá; vài bọt kéo dài dọc cung.
      const tao = () => {
        const v = vl(new THREE.Color(mau).multiplyScalar(0.55), { side: THREE.DoubleSide });
        v.userData.he = 0.35;
        v.userData.dai = true;
        v.userData.giuMau = true;
        return v;
      };
      const y0 = (rand() - 0.5) * 0.08, xoayY = rand() * Math.PI * 2;
      for (let i = 0; i < 10; i++) {
        const R = 1.5 + i * 0.068, cung = 2 * Math.asin(Math.min(1, 0.55 / R));
        const g = new THREE.TorusGeometry(R, 0.006, 3, 40, cung);
        g.rotateZ(-cung / 2);
        g.rotateX(Math.PI / 2);
        g.translate(-1.85, y0 + (i % 3) * 0.01, 0);
        g.rotateY(xoayY);
        themManh('van-cong', tao, g);
        if (i % 3 === 1) {
          _pp.set(-1.85 + R, y0, (rand() - 0.5) * 0.5).applyAxisAngle(TRUC_Y, xoayY);
          themBot(_pp.clone(), 0.012, new THREE.Quaternion().setFromAxisAngle(TRUC_Y, xoayY + Math.PI / 2), 2.5);
        }
      }
    } else if (k === 'dai-mau-thang') {
      // Dải màu thẳng song song, đổi hướng 120° (nửa lục giác lồng nhau), nằm ngang ở lớp giữa; rõ ở trường sáng.
      const tao = () => {
        const v = vl(new THREE.Color(mau).multiplyScalar(0.6), { side: THREE.DoubleSide });
        v.userData.he = 0.3;
        v.userData.dai = true;
        v.userData.giuMau = true;
        return v;
      };
      const so = 3 + Math.floor(rand() * 3), a0 = rand() * Math.PI * 2;
      const cx = (rand() - 0.5) * 0.3, cz = (rand() - 0.5) * 0.3;
      for (let j = 0; j < so; j++) {
        const R = 0.16 + j * 0.1 + (rand() - 0.5) * 0.02, w = 0.03 + rand() * 0.05, y = -0.02 + (rand() - 0.5) * 0.04;
        for (let c = 0; c < 3; c++) {
          const g0 = a0 + (c * Math.PI) / 3, g1 = a0 + ((c + 1) * Math.PI) / 3;
          const x0 = cx + Math.cos(g0) * R, z0 = cz + Math.sin(g0) * R, x1 = cx + Math.cos(g1) * R, z1 = cz + Math.sin(g1) * R;
          const g = new THREE.PlaneGeometry(Math.hypot(x1 - x0, z1 - z0) + w * 0.6, w);
          g.rotateX(-Math.PI / 2);
          g.rotateY(-Math.atan2(z1 - z0, x1 - x0));
          g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
          themManh('dai-mau-thang', tao, g);
        }
      }
    } else if (k === 'la-sen') {
      // Lá sen: đĩa nứt tròn có vân đồng tâm, tâm là tinh thể đen; nghiêng ≤ 35°.
      const so = 2 + Math.floor(rand() * 3);
      for (let i = 0; i < so; i++) {
        const r = 0.08 + rand() * 0.1, p = trong();
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (rand() - 0.5) * 1.2, 0, (rand() - 0.5) * 1.2));
        const g = new THREE.CircleGeometry(1, 40);
        g.applyMatrix4(_m.compose(p, q, _ss.setScalar(r)));
        themManh('dia', vlDia, g);
        themThe('tam-den', loaiTamDen, p, quayNgauNhien(_qq), _ss.setScalar(r * 0.18));
      }
    } else if (k === 'vanh-sao-tho') {
      // Vành sao Thổ: vành căng phẳng quanh tinh thể đen nhỏ.
      const so = 2 + Math.floor(rand() * 2);
      for (let i = 0; i < so; i++) {
        const r = 0.03 + rand() * 0.025, p = trong();
        const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (rand() - 0.5) * 0.9, 0, (rand() - 0.5) * 0.9));
        const g = new THREE.RingGeometry(0.55, 1, 40);
        g.applyMatrix4(_m.compose(p, q, _ss.setScalar(r * 2.4)));
        themManh('dia', vlDia, g);
        themThe('tam-den', loaiTamDen, p, quayNgauNhien(_qq), _ss.setScalar(r * 0.45));
      }
    } else if (k === 'ba-pha') {
      khoang(true);
    } else if (k === 'hai-pha') {
      khoang(false);
    } else if (k === 'ong') {
      // Ống tăng trưởng: trụ mảnh song song trục c (trục y khối), dày như rừng tre.
      const tao = () => {
        const v = vl('#e6f0ea', {}, { vetSang: true, phanXa: 0.5, mu: MU_PHAN_XA_KIM, the: true });
        v.userData.day = true;
        return { vl: v, hinh: new THREE.CylinderGeometry(1, 1, 1, 5, 1, true), theoBac: true };
      };
      for (let i = 0; i < 48; i++) {
        const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.5;
        _v.set((rand() - 0.5) * 0.08, 1, (rand() - 0.5) * 0.08).normalize();
        _qq.setFromUnitVectors(TRUC_Y, _v);
        themThe('ong', tao, _pp.set(Math.cos(a) * r, (rand() - 0.5) * 0.35, Math.sin(a) * r), _qq,
          _ss.set(BAN_KINH_KIM, 0.2 + rand() * 0.3, BAN_KINH_KIM));
      }
    } else if (k === 'vet-nut') {
      matNut('vet-nut', () => vl('#ffffff', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { phanXa: NEN_PHAN_XA['vet-nut'] }));
    } else if (k === 'loe-mau') {
      // Loé màu ở vết nứt đã lấp: mặt nứt cộng sáng, đổi lam ↔ cam theo góc xoay, loé theo góc phản xạ.
      matNut('loe-mau', () => {
        const v = vl(LOE_A, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { phanXa: NEN_PHAN_XA['loe-mau'] });
        v.userData.he = 0.8;
        v.userData.loe = true;
        return v;
      });
    } else if (k === 'mau-tu') {
      // Màu tụ: gân mảnh sẫm màu đá chạy sát bề mặt.
      const tao = () => vl(new THREE.Color(mau).multiplyScalar(0.4));
      for (let i = 0; i < 9; i++) {
        const a = rand() * Math.PI * 2, y = (rand() - 0.4) * 0.25, r = 0.72 + rand() * 0.08;
        const pts = [0, 1, 2, 3].map((j) => {
          const g = a + j * (0.18 + rand() * 0.1);
          return new THREE.Vector3(Math.cos(g) * r, y + (rand() - 0.5) * 0.08, Math.sin(g) * r);
        });
        themManh('mau-tu', tao, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.005, 4, false));
      }
    } else if (k === 'dom-den') {
      const tao = () => ({ vl: vl('#050403', {}, { the: true }), hinh: new THREE.SphereGeometry(1, 8, 6), theoBac: false });
      for (let i = 0; i < 30; i++) themThe('dom-den', tao, trong(), _qq.identity(), _ss.setScalar(0.008 + rand() * 0.014));
    } else if (k === 'lop-ghep') {
      // Mặt ghép ngang ở vùng gờ: tấm mờ và viền sáng mảnh.
      const so = rand() < 0.5 ? 1 : 2;
      const mo = vl('#dfe8f0', { side: THREE.DoubleSide });
      mo.userData.he = 0.18;
      const vien = vl('#ffffff', { side: THREE.DoubleSide });
      for (let i = 0; i < so; i++) {
        const y = i === 0 ? 0.04 : -0.07;
        for (const [g, v] of [[new THREE.CircleGeometry(0.93, 48), mo], [new THREE.RingGeometry(0.9, 0.95, 64), vien]] as const) {
          const q = new THREE.Mesh(g, v);
          q.rotation.x = -Math.PI / 2;
          q.scale.y = 0.88;
          q.position.y = y;
          baoThe.add(q);
        }
      }
    } else if (k === 'luoi') {
      // Lưới ô lục giác (lưới gà, da rắn, cấu trúc cột): chấm sáng dọc cạnh các ô.
      const pts: number[] = [];
      const a = 0.07, y = 0.12;
      for (let i = -9; i <= 9; i++) {
        for (let j = -6; j <= 6; j++) {
          const cx = a * 1.5 * i, cz = a * Math.sqrt(3) * (j + (Math.abs(i) % 2) / 2);
          if (Math.hypot(cx, cz) > 0.55) continue;
          for (let c = 0; c < 6; c++) {
            const g1 = (c / 6) * Math.PI * 2, g2 = ((c + 1) / 6) * Math.PI * 2;
            for (let s = 0; s < 3; s++) {
              const u = s / 3;
              pts.push(cx + a * (Math.cos(g1) * (1 - u) + Math.cos(g2) * u), y, cz + a * (Math.sin(g1) * (1 - u) + Math.sin(g2) * u));
            }
          }
        }
      }
      baoThe.add(diem(pts, '#fff3d0', 0.012));
    } else if (k === 'kim-uon') {
      const tao = () => vl('#f2e6cc', {}, { vetSang: true });
      for (let i = 0; i < 12; i++) {
        const p0 = trong();
        const pts = [p0];
        let dx = rand() - 0.5, dy = (rand() - 0.5) * 0.3, dz = rand() - 0.5;
        for (let j = 0; j < 3; j++) {
          dx += (rand() - 0.5) * 0.9; dy += (rand() - 0.5) * 0.3; dz += (rand() - 0.5) * 0.9;
          const l = Math.hypot(dx, dy, dz) || 1;
          const q = pts[pts.length - 1];
          pts.push(new THREE.Vector3(q.x + (dx / l) * 0.1, q.y + (dy / l) * 0.1, q.z + (dz / l) * 0.1));
        }
        themManh('kim-uon', tao, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.004, 4, false));
      }
    }
  }
  if (catKhaiRo) {
    // Mặt cát khai: dải loé mờ như gương mỏng (cộng sáng), chỉ hiện rõ khi gặp góc phản xạ.
    const g = new THREE.PlaneGeometry(0.9, 0.45);
    g.applyMatrix4(_m.makeRotationFromEuler(new THREE.Euler(0.5, 0.3, 0.9)));
    themManh('cat-khai', () => {
      const v = vl('#bfe4ff', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }, { phanXa: NEN_PHAN_XA['cat-khai'] });
      v.userData.he = 0.35;
      return v;
    }, g);
  }

  // ---- Chốt kho: mỗi loại / mỗi lớp một mesh; độ sâu biểu kiến nướng vào từng instance, từng mảnh ----
  const xao = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  for (const L of loai.values()) {
    const theoLop: { m: THREE.Matrix4; y: number }[][] = [[], [], []];
    for (const d of xao(L.ds)) theoLop[lopCuaY(d.y)].push(d);
    for (const nhomD of theoLop) {
      if (!nhomD.length) continue;
      const im = new THREE.InstancedMesh(L.hinh, L.vl, nhomD.length);
      let tb = 0;
      nhomD.forEach((d, i) => {
        d.m.elements[13] += dichBieuKien(d.y, dinh, quang.ri);
        im.setMatrixAt(i, d.m);
        tb += d.y;
      });
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      im.userData.yLop = tb / nhomD.length;
      im.userData.bieuKien = true;
      im.userData.soToiDa = nhomD.length;
      im.userData.theoBac = L.theoBac;
      if (L.theoBac) im.count = soTheoBac(nhomD.length, bac);
      baoThe.add(im);
    }
  }
  for (const M of manh.values()) {
    const theoLop: { g: THREE.BufferGeometry; y: number }[][] = [[], [], []];
    for (const d of M.ds) theoLop[lopCuaY(d.y)].push(d);
    for (const nhomD of theoLop) {
      if (!nhomD.length) continue;
      let tb = 0;
      for (const d of nhomD) { d.g.translate(0, dichBieuKien(d.y, dinh, quang.ri), 0); tb += d.y; }
      const me = new THREE.Mesh(gopHinh(nhomD.map((d) => d.g)), M.vl);
      me.userData.yLop = tb / nhomD.length;
      me.userData.bieuKien = true;
      baoThe.add(me);
    }
  }

  // ---- Chia ba lớp theo độ sâu (y cục bộ: trên = nông, dưới = sâu), mỗi lớp một bộ vật liệu riêng ----
  type Lop = {
    nhom: THREE.Group; vl: Map<THREE.Material, THREE.Material>; ds: THREE.Material[]; mo: number;
    /** -1 = vẽ thẳng trong lượt chính, k = vẽ vào RT nhoè k (đặt mỗi khung theo cachVeLop). */
    kenh: number;
    /** renderOrder của lớp: sâu vẽ trước. */
    thuTu: number;
  };
  const lop: Lop[] = LECH_LOP.map((_, i) => ({
    nhom: new THREE.Group(), vl: new Map(), ds: [], mo: 0, kenh: -1, thuTu: LOP.BAO_THE + (2 - i) * 0.01,
  }));
  /** Màu gốc của từng vật liệu theo lớp (trường sáng làm tối đi rồi trả lại). */
  const mauGoc = new Map<THREE.Material, THREE.Color>();
  const nhanBan = (goc: THREE.Material) => {
    const rieng = goc.clone(); // clone không chép onBeforeCompile: vá lại với uniform riêng
    const t = vaCua.get(goc);
    if (t) va(rieng, t);
    return rieng;
  };
  const cacCon = [...baoThe.children];
  /** y thật (trước khi dời biểu kiến) theo vật: để nhân đôi tính quãng đường trong đá. */
  const yThat = new Map<THREE.Object3D, number>();
  for (const con of cacCon) {
    con.updateMatrix();
    const g = (con as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    let y: number = con.userData.yLop ?? con.position.y;
    if (con.userData.yLop == null && g) {
      g.computeBoundingSphere();
      if (g.boundingSphere) y = _v.copy(g.boundingSphere.center).applyMatrix4(con.matrix).y;
    }
    const L = lop[lopCuaY(y)];
    const goc = (con as THREE.Mesh).material as THREE.Material;
    let rieng = L.vl.get(goc);
    if (!rieng) {
      rieng = nhanBan(goc);
      L.vl.set(goc, rieng);
      L.ds.push(rieng);
    }
    (con as THREE.Mesh).material = rieng;
    yThat.set(con, y);
    // Độ sâu biểu kiến: vật thường dời cả vật theo tâm (instance và mảnh gộp đã nướng sẵn).
    if (!con.userData.bieuKien) con.position.y += dichBieuKien(y, dinh, quang.ri);
    L.nhom.add(con);
  }
  for (const v of vatLieuBaoThe) v.dispose(); // vật liệu gốc đã nhân bản theo lớp
  vatLieuBaoThe.length = 0;

  // ---- Nhân đôi (quyết định 4): bản sao lớp sâu, lệch ngang theo lưỡng chiết; chỉ Cao, Vừa ----
  let banSao: THREE.Group | null = null;
  if (quang.nhanDoi && (quang.luongChiet ?? 0) > 0 && lop[2].nhom.children.length) {
    const L = lop[2];
    banSao = new THREE.Group();
    const vlSao = new Map<THREE.Material, THREE.Material>();
    // Hướng lệch cố định trong hệ của đá (xoay đá thì ảnh đôi quay theo); không lấy thêm số ngẫu nhiên của mẫu.
    const hx = Math.cos(0.5), hz = Math.sin(0.5);
    for (const con of [...L.nhom.children]) {
      const goc = (con as THREE.Mesh).material as THREE.Material;
      let sao = vlSao.get(goc);
      if (!sao) {
        sao = goc.clone();
        const tv = vaCua.get(goc);
        if (tv) va(sao, tv);
        sao.userData.he = (goc.userData.he ?? 1) * DO_MO_BAN_SAO;
        vlSao.set(goc, sao);
        L.ds.push(sao);
      }
      const c = con.clone(false); // dùng chung geometry
      (c as THREE.Mesh).material = sao;
      const d = lechNhanDoi(yThat.get(con) ?? con.position.y, dinh, quang.luongChiet);
      c.position.x += hx * d;
      c.position.z += hz * d;
      banSao.add(c);
    }
    L.nhom.add(banSao);
  }

  // ---- Lớp bề mặt (#18): bụi và vết xước đánh bóng nằm đúng mặt bàn; vẽ thẳng, nhoè bằng nhạt đi ----
  const beMat = new THREE.Group();
  const dsBeMat: THREE.Material[] = [];
  if (khoi && !khoi.mai && !quang.tho) {
    const y = dinh - 0.003, rBan = 0.42;
    const pts: number[] = [];
    for (let i = 0; i < 70; i++) {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * rBan;
      pts.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
    const bui = diem(pts, '#d9d4c8', 0.01);
    const xuoc: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 7; i++) {
      const a = rand() * Math.PI, r = Math.sqrt(rand()) * rBan * 0.7, b = rand() * Math.PI * 2;
      const g = new THREE.PlaneGeometry(0.12 + rand() * 0.25, 0.0025);
      g.rotateX(-Math.PI / 2);
      g.rotateY(a);
      g.translate(Math.cos(b) * r, y, Math.sin(b) * r);
      xuoc.push(g);
    }
    const vX = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    vX.forceSinglePass = true;
    vX.userData.he = 0.35;
    va(vX, {});
    beMat.add(bui, new THREE.Mesh(gopHinh(xuoc), vX));
    dsBeMat.push(bui.material as THREE.Material, vX);
    beMat.traverse((o) => { if (!(o as THREE.Group).isGroup) o.renderOrder = LOP.BAO_THE + 0.03; });
    for (const v of dsBeMat) {
      if ((v as THREE.PointsMaterial).isPointsMaterial) v.userData.co = (v as THREE.PointsMaterial).size;
      const c = (v as THREE.MeshBasicMaterial).color;
      if (c) mauGoc.set(v, c.clone());
    }
  }
  vatLieuBaoThe.length = 0; // vật liệu lớp bề mặt quản lý riêng (dsBeMat), thêm lại sau các lớp

  lop.forEach((L) => {
    baoThe.add(L.nhom);
    L.nhom.traverse((o) => { if (!(o as THREE.Group).isGroup) o.renderOrder = L.thuTu; });
    for (const v of L.ds) {
      vatLieuBaoThe.push(v);
      if (v.userData.loe) matLoe.push(v as THREE.MeshBasicMaterial);
      if ((v as THREE.PointsMaterial).isPointsMaterial) v.userData.co = (v as THREE.PointsMaterial).size;
      const c = (v as THREE.MeshBasicMaterial).color;
      if (c) mauGoc.set(v, c.clone());
    }
  });
  baoThe.add(beMat);
  vatLieuBaoThe.push(...dsBeMat);

  // ---- Kênh nhoè (RT ¼ + tấm ghép): tạo lười khi cần lần đầu ----
  type Kenh = { rt: THREE.WebGLRenderTarget; tam: THREE.Mesh; mat: THREE.ShaderMaterial; lop: Lop[]; mo: number };
  const kenh: Kenh[] = [];
  const nhomGhep = new THREE.Group(); // tấm ghép nằm ngoài nhóm lớp (lượt RT vẽ nhóm lớp, không được vẽ chính nó)
  baoThe.add(nhomGhep);
  const hinhTam = new THREE.PlaneGeometry(2, 2);
  const kieuRt = () => (bac === 'cao' ? THREE.HalfFloatType : THREE.UnsignedByteType);
  const ve = { autoClear: true, mau: new THREE.Color(), alpha: 1, bong: true, tuXoa: true };
  function taoKenh(): Kenh {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: kieuRt(), depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter });
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        tAnh: { value: rt.texture }, uManHinh: { value: new THREE.Vector2(1, 1) }, uTexel: { value: new THREE.Vector2(1, 1) },
        uBanKinh: { value: 0 }, uBat: { value: 0 },
      },
      vertexShader: VS_GHEP, fragmentShader: FS_GHEP,
      transparent: true, depthWrite: false, depthTest: true,
    });
    const tam = new THREE.Mesh(hinhTam, mat);
    tam.frustumCulled = false;
    tam.matrixAutoUpdate = false;
    tam.matrixWorldAutoUpdate = false;
    tam.visible = false;
    const k: Kenh = { rt, tam, mat, lop: [], mo: 0 };
    tam.onBeforeRender = (renderer, _canh, camera) => veKenh(k, renderer, camera);
    nhomGhep.add(tam);
    kenh.push(k);
    return k;
  }
  /** Gọi ngay trước khi tấm ghép được vẽ: vẽ các lớp của kênh vào RT (như Reflector của three), đặt tấm trước đá. */
  function veKenh(k: Kenh, renderer: THREE.WebGLRenderer, camera: THREE.Camera) {
    const u = k.mat.uniforms;
    if (camera !== nc.may || !k.lop.length) { u.uBat.value = 0; return; } // máy quay khác (cube, bóng): bỏ qua
    u.uBat.value = 1;
    // Tấm vuông góc trục nhìn, tâm ở tâm nhóm bao thể, phủ hết đá.
    baoThe.matrixWorld.decompose(_p, _q, _s);
    _q.setFromRotationMatrix(camera.matrixWorld);
    const r = NUA_TAM_GHEP * _s.x;
    _s.set(r, r, r);
    k.tam.matrixWorld.compose(_p, _q, _s);
    // Kích thước đích đang vẽ (RT của composer ở Cao, canvas ở Vừa) và RT ¼.
    const dich = renderer.getRenderTarget();
    if (dich) _v2.set(dich.width, dich.height);
    else renderer.getDrawingBufferSize(_v2);
    u.uManHinh.value.copy(_v2);
    const w = Math.max(1, Math.ceil(_v2.x * TI_LE_RT_NHOE)), h = Math.max(1, Math.ceil(_v2.y * TI_LE_RT_NHOE));
    if (k.rt.width !== w || k.rt.height !== h) k.rt.setSize(w, h);
    u.uTexel.value.set(1 / w, 1 / h);
    u.uBanKinh.value = banKinhNhoe(k.mo, _v2.y) * TI_LE_RT_NHOE * heSoNhoe; // texel của RT
    // Lượt RT: không cập nhật shadow map, không xoá bộ đếm info (HUD đếm cả lượt này), nền trong suốt.
    ve.autoClear = renderer.autoClear;
    renderer.getClearColor(ve.mau);
    ve.alpha = renderer.getClearAlpha();
    ve.bong = renderer.shadowMap.autoUpdate;
    ve.tuXoa = renderer.info.autoReset;
    renderer.shadowMap.autoUpdate = false;
    renderer.info.autoReset = false;
    renderer.autoClear = false;
    renderer.setRenderTarget(k.rt);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);
    for (const L of k.lop) {
      L.nhom.visible = true;
      renderer.render(L.nhom, camera);
      L.nhom.visible = false;
    }
    renderer.setRenderTarget(dich);
    renderer.setClearColor(ve.mau, ve.alpha);
    renderer.autoClear = ve.autoClear;
    renderer.shadowMap.autoUpdate = ve.bong;
    renderer.info.autoReset = ve.tuXoa;
  }

  let tam = 50;
  let tieuCu: number | null = null;
  let yawCuoi = 0;
  let moBeMat = 0;
  let thiSaiX = 0, thiSaiY = 0;
  /** 0 = trường tối, 1 = trường sáng (giá trị giữa khi tween). */
  let kSang = 0;
  /** Hướng đèn bút riêng (hệ máy quay), null = theo trường. */
  let huongRieng: [number, number, number] | null = null;
  let heSoNhoe = 1;
  const noiSuy = (a: number, b: number, t: number) => a + (b - a) * t;
  /** Đặt uniform đèn bút theo kSang và hướng riêng (không cấp phát). */
  function apDen() {
    const k = Math.min(1, Math.max(0, kSang));
    if (huongRieng) uc.uKimDen.value.set(huongRieng[0], huongRieng[1], huongRieng[2]);
    else {
      const a = HUONG_DEN_BUT.toi, b = HUONG_DEN_BUT.sang;
      uc.uKimDen.value.set(noiSuy(a[0], b[0], k), noiSuy(a[1], b[1], k), noiSuy(a[2], b[2], k));
      // Hai hướng không ngược nhau nên tổng không về 0; vẫn chặn độ dài nhỏ.
      if (uc.uKimDen.value.lengthSq() < 1e-8) uc.uKimDen.value.set(b[0], b[1], b[2]);
      else uc.uKimDen.value.normalize();
    }
    uc.uKimLoe.value = noiSuy(CUONG_VET_SANG.toi, CUONG_VET_SANG.sang, k);
    uc.uSang.value = k;
  }
  const moLop: number[] = [0, 0, 0];
  const cach: number[] = [-1, -1, -1];
  const moTheo = (tamLopNay: number) =>
    tieuCu == null ? 0 : Math.min(1, Math.max(0, Math.abs(tieuCu - tamLopNay) - NET_DU_LOP) / NET_MO_LOP);
  const datMoLop = () => {
    lop.forEach((L, i) => {
      L.mo = moTheo(tamLop(tam, i));
      moLop[i] = L.mo;
    });
    moBeMat = moTheo(Math.min(98, Math.max(2, tam + LECH_BE_MAT)));
  };

  /** Chia lớp vào lượt chính / các kênh RT theo bậc và độ mờ. */
  function chiaKenh(caoPx: number) {
    cachVeLop(bac, moLop, caoPx, cach);
    for (const k of kenh) { k.lop.length = 0; k.mo = 0; }
    for (let i = 0; i < lop.length; i++) {
      const L = lop[i];
      L.kenh = cach[i];
      if (L.kenh < 0) { L.nhom.visible = true; continue; }
      const k = kenh[L.kenh] ?? taoKenh();
      // Vừa gộp lớp: tấm ghép vẽ theo lớp sâu nhất trong kênh.
      k.tam.renderOrder = k.lop.length ? Math.min(k.tam.renderOrder, L.thuTu) : L.thuTu;
      k.lop.push(L);
      k.mo += L.mo;
      L.nhom.visible = false; // lượt chính không vẽ; lượt RT bật lên rồi tắt
    }
    for (const k of kenh) {
      k.tam.visible = k.lop.length > 0;
      if (k.lop.length) k.mo /= k.lop.length; // Vừa: hai lớp lệch gộp một kênh, nhoè theo trung bình
      else k.tam.renderOrder = LOP.BAO_THE;
    }
  }

  const coBanSao = () => banSao != null && bac !== 'thap';

  /** Thị sai: dời nhóm lớp theo hướng phải/lên của máy quay (đổi về hệ cục bộ của nhóm bao thể). */
  function apThiSai() {
    const x = nc.giam.matches ? 0 : thiSaiX, y = nc.giam.matches ? 0 : thiSaiY;
    if (x === 0 && y === 0) {
      for (const L of lop) L.nhom.position.set(0, 0, 0);
      beMat.position.set(0, 0, 0);
      return;
    }
    baoThe.matrixWorld.decompose(_p, _q, _s);
    _q.invert();
    const e = nc.may.matrixWorld.elements, k = 1 / (_s.x || 1);
    _r.set(e[0], e[1], e[2]).normalize().applyQuaternion(_q).multiplyScalar(k);
    _u.set(e[4], e[5], e[6]).normalize().applyQuaternion(_q).multiplyScalar(k);
    const dat = (o: THREE.Object3D, yL: number) => {
      o.position.copy(_r).multiplyScalar(thiSaiLop(yL, 0, x)).addScaledVector(_u, thiSaiLop(yL, 0, y));
    };
    lop.forEach((L, i) => dat(L.nhom, Y_LOP[i]));
    dat(beMat, dinh);
  }

  /** Áp độ hiện, độ mờ theo lớp, cỡ kim, trường sáng/tối và màu loé. */
  function ap(gocYaw: number) {
    const cao = nc.renderer.domElement.height || 1;
    chiaKenh(cao);
    apThiSai();
    if (banSao) banSao.visible = coBanSao();
    // Bán kính kim ra px: điểm ảnh mỗi đơn vị ở khoảng cách của nhóm bao thể.
    let banKinhPx = 0;
    const e = baoThe.matrixWorld.elements;
    const c = nc.may.matrixWorld.elements;
    const kc = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]);
    const tiLe = Math.hypot(e[0], e[1], e[2]);
    if (kc > 1e-4 && tiLe > 1e-6) {
      const pxMoiDv = (cao / (2 * kc * Math.tan((nc.may.fov * Math.PI) / 360))) * (nc.may.zoom || 1);
      banKinhPx = BAN_KINH_KIM * tiLe * pxMoiDv;
    }
    const ks = Math.min(1, Math.max(0, kSang));
    for (const L of lop) {
      const trongRt = L.kenh >= 0;
      const s = trongRt ? TI_LE_RT_NHOE : 1; // điểm ảnh RT so với điểm ảnh màn hình
      const heKim = heSoDayKim(banKinhPx * s);
      // Kim trong RT ¼ rộng ≥ 1,5 texel (= 6 px màn): hạ độ hiện cho đủ năng lượng của kim nét, không chập thành đám sáng.
      const hienKim = trongRt ? heSoHienKimRt(banKinhPx, s) : 1;
      // Lớp trong RT: nhoè lo phần "to ra"; chỉ nhạt nhẹ (ánh sáng toả ra vùng rộng hơn). Lớp vẽ thẳng: như V15.
      const nhat = trongRt ? 1 - 0.3 * L.mo : 1 - 0.8 * L.mo;
      const to = trongRt ? 1 : 1 + 0.6 * L.mo * Math.min(2, heSoNhoe);
      for (const v of L.ds) {
        const tang = v.userData.dai ? noiSuy(1, TRUONG_SANG_DAI, ks) : 1;
        v.opacity = Math.min(1, hien * 0.95 * (v.userData.he ?? 1) * nhat * tang * (v.userData.day ? hienKim : 1));
        if (v.userData.co != null) (v as THREE.PointsMaterial).size = v.userData.co * s * (trongRt ? 1 : 1 + 1.5 * L.mo);
        const ur = urCua.get(v);
        if (ur) {
          ur.uTo.value = to;
          ur.uDay.value = v.userData.day ? heKim : 1;
        }
        if (v.userData.loe) continue; // màu loé đặt bên dưới
        const g = mauGoc.get(v);
        if (g) (v as THREE.MeshBasicMaterial).color.copy(g).multiplyScalar(v.userData.giuMau ? 1 : noiSuy(1, TOI_TRUONG_SANG, ks));
      }
    }
    // Lớp bề mặt: không theo độ hiện bao thể (mốc mặt đá luôn tìm được), nhạt và to ra khi lệch nét.
    for (const v of dsBeMat) {
      v.opacity = 0.9 * (v.userData.he ?? 1) * (1 - 0.92 * moBeMat);
      if (v.userData.co != null) (v as THREE.PointsMaterial).size = v.userData.co * (1 + 2 * moBeMat);
      const g = mauGoc.get(v);
      if (g) (v as THREE.MeshBasicMaterial).color.copy(g).multiplyScalar(noiSuy(1, 0.35, ks));
    }
    if (matLoe.length) {
      const s = 0.5 + 0.5 * Math.sin(gocYaw);
      for (const v of matLoe) {
        v.color.lerpColors(LOE_A, LOE_B, s);
        v.color.multiplyScalar(noiSuy(1, 0.3, ks)); // loé màu là hiện tượng ánh chiếu chếch: trường sáng gần như mất
      }
    }
  }

  /** Số instance theo bậc (kim, ống): dựng tối đa, hạ count khi đổi bậc (kể cả bản sao nhân đôi). */
  function apSoTheoBac() {
    baoThe.traverse((o) => {
      const im = o as THREE.InstancedMesh;
      if (im.isInstancedMesh && im.userData.theoBac) im.count = soTheoBac(im.userData.soToiDa as number, bac);
    });
  }

  let chuanBiHua: Promise<void> | null = null;

  // Vùng rải tính cho viên giác tròn bán kính 1; khối hẹp hơn (tinh thể dài, bát diện…) hay lệch tâm (cabochon) thì
  // co cả lớp vào trong thân đá, nếu không bao thể lơ lửng ngoài đá.
  if (khoi?.hinh) {
    const p = khoi.hinh.getAttribute('position');
    if (p) {
      const k = khungBaoThe(p.array as ArrayLike<number>, khoi.hinh.getIndex()?.array as ArrayLike<number> | undefined);
      baoThe.scale.set(k.sX, k.sY, k.sZ);
      baoThe.position.set(k.x, k.y, k.z);
    }
  }

  return {
    nhom: baoThe,
    datHien(v: number) { hien = v; },
    datTieuCu(z: number) { tieuCu = z; datMoLop(); },
    datTam(z: number) { tam = z; datMoLop(); },
    datTruong(t: TruongSang) {
      truong = t;
      kSang = t === 'sang' ? 1 : 0;
      apDen();
      nc.yeuCauVe();
    },
    datTronTruong(k: number) {
      const m = Number.isFinite(k) ? Math.min(1, Math.max(0, k)) : truong === 'sang' ? 1 : 0;
      if (m === kSang) return;
      kSang = m;
      apDen();
      nc.yeuCauVe();
    },
    datHuongDen(v: readonly [number, number, number] | null) {
      if (v == null) huongRieng = null;
      else {
        const l = Math.hypot(v[0], v[1], v[2]);
        if (!Number.isFinite(l) || l < 1e-6) return;
        huongRieng = [v[0] / l, v[1] / l, v[2] / l];
      }
      apDen();
      nc.yeuCauVe();
    },
    datLoeBotTheoDen(k: number) {
      const m = Number.isFinite(k) ? Math.min(1, Math.max(0, k)) : 0;
      if (m === uc.uBotDen.value) return;
      uc.uBotDen.value = m;
      nc.yeuCauVe();
    },
    datHeSoNhoe(k: number) {
      heSoNhoe = Number.isFinite(k) && k > 0 ? Math.min(3, k) : 1;
      nc.yeuCauVe();
    },
    datThiSai(x: number, y: number) {
      thiSaiX = Number.isFinite(x) ? x : 0;
      thiSaiY = Number.isFinite(y) ? y : 0;
      nc.yeuCauVe();
    },
    doiBac(b: Bac) {
      if (b === bac) return;
      bac = b;
      apSoTheoBac();
      // Kiểu RT theo bậc: huỷ kênh cũ, tạo lại lười khi cần.
      for (const k of kenh) { k.rt.dispose(); k.mat.dispose(); k.tam.removeFromParent(); }
      kenh.length = 0;
      nc.yeuCauVe();
    },
    chuanBi() {
      // Chương trình của vật liệu bao thể khi vẽ vào RT: không đèn (nhóm lớp không có đèn), không tone mapping.
      if (chuanBiHua) return chuanBiHua;
      if (bac === 'thap') return (chuanBiHua = Promise.resolve());
      const k = kenh[0] ?? taoKenh();
      const r = nc.renderer;
      const cu = r.getRenderTarget();
      const cho: Promise<unknown>[] = [];
      r.setRenderTarget(k.rt);
      try {
        for (const L of lop) if (L.nhom.children.length) cho.push(r.compileAsync(L.nhom, nc.may));
      } finally {
        r.setRenderTarget(cu);
      }
      return (chuanBiHua = Promise.all(cho).then(() => undefined, () => undefined));
    },
    capNhatV14(gocYaw: number) { yawCuoi = gocYaw; ap(gocYaw); },
    capNhat() {
      // Góc xoay đọc từ ma trận của nhóm (trục y), để màu loé chạy theo tay người chơi khi lớp ghép không gọi capNhatV14.
      const e = baoThe.matrixWorld.elements;
      const yaw = e[0] !== 0 || e[8] !== 0 ? Math.atan2(e[8], e[0]) : yawCuoi;
      ap(yaw);
      return false;
    },
    huy() {
      for (const k of kenh) { k.rt.dispose(); k.mat.dispose(); }
      kenh.length = 0;
      donNhom(baoThe);
      for (const v of vatLieuBaoThe) v.dispose();
      tron?.dispose();
      baoThe.removeFromParent();
    },
  };
}

/** Sprite tròn mềm 32 px (gradient trắng → trong suốt) cho chấm bao thể; null khi không có canvas (node). */
function taoChamTron(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 32;
  const g = cv.getContext('2d');
  if (!g) return null;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
