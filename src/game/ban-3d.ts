// Cảnh 3D của bàn thẩm định (Three.js, WebGL2). Chỉ VẼ: mọi trạng thái (góc xoay, đèn UV, kết quả chất lỏng)
// do ban-tham-dinh.ts quyết định rồi đẩy vào đây; module này không biết đá là gì, chỉ nhận màu, kiểu cắt,
// hình thức và loại hình bao thể. Được import động khi trang game chạy, không nằm trong lần tải trang đầu.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { khoi } from '../kho/da-3d';
import type { HinhThuc, KetQuaNoi, KieuBaoThe, MaDungCu } from './ban';

export type MauVat = { slug: string; mau: string; kieu: string; hinhThuc: HinhThuc; baoThe: KieuBaoThe[]; catKhaiRo: boolean };

// Số ngẫu nhiên có hạt giống: cùng mẫu thì bao thể và khối thô vẽ giống nhau mỗi lần.
const hatGiong = (s: number) => () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const VI_TRI_CAMERA: Record<string, [number, number, number, number]> = {
  // x, y, z, fov
  nghi: [0, 2.2, 4.6, 32],
  'kinh-lup': [0, 1.35, 2.3, 26],
  'khuc-xa-ke': [0, 2.6, 4.2, 34],
  'phan-cuc': [0, 4.2, 2.2, 32],
  'luong-sac': [0, 2.2, 4.6, 32],
  'chat-long': [0, 2.6, 7.4, 34],
  uv: [0, 2.2, 4.6, 32],
};

export function coWebGL2() {
  try {
    return !!document.createElement('canvas').getContext('webgl2');
  } catch {
    return false;
  }
}

export function taoCanhBan(khung: HTMLElement) {
  const giam = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  khung.append(renderer.domElement);

  const canh = new THREE.Scene();
  canh.background = new THREE.Color('#120e0b');
  const may = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  // ---- Bàn và đèn bàn ấm ----
  const ban = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshStandardMaterial({ color: '#3b2a1d', roughness: 0.85 }));
  ban.rotation.x = -Math.PI / 2;
  ban.receiveShadow = true;
  canh.add(ban);
  const troi = new THREE.HemisphereLight('#f3e3cc', '#20160f', 0.35);
  canh.add(troi);
  const denBan = new THREE.SpotLight('#ffd9a8', 90, 14, 0.55, 0.6, 1.6);
  denBan.position.set(1.2, 6, 2.5);
  denBan.target.position.set(0, 0.4, 0);
  denBan.castShadow = true;
  denBan.shadow.mapSize.set(1024, 1024);
  canh.add(denBan, denBan.target);
  // Đèn hắt phía trước: cho kim loại ổ nhẫn và mặt dưới của đá đọc được.
  const hat = new THREE.DirectionalLight('#ffe6c4', 1.2);
  hat.position.set(-1, 1.2, 5);
  canh.add(hat);
  const loe = new THREE.PointLight('#ffffff', 5, 7);
  canh.add(loe);
  // Đèn UV: tím mờ, chỉ bật khi dùng đèn UV.
  const denUv = new THREE.PointLight('#7b3cff', 0, 8);
  denUv.position.set(-1.2, 2.6, 1.6);
  canh.add(denUv);
  // Nguồn sáng dưới kính phân cực.
  const denDuoi = new THREE.PointLight('#fff8ee', 0, 5);
  denDuoi.position.set(0, -0.2, 0);
  canh.add(denDuoi);

  // ---- Viên đá ----
  const nhomDa = new THREE.Group(); // vị trí trên bàn
  const xoay = new THREE.Group(); // góc xoay của người chơi
  nhomDa.add(xoay);
  nhomDa.position.set(0, 0.95, 0);
  canh.add(nhomDa);
  let vat: THREE.Mesh | null = null;
  let vatLieu: THREE.MeshStandardMaterial | null = null;
  let mauGoc = new THREE.Color('#ffffff');
  const baoThe = new THREE.Group();
  const nhan = new THREE.Group(); // ổ nhẫn
  xoay.add(baoThe, nhan);
  let coNhan = false;
  const vatLieuBaoThe: THREE.Material[] = [];

  // ---- Dụng cụ ----
  const kim = new THREE.MeshStandardMaterial({ color: '#c9a45c', metalness: 1, roughness: 0.28 });
  const thep = new THREE.MeshStandardMaterial({ color: '#4a4f55', metalness: 0.7, roughness: 0.45 });
  const kinhPC = new THREE.MeshStandardMaterial({ color: '#1d2630', transparent: true, opacity: 0.55, roughness: 0.2 });

  const khucXaKe = new THREE.Group();
  {
    const than = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), thep);
    than.position.y = 0.275;
    const lang = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 32), new THREE.MeshStandardMaterial({ color: '#cfe6f2', roughness: 0.05, metalness: 0.2 }));
    lang.position.set(0, 0.58, 0);
    const ong = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.9, 24), thep);
    ong.rotation.z = Math.PI / 2;
    ong.position.set(1.4, 0.4, 0);
    khucXaKe.add(than, lang, ong);
    khucXaKe.traverse((o) => (o.castShadow = true));
  }
  const phanCuc = new THREE.Group();
  {
    const duoi = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 48), kinhPC);
    duoi.position.y = 0.3;
    const tren = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.05, 48), kinhPC.clone());
    tren.position.y = 1.85;
    const chan = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.45, 0.28, 48), thep);
    chan.position.y = 0.14;
    const cot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.6, 12), thep);
    cot.position.set(-1.35, 1.05, 0);
    phanCuc.add(chan, duoi, tren, cot);
  }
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
        color: '#dfeef5', transparent: true, opacity: 0.16, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false,
      }));
      thuy.position.set(x, cocCao / 2, 0);
      const long = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.4, cocCao * 0.78, 32), new THREE.MeshStandardMaterial({
        color: new THREE.Color().setHSL(0.11 + i * 0.015, 0.45, 0.62), transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false,
      }));
      long.position.set(x, cocCao * 0.39, 0);
      const nhanCoc = taoNhanChu(chu);
      nhanCoc.position.set(x, cocCao + 0.32, 0);
      chatLong.add(thuy, long, nhanCoc);
    });
  }
  function taoNhanChu(chu: string) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = 'rgba(245,236,220,0.92)';
    g.beginPath();
    g.roundRect(8, 8, 240, 80, 14);
    g.fill();
    g.fillStyle = '#2a1d12';
    g.font = '600 52px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(chu, 128, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
    s.scale.set(0.72, 0.27, 1);
    s.renderOrder = 10;
    return s;
  }
  canh.add(khucXaKe, phanCuc, chatLong);

  // ---- Hậu kỳ: bloom chỉ mạnh khi bật đèn UV ----
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(canh, may));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0, 0.6, 0.15);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ---- Trạng thái vẽ ----
  let cheDo: MaDungCu | 'nghi' = 'nghi';
  let yaw = 0;
  let hienBT = 0;
  let uv: { bat: boolean; mau: string | null } = { bat: false, mau: null };
  let sangPC = 0;
  const camDich = new THREE.Vector3(...VI_TRI_CAMERA.nghi.slice(0, 3) as [number, number, number]);
  let fovDich = 32;
  const nhinDich = new THREE.Vector3(0, 0.8, 0);
  const nhin = nhinDich.clone();
  may.position.copy(camDich);
  const daDich = new THREE.Vector3(0, 0.95, 0);
  let tiLeDich = 0.62;
  let rungDen = 0; // thời điểm kết thúc rung (từ chối)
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
    if (m.hinhThuc === 'tho') {
      // Khối thô: khối hai mươi mặt bị gồ ghề, mặt mờ.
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
    } else {
      const k = khoi(m.kieu);
      hinh = k.hinh;
      mai = k.mai;
    }
    mauGoc = new THREE.Color(m.mau);
    vatLieu = new THREE.MeshStandardMaterial({
      color: mauGoc,
      roughness: m.hinhThuc === 'tho' ? 0.62 : mai ? 0.3 : 0.05,
      metalness: 0.08,
      flatShading: !mai,
      transparent: true,
      opacity: mai ? 1 : 0.92,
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
    // Đai nhẫn đứng dưới ổ, chân đai chạm mặt bàn (xem daDich trong apCheDo).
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
      // Chấu che: móng gập vào phủ lên mặt bàn.
      const mong = new THREE.Mesh(new THREE.SphereGeometry(h === 'gan-che' ? 0.16 : 0.08, 16, 10), kim);
      const r = h === 'gan-che' ? 0.42 : 0.86;
      mong.scale.y = 0.5;
      mong.position.set(Math.cos(g) * r, 0.46, Math.sin(g) * r);
      nhan.add(mong);
      if (h === 'gan-che') {
        const thanh = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.09), kim);
        thanh.position.set(Math.cos(g) * 0.66, 0.46, Math.sin(g) * 0.66);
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
      // Điểm ngẫu nhiên trong lòng đá (hình cầu dẹt bán kính ~0,55).
      const a = rand() * Math.PI * 2, r = Math.sqrt(rand()) * 0.55;
      return new THREE.Vector3(Math.cos(a) * r, (rand() - 0.5) * 0.5, Math.sin(a) * r);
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
          if (Math.sin(u * 22 + w * 6) < 0.35) continue; // vân như dấu vân tay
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
      const v = vl('#e8f6ff', { side: THREE.DoubleSide });
      const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), v);
      mat.rotation.set(0.5, 0.3, 0.9);
      baoThe.add(mat);
    }
    baoThe.renderOrder = 5;
  }

  function apCheDo() {
    const [x, y, z, fov] = VI_TRI_CAMERA[cheDo] ?? VI_TRI_CAMERA.nghi;
    camDich.set(x, y, z);
    fovDich = fov;
    khucXaKe.visible = cheDo === 'khuc-xa-ke';
    phanCuc.visible = cheDo === 'phan-cuc';
    chatLong.visible = cheDo === 'chat-long';
    nhinDich.set(0, cheDo === 'chat-long' ? 0.8 : cheDo === 'phan-cuc' ? 0.9 : 0.8, 0);
    tiLeDich = cheDo === 'kinh-lup' ? 0.72 : 0.62;
    if (cheDo === 'khuc-xa-ke') {
      daDich.set(0, 1.02, 0);
      tiLeDich = 0.5;
    } else if (cheDo === 'phan-cuc') {
      daDich.set(0, 1.05, 0);
      tiLeDich = 0.62;
    } else if (cheDo === 'chat-long') {
      daDich.set(0, 2.5, 1.2);
      tiLeDich = 0.26;
    } else daDich.set(0, (cheDo === 'kinh-lup' ? 1.0 : 0.75) + (coNhan ? 0.75 : 0), 0);
    if (coNhan && cheDo !== 'kinh-lup') nhinDich.y = 1.05;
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
  let truoc = 0;
  function vong(t: number) {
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
    // Rung khi dụng cụ từ chối: đá nhích lên rồi trượt về.
    const conRung = Math.max(0, rungDen - t);
    if (conRung > 0 && !giam.matches) nhomDa.position.x = daDich.x + Math.sin(conRung / 35) * 0.06 * (conRung / 600);
    // Khúc xạ kế: úp mặt bàn của đá xuống kính.
    xoay.rotation.set(cheDo === 'khuc-xa-ke' ? Math.PI : cheDo === 'phan-cuc' ? 0 : 0.32, (yaw * Math.PI) / 180, 0);
    for (const v of vatLieuBaoThe) (v as THREE.MeshBasicMaterial).opacity = hienBT * 0.95;
    baoThe.visible = cheDo === 'kinh-lup' && hienBT > 0.01;
    // Đèn theo chế độ
    const toi = cheDo === 'uv' && uv.bat;
    denBan.intensity = lerp(denBan.intensity, toi ? 0.08 : cheDo === 'phan-cuc' ? 25 : 90, k);
    troi.intensity = lerp(troi.intensity, toi ? 0.03 : 0.35, k);
    denUv.intensity = lerp(denUv.intensity, toi ? 6 : 0, k);
    loe.intensity = toi ? 0 : cheDo === 'phan-cuc' ? 0 : 5;
    hat.intensity = lerp(hat.intensity, toi ? 0 : cheDo === 'phan-cuc' ? 0.15 : 1.2, k);
    loe.position.set(Math.cos(t / 1400) * 2.2, 2, Math.sin(t / 1400) * 2.2);
    denDuoi.intensity = cheDo === 'phan-cuc' ? 2 + sangPC * 10 : 0;
    if (vatLieu) {
      vatLieu.opacity = cheDo === 'kinh-lup' ? 0.55 : vatLieu.roughness > 0.25 ? 1 : 0.92;
      if (toi && uv.mau) {
        vatLieu.emissive.set(uv.mau);
        vatLieu.emissiveIntensity = lerp(vatLieu.emissiveIntensity, 1.6, k);
      } else if (cheDo === 'phan-cuc') {
        vatLieu.emissive.copy(mauGoc).lerp(new THREE.Color('#ffffff'), 0.5);
        vatLieu.emissiveIntensity = sangPC * 1.4;
        vatLieu.color.copy(mauGoc).multiplyScalar(0.15 + sangPC * 0.85);
      } else {
        vatLieu.emissiveIntensity = lerp(vatLieu.emissiveIntensity, 0, k);
        vatLieu.color.copy(mauGoc);
      }
    }
    bloom.strength = lerp(bloom.strength, toi && uv.mau ? 1.1 : 0, k);
    canh.background = (canh.background as THREE.Color).lerp(new THREE.Color(toi ? '#07050d' : '#120e0b'), k);
    composer.render();
    requestAnimationFrame(vong);
  }
  requestAnimationFrame(vong);
  // Ngừng vẽ khi khung ra khỏi màn hình hoặc tab ẩn.
  const datChay = (bat: boolean) => {
    if (bat === chay) return;
    chay = bat;
    truoc = 0;
    if (bat) requestAnimationFrame(vong);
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
      apCheDo();
    },
    datYaw(d: number) { yaw = d; },
    hienBaoThe(v: number) { hienBT = v; },
    datUv(bat: boolean, mau: string | null) { uv = { bat, mau }; },
    datPhanCuc(s: number) { sangPC = s; },
    dungCoc,
    tuChoi() { rungDen = performance.now() + 600; },
    /** Thả đá vào cốc thứ i; trả về khi đá đã dừng. */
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
