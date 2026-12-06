// Hình khối viên đá, dùng chung cho bàn thẩm định và Kho: giác brilliant, giác bậc (bao lồi, mỗi mặt một giác
// phẳng), khối thô có hạt giống, cabochon, ngọc trai, cụm tinh thể. V15: Kho dùng cùng giác brilliant/bậc với bàn
// (trước là khối tiện tròn 16 cạnh, pháp tuyến mượt nên giác nhoè), để điểm loé và khúc xạ có mặt giác thật.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries as mergeGeometriesCoChiSo } from 'three/addons/utils/BufferGeometryUtils.js';
import type { KhoiDa, ThongSoDa } from '../hop-dong';
import { khoiThoTheoDang } from './hinh-tho.ts';
import { cumTinhThe } from './da-me.ts';
import { DANG_THO, type DangTho } from './dang-tho.ts';

// ---------- Khối đá mài giác (bao lồi của các đỉnh, mỗi mặt là một giác phẳng) ----------
export const vong = (n: number, r: number, y: number, lech = 0, sx = 1, sz = 1) =>
  Array.from({ length: n }, (_, i) => {
    const g = lech + (i / n) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(g) * r * sx, y, Math.sin(g) * r * sz);
  });

/**
 * Tỉ lệ brilliant tròn (đợt hiệu ứng 3D, mục 3.2): mặt bàn 57% (đo qua góc), vương miện 34,5°, đáy 40,8°, gờ 3%,
 * giác sao dài 50%, giác gờ dưới dài 77%. Bán kính gờ 1 (mũi nhíp, khay, đĩa phân cực tính theo bán kính 1).
 */
export const TI_LE_BRILLIANT = { ban: 0.57, vuongMien: 34.5, day: 40.8, go: 0.03, sao: 0.5, goDuoi: 0.77 } as const;

/**
 * Giác tròn brilliant 57 giác tường minh: 1 mặt bàn, 8 giác sao, 8 giác bezel (hình diều), 16 giác gờ trên,
 * 8 giác đáy chính (hình diều), 16 giác gờ dưới; không có culet. Gờ là dải 16 mặt đứng (không tính vào 57).
 * Mỗi đỉnh đặt đúng trên mặt phẳng giác của nó (bezel, đáy chính) nên bao lồi cho ra đúng các giác trên.
 * Mốc: gờ ở y = ±0,03, mặt bàn y ≈ 0,326, chóp đáy y ≈ −0,893 (khoiDa đọc từ hộp bao, nơi dùng đọc dinh/day).
 */
export function giacBrilliant(sx = 1, sz = 1) {
  const T = TI_LE_BRILLIANT;
  const tanC = Math.tan((T.vuongMien * Math.PI) / 180);
  const tanP = Math.tan((T.day * Math.PI) / 180);
  const g = T.go;
  const c225 = Math.cos(Math.PI / 8);
  const diem = (r: number, goc: number, y: number) => new THREE.Vector3(Math.cos(goc) * r * sx, y, Math.sin(goc) * r * sz);
  const d: THREE.Vector3[] = [];
  const yBan = g + (1 - T.ban) * tanC;
  // Đỉnh giác sao: giữa mép mặt bàn và gờ theo hướng lệch 22,5°, nằm trên hai mặt bezel kề nhau.
  const rMepBan = T.ban * c225;
  const rSao = rMepBan + T.sao * (1 - rMepBan);
  const ySao = g + (1 - rSao * c225) * tanC;
  // Đỉnh giác gờ dưới: còn (1 − 77%) bán kính tới chóp, nằm trên hai mặt đáy chính kề nhau.
  const rDuoi = 1 - T.goDuoi;
  const yDuoi = -g - (1 - rDuoi * c225) * tanP;
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const b = a + Math.PI / 8;
    d.push(diem(T.ban, a, yBan)); // góc mặt bàn (đỉnh trên của bezel)
    d.push(diem(rSao, b, ySao)); // đỉnh giác sao
    d.push(diem(1, a, g), diem(1, b, g)); // gờ trên: điểm chính (đáy bezel) và điểm giữa
    d.push(diem(1, a, -g), diem(1, b, -g)); // gờ dưới
    d.push(diem(rDuoi, b, yDuoi)); // đỉnh giác gờ dưới
  }
  d.push(new THREE.Vector3(0, -g - tanP, 0)); // chóp đáy (không mài culet)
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

/** Cabochon: vòm Lathe, gờ đứng thấp, đáy phẳng kín (xoay 360° không lộ lỗ). Cao 0,55, đáy ở y = 0 (giữ mốc V14). */
export const CAB = { cao: 0.55, go: 0.04, soMat: 64, soBac: 20 } as const;

/**
 * 3D-Đ8: độ dày cabochon theo bán kính cục bộ r (0 tâm, 1 mép gờ), từ mặt cắt vòm elip của CAB:
 * t(r) = go + (cao − go)·sqrt(max(1 − r², 0)). Hàm thuần (không dùng three); r ngoài [0, 1] hay không hữu hạn vẫn ra số.
 * Shader của vat-lieu-da.ts (khuc-xa-gia.ts GLSL_BAN_TRONG) tính đúng công thức này.
 */
export function doDayCab(r: number, cao: number = CAB.cao, go: number = CAB.go): number {
  const x = Number.isFinite(r) ? r : 1;
  return go + (cao - go) * Math.sqrt(Math.max(1 - x * x, 0));
}
export function cabochon(sz = 1) {
  const { cao, go, soMat, soBac } = CAB;
  // Mặt cắt vòm: góc phần tư elip từ mép gờ (1, go) lên đỉnh (0, cao); Lathe cần điểm từ dưới lên.
  const p = Array.from({ length: soBac + 1 }, (_, i) => {
    const a = (i / soBac) * (Math.PI / 2);
    return new THREE.Vector2(Math.max(Math.cos(a), 0), go + (cao - go) * Math.sin(a));
  });
  p[soBac].x = 0;
  const vom = new THREE.LatheGeometry(p, soMat);
  const dai = new THREE.CylinderGeometry(1, 1, go, soMat, 1, true);
  dai.translate(0, go / 2, 0);
  const day = new THREE.CircleGeometry(1, soMat);
  day.rotateX(Math.PI / 2); // mặt +z → −y: đáy quay xuống
  // Ba phần cùng số cạnh, cùng góc đỉnh (Lathe, Cylinder theo sin/cos; Circle theo cos/sin; cùng tập bội 2π/64): không hở mép.
  const gop: THREE.BufferGeometry | null = mergeGeometriesCoChiSo([vom, dai, day]);
  dai.dispose(); day.dispose();
  const kq = gop ?? vom; // không gộp được (không xảy ra với ba khối cùng thuộc tính): còn vòm
  if (gop) vom.dispose();
  if (sz !== 1) kq.scale(1, 1, sz);
  return kq;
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
  if (MAI_TRON.has(kieu)) return { hinh: cabochon(kieu === 'cabochon' || kieu === 'cabochon-van' ? 0.8 : 1), mai: true };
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

/** KhoiDa kèm đá mẹ (3D-Đ11: cụm tinh thể của Kho). daMe dùng chung toạ độ với hinh (gắn làm con của mesh đá). */
export type KhoiDaCum = KhoiDa & { daMe?: THREE.BufferGeometry };

/**
 * Khối đá của bàn thẩm định (như datMauVat V14): thô, brilliant, bậc, hoặc khối theo kiểu cắt; kèm đỉnh và đáy.
 * o.cum (Kho, 3D-Đ11): kiểu `tinh-the` không thô thì dựng cụm 3–6 tinh thể theo dạng thô của loài (ts.dangTho) cắm
 * vào đá mẹ; hinh là các tinh thể (vật liệu đá), daMe là khối đá mẹ (vật liệu riêng, da-me.ts).
 */
export function khoiDa(ts: ThongSoDa, rand: () => number, o: { cum?: boolean } = {}): KhoiDaCum {
  let hinh: THREE.BufferGeometry;
  let mai = false;
  if (o.cum && !ts.tho && ts.kieu === 'tinh-the') {
    const c = cumTinhThe(ts.dangTho, rand);
    // Hộp bao gồm cả đá mẹ: đỉnh, đáy dùng để đặt khối lên sân khấu.
    const daMe = c.daMe;
    hinh = c.tinhThe;
    hinh.computeBoundingBox();
    daMe.computeBoundingBox();
    const b = hinh.boundingBox!.clone().union(daMe.boundingBox!);
    return { hinh, mai: false, daMe, dinh: b.max.y, day: -b.min.y };
  }
  if (ts.tho) {
    hinh = ts.dangTho && (DANG_THO as readonly string[]).includes(ts.dangTho)
      ? khoiThoTheoDang(ts.dangTho as DangTho, rand)
      : khoiTho(rand);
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
