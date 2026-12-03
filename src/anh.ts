// Thông tin ảnh để trình duyệt chọn bản vừa đủ (srcset) và giữ chỗ trước khi tải (width/height, chống nhảy trang).
// src/anh-kich-thuoc.json do scripts/anh-nho.mjs sinh ra mỗi lần dev/build.
import bang from './anh-kich-thuoc.json';

type Thong = { w: number; h: number; nho: number[] };
const ds = bang as Record<string, Thong>;

export function thongTinAnh(src: string | null | undefined, sizes = '(min-width: 48rem) 42rem, 100vw') {
  if (!src) return {};
  const t = ds[src];
  if (!t) return { src };
  const goc = src.replace(/\.(jpe?g|png)$/i, '');
  const srcset = [...t.nho.map((w) => `${goc}-${w}.webp ${w}w`), `${src} ${t.w}w`].join(', ');
  return { src, srcset, sizes, width: t.w, height: t.h };
}
