// Hình đá thô theo dạng tinh thể thường gặp (quy ước trình bày, decision.md 2026-12-06 "Mô hình đá thô"): mỗi loài
// một dạng quen thuộc của mẫu vật chưa chế tác (beryl lăng trụ sáu cạnh đầu bằng, thạch anh lăng trụ có mũi, corundum
// thùng hay tấm sáu cạnh, spinel và kim cương bát diện, garnet mười hai mặt thoi, tourmaline lăng trụ ba cạnh bo tròn,
// zircon lăng trụ vuông hai đầu chóp, topaz lăng trụ thoi đầu vát, đá khối và đá hữu cơ là cục gồ ghề hay cuội mòn).
// Hình là minh hoạ dạng quen gặp, không phải số đo; mẫu thật thường vỡ, mòn, dính đá mẹ.
//
// Cách dựng: đỉnh theo trục c (trục y), lệch ngẫu nhiên nhỏ theo hạt giống (cùng hạt giống thì cùng hình), rồi bao
// lồi (ConvexGeometry) nên mỗi mặt tinh thể vẫn phẳng. Khối dài nằm ngang trên bàn (trục c dọc trục x), như mẫu đặt
// trên khay. Cỡ: bán kính ngang lớn nhất ≈ 1, gần cỡ giác brilliant, để nhíp, lọ, khay dùng chung mốc.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';

import { type DangTho } from './dang-tho.ts';
export { DANG_THO, TEN_DANG_THO, dangThoCua, type DangTho } from './dang-tho.ts';

// ---------- Dựng hình ----------
type R = () => number;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** Lệch đều trong [−a, a]. */
const lech = (r: R, a: number) => (r() * 2 - 1) * a;

/** Vòng n đỉnh quanh trục y; mỗi mặt lăng trụ rộng hẹp khác nhau một chút (tinh thể thật hiếm khi đều). */
function vongLech(n: number, rx: number, rz: number, y: number, r: R, goc0 = 0, doLech = 0.08) {
  return Array.from({ length: n }, (_, i) => {
    const g = goc0 + (i / n) * Math.PI * 2 + lech(r, 0.06);
    const k = 1 + lech(r, doLech);
    return V(Math.cos(g) * rx * k, y + lech(r, 0.02), Math.sin(g) * rz * k);
  });
}

/** Đầu vỡ (chỗ tinh thể bám đá mẹ): vòng thu nhỏ gồ ghề thay cho mặt đáy phẳng. */
function dauVo(n: number, rx: number, rz: number, y: number, huong: number, r: R) {
  const d: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const g = (i / n) * Math.PI * 2 + lech(r, 0.3);
    const k = 0.35 + r() * 0.5;
    d.push(V(Math.cos(g) * rx * k, y + huong * r() * 0.18, Math.sin(g) * rz * k));
  }
  return d;
}

function bao(d: THREE.Vector3[]) {
  return new ConvexGeometry(d);
}

/** Đặt nằm: trục c (y) sang trục x. */
function nam(h: THREE.BufferGeometry) {
  h.rotateZ(Math.PI / 2);
  return h;
}

function lucGiac(r: R) {
  const R0 = 0.5, L = 1.7;
  const g0 = Math.PI / 6; // một mặt lăng trụ úp xuống bàn
  return nam(bao([...vongLech(6, R0, R0, L / 2, r, g0), ...vongLech(6, R0, R0, -L / 2, r, g0), ...dauVo(7, R0, R0, -L / 2, -1, r)]));
}

function thachAnh(r: R) {
  // Lăng trụ + mũi sáu mặt (hai hình thoi xen kẽ nhìn như chóp sáu mặt); đầu kia vỡ.
  const R0 = 0.46, L = 1.15, mui = 0.55;
  const g0 = Math.PI / 6;
  const tren = vongLech(6, R0, R0, L / 2, r, g0, 0.12);
  const dinh = V(lech(r, 0.05), L / 2 + mui, lech(r, 0.05));
  return nam(bao([...tren, dinh, ...vongLech(6, R0, R0, -L / 2, r, g0, 0.12), ...dauVo(8, R0, R0, -L / 2, -1, r)]));
}

function thung(r: R) {
  // Thùng sáu cạnh: hai tháp sáu mặt dốc cụt đầu (corundum, kiểu sapphire Sri Lanka).
  const d = [
    ...vongLech(6, 0.62, 0.62, 0, r),
    ...vongLech(6, 0.36, 0.36, 0.72, r), ...vongLech(6, 0.36, 0.36, -0.72, r),
  ];
  return nam(bao(d));
}

function tamLucGiac(r: R) {
  // Tấm sáu cạnh dày, mặt đáy phẳng (ruby Myanmar, Lục Yên hay gặp dạng tấm).
  const R0 = 0.95, H = 0.42;
  return bao([...vongLech(6, R0, R0, H / 2, r, 0, 0.06), ...vongLech(6, R0 * 0.97, R0 * 0.97, -H / 2, r, 0, 0.06)]);
}

function batDien(r: R) {
  const a = 0.95;
  const d = [V(a, 0, 0), V(-a, 0, 0), V(0, a, 0), V(0, -a, 0), V(0, 0, a), V(0, 0, -a)].map((p) => p.multiplyScalar(1 + lech(r, 0.05)));
  // Cụt nhẹ các đỉnh (mẫu thật hiếm khi nhọn hoàn hảo).
  const cut: THREE.Vector3[] = [];
  for (const p of d) {
    for (const q of d) {
      if (p === q || Math.abs(p.dot(q)) > 1e-6) continue;
      cut.push(p.clone().lerp(q, 0.1));
    }
  }
  const h = bao(cut);
  h.rotateX(Math.atan(Math.SQRT1_2)); // đặt một mặt tam giác gần nằm trên bàn
  return h;
}

function muoiHaiMat(r: R) {
  // Mười hai mặt thoi: đỉnh (±1,±1,±1) và (±2,0,0) hoán vị, chia 2.
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) d.push(V(x, y, z));
  for (const s of [-2, 2]) d.push(V(s, 0, 0), V(0, s, 0), V(0, 0, s));
  const k = 0.5;
  return bao(d.map((p) => p.multiplyScalar(k * (1 + lech(r, 0.04)))));
}

function lapPhuong(r: R) {
  const a = 0.68;
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) d.push(V(x * a * (1 + lech(r, 0.05)), y * a, z * a * (1 + lech(r, 0.05))));
  const h = bao(d);
  h.rotateY(lech(r, 0.4));
  return h;
}

function tourmaline(r: R) {
  // Mặt cắt tam giác cầu (ba cạnh phình), lăng trụ dài có sọc dọc, đầu vát xiên.
  const L = 1.8, n = 18;
  const tren: THREE.Vector3[] = [], duoi: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const g = (i / n) * Math.PI * 2;
    const ban = 0.5 * (1 + 0.16 * Math.cos(3 * g)) * (1 + (i % 2 ? 0.03 : -0.03)); // sọc dọc
    const x = Math.cos(g) * ban, z = Math.sin(g) * ban;
    tren.push(V(x, L / 2 + x * 0.35, z)); // đầu vát
    duoi.push(V(x, -L / 2, z));
  }
  return nam(bao([...tren, ...duoi, ...dauVo(8, 0.5, 0.5, -L / 2, -1, r)]));
}

function bonPhuong(r: R) {
  const a = 0.42, L = 1.0, chop = 0.42;
  const vong = (y: number) => [V(a, y, a), V(-a, y, a), V(-a, y, -a), V(a, y, -a)].map((p) => V(p.x * (1 + lech(r, 0.05)), p.y, p.z * (1 + lech(r, 0.05))));
  return nam(bao([...vong(L / 2), ...vong(-L / 2), V(0, L / 2 + chop, 0), V(0, -L / 2 - chop, 0)]));
}

function trucThoi(r: R) {
  // Lăng trụ thoi tám mặt (mặt thoi + mặt bên vát), đầu vát hình nêm.
  const ax = 0.62, az = 0.42, L = 1.35;
  const vong = (y: number) => [
    V(ax, y, 0), V(ax * 0.7, y, az * 0.75), V(0, y, az), V(-ax * 0.7, y, az * 0.75),
    V(-ax, y, 0), V(-ax * 0.7, y, -az * 0.75), V(0, y, -az), V(ax * 0.7, y, -az * 0.75),
  ].map((p) => V(p.x * (1 + lech(r, 0.05)), p.y + lech(r, 0.02), p.z * (1 + lech(r, 0.05))));
  const nem = [V(ax * 0.45, L / 2 + 0.32, 0), V(-ax * 0.45, L / 2 + 0.32, 0)];
  return nam(bao([...vong(L / 2), ...nem, ...vong(-L / 2), ...dauVo(8, ax, az, -L / 2, -1, r)]));
}

function tamSinhBa(r: R) {
  // Ba tinh thể dẹt xuyên nhau thành tấm giả sáu cạnh, mép có góc lõm nhỏ (bao lồi làm mất góc lõm: thêm khía).
  const R0 = 0.95, H = 0.34;
  const d = [...vongLech(6, R0, R0, H / 2, r, Math.PI / 6, 0.05), ...vongLech(6, R0, R0, -H / 2, r, Math.PI / 6, 0.05)];
  // Mặt trên hơi gồ ở tâm (chóp rất thấp) như mẫu chrysoberyl sinh ba.
  d.push(V(0, H / 2 + 0.07, 0), V(0, -H / 2 - 0.04, 0));
  return bao(d);
}

function luoi(r: R) {
  // Lưỡi dẹt dài (kyanite) hay lăng trụ dẹt có sọc (spodumene).
  const L = 1.9, w = 0.48, t = 0.2;
  const d: THREE.Vector3[] = [];
  for (const y of [L / 2, -L / 2]) {
    d.push(V(w, y, t * 0.6), V(w * 0.8, y, t), V(-w * 0.8, y, t), V(-w, y, t * 0.6));
    d.push(V(-w, y, -t * 0.6), V(-w * 0.8, y, -t), V(w * 0.8, y, -t), V(w, y, -t * 0.6));
  }
  d.push(V(lech(r, 0.2), L / 2 + 0.12, 0));
  return nam(bao([...d.map((p) => V(p.x * (1 + lech(r, 0.04)), p.y, p.z)), ...dauVo(7, w, t, -L / 2, -1, r)]));
}

function khoiNghieng(r: R) {
  // Khối hộp xiên (góc giữa hai cạnh khác 90°, như feldspar một nghiêng): hình hộp bị trượt theo x.
  const ax = 0.75, ay = 0.45, az = 0.55, truot = 0.28;
  const d: THREE.Vector3[] = [];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    d.push(V(x * ax + y * truot + lech(r, 0.04), y * ay, z * az + lech(r, 0.04)));
  }
  return bao(d);
}

/** Cuội mòn nước: elipxoit mượt, gợn rất nhẹ (ngọc bích, peridot, hổ phách...). */
function cuoi(r: R) {
  const h = new THREE.IcosahedronGeometry(1, 4);
  const p = h.getAttribute('position');
  const a1 = r() * 6.28, a2 = r() * 6.28, a3 = r() * 6.28;
  const sx = 0.95, sy = 0.55 + r() * 0.12, sz = 0.68 + r() * 0.12;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.05 * Math.sin(2.1 * x + a1) * Math.sin(1.7 * y + a2) + 0.04 * Math.sin(2.6 * z + a3);
    p.setXYZ(i, x * sx * n, y * sy * n, z * sz * n);
  }
  h.computeVertexNormals();
  return h;
}

/** Cục vỡ: bao lồi của đám điểm gồ ghề, mặt vỡ phẳng to nhỏ không đều (vỏ sò, mặt tách). */
function khoi(r: R) {
  const d: THREE.Vector3[] = [];
  for (let i = 0; i < 22; i++) {
    const u = r() * 2 - 1, g = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const k = 0.7 + r() * 0.3;
    d.push(V(Math.cos(g) * s * 0.95 * k, u * 0.6 * k, Math.sin(g) * s * 0.8 * k));
  }
  return bao(d);
}

const DUNG: Record<DangTho, (r: R) => THREE.BufferGeometry> = {
  'luc-giac': lucGiac, 'thach-anh': thachAnh, thung, 'tam-luc-giac': tamLucGiac, 'bat-dien': batDien,
  'muoi-hai-mat': muoiHaiMat, 'lap-phuong': lapPhuong, tourmaline, 'bon-phuong': bonPhuong, 'truc-thoi': trucThoi,
  'tam-sinh-ba': tamSinhBa, luoi, 'khoi-nghieng': khoiNghieng, cuoi, khoi,
};

/** Khối đá thô theo dạng; đáy đặt chạm y = −day như các khối khác (khoiDa đọc hộp bao). Bán kính ngang ≤ ~1. */
export function khoiThoTheoDang(dang: DangTho, rand: R): THREE.BufferGeometry {
  const h = (DUNG[dang] ?? khoi)(rand);
  h.computeBoundingBox();
  const b = h.boundingBox!;
  // Thu về khung: bán kính ngang lớn nhất 0,9 (khối dài nằm ngang thì dài 1,8), cao không quá 1,1. Cỡ gần khối thô cũ.
  const rong = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2;
  const cao = b.max.y - b.min.y;
  const k = Math.min(0.9 / Math.max(rong, 1e-3), 1.1 / Math.max(cao, 1e-3), 1.1);
  const c = b.getCenter(new THREE.Vector3());
  h.translate(-c.x, -c.y, -c.z);
  h.scale(k, k, k);
  h.computeVertexNormals();
  h.computeBoundingBox();
  return h;
}
