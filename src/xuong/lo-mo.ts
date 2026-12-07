// K3 (co-che-moi.md mục 7): một lọ chất lỏng nặng cho cả lô đá của một mỏ Việt Nam. Luật dùng chung cho link ở trang
// mỏ (src/pages/mo/[slug].astro) và chế độ lô của chất lỏng nặng Xưởng (src/xuong/dung-cu/chat-long.ts).
// Thuần: không DOM, không three. Thành viên lô lấy lúc build từ trường `mo` của bài đá (luật NC-4: chỉ đá bài ghi
// mỏ đó, vd. Lục Yên không có garnet), không nhận danh sách đá từ URL.
import type { DaGame } from '../game/kiem-dinh.ts';
import { urlXuong } from '../game/lien-ket-url.ts';

/** Lô cần ít nhất chừng này đá có tỷ trọng bài ghi; ít hơn thì "So với…" (hai đá) đã đủ. */
export const LO_TOI_THIEU = 3;

/** Một lô: mỏ và các đá (slug) bài ghi khai thác ở đó, có tỷ trọng; thứ tự theo dữ liệu game. */
export type LoMo = { slug: string; ten: string; da: string[] };

type DaLo = Pick<DaGame, 'slug' | 'mo' | 'thongSo'>;

/** Slug đá của mỏ `moSlug`: bài đá ghi mỏ này trong `mo` và có tỷ trọng (không có thì lọ không nói được gì). */
export function daCuaLo(ds: readonly DaLo[], moSlug: string): string[] {
  return ds.filter((d) => (d.mo ?? []).includes(moSlug) && d.thongSo.tyTrong).map((d) => d.slug);
}

/** Mỏ có lô dùng được (≥ LO_TOI_THIEU đá). `mo`: danh sách mỏ của dữ liệu game (taoDuLieuGame().mo). */
export function cacLoMo(dl: { da: readonly DaLo[]; mo?: unknown }): LoMo[] {
  const mo = Array.isArray(dl.mo) ? (dl.mo as { slug: string; ten: string }[]) : [];
  return mo
    .map((m) => ({ slug: m.slug, ten: m.ten, da: daCuaLo(dl.da, m.slug) }))
    .filter((l) => l.da.length >= LO_TOI_THIEU);
}

/** Chất lỏng nặng Xưởng ở chế độ lô của mỏ này. */
export const urlLoMo = (moSlug: string) => `${urlXuong('chat-long')}?mo=${encodeURIComponent(moSlug)}`;

/** Đọc ?mo= và tìm lô trong danh sách trang đưa sẵn; mỏ lạ hay lô không đủ đá thì null (chế độ thường). */
export function chonLo(q: URLSearchParams, ds: readonly LoMo[] | null | undefined): LoMo | null {
  const s = q.get('mo');
  return (s && ds?.find((l) => l.slug === s && l.da.length >= LO_TOI_THIEU)) || null;
}
