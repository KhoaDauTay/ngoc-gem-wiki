// Điểm loé trên giác, tính trên CPU theo góc người chơi xoay (thay đèn loé tự quay của V14).
// Gom mặt giác (cùng pháp tuyến) của khối đá, giữ tối đa 60 giác lớn nhất. Mỗi lần ma trận viên đá hay máy quay đổi:
// với mỗi giác, tia nhìn phản xạ r = reflect(v, n); lệch hướng một nguồn sáng của môi trường studio không quá
// ngưỡng thì đặt một chấm sáng (sprite cộng sáng, độ sáng > 1 để bloom bắt) ở gần một đỉnh của giác.
// Đá trong: giác đáy cũng loé như gương (ánh sáng vào qua mặt trên, phản xạ ở đáy rồi ra lại), xấp xỉ bằng pháp tuyến
// lật trục đứng. Ngưỡng: softbox 8° (tấm 3×1,5 ở cự ly ~5,4 phủ khoảng ±8–15°), hai dải mảnh 4°.
// Đo bằng script (máy quay V15, xoay 360°): brilliant ~1 chấm/khung ở toàn bàn, ~2,4 ở kính lúp; giác bậc ~0,7–0,8.
// Đợt hiệu ứng 3D: thêm ba điểm sáng nhỏ của môi trường (DIEM_SANG, moi-truong.ts), ngưỡng hẹp 2,5°. Đá trong có số
// tán sắc: chấm ở giác đáy (ánh sáng đã đi qua đá) đổi màu theo độ lệch khỏi tâm nguồn (lửa), độ đậm màu tỉ lệ số
// B–G của bài (LUA_BAO_HOA); đá không có số tán sắc thì chấm trắng (không bịa).
// Đợt 3 (mục 1 "Bậc": Thấp vẫn có ≥ 1 điểm loé mỗi khung khi xoay): bậc Vừa/Thấp (không bloom, không BVH), khung
// nào không giác nào lọt ngưỡng thì giác gần hướng softbox nhất (trong DU_PHONG_DO) vẫn loé mờ — softbox thật rộng
// ±8–15° nên giác lệch tới ngưỡng này vẫn bắt một phần ánh sáng mép. Quy ước trình bày (quyết định 8).
// Một THREE.Points, một draw call. Đứng yên thì không tính lại; không có hoạt cảnh tự phát (giảm chuyển động: như cũ).
import * as THREE from 'three';
import { LOP, type Bac, type NguCanh, type PhanCanh } from '../hop-dong';
import { DIEM_SANG } from '../nen/moi-truong';

const TOI_DA = 60;
/** Nguồn sáng của môi trường studio (nen/moi-truong.ts): hướng từ mẫu tới nguồn, ngưỡng lệch (độ). */
const NGUON: { huong: THREE.Vector3; nguong: number; sang: number; nho?: boolean }[] = [
  { huong: new THREE.Vector3(-2.6, 4.1, 1.8).normalize(), nguong: 8, sang: 3.2 }, // softbox ấm trên-trái
  { huong: new THREE.Vector3(-5.5, 1.7, -0.6).normalize(), nguong: 4, sang: 2.2 }, // dải bên trái
  { huong: new THREE.Vector3(5.5, 1.7, -0.6).normalize(), nguong: 4, sang: 2.2 }, // dải bên phải
  // Điểm sáng nhỏ (mẫu ở y ≈ 0,5 trong cảnh phòng): ngưỡng hẹp, rất sáng.
  ...DIEM_SANG.map((d) => ({ huong: new THREE.Vector3(d.viTri[0], d.viTri[1] - 0.5, d.viTri[2]).normalize(), nguong: 2.5, sang: 3.6, nho: true })),
];
/** Mốc trình bày (quyết định 8, không phải số đo): số B–G từ mức này trở lên thì chấm lửa đậm màu hết mức. */
const LUA_BAO_HOA = 0.04;
const COS_NGUONG = NGUON.map((x) => Math.cos((x.nguong * Math.PI) / 180));
/** Chấm dự phòng (Vừa, Thấp): ngưỡng lệch khỏi softbox (độ) và độ sáng thấp nhất / cao nhất. */
export const DU_PHONG_DO = 25;
const COS_DU_PHONG = Math.cos((DU_PHONG_DO * Math.PI) / 180);
const SANG_DU_PHONG = [0.5, 1.2] as const;

// Biến tạm dùng lại (không cấp phát khi tính).
const _n = new THREE.Vector3();
const _p = new THREE.Vector3();
const _v = new THREE.Vector3();
const _r = new THREE.Vector3();
const _m3 = new THREE.Matrix3();
const _c = new THREE.Color();

const TRANG_AM = new THREE.Color(1, 0.94, 0.84);

/** Cỡ chấm (px CSS): bậc Cao có bloom làm quầng; Vừa, Thấp không composer nên chấm tự mang quầng (sprite to hơn). */
const CO_CHAM = { cao: 16, quang: 34 } as const;

/**
 * Texture chấm sáng tròn mềm (canvas, sinh bằng code). quang = true: lõi nhỏ rất sáng + quầng mờ rộng, thay bloom ở
 * bậc Vừa, Thấp (quyết định 1); lõi chiếm cùng cỡ với chấm bậc Cao để điểm loé không to ra.
 */
function taoCham(quang = false): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  const w = quang ? 64 : 32;
  c.width = c.height = w;
  const g = c.getContext('2d');
  if (!g) return null;
  const r = w / 2;
  const gr = g.createRadialGradient(r, r, 0, r, r, r);
  if (quang) {
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.12, 'rgba(255,255,255,0.6)');
    gr.addColorStop(0.3, 'rgba(255,255,255,0.16)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0.05)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
  } else {
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
  }
  g.fillStyle = gr;
  g.fillRect(0, 0, w, w);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type Giac = { n: THREE.Vector3; tam: THREE.Vector3; dinh: THREE.Vector3; dt: number; day?: boolean };

/** Gom tam giác cùng pháp tuyến thành giác; chỉ áp dụng cho khối giác phẳng (ít pháp tuyến khác nhau). */
function gomGiac(hinh: THREE.BufferGeometry): Giac[] {
  const pos = hinh.getAttribute('position');
  const idx = hinh.getIndex();
  const soTG = idx ? idx.count / 3 : pos.count / 3;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
  const map = new Map<string, Giac & { tong: THREE.Vector3; xa: number }>();
  for (let i = 0; i < soTG; i++) {
    const i0 = idx ? idx.getX(i * 3) : i * 3, i1 = idx ? idx.getX(i * 3 + 1) : i * 3 + 1, i2 = idx ? idx.getX(i * 3 + 2) : i * 3 + 2;
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); c.fromBufferAttribute(pos, i2);
    n.crossVectors(ab.subVectors(b, a), ac.subVectors(c, a));
    const dt = n.length() / 2;
    if (dt < 1e-6) continue;
    n.normalize();
    const k = `${n.x.toFixed(2)},${n.y.toFixed(2)},${n.z.toFixed(2)}`;
    let g = map.get(k);
    if (!g) {
      g = { n: n.clone(), tam: new THREE.Vector3(), dinh: a.clone(), dt: 0, tong: new THREE.Vector3(), xa: -1 };
      map.set(k, g);
    }
    g.dt += dt;
    g.tong.addScaledVector(a, dt / 3).addScaledVector(b, dt / 3).addScaledVector(c, dt / 3);
    for (const p of [a, b, c]) {
      const d = p.lengthSq();
      if (d > g.xa) { g.xa = d; g.dinh.copy(p); } // đỉnh xa tâm đá nhất: nằm ở cạnh/đỉnh giác
    }
    if (map.size > 400) return []; // mặt cong (cabochon, khối tròn): không phải giác
  }
  const ds = [...map.values()].sort((x, y) => y.dt - x.dt).slice(0, TOI_DA);
  for (const g of ds) {
    g.tam.copy(g.tong).divideScalar(g.dt);
    // Chấm đặt giữa tâm giác và đỉnh, gần đỉnh (điểm loé ở cạnh/đỉnh giác), đẩy nhẹ ra ngoài mặt.
    g.dinh.lerp(g.tam, 0.2).addScaledVector(g.n, 0.01);
  }
  return ds;
}

/** o.trong (mặc định true): đá trong, giác đáy loé như gương; false cho đá đục (chỉ phản xạ mặt ngoài). */
export function taoDiemLoe(nc: NguCanh, mesh: THREE.Mesh, o: { trong?: boolean } = {}): PhanCanh & { datGoc(yaw: number): void; doiBac(b: Bac): void } {
  const giac = gomGiac(mesh.geometry);
  const trong = o.trong !== false;
  // Độ đậm màu lửa: số B–G suy ngược từ dispersion của vật liệu (dispersionTuBG: disp = 12·BG/(n − 1)).
  const vlDa = mesh.material as Partial<THREE.MeshPhysicalMaterial>;
  const bg = trong && vlDa.dispersion && vlDa.ior ? (vlDa.dispersion * (vlDa.ior - 1)) / 12 : 0;
  const lua = Math.min(1, Math.max(0, bg / LUA_BAO_HOA));
  // Giác đáy của đá trong: pháp tuyến lật trục đứng (gương đáy nhìn qua mặt trên).
  for (const g of giac) if (trong && g.n.y < -0.05) { g.n.y = -g.n.y; g.day = true; }
  const nhom = new THREE.Group();
  const n = giac.length;
  const viTri = new Float32Array(Math.max(1, n) * 3);
  const mau = new Float32Array(Math.max(1, n) * 3);
  giac.forEach((g, i) => { viTri[i * 3] = g.dinh.x; viTri[i * 3 + 1] = g.dinh.y; viTri[i * 3 + 2] = g.dinh.z; });
  const hinh = new THREE.BufferGeometry();
  hinh.setAttribute('position', new THREE.BufferAttribute(viTri, 3));
  hinh.setAttribute('color', new THREE.BufferAttribute(mau, 3));
  hinh.setDrawRange(0, n);
  let quang = nc.bac !== 'cao';
  let cham = taoCham(quang);
  const dpr = Math.min(2, typeof devicePixelRatio === 'number' ? devicePixelRatio : 1);
  const vl = new THREE.PointsMaterial({
    size: (quang ? CO_CHAM.quang : CO_CHAM.cao) * dpr, sizeAttenuation: false, map: cham, vertexColors: true, color: '#ffffff',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true,
  });
  const diem = new THREE.Points(hinh, vl);
  diem.raycast = () => {};
  diem.frustumCulled = false;
  diem.renderOrder = LOP.LOE; // sau bao thể (chấm nằm trên mặt đá), trước nắp độ sâu; đặt trên mesh, không trên nhóm
  nhom.add(diem);
  if (n) mesh.add(nhom);

  const cuMesh = new Float32Array(16);
  const cuMay = new Float32Array(16);
  let ban = true;
  let cuMT = -1;
  const khac = (a: Float32Array, e: number[]) => {
    let d = false;
    for (let i = 0; i < 16; i++) if (a[i] !== e[i]) { a[i] = e[i]; d = true; }
    return d;
  };

  function tinh() {
    const mw = mesh.matrixWorld;
    _m3.getNormalMatrix(mw);
    const may = nc.may.matrixWorld.elements;
    const coLoe = n > 0 && mesh.visible;
    // Môi trường tối đi (đèn UV, phân cực) thì điểm loé cũng tối theo.
    const heMT = Math.min(1, nc.canh.environmentIntensity / 0.9);
    let coSang = false;
    let tot = -1, cTot = COS_DU_PHONG;
    for (let i = 0; i < n; i++) {
      const g = giac[i];
      let sang = 0;
      let mauLua = -1; // ≥ 0: sắc độ (0–1) của chấm lửa
      if (coLoe) {
        _n.copy(g.n).applyMatrix3(_m3).normalize();
        _p.copy(g.dinh).applyMatrix4(mw);
        _v.set(_p.x - may[12], _p.y - may[13], _p.z - may[14]).normalize(); // máy quay → điểm
        if (_v.dot(_n) < 0) {
          _r.copy(_v).reflect(_n);
          const c0 = _r.dot(NGUON[0].huong);
          if (c0 > cTot) { cTot = c0; tot = i; }
          for (let k = 0; k < NGUON.length; k++) {
            const c = _r.dot(NGUON[k].huong);
            if (c >= COS_NGUONG[k]) {
              // 1 ở đúng hướng, giảm dần tới 0 ở ngưỡng.
              const t = (c - COS_NGUONG[k]) / (1 - COS_NGUONG[k]);
              const s = t * NGUON[k].sang * (g.day ? 0.8 : 1);
              if (s > sang) {
                sang = s;
                // Lửa: ánh sáng điểm nhỏ đi qua đá tán sắc tách thành dải màu quanh hướng nguồn: sắc độ theo độ lệch
                // khỏi tâm nguồn (xoay nhẹ là đổi màu), giác kề nhau lệch pha một chút.
                mauLua = NGUON[k].nho && g.day && lua > 0 ? ((1 - t) * 0.75 + (i % 2) * 0.1) % 1 : -1;
              }
            }
          }
        }
      }
      if (sang > 0) coSang = true;
      sang *= heMT;
      if (mauLua >= 0) {
        _c.setHSL(mauLua * 0.8, 1, 0.5);
        _c.lerp(TRANG_AM, 1 - lua);
      } else {
        _c.copy(TRANG_AM); // trắng ấm
      }
      // > 1 để bloom bắt (bậc Cao).
      mau[i * 3] = sang * _c.r;
      mau[i * 3 + 1] = sang * _c.g;
      mau[i * 3 + 2] = sang * _c.b;
    }
    if (!coSang && quang && tot >= 0) {
      const t = (cTot - COS_DU_PHONG) / (COS_NGUONG[0] - COS_DU_PHONG);
      const sang = (SANG_DU_PHONG[0] + (SANG_DU_PHONG[1] - SANG_DU_PHONG[0]) * Math.min(1, Math.max(0, t))) * heMT * (giac[tot].day ? 0.8 : 1);
      mau[tot * 3] = sang * TRANG_AM.r;
      mau[tot * 3 + 1] = sang * TRANG_AM.g;
      mau[tot * 3 + 2] = sang * TRANG_AM.b;
    }
    (hinh.getAttribute('color') as THREE.BufferAttribute).needsUpdate = true;
  }

  return {
    datGoc() { ban = true; },
    doiBac(b: Bac) {
      const q = b !== 'cao';
      if (q === quang) return;
      quang = q;
      const cu = cham;
      cham = taoCham(q);
      vl.map = cham;
      vl.size = (q ? CO_CHAM.quang : CO_CHAM.cao) * dpr;
      vl.needsUpdate = true;
      cu?.dispose();
      nc.yeuCauVe();
    },
    capNhat() {
      if (!n) return false;
      // capNhat chạy trước khi vẽ: cập nhật ma trận ngay để chấm khớp đúng khung này (không trễ một khung).
      mesh.updateWorldMatrix(true, false);
      nc.may.updateMatrixWorld();
      const doiMesh = khac(cuMesh, mesh.matrixWorld.elements);
      const doiMay = khac(cuMay, nc.may.matrixWorld.elements);
      const mt = nc.canh.environmentIntensity;
      if (doiMesh || doiMay || ban || mt !== cuMT) {
        cuMT = mt;
        ban = false;
        tinh();
      }
      return false;
    },
    huy() {
      nhom.removeFromParent();
      hinh.dispose();
      vl.dispose();
      cham?.dispose();
    },
  };
}
