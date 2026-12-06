// Khả năng của máy: WebGL2, giảm chuyển động, bậc chất lượng, lựa chọn hình 3D/2D. Không import three:
// trang game gọi coWebGL2() trước khi quyết định có tải three hay không.
// Bậc (đợt hiệu ứng 3D, kế hoạch mục 3.1): màn cảm ứng vào Vừa (trần dpr 1,5 ở renderer.ts), kể cả dpr 3 (iPhone):
// bỏ luật "cảm ứng + dpr ≥ 3 → Thấp" của V15. Chỉ máy rõ yếu (≤ 2 nhân hoặc ≤ 2 GB) vào Thấp. Máy bàn: ≤ 4 nhân hoặc
// ≤ 4 GB vào Vừa, còn lại Cao. Không dựa vào hardwareConcurrency ở cảm ứng (Safari iOS báo số nhân bị giới hạn).
// Đoán sai thì bộ đo 2 giây ở renderer.ts tự hạ (tối đa một lần). `?bac=cao|vua|thap` ép bậc. Khoá `ban3d-bac`
// nhớ bậc người chơi chọn hoặc bậc đã tự hạ.
import type { Bac } from '../hop-dong';

const KHOA_BAC = 'ban3d-bac';
const KHOA_HINH = 'ban3d-hinh';

/** Dò WebGL2 (không nhận máy chỉ chạy được bằng phần mềm), rồi trả context ngay. */
export function coWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function giamChuyenDong(): MediaQueryList {
  return matchMedia('(prefers-reduced-motion: reduce)');
}

/** Tầng nhẹ của V14 (giữ cho chỗ cũ còn gọi): nay tương đương bậc dò được khác 'cao'. */
export function laMayNhe(): boolean {
  return doMay() !== 'cao';
}

const docKhoa = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const ghiKhoa = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* không ghi được: bỏ qua */
  }
};
export const laBac = (x: unknown): x is Bac => x === 'cao' || x === 'vua' || x === 'thap';

/** Bậc ép qua URL (?bac=cao|vua|thap), null nếu không có. */
export function bacTuUrl(): Bac | null {
  try {
    const v = new URLSearchParams(location.search).get('bac');
    return laBac(v) ? v : null;
  } catch {
    return null;
  }
}

/** Thông tin máy để xếp bậc (tách khỏi navigator để thử bằng node). */
export type ThongTinMay = {
  /** navigator.hardwareConcurrency; undefined/0 = không rõ. */
  nhan?: number;
  /** navigator.deviceMemory (GB, Chromium); undefined = không rõ (Safari, Firefox). */
  boNho?: number;
  /** (pointer: coarse). */
  camUng: boolean;
  /** devicePixelRatio: không còn dùng để hạ bậc, giữ để ghi nhận. */
  dpr?: number;
};

/** Xếp bậc từ thông tin máy (hàm thuần). */
export function xepBac(m: ThongTinMay): Bac {
  const nhan = m.nhan && m.nhan > 0 ? m.nhan : 8;
  const boNho = m.boNho;
  if (nhan <= 2 || (boNho !== undefined && boNho <= 2)) return 'thap';
  if (m.camUng) return 'vua';
  if (nhan <= 4 || (boNho !== undefined && boNho <= 4)) return 'vua';
  return 'cao';
}

/** Dò máy, không đọc khoá. */
export function doMay(): Bac {
  return xepBac({
    nhan: navigator.hardwareConcurrency,
    boNho: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    camUng: matchMedia('(pointer: coarse)').matches,
    dpr: devicePixelRatio,
  });
}

/** Bậc dùng thật: ?bac= trước, rồi khoá ban3d-bac, không có thì dò máy. */
export function chonBac(): Bac {
  const url = bacTuUrl();
  if (url) return url;
  const k = docBac();
  return k === 'tu-dong' ? doMay() : k;
}

/** Bậc có được tự hạ không: không khi người chơi ép qua URL. */
export function duocTuHa(): boolean {
  return bacTuUrl() === null;
}

export function docBac(): Bac | 'tu-dong' {
  const v = docKhoa(KHOA_BAC);
  return laBac(v) ? v : 'tu-dong';
}

export function ghiBac(b: Bac | 'tu-dong'): void {
  ghiKhoa(KHOA_BAC, b === 'tu-dong' ? null : b);
}

export function docHinh(): '3d' | '2d' {
  return docKhoa(KHOA_HINH) === '2d' ? '2d' : '3d';
}

export function ghiHinh(h: '3d' | '2d'): void {
  ghiKhoa(KHOA_HINH, h);
}

/** Bậc thấp hơn một nấc (Thấp giữ nguyên). */
export const bacDuoi = (b: Bac): Bac => (b === 'cao' ? 'vua' : 'thap');
