// Chữ vẽ lên canvas để làm texture trong cảnh 3D (nhãn giấy trên lọ chất lỏng, chữ trên công tắc…).
// P4 (V15): dùng font tự host của site (Be Vietnam Pro 600, Literata 500; tên họ font đọc từ biến CSS mà Fonts API
// của Astro sinh ra, vì tên thật có hậu tố băm). Vẽ ngay bằng font dự phòng ở độ phân giải 2×; khi
// document.fonts.load xong thì vẽ lại và đặt needsUpdate. Đủ dấu tiếng Việt (ữ ặ ễ ỹ ở Ộ Ữ): canvas cao 96 đơn vị,
// chữ đặt giữa theo đo thực tế (actualBoundingBox) nên dấu chồng không bị cắt.
// v4 (3D-Đ9): veAtlasChu vẽ nhiều nhãn vào một canvas (xếp kệ bằng xepAtlas, hàm thuần có test) để lớp gọi dùng
// một texture, một vật liệu và gộp các nhãn thành một mesh (chung.ts nhanAtlas): mỗi nhãn bớt một draw call.
import * as THREE from 'three';

export type TuyChonChu = {
  font: 'literata' | 'be-vietnam';
  co: number;          // cỡ chữ theo đơn vị canvas logic (canvas cao 96)
  mau: string;
  nen?: string;        // nền nhãn bo góc; không có = nền trong suốt
  rong: number;        // bề rộng logic; tỉ lệ ảnh rong:96 giữ như V14
  /** Gọi sau khi vẽ lại bằng font thật (để lớp gọi yêu cầu vẽ một khung). */
  khiVeLai?: () => void;
};

const CAO = 96;
const TI_LE = 2; // vẽ 2× cho chữ sắc khi máy quay đến gần

const BIEN_CSS = { 'be-vietnam': '--font-be-vietnam-pro', literata: '--font-literata' } as const;
const DU_PHONG = { 'be-vietnam': 'system-ui, sans-serif', literata: 'Georgia, serif' } as const;
const DAM = { 'be-vietnam': 600, literata: 500 } as const;

const hoFont = new Map<string, string>();
/** Chuỗi font-family của font site (đọc biến CSS một lần), dự phòng nếu không có. */
function hoCua(f: TuyChonChu['font']): string {
  let h = hoFont.get(f);
  if (h) return h;
  let v = '';
  try {
    v = getComputedStyle(document.documentElement).getPropertyValue(BIEN_CSS[f]).trim();
  } catch { /* không có DOM */ }
  h = v || DU_PHONG[f];
  hoFont.set(f, h);
  return h;
}

/** Vẽ một nhãn vào ô (ox, oy) đơn vị logic của canvas (ô rộng o.rong, cao CAO). */
function ve(c: HTMLCanvasElement, chu: string, o: TuyChonChu, font: string, ox = 0, oy = 0) {
  const g = c.getContext('2d')!;
  g.setTransform(TI_LE, 0, 0, TI_LE, ox * TI_LE, oy * TI_LE);
  g.clearRect(0, 0, o.rong, CAO);
  if (o.nen) {
    g.fillStyle = o.nen;
    g.beginPath();
    g.roundRect(8, 8, o.rong - 16, CAO - 16, 14);
    g.fill();
  }
  let co = o.co;
  const rongToiDa = o.rong - (o.nen ? 36 : 12);
  g.font = `${DAM[o.font]} ${co}px ${font}`;
  const w = g.measureText(chu).width;
  if (w > rongToiDa) {
    co = Math.max(12, Math.floor((co * rongToiDa) / w));
    g.font = `${DAM[o.font]} ${co}px ${font}`;
  }
  g.fillStyle = o.mau;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // Căn giữa theo hộp chữ đo được (gồm cả dấu), thay vì baseline 'middle' dễ lệch với chữ có dấu chồng.
  const m = g.measureText(chu);
  const tren = m.actualBoundingBoxAscent || co * 0.75;
  const duoi = m.actualBoundingBoxDescent || co * 0.2;
  const y = CAO / 2 + (tren - duoi) / 2;
  g.fillText(chu, o.rong / 2, y);
}

/** Vẽ một nhãn chữ: nền bo góc (nếu có), chữ giữa (tự thu cỡ nếu dài quá). */
export function veChu(chu: string, o: TuyChonChu): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = Math.round(o.rong * TI_LE);
  c.height = CAO * TI_LE;
  const ho = hoCua(o.font);
  const moTaFont = `${DAM[o.font]} ${o.co}px ${ho}`;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  let daCo = false;
  try {
    daCo = !!fonts && fonts.check(moTaFont, chu);
  } catch { /* trình duyệt cũ */ }
  // Vẽ ngay (font thật nếu đã nạp, không thì font dự phòng trong chính chuỗi font-family).
  ve(c, chu, o, ho);
  if (!daCo && fonts?.load) {
    fonts.load(moTaFont, chu).then(
      (ds) => {
        if (!ds.length) return; // không nạp được: giữ bản dự phòng
        ve(c, chu, o, ho);
        t.needsUpdate = true;
        o.khiVeLai?.();
      },
      () => { /* giữ bản dự phòng */ },
    );
  }
  return t;
}

// ---------------------------------------------------------------- atlas nhãn (3D-Đ9)

/** Ô của một nhãn trong atlas, đơn vị logic (x, y tính từ góc trên trái). */
export type OAtlas = { x: number; y: number; rong: number; cao: number };

/**
 * Xếp kệ: các ô (rong × cao) theo thứ tự vào hàng rộng tối đa `rongAtlas`, cách nhau `le` (cả với mép). Ô rộng hơn
 * atlas thì đứng riêng một hàng (atlas nới theo). Trả vị trí từng ô và cỡ atlas. Hàm thuần: không DOM, không three.
 */
export function xepAtlas(ds: readonly { rong: number; cao: number }[], rongAtlas = 512, le = 2): { o: OAtlas[]; rong: number; cao: number } {
  const o: OAtlas[] = [];
  let x = le, y = le, caoHang = 0, rong = rongAtlas;
  for (const d of ds) {
    const w = Math.max(1, Math.ceil(Number.isFinite(d.rong) ? d.rong : 1));
    const h = Math.max(1, Math.ceil(Number.isFinite(d.cao) ? d.cao : 1));
    if (x > le && x + w + le > rongAtlas) { y += caoHang + le; x = le; caoHang = 0; }
    o.push({ x, y, rong: w, cao: h });
    rong = Math.max(rong, x + w + le);
    x += w + le;
    caoHang = Math.max(caoHang, h);
  }
  return { o, rong, cao: y + caoHang + le };
}

export type AtlasChu = {
  tex: THREE.CanvasTexture;
  /** Toạ độ uv của từng nhãn (cùng thứ tự đầu vào; v theo quy ước three, flipY mặc định). */
  uv: { u0: number; v0: number; u1: number; v1: number }[];
};

/**
 * Vẽ nhiều nhãn vào một canvas (mỗi nhãn một ô rong × 96 như veChu). Font thật nạp xong thì vẽ lại cả atlas, đặt
 * needsUpdate và gọi khiVeLai (một lần cho cả atlas).
 */
export function veAtlasChu(ds: readonly { chu: string; o: TuyChonChu }[], khiVeLai?: () => void): AtlasChu {
  const xep = xepAtlas(ds.map((d) => ({ rong: d.o.rong, cao: CAO })));
  const c = document.createElement('canvas');
  c.width = Math.round(xep.rong * TI_LE);
  c.height = Math.round(xep.cao * TI_LE);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const veHet = () => ds.forEach((d, i) => ve(c, d.chu, d.o, hoCua(d.o.font), xep.o[i].x, xep.o[i].y));
  veHet();
  const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
  const can = ds.filter((d) => {
    try { return !!fonts && !fonts.check(`${DAM[d.o.font]} ${d.o.co}px ${hoCua(d.o.font)}`, d.chu); } catch { return false; }
  });
  if (can.length && fonts?.load) {
    Promise.all(can.map((d) => fonts.load(`${DAM[d.o.font]} ${d.o.co}px ${hoCua(d.o.font)}`, d.chu))).then(
      (kq) => {
        if (!kq.some((x) => x.length)) return;
        veHet();
        t.needsUpdate = true;
        khiVeLai?.();
      },
      () => { /* giữ bản dự phòng */ },
    );
  }
  const uv = xep.o.map((o) => ({
    u0: o.x / xep.rong, u1: (o.x + o.rong) / xep.rong,
    // flipY: hàng trên cùng của canvas ở v = 1.
    v0: 1 - (o.y + o.cao) / xep.cao, v1: 1 - o.y / xep.cao,
  }));
  return { tex: t, uv };
}
