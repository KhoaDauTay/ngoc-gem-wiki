// Chữ vẽ lên canvas để làm texture trong cảnh 3D (nhãn giấy trên lọ chất lỏng, chữ trên công tắc…).
// P4 (V15): dùng font tự host của site (Be Vietnam Pro 600, Literata 500; tên họ font đọc từ biến CSS mà Fonts API
// của Astro sinh ra, vì tên thật có hậu tố băm). Vẽ ngay bằng font dự phòng ở độ phân giải 2×; khi
// document.fonts.load xong thì vẽ lại và đặt needsUpdate. Đủ dấu tiếng Việt (ữ ặ ễ ỹ ở Ộ Ữ): canvas cao 96 đơn vị,
// chữ đặt giữa theo đo thực tế (actualBoundingBox) nên dấu chồng không bị cắt.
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

function ve(c: HTMLCanvasElement, chu: string, o: TuyChonChu, font: string) {
  const g = c.getContext('2d')!;
  g.setTransform(TI_LE, 0, 0, TI_LE, 0, 0);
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
