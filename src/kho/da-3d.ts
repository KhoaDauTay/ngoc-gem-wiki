// Viên đá 3D cho khung xem trước của Kho (Kho.astro, trang chủ và /da/). Khối dựng theo kiểu cắt `kieu` (KIEU_CAT),
// tô màu nhận diện của đá. Module này chỉ được import động khi người đọc chọn viên đầu tiên,
// nên three.js không nằm trong lần tải trang đầu.
import * as THREE from 'three';

type Kieu = string;
const MAI_TRON = new Set(['cabochon', 'mat-meo', 'opal', 'anh-trang', 'sao', 'cabochon-van']);

// Giác tròn: xoay một mặt cắt (mặt bàn → vương miện → gờ → đáy nhọn) quanh trục đứng.
function giacTron(soMat: number) {
  const p = [
    [0, 0.42], [0.55, 0.42], [0.92, 0.18], [1, 0.08], [1, 0], [0.5, -0.5], [0, -0.82],
  ].reverse().map(([x, y]) => new THREE.Vector2(x, y)); // Lathe cần điểm từ dưới lên, mặt mới quay ra ngoài
  return new THREE.LatheGeometry(p, soMat);
}

export function khoi(kieu: Kieu): { hinh: THREE.BufferGeometry; mai: boolean } {
  if (kieu === 'ngoc-trai') return { hinh: new THREE.SphereGeometry(0.85, 48, 32), mai: true };
  if (MAI_TRON.has(kieu)) {
    const h = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    h.scale(1, 0.55, kieu === 'cabochon' || kieu === 'cabochon-van' ? 0.8 : 1);
    return { hinh: h, mai: true };
  }
  if (kieu === 'tinh-the') {
    // Lăng trụ sáu mặt có chóp: dạng tinh thể thường gặp (thạch anh, beryl, tourmaline).
    const than = new THREE.CylinderGeometry(0.42, 0.42, 1.3, 6, 1, false);
    const chop = new THREE.ConeGeometry(0.42, 0.45, 6);
    chop.translate(0, 0.875, 0);
    const gop = mergeGeometries([than.toNonIndexed(), chop.toNonIndexed()]);
    gop.translate(0, -0.2, 0);
    return { hinh: gop, mai: false };
  }
  if (kieu === 'chu-nhat') {
    const h = giacTron(4);
    h.rotateY(Math.PI / 4);
    h.scale(1.15, 1, 0.85);
    return { hinh: h, mai: false };
  }
  return { hinh: giacTron(16), mai: false };
}

// Gộp hai BufferGeometry không chỉ số (chỉ vị trí + pháp tuyến), tránh kéo thêm addon.
function mergeGeometries(ds: THREE.BufferGeometry[]) {
  const pos: number[] = [];
  for (const g of ds) pos.push(...(g.getAttribute('position').array as Float32Array));
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.computeVertexNormals();
  return out;
}

export function taoSan(khung: HTMLElement) {
  const giam = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  khung.append(renderer.domElement);

  const canh = new THREE.Scene();
  const may = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  may.position.set(0, 2.6, 5.2);
  may.lookAt(0, -0.05, 0);
  canh.add(new THREE.AmbientLight(0xffffff, 0.25));
  const chinh = new THREE.DirectionalLight(0xffffff, 3);
  chinh.position.set(2, 4, 3);
  canh.add(chinh);
  const vien = new THREE.DirectionalLight(0xffffff, 1.2);
  vien.position.set(-3, 1, -2);
  canh.add(vien);
  // Đèn nhỏ quay quanh viên đá cho mặt giác loé sáng.
  const loe = new THREE.PointLight(0xffffff, 6, 8);
  canh.add(loe);

  const nhom = new THREE.Group();
  canh.add(nhom);
  let vat: THREE.Mesh | null = null;

  let rx = 0.1, ry = 0, keo = false, x0 = 0, y0 = 0, chay = true, khung0 = 0;
  const el = renderer.domElement;
  el.style.touchAction = 'none';
  el.style.cursor = 'grab';
  el.addEventListener('pointerdown', (e) => { keo = true; x0 = e.clientX; y0 = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', (e) => {
    if (!keo) return;
    ry += (e.clientX - x0) * 0.01; rx = Math.max(-0.6, Math.min(1.2, rx + (e.clientY - y0) * 0.01));
    x0 = e.clientX; y0 = e.clientY; ve();
  });
  const tha = () => { keo = false; el.style.cursor = 'grab'; };
  el.addEventListener('pointerup', tha);
  el.addEventListener('pointercancel', tha);

  const coKhung = () => {
    const w = khung.clientWidth, h = khung.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    el.style.width = '100%'; el.style.height = '100%';
    may.aspect = w / h; may.updateProjectionMatrix();
  };
  new ResizeObserver(() => { coKhung(); ve(); }).observe(khung);

  function ve() {
    nhom.rotation.set(rx, ry, 0);
    renderer.render(canh, may);
  }

  function vong(t: number) {
    if (!chay) return;
    const dt = khung0 ? Math.min(50, t - khung0) : 16;
    khung0 = t;
    if (!keo && !giam.matches) ry += dt * 0.00045;
    loe.position.set(Math.cos(t / 900) * 2.4, 1.6, Math.sin(t / 900) * 2.4);
    ve();
    requestAnimationFrame(vong);
  }

  return {
    hien(mau: string, kieu: Kieu) {
      if (vat) { nhom.remove(vat); vat.geometry.dispose(); (vat.material as THREE.Material).dispose(); }
      const { hinh, mai } = khoi(kieu);
      const vatLieu = new THREE.MeshStandardMaterial({
        color: new THREE.Color(mau),
        roughness: mai ? 0.32 : 0.06,
        metalness: 0.08,
        flatShading: !mai,
        transparent: !mai,
        opacity: mai ? 1 : 0.94,
      });
      vat = new THREE.Mesh(hinh, vatLieu);
      nhom.add(vat);
      ry = -0.6;
      coKhung(); ve();
    },
    chay(bat: boolean) {
      if (bat === chay) return;
      chay = bat; khung0 = 0;
      if (bat) requestAnimationFrame(vong);
    },
    batDau() { requestAnimationFrame(vong); },
  };
}
