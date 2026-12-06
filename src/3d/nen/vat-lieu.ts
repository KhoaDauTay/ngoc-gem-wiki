// Thư viện vật liệu dùng chung (vàng, crôm, đen anod, thép chải, thuỷ tinh, nhựa sần, cao su, nhung)
// và texture thủ tục sinh bằng code từ hạt giống (fBm → height → normal Sobel → roughness). Không tải ảnh ngoài.
// P4 (V15): dữ liệu điểm ảnh sinh MỘT lần mỗi phiên (cache module); texture GPU tạo theo ngữ cảnh vẽ, dọn trong huyVatLieu.
// v4 (3D-Đ10): ngữ cảnh tạo ở bậc Thấp dùng MeshStandardMaterial cho thép chải, nhung và thuỷ tinh (bỏ anisotropy, sheen,
// transmission). Lớp dùng chép vật liệu lúc dựng (chung.ts taoVatLieuRieng) nên không đổi lớp tại chỗ được: đổi bậc sau
// đó chỉ chỉnh tham số (vật liệu vật lý tạo ở Cao/Vừa xuống Thấp: sheen 0, transmission 0; vật liệu Standard tạo ở Thấp
// lên Cao/Vừa giữ Standard tới lần dựng cảnh sau).
import * as THREE from 'three';
import { hatGiong, type Bac, type NguCanh, type VatLieuChung } from '../hop-dong';

export type LoaiTexture = 'go' | 'nhung' | 'chai' | 'xuoc' | 'san-cam';
export type BoTexture = { map?: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };

/** Vật liệu dùng chung, đủ hơn hợp đồng: thêm crôm và đen anod cho dụng cụ (P3 dùng qua vatLieu(nc)). */
export interface VatLieuDayDu extends VatLieuChung {
  crom: THREE.Material;
  denAnod: THREE.Material;
}

const DEBUG_HIEU_NANG = typeof location !== 'undefined' && /[?&]debug=hieu-nang\b/.test(location.search);

// ---------------------------------------------------------------- sinh dữ liệu (CPU, cache cả phiên)

type DuLieu = { px: number; map?: Uint8Array; normal: Uint8Array; rough: Uint8Array };
const duLieuCache = new Map<string, DuLieu>();
let tongMs = 0;

/** Bảng giá trị ngẫu nhiên trên lưới tuần hoàn fx × fy (để texture lặp không có đường nối). */
function luoi(fx: number, fy: number, r: () => number): Float32Array {
  const a = new Float32Array(fx * fy);
  for (let i = 0; i < a.length; i++) a[i] = r();
  return a;
}

/**
 * fBm value-noise tuần hoàn, kết quả 0–1 (xấp xỉ). fx, fy: số ô lưới ở quãng tám đầu (số nguyên → lặp khít).
 * Mỗi quãng tám nhân đôi tần số, biên độ giảm một nửa.
 */
function fbm(px: number, fx: number, fy: number, quangTam: number, hat: number): Float32Array {
  const out = new Float32Array(px * px);
  const r = hatGiong(hat);
  // Bảng chỉ số và trọng số theo cột/hàng (tính một lần mỗi quãng tám, vòng trong chỉ còn đọc và nội suy).
  const c0 = new Int32Array(px);
  const c1 = new Int32Array(px);
  const wx = new Float32Array(px);
  let bienDo = 0.5;
  let tong = 0;
  for (let o = 0; o < quangTam; o++) {
    const gx = fx << o;
    const gy = fy << o;
    const g = luoi(gx, gy, r);
    const sx = gx / px;
    const sy = gy / px;
    for (let x = 0; x < px; x++) {
      const f = x * sx;
      const x0 = f | 0;
      const t = f - x0;
      c0[x] = x0 % gx;
      c1[x] = (x0 + 1) % gx;
      wx[x] = t * t * (3 - 2 * t);
    }
    for (let y = 0; y < px; y++) {
      const fyv = y * sy;
      const y0 = fyv | 0;
      let ty = fyv - y0;
      ty = ty * ty * (3 - 2 * ty);
      const h0 = (y0 % gy) * gx;
      const h1 = ((y0 + 1) % gy) * gx;
      const hang = y * px;
      for (let x = 0; x < px; x++) {
        const a0 = g[h0 + c0[x]];
        const b0 = g[h1 + c0[x]];
        const t = wx[x];
        const a = a0 + (g[h0 + c1[x]] - a0) * t;
        const b = b0 + (g[h1 + c1[x]] - b0) * t;
        out[hang + x] += (a + (b - a) * ty) * bienDo;
      }
    }
    tong += bienDo;
    bienDo *= 0.5;
  }
  const k = 1 / tong;
  for (let i = 0; i < out.length; i++) out[i] *= k;
  return out;
}

/** Normal map (Sobel, lặp khít) từ bản đồ cao h (0–1). doc: độ dốc. */
function sobel(h: Float32Array, px: number, doc: number): Uint8Array {
  const n = new Uint8Array(px * px * 4);
  const m = px - 1;
  for (let y = 0; y < px; y++) {
    const yt = ((y - 1) & m) * px;
    const yg = y * px;
    const yd = ((y + 1) & m) * px;
    for (let x = 0; x < px; x++) {
      const xt = (x - 1) & m;
      const xp = (x + 1) & m;
      const dx = (h[yt + xp] + 2 * h[yg + xp] + h[yd + xp]) - (h[yt + xt] + 2 * h[yg + xt] + h[yd + xt]);
      const dy = (h[yd + xt] + 2 * h[yd + x] + h[yd + xp]) - (h[yt + xt] + 2 * h[yt + x] + h[yt + xp]);
      let nx = -dx * doc;
      let ny = -dy * doc; // v của texture hướng lên (flipY = false), quy ước OpenGL
      const l = 1 / Math.sqrt(nx * nx + ny * ny + 1); // không dùng Math.hypot: chậm trong V8
      nx *= l; ny *= l;
      const nz = l;
      const i = (yg + x) * 4;
      n[i] = (nx * 0.5 + 0.5) * 255;
      n[i + 1] = (ny * 0.5 + 0.5) * 255;
      n[i + 2] = (nz * 0.5 + 0.5) * 255;
      n[i + 3] = 255;
    }
  }
  return n;
}

/** Roughness (kênh G là kênh three đọc; ghi cả ba kênh cho dễ xem). */
function xam(v: Float32Array, f: (x: number) => number): Uint8Array {
  const o = new Uint8Array(v.length * 4);
  for (let i = 0; i < v.length; i++) {
    const g = Math.max(0, Math.min(255, f(v[i]) * 255));
    o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = g;
    o[i * 4 + 3] = 255;
  }
  return o;
}

/** Vẽ vết xước ngắn, ngẫu nhiên hướng, lên bản đồ cao (lặp khít). */
function xuoc(h: Float32Array, px: number, soVet: number, r: () => number) {
  const m = px - 1;
  for (let k = 0; k < soVet; k++) {
    let x = r() * px;
    let y = r() * px;
    const goc = r() * Math.PI;
    const dai = px * (0.05 + r() * 0.25);
    const sau = 0.25 + r() * 0.5;
    const cx = Math.cos(goc);
    const cy = Math.sin(goc);
    for (let s = 0; s < dai; s++) {
      const i = ((y | 0) & m) * px + ((x | 0) & m);
      h[i] = Math.max(0, h[i] - sau);
      x += cx;
      y += cy;
    }
  }
}

function sinhDuLieu(loai: LoaiTexture, px: number): DuLieu {
  // px phải là luỹ thừa 2 (mipmap, phép & khi lặp).
  px = 1 << Math.round(Math.log2(Math.max(32, Math.min(1024, px))));
  const khoa = `${loai}:${px}`;
  const co = duLieuCache.get(khoa);
  if (co) return co;
  const t0 = performance.now();
  let d: DuLieu;
  switch (loai) {
    case 'go': {
      // Gỗ óc chó: vân chạy theo u, uốn bởi fBm; lỗ mạch nhỏ kéo dài theo vân.
      const uon = fbm(px, 2, 3, 3, 101);
      const mach = fbm(px, 8, 64, 2, 202);
      const h = new Float32Array(px * px);
      const map = new Uint8Array(px * px * 4);
      const A = [0x2a, 0x1a, 0x10];
      const B = [0x5a, 0x3b, 0x24];
      const K = 9; // số vân trên một ô (số nguyên → lặp khít)
      for (let y = 0; y < px; y++) {
        for (let x = 0; x < px; x++) {
          const i = y * px + x;
          const t = (y / px) * K + uon[i] * 2.4;
          const vong = 0.5 + 0.5 * Math.sin(t * Math.PI * 2);
          const s = vong * Math.sqrt(vong) * 0.75 + uon[i] * 0.25;
          const lo = mach[i] < 0.34 ? (0.34 - mach[i]) * 2.2 : 0; // lỗ mạch: chỗ thấp, tối hơn
          h[i] = 0.55 * vong + 0.45 * mach[i] - lo * 0.5;
          const k = Math.max(0, Math.min(1, s - lo * 0.6));
          map[i * 4] = A[0] + (B[0] - A[0]) * k;
          map[i * 4 + 1] = A[1] + (B[1] - A[1]) * k;
          map[i * 4 + 2] = A[2] + (B[2] - A[2]) * k;
          map[i * 4 + 3] = 255;
        }
      }
      d = { px, map, normal: sobel(h, px, 1.6), rough: xam(h, (v) => 0.8 - 0.25 * v) };
      break;
    }
    case 'chai': {
      // Thép chải: vệt mảnh rất dài theo u.
      const h = fbm(px, 1, 64, 2, 303);
      d = { px, normal: sobel(h, px, 0.9), rough: xam(h, (v) => 0.24 + 0.22 * v) };
      break;
    }
    case 'xuoc': {
      // Kim loại bóng có vết xước li ti: nền roughness 0,12, vết 0,3–0,4.
      const h = new Float32Array(px * px).fill(1);
      xuoc(h, px, Math.round(px / 4), hatGiong(404));
      d = { px, normal: sobel(h, px, 0.35), rough: xam(h, (v) => 0.12 + 0.26 * (1 - v)) };
      break;
    }
    case 'san-cam': {
      // Nhựa sần vỏ cam.
      const h = fbm(px, 12, 12, 2, 505);
      d = { px, normal: sobel(h, px, 2.2), rough: xam(h, (v) => 0.5 + 0.12 * v) };
      break;
    }
    case 'nhung': {
      // Nhung, nỉ: sợi nhỏ dày.
      const h = fbm(px, 24, 24, 2, 606);
      d = { px, normal: sobel(h, px, 2.6), rough: xam(h, (v) => 0.88 + 0.12 * v) };
      break;
    }
  }
  const ms = performance.now() - t0;
  tongMs += ms;
  if (DEBUG_HIEU_NANG) console.info(`[vat-lieu] texture ${khoa}: ${ms.toFixed(1)} ms (tổng ${tongMs.toFixed(1)} ms)`);
  duLieuCache.set(khoa, d);
  return d;
}

/** Tổng thời gian đã sinh texture trong phiên (ms), để đo dưới ?debug=hieu-nang. */
export const thoiGianSinhTexture = () => tongMs;

// ---------------------------------------------------------------- texture và vật liệu theo ngữ cảnh vẽ

type BoVatLieu = {
  vl: VatLieuDayDu;
  chung: Set<THREE.Material>;
  texture: Map<string, BoTexture>;
  thuyTinh: Set<THREE.MeshStandardMaterial>;
  nhungVl: THREE.MeshStandardMaterial;
};
const theoNguCanh = new WeakMap<object, BoVatLieu>();
/** Texture dùng chung: donNhom không dispose. */
const textureChung = new WeakSet<THREE.Texture>();
/** Đánh dấu một texture dùng chung cả phiên (donNhom bỏ qua, không dispose). */
export function danhDauTextureChung<T extends THREE.Texture>(t: T): T {
  textureChung.add(t);
  return t;
}

function anisoToiDa(nc: NguCanh): number {
  const max = nc.renderer?.capabilities?.getMaxAnisotropy?.() ?? 1;
  return Math.min(max, nc.bac === 'cao' ? 8 : 4);
}

function taoData(data: Uint8Array, px: number, srgb: boolean, aniso: number): THREE.DataTexture {
  const t = new THREE.DataTexture(data, px, px, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  textureChung.add(t);
  return t;
}

/** Cỡ texture theo bậc: 512 ở Cao, 256 ở Vừa và Thấp. */
export const coTexture = (b: Bac) => (b === 'cao' ? 512 : 256);

function lay(nc: NguCanh): BoVatLieu {
  let b = theoNguCanh.get(nc);
  if (!b) {
    b = taoBo(nc);
    theoNguCanh.set(nc, b);
  }
  return b;
}

/**
 * Texture thủ tục từ hạt giống. Cache theo (nc, loai, px): gọi lại trả cùng đối tượng; dọn trong huyVatLieu
 * (người gọi không dispose). Chỉ 'go' có map màu.
 */
export function taoTextureThuTuc(nc: NguCanh, loai: LoaiTexture, px: number): BoTexture {
  const bo = lay(nc);
  return textureCua(nc, bo, loai, px);
}

function textureCua(nc: NguCanh, bo: BoVatLieu, loai: LoaiTexture, px: number): BoTexture {
  const d = sinhDuLieu(loai, px);
  const khoa = `${loai}:${d.px}`;
  let t = bo.texture.get(khoa);
  if (!t) {
    const a = anisoToiDa(nc);
    t = {
      map: d.map ? taoData(d.map, d.px, true, a) : undefined,
      normalMap: taoData(d.normal, d.px, false, a),
      roughnessMap: taoData(d.rough, d.px, false, a),
    };
    bo.texture.set(khoa, t);
  }
  return t;
}

function taoBo(nc: NguCanh): BoVatLieu {
  const bo = { texture: new Map(), thuyTinh: new Set() } as unknown as BoVatLieu;
  // Texture vật liệu nhỏ: xước và thép chải 256 px; sần vỏ cam và nhung là nhiễu mịn nên 128 px lặp 2 lần là đủ
  // (giữ tổng thời gian sinh dưới ngân sách 30 ms cùng vân gỗ 512 px).
  const xuocT = textureCua(nc, bo, 'xuoc', 256);
  const chaiT = textureCua(nc, bo, 'chai', 256);
  const camT = textureCua(nc, bo, 'san-cam', 128);
  const nhungT = textureCua(nc, bo, 'nhung', 128);
  for (const t of [camT, nhungT]) {
    t.normalMap.repeat.set(2, 2);
    t.roughnessMap.repeat.set(2, 2);
  }
  const thap = nc.bac === 'thap';

  // Vàng 18K. Giữ MeshStandardMaterial có emissive: hoạt cảnh từ chối (tu-choi.ts) nháy kim.emissiveIntensity.
  const kim = new THREE.MeshStandardMaterial({
    color: '#e8b86a', metalness: 1, roughness: 1, roughnessMap: xuocT.roughnessMap,
    emissive: '#ffd38a', emissiveIntensity: 0,
  });
  const vangHong = new THREE.MeshStandardMaterial({ color: '#e3a87a', metalness: 1, roughness: 1, roughnessMap: xuocT.roughnessMap });
  const crom = new THREE.MeshStandardMaterial({ color: '#e6eaee', metalness: 1, roughness: 0.08 });
  const denAnod = new THREE.MeshStandardMaterial({ color: '#1c1e22', metalness: 0.55, roughness: 0.36 });
  const thep = new THREE.MeshStandardMaterial({ color: '#2e3339', metalness: 0.7, roughness: 0.4 });
  const thepSang = thap
    ? new THREE.MeshStandardMaterial({ color: '#b6bbc1', metalness: 1, roughness: 1, roughnessMap: chaiT.roughnessMap })
    : new THREE.MeshPhysicalMaterial({
      color: '#b6bbc1', metalness: 1, roughness: 1, roughnessMap: chaiT.roughnessMap,
      normalMap: chaiT.normalMap, normalScale: new THREE.Vector2(0.15, 0.15), anisotropy: 0.7,
    });
  const nhuaDen = new THREE.MeshStandardMaterial({
    color: '#141518', roughness: 1, roughnessMap: camT.roughnessMap, normalMap: camT.normalMap, normalScale: new THREE.Vector2(0.3, 0.3),
  });
  const caoSu = new THREE.MeshStandardMaterial({ color: '#0e0f11', roughness: 0.9 });
  const nhung: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial = thap
    ? new THREE.MeshStandardMaterial({
      color: '#1e1b22', roughness: 1, roughnessMap: nhungT.roughnessMap,
      normalMap: nhungT.normalMap, normalScale: new THREE.Vector2(0.4, 0.4),
    })
    : new THREE.MeshPhysicalMaterial({
      color: '#1e1b22', roughness: 1, roughnessMap: nhungT.roughnessMap,
      normalMap: nhungT.normalMap, normalScale: new THREE.Vector2(0.4, 0.4),
      sheen: 1, sheenColor: new THREE.Color('#5a5262'), sheenRoughness: 0.45,
    });
  const chung = new Set<THREE.Material>([kim, vangHong, crom, denAnod, thep, thepSang, nhuaDen, caoSu, nhung]);
  const thuyTinhCache = new Map<number, THREE.MeshStandardMaterial>();
  const vl: VatLieuDayDu = {
    kim, vangHong, crom, denAnod, thep, thepSang, nhuaDen, caoSu, nhung,
    thuyTinh(doDay: number) {
      let v = thuyTinhCache.get(doDay);
      if (!v) {
        // Thuỷ tinh thật: transmission + thickness, không đặt transparent (để sắp thứ tự như vật đục). Ngữ cảnh Thấp:
        // Standard trong mờ (cùng tham số apBacThuyTinh đặt cho bản vật lý ở Thấp).
        v = thap
          ? new THREE.MeshStandardMaterial({ color: '#f4fbff', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false })
          : new THREE.MeshPhysicalMaterial({ color: '#f4fbff', roughness: 0.03, metalness: 0, transmission: 1, thickness: doDay, ior: 1.5 });
        apBacThuyTinh(v, nc.bac);
        thuyTinhCache.set(doDay, v);
        chung.add(v);
        bo.thuyTinh.add(v);
      }
      return v;
    },
  };
  bo.vl = vl;
  bo.chung = chung;
  bo.nhungVl = nhung;
  return bo;
}

/** Bậc Thấp: thuỷ tinh không transmission (rẻ), thay bằng độ mờ. Bản Standard (tạo ở Thấp) giữ nguyên. */
function apBacThuyTinh(vl: THREE.MeshStandardMaterial, b: Bac) {
  const v = vl as THREE.MeshPhysicalMaterial;
  if (!v.isMeshPhysicalMaterial) return;
  const thap = b === 'thap';
  if (thap === v.transparent) return;
  v.transmission = thap ? 0 : 1;
  v.transparent = thap;
  v.opacity = thap ? 0.28 : 1;
  v.depthWrite = !thap;
  v.needsUpdate = true;
}

/** Vật liệu dùng chung của một ngữ cảnh vẽ (tạo một lần, cache theo nc). */
export function vatLieu(nc: NguCanh): VatLieuDayDu {
  return lay(nc).vl;
}

/** Đổi bậc tại chỗ (P5 gọi trong datBac): thuỷ tinh và sheen của nhung. Texture giữ nguyên cỡ. */
export function doiBacVatLieu(nc: NguCanh, b: Bac): void {
  const bo = theoNguCanh.get(nc);
  if (!bo) return;
  for (const v of bo.thuyTinh) apBacThuyTinh(v, b);
  const n = bo.nhungVl as THREE.MeshPhysicalMaterial;
  if (n.isMeshPhysicalMaterial) n.sheen = b === 'thap' ? 0 : 1;
  const t = bo.vl.thepSang as THREE.MeshPhysicalMaterial;
  if (t.isMeshPhysicalMaterial) t.anisotropy = b === 'thap' ? 0 : 0.7;
}

/** Tập vật liệu dùng chung (donNhom không dispose chúng). */
export function vatLieuChungCua(nc: NguCanh): Set<THREE.Material> {
  return lay(nc).chung;
}

/** Dispose mọi vật liệu và texture dùng chung của nc (gọi khi huỷ cảnh). Dữ liệu điểm ảnh vẫn giữ cho lần mở sau. */
export function huyVatLieu(nc: NguCanh): void {
  const b = theoNguCanh.get(nc);
  if (!b) return;
  for (const v of b.chung) v.dispose();
  for (const t of b.texture.values()) {
    t.map?.dispose();
    t.normalMap.dispose();
    t.roughnessMap.dispose();
  }
  theoNguCanh.delete(nc);
}

const KHOA_TEXTURE = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap', 'bumpMap'] as const;

/** Dọn một nhóm: dispose geometry và vật liệu riêng (kể cả texture riêng), giữ vật liệu và texture dùng chung, rồi gỡ con. */
export function donNhom(g: THREE.Object3D, giu: Set<THREE.Material> = new Set()) {
  g.traverse((o) => {
    if (o === g) return;
    const m = o as THREE.Mesh;
    if (!(o as THREE.Sprite).isSprite) m.geometry?.dispose(); // Sprite dùng chung một geometry của three
    const ds = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
    for (const v of ds) {
      if (giu.has(v)) continue;
      const vv = v as unknown as Record<string, THREE.Texture | null | undefined>;
      for (const k of KHOA_TEXTURE) {
        const t = vv[k];
        if (t && (t as THREE.Texture).isTexture && !textureChung.has(t)) t.dispose();
      }
      v.dispose();
    }
  });
  g.clear();
}

/** Vân của tấm phân cực: các vạch song song + mũi tên chỉ phương dao động (để thấy hai tấm bắt chéo). */
export function vanPhanCuc(): THREE.CanvasTexture {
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
