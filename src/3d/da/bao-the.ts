// Bao thể trong viên đá (kim, bọt khí, tinh thể, vân tay, vân cong, vết nứt, loé màu, màu tụ, đốm đen, lớp ghép,
// lưới, kim uốn, mặt cát khai), V15: theo độ sâu.
//   - depthTest: true (không còn depthTest: false). Viên đá không ghi độ sâu khi nhìn xuyên được và có "nắp độ sâu"
//     vẽ SAU bao thể (vat-lieu-da.ts), nên bao thể hiện trong đá nhưng bị nhẫn, chấu che, dụng cụ che đúng chiều sâu,
//     và không bao giờ đè lên vật nằm trước mẫu. renderOrder LOP.BAO_THE (+0,01 mỗi lớp từ sâu lên nông) đặt trên
//     từng mesh, nhóm để 0 (Group có renderOrder đổi groupOrder của three).
//   - Ba lớp theo độ sâu (lop-bao-the.ts). datTieuCu(z): lớp nào lệch tiêu cự thì nhoè (hiệu ứng 3D, A4, mục 3.3):
//       Cao: mỗi lớp lệch vẽ vào một RT ¼ riêng, nhoè đĩa bán kính theo độ lệch, ghép lại bằng một tấm quay mặt về
//            máy quay đặt ở tâm đá (depthTest: chấu, nhẫn phía trước vẫn che).
//       Vừa: mọi lớp lệch gộp một RT ¼, nhoè một lượt.
//       Thấp: không RT: lớp lệch to ra và nhạt đi như V15; chấm (Points) dùng sprite tròn mềm.
//     RT chỉ vẽ khi tấm ghép được vẽ (chế độ kính lúp, bao thể đang hiện, đúng máy quay chính): ngoài chế độ đó 0 RT.
//   - Độ sâu biểu kiến: vật ở sâu d dưới mặt bàn dời lên còn d / RI (bài không ghi RI thì không dời).
//   - Nhân đôi (quyết định 4, chỉ khi bài ghi nhanDoi, bậc Cao và Vừa): bản sao lớp sâu lệch ngang theo lưỡng chiết, mờ 0,5.
//   - Đèn bút: trường tối (mặc định) bao thể sáng, kim loé vệt sáng (> 1, bloom ở Cao); trường sáng bao thể thành bóng.
//   - Kim tối thiểu 1,5 px màn hình (tính theo máy quay mỗi khung, không cấp phát); trong RT ¼ tối thiểu 1,5 texel.
import * as THREE from 'three';
import { LOP, type Bac, type BaoThe3D, type KhoiDa, type KieuBaoThe, type NguCanh } from '../hop-dong';
import { donNhom } from '../nen/vat-lieu';
import {
  CUONG_VET_SANG, DO_MO_BAN_SAO, HUONG_DEN_BUT, LECH_LOP, MU_VET_SANG, NET_DU_LOP, NET_MO_LOP, TI_LE_RT_NHOE,
  TOI_TRUONG_SANG, banKinhNhoe, cachVeLop, dichBieuKien, lechNhanDoi, type TruongSang,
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
};

const BAN_KINH_KIM = 0.004;
/** Nửa cạnh tấm ghép (đơn vị khối): phủ hết đá (bao thể nằm trong bán kính 0,95) cộng lề nhoè. */
const NUA_TAM_GHEP = 1.25;
// Biến tạm dùng lại (không cấp phát trong vòng vẽ).
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector2();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();

// ---- Vệt sáng trên kim (đèn bút): vá MeshBasicMaterial, uniform dùng chung trong một lớp bao thể ----
type UniformKim = { uKimDen: { value: THREE.Vector3 }; uKimLoe: { value: number } };
const VA_KIM = 'bao-the-kim-v1';
function ganVetSang(v: THREE.MeshBasicMaterial, u: UniformKim) {
  v.onBeforeCompile = (s) => {
    s.uniforms.uKimDen = u.uKimDen;
    s.uniforms.uKimLoe = u.uKimLoe;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKimN;\nvarying vec3 vKimV;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKimN = normalize( normalMatrix * normal );\nvKimV = - mvPosition.xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uKimDen;\nuniform float uKimLoe;\nvarying vec3 vKimN;\nvarying vec3 vKimV;')
      .replace('#include <opaque_fragment>', `{
        vec3 nK = normalize( vKimN ) * ( gl_FrontFacing ? 1.0 : -1.0 );
        float vs = pow( max( 0.0, dot( reflect( -uKimDen, nK ), normalize( vKimV ) ) ), ${MU_VET_SANG.toFixed(1)} );
        outgoingLight += vec3( 1.0, 0.97, 0.9 ) * ( vs * uKimLoe );
      }
      #include <opaque_fragment>`);
  };
  v.customProgramCacheKey = () => VA_KIM;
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

/**
 * Dựng lớp bao thể. mau = màu nhận diện của đá, cho kiểu 'mau-tu' (gân sẫm màu đá). khoi: lấy mặt bàn (dinh) để tính
 * độ sâu biểu kiến và nhân đôi. quang: RI, lưỡng chiết, cờ nhân đôi của bài (thiếu thì không dời, không nhân đôi).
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
  const uKim: UniformKim = { uKimDen: { value: new THREE.Vector3(...HUONG_DEN_BUT.toi) }, uKimLoe: { value: CUONG_VET_SANG.toi } };
  // Chấm tròn mềm cho Points (thay ô vuông của PointsMaterial). Bị donNhom huỷ cùng lớp bao thể.
  const tron = taoChamTron();
  const vl = (m: THREE.ColorRepresentation, them: Partial<THREE.MeshBasicMaterialParameters> = {}) => {
    const v = new THREE.MeshBasicMaterial({ color: m, transparent: true, opacity: 0, depthWrite: false, ...them });
    // Tấm phẳng hai mặt: một lượt vẽ là đủ (three mặc định vẽ hai lượt cho vật trong suốt DoubleSide).
    if (v.side === THREE.DoubleSide) v.forceSinglePass = true;
    vatLieuBaoThe.push(v);
    return v;
  };
  const diem = (pts: number[], m: string, co: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const v = new THREE.PointsMaterial({ color: m, size: co * (tron ? 1.6 : 1), map: tron, transparent: true, opacity: 0, depthWrite: false });
    vatLieuBaoThe.push(v);
    return new THREE.Points(g, v);
  };
  const trong = () => {
    const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.55;
    return new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 0.4, Math.sin(a) * r);
  };
  const vanTay = (m: string) => {
    const pts: number[] = [];
    const nghieng = rand() * Math.PI;
    for (let i = 0; i < 380; i++) {
      const u = (rand() - 0.5) * 0.9, w = (rand() - 0.5) * 0.6;
      if (Math.sin(u * 22 + w * 6) < 0.35) continue;
      pts.push(u, Math.sin(u * 3) * 0.08 + w * 0.2, w);
    }
    const d = diem(pts, m, 0.018);
    d.rotation.z = nghieng;
    baoThe.add(d);
  };
  const matNut = (v: THREE.Material) => {
    for (let i = 0; i < 3; i++) {
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.3 + rand() * 0.3, 0.12 + rand() * 0.15), v);
      q.userData.tam = true;
      q.position.copy(trong());
      q.rotation.set(rand() * 3, rand() * 3, rand() * 3);
      baoThe.add(q);
    }
  };
  for (const k of ds) {
    if (k === 'kim') {
      const v = vl('#f6ead0');
      v.userData.vetSang = true;
      // 6 cạnh (V15: 4) để pháp tuyến quanh trục đủ mịn cho vệt sáng chạy dọc kim; số draw call không đổi.
      for (let i = 0; i < 36; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(BAN_KINH_KIM, BAN_KINH_KIM, 0.25 + rand() * 0.35, 6), v);
        c.userData.kim = true;
        c.userData.tam = true;
        c.position.copy(trong());
        c.rotation.set(Math.PI / 2, 0, (Math.floor(rand() * 3) * Math.PI) / 3);
        baoThe.add(c);
      }
    } else if (k === 'bot') {
      const v = vl('#ffffff');
      for (let i = 0; i < 14; i++) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.015 + rand() * 0.035, 12, 8), v);
        b.userData.tam = true;
        b.position.copy(trong());
        baoThe.add(b);
      }
    } else if (k === 'tinh-the') {
      const v = vl('#2b2420');
      for (let i = 0; i < 6; i++) {
        const t = new THREE.Mesh(new THREE.OctahedronGeometry(0.04 + rand() * 0.04), v);
        t.userData.tam = true;
        t.position.copy(trong());
        t.rotation.set(rand() * 3, rand() * 3, 0);
        baoThe.add(t);
      }
    } else if (k === 'van-tay') {
      vanTay('#fff4e0');
    } else if (k === 'tan-du') {
      // Tàn dư chất trợ dung: dạng vân tay nhưng ánh vàng.
      vanTay('#ffe6a8');
    } else if (k === 'van-cong') {
      const v = vl('#ffffff');
      for (let i = 0; i < 4; i++) {
        const a = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.08, 0.004, 4, 48, Math.PI * 0.7), v);
        a.rotation.x = Math.PI / 2;
        a.position.y = -0.1 + i * 0.04;
        baoThe.add(a);
      }
    } else if (k === 'vet-nut') {
      matNut(vl('#ffffff', { side: THREE.DoubleSide }));
    } else if (k === 'loe-mau') {
      // Loé màu ở vết nứt đã lấp: mặt nứt cộng sáng, đổi lam ↔ cam theo góc xoay (màu cập nhật trong vòng vẽ).
      const v = vl(LOE_A, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      v.userData.he = 0.8;
      v.userData.loe = true;
      matNut(v);
    } else if (k === 'mau-tu') {
      // Màu tụ: gân mảnh sẫm màu đá chạy sát bề mặt.
      const v = vl(new THREE.Color(mau).multiplyScalar(0.4));
      for (let i = 0; i < 9; i++) {
        const a = rand() * Math.PI * 2, y = (rand() - 0.4) * 0.25, r = 0.72 + rand() * 0.08;
        const pts = [0, 1, 2, 3].map((j) => {
          const g = a + j * (0.18 + rand() * 0.1);
          return new THREE.Vector3(Math.cos(g) * r, y + (rand() - 0.5) * 0.08, Math.sin(g) * r);
        });
        baoThe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.005, 4, false), v));
      }
    } else if (k === 'dom-den') {
      const v = vl('#050403');
      const cau = new THREE.SphereGeometry(1, 8, 6);
      for (let i = 0; i < 30; i++) {
        const b = new THREE.Mesh(cau, v);
        b.userData.tam = true;
        b.scale.setScalar(0.008 + rand() * 0.014);
        b.position.copy(trong());
        baoThe.add(b);
      }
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
      const v = vl('#f2e6cc');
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
        baoThe.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.004, 4, false), v));
      }
    }
  }
  if (catKhaiRo) {
    // Mặt cát khai: dải loé mờ như gương mỏng (cộng sáng), không phải tấm trắng đặc.
    const v = vl('#bfe4ff', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    v.userData.he = 0.35;
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), v);
    mat.rotation.set(0.5, 0.3, 0.9);
    baoThe.add(mat);
  }

  // ---- Chia ba lớp theo độ sâu (y cục bộ: trên = nông, dưới = sâu), mỗi lớp một bộ vật liệu riêng ----
  type Lop = {
    nhom: THREE.Group; vl: Map<THREE.Material, THREE.Material>; ds: THREE.Material[]; mo: number; tamDa: THREE.Object3D[];
    /** -1 = vẽ thẳng trong lượt chính, k = vẽ vào RT nhoè k (đặt mỗi khung theo cachVeLop). */
    kenh: number;
    /** renderOrder của lớp: sâu vẽ trước. */
    thuTu: number;
  };
  const lop: Lop[] = LECH_LOP.map((_, i) => ({
    nhom: new THREE.Group(), vl: new Map(), ds: [], mo: 0, tamDa: [], kenh: -1, thuTu: LOP.BAO_THE + (2 - i) * 0.01,
  }));
  /** Màu gốc của từng vật liệu theo lớp (trường sáng làm tối đi rồi trả lại). */
  const mauGoc = new Map<THREE.Material, THREE.Color>();
  const cacCon = [...baoThe.children];
  /** y thật (trước khi dời biểu kiến) theo vật: để nhân đôi tính quãng đường trong đá. */
  const yThat = new Map<THREE.Object3D, number>();
  for (const con of cacCon) {
    con.updateMatrix();
    const g = (con as THREE.Mesh).geometry as THREE.BufferGeometry | undefined;
    let y = con.position.y;
    if (g) {
      g.computeBoundingSphere();
      if (g.boundingSphere) y = _v.copy(g.boundingSphere.center).applyMatrix4(con.matrix).y;
    }
    const i = y > 0.07 ? 0 : y < -0.07 ? 2 : 1;
    const L = lop[i];
    const goc = (con as THREE.Mesh).material as THREE.Material;
    let rieng = L.vl.get(goc);
    if (!rieng) {
      rieng = goc.clone(); // clone không chép onBeforeCompile: gắn lại vệt sáng bên dưới
      if (goc.userData.vetSang) ganVetSang(rieng as THREE.MeshBasicMaterial, uKim);
      L.vl.set(goc, rieng);
      L.ds.push(rieng);
    }
    (con as THREE.Mesh).material = rieng;
    // Độ sâu biểu kiến: dời cả vật theo tâm của nó (lớp giữ hình, độ dời lớp = y/RI tại tâm).
    yThat.set(con, y);
    con.position.y += dichBieuKien(y, dinh, quang.ri);
    con.userData.coGoc = con.scale.clone();
    if (con.userData.tam) L.tamDa.push(con);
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
        if (goc.userData.vetSang) ganVetSang(sao as THREE.MeshBasicMaterial, uKim);
        sao.userData.he = (goc.userData.he ?? 1) * DO_MO_BAN_SAO;
        vlSao.set(goc, sao);
        L.ds.push(sao);
      }
      const c = con.clone(false); // dùng chung geometry
      (c as THREE.Mesh).material = sao;
      const d = lechNhanDoi(yThat.get(con) ?? con.position.y, dinh, quang.luongChiet);
      c.position.x += hx * d;
      c.position.z += hz * d;
      c.userData.coGoc = (con.userData.coGoc as THREE.Vector3).clone();
      if (c.userData.tam) L.tamDa.push(c);
      banSao.add(c);
    }
    L.nhom.add(banSao);
  }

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
    u.uBanKinh.value = banKinhNhoe(k.mo, _v2.y) * TI_LE_RT_NHOE; // texel của RT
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
  const moLop: number[] = [0, 0, 0];
  const cach: number[] = [-1, -1, -1];
  const datMoLop = () => {
    lop.forEach((L, i) => {
      const lech = tieuCu == null ? 0 : Math.abs(tieuCu - (tam + LECH_LOP[i]));
      L.mo = Math.min(1, Math.max(0, lech - NET_DU_LOP) / NET_MO_LOP);
      moLop[i] = L.mo;
    });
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

  /** Áp độ hiện, độ mờ theo lớp, cỡ kim tối thiểu, trường sáng/tối và màu loé. */
  function ap(gocYaw: number) {
    const cao = nc.renderer.domElement.height || 1;
    chiaKenh(cao);
    if (banSao) banSao.visible = coBanSao();
    // Kim tối thiểu 1,5 px: điểm ảnh mỗi đơn vị ở khoảng cách của nhóm bao thể.
    let banKinhPx = 0;
    const e = baoThe.matrixWorld.elements;
    const c = nc.may.matrixWorld.elements;
    const kc = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]);
    const tiLe = Math.hypot(e[0], e[1], e[2]);
    if (kc > 1e-4 && tiLe > 1e-6) {
      const pxMoiDv = (cao / (2 * kc * Math.tan((nc.may.fov * Math.PI) / 360))) * (nc.may.zoom || 1);
      banKinhPx = BAN_KINH_KIM * tiLe * pxMoiDv;
    }
    const sang = truong === 'sang';
    for (const L of lop) {
      const trongRt = L.kenh >= 0;
      const s = trongRt ? TI_LE_RT_NHOE : 1; // điểm ảnh RT so với điểm ảnh màn hình
      const bk = banKinhPx * s;
      const heKim = bk > 0 ? Math.max(1, 0.75 / bk) : 1;
      // Lớp trong RT: nhoè lo phần "to ra"; chỉ nhạt nhẹ (ánh sáng toả ra vùng rộng hơn). Lớp vẽ thẳng: như V15.
      const nhat = trongRt ? 1 - 0.3 * L.mo : 1 - 0.8 * L.mo;
      const to = trongRt ? 1 : 1 + 0.6 * L.mo;
      for (const v of L.ds) {
        v.opacity = hien * 0.95 * (v.userData.he ?? 1) * nhat;
        if (v.userData.co != null) (v as THREE.PointsMaterial).size = v.userData.co * s * (trongRt ? 1 : 1 + 1.5 * L.mo);
        if (v.userData.loe) continue; // màu loé đặt bên dưới
        const g = mauGoc.get(v);
        if (g) (v as THREE.MeshBasicMaterial).color.copy(g).multiplyScalar(sang ? TOI_TRUONG_SANG : 1);
      }
      for (const o of L.tamDa) {
        const g = o.userData.coGoc as THREE.Vector3;
        if (o.userData.kim) o.scale.set(g.x * to * heKim, g.y * to, g.z * to * heKim);
        else o.scale.set(g.x * to, g.y * to, g.z * to);
      }
    }
    if (matLoe.length) {
      const s = 0.5 + 0.5 * Math.sin(gocYaw);
      for (const v of matLoe) {
        v.color.lerpColors(LOE_A, LOE_B, s);
        if (sang) v.color.multiplyScalar(0.3); // loé màu là hiện tượng ánh chiếu chếch: trường sáng gần như mất
      }
    }
  }

  let chuanBiHua: Promise<void> | null = null;

  return {
    nhom: baoThe,
    datHien(v: number) { hien = v; },
    datTieuCu(z: number) { tieuCu = z; datMoLop(); },
    datTam(z: number) { tam = z; datMoLop(); },
    datTruong(t: TruongSang) {
      truong = t;
      uKim.uKimDen.value.set(...HUONG_DEN_BUT[t]);
      uKim.uKimLoe.value = CUONG_VET_SANG[t];
      nc.yeuCauVe();
    },
    doiBac(b: Bac) {
      if (b === bac) return;
      bac = b;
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
