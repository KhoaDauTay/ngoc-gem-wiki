// Bản bổ sung cho Xưởng (v5 PD-2): kính lúp, kính hiển vi và bàn phân loại nạp bản gọn du-lieu-ban.json
// rồi thêm phần bản gọn bỏ, thay cho du-lieu.json đầy đủ. Điểm cuối /phong-kiem-dinh/du-lieu-bao-the.json (bàn
// phân loại) và /phong-kiem-dinh/du-lieu-bao-the-goc.json (v6 #16: chỉ baoTheGoc, cho kính lúp, kính hiển vi).
// Hàm thuần, không import three hay astro:content (test node chạy trên du-lieu.json của bản build).
import type { DaGame, DuLieuGame } from '../game/kiem-dinh.ts';

type MucDeNham = DaGame['deNham'][number];

export type BoSungXuong = {
  /** slug → kiemDinh.baoTheGoc (nguyên văn, chưa che tên). Chỉ đá có ít nhất một câu khác bản đã che. */
  baoTheGoc: Record<string, string[]>;
  /**
   * slug → các mục deNham bản gọn bỏ (không khớp trang đá nào), kèm vị trí trong deNham đầy đủ.
   * Bàn phân loại cần đủ mục (khay mô phỏng) và đúng vị trí (id biến thể 'deNham:<i>' đếm trên bản đầy đủ).
   */
  deNham: Record<string, { i: number; ten: string; cachPhanBiet?: string }[]>;
};

/** Phần bao thể của bản bổ sung (~3 KB): kính lúp, kính hiển vi chỉ cần chữ chưa che tên. */
export type BaoTheGocXuong = Pick<BoSungXuong, 'baoTheGoc'>;

/** Dựng bản chỉ có baoTheGoc (lúc build), cùng nội dung với taoBoSung(dl).baoTheGoc. */
export function taoBaoTheGoc(dl: Pick<DuLieuGame, 'da'>): BaoTheGocXuong {
  return { baoTheGoc: taoBoSung(dl).baoTheGoc };
}

/** Dựng bản bổ sung từ dữ liệu game đầy đủ (lúc build). */
export function taoBoSung(dl: Pick<DuLieuGame, 'da'>): BoSungXuong {
  const baoTheGoc: BoSungXuong['baoTheGoc'] = {};
  const deNham: BoSungXuong['deNham'] = {};
  for (const d of dl.da) {
    const kd = d.kiemDinh;
    if (kd?.baoTheGoc?.length && kd.baoTheGoc.some((s, i) => s !== kd.baoThe[i])) baoTheGoc[d.slug] = kd.baoTheGoc;
    const bo = d.deNham.flatMap((n, i) => (n.daKhop.length ? [] : [{ i, ten: n.ten, ...(n.cachPhanBiet ? { cachPhanBiet: n.cachPhanBiet } : {}) }]));
    if (bo.length) deNham[d.slug] = bo;
  }
  return { baoTheGoc, deNham };
}

/** Ghép bản bổ sung vào một đá của bản gọn: thêm baoTheGoc, chèn lại mục deNham đúng vị trí. */
export function ghepBoSung(d: DaGame, bs: BoSungXuong): DaGame {
  const goc = bs.baoTheGoc[d.slug];
  const them = bs.deNham[d.slug];
  if (!goc && !them) return d;
  let deNham = d.deNham;
  if (them) {
    deNham = [];
    const conLai = [...d.deNham];
    const theoViTri = new Map(them.map((m) => [m.i, m]));
    for (let i = 0; i < d.deNham.length + them.length; i++) {
      const m = theoViTri.get(i);
      if (m) deNham.push({ ten: m.ten, ...(m.cachPhanBiet ? { cachPhanBiet: m.cachPhanBiet } : {}), daKhop: [] } satisfies MucDeNham);
      else if (conLai.length) deNham.push(conLai.shift()!);
    }
  }
  return {
    ...d,
    deNham,
    ...(goc && d.kiemDinh ? { kiemDinh: { ...d.kiemDinh, baoTheGoc: goc } } : {}),
  };
}
