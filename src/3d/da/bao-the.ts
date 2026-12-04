// Bao thể trong viên đá (kim, bọt khí, tinh thể, vân tay, vân cong, vết nứt, loé màu, màu tụ, đốm đen, lớp ghép,
// lưới, kim uốn, mặt cát khai), V15: theo độ sâu.
//   - depthTest: true (không còn depthTest: false). Viên đá không ghi độ sâu khi nhìn xuyên được và có "nắp độ sâu"
//     vẽ SAU bao thể (vat-lieu-da.ts), nên bao thể hiện trong đá nhưng bị nhẫn, chấu che, dụng cụ che đúng chiều sâu,
//     và không bao giờ đè lên vật nằm trước mẫu. renderOrder LOP.BAO_THE đặt trên từng mesh, nhóm để 0 (Group có renderOrder đổi groupOrder của three).
//   - Ba lớp theo độ sâu (lop-bao-the.ts): datTieuCu(z) làm lớp nào lệch tiêu cự thì to ra và nhạt đi (thay
//     filter: blur của CSS). Lớp giữa nét ở z = tam (mặc định 50): lớp ghép nên gọi datTieuCu(50 + net − netDung).
//   - Kim tối thiểu 1,5 px màn hình (tính theo máy quay mỗi khung, không cấp phát).
import * as THREE from 'three';
import { LOP, type BaoThe3D, type KhoiDa, type KieuBaoThe, type NguCanh } from '../hop-dong';
import { donNhom } from '../nen/vat-lieu';
import { LECH_LOP, NET_DU_LOP, NET_MO_LOP } from './lop-bao-the';

const LOE_A = new THREE.Color('#3fa0ff');
const LOE_B = new THREE.Color('#ff9a3c');

export type BaoTheV14 = BaoThe3D & {
  /** Phần bao thể của vòng vẽ V14: độ hiện của mọi vật liệu, màu loé đổi lam ↔ cam theo góc xoay (radian). */
  capNhatV14(gocYaw: number): void;
  /** Vị trí núm (0–100) làm lớp giữa nét; mặc định 50. */
  datTam(z: number): void;
};

const BAN_KINH_KIM = 0.004;
// Biến tạm dùng lại (không cấp phát trong vòng vẽ).
const _v = new THREE.Vector3();

/**
 * Dựng lớp bao thể. mau (khung thêm, tuỳ chọn) = màu nhận diện của đá, cho kiểu 'mau-tu' (gân sẫm màu đá).
 * khoi chưa dùng ở khung (P1 dùng để đặt bao thể trong khối).
 */
export function taoBaoThe(
  nc: NguCanh, ds: KieuBaoThe[], catKhaiRo: boolean, khoi: KhoiDa | null, rand: () => number, mau = '#ffffff',
): BaoTheV14 {
  void khoi;
  const baoThe = new THREE.Group();
  const vatLieuBaoThe: THREE.Material[] = [];
  const matLoe: THREE.MeshBasicMaterial[] = [];
  let hien = 0;
  const vl = (m: THREE.ColorRepresentation, them: Partial<THREE.MeshBasicMaterialParameters> = {}) => {
    const v = new THREE.MeshBasicMaterial({ color: m, transparent: true, opacity: 0, depthWrite: false, ...them });
    vatLieuBaoThe.push(v);
    return v;
  };
  const diem = (pts: number[], m: string, co: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const v = new THREE.PointsMaterial({ color: m, size: co, transparent: true, opacity: 0, depthWrite: false });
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
      for (let i = 0; i < 36; i++) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(BAN_KINH_KIM, BAN_KINH_KIM, 0.25 + rand() * 0.35, 4), v);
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
  type Lop = { nhom: THREE.Group; vl: Map<THREE.Material, THREE.Material>; ds: THREE.Material[]; mo: number; tamDa: THREE.Object3D[] };
  const lop: Lop[] = LECH_LOP.map(() => {
    const g = new THREE.Group();
    return { nhom: g, vl: new Map(), ds: [], mo: 0, tamDa: [] };
  });
  const cacCon = [...baoThe.children];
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
      rieng = goc.clone();
      L.vl.set(goc, rieng);
      L.ds.push(rieng);
    }
    (con as THREE.Mesh).material = rieng;
    con.userData.coGoc = con.scale.clone();
    if (con.userData.tam) L.tamDa.push(con);
    L.nhom.add(con);
  }
  for (const v of vatLieuBaoThe) v.dispose(); // vật liệu gốc đã nhân bản theo lớp
  vatLieuBaoThe.length = 0;
  for (const L of lop) {
    baoThe.add(L.nhom);
    L.nhom.traverse((o) => { if (!(o as THREE.Group).isGroup) o.renderOrder = LOP.BAO_THE; });
    for (const v of L.ds) {
      vatLieuBaoThe.push(v);
      if (v.userData.loe) matLoe.push(v as THREE.MeshBasicMaterial);
      if ((v as THREE.PointsMaterial).isPointsMaterial) v.userData.co = (v as THREE.PointsMaterial).size;
    }
  }

  let tam = 50;
  let tieuCu: number | null = null;
  let yawCuoi = 0;
  const datMoLop = () => {
    lop.forEach((L, i) => {
      const lech = tieuCu == null ? 0 : Math.abs(tieuCu - (tam + LECH_LOP[i]));
      L.mo = Math.min(1, Math.max(0, lech - NET_DU_LOP) / NET_MO_LOP);
    });
  };

  /** Áp độ hiện, độ mờ theo lớp, cỡ kim tối thiểu và màu loé. */
  function ap(gocYaw: number) {
    // Kim tối thiểu 1,5 px: điểm ảnh mỗi đơn vị ở khoảng cách của nhóm bao thể.
    let heKim = 1;
    const e = baoThe.matrixWorld.elements;
    const c = nc.may.matrixWorld.elements;
    const kc = Math.hypot(e[12] - c[12], e[13] - c[13], e[14] - c[14]);
    const tiLe = Math.hypot(e[0], e[1], e[2]);
    const cao = nc.renderer.domElement.height || 1;
    if (kc > 1e-4 && tiLe > 1e-6) {
      const pxMoiDv = (cao / (2 * kc * Math.tan((nc.may.fov * Math.PI) / 360))) * (nc.may.zoom || 1);
      const banKinhPx = BAN_KINH_KIM * tiLe * pxMoiDv;
      heKim = banKinhPx > 0 ? Math.max(1, 0.75 / banKinhPx) : 1;
    }
    for (const L of lop) {
      const nhat = 1 - 0.8 * L.mo;
      const to = 1 + 0.6 * L.mo;
      for (const v of L.ds) {
        v.opacity = hien * 0.95 * (v.userData.he ?? 1) * nhat;
        if (v.userData.co != null) (v as THREE.PointsMaterial).size = v.userData.co * (1 + 1.5 * L.mo);
      }
      for (const o of L.tamDa) {
        const g = o.userData.coGoc as THREE.Vector3;
        if (o.userData.kim) o.scale.set(g.x * to * heKim, g.y * to, g.z * to * heKim);
        else o.scale.set(g.x * to, g.y * to, g.z * to);
      }
    }
    if (matLoe.length) {
      const s = 0.5 + 0.5 * Math.sin(gocYaw);
      for (const v of matLoe) v.color.lerpColors(LOE_A, LOE_B, s);
    }
  }

  return {
    nhom: baoThe,
    datHien(v: number) { hien = v; },
    datTieuCu(z: number) { tieuCu = z; datMoLop(); },
    datTam(z: number) { tam = z; datMoLop(); },
    capNhatV14(gocYaw: number) { yawCuoi = gocYaw; ap(gocYaw); },
    capNhat() {
      // Góc xoay đọc từ ma trận của nhóm (trục y), để màu loé chạy theo tay người chơi khi lớp ghép không gọi capNhatV14.
      const e = baoThe.matrixWorld.elements;
      const yaw = e[0] !== 0 || e[8] !== 0 ? Math.atan2(e[8], e[0]) : yawCuoi;
      ap(yaw);
      return false;
    },
    huy() {
      donNhom(baoThe);
      for (const v of vatLieuBaoThe) v.dispose();
      baoThe.removeFromParent();
    },
  };
}
