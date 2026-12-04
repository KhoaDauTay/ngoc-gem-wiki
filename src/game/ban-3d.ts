// Cảnh 3D của bàn thẩm định (Three.js, WebGL2). Chỉ VẼ: mọi trạng thái (góc xoay, đèn UV, kết quả chất lỏng,
// độ phóng và độ nét của kính lúp) do ban-tham-dinh.ts quyết định rồi đẩy vào đây; module này không biết đá là gì,
// chỉ nhận màu, kiểu cắt, chiết suất (để khúc xạ), hình thức và loại hình bao thể. Import động khi trang game chạy.
// Dụng cụ bày sẵn ở mép sau bàn; chọn dụng cụ nào thì dụng cụ đó tiến vào giữa bàn (Phiên bản 13, docs/phien-ban/v13.md).
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { khoi } from '../kho/da-3d';
import type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu } from './ban';

export type MauVat = {
  slug: string; mau: string; kieu: string; hinhThuc: HinhThuc; baoThe: KieuBaoThe[]; catKhaiRo: boolean;
  /** Chiết suất (mép thấp trong bài) để vật liệu khúc xạ đúng độ "lửa"; null = dùng 1,55. */
  ri: number | null;
};

// Số ngẫu nhiên có hạt giống: cùng mẫu thì bao thể và khối thô vẽ giống nhau mỗi lần.
const hatGiong = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const VI_TRI_CAMERA: Record<string, [number, number, number, number]> = {
  // x, y, z, fov
  nghi: [0, 2.5, 5.6, 34],
  'khuc-xa-ke': [0.4, 2.5, 3.9, 34],
  'phan-cuc': [0, 4.3, 2.3, 32],
  'luong-sac': [1.9, 1.9, 3.6, 32],
  'chat-long': [0, 2.6, 7.4, 34],
  uv: [0.6, 2.2, 4.4, 32],
};
/** Kính lúp: máy quay đặt cách tâm viên đá chừng này (nhìn chếch từ trên), fov chia cho độ phóng. */
const LUP_LECH = new THREE.Vector3(0, 1.3, 2.2);
const LUP_FOV = 34;

export function coWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

// ---------- Khối đá mài giác (bao lồi của các đỉnh, mỗi mặt là một giác phẳng) ----------
const vong = (n: number, r: number, y: number, lech = 0, sx = 1, sz = 1) =>
  Array.from({ length: n }, (_, i) => {
    const g = lech + (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(g) * r * sx, y, Math.sin(g) * r * sz);
  });

/** Giác tròn kiểu brilliant: mặt bàn 56%, vương miện ~34°, đáy ~41°, 8 giác sao, 16 giác gờ trên, 8 giác đáy chính. */
function giacBrilliant(sx = 1, sz = 1) {
  const t = Math.PI / 8;
  const d = [
    ...vong(8, 0.56, 0.3, 0, sx, sz), // mặt bàn
    ...vong(8, 0.8, 0.165, t, sx, sz), // đỉnh giác sao
    ...vong(16, 1, 0.03, 0, sx, sz), // gờ trên
    ...vong(16, 1, -0.03, t / 2, sx, sz), // gờ dưới
    ...vong(8, 0.45, -0.49, 0, sx, sz), // đỉnh giác gờ dưới
    new THREE.Vector3(0, -0.86, 0), // chóp đáy
  ];
  return new ConvexGeometry(d);
}

/** Giác bậc chữ nhật (kiểu ngọc lục bảo): tám cạnh vát góc, ba bậc vương miện, ba bậc đáy, đáy là sống dài. */
function giacBac() {
  const vien = (k: number, y: number) => {
    const w = 1.25 * k, d = 0.9 * k, c = 0.26 * k;
    return [[w, d - c], [w - c, d], [-w + c, d], [-w, d - c], [-w, -d + c], [-w + c, -d], [w - c, -d], [w, -d + c]]
      .map(([x, z]) => new THREE.Vector3(x, y, z));
  };
  const d = [
    ...vien(0.64, 0.3), ...vien(0.82, 0.21), ...vien(0.93, 0.12),
    ...vien(1, 0.03), ...vien(1, -0.03),
    ...vien(0.78, -0.3), ...vien(0.52, -0.5),
    new THREE.Vector3(0.45, -0.62, 0), new THREE.Vector3(-0.45, -0.62, 0),
  ];
  return new ConvexGeometry(d);
}

// Nhãn chữ vẽ lên canvas (số trên cốc chất lỏng).
function taoNhanChu(chu: string, rong = 256) {
  const c = document.createElement('canvas');
  c.width = rong;
  c.height = 96;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(245,236,220,0.92)';
  g.beginPath();
  g.roundRect(8, 8, rong - 16, 80, 14);
  g.fill();
  g.fillStyle = '#2a1d12';
  g.font = '600 52px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(chu, rong / 2, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(0.72 * (rong / 256), 0.27, 1);
  s.renderOrder = 10;
  return s;
}

/** Vân của tấm phân cực: các vạch song song + mũi tên chỉ phương dao động (để thấy hai tấm bắt chéo). */
function vanPhanCuc() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.strokeStyle = 'rgba(255,255,255,0.10)';
  g.lineWidth = 2;
  for (let x = 4; x < 256; x += 10) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 256);
    g.stroke();
  }
  g.strokeStyle = 'rgba(255,236,190,0.85)';
  g.fillStyle = 'rgba(255,236,190,0.85)';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(128, 18);
  g.lineTo(128, 238);
  g.stroke();
  for (const [y, h] of [[10, 1], [246, -1]]) {
    g.beginPath();
    g.moveTo(128, y);
    g.lineTo(114, y + 22 * h);
    g.lineTo(142, y + 22 * h);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

type TuThe = { p: [number, number, number]; s: number; ry: number };
type DungCu3D = { ma: MaDungCu; nhom: THREE.Group; nghi: TuThe; dung: TuThe };

export function taoCanhBan(khung: HTMLElement) {
  const giam = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.transition = 'filter 120ms linear';
  khung.append(renderer.domElement);

  const canh = new THREE.Scene();
  canh.background = new THREE.Color('#120e0b');
  // Môi trường phản chiếu (phòng studio dựng sẵn): giác đá có chỗ để loé, kim loại có thứ để phản chiếu.
  const pmrem = new THREE.PMREMGenerator(renderer);
  canh.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  canh.environmentIntensity = 0.5;
  const may = new THREE.PerspectiveCamera(34, 1, 0.05, 60);

  // ---- Bàn: gỗ, tấm lót da đen ở giữa (nền tương phản để soi đá) ----
  const goVan = (() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#3b2a1d';
    g.fillRect(0, 0, 512, 512);
    const r = hatGiong(11);
    for (let i = 0; i < 140; i++) {
      g.strokeStyle = `rgba(${20 + r() * 30},${12 + r() * 16},${6 + r() * 8},${0.25 + r() * 0.3})`;
      g.lineWidth = 1 + r() * 3;
      const y = r() * 512;
      g.beginPath();
      g.moveTo(0, y);
      g.bezierCurveTo(170, y + (r() - 0.5) * 30, 340, y + (r() - 0.5) * 30, 512, y + (r() - 0.5) * 20);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(3, 3);
    return t;
  })();
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ map: goVan, roughness: 0.78 }));
  ban.rotation.x = -Math.PI / 2;
  ban.receiveShadow = true;
  canh.add(ban);
  const tamLot = new THREE.Mesh(new THREE.CircleGeometry(1.6, 64), new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.95 }));
  tamLot.rotation.x = -Math.PI / 2;
  tamLot.position.y = 0.005;
  tamLot.receiveShadow = true;
  canh.add(tamLot);

  const troi = new THREE.HemisphereLight('#f3e3cc', '#20160f', 0.35);
  canh.add(troi);
  const denBan = new THREE.SpotLight('#ffd9a8', 90, 16, 0.6, 0.6, 1.6);
  denBan.position.set(1.2, 6, 2.5);
  denBan.target.position.set(0, 0.4, 0);
  denBan.castShadow = true;
  denBan.shadow.mapSize.set(1024, 1024);
  denBan.shadow.bias = -0.0005;
  canh.add(denBan, denBan.target);
  const hat = new THREE.DirectionalLight('#ffe6c4', 1.1);
  hat.position.set(-1, 1.2, 5);
  canh.add(hat);
  const loe = new THREE.PointLight('#ffffff', 6, 7);
  canh.add(loe);
  const denUv = new THREE.PointLight('#7b3cff', 0, 8);
  denUv.position.set(0, 2.2, 0.4);
  canh.add(denUv);
  const denDuoi = new THREE.PointLight('#fff8ee', 0, 5);
  denDuoi.position.set(0, 0.2, 0);
  canh.add(denDuoi);

  // ---- Vật liệu chung ----
  const kim = new THREE.MeshStandardMaterial({ color: '#d1ad62', metalness: 1, roughness: 0.22 });
  const thep = new THREE.MeshStandardMaterial({ color: '#2d3238', metalness: 0.55, roughness: 0.42 });
  const thepSang = new THREE.MeshStandardMaterial({ color: '#a7adb4', metalness: 0.9, roughness: 0.25 });
  const cao = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.9 });
  const kinh = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.02, ior: 1.5, thickness: 0.05, transparent: true, opacity: 1 });
  const bong = (o: THREE.Object3D) => o.traverse((x) => ((x as THREE.Mesh).isMesh && ((x.castShadow = true), (x.receiveShadow = true))));

  // ---- Viên đá ----
  const nhomDa = new THREE.Group(); // vị trí trên bàn
  const xoay = new THREE.Group(); // góc xoay của người chơi
  nhomDa.add(xoay);
  nhomDa.position.set(0, 0.8, 0);
  canh.add(nhomDa);
  let vat: THREE.Mesh | null = null;
  let vatLieu: THREE.MeshPhysicalMaterial | null = null;
  let truyenQuaGoc = 0;
  let mauGoc = new THREE.Color('#ffffff');
  const baoThe = new THREE.Group();
  const nhan = new THREE.Group(); // ổ nhẫn
  xoay.add(baoThe, nhan);
  let coNhan = false;
  let laTho = false;
  const vatLieuBaoThe: THREE.Material[] = [];

  // Đế nhung giữ đá rời khi nghỉ; nhíp kẹp đá khi soi kính lúp.
  const de = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.38, 0.34, 32), new THREE.MeshStandardMaterial({ color: '#1e1b22', roughness: 1 }));
  de.position.y = 0.17;
  bong(de);
  canh.add(de);
  const nhip = new THREE.Group();
  {
    for (const z of [-1, 1]) {
      const cang = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.035, 0.07), thepSang);
      cang.position.set(1.42, 0, z * 0.1);
      cang.rotation.y = z * 0.055;
      const mui = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.05), thepSang);
      mui.position.set(0.6, 0, z * 0.055);
      nhip.add(cang, mui);
    }
    const kep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.3), thepSang);
    kep.position.set(2.26, 0, 0);
    nhip.add(kep);
  }
  nhomDa.add(nhip);

  // ---- Dụng cụ: mỗi dụng cụ một nhóm, có tư thế "nghỉ" (mép sau bàn) và "dùng" (giữa bàn) ----
  const dungCu: DungCu3D[] = [];
  const themDungCu = (ma: MaDungCu, nhom: THREE.Group, nghi: TuThe, dung: TuThe) => {
    bong(nhom);
    nhom.position.set(...nghi.p);
    nhom.scale.setScalar(nghi.s);
    nhom.rotation.y = nghi.ry;
    canh.add(nhom);
    dungCu.push({ ma, nhom, nghi, dung });
  };

  // Khúc xạ kế: thân, lăng kính thuỷ tinh trên mặt (đá úp lên đây), nắp lật, đèn natri vàng phía sau, thị kính chếch.
  const MAT_LANG_KINH = 0.66;
  let denNatri: THREE.MeshStandardMaterial;
  {
    const g = new THREE.Group();
    const than = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.5, 1.25), thep);
    than.position.y = 0.25;
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.8), thepSang);
    mat.position.y = 0.535;
    const lk = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.42), new THREE.MeshPhysicalMaterial({
      color: '#dff2ff', transmission: 0.9, roughness: 0.02, ior: 1.9, thickness: 0.2, metalness: 0,
    }));
    lk.position.y = MAT_LANG_KINH - 0.045;
    const giot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshPhysicalMaterial({ color: '#fff7d6', roughness: 0, transmission: 0.6, transparent: true, opacity: 0.8 }));
    giot.rotation.x = -Math.PI / 2;
    giot.position.y = MAT_LANG_KINH + 0.002;
    const nap = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.5), cao);
    nap.geometry.translate(0, 0, -0.25);
    nap.position.set(0, MAT_LANG_KINH, -0.25);
    nap.rotation.x = -1.15; // nắp lật ra sau
    const ong = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.85, 24), thep);
    ong.rotation.z = -Math.PI / 2 + 0.5;
    ong.position.set(1.32, 0.52, 0.18);
    const coc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 24), cao);
    coc.rotation.z = -Math.PI / 2 + 0.5;
    coc.position.set(1.72, 0.74, 0.18);
    denNatri = new THREE.MeshStandardMaterial({ color: '#3a2a10', emissive: '#ffb52e', emissiveIntensity: 2.2 });
    const hop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.36), thep);
    hop.position.set(-1.3, 0.3, 0);
    const kinhDen = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), denNatri);
    kinhDen.rotation.y = Math.PI / 2;
    kinhDen.position.set(-1.12, 0.32, 0);
    const vach = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.03), new THREE.MeshStandardMaterial({ color: '#e9e1cf' }));
    vach.position.set(0.1, 0.505, 0.63);
    g.add(than, mat, lk, giot, nap, ong, coc, hop, kinhDen, vach);
    themDungCu('khuc-xa-ke', g, { p: [-2.9, 0, -1.6], s: 0.62, ry: 0.55 }, { p: [0, 0, 0], s: 1, ry: 0 });
  }

  // Kính phân cực: hộp đèn, tấm phân cực dưới, tấm phân tích trên cần (hai mũi tên vuông góc = bắt chéo).
  const sangKinhPC = new THREE.MeshStandardMaterial({ color: '#2a2720', emissive: '#fff1d6', emissiveIntensity: 0.35 });
  {
    const g = new THREE.Group();
    const hop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 2.4), thep);
    hop.position.y = 0.17;
    const cuaSang = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), sangKinhPC);
    cuaSang.rotation.x = -Math.PI / 2;
    cuaSang.position.y = 0.345;
    const van = vanPhanCuc();
    const tam = (y: number, quay: number) => {
      const t = new THREE.Group();
      const dia = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.03, 48), new THREE.MeshStandardMaterial({ color: '#1d2630', transparent: true, opacity: 0.5, roughness: 0.15 }));
      const muiTen = new THREE.Mesh(new THREE.CircleGeometry(1.08, 48), new THREE.MeshBasicMaterial({ map: van, transparent: true, depthWrite: false }));
      muiTen.rotation.set(-Math.PI / 2, 0, quay);
      muiTen.position.y = 0.017;
      const vanh = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.045, 10, 64), thepSang);
      vanh.rotation.x = Math.PI / 2;
      t.add(dia, muiTen, vanh);
      t.position.y = y;
      return t;
    };
    const cot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.7, 12), thepSang);
    cot.position.set(-1.35, 1.05, 0);
    const can = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.1), thepSang);
    can.position.set(-1.2, 1.9, 0);
    g.add(hop, cuaSang, tam(0.38, 0), tam(1.9, Math.PI / 2), cot, can);
    themDungCu('phan-cuc', g, { p: [3.0, 0, -1.9], s: 0.55, ry: -0.5 }, { p: [0, 0, 0], s: 1, ry: 0 });
  }

  // Kính lưỡng sắc: ống kim loại, đầu vật kính hướng vào đá, đầu thị kính bọc cao su.
  {
    const g = new THREE.Group();
    const ong = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.15, 24), thepSang);
    ong.rotation.z = Math.PI / 2;
    const khia = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.18, 24), thep);
    khia.rotation.z = Math.PI / 2;
    khia.position.x = 0.15;
    const thiKinh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.16, 24), cao);
    thiKinh.rotation.z = Math.PI / 2;
    thiKinh.position.x = 0.64;
    const vatKinh = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), new THREE.MeshStandardMaterial({ color: '#334', emissive: '#7fa2c4', emissiveIntensity: 0.4 }));
    vatKinh.rotation.y = -Math.PI / 2;
    vatKinh.position.x = -0.58;
    g.add(ong, khia, thiKinh, vatKinh);
    themDungCu('luong-sac', g, { p: [-1.9, 0.1, -0.2], s: 0.8, ry: 0.9 }, { p: [1.35, 1.0, 0.45], s: 1, ry: -0.32 });
  }

  // Đèn UV cầm tay: thân đen, ống đèn tím ở mặt dưới, công tắc đỏ.
  const ongUv = new THREE.MeshStandardMaterial({ color: '#2a1f44', emissive: '#8a4dff', emissiveIntensity: 0.12 });
  {
    const g = new THREE.Group();
    const than = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.24, 0.46), new THREE.MeshStandardMaterial({ color: '#1d1f24', roughness: 0.6 }));
    const ong = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 16), ongUv);
    ong.rotation.z = Math.PI / 2;
    ong.position.y = -0.13;
    const quai = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.045, 8, 24, Math.PI), cao);
    quai.position.y = 0.12;
    const cong = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: '#b3261e' }));
    cong.position.set(0.45, 0.14, 0);
    g.add(than, ong, quai, cong);
    themDungCu('uv', g, { p: [-0.6, 0.15, -2.6], s: 0.8, ry: 0.15 }, { p: [0, 2.05, 0.15], s: 1, ry: 0 });
  }

  // Chất lỏng nặng: dãy cốc thuỷ tinh có nhãn tỷ trọng.
  const chatLong = new THREE.Group();
  const cocCao = 1.4;
  let viTriCoc: number[] = [];
  function dungCoc(nhanSo: string[]) {
    chatLong.clear();
    const n = nhanSo.length;
    viTriCoc = nhanSo.map((_, i) => (i - (n - 1) / 2) * 1.15);
    nhanSo.forEach((chu, i) => {
      const x = viTriCoc[i];
      const thuy = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.42, cocCao, 32, 1, true), new THREE.MeshStandardMaterial({
        color: '#dfeef5', transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false,
      }));
      thuy.position.set(x, cocCao / 2, 0);
      const mieng = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 8, 48), new THREE.MeshStandardMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.6 }));
      mieng.rotation.x = Math.PI / 2;
      mieng.position.set(x, cocCao, 0);
      const long = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, cocCao * 0.78, 32), new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.11 + i * 0.015, 0.45, 0.62), transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false,
      }));
      long.position.set(x, cocCao * 0.39, 0);
      const nhanCoc = taoNhanChu(chu);
      nhanCoc.position.set(x, cocCao + 0.32, 0);
      chatLong.add(thuy, mieng, long, nhanCoc);
    });
    const ma = dungCu.find((d) => d.ma === 'chat-long');
    if (!ma) themDungCu('chat-long', chatLong, { p: [0.3, 0, -3.6], s: 0.5, ry: 0 }, { p: [0, 0, 0], s: 1, ry: 0 });
  }

  // ---- Hậu kỳ: bloom nhẹ cho chỗ loé trên giác; mạnh khi bật đèn UV ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(canh, may));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.25, 0.45, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- Trạng thái vẽ ----
  let cheDo: MaDungCu | 'nghi' = 'nghi';
  let yaw = 0;
  let tuQuay = 0; // xoay chậm khi để nghỉ trên đế
  let hienBT = 0;
  let uv: { bat: boolean; mau: string | null } = { bat: false, mau: null };
  let sangPC = 0;
  let phong = 1;
  const camDich = new THREE.Vector3(...VI_TRI_CAMERA.nghi.slice(0, 3) as [number, number, number]);
  let fovDich = 34;
  const nhinDich = new THREE.Vector3(0, 0.8, 0);
  const nhin = nhinDich.clone();
  may.position.copy(camDich);
  const daDich = new THREE.Vector3(0, 0.8, 0);
  let tiLeDich = 0.62;
  let rungDen = 0;
  let chay = true;

  function datMauVat(m: MauVat) {
    if (vat) {
      xoay.remove(vat);
      vat.geometry.dispose();
      vatLieu?.dispose();
    }
    const rand = hatGiong([...m.mau, ...m.kieu].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    let hinh: THREE.BufferGeometry;
    let mai = false;
    laTho = m.hinhThuc === 'tho';
    if (laTho) {
      // Khối thô: khối hai mươi mặt bị gồ ghề.
      hinh = new THREE.IcosahedronGeometry(0.85, 1).toNonIndexed();
      const p = hinh.getAttribute('position');
      const daDoi = new Map<string, number>();
      for (let i = 0; i < p.count; i++) {
        const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
        if (!daDoi.has(k)) daDoi.set(k, 0.78 + rand() * 0.38);
        const s = daDoi.get(k)!;
        p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s);
      }
      hinh.computeVertexNormals();
    } else if (m.kieu === 'tron' || m.kieu === 'nhin-ngang') {
      hinh = giacBrilliant();
    } else if (m.kieu === 'chu-nhat') {
      hinh = giacBac();
    } else {
      const k = khoi(m.kieu);
      hinh = k.hinh;
      mai = k.mai;
    }
    mauGoc = new THREE.Color(m.mau);
    const hsl = { h: 0, s: 0, l: 0 };
    mauGoc.getHSL(hsl);
    const toiDen = hsl.l < 0.12; // đá đen/rất sẫm: không cho ánh sáng đi qua
    const ior = Math.min(2.33, Math.max(1.3, m.ri ?? 1.55));
    const thau = !mai && !toiDen;
    truyenQuaGoc = laTho ? (thau ? 0.45 : 0) : thau ? 1 : m.kieu === 'anh-trang' || m.kieu === 'opal' ? 0.35 : 0;
    vatLieu = new THREE.MeshPhysicalMaterial({
      // Màu của đá trong suốt nằm ở độ hấp thụ (attenuation), bề mặt gần trắng để giác phản chiếu sạch.
      color: thau ? mauGoc.clone().lerp(new THREE.Color('#ffffff'), 0.12) : mauGoc,
      transmission: truyenQuaGoc,
      ior,
      thickness: 1.4,
      attenuationColor: mauGoc,
      attenuationDistance: 0.8,
      dispersion: thau ? Math.max(0, (ior - 1.45) * 2.5) : 0,
      roughness: laTho ? 0.55 : mai ? 0.28 : 0.0,
      metalness: toiDen && !mai ? 0.25 : 0,
      clearcoat: mai ? 1 : 0,
      clearcoatRoughness: 0.08,
      sheen: m.kieu === 'ngoc-trai' ? 1 : 0,
      sheenColor: new THREE.Color('#f6e8ff'),
      iridescence: m.kieu === 'ngoc-trai' || m.kieu === 'opal' ? 0.6 : 0,
      specularIntensity: 1,
      envMapIntensity: thau ? 2.4 : 1.4,
      flatShading: !mai,
      emissive: new THREE.Color('#000000'),
    });
    vat = new THREE.Mesh(hinh, vatLieu);
    vat.castShadow = true;
    xoay.add(vat);
    dungNhan(m.hinhThuc);
    apCheDo();
    dungBaoThe(m, rand);
    yaw = 0;
  }

  function dungNhan(h: HinhThuc) {
    nhan.clear();
    coNhan = h === 'gan-lo' || h === 'gan-che';
    if (!coNhan) return;
    const dai = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.085, 16, 72), kim);
    dai.position.y = -1.37;
    dai.rotation.y = 0.45;
    nhan.add(dai);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.32, 0.5, 32, 1, true), kim);
    o.position.y = -0.42;
    nhan.add(o);
    for (let i = 0; i < 4; i++) {
      const g = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const chau = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.95, 10), kim);
      chau.position.set(Math.cos(g) * 0.93, 0.02, Math.sin(g) * 0.93);
      chau.rotation.z = Math.cos(g) * 0.12;
      chau.rotation.x = -Math.sin(g) * 0.12;
      nhan.add(chau);
      const mong = new THREE.Mesh(new THREE.SphereGeometry(h === 'gan-che' ? 0.16 : 0.08, 16, 10), kim);
      const r = h === 'gan-che' ? 0.42 : 0.86;
      mong.scale.y = 0.5;
      mong.position.set(Math.cos(g) * r, 0.36, Math.sin(g) * r);
      nhan.add(mong);
      if (h === 'gan-che') {
        const thanh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.09), kim);
        thanh.position.set(Math.cos(g) * 0.66, 0.36, Math.sin(g) * 0.66);
        thanh.rotation.y = -g;
        nhan.add(thanh);
      }
    }
    nhan.traverse((x) => (x.castShadow = true));
  }

  function dungBaoThe(m: MauVat, rand: () => number) {
    baoThe.clear();
    vatLieuBaoThe.forEach((v) => v.dispose());
    vatLieuBaoThe.length = 0;
    const vl = (mau: string, them: Partial<THREE.MeshBasicMaterialParameters> = {}) => {
      const v = new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0, depthTest: false, ...them });
      vatLieuBaoThe.push(v);
      return v;
    };
    const trong = () => {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.55;
      return new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 0.4, Math.sin(a) * r);
    };
    for (const k of m.baoThe) {
      if (k === 'kim') {
        const v = vl('#f6ead0');
        for (let i = 0; i < 36; i++) {
          const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25 + rand() * 0.35, 4), v);
          c.position.copy(trong());
          c.rotation.set(Math.PI / 2, 0, (Math.floor(rand() * 3) * Math.PI) / 3);
          baoThe.add(c);
        }
      } else if (k === 'bot') {
        const v = vl('#ffffff');
        for (let i = 0; i < 14; i++) {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.015 + rand() * 0.035, 12, 8), v);
          b.position.copy(trong());
          baoThe.add(b);
        }
      } else if (k === 'tinh-the') {
        const v = vl('#2b2420');
        for (let i = 0; i < 6; i++) {
          const t = new THREE.Mesh(new THREE.OctahedronGeometry(0.04 + rand() * 0.04), v);
          t.position.copy(trong());
          t.rotation.set(rand() * 3, rand() * 3, 0);
          baoThe.add(t);
        }
      } else if (k === 'van-tay') {
        const pts: number[] = [];
        const nghieng = rand() * Math.PI;
        for (let i = 0; i < 380; i++) {
          const u = (rand() - 0.5) * 0.9, w = (rand() - 0.5) * 0.6;
          if (Math.sin(u * 22 + w * 6) < 0.35) continue;
          pts.push(u, Math.sin(u * 3) * 0.08 + w * 0.2, w);
        }
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
        const v = new THREE.PointsMaterial({ color: '#fff4e0', size: 0.018, transparent: true, opacity: 0, depthTest: false });
        vatLieuBaoThe.push(v);
        const d = new THREE.Points(g, v);
        d.rotation.z = nghieng;
        baoThe.add(d);
      } else if (k === 'van-cong') {
        const v = vl('#ffffff');
        for (let i = 0; i < 4; i++) {
          const a = new THREE.Mesh(new THREE.TorusGeometry(0.35 + i * 0.08, 0.004, 4, 48, Math.PI * 0.7), v);
          a.rotation.x = Math.PI / 2;
          a.position.y = -0.1 + i * 0.04;
          baoThe.add(a);
        }
      } else if (k === 'vet-nut') {
        const v = vl('#ffffff', { side: THREE.DoubleSide });
        for (let i = 0; i < 3; i++) {
          const q = new THREE.Mesh(new THREE.PlaneGeometry(0.3 + rand() * 0.3, 0.12 + rand() * 0.15), v);
          q.position.copy(trong());
          q.rotation.set(rand() * 3, rand() * 3, rand() * 3);
          baoThe.add(q);
        }
      }
    }
    if (m.catKhaiRo) {
      // Mặt cát khai: dải loé mờ như gương mỏng (cộng sáng), không phải tấm trắng đặc.
      const v = vl('#bfe4ff', { side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
      v.userData.he = 0.35;
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), v);
      mat.rotation.set(0.5, 0.3, 0.9);
      baoThe.add(mat);
    }
    baoThe.renderOrder = 5;
  }

  function apCheDo() {
    const [x, y, z, fov] = VI_TRI_CAMERA[cheDo] ?? VI_TRI_CAMERA.nghi;
    camDich.set(x, y, z);
    fovDich = fov;
    nhinDich.set(0, 0.8, 0);
    tiLeDich = 0.62;
    const nang = coNhan ? 0.75 : 0;
    if (cheDo === 'kinh-lup') {
      // Máy quay nhắm thẳng vào tâm viên đá (kể cả khi đá nằm trên ổ nhẫn), nhìn chếch từ trên.
      daDich.set(0, 1.05 + nang, 0);
      tiLeDich = 0.72;
      nhinDich.copy(daDich);
      camDich.copy(daDich).add(LUP_LECH);
      fovDich = LUP_FOV / phong;
    } else if (cheDo === 'khuc-xa-ke') {
      daDich.set(0, MAT_LANG_KINH + 0.3 * 0.36, 0); // mặt bàn (y = 0,3 trong khối) úp sát lăng kính
      tiLeDich = 0.36;
      nhinDich.set(0, 0.6, 0);
    } else if (cheDo === 'phan-cuc') {
      daDich.set(0, 0.95, 0);
    } else if (cheDo === 'chat-long') {
      daDich.set(0, 2.5, 1.2);
      tiLeDich = 0.26;
    } else if (cheDo === 'luong-sac') {
      daDich.set(0, 0.85 + nang, 0);
      nhinDich.set(0.5, 0.85 + nang * 0.7, 0.2);
    } else {
      daDich.set(0, (laTho ? 0.62 : 0.78) + nang, 0);
      if (coNhan) nhinDich.y = 1.1;
    }
    if (giam.matches) {
      may.position.copy(camDich);
      nhin.copy(nhinDich);
      nhomDa.position.copy(daDich);
      nhomDa.scale.setScalar(tiLeDich);
    }
  }

  function coKhung() {
    const w = khung.clientWidth, h = khung.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    may.aspect = w / h;
    may.updateProjectionMatrix();
  }
  new ResizeObserver(coKhung).observe(khung);
  coKhung();

  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const mauToiUv = new THREE.Color('#07050d');
  const mauNen = new THREE.Color('#120e0b');
  let truoc = 0;
  function vongVe(t: number) {
    if (!chay) return;
    const dt = truoc ? Math.min(0.05, (t - truoc) / 1000) : 0.016;
    truoc = t;
    const k = giam.matches ? 1 : 1 - Math.exp(-dt * 7);
    may.position.lerp(camDich, k);
    nhin.lerp(nhinDich, k);
    may.fov = lerp(may.fov, fovDich, k);
    may.updateProjectionMatrix();
    may.lookAt(nhin);
    if (!thaDang) {
      nhomDa.position.lerp(daDich, k);
      nhomDa.scale.setScalar(lerp(nhomDa.scale.x, tiLeDich, k));
    }
    const conRung = Math.max(0, rungDen - t);
    if (conRung > 0 && !giam.matches) nhomDa.position.x = daDich.x + Math.sin(conRung / 35) * 0.06 * (conRung / 600);
    // Dụng cụ: chiếc đang dùng tiến vào giữa bàn, các chiếc khác về chỗ nghỉ.
    for (const d of dungCu) {
      const tt = cheDo === d.ma ? d.dung : d.nghi;
      d.nhom.position.lerp(new THREE.Vector3(...tt.p), k);
      d.nhom.scale.setScalar(lerp(d.nhom.scale.x, tt.s, k));
      d.nhom.rotation.y = lerp(d.nhom.rotation.y, tt.ry, k);
    }
    // Đá rời: nằm trên đế nhung khi nghỉ; kẹp bằng nhíp khi soi kính lúp.
    de.visible = !coNhan && (cheDo === 'nghi' || cheDo === 'uv' || cheDo === 'luong-sac');
    nhip.visible = !coNhan && cheDo === 'kinh-lup';
    tamLot.visible = cheDo !== 'khuc-xa-ke' && cheDo !== 'phan-cuc';
    if (cheDo === 'nghi' && !giam.matches) tuQuay += dt * 14;
    xoay.rotation.set(cheDo === 'khuc-xa-ke' ? Math.PI : cheDo === 'phan-cuc' ? 0 : cheDo === 'kinh-lup' ? 0.18 : 0.32, ((yaw + tuQuay) * Math.PI) / 180, 0);
    for (const v of vatLieuBaoThe) (v as THREE.MeshBasicMaterial).opacity = hienBT * 0.95 * (v.userData.he ?? 1);
    // Nhãn số trên cốc vẽ đè (depthTest tắt): chỉ hiện khi nhìn cả bàn hoặc đang dùng chất lỏng.
    for (const o of chatLong.children) if ((o as THREE.Sprite).isSprite) o.visible = cheDo === 'chat-long' || cheDo === 'nghi';
    baoThe.visible = cheDo === 'kinh-lup' && hienBT > 0.01;
    // Đèn theo chế độ
    const toi = cheDo === 'uv' && uv.bat;
    denBan.intensity = lerp(denBan.intensity, toi ? 0.05 : cheDo === 'phan-cuc' ? 20 : 90, k);
    troi.intensity = lerp(troi.intensity, toi ? 0.02 : 0.35, k);
    denUv.intensity = lerp(denUv.intensity, toi ? 7 : 0, k);
    ongUv.emissiveIntensity = lerp(ongUv.emissiveIntensity, toi ? 4 : 0.12, k);
    canh.environmentIntensity = lerp(canh.environmentIntensity, toi ? 0.01 : cheDo === 'phan-cuc' ? 0.08 : 0.5, k);
    denNatri.emissiveIntensity = cheDo === 'khuc-xa-ke' ? 3 : 0.6;
    loe.intensity = toi || cheDo === 'phan-cuc' ? 0 : 6;
    hat.intensity = lerp(hat.intensity, toi ? 0 : cheDo === 'phan-cuc' ? 0.12 : 1.1, k);
    loe.position.set(Math.cos(t / 1400) * 2.2, 2.2, Math.sin(t / 1400) * 2.2 + 0.6);
    denDuoi.intensity = cheDo === 'phan-cuc' ? 2 + sangPC * 10 : 0;
    sangKinhPC.emissiveIntensity = cheDo === 'phan-cuc' ? 0.15 + sangPC * 0.3 : 0.35;
    if (vatLieu) {
      // Giữa hai kính phân cực và dưới đèn UV, ánh sáng đi qua đá do người chơi điều khiển (sáng/tối, phát quang),
      // nên tắt khúc xạ để màu phát ra đọc được.
      vatLieu.transmission = lerp(vatLieu.transmission, cheDo === 'phan-cuc' || toi ? 0 : truyenQuaGoc, k);
      if (toi && uv.mau) {
        vatLieu.emissive.set(uv.mau);
        vatLieu.emissiveIntensity = lerp(vatLieu.emissiveIntensity, 1.6, k);
        vatLieu.color.copy(mauGoc).multiplyScalar(0.3);
      } else if (cheDo === 'phan-cuc') {
        vatLieu.emissive.copy(mauGoc).lerp(new THREE.Color('#ffffff'), 0.5);
        vatLieu.emissiveIntensity = sangPC * 1.4;
        vatLieu.color.copy(mauGoc).multiplyScalar(0.15 + sangPC * 0.85);
      } else {
        vatLieu.emissiveIntensity = lerp(vatLieu.emissiveIntensity, 0, k);
        vatLieu.color.copy(truyenQuaGoc > 0.5 ? mauGoc.clone().lerp(new THREE.Color('#ffffff'), 0.12) : mauGoc);
      }
    }
    bloom.strength = lerp(bloom.strength, toi ? 1.1 : 0.25, k);
    bloom.threshold = toi ? 0.2 : 0.82;
    (canh.background as THREE.Color).lerp(toi ? mauToiUv : mauNen, k);
    composer.render();
    requestAnimationFrame(vongVe);
  }
  requestAnimationFrame(vongVe);
  const datChay = (bat: boolean) => {
    if (bat === chay) return;
    chay = bat;
    truoc = 0;
    if (bat) requestAnimationFrame(vongVe);
  };
  let trongMan = true;
  new IntersectionObserver(([e]) => { trongMan = e.isIntersecting; datChay(trongMan && !document.hidden); }).observe(khung);
  document.addEventListener('visibilitychange', () => datChay(trongMan && !document.hidden));

  let thaDang = false;
  return {
    datMauVat,
    cheDo(ma: MaDungCu | null) {
      cheDo = ma ?? 'nghi';
      if (cheDo !== 'uv') uv = { bat: false, mau: null };
      if (cheDo !== 'kinh-lup') renderer.domElement.style.filter = '';
      tuQuay = 0;
      apCheDo();
    },
    datYaw(d: number) { yaw = d; },
    hienBaoThe(v: number) { hienBT = v; },
    datUv(bat: boolean, mau: string | null) { uv = { bat, mau }; },
    datPhanCuc(s: number) { sangPC = s; },
    /** Kính lúp: độ phóng (1–2,5, đổi góc nhìn) và độ mờ khi lệch nét (px). */
    datPhong(p: number) { phong = p; if (cheDo === 'kinh-lup') fovDich = LUP_FOV / phong; },
    datMo(px: number) { renderer.domElement.style.filter = px > 0.15 ? `blur(${px.toFixed(2)}px)` : ''; },
    dungCoc,
    tuChoi() { rungDen = performance.now() + 600; },
    thaChatLong(i: number, ket: KetQuaNoi): Promise<void> {
      const x = viTriCoc[i] ?? 0;
      const day = 0.12, mat = cocCao * 0.78 - 0.06;
      const yCuoi = ket === 'noi' ? mat : ket === 'chim' ? day + 0.1 : (day + mat) / 2;
      const yDau = cocCao + 0.6;
      if (giam.matches) {
        nhomDa.position.set(x, yCuoi, 0);
        daDich.copy(nhomDa.position);
        return Promise.resolve();
      }
      thaDang = true;
      nhomDa.scale.setScalar(0.26);
      const bd = performance.now();
      return new Promise((xong) => {
        const buoc = (t: number) => {
          const p = Math.min(1, (t - bd) / 1300);
          const e = 1 - (1 - p) ** 3;
          nhomDa.position.set(x, yDau + (yCuoi - yDau) * e + (ket === 'noi' ? Math.sin(p * Math.PI) * -0.25 : 0), 0);
          if (p < 1) requestAnimationFrame(buoc);
          else {
            daDich.copy(nhomDa.position);
            thaDang = false;
            xong();
          }
        };
        requestAnimationFrame(buoc);
      });
    },
    nhacKhoiCoc() { apCheDo(); },
  };
}
export type CanhBan = ReturnType<typeof taoCanhBan>;
