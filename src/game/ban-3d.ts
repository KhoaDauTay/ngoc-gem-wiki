// Cảnh 3D của bàn thẩm định (Three.js, WebGL2). Chỉ VẼ: mọi trạng thái (góc xoay, đèn UV, kết quả chất lỏng,
// độ phóng và độ nét của kính lúp) do ban-tham-dinh.ts quyết định rồi đẩy vào đây; module này không biết đá là gì,
// chỉ nhận màu, kiểu cắt, chiết suất (để khúc xạ), hình thức và loại hình bao thể. Import động khi trang game chạy.
// Dụng cụ bày sẵn ở mép sau bàn; chọn dụng cụ nào thì dụng cụ đó tiến vào giữa bàn (Phiên bản 13, docs/phien-ban/v13.md).
// Phiên bản 14: từ chối bằng hình (đá thô bập bênh trên lăng kính, chấu chạm kính, nhẫn dừng ở miệng cốc), đèn UV hai
// sóng, bao thể của đá tổng hợp/xử lý, vẽ theo yêu cầu (đứng yên thì không vẽ), tầng nhẹ cho máy yếu, huy() dọn sạch.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { khoi } from '../kho/da-3d';
import type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu, MaTuChoi, SongUV } from './ban';

export type MauVat = {
  mau: string; kieu: string; hinhThuc: HinhThuc; baoThe: KieuBaoThe[]; catKhaiRo: boolean;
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

// Màu dựng sẵn (không cấp phát trong vòng vẽ).
const TRANG = new THREE.Color('#fff');
const MAU_NEN = new THREE.Color('#120e0b');
const NEN_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#0b0614'), ngan: new THREE.Color('#050a12') };
const ONG_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#9a6bff'), ngan: new THREE.Color('#6fb0ff') };
const LOE_A = new THREE.Color('#3fa0ff');
const LOE_B = new THREE.Color('#ff9a3c');
const MAU_UV_MAC_DINH = '#e9efff';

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

type TuThe = { v: THREE.Vector3; s: number; ry: number };
const tuThe = (p: [number, number, number], s: number, ry: number): TuThe => ({ v: new THREE.Vector3(...p), s, ry });
type DungCu3D = { ma: MaDungCu; nhom: THREE.Group; nghi: TuThe; dung: TuThe };
/** Hoạt cảnh từ chối đang chạy (F6). tre: chờ dụng cụ tiến vào trước khi đá thử áp. */
type Hoat = { ma: MaTuChoi; bd: number; tre: number; batDau: boolean; s0: number; xong: () => void };

const em = (p: number) => { const x = Math.min(1, Math.max(0, p)); return x * x * (3 - 2 * x); }; // smoothstep, không vọt

export function taoCanhBan(khung: HTMLElement, tuyChon: { khiMatContext?: () => void } = {}) {
  const giam = matchMedia('(prefers-reduced-motion: reduce)');
  // Tầng nhẹ: máy cảm ứng, ít nhân hoặc màn nhỏ → DPR ≤ 1,5, bóng 512, bloom chỉ khi bật UV, MSAA ít hơn.
  const nhe = matchMedia('(pointer: coarse)').matches
    || (navigator.hardwareConcurrency || 8) <= 4
    || Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ antialias: false }); // khử răng cưa nằm ở render target của composer
  renderer.setPixelRatio(Math.min(devicePixelRatio, nhe ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.transmissionResolutionScale = nhe ? 0.5 : 0.75;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = nhe ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // chỉ vẽ lại bóng khi có vật dịch chuyển
  renderer.shadowMap.needsUpdate = true;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.transition = 'filter 120ms linear';
  khung.append(canvas);

  const canh = new THREE.Scene();
  canh.background = MAU_NEN.clone();
  // Môi trường phản chiếu (phòng studio dựng sẵn): giác đá có chỗ để loé, kim loại có thứ để phản chiếu.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const phongMt = new RoomEnvironment();
  const moiTruong = pmrem.fromScene(phongMt, 0.04).texture;
  phongMt.dispose(); // chỉ cần texture đã lọc; geometry và vật liệu của cảnh phòng không giữ lại trên GPU
  canh.environment = moiTruong;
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
  denBan.shadow.mapSize.set(nhe ? 512 : 1024, nhe ? 512 : 1024);
  denBan.shadow.bias = -0.0005;
  // Hộp chiếu bóng chỉ ôm vùng bàn (3–9 đơn vị từ đèn). SpotLightShadow tự gán far = light.distance (16) mỗi lần cập
  // nhật, nên tạm đổi distance trong lúc tính ma trận bóng; ánh sáng vẫn dùng distance 16.
  denBan.shadow.camera.near = 3;
  denBan.shadow.camera.far = 9;
  {
    const sh = denBan.shadow;
    const goc = sh.updateMatrices.bind(sh);
    sh.updateMatrices = (l: THREE.SpotLight) => {
      const d = l.distance;
      l.distance = 9;
      goc(l);
      l.distance = d;
    };
  }
  canh.add(denBan, denBan.target);
  const hat = new THREE.DirectionalLight('#ffe6c4', 1.1);
  hat.position.set(-1, 1.2, 5);
  canh.add(hat);
  const loe = new THREE.PointLight('#ffffff', 6, 7);
  loe.position.set(2.2, 2.2, 0.6);
  canh.add(loe);
  const denUv = new THREE.PointLight('#7b3cff', 0, 8);
  denUv.position.set(0, 2.2, 0.4);
  canh.add(denUv);
  const denDuoi = new THREE.PointLight('#fff8ee', 0, 5);
  denDuoi.position.set(0, 0.2, 0);
  canh.add(denDuoi);

  // ---- Vật liệu chung (không dispose khi dọn một nhóm; chỉ dispose ở huy) ----
  const kim = new THREE.MeshStandardMaterial({ color: '#d1ad62', metalness: 1, roughness: 0.22, emissive: '#ffd38a', emissiveIntensity: 0 });
  const thep = new THREE.MeshStandardMaterial({ color: '#2d3238', metalness: 0.55, roughness: 0.42 });
  const thepSang = new THREE.MeshStandardMaterial({ color: '#a7adb4', metalness: 0.9, roughness: 0.25 });
  const cao = new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.9 });
  const dungChung = new Set<THREE.Material>([kim, thep, thepSang, cao]);
  const bong = (o: THREE.Object3D) => o.traverse((x) => ((x as THREE.Mesh).isMesh && ((x.castShadow = true), (x.receiveShadow = true))));
  const khongBong = (...ds: THREE.Object3D[]) => ds.forEach((o) => (o.castShadow = false));

  /** Dọn một nhóm: dispose geometry và vật liệu riêng (kể cả texture), giữ vật liệu dùng chung, rồi gỡ con. */
  function donNhom(g: THREE.Object3D) {
    g.traverse((o) => {
      if (o === g) return;
      const m = o as THREE.Mesh;
      if (!(o as THREE.Sprite).isSprite) m.geometry?.dispose(); // Sprite dùng chung một geometry của three
      const ds = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const v of ds) {
        if (dungChung.has(v)) continue;
        (v as THREE.MeshBasicMaterial).map?.dispose();
        v.dispose();
      }
    });
    g.clear();
  }

  // ---- Viên đá ----
  const nhomDa = new THREE.Group(); // vị trí trên bàn
  const xoay = new THREE.Group(); // góc xoay của người chơi
  nhomDa.add(xoay);
  nhomDa.position.set(0, 0.8, 0);
  canh.add(nhomDa);
  let vat: THREE.Mesh | null = null;
  let vatLieu: THREE.MeshPhysicalMaterial | null = null;
  let truyenQuaGoc = 0;
  const mauGoc = new THREE.Color('#ffffff');
  const mauBeMat = new THREE.Color('#ffffff'); // màu bề mặt đá trong suốt (gần trắng)
  const mauPC = new THREE.Color('#ffffff'); // màu phát sáng giữa hai kính phân cực
  const mauUvC = new THREE.Color(MAU_UV_MAC_DINH);
  /** Đỉnh và đáy của khối đá (toạ độ trong khối, trước khi lật), để đặt đá chạm đúng mặt lăng kính. */
  let dinhVat = 0.3;
  let dayVat = 0.86;
  /** Đỉnh móng chấu (khi lật úp lên lăng kính, đây là điểm thấp nhất). */
  let dinhNhan = 0;
  const baoThe = new THREE.Group();
  const nhan = new THREE.Group(); // ổ nhẫn
  xoay.add(baoThe, nhan);
  let coNhan = false;
  let laTho = false;
  const vatLieuBaoThe: THREE.Material[] = [];
  const matLoe: THREE.MeshBasicMaterial[] = [];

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
    nhip.traverse((o) => (o.castShadow = false));
  }
  nhomDa.add(nhip);

  // ---- Dụng cụ: mỗi dụng cụ một nhóm, có tư thế "nghỉ" (mép sau bàn) và "dùng" (giữa bàn) ----
  const dungCu: DungCu3D[] = [];
  const themDungCu = (ma: MaDungCu, nhom: THREE.Group, nghi: TuThe, dung: TuThe, coBong = true) => {
    if (coBong) bong(nhom);
    nhom.position.copy(nghi.v);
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
    // Lăng kính và giọt dầu: thuỷ tinh giả bằng trong mờ + phản chiếu mạnh, không dùng transmission (đỡ một lượt vẽ).
    const lk = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.42), new THREE.MeshPhysicalMaterial({
      color: '#dff2ff', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.55, envMapIntensity: 2.6, clearcoat: 1, clearcoatRoughness: 0.04,
    }));
    lk.position.y = MAT_LANG_KINH - 0.045;
    const giot = new THREE.Mesh(new THREE.CircleGeometry(0.14, 24), new THREE.MeshPhysicalMaterial({
      color: '#fff7d6', roughness: 0, transparent: true, opacity: 0.55, envMapIntensity: 2.4, clearcoat: 1,
    }));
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
    themDungCu('khuc-xa-ke', g, tuThe([-2.9, 0, -1.6], 0.62, 0.55), tuThe([0, 0, 0], 1, 0));
    khongBong(giot, vach, lk);
  }
  // Vệt ánh đèn natri lọt qua khe khi nhẫn chấu che bị nghiêng trên lăng kính (F6).
  const khe = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({
    color: '#ffc24a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  khe.rotation.x = -Math.PI / 2;
  khe.visible = false;
  canh.add(khe);
  const kheVl = khe.material as THREE.MeshBasicMaterial;

  // Kính phân cực: hộp đèn, tấm phân cực dưới, tấm phân tích trên cần (hai mũi tên vuông góc = bắt chéo).
  const sangKinhPC = new THREE.MeshStandardMaterial({ color: '#2a2720', emissive: '#fff1d6', emissiveIntensity: 0.35 });
  const van = vanPhanCuc();
  {
    const g = new THREE.Group();
    const hop = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.34, 2.4), thep);
    hop.position.y = 0.17;
    const cuaSang = new THREE.Mesh(new THREE.CircleGeometry(1.0, 48), sangKinhPC);
    cuaSang.rotation.x = -Math.PI / 2;
    cuaSang.position.y = 0.345;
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
    themDungCu('phan-cuc', g, tuThe([3.0, 0, -1.9], 0.55, -0.5), tuThe([0, 0, 0], 1, 0));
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
    themDungCu('luong-sac', g, tuThe([-1.9, 0.1, -0.2], 0.8, 0.9), tuThe([1.35, 1.0, 0.45], 1, -0.32));
  }

  // Đèn UV cầm tay: thân đen, ống đèn ở mặt dưới (tím: sóng dài, lam: sóng ngắn), công tắc đỏ.
  const ongUv = new THREE.MeshStandardMaterial({ color: '#2a1f44', emissive: ONG_UV.dai, emissiveIntensity: 0.12 });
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
    themDungCu('uv', g, tuThe([-0.6, 0.15, -2.6], 0.8, 0.15), tuThe([0, 2.05, 0.15], 1, 0));
    khongBong(cong);
  }

  // Chất lỏng nặng: dãy cốc thuỷ tinh có nhãn tỷ trọng. Cốc trong suốt nên không đổ bóng.
  const chatLong = new THREE.Group();
  const cocCao = 1.4;
  let viTriCoc: number[] = [];
  function dungCoc(nhanSo: string[]) {
    donNhom(chatLong);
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
    if (!dungCu.some((d) => d.ma === 'chat-long')) {
      themDungCu('chat-long', chatLong, tuThe([0.3, 0, -3.6], 0.5, 0), tuThe([0, 0, 0], 1, 0), false);
    }
    canVe = true;
    bongCan = true;
  }

  // ---- Hậu kỳ: bloom nhẹ cho chỗ loé trên giác; mạnh khi bật đèn UV. MSAA nằm ở render target. ----
  const mau = nhe ? (devicePixelRatio >= 2 ? 0 : 2) : 4;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: mau }));
  const passCanh = new RenderPass(canh, may);
  composer.addPass(passCanh);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.25, 0.45, 0.82);
  composer.addPass(bloom);
  const passRa = new OutputPass();
  composer.addPass(passRa);

  // ---- Trạng thái vẽ ----
  let cheDo: MaDungCu | 'nghi' = 'nghi';
  let yaw = 0;
  let tuQuay = 0; // xoay chậm khi để nghỉ trên đế
  let hienBT = 0;
  let uv: { bat: boolean; coMau: boolean; song: SongUV } = { bat: false, coMau: false, song: 'dai' };
  let sangPC = 0;
  let phong = 1;
  const camDich = new THREE.Vector3(...VI_TRI_CAMERA.nghi.slice(0, 3) as [number, number, number]);
  let fovDich = 34;
  const nhinDich = new THREE.Vector3(0, 0.8, 0);
  const nhin = nhinDich.clone();
  may.position.copy(camDich);
  const daDich = new THREE.Vector3(0, 0.8, 0);
  let tiLeDich = 0.62;
  let chay = true;
  let daHuy = false;
  let matCtx = false;
  /** Vẽ theo yêu cầu: bật khi có setter gọi; vòng vẽ tự bật tiếp khi còn lerp chưa hội tụ hay hoạt cảnh. */
  let canVe = true;
  let bongCan = true;
  let conDong = true;
  /** Đổi thẳng khúc xạ kế ↔ kính phân cực: chiếc mới chờ tới mốc này để chiếc cũ kịp lùi. */
  let treDen = 0;
  /** Đá đang ở tư thế chờ phía trên dụng cụ vì lần áp vừa rồi bị từ chối. */
  let choTuChoi = false;
  let hoat: Hoat | null = null;
  let tha: { id: number; xong: (daXong: boolean) => void } | null = null;
  let thaDang = false;

  /** Mẫu đang bày (để datBaoThe dựng lại lớp bao thể mà không dựng lại viên đá). */
  let mauHien: MauVat | null = null;
  const hatCua = (m: MauVat) => hatGiong([...m.mau, ...m.kieu].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
  function datMauVat(m: MauVat) {
    huyHoat();
    huyTha(); // đổi mẫu giữa lúc thả: huỷ cú thả cũ (promise báo bị huỷ), không để RAF cũ kéo đá mới
    mauHien = m;
    if (vat) {
      xoay.remove(vat);
      vat.geometry.dispose();
      vatLieu?.dispose();
    }
    const rand = hatCua(m);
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
    hinh.computeBoundingBox();
    dinhVat = hinh.boundingBox ? hinh.boundingBox.max.y : 0.3;
    dayVat = hinh.boundingBox ? -hinh.boundingBox.min.y : 0.86;
    mauGoc.set(m.mau);
    const hsl = { h: 0, s: 0, l: 0 };
    mauGoc.getHSL(hsl);
    const toiDen = hsl.l < 0.12; // đá đen/rất sẫm: không cho ánh sáng đi qua
    const ior = Math.min(2.33, Math.max(1.3, m.ri ?? 1.55));
    const thau = !mai && !toiDen;
    truyenQuaGoc = laTho ? (thau ? 0.45 : 0) : thau ? 1 : m.kieu === 'anh-trang' || m.kieu === 'opal' ? 0.35 : 0;
    mauBeMat.copy(mauGoc).lerp(TRANG, 0.12);
    mauPC.copy(mauGoc).lerp(TRANG, 0.5);
    vatLieu = new THREE.MeshPhysicalMaterial({
      // Màu của đá trong suốt nằm ở độ hấp thụ (attenuation), bề mặt gần trắng để giác phản chiếu sạch.
      color: thau ? mauBeMat : mauGoc,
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
      sheenColor: '#f6e8ff',
      iridescence: m.kieu === 'ngoc-trai' || m.kieu === 'opal' ? 0.6 : 0,
      specularIntensity: 1,
      envMapIntensity: thau ? 2.4 : 1.4,
      flatShading: !mai,
      emissive: '#000000',
    });
    vat = new THREE.Mesh(hinh, vatLieu);
    vat.castShadow = true;
    xoay.add(vat);
    dungNhan(m.hinhThuc);
    yaw = 0;
    choTuChoi = false;
    apCheDo();
    dungBaoThe(m, rand);
    canVe = true;
    bongCan = true;
  }

  function dungNhan(h: HinhThuc) {
    donNhom(nhan);
    coNhan = h === 'gan-lo' || h === 'gan-che';
    dinhNhan = 0;
    if (!coNhan) return;
    const dai = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.085, 16, 72), kim);
    dai.position.y = -1.37;
    dai.rotation.y = 0.45;
    nhan.add(dai);
    const o = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.32, 0.5, 32, 1, true), kim);
    o.position.y = -0.42;
    nhan.add(o);
    const che = h === 'gan-che';
    for (let i = 0; i < 4; i++) {
      const g = (i / 4) * Math.PI * 2 + Math.PI / 4;
      if (che) {
        // Chấu che: chấu cao, móng to và thanh ngang phủ kín mép mặt bàn (vì vậy không áp được lên khúc xạ kế).
        const chau = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.95, 10), kim);
        chau.position.set(Math.cos(g) * 0.93, 0.02, Math.sin(g) * 0.93);
        chau.rotation.z = Math.cos(g) * 0.12;
        chau.rotation.x = -Math.sin(g) * 0.12;
        const mong = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), kim);
        mong.scale.y = 0.5;
        mong.position.set(Math.cos(g) * 0.42, 0.36, Math.sin(g) * 0.42);
        const thanh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.09), kim);
        thanh.position.set(Math.cos(g) * 0.66, 0.36, Math.sin(g) * 0.66);
        thanh.rotation.y = -g;
        nhan.add(chau, mong, thanh);
      } else {
        // Chấu lộ: chấu thẳng đứng ngoài gờ, móng nhỏ ôm mép vương miện, đỉnh móng ≤ 0,28 (dưới mặt bàn 0,3),
        // nên úp lên lăng kính thì mặt bàn chạm kính trước, chấu không đâm xuyên.
        const chau = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.6, 10), kim);
        chau.position.set(Math.cos(g) * 1.02, -0.2, Math.sin(g) * 1.02);
        chau.rotation.z = Math.cos(g) * 0.05;
        chau.rotation.x = -Math.sin(g) * 0.05;
        const mong = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 10), kim);
        mong.scale.y = 0.5;
        mong.position.set(Math.cos(g) * 0.92, 0.13, Math.sin(g) * 0.92);
        nhan.add(chau, mong);
      }
    }
    dinhNhan = che ? 0.36 + 0.16 * 0.5 : 0.13 + 0.08 * 0.5;
    nhan.traverse((x) => (x.castShadow = true));
  }

  function dungBaoThe(m: MauVat, rand: () => number) {
    donNhom(baoThe);
    vatLieuBaoThe.length = 0;
    matLoe.length = 0;
    const vl = (mau: THREE.ColorRepresentation, them: Partial<THREE.MeshBasicMaterialParameters> = {}) => {
      const v = new THREE.MeshBasicMaterial({ color: mau, transparent: true, opacity: 0, depthTest: false, ...them });
      vatLieuBaoThe.push(v);
      return v;
    };
    const diem = (pts: number[], mau: string, co: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const v = new THREE.PointsMaterial({ color: mau, size: co, transparent: true, opacity: 0, depthTest: false });
      vatLieuBaoThe.push(v);
      return new THREE.Points(g, v);
    };
    const trong = () => {
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.55;
      return new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 0.4, Math.sin(a) * r);
    };
    const vanTay = (mau: string) => {
      const pts: number[] = [];
      const nghieng = rand() * Math.PI;
      for (let i = 0; i < 380; i++) {
        const u = (rand() - 0.5) * 0.9, w = (rand() - 0.5) * 0.6;
        if (Math.sin(u * 22 + w * 6) < 0.35) continue;
        pts.push(u, Math.sin(u * 3) * 0.08 + w * 0.2, w);
      }
      const d = diem(pts, mau, 0.018);
      d.rotation.z = nghieng;
      baoThe.add(d);
    };
    const matNut = (v: THREE.Material) => {
      for (let i = 0; i < 3; i++) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(0.3 + rand() * 0.3, 0.12 + rand() * 0.15), v);
        q.position.copy(trong());
        q.rotation.set(rand() * 3, rand() * 3, rand() * 3);
        baoThe.add(q);
      }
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
        matLoe.push(v);
        matNut(v);
      } else if (k === 'mau-tu') {
        // Màu tụ: gân mảnh sẫm màu đá chạy sát bề mặt.
        const v = vl(mauGoc.clone().multiplyScalar(0.4));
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
      tiLeDich = 0.36;
      nhinDich.set(0, 0.6, 0);
      if (choTuChoi) daDich.set(0, MAT_LANG_KINH + 0.6, 0); // treo phía trên lăng kính, không chạm
      else daDich.set(0, MAT_LANG_KINH + 0.3 * 0.36, 0); // mặt bàn (y = 0,3 trong khối) úp sát lăng kính
    } else if (cheDo === 'phan-cuc') {
      // Đá trên nhẫn: nâng thêm (theo tỉ lệ thu nhỏ) để đai nhẫn nằm trên tấm phân cực dưới, không xuyên hộp đèn.
      daDich.set(0, 0.95 + nang * 0.62, 0);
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
      if (!thaDang) {
        nhomDa.position.copy(daDich);
        nhomDa.scale.setScalar(tiLeDich);
      }
    }
    canVe = true;
    bongCan = true;
  }

  function coKhung() {
    const w = khung.clientWidth, h = khung.clientHeight;
    if (!w || !h) return;
    const pr = renderer.getPixelRatio();
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    bloom.setSize((w * pr) / 2, (h * pr) / 2);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    may.aspect = w / h;
    may.updateProjectionMatrix();
    canVe = true;
  }
  const ro = new ResizeObserver(coKhung);
  ro.observe(khung);
  coKhung();

  // ---- Hoạt cảnh từ chối (F6) ----
  const hP0 = new THREE.Vector3();
  const hC = new THREE.Vector3();
  const hT = new THREE.Vector3();
  /** Đặt đá ở tư thế nghiêng quanh điểm tựa (px, py): tâm cách điểm tựa (rx, ry) khi chưa nghiêng. */
  const nghiengQuanh = (out: THREE.Vector3, px: number, py: number, rx: number, ry: number, th: number, z: number) => {
    const c = Math.cos(th), s = Math.sin(th);
    return out.set(px + rx * c - ry * s, py + rx * s + ry * c, z);
  };
  function datLaiHoat() {
    nhomDa.rotation.z = 0;
    kheVl.opacity = 0;
    khe.visible = false;
    kim.emissiveIntensity = 0;
  }
  function huyHoat() {
    if (!hoat) return;
    const x = hoat.xong;
    hoat = null;
    datLaiHoat();
    canVe = true;
    x();
  }
  /** Một khung của hoạt cảnh; trả true khi xong. e = ms kể từ lúc đá bắt đầu thử áp. */
  function khungHoat(h: Hoat, e: number): boolean {
    if (!h.batDau) {
      h.batDau = true;
      hP0.copy(nhomDa.position);
      h.s0 = nhomDa.scale.x;
    }
    // Tỉ lệ đi cùng vị trí trong 250 ms đầu (không gán thẳng: đá giật kích thước lúc bắt đầu áp).
    const s = giam.matches ? tiLeDich : h.s0 + (tiLeDich - h.s0) * em(Math.min(1, Math.max(0, e / 250)));
    nhomDa.scale.setScalar(s);
    const r = Math.max(dinhVat, coNhan ? dinhNhan : 0) * s; // tâm cách mặt lăng kính khi điểm thấp nhất chạm kính
    const tinh = giam.matches;
    if (h.ma === 'tho-khong-phang') {
      // Đá thô hạ xuống lăng kính, tựa trên một đỉnh rồi bập bênh tắt dần (lắc quanh z, tâm không vọt lên).
      hC.set(daDich.x, MAT_LANG_KINH + r, daDich.z);
      if (tinh) {
        nhomDa.rotation.z = 0.2;
        nghiengQuanh(nhomDa.position, hC.x, MAT_LANG_KINH, 0, r, 0.2, hC.z);
        return e >= 1000;
      }
      if (e < 250) {
        nhomDa.rotation.z = 0;
        nhomDa.position.lerpVectors(hP0, hC, em(e / 250));
      } else if (e < 700) {
        const u = (e - 250) / 1000;
        const th = 0.24 * Math.sin((u * 2 * Math.PI) / 0.2) * Math.exp(-u / 0.2) * (1 - u / 0.45);
        nhomDa.rotation.z = th;
        nghiengQuanh(nhomDa.position, hC.x, MAT_LANG_KINH, 0, r, th, hC.z);
      } else if (e < 900) {
        nhomDa.rotation.z = 0;
        nhomDa.position.lerpVectors(hC, daDich, em((e - 700) / 200));
      } else return true;
      return false;
    }
    if (h.ma === 'chau-che') {
      // Móng chấu chạm kính trước mặt bàn: khối nghiêng quanh một móng, hở khe phía đèn natri, ánh vàng lọt qua.
      const a = 0.42 * s;
      hC.set(daDich.x, MAT_LANG_KINH + r, daDich.z);
      const nghieng = (f: number) => {
        const th = -0.15 * f;
        nhomDa.rotation.z = th;
        nghiengQuanh(hT, hC.x + a, MAT_LANG_KINH, -a, r, th, hC.z);
        khe.position.set(hC.x - a, MAT_LANG_KINH + 0.003, hC.z);
        khe.visible = f > 0;
        kheVl.opacity = 0.85 * f;
      };
      if (tinh) {
        nghieng(1);
        nhomDa.position.copy(hT);
        return e >= 1000;
      }
      if (e < 250) {
        nhomDa.rotation.z = 0;
        nhomDa.position.lerpVectors(hP0, hC, em(e / 250));
      } else if (e < 750) {
        nghieng(em((e - 250) / 100));
        nhomDa.position.copy(hT);
      } else if (e < 900) {
        const p = em((e - 750) / 150);
        nghieng(1 - p);
        nhomDa.position.lerpVectors(hT, daDich, p);
      } else return true;
      return false;
    }
    // kim-loai-nhan: nhẫn đưa tới miệng cốc đầu tiên thì dừng, vòng kim loại loé lên.
    const day = (coNhan ? 1.455 : dayVat) * s;
    hC.set(viTriCoc[0] ?? 0, cocCao, 0);
    chatLong.localToWorld(hC);
    hC.y += day + 0.02;
    if (tinh) {
      nhomDa.position.copy(hC);
      kim.emissiveIntensity = 0.6;
      return e >= 1000;
    }
    if (e < 350) {
      nhomDa.position.lerpVectors(hP0, hC, em(e / 350));
    } else if (e < 550) {
      nhomDa.position.copy(hC);
      kim.emissiveIntensity = 0.9 * Math.sin((Math.PI * (e - 350)) / 200);
    } else if (e < 800) {
      kim.emissiveIntensity = 0;
      nhomDa.position.lerpVectors(hC, daDich, em((e - 550) / 250));
    } else return true;
    return false;
  }

  // ---- Vòng vẽ (theo yêu cầu) ----
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  let lech = 0;
  let lechVat = 0;
  const L = (a: number, b: number, k: number, laVat = false) => {
    const d = Math.abs(b - a);
    if (d > lech) lech = d;
    if (laVat && d > lechVat) lechVat = d;
    return d < 1e-4 ? b : a + (b - a) * k;
  };
  const LV = (v: THREE.Vector3, dich: THREE.Vector3, k: number, laVat = false) => {
    const d = v.distanceTo(dich);
    if (d > lech) lech = d;
    if (laVat && d > lechVat) lechVat = d;
    if (d < 1e-4) v.copy(dich);
    else v.lerp(dich, k);
  };
  const LC = (c: THREE.Color, dich: THREE.Color, k: number) => {
    const d = Math.abs(c.r - dich.r) + Math.abs(c.g - dich.g) + Math.abs(c.b - dich.b);
    if (d > lech) lech = d;
    if (d < 1e-4) c.copy(dich);
    else c.lerp(dich, k);
  };
  let truoc = 0;
  let daVe = 0;
  let idVe = 0;
  function vongVe(t: number) {
    if (!chay) return;
    idVe = requestAnimationFrame(vongVe);
    const quay = cheDo === 'nghi' && !giam.matches && !hoat;
    const coViec = canVe || conDong || thaDang || hoat !== null || t < treDen;
    if (!coViec && !quay) {
      truoc = 0; // đứng yên: không vẽ (GPU nghỉ)
      return;
    }
    if (!coViec && t - daVe < 1000 / 30 - 2) return; // chỉ còn xoay chậm ở chế độ nghỉ: tối đa 30 khung/giây
    daVe = t;
    const dt = truoc ? Math.min(0.05, (t - truoc) / 1000) : 0.016;
    truoc = t;
    lech = 0;
    lechVat = 0;
    const k = giam.matches ? 1 : 1 - Math.exp(-dt * 7);
    LV(may.position, camDich, k);
    LV(nhin, nhinDich, k);
    may.fov = L(may.fov, fovDich, k);
    may.updateProjectionMatrix();
    may.lookAt(nhin);
    let hoatXong = false;
    const eHoat = hoat ? t - hoat.bd - hoat.tre : -1;
    if (hoat && eHoat >= 0) {
      hoatXong = khungHoat(hoat, eHoat);
    } else if (!thaDang) {
      LV(nhomDa.position, daDich, k, true);
      nhomDa.scale.setScalar(L(nhomDa.scale.x, tiLeDich, k, true));
    }
    // Dụng cụ: chiếc đang dùng tiến vào giữa bàn, các chiếc khác về chỗ nghỉ.
    for (const d of dungCu) {
      const tt = cheDo === d.ma && t >= treDen ? d.dung : d.nghi;
      LV(d.nhom.position, tt.v, k, true);
      d.nhom.scale.setScalar(L(d.nhom.scale.x, tt.s, k, true));
      d.nhom.rotation.y = L(d.nhom.rotation.y, tt.ry, k, true);
    }
    // Đá rời: nằm trên đế nhung khi nghỉ; kẹp bằng nhíp khi soi kính lúp.
    de.visible = !coNhan && (cheDo === 'nghi' || cheDo === 'uv' || cheDo === 'luong-sac');
    nhip.visible = !coNhan && cheDo === 'kinh-lup';
    tamLot.visible = cheDo !== 'khuc-xa-ke' && cheDo !== 'phan-cuc';
    if (quay) tuQuay += dt * 14;
    const gocYaw = ((yaw + tuQuay) * Math.PI) / 180;
    xoay.rotation.set(cheDo === 'khuc-xa-ke' ? Math.PI : cheDo === 'phan-cuc' ? 0 : cheDo === 'kinh-lup' ? 0.18 : 0.32, gocYaw, 0);
    for (const v of vatLieuBaoThe) (v as THREE.MeshBasicMaterial).opacity = hienBT * 0.95 * (v.userData.he ?? 1);
    if (matLoe.length) {
      const s = 0.5 + 0.5 * Math.sin(gocYaw);
      for (const v of matLoe) v.color.lerpColors(LOE_A, LOE_B, s);
    }
    // Nhãn số trên cốc vẽ đè (depthTest tắt): chỉ hiện khi nhìn cả bàn hoặc đang dùng chất lỏng.
    for (const o of chatLong.children) if ((o as THREE.Sprite).isSprite) o.visible = cheDo === 'chat-long' || cheDo === 'nghi';
    baoThe.visible = cheDo === 'kinh-lup' && hienBT > 0.01;
    // Đèn theo chế độ
    const toi = cheDo === 'uv' && uv.bat;
    denBan.intensity = L(denBan.intensity, toi ? 0.05 : cheDo === 'phan-cuc' ? 20 : 90, k);
    troi.intensity = L(troi.intensity, toi ? 0.02 : 0.35, k);
    denUv.intensity = L(denUv.intensity, toi ? 7 : 0, k);
    ongUv.emissiveIntensity = L(ongUv.emissiveIntensity, toi ? 4 : 0.12, k);
    canh.environmentIntensity = L(canh.environmentIntensity, toi ? 0.01 : cheDo === 'phan-cuc' ? 0.08 : 0.5, k);
    denNatri.emissiveIntensity = cheDo === 'khuc-xa-ke' ? 3 : 0.6;
    loe.intensity = toi || cheDo === 'phan-cuc' ? 0 : 6;
    hat.intensity = L(hat.intensity, toi ? 0 : cheDo === 'phan-cuc' ? 0.12 : 1.1, k);
    if (cheDo === 'nghi') loe.position.set(Math.cos(t / 1400) * 2.2, 2.2, Math.sin(t / 1400) * 2.2 + 0.6);
    denDuoi.intensity = cheDo === 'phan-cuc' ? 2 + sangPC * 10 : 0;
    sangKinhPC.emissiveIntensity = cheDo === 'phan-cuc' ? 0.15 + sangPC * 0.3 : 0.35;
    if (vatLieu) {
      // Giữa hai kính phân cực và dưới đèn UV, ánh sáng đi qua đá do người chơi điều khiển (sáng/tối, phát quang),
      // nên tắt khúc xạ để màu phát ra đọc được. Gần tới đích thì gán thẳng (0 thật thì three bỏ lượt vẽ khúc xạ).
      const dichT = cheDo === 'phan-cuc' || toi ? 0 : truyenQuaGoc;
      const dT = Math.abs(dichT - vatLieu.transmission);
      if (dT > lech) lech = dT;
      vatLieu.transmission = dT < 1e-3 ? dichT : lerp(vatLieu.transmission, dichT, k);
      if (toi && uv.coMau) {
        vatLieu.emissive.copy(mauUvC);
        vatLieu.emissiveIntensity = L(vatLieu.emissiveIntensity, 1.6, k);
        vatLieu.color.copy(mauGoc).multiplyScalar(0.3);
      } else if (cheDo === 'phan-cuc') {
        vatLieu.emissive.copy(mauPC);
        vatLieu.emissiveIntensity = sangPC * 1.4;
        vatLieu.color.copy(mauGoc).multiplyScalar(0.15 + sangPC * 0.85);
      } else {
        vatLieu.emissiveIntensity = L(vatLieu.emissiveIntensity, 0, k);
        vatLieu.color.copy(truyenQuaGoc > 0.5 ? mauBeMat : mauGoc);
      }
    }
    bloom.enabled = !nhe || toi;
    bloom.strength = L(bloom.strength, toi ? 1.1 : 0.25, k);
    bloom.threshold = toi ? 0.2 : 0.82;
    LC(canh.background as THREE.Color, toi ? NEN_UV[uv.song] : MAU_NEN, k);
    if (lechVat > 1e-4 || quay || thaDang || hoat || bongCan) renderer.shadowMap.needsUpdate = true;
    composer.render();
    canVe = false;
    bongCan = false;
    conDong = lech > 1e-4;
    if (hoatXong && hoat) {
      const x = hoat.xong;
      hoat = null;
      datLaiHoat();
      nhomDa.position.copy(daDich);
      canVe = true;
      x();
    }
  }
  idVe = requestAnimationFrame(vongVe);
  const datChay = (bat: boolean) => {
    if (daHuy || matCtx) bat = false;
    if (bat === chay) return;
    chay = bat;
    truoc = 0;
    if (bat) {
      canVe = true;
      idVe = requestAnimationFrame(vongVe);
    } else cancelAnimationFrame(idVe);
  };
  let trongMan = true;
  const io = new IntersectionObserver(([e]) => { trongMan = e.isIntersecting; datChay(trongMan && !document.hidden); });
  io.observe(khung);
  const khiDoiTab = () => datChay(trongMan && !document.hidden);
  document.addEventListener('visibilitychange', khiDoiTab);
  const khiMatContext = (e: Event) => {
    e.preventDefault();
    datChay(false);
    matCtx = true;
    huyHoat();
    huyTha();
    tuyChon.khiMatContext?.();
  };
  canvas.addEventListener('webglcontextlost', khiMatContext);

  function huyTha() {
    if (!tha) return;
    cancelAnimationFrame(tha.id);
    const x = tha.xong;
    tha = null;
    thaDang = false;
    canVe = true;
    x(false);
  }

  /** Đổi chế độ dụng cụ (dùng chung cho cheDo và tuChoi). */
  function doiCheDo(ma: MaDungCu | null) {
    const moi = ma ?? 'nghi';
    const cu = cheDo;
    if (moi !== cu) huyTha();
    treDen = !giam.matches && ((cu === 'khuc-xa-ke' && moi === 'phan-cuc') || (cu === 'phan-cuc' && moi === 'khuc-xa-ke')) ? performance.now() + 250 : 0;
    cheDo = moi;
    if (cheDo !== 'uv') uv = { bat: false, coMau: false, song: uv.song };
    if (cheDo !== 'kinh-lup') canvas.style.filter = '';
    tuQuay = 0;
  }

  function huy() {
    if (daHuy) return;
    daHuy = true;
    chay = false;
    cancelAnimationFrame(idVe);
    huyHoat();
    huyTha();
    ro.disconnect();
    io.disconnect();
    document.removeEventListener('visibilitychange', khiDoiTab);
    canvas.removeEventListener('webglcontextlost', khiMatContext);
    donNhom(canh);
    for (const v of dungChung) v.dispose();
    goVan.dispose();
    van.dispose();
    moiTruong.dispose();
    pmrem.dispose();
    denBan.dispose();
    passCanh.dispose();
    bloom.dispose();
    passRa.dispose();
    composer.dispose();
    renderer.dispose();
    canvas.remove();
  }

  return {
    datMauVat,
    /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết), giữ nguyên viên đá và góc xoay. */
    datBaoThe(ds: KieuBaoThe[]) {
      if (!mauHien) return;
      mauHien = { ...mauHien, baoThe: ds };
      dungBaoThe(mauHien, hatCua(mauHien));
      canVe = true;
    },
    /** Chọn dụng cụ (null = cất). Huỷ hoạt cảnh từ chối đang chạy (promise của nó resolve ngay). */
    cheDo(ma: MaDungCu | null) {
      huyHoat();
      doiCheDo(ma);
      choTuChoi = false;
      apCheDo();
    },
    datYaw(d: number) { yaw = d; canVe = true; bongCan = true; },
    hienBaoThe(v: number) { hienBT = v; canVe = true; },
    /** Đèn UV: bat, màu vầng phát quang (null = trơ / không rõ), sóng (chỉ đổi màu nền và ống đèn, không thêm dữ kiện). */
    datUv(bat: boolean, mauPQ: string | null, song: SongUV) {
      uv = { bat, coMau: !!mauPQ, song };
      if (mauPQ) mauUvC.set(mauPQ);
      ongUv.emissive.copy(ONG_UV[song]);
      denUv.color.copy(ONG_UV[song]);
      canVe = true;
    },
    datPhanCuc(s: number) { sangPC = s; canVe = true; },
    /** Kính lúp: độ phóng (1–2,5, đổi góc nhìn) và độ mờ khi lệch nét (px). */
    datPhong(p: number) { phong = p; if (cheDo === 'kinh-lup') fovDich = LUP_FOV / phong; canVe = true; },
    datMo(px: number) { canvas.style.filter = px > 0.15 ? `blur(${px.toFixed(2)}px)` : ''; },
    dungCoc,
    /** R5: chặn lúc áp, không chặn lúc chọn. Dụng cụ ma vẫn tiến vào giữa bàn, đá thử áp rồi lùi về tư thế chờ. */
    tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void> {
      huyHoat();
      const daCo = cheDo === ma && !giam.matches;
      doiCheDo(ma);
      choTuChoi = true;
      apCheDo();
      return new Promise<void>((xong) => {
        if (daHuy || matCtx) return xong();
        // Chờ dụng cụ tiến gần tới chỗ (đổi khúc xạ kế ↔ phân cực thì thêm 250 ms trễ) rồi mới áp đá.
        const tre = giam.matches ? 0 : daCo ? 0 : 350 + Math.max(0, treDen - performance.now());
        hoat = { ma: lyDo, bd: performance.now(), tre, batDau: false, s0: tiLeDich, xong };
        canVe = true;
      });
    },
    /**
     * Thả đá vào cốc i. khiCham gọi đúng một lần khi đá chạm mặt chất lỏng (giảm chuyển động: gọi ngay).
     * Promise trả true khi đá đã tới chỗ; false khi cú thả bị huỷ (mất context, đổi dụng cụ, đổi mẫu): UI không ghi.
     */
    thaChatLong(i: number, ket: KetQuaNoi, khiCham?: () => void): Promise<boolean> {
      huyHoat();
      huyTha();
      choTuChoi = false;
      // Đặt dãy cốc ngay vào tư thế dùng để điểm rơi tính đúng cả khi dãy cốc chưa tiến tới nơi.
      const dc = dungCu.find((d) => d.ma === 'chat-long');
      if (dc) {
        dc.nhom.position.copy(dc.dung.v);
        dc.nhom.scale.setScalar(dc.dung.s);
        dc.nhom.rotation.y = dc.dung.ry;
      }
      chatLong.updateMatrixWorld(true);
      const xLoc = viTriCoc[i] ?? 0;
      const day = 0.12, mat = cocCao * 0.78 - 0.06, matLong = cocCao * 0.78;
      const yCuoi = ket === 'noi' ? mat : ket === 'chim' ? day + 0.1 : (day + mat) / 2;
      const yDau = cocCao + 0.6;
      const dau = chatLong.localToWorld(new THREE.Vector3(xLoc, yDau, 0));
      const cuoi = chatLong.localToWorld(new THREE.Vector3(xLoc, yCuoi, 0));
      const yCham = chatLong.localToWorld(new THREE.Vector3(xLoc, matLong, 0)).y + dayVat * 0.26;
      let daCham = false;
      const cham = () => {
        if (daCham) return;
        daCham = true;
        khiCham?.();
      };
      canVe = true;
      bongCan = true;
      if (daHuy || matCtx) return Promise.resolve(false);
      if (giam.matches) {
        nhomDa.position.copy(cuoi);
        nhomDa.scale.setScalar(0.26);
        daDich.copy(cuoi);
        cham();
        return Promise.resolve(true);
      }
      thaDang = true;
      nhomDa.scale.setScalar(0.26);
      const bd = performance.now();
      return new Promise<boolean>((xong) => {
        const buoc = (t: number) => {
          const p = Math.min(1, Math.max(0, (t - bd) / 1300));
          const e = 1 - (1 - p) ** 3;
          const y = dau.y + (cuoi.y - dau.y) * e + (ket === 'noi' ? Math.sin(p * Math.PI) * -0.25 : 0);
          nhomDa.position.set(dau.x + (cuoi.x - dau.x) * e, y, dau.z + (cuoi.z - dau.z) * e);
          if (y <= yCham) cham();
          canVe = true;
          if (p < 1) {
            if (tha) tha.id = requestAnimationFrame(buoc);
          } else {
            daDich.copy(nhomDa.position);
            cham();
            thaDang = false;
            tha = null;
            xong(true);
          }
        };
        tha = { id: requestAnimationFrame(buoc), xong };
      });
    },
    nhacKhoiCoc() { choTuChoi = false; apCheDo(); },
    huy,
  };
}
export type CanhBan = ReturnType<typeof taoCanhBan>;
