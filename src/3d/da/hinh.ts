// Hình khối viên đá, dùng chung cho bàn thẩm định và Kho: giác brilliant, giác bậc (bao lồi, mỗi mặt một giác
// phẳng), khối thô có hạt giống, cabochon, ngọc trai, cụm tinh thể. V15: Kho dùng cùng giác brilliant/bậc với bàn
// (trước là khối tiện tròn 16 cạnh, pháp tuyến mượt nên giác nhoè), để điểm loé và khúc xạ có mặt giác thật.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { KhoiDa, ThongSoDa } from '../hop-dong';

// ---------- Khối đá mài giác (bao lồi của các đỉnh, mỗi mặt là một giác phẳng) ----------
export const vong = (n: number, r: number, y: number, lech = 0, sx = 1, sz = 1) =>
  Array.from({ length: n }, (_, i) => {
    const g = lech + (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(g) * r * sx, y, Math.sin(g) * r * sz);
  });

/** Giác tròn kiểu brilliant: mặt bàn 56%, vương miện ~34°, đáy ~41°, 8 giác sao, 16 giác gờ trên, 8 giác đáy chính. */
export function giacBrilliant(sx = 1, sz = 1) {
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
export function giacBac() {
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

/** Khối thô: khối hai mươi mặt bị gồ ghề (cùng hạt giống thì cùng hình). */
export function khoiTho(rand: () => number) {
  const hinh = new THREE.IcosahedronGeometry(0.85, 1).toNonIndexed();
  const p = hinh.getAttribute('position');
  const daDoi = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!daDoi.has(k)) daDoi.set(k, 0.78 + rand() * 0.38);
    const s = daDoi.get(k)!;
    p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s);
  }
  hinh.computeVertexNormals();
  return hinh;
}

// ---------- Khối theo kiểu cắt (Kho, V11) ----------
const MAI_TRON = new Set(['cabochon', 'mat-meo', 'opal', 'anh-trang', 'sao', 'cabochon-van']);

// Giác tròn: xoay một mặt cắt (mặt bàn → vương miện → gờ → đáy nhọn) quanh trục đứng.
function giacTron(soMat: number) {
  const p = [
    [0, 0.42], [0.55, 0.42], [0.92, 0.18], [1, 0.08], [1, 0], [0.5, -0.5], [0, -0.82],
  ].reverse().map(([x, y]) => new THREE.Vector2(x, y)); // Lathe cần điểm từ dưới lên, mặt mới quay ra ngoài
  return new THREE.LatheGeometry(p, soMat);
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

export function khoi(kieu: string): { hinh: THREE.BufferGeometry; mai: boolean } {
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
    const h = giacBac();
    h.scale(0.92, 1, 0.92);
    return { hinh: h, mai: false };
  }
  if (kieu === 'tron' || kieu === 'nhin-ngang') return { hinh: giacBrilliant(), mai: false };
  return { hinh: giacTron(16), mai: false };
}

/** Khối đá của bàn thẩm định (như datMauVat V14): thô, brilliant, bậc, hoặc khối theo kiểu cắt; kèm đỉnh và đáy. */
export function khoiDa(ts: ThongSoDa, rand: () => number): KhoiDa {
  let hinh: THREE.BufferGeometry;
  let mai = false;
  if (ts.tho) {
    hinh = khoiTho(rand);
  } else if (ts.kieu === 'tron' || ts.kieu === 'nhin-ngang') {
    hinh = giacBrilliant();
  } else if (ts.kieu === 'chu-nhat') {
    hinh = giacBac();
  } else {
    const k = khoi(ts.kieu);
    hinh = k.hinh;
    mai = k.mai;
  }
  hinh.computeBoundingBox();
  return {
    hinh, mai,
    dinh: hinh.boundingBox ? hinh.boundingBox.max.y : 0.3,
    day: hinh.boundingBox ? -hinh.boundingBox.min.y : 0.86,
  };
}
