// Thông tin ảnh để trình duyệt chọn bản vừa đủ (srcset) và giữ chỗ trước khi tải (width/height, chống nhảy trang).
// src/anh-kich-thuoc.json do scripts/anh-nho.mjs sinh ra mỗi lần dev/build.
import bang from './anh-kich-thuoc.json';

// nho = các bậc có file `<ten>-<bậc>.webp`; rong = bề rộng thật khi khác tên bậc (bản lớn bị khung 1280×1600 giới hạn chiều cao).
type Thong = { w: number; h: number; nho: number[]; rong?: Record<string, number> };
const ds = bang as unknown as Record<string, Thong>;

export function thongTinAnh(src: string | null | undefined, sizes = '(min-width: 48rem) 42rem, 100vw') {
  if (!src) return {};
  const t = ds[src];
  if (!t) return { src };
  const goc = src.replace(/\.(jpe?g|png)$/i, '');
  // Đã có bản WebP ≥ 1280 hoặc đúng bề rộng gốc → bỏ ảnh gốc (JPG cỡ MB) khỏi srcset; `src` vẫn là ảnh gốc cho trình duyệt cũ.
  const duWebp = t.w > 480 && t.nho.some((w) => w >= Math.min(t.w, 1280));
  const srcset = [...t.nho.map((w) => `${goc}-${w}.webp ${t.rong?.[w] ?? w}w`), ...(duWebp ? [] : [`${src} ${t.w}w`])].join(', ');
  return { src, srcset, sizes, width: t.w, height: t.h };
}

/**
 * Ảnh thu nhỏ trên thẻ đá (tấm vuông 5.5rem): chỉ bản 240/480 để HTML gọn, `src` = bản 240.
 * Ảnh chưa có bản 240 (chưa chạy anh-nho, hoặc ảnh gốc ≤ 240px) → undefined, thẻ giữ icon.
 */
export function anhThe(src: string | null | undefined) {
  const t = src ? ds[src] : undefined;
  if (!src || !t?.nho.includes(240)) return undefined;
  const goc = src.replace(/\.(jpe?g|png)$/i, '');
  const srcset = [240, 480].filter((w) => t.nho.includes(w)).map((w) => `${goc}-${w}.webp ${w}w`).join(', ');
  return { src: `${goc}-240.webp`, srcset, sizes: '5.5rem', width: t.w, height: t.h };
}

/** Loại ảnh Thư viện là tấm thiết kế có chữ (infographic): cần phóng để đọc, không cắt. */
const LOAI_INFO = new Set(['the-thong-tin', 'tin-nguong', 'quang-hoc', 'bao-the']);
export const laInfo = (loai: string | null | undefined) => !!loai && LOAI_INFO.has(loai);

/**
 * Dữ liệu cho hộp xem ảnh (HopAnh), gắn lên link a[data-i]:
 * data-srcset = mọi bậc WebP + ảnh gốc làm bậc lớn nhất (chỉ tải khi người đọc phóng vượt bậc 1280),
 * data-w/h = cỡ gốc, data-the = bản 240 cho dải ảnh nhỏ. `r` = tỉ lệ rộng/cao (không gắn lên HTML).
 */
export function duLieuXem(src: string | null | undefined) {
  const t = src ? ds[src] : undefined;
  if (!src || !t) return { r: undefined as number | undefined, data: {} as Record<string, string | number> };
  const goc = src.replace(/\.(jpe?g|png)$/i, '');
  const bac = t.nho.map((w) => [`${goc}-${w}.webp`, t.rong?.[w] ?? w] as const);
  const lonNhat = Math.max(0, ...bac.map(([, w]) => w));
  const srcset = [...bac, ...(lonNhat < t.w ? [[src, t.w] as const] : [])].map(([u, w]) => `${u} ${w}w`).join(', ');
  return {
    r: t.w / t.h,
    data: {
      'data-srcset': srcset,
      'data-w': t.w,
      'data-h': t.h,
      ...(t.nho.includes(240) ? { 'data-the': `${goc}-240.webp` } : {}),
    } as Record<string, string | number>,
  };
}

/** Cỡ gốc của ảnh (undefined khi chưa chạy anh-nho). */
export const coAnh = (src: string | null | undefined) => {
  const t = src ? ds[src] : undefined;
  return t ? { w: t.w, h: t.h } : undefined;
};
