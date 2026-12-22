// Bình chứa ở giữa bàn của Bàn nuôi tinh thể (sân khấu 3D), một kiểu cho mỗi KieuCanh:
// 'da-hoa' khối đá hoa cắt ngang có hốc (biển trên đá vôi, nung, hốc mở, karst bào mòn rồi tinh thể nằm trong sỏi);
// 'pegmatit' khối granit lốm đốm có hốc lớn (nóng khi magma, nguội dần); 'hoc-bazan' khối bazan đen có hốc thuôn
// (túi khí khi dung nham nguội, vỏ celadonit lục nhạt, lớp tinh thể có chóp lót vách); 'doi-phan-ung' đá siêu mafic
// lục xám trên khối pegmatit, mạch pegmatit cắt xiên lên (cam nhẹ khi nóng), đới phlogopit nâu đen hai bên mạch có
// tinh thể lăng trụ lục giác; 'verneuil' phễu bột, đèn khò, ngọn lửa, bệ
// hạ dần, boule; 'thuy-nhiet' nồi hấp thép có cửa sổ nhìn vào (nước, bọt khi nóng, mầm treo trên dây);
// 'tro-dung' nồi bạch kim trên gạch chịu lửa (chất nóng chảy đỏ cam, nguội thành xám); 'bazan-mang' khối mặt cắt
// đứng (lớp phủ có khối nhân, Moho, vỏ dưới có khối magma felsic, vỏ trên, mặt đất có đồi, suối), ống núi lửa, đá mọc
// tại chỗ ở sâu rồi bị bazan kiềm chở lên, xuống sa khoáng (diễn biến chung với 2D: src/nuoi/bazan-mang.ts; không chữ).
// Minh hoạ, không đúng tỉ lệ thật, không mô phỏng vật lý. Dựng mọi thứ một lần; capNhat chỉ đổi scale, visible,
// vị trí, màu, cường độ (uniform): không tạo geometry, vật liệu mới, không đổi số đèn (không biên dịch lại shader).
// Dọn: index.ts duyệt nhóm và dispose mọi geometry, vật liệu, texture gắn trên vật liệu.
import * as THREE from 'three';
import type { KieuCanh, TrangThaiCanh } from '../../nuoi/canh.ts';
import { dungHinh, type ChoDat } from './tinh-the';
import { daTrenCanh, phaBazan, SAU_DA, viTriDa, type LoaiDa } from '../../nuoi/bazan-mang.ts';

export type KetBinh = ChoDat & {
  /** Độ nóng 0–1: đèn cam trong cảnh. */
  nhiet: number;
};

export type Binh = {
  nhom: THREE.Group;
  /** Chỗ đặt đèn nóng (thế giới). */
  den: [number, number, number];
  /** Góc nhìn ban đầu hợp với bình. */
  nhin: [number, number, number];
  cach: number;
  cao: number;
  /** s.trong, gd: chỉ số vai (0 chuẩn bị, 1 biến đổi, 2 mọc, 3 sau). Ghi kết quả vào out. */
  capNhat(s: TrangThaiCanh, gd: number, out: KetBinh): void;
  /** Hoạt cảnh lửa, hạt, bọt: chỉ gọi khi đồng hồ chạy và không giảm chuyển động. */
  hoatCanh?(dt: number, t: number): void;
};

const kep = (x: number, a = 0, b = 1) => (Number.isFinite(x) ? Math.min(b, Math.max(a, x)) : a);
const CAM = new THREE.Color('#ff6a1f');
const DEN = new THREE.Color('#000000');

// ---------------------------------------------------------------- texture thủ tục (vẽ một lần mỗi sân khấu)

/** Số giả ngẫu nhiên có hạt giống (cùng hình mỗi lần). */
function ngauNhien(hat: number) {
  let s = hat >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function texCanvas(px: number, ve: (g: CanvasRenderingContext2D, px: number) => void, lap = 0.45): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  ve(g, px);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(lap, lap);
  t.anisotropy = 4;
  return t;
}

/** Vân đá hoa: nền trắng ngà, các dải vân xám lượn ngang (đá vôi phân lớp rồi uốn thành vân). */
const vanDaHoa = () => texCanvas(256, (g, px) => {
  g.fillStyle = '#f3f1ec';
  g.fillRect(0, 0, px, px);
  const r = ngauNhien(7);
  for (let i = 0; i < 14; i++) {
    const y0 = r() * px;
    g.strokeStyle = `rgba(120,118,112,${0.12 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 2.4;
    g.beginPath();
    g.moveTo(-10, y0);
    for (let x = 0; x <= px + 10; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 9 + (r() - 0.5) * 5);
    g.stroke();
  }
});

/** Granit: hạt fenspat hồng, thạch anh xám, mica đen lốm đốm. */
const vanGranit = () => texCanvas(256, (g, px) => {
  g.fillStyle = '#d8cfc6';
  g.fillRect(0, 0, px, px);
  const r = ngauNhien(11);
  const mau = ['#c98f7d', '#e6c1b0', '#9b9a98', '#2a2a2c', '#f2eee8'];
  for (let i = 0; i < 900; i++) {
    g.fillStyle = mau[Math.floor(r() * mau.length)]!;
    const s = 1.5 + r() * 5;
    g.fillRect(r() * px, r() * px, s, s * (0.6 + r() * 0.8));
  }
}, 0.6);

/** Quầng sáng tròn (sprite cộng sáng). Dùng chung, index.ts tạo và dọn. */
export function texQuang(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function luoi(g: THREE.BufferGeometry, vl: THREE.Material, bong = true): THREE.Mesh {
  const m = new THREE.Mesh(g, vl);
  m.castShadow = bong;
  m.receiveShadow = true;
  return m;
}

function quangSang(tex: THREE.Texture, mau: string): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: tex, color: mau, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  return s;
}

const elip = (rx: number, ry: number) => {
  const g = new THREE.CircleGeometry(1, 40);
  g.scale(rx, ry, 1);
  return g;
};

// ---------------------------------------------------------------- khối đá có hốc (đá hoa, pegmatit)

function khoiCoHoc(o: { W: number; H: number; D: number; hy: number; rx: number; ry: number; tex: THREE.Texture; mau: string; mauHoc: string }) {
  const { W, H, D, hy, rx, ry } = o;
  const hinh = new THREE.Shape();
  hinh.moveTo(-W / 2, 0); hinh.lineTo(W / 2, 0); hinh.lineTo(W / 2, H); hinh.lineTo(-W / 2, H); hinh.lineTo(-W / 2, 0);
  const lo = new THREE.Path();
  lo.absellipse(0, hy, rx, ry, 0, Math.PI * 2, true, 0);
  hinh.holes.push(lo);
  const g = new THREE.ExtrudeGeometry(hinh, { depth: D, bevelEnabled: false, curveSegments: 40 });
  g.translate(0, 0, -D / 2);
  const vlDa = new THREE.MeshStandardMaterial({ map: o.tex, color: o.mau, roughness: 0.78, metalness: 0, emissive: '#000000' });
  const khoi = luoi(g, vlDa);
  // Vách sau của hốc (hốc sâu nửa khối), màu tối hơn.
  const vlHoc = new THREE.MeshStandardMaterial({ map: o.tex, color: o.mauHoc, roughness: 0.9, metalness: 0, emissive: '#000000' });
  const vach = luoi(elip(rx, ry), vlHoc, false);
  vach.position.set(0, hy, -0.08);
  // Nút che: hốc "mở" dần từ giữa ra (đĩa thu nhỏ).
  const nut = luoi(elip(rx, ry), vlDa, false);
  nut.position.set(0, hy, D / 2 + 0.003);
  const nhom = new THREE.Group();
  nhom.add(khoi, vach, nut);
  return { nhom, vlDa, vlHoc, nut };
}

function daHoa(tq: THREE.Texture, pegmatit: boolean): Binh {
  const nhom = new THREE.Group();
  const W = 2.5, H = 1.75, D = 1.3;
  const hy = pegmatit ? 0.86 : 0.8, rx = pegmatit ? 0.72 : 0.56, ry = pegmatit ? 0.5 : 0.4;
  const tex = pegmatit ? vanGranit() : vanDaHoa();
  const k = khoiCoHoc({ W, H, D, hy, rx, ry, tex, mau: pegmatit ? '#ece6e0' : '#cdbf9f', mauHoc: pegmatit ? '#8a8078' : '#9c968a' });
  const than = new THREE.Group(); // co theo trục đứng khi karst (đáy đứng yên)
  than.add(k.nhom);
  nhom.add(than);

  // Biển trên lớp đá vôi (chỉ đá hoa, giai đoạn đầu).
  let bien: THREE.Mesh | null = null;
  if (!pegmatit) {
    const gb = new THREE.BoxGeometry(W + 0.04, 1, D + 0.04);
    gb.translate(0, 0.5, 0);
    bien = new THREE.Mesh(gb, new THREE.MeshStandardMaterial({
      color: '#3d7ea6', roughness: 0.15, metalness: 0, transparent: true, opacity: 0.55, depthWrite: false,
    }));
    bien.position.y = H;
    bien.renderOrder = 2;
    nhom.add(bien);
  }

  // Sỏi sa khoáng trước khối (karst).
  let soi: THREE.InstancedMesh | null = null;
  if (!pegmatit) {
    const N = 22;
    soi = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.085, 0), new THREE.MeshStandardMaterial({ color: '#a99d88', roughness: 0.9 }), N);
    const r = ngauNhien(3);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      p.set((r() - 0.5) * 2.8, 0.03, 0.85 + r() * 0.55);
      q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3));
      const c = 0.7 + r() * 0.9;
      s.set(c, c * 0.7, c);
      soi.setMatrixAt(i, m4.compose(p, q, s));
    }
    soi.castShadow = true;
    soi.receiveShadow = true;
    soi.visible = false;
    nhom.add(soi);
  }

  const quang = quangSang(tq, '#ff8a3d');
  quang.position.set(0, hy, D / 2 + 0.25);
  quang.scale.setScalar(2.6);
  nhom.add(quang);

  const mauVoi = new THREE.Color(pegmatit ? '#ece6e0' : '#cdbf9f');
  const mauHoa = new THREE.Color(pegmatit ? '#ffffff' : '#e4e1da');

  return {
    nhom,
    den: [0, hy, D / 2 + 0.6],
    nhin: [0, 0.8, 0],
    cach: 7.6,
    cao: 0.3,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      let nhiet: number, mo: number, xoi = 0;
      if (pegmatit) {
        // Magma xâm nhập nóng dần, hốc pegmatit mở khi dung dịch tách ra, tinh thể mọc rồi nguội.
        nhiet = gd === 0 ? tr * 0.6 : gd === 1 ? 0.6 + 0.4 * tr : gd === 2 ? 1 - tr * 0.75 : 0.25 * (1 - tr);
        mo = gd === 0 ? 0 : gd === 1 ? tr : 1;
      } else {
        const uon = gd === 0 ? 0 : gd === 1 ? tr : 1;
        k.vlDa.color.copy(mauVoi).lerp(mauHoa, uon);
        nhiet = gd === 1 ? tr : gd === 2 ? 1 - tr * 0.6 : 0;
        mo = gd === 2 ? 1 : gd === 3 ? 1 - tr * 0.5 : gd === 1 ? tr * 0.25 : 0;
        xoi = gd === 3 ? tr : 0;
        if (bien) {
          bien.visible = gd === 0;
          bien.scale.y = Math.max(0.001, 0.55 * (1 - tr * 0.85));
        }
      }
      k.vlDa.emissive.copy(DEN).lerp(CAM, nhiet * 0.42);
      k.vlHoc.emissive.copy(DEN).lerp(CAM, nhiet * 0.6);
      k.nut.visible = mo < 0.999;
      k.nut.scale.setScalar(Math.max(0.001, 1 - mo));
      than.scale.y = 1 - 0.45 * xoi;
      if (soi) {
        soi.visible = xoi > 0.02;
        soi.scale.set(1, Math.max(0.001, xoi), 1);
      }
      (quang.material as THREE.SpriteMaterial).opacity = nhiet * 0.55;
      quang.visible = nhiet > 0.01;
      // Tinh thể: trong hốc, rồi (karst) rơi xuống đám sỏi trước khối.
      const yHoc = (hy - ry * 0.78) * than.scale.y;
      const roi = THREE.MathUtils.smoothstep(xoi, 0.15, 0.85);
      out.x = 0.15 * roi;
      out.y = yHoc * (1 - roi) + 0.02 * roi;
      out.z = 0.22 * (1 - roi) + 1.05 * roi;
      out.co = pegmatit ? 0.8 : 0.58;
      out.neo = 'day';
      out.keoDai = false;
      out.sang = gd === 2 ? nhiet * 0.35 : 0;
      out.nhiet = nhiet;
    },
  };
}

// ---------------------------------------------------------------- hốc trong dung nham bazan

/** Bazan: hạt mịn đen xám, vài lỗ khí nhỏ. */
const vanBazan = () => texCanvas(256, (g, px) => {
  g.fillStyle = '#34373a';
  g.fillRect(0, 0, px, px);
  const r = ngauNhien(13);
  const mau = ['#2a2c2e', '#3f4245', '#232527', '#4a4d4f'];
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = mau[Math.floor(r() * mau.length)]!;
    const s = 0.8 + r() * 1.6;
    g.fillRect(r() * px, r() * px, s, s);
  }
  g.fillStyle = '#161718';
  for (let i = 0; i < 12; i++) {
    const rr = 1.5 + r() * 3;
    g.beginPath();
    g.ellipse(r() * px, r() * px, rr * 1.4, rr, 0, 0, Math.PI * 2);
    g.fill();
  }
}, 0.6);

/** Đá siêu mafic talc–chlorit: nền lục xám sẫm, phân phiến lượn ngang, vảy talc sáng. */
const vanSieuMafic = () => texCanvas(256, (g, px) => {
  g.fillStyle = '#56665d';
  g.fillRect(0, 0, px, px);
  const r = ngauNhien(17);
  for (let i = 0; i < 18; i++) {
    const y0 = r() * px;
    g.strokeStyle = i % 2 ? `rgba(122,140,128,${0.3 + r() * 0.3})` : `rgba(40,50,45,${0.3 + r() * 0.35})`;
    g.lineWidth = 0.8 + r() * 2.2;
    g.beginPath();
    g.moveTo(-10, y0);
    for (let x = 0; x <= px + 10; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.04 + i) * 6 + (r() - 0.5) * 4);
    g.stroke();
  }
  g.fillStyle = 'rgba(176,192,180,0.6)';
  for (let i = 0; i < 160; i++) g.fillRect(r() * px, r() * px, 2 + r() * 4, 1 + r());
}, 0.6);

/** Lăng trụ sáu cạnh có chóp (thạch anh), chân ở y = 0, cao 1, phẳng mặt. */
function hinhChop(): THREE.BufferGeometry {
  const g0 = new THREE.LatheGeometry([[0, 0], [0.2, 0], [0.2, 0.74], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  const g = g0.toNonIndexed();
  g0.dispose();
  g.computeVertexNormals();
  return g;
}

/** Lăng trụ sáu cạnh đầu phẳng (beryl), chân ở y = 0, cao 1, phẳng mặt. */
function hinhLangTru(): THREE.BufferGeometry {
  const g0 = new THREE.CylinderGeometry(0.2, 0.2, 1, 6);
  g0.translate(0, 0.5, 0);
  const g = g0.toNonIndexed();
  g0.dispose();
  g.computeVertexNormals();
  return g;
}

/**
 * Đám tinh thể nhỏ do bình tự vẽ (lớp lót hốc, tinh thể trong đới): một InstancedMesh, chân và hướng cố định lúc dựng.
 * Mọc: ghi lại ma trận từng instance quanh chân (không co cả mesh, kẻo chân rời vách), chỉ khi lon đổi. Màu theo kết quả.
 */
function damTinhThe(hinh: THREE.BufferGeometry, cho: { p: THREE.Vector3; q: THREE.Quaternion; k: number }[]) {
  const vl = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.16, metalness: 0.06, emissive: '#000000', envMapIntensity: 1.5 });
  const m = new THREE.InstancedMesh(hinh, vl, cho.length);
  m.castShadow = false;
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.visible = false;
  const m4 = new THREE.Matrix4();
  const sv = new THREE.Vector3();
  let lonCu = -1;
  let mauCu = '';
  const apLon = (l: number) => {
    for (let i = 0; i < cho.length; i++) {
      const c = cho[i]!;
      m.setMatrixAt(i, m4.compose(c.p, c.q, sv.setScalar(Math.max(0.001, c.k * (0.15 + 0.85 * l)))));
    }
    m.instanceMatrix.needsUpdate = true;
  };
  apLon(0);
  return {
    m,
    dat(s: TrangThaiCanh) {
      const thay = !!s.dang && s.dang !== 'khong' && !!s.mau && Number.isFinite(s.lon) && s.lon > 0.004;
      m.visible = thay;
      if (!thay) return;
      if (s.mau !== mauCu) {
        mauCu = s.mau!;
        vl.color.set(mauCu);
        vl.emissive.copy(vl.color).multiplyScalar(0.12);
      }
      const l = Math.min(1, s.lon);
      if (Math.abs(l - lonCu) > 1e-4) { lonCu = l; apLon(l); }
    },
  };
}

const LEN = new THREE.Vector3(0, 1, 0);

function hocBazan(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const W = 2.5, H = 1.75, D = 1.3, hy = 0.86, rx = 0.8, ry = 0.46;
  const k = khoiCoHoc({ W, H, D, hy, rx, ry, tex: vanBazan(), mau: '#e4e4e4', mauHoc: '#86a08a' });
  nhom.add(k.nhom);
  // Vách trong của hốc phủ celadonit lục nhạt (ống elip mở hai đầu, nhìn từ trong).
  const dOng = D / 2 + 0.08 - 0.004;
  const gOng = new THREE.CylinderGeometry(1, 1, dOng, 48, 1, true);
  gOng.rotateX(Math.PI / 2);
  gOng.scale(rx * 0.995, ry * 0.995, 1);
  const ong = new THREE.Mesh(gOng, new THREE.MeshStandardMaterial({ color: '#7e9c82', roughness: 0.9, metalness: 0, side: THREE.BackSide }));
  ong.position.set(0, hy, -0.08 + dOng / 2);
  ong.receiveShadow = true;
  // Vỏ celadonit quanh miệng hốc (mặt trước), hiện lúc dung nham đã nguội.
  const gVien = new THREE.RingGeometry(1, 1.09, 48);
  gVien.scale(rx, ry, 1);
  const vlVien = new THREE.MeshStandardMaterial({ color: '#9dbb9c', roughness: 0.85, metalness: 0, transparent: true, opacity: 0, depthWrite: false });
  const vien = new THREE.Mesh(gVien, vlVien);
  vien.position.set(0, hy, D / 2 + 0.005);
  vien.visible = false;
  nhom.add(ong, vien);
  // Lỗ khí nhỏ trên mặt trước, nở cùng hốc chính.
  const gLo = new THREE.CircleGeometry(1, 20);
  const vlLo = new THREE.MeshStandardMaterial({ color: '#111213', roughness: 0.95, metalness: 0 });
  const LO = [[-1.02, 1.42, 0.09, 0.06], [0.98, 1.5, 0.07, 0.05], [-1.05, 0.3, 0.08, 0.05], [1.0, 0.38, 0.1, 0.06], [0.32, 0.16, 0.06, 0.04], [-0.38, 1.55, 0.07, 0.045]] as const;
  const lo = LO.map(([x, y]) => {
    const m = new THREE.Mesh(gLo, vlLo);
    m.position.set(x, y, D / 2 + 0.002);
    nhom.add(m);
    return m;
  });

  // Lớp tinh thể trên vách hốc, mũi hướng vào trong (bỏ khoảng đáy, chỗ tinh thể chính đứng).
  const cho: { p: THREE.Vector3; q: THREE.Quaternion; k: number }[] = [];
  const r = ngauNhien(19);
  const huong = new THREE.Vector3();
  for (let i = 0; i < 30; i++) {
    const a = (Math.PI * 2 * i) / 30 + (r() - 0.5) * 0.15;
    if (Math.abs(a - Math.PI * 1.5) < 0.5) continue; // đáy hốc
    const z = -0.05 + r() * (D / 2 - 0.2);
    const p = new THREE.Vector3(Math.cos(a) * rx * 0.985, hy + Math.sin(a) * ry * 0.985, z);
    huong.set(-Math.cos(a) / rx, -Math.sin(a) / ry, 0.25 + r() * 0.35).normalize();
    cho.push({ p, q: new THREE.Quaternion().setFromUnitVectors(LEN, huong), k: 0.13 + r() * 0.12 });
  }
  for (let i = 0; i < 10; i++) {
    const a = r() * Math.PI * 2, rr = 0.3 + r() * 0.5;
    const p = new THREE.Vector3(Math.cos(a) * rx * rr, hy + Math.sin(a) * ry * rr * 0.9, -0.078);
    huong.set((r() - 0.5) * 0.7, (r() - 0.5) * 0.7, 1).normalize();
    cho.push({ p, q: new THREE.Quaternion().setFromUnitVectors(LEN, huong), k: 0.1 + r() * 0.08 });
  }
  const lop = damTinhThe(hinhChop(), cho);
  nhom.add(lop.m);

  const quang = quangSang(tq, '#ff8a3d');
  quang.position.set(0, hy, D / 2 + 0.25);
  quang.scale.setScalar(2.8);
  nhom.add(quang);

  return {
    nhom,
    den: [0, hy, D / 2 + 0.6],
    nhin: [0, 0.8, 0],
    cach: 7.6,
    cao: 0.3,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      // Chỉ nóng khi dung nham còn chảy (chuẩn bị); khi tinh thể mọc thì đá đã nguội.
      const chuanBi = gd === 0;
      const nhiet = chuanBi ? 1 - tr : 0;
      const mo = chuanBi ? Math.min(1, tr * 1.6) : 1;
      const vo = chuanBi ? kep((tr - 0.55) / 0.45) : 1;
      k.vlDa.emissive.copy(DEN).lerp(CAM, nhiet * 0.55);
      k.vlHoc.emissive.copy(DEN).lerp(CAM, nhiet * 0.5);
      k.nut.visible = mo < 0.999;
      k.nut.scale.setScalar(Math.max(0.001, 1 - mo));
      for (let i = 0; i < lo.length; i++) {
        const [, , lx, ly] = LO[i]!;
        lo[i]!.visible = mo > 0.01;
        lo[i]!.scale.set(Math.max(0.001, lx * mo), Math.max(0.001, ly * mo), 1);
      }
      vlVien.opacity = vo * 0.95;
      vien.visible = vo > 0.01;
      (quang.material as THREE.SpriteMaterial).opacity = nhiet * 0.5;
      quang.visible = nhiet > 0.01;
      lop.dat(s);
      out.x = 0;
      out.y = hy - ry + 0.015;
      out.z = 0.2;
      out.co = 0.48;
      out.neo = 'day';
      out.keoDai = false;
      out.sang = 0;
      out.nhiet = nhiet;
    },
  };
}

// ---------------------------------------------------------------- mạch cắt đá siêu mafic (đới phản ứng)

function doiPhanUng(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const W = 2.6, D = 1.3, H0 = 0.38, H = 1.8;
  // Hai loại đá: đá chủ siêu mafic (trên), khối pegmatit sáng (dưới).
  const vlChu = new THREE.MeshStandardMaterial({ map: vanSieuMafic(), color: '#ffffff', roughness: 0.8, metalness: 0, emissive: '#000000' });
  const chu = luoi(new THREE.BoxGeometry(W, H - H0, D), vlChu);
  chu.position.y = H0 + (H - H0) / 2;
  const texPeg = vanGranit();
  const vlPeg = new THREE.MeshStandardMaterial({ map: texPeg, color: '#f6f3ee', roughness: 0.75, metalness: 0 });
  const nen = luoi(new THREE.BoxGeometry(W, H0, D), vlPeg);
  nen.position.y = H0 / 2;
  nhom.add(chu, nen);

  // Mạch và đới: tấm dựng đứng trong một nhóm xô nghiêng (cạnh trên, dưới vẫn nằm ngang), mọc theo scale.y.
  const GOC = 0.3, T = Math.tan(GOC);
  const X0 = 0.32, YB = H0 - 0.02;
  const DAI = H + 0.004 - YB;
  const xien = new THREE.Group();
  xien.matrixAutoUpdate = false;
  xien.matrix.makeShear(0, 0, -T, 0, 0, 0).setPosition(X0, YB, 0);
  nhom.add(xien);
  const tam = (sau: number) => {
    const g = new THREE.BoxGeometry(1, 1, sau);
    g.translate(0, 0.5, 0);
    return g;
  };
  const R_MACH = 0.28, R_DOI = 0.24;
  const vlDoi = new THREE.MeshStandardMaterial({ color: '#3b2a20', roughness: 0.42, metalness: 0.18, emissive: '#000000' });
  const doi = luoi(tam(D + 0.012), vlDoi, false);
  doi.position.y = 0;
  doi.visible = false;
  const vlMach = new THREE.MeshStandardMaterial({ map: texPeg, color: '#ffffff', roughness: 0.7, metalness: 0, emissive: '#000000' });
  const mach = luoi(tam(D + 0.03), vlMach, false);
  mach.scale.x = R_MACH;
  mach.visible = false;
  xien.add(doi, mach);
  /** Tâm mạch ở độ cao y (thế giới). */
  const tamX = (y: number) => X0 - T * (y - YB);

  // Tinh thể nhỏ trong đới, hai bên mạch, nhô khỏi mặt trước, dọc theo mạch.
  const cho: { p: THREE.Vector3; q: THREE.Quaternion; k: number }[] = [];
  const r = ngauNhien(29);
  const huong = new THREE.Vector3();
  const Y = [0.55, 0.82, 1.1, 1.38, 1.6, 0.68, 0.96, 1.24, 1.5];
  Y.forEach((y, i) => {
    const ben = i < 5 ? -1 : 1;
    const p = new THREE.Vector3(tamX(y) + ben * (R_MACH / 2 + R_DOI * 0.5), y, D / 2 - 0.02);
    huong.set(-Math.sin(GOC) + (r() - 0.5) * 0.4, Math.cos(GOC), 0.45 + r() * 0.3).normalize();
    cho.push({ p, q: new THREE.Quaternion().setFromUnitVectors(LEN, huong), k: 0.13 + r() * 0.08 });
  });
  const dam = damTinhThe(hinhLangTru(), cho);
  nhom.add(dam.m);

  const Y_GIUA = (H0 + H) / 2;
  const quang = quangSang(tq, '#ff8a3d');
  quang.position.set(tamX(Y_GIUA), Y_GIUA, D / 2 + 0.2);
  quang.scale.set(1.3, 2.4, 1);
  nhom.add(quang);
  const xChinh = tamX(H) - (R_MACH / 2 + R_DOI * 0.5);

  return {
    nhom,
    den: [tamX(Y_GIUA), Y_GIUA, D / 2 + 0.6],
    nhin: [0, 0.85, 0],
    cach: 7.6,
    cao: 0.3,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      const len = gd === 0 ? 0 : gd === 1 ? Math.min(1, tr * 1.25) : 1;
      const rong = gd === 0 ? 0 : gd === 1 ? 0.35 * tr : gd === 2 ? 0.35 + 0.65 * tr : 1;
      // Dung dịch nóng dọc mạch: cam nhẹ khi xâm nhập, tắt dần khi tinh thể mọc.
      const nhiet = gd === 1 ? 0.7 * Math.min(1, tr * 2) : gd === 2 ? 0.7 * (1 - tr) : 0;
      mach.visible = len > 0.001;
      mach.scale.y = Math.max(0.001, (DAI + 0.003) * len);
      doi.visible = len > 0.001 && rong > 0.005;
      doi.scale.set(R_MACH + 2 * R_DOI * rong, Math.max(0.001, DAI * len), 1);
      vlMach.emissive.copy(DEN).lerp(CAM, nhiet * 0.2);
      vlDoi.emissive.copy(DEN).lerp(CAM, nhiet * 0.15);
      (quang.material as THREE.SpriteMaterial).opacity = nhiet * 0.4;
      quang.visible = nhiet > 0.01;
      dam.dat(s);
      // Tinh thể chính: đứng trên mặt trên khối, trong dải đới bên trái mạch.
      out.x = xChinh;
      out.y = H;
      out.z = 0.12;
      out.co = 0.55;
      out.neo = 'day';
      out.keoDai = false;
      out.sang = 0;
      // Sáng cam nhẹ: đèn nóng chỉ nửa mức của các cảnh có magma, lửa.
      out.nhiet = nhiet * 0.5;
    },
  };
}

// ---------------------------------------------------------------- Verneuil

function verneuil(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const vlKhung = new THREE.MeshStandardMaterial({ color: '#6c7a86', roughness: 0.4, metalness: 0.75 });
  const vlGom = new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 0.85, metalness: 0 });
  const vlBe = new THREE.MeshStandardMaterial({ color: '#4b5660', roughness: 0.45, metalness: 0.6 });

  // Giá: cột sau, tay ngang đỡ phễu.
  const cot = luoi(new THREE.BoxGeometry(0.16, 3.4, 0.16), vlKhung);
  cot.position.set(-1.05, 1.7, -0.45);
  const tay = luoi(new THREE.BoxGeometry(1.1, 0.1, 0.12), vlKhung);
  tay.position.set(-0.52, 2.95, -0.45);
  const de = luoi(new THREE.CylinderGeometry(0.7, 0.75, 0.08, 40), vlKhung);
  de.position.y = 0.04;
  // Phễu bột, đèn khò.
  const pheu = luoi(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 32), vlKhung);
  pheu.position.y = 3.1;
  const coPheu = luoi(new THREE.CylinderGeometry(0.36, 0.1, 0.32, 32), vlKhung);
  coPheu.position.y = 2.69;
  const ong = luoi(new THREE.CylinderGeometry(0.1, 0.13, 0.36, 24), vlGom);
  ong.position.y = 2.35;
  nhom.add(cot, tay, de, pheu, coPheu, ong);

  // Ngọn lửa: hai nón cộng sáng, đầu nhọn chĩa xuống.
  const DINH_LUA = 2.17;
  const hinhLua = new THREE.ConeGeometry(1, 1, 24, 1, true);
  hinhLua.rotateX(Math.PI);
  hinhLua.translate(0, -0.5, 0);
  const lua = new THREE.Mesh(hinhLua, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#ff9a3c').multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide,
  }));
  lua.position.y = DINH_LUA;
  const luaTrong = new THREE.Mesh(hinhLua, new THREE.MeshBasicMaterial({
    color: new THREE.Color('#fff1c4').multiplyScalar(1.8), transparent: true, opacity: 0.75, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  luaTrong.position.y = DINH_LUA;
  lua.renderOrder = luaTrong.renderOrder = 3;
  nhom.add(lua, luaTrong);
  const LUA = { r: 0.15, cao: 0.62, rTrong: 0.07, caoTrong: 0.36 };

  // Bột rơi từ phễu qua lửa.
  const N = 48;
  const viTri = new Float32Array(N * 3);
  const r = ngauNhien(5);
  for (let i = 0; i < N; i++) {
    viTri[i * 3] = (r() - 0.5) * 0.12;
    viTri[i * 3 + 1] = 1.75 + r() * 0.8;
    viTri[i * 3 + 2] = (r() - 0.5) * 0.12;
  }
  const hinhHat = new THREE.BufferGeometry();
  const thuocTinh = new THREE.BufferAttribute(viTri, 3);
  thuocTinh.setUsage(THREE.DynamicDrawUsage);
  hinhHat.setAttribute('position', thuocTinh);
  const hat = new THREE.Points(hinhHat, new THREE.PointsMaterial({ color: '#f4f1ea', size: 0.035, transparent: true, opacity: 0.85, depthWrite: false }));
  hat.frustumCulled = false;
  nhom.add(hat);

  // Bệ hạ dần (trụ cao 1, đáy ở 0), giọt nóng chảy trên đỉnh boule.
  const hinhBe = new THREE.CylinderGeometry(0.13, 0.15, 1, 28);
  hinhBe.translate(0, 0.5, 0);
  const be = luoi(hinhBe, vlBe);
  be.position.y = 0.08;
  const giot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf7a').multiplyScalar(1.4), toneMapped: false }));
  const quang = quangSang(tq, '#ffb060');
  quang.scale.setScalar(1.6);
  nhom.add(be, giot, quang);

  /** Đỉnh boule luôn ngay dưới chóp lửa. */
  const DINH_BOULE = DINH_LUA - 0.52;
  const CAO_BOULE = 1.15;
  let luaHien = 1;
  const apLua = (k: number, lay: number) => {
    lua.visible = luaTrong.visible = k > 0.01;
    lua.scale.set(LUA.r * (1 + lay * 0.3), Math.max(0.001, LUA.cao * k * (1 + lay)), LUA.r * (1 + lay * 0.3));
    luaTrong.scale.set(LUA.rTrong, Math.max(0.001, LUA.caoTrong * k * (1 - lay * 0.5)), LUA.rTrong);
  };

  return {
    nhom,
    den: [0, DINH_BOULE + 0.15, 0.35],
    nhin: [0, 1.55, 0],
    cach: 7.6,
    cao: 0.22,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      const tat = gd >= 3;
      luaHien = tat ? Math.max(0, 1 - tr * 3) : gd === 0 ? 0.6 + 0.4 * tr : 1;
      apLua(luaHien, 0);
      hat.visible = !tat && gd <= 2 && !s.tinh;
      const caoBoule = CAO_BOULE * kep(s.lon);
      const dinhBe = Math.max(0.1, DINH_BOULE - caoBoule);
      be.scale.y = dinhBe - 0.08;
      giot.visible = gd === 1 || gd === 2;
      giot.scale.setScalar(gd === 1 ? 0.5 + 0.5 * tr : 1);
      giot.position.y = DINH_BOULE + 0.02;
      const nhiet = tat ? Math.max(0, 1 - tr * 1.6) : gd === 0 ? 0.5 * tr + 0.3 : 1;
      quang.position.set(0, DINH_BOULE + 0.05, 0.05);
      (quang.material as THREE.SpriteMaterial).opacity = nhiet * 0.7;
      quang.visible = nhiet > 0.01;
      out.x = 0;
      out.y = dinhBe;
      out.z = 0;
      out.co = s.dang === 'boule' ? CAO_BOULE : 0.6;
      out.neo = 'day';
      out.keoDai = true;
      out.sang = tat ? Math.max(0, 1 - tr * 2) * 0.8 : gd === 2 ? 0.55 : 0;
      out.nhiet = nhiet;
    },
    hoatCanh(dt, t) {
      const ts = t / 1000;
      const lay = Math.sin(ts * 13) * 0.05 + Math.sin(ts * 29 + 1.3) * 0.035;
      apLua(luaHien, lay);
      if (hat.visible) {
        for (let i = 0; i < N; i++) {
          let y = viTri[i * 3 + 1]! - dt * (0.55 + (i % 5) * 0.06);
          if (y < 1.72) y += 0.85;
          viTri[i * 3 + 1] = y;
        }
        thuocTinh.needsUpdate = true;
      }
    },
  };
}

// ---------------------------------------------------------------- nồi hấp thuỷ nhiệt

function thuyNhiet(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const R = 0.72;
  const KHE = 1.35; // bề rộng cửa sổ (rad), quay về phía máy quay (+z)
  const vlThep = new THREE.MeshStandardMaterial({ color: '#a3adb4', roughness: 0.32, metalness: 0.85, emissive: '#000000' });
  const vlTrong = new THREE.MeshStandardMaterial({ color: '#3a454d', roughness: 0.6, metalness: 0.4, side: THREE.BackSide, emissive: '#000000' });
  const Y0 = 0.12, Y1 = 0.72, Y2 = 1.82, Y3 = 2.3;
  const tru = (y0: number, y1: number, t0 = 0, dai = Math.PI * 2) => {
    const g = new THREE.CylinderGeometry(R, R, y1 - y0, 48, 1, true, t0, dai);
    g.translate(0, (y0 + y1) / 2, 0);
    return g;
  };
  const duoi = luoi(tru(Y0, Y1), vlThep);
  const giua = luoi(tru(Y1, Y2, KHE / 2, Math.PI * 2 - KHE), vlThep);
  const tren = luoi(tru(Y2, Y3), vlThep);
  const vom = luoi(new THREE.SphereGeometry(R, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2), vlThep);
  vom.scale.y = 0.42;
  vom.position.y = Y3;
  const day = luoi(new THREE.CylinderGeometry(R, R, 0.04, 48), vlThep);
  day.position.y = Y0;
  const vanh = (y: number) => {
    const m = luoi(new THREE.TorusGeometry(R + 0.02, 0.045, 10, 48), vlThep);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    return m;
  };
  const chan = luoi(new THREE.CylinderGeometry(0.5, 0.6, 0.12, 40), vlThep);
  chan.position.y = 0.06;
  // Thành trong (nhìn qua cửa sổ), nắp van trên đỉnh.
  const trong = new THREE.Mesh(tru(Y0, Y3 + 0.02).scale(0.97, 1, 0.97), vlTrong);
  const van = luoi(new THREE.CylinderGeometry(0.08, 0.08, 0.28, 20), vlThep);
  van.position.y = Y3 + 0.42;
  nhom.add(duoi, giua, tren, vom, day, vanh(Y1), vanh(Y2), vanh(Y3), chan, trong, van);

  // Nước trong nồi, kính cửa sổ.
  const hinhNuoc = new THREE.CylinderGeometry(R * 0.95, R * 0.95, 1, 40);
  hinhNuoc.translate(0, 0.5, 0);
  const nuoc = new THREE.Mesh(hinhNuoc, new THREE.MeshStandardMaterial({
    color: '#7fb7d6', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.3, depthWrite: false,
  }));
  nuoc.position.y = Y0 + 0.02;
  nuoc.renderOrder = 2;
  const kinh = new THREE.Mesh(
    new THREE.CylinderGeometry(R + 0.005, R + 0.005, Y2 - Y1, 32, 1, true, -KHE / 2, KHE).translate(0, (Y1 + Y2) / 2, 0),
    new THREE.MeshStandardMaterial({ color: '#d4e6ee', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 2 }),
  );
  kinh.renderOrder = 4;
  nhom.add(nuoc, kinh);

  // Chất dinh dưỡng dưới đáy, giá treo mầm.
  const dinhDuong = luoi(new THREE.ConeGeometry(0.42, 0.32, 28), new THREE.MeshStandardMaterial({ color: '#cfcac0', roughness: 0.95 }));
  dinhDuong.position.set(0, Y0 + 0.18, 0);
  const day1 = luoi(new THREE.CylinderGeometry(0.012, 0.012, 1, 8), vlThep, false);
  const Y_MAM = 1.05;
  day1.scale.y = Y3 - Y_MAM - 0.1;
  day1.position.set(0, (Y3 + Y_MAM) / 2 - 0.05, 0.3);
  // Bộ gia nhiệt ở đáy: vòng đỏ khi nóng.
  const vlNhiet = new THREE.MeshStandardMaterial({ color: '#4a3a33', roughness: 0.5, metalness: 0.3, emissive: '#000000' });
  const nhiet = luoi(new THREE.TorusGeometry(R + 0.05, 0.06, 10, 48), vlNhiet);
  nhiet.rotation.x = Math.PI / 2;
  nhiet.position.y = 0.3;
  nhom.add(dinhDuong, day1, nhiet);

  // Bọt khí trong nước khi nóng.
  const N = 30;
  const vt = new Float32Array(N * 3);
  const r = ngauNhien(9);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, rr = Math.sqrt(r()) * R * 0.75;
    vt[i * 3] = Math.cos(a) * rr;
    vt[i * 3 + 1] = Y0 + 0.1 + r() * 1.2;
    vt[i * 3 + 2] = Math.sin(a) * rr;
  }
  const hinhBot = new THREE.BufferGeometry();
  const ttBot = new THREE.BufferAttribute(vt, 3);
  ttBot.setUsage(THREE.DynamicDrawUsage);
  hinhBot.setAttribute('position', ttBot);
  const bot = new THREE.Points(hinhBot, new THREE.PointsMaterial({ color: '#e8f4fa', size: 0.04, transparent: true, opacity: 0.7, depthWrite: false }));
  bot.frustumCulled = false;
  bot.renderOrder = 3;
  nhom.add(bot);

  const quang = quangSang(tq, '#ff8a3d');
  quang.position.set(0, 0.45, R + 0.1);
  quang.scale.setScalar(2.2);
  nhom.add(quang);
  let mucNuoc = 1.3;

  return {
    nhom,
    den: [0, 0.8, 0.45],
    nhin: [0, 1.15, 0],
    cach: 7.6,
    cao: 0.28,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      mucNuoc = gd === 0 ? 0.45 + 0.85 * tr : 1.3;
      nuoc.scale.y = mucNuoc;
      const n = gd === 0 ? 0 : gd === 1 ? tr : gd === 2 ? 1 : Math.max(0, 1 - tr * 1.4);
      vlNhiet.emissive.copy(DEN).lerp(CAM, n);
      vlTrong.emissive.copy(DEN).lerp(CAM, n * 0.08);
      (quang.material as THREE.SpriteMaterial).opacity = n * 0.45;
      quang.visible = n > 0.01;
      bot.visible = n > 0.3 && !s.tinh;
      // Chất dinh dưỡng tan dần khi tinh thể lớn.
      dinhDuong.scale.set(1, Math.max(0.05, 1 - kep(s.lon) * 0.7), 1);
      out.x = 0;
      out.y = Y_MAM;
      out.z = 0.3;
      out.co = 0.8;
      out.neo = 'giua';
      out.keoDai = false;
      out.sang = 0;
      out.nhiet = n;
    },
    hoatCanh(dt) {
      if (!bot.visible) return;
      const dinh = Y0 + 0.02 + mucNuoc;
      for (let i = 0; i < N; i++) {
        let y = vt[i * 3 + 1]! + dt * (0.35 + (i % 4) * 0.08);
        if (y > dinh) y = Y0 + 0.1;
        vt[i * 3 + 1] = y;
      }
      ttBot.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- nồi bạch kim (trợ dung)

function troDung(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const gach = luoi(new THREE.BoxGeometry(1.9, 0.5, 1.4), new THREE.MeshStandardMaterial({ color: '#d9cfc0', roughness: 0.95 }));
  gach.position.y = 0.25;
  const vlPt = new THREE.MeshStandardMaterial({ color: '#dcdcd6', roughness: 0.28, metalness: 0.55, emissive: '#000000', side: THREE.DoubleSide, envMapIntensity: 1.8 });
  // Nồi: thành ngoài rồi thành trong (có bề dày), miệng loe nhẹ.
  const S = 1.15;
  const noi = luoi(new THREE.LatheGeometry([
    [0.001, 0], [0.42, 0], [0.47, 0.04], [0.52, 0.8], [0.56, 0.86], [0.53, 0.88], [0.49, 0.82], [0.45, 0.1], [0.001, 0.07],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 48), vlPt);
  noi.scale.setScalar(S);
  noi.position.y = 0.5;
  nhom.add(gach, noi);
  // Mặt chất nóng chảy: đĩa trong lòng nồi (cao 0,62 thân nồi, bán kính trong ≈ 0,5).
  const Y_MAT = 0.5 + 0.72 * S;
  const vlChay = new THREE.MeshStandardMaterial({ color: '#e9e2d3', roughness: 0.25, metalness: 0, emissive: '#000000' });
  const mat = new THREE.Mesh(new THREE.CircleGeometry(0.486 * S, 40), vlChay);
  mat.rotation.x = -Math.PI / 2;
  mat.position.y = Y_MAT;
  mat.receiveShadow = true;
  // Bột trước khi nung: đống bột trắng.
  const bot = luoi(new THREE.ConeGeometry(0.4 * S, 0.3, 32), new THREE.MeshStandardMaterial({ color: '#f1eee6', roughness: 0.95 }));
  bot.position.y = 0.5 + 0.22 * S;
  const quang = quangSang(tq, '#ff8a3d');
  quang.position.set(0, Y_MAT + 0.12, 0);
  quang.scale.setScalar(1.25);
  nhom.add(mat, bot, quang);

  const mauNong = new THREE.Color('#ffb070');
  const mauNguoi = new THREE.Color('#c9c3b6');
  const mauBot = new THREE.Color('#e9e2d3');

  return {
    nhom,
    den: [0, Y_MAT + 1.1, 0.6],
    nhin: [0, 0.8, 0],
    cach: 7.8,
    cao: 0.55,
    capNhat(s, gd, out) {
      const tr = kep(s.trong);
      const n = gd === 0 ? tr * 0.4 : gd === 1 ? 0.4 + 0.6 * tr : gd === 2 ? 1 - tr * 0.4 : Math.max(0, 0.6 - tr);
      // Đống bột tan dần thành mặt chất nóng chảy.
      const tan = gd === 0 ? tr * 0.5 : gd === 1 ? 0.5 + 0.5 * tr : 1;
      bot.visible = tan < 0.98;
      bot.scale.set(1, Math.max(0.001, 1 - tan), 1);
      mat.visible = tan > 0.05;
      vlChay.color.copy(mauBot).lerp(gd >= 3 ? mauNguoi : mauNong, gd >= 3 ? tr : n * 0.5);
      vlChay.emissive.copy(DEN).lerp(CAM, n * 0.9);
      vlPt.emissive.copy(DEN).lerp(CAM, n * 0.04);
      (quang.material as THREE.SpriteMaterial).opacity = n * 0.4;
      quang.visible = n > 0.01;
      out.x = 0.05;
      out.y = Y_MAT - 0.015;
      out.z = 0.05;
      out.co = 0.55;
      out.neo = 'day';
      out.keoDai = false;
      out.sang = gd === 2 ? n * 0.4 : 0;
      out.nhiet = n;
    },
  };
}

// ---------------------------------------------------------------- dung nham bazan chở đá từ sâu lên

/** Khối nhân lherzolit: xanh ô liu lốm đốm. */
const vanNhan = () => texCanvas(128, (g, px) => {
  g.fillStyle = '#6f8a3a';
  g.fillRect(0, 0, px, px);
  const r = ngauNhien(37);
  const mau = ['#a3b56a', '#3f4f22', '#86a04c', '#2f3a1a'];
  for (let i = 0; i < 260; i++) {
    g.fillStyle = mau[Math.floor(r() * mau.length)]!;
    const s = 1.5 + r() * 4;
    g.fillRect(r() * px, r() * px, s, s);
  }
}, 1);

function bazanMang(tq: THREE.Texture): Binh {
  const nhom = new THREE.Group();
  const W = 2.7, D = 1.0;
  const MOHO = 0.86, VO_DUOI = 1.3, TOP = 1.92;
  const Z = D / 2;
  /** Độ sâu 0 (mặt đất) – 1 (đáy) sang y. */
  const yTheoSau = (d: number) => TOP - d * (TOP - 0.04);
  const tang = (y0: number, y1: number, mau: string) => {
    const m = luoi(new THREE.BoxGeometry(W, y1 - y0, D), new THREE.MeshStandardMaterial({ color: mau, roughness: 0.85, metalness: 0 }));
    m.position.y = (y0 + y1) / 2;
    nhom.add(m);
    return m;
  };
  tang(0, MOHO, '#4a4630'); // lớp phủ
  tang(MOHO, VO_DUOI, '#6d6358'); // vỏ dưới
  tang(VO_DUOI, TOP - 0.06, '#8b8072'); // vỏ trên
  const vlDat = new THREE.MeshStandardMaterial({ color: '#7a6a4f', roughness: 0.95, metalness: 0 });
  const dat = luoi(new THREE.BoxGeometry(W, 0.06, D), vlDat);
  dat.position.y = TOP - 0.03;
  nhom.add(dat);
  const truoc = (m: THREE.Object3D, x: number, y: number, lop = 1) => { m.position.set(x, y, Z + 0.002 * lop); nhom.add(m); return m; };
  // Moho: vạch sáng mảnh trên mặt trước.
  truoc(new THREE.Mesh(new THREE.PlaneGeometry(W, 0.016), new THREE.MeshStandardMaterial({ color: '#cdbf95', roughness: 0.8 })), 0, MOHO);
  // Túi bazan kiềm ở đáy (chờ sẵn), nóng đỏ cam.
  const vlTui = new THREE.MeshStandardMaterial({ color: '#c4522a', roughness: 0.6, emissive: '#000000' });
  const gTui = new THREE.CircleGeometry(1, 32, 0, Math.PI);
  gTui.scale(0.6, 0.16, 1);
  truoc(new THREE.Mesh(gTui, vlTui), 0.05, 0.001);
  // Khối nhân lherzolit trên mặt trước; khối thứ ba chứa peridot, đi theo peridot.
  const vlNhan = new THREE.MeshStandardMaterial({ map: vanNhan(), color: '#ffffff', roughness: 0.8 });
  const gNhan = elip(1, 0.7);
  const nhanO = (x: number, y: number, r: number) => { const m = truoc(new THREE.Mesh(gNhan, vlNhan), x, y, 2); m.scale.setScalar(r); return m; };
  nhanO(-0.95, 0.4, 0.15);
  nhanO(-0.68, 0.18, 0.11);
  const NOI: Record<LoaiDa, [number, number]> = { sapphire: [-0.45, yTheoSau(SAU_DA.sapphire)], zircon: [0.6, yTheoSau(SAU_DA.zircon)], peridot: [-0.35, yTheoSau(SAU_DA.peridot)] };
  const nhanPeridot = nhanO(NOI.peridot[0], NOI.peridot[1], 0.16);
  // Khối magma felsic kiềm ở vỏ dưới (theo một mô hình đề xuất; 3D không vẽ chữ).
  const vlFelsic = new THREE.MeshStandardMaterial({ color: '#efd98a', roughness: 0.5, emissive: '#000000' });
  truoc(new THREE.Mesh(elip(0.42, 0.11), vlFelsic), NOI.sapphire[0], NOI.sapphire[1], 2);
  // Vùng zircon "nơi kết tinh chưa rõ": vòng nét đứt.
  const vlVung = new THREE.MeshBasicMaterial({ color: '#e6d6b4', transparent: true, opacity: 0.35, depthWrite: false });
  const vung = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const g = new THREE.RingGeometry(0.94, 1, 8, 1, (Math.PI * 2 * i) / 12, Math.PI / 9);
    g.scale(0.26, 0.12, 1);
    vung.add(new THREE.Mesh(g, vlVung));
  }
  truoc(vung, NOI.zircon[0], NOI.zircon[1], 2);
  // Ống núi lửa: dải tối trên mặt trước; dung nham dâng theo ống (dải cao 1, đáy ở 0, co theo y).
  const X_ONG = 0.05;
  truoc(new THREE.Mesh(new THREE.PlaneGeometry(0.13, TOP - 0.02).translate(0, (TOP - 0.02) / 2, 0), new THREE.MeshStandardMaterial({ color: '#2a2320', roughness: 0.9 })), X_ONG, 0.01, 2);
  const vlNham = new THREE.MeshStandardMaterial({ color: '#e0602a', roughness: 0.5, emissive: '#000000' });
  const nham = truoc(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1).translate(0, 0.5, 0), vlNham), X_ONG, 0.01, 3);
  nham.visible = false;
  // Mặt đất: đồi thấp, suối.
  const doi = luoi(new THREE.SphereGeometry(0.45, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), vlDat);
  doi.scale.set(1, 0.3, 0.95);
  doi.position.set(-0.75, TOP, -0.02);
  const suoi = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, D), new THREE.MeshStandardMaterial({ color: '#4f8fb8', roughness: 0.15 }));
  suoi.position.set(0.85, TOP + 0.002, 0);
  nhom.add(doi, suoi);
  // Bazan tholeiit: khe nứt bên phải, dòng xám tràn trên mặt (không chở gì). Tấm phủ cao 1, co theo x.
  const vlKhe = new THREE.MeshStandardMaterial({ color: '#8d8f91', roughness: 0.8 });
  const khe = truoc(new THREE.Mesh(new THREE.PlaneGeometry(0.025, TOP - 1.0).translate(0, (TOP - 1.0) / 2, 0), vlKhe), 1.15, 1.0, 2);
  const vlThol = new THREE.MeshStandardMaterial({ color: '#8d8f91', roughness: 0.85 });
  const thol = luoi(new THREE.BoxGeometry(1, 0.04, D * 0.96), vlThol, false);
  thol.position.y = TOP + 0.02;
  // Bazan kiềm tràn quanh miệng ống: đỏ cam, nguội thành đen, mục thành đất đỏ.
  const vlTran = new THREE.MeshStandardMaterial({ color: '#e0602a', roughness: 0.6, emissive: '#000000' });
  const tran = luoi(new THREE.BoxGeometry(1, 0.05, D * 0.9), vlTran, false);
  tran.position.set(X_ONG, TOP + 0.025, 0);
  nhom.add(thol, tran);
  // Sỏi sa khoáng: sườn đồi (sapphire, peridot) và lòng suối (zircon).
  const DICH: Record<LoaiDa, [number, number, number]> = { sapphire: [-0.28, TOP + 0.06, 0.3], peridot: [-0.12, TOP + 0.06, 0.18], zircon: [0.85, TOP + 0.05, 0.28] };
  const N = 26;
  const soi = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.035, 0), new THREE.MeshStandardMaterial({ color: '#b3a68f', roughness: 0.9 }), N);
  {
    const r = ngauNhien(41);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sv = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      const o = i < 18 ? DICH.sapphire : DICH.zircon;
      p.set(o[0] + (i < 18 ? 0.1 : 0) + (r() - 0.5) * (i < 18 ? 0.5 : 0.12), TOP + 0.012, o[2] + (r() - 0.5) * 0.5);
      q.setFromEuler(e.set(r() * 3, r() * 3, r() * 3));
      const c = 0.7 + r() * 0.8;
      soi.setMatrixAt(i, m4.compose(p, q, sv.set(c, c * 0.6, c)));
    }
  }
  soi.castShadow = true;
  soi.receiveShadow = true;
  soi.visible = false;
  nhom.add(soi);
  // Đá phụ, và đá chính khi tắt bazan kiềm (đá chính có kết quả thì là tinh thể chung của sân khấu): một mesh mỗi loại.
  const LOAI: readonly LoaiDa[] = ['sapphire', 'zircon', 'peridot'];
  const DANG: Record<LoaiDa, 'thung-luc-giac' | 'lang-tru-bon-phuong' | 'manh-mon'> = { sapphire: 'thung-luc-giac', zircon: 'lang-tru-bon-phuong', peridot: 'manh-mon' };
  const phu = {} as Record<LoaiDa, { m: THREE.Mesh; vl: THREE.MeshStandardMaterial; cao: number }>;
  for (const l of LOAI) {
    const g = dungHinh(DANG[l]);
    g.computeBoundingBox();
    const vl = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2, metalness: 0.05, emissive: '#000000', envMapIntensity: 1.5 });
    const m = luoi(g, vl);
    m.visible = false;
    nhom.add(m);
    phu[l] = { m, vl, cao: g.boundingBox ? g.boundingBox.max.y - g.boundingBox.min.y : 1 };
  }
  const quang = quangSang(tq, '#ff8a3d');
  quang.scale.set(1.2, 2.2, 1);
  quang.position.set(X_ONG, 0.9, Z + 0.25);
  nhom.add(quang);

  const CAM_NHAM = new THREE.Color('#e0602a'), MAU_DEN = new THREE.Color('#2b2b2c'), MAU_DO = new THREE.Color('#9a4a2c'), MAU_THOL = new THREE.Color('#8d8f91');
  const mauFelsic = new THREE.Color('#efd98a'), mauFelsicNguoi = new THREE.Color('#c9b77a'), SANG_FELSIC = new THREE.Color('#d9b84a');
  const LECH_ONG: Record<LoaiDa, number> = { sapphire: -0.025, zircon: 0.03, peridot: 0 };
  /** Vị trí (tâm) một đá theo pha. */
  const viTri = (l: LoaiDa, v: ReturnType<typeof viTriDa>, out: THREE.Vector3) => {
    const [nx, ny] = NOI[l];
    const [dx, dy, dz] = DICH[l];
    const xOng = nx + (X_ONG + LECH_ONG[l] - nx) * v.vao;
    const yOng = v.sau < SAU_DA[l] ? Math.min(yTheoSau(v.sau), TOP - 0.06) : ny;
    out.set(xOng + (dx - xOng) * v.sa, yOng + (dy - yOng) * v.sa, Z + 0.03 + (dz - Z - 0.03) * v.sa);
    return out;
  };
  const tam = new THREE.Vector3();

  return {
    nhom,
    den: [X_ONG, 1.2, Z + 0.6],
    nhin: [0, 1.0, 0],
    cach: 8.2,
    cao: 0.26,
    capNhat(s, gd0, out) {
      const gd = gd0 === 1 ? 0 : gd0;
      const p = gd0 === 1 ? phaBazan(0, { ...s, trong: 1 }) : phaBazan(gd0, s);
      vlFelsic.color.copy(mauFelsic).lerp(mauFelsicNguoi, gd >= 3 ? 1 : 0);
      vlFelsic.emissive.copy(DEN).lerp(SANG_FELSIC, gd >= 3 ? 0 : 0.35 * p.hien);
      vlTui.emissive.copy(DEN).lerp(CAM, 0.3 + 0.3 * p.hien - 0.3 * p.dau);
      nham.visible = p.dau > 0.001;
      nham.scale.y = Math.max(0.001, Math.min(TOP - 0.03, yTheoSau(1 - p.dau)) - 0.01);
      vlNham.color.copy(MAU_DEN).lerp(CAM_NHAM, p.nong);
      vlNham.emissive.copy(DEN).lerp(CAM, p.nong * 0.8);
      khe.visible = p.tholeiit > 0.01;
      thol.visible = p.tholeiit > 0.01;
      const rThol = 0.08 + 0.3 * p.tholeiit;
      thol.scale.x = rThol;
      thol.position.x = Math.min(1.33 - rThol / 2, 1.15);
      vlThol.color.copy(MAU_THOL).lerp(MAU_DO, p.muc);
      tran.visible = p.tran > 0.01;
      tran.scale.x = 0.15 + 0.75 * p.tran;
      vlTran.color.copy(MAU_DEN).lerp(p.muc > 0 ? MAU_DO : CAM_NHAM, p.muc > 0 ? p.muc : p.nong);
      vlTran.emissive.copy(DEN).lerp(CAM, p.nong * 0.7);
      soi.visible = p.sa > 0.02;
      soi.scale.set(1, Math.max(0.001, p.sa), 1);
      // Đá: đá chính cho tinh thể chung (out), đá phụ cho mesh riêng.
      const ds = daTrenCanh(s);
      const l0 = Math.min(1, Math.max(0, Number.isFinite(s.lon) ? s.lon : 0));
      // Tinh thể chung của sân khấu chỉ vẽ khi kết quả có tinh thể; tắt bazan kiềm thì đá chính (ketQuaPhun) vẽ bằng mesh riêng.
      const dungChung = !!s.dang && s.dang !== 'khong';
      const chinh = dungChung ? ds.find((d) => d.chinh) : undefined;
      for (const l of LOAI) {
        const d = ds.find((x) => x.loai === l && !(x.chinh && dungChung));
        const f = phu[l];
        f.m.visible = !!d && l0 > 0.004;
        if (!f.m.visible) continue;
        const v = viTriDa(l, p);
        viTri(l, v, tam);
        const k = (d!.chinh ? 0.3 : 0.19) * (0.12 + 0.88 * l0);
        f.m.scale.setScalar(k);
        f.m.position.set(tam.x, tam.y - (f.cao * k) / 2, tam.z);
        f.vl.color.set(d!.mau);
        f.vl.emissive.copy(f.vl.color).multiplyScalar(0.1);
        f.vl.roughness = 0.2 + 0.45 * v.mon;
      }
      // Khối nhân chứa peridot theo peridot (khi có peridot), mờ dần ở sa khoáng.
      const coPer = ds.some((d) => d.loai === 'peridot') && l0 > 0.004;
      if (coPer) {
        const v = viTriDa('peridot', p);
        viTri('peridot', v, tam);
        nhanPeridot.position.set(tam.x, tam.y, Z + 0.004 + 0.02 * v.vao);
        nhanPeridot.scale.setScalar(Math.max(0.001, 0.16 * (1 - 0.45 * v.vao) * (1 - v.sa)));
        nhanPeridot.visible = v.sa < 0.99;
      } else {
        nhanPeridot.position.set(NOI.peridot[0], NOI.peridot[1], Z + 0.004);
        nhanPeridot.scale.setScalar(0.16);
        nhanPeridot.visible = true;
      }
      (quang.material as THREE.SpriteMaterial).opacity = p.nong * 0.45;
      quang.visible = p.nong > 0.01;
      if (chinh) {
        const v = viTriDa(chinh.loai, p);
        viTri(chinh.loai, v, tam);
        out.x = tam.x; out.y = tam.y; out.z = tam.z;
        out.mon = v.mon;
      } else {
        out.x = NOI.sapphire[0]; out.y = NOI.sapphire[1]; out.z = Z + 0.03;
      }
      out.co = 0.3;
      out.neo = 'giua';
      out.keoDai = false;
      out.sang = 0;
      out.nhiet = p.nong * 0.8;
    },
  };
}

export function taoBinh(kieu: KieuCanh, tq: THREE.Texture): Binh {
  switch (kieu) {
    case 'da-hoa': return daHoa(tq, false);
    case 'pegmatit': return daHoa(tq, true);
    case 'hoc-bazan': return hocBazan(tq);
    case 'doi-phan-ung': return doiPhanUng(tq);
    case 'verneuil': return verneuil(tq);
    case 'thuy-nhiet': return thuyNhiet(tq);
    case 'tro-dung': return troDung(tq);
    case 'bazan-mang': return bazanMang(tq);
    default: return daHoa(tq, false);
  }
}
