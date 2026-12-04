// Khả năng của máy: WebGL2, giảm chuyển động, bậc chất lượng, lựa chọn hình 3D/2D. Không import three:
// trang game gọi coWebGL2() trước khi quyết định có tải three hay không.
// Bậc (V15, P2): Thấp nếu hardwareConcurrency ≤ 4 hoặc deviceMemory ≤ 4 hoặc màn cảm ứng kèm dpr ≥ 3;
// màn cảm ứng còn lại Vừa; máy bàn Cao. `?bac=cao|vua|thap` ép bậc. Khoá `ban3d-bac` nhớ bậc người chơi chọn
// hoặc bậc đã tự hạ (renderer.ts hạ tối đa một lần khi khung trung vị > 22 ms).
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

/** Dò máy, không đọc khoá. */
export function doMay(): Bac {
  const nhan = navigator.hardwareConcurrency || 8;
  const boNho = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const camUng = matchMedia('(pointer: coarse)').matches;
  if (nhan <= 4 || (boNho !== undefined && boNho <= 4) || (camUng && devicePixelRatio >= 3)) return 'thap';
  return camUng ? 'vua' : 'cao';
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
