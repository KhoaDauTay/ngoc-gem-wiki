// Liên kết giữa bài viết, Kho, Sổ mẫu và Phòng kiểm định (V15, P8): đá chơi được, URL đo thử, URL cầm sẵn
// dụng cụ, URL mở lại một ca theo hạt giống, bảng bài Kiểm định → dụng cụ.
// slugChoiDuoc chạy lúc build (Astro frontmatter): file này kéo theo xuat-du-lieu (astro:content) qua import động,
// nên script phía trình duyệt chỉ import URL từ './lien-ket-url' (file này re-export y hệt).
import type { MaDungCu } from './ban';
import { URL_CA, urlDungCu } from './lien-ket-url';

let choiDuoc: Promise<Set<string>> | null = null;

/** Slug các đá làm đáp án được ở Ca kiểm định (taoDuLieuGame + coTheLamDapAn), nhớ trong module. */
export async function slugChoiDuoc(): Promise<Set<string>> {
  choiDuoc ??= (async () => {
    const [{ taoDuLieuGame }, { coTheLamDapAn }] = await Promise.all([import('./xuat-du-lieu'), import('./kiem-dinh')]);
    const dl = await taoDuLieuGame();
    return new Set(dl.da.filter(coTheLamDapAn).map((d) => d.slug));
  })();
  return choiDuoc;
}

export { urlThu, urlDungCu, urlLamLai, urlCaMoi, URL_CA, URL_SO_MAU, URL_LICH_SU, urlXuong } from './lien-ket-url';

/**
 * Bài loạt Kiểm định → chỗ thử trên bàn. Số bài theo loạt: 1 kính lúp, 2 khúc xạ kế, 3 phân cực (và lưỡng sắc),
 * 4 tỷ trọng, 5 UV, 6 bao thể (kính lúp). Bài 7 và bài mở loạt dẫn tới ca kiểm định.
 */
export const BAI_KIEM_DINH: Record<string, MaDungCu | null> = {
  'kiem-dinh-1-kinh-lup-va-quan-sat': 'kinh-lup',
  'kiem-dinh-2-chiet-suat-khuc-xa-ke': 'khuc-xa-ke',
  'kiem-dinh-3-kinh-phan-cuc-va-luong-sac': 'phan-cuc',
  'kiem-dinh-4-ty-trong': 'chat-long',
  'kiem-dinh-5-quang-pho-va-uv': 'uv',
  'kiem-dinh-6-bao-the': 'kinh-lup',
  'kiem-dinh-7-tong-hop-va-xu-ly': null,
  'kiem-dinh-da-quy': null,
};

/** Link "thử trên bàn" của một bài chủ đề; null nếu bài không thuộc loạt Kiểm định. */
export function lienKetChuDe(slug: string): { href: string; chu: string } | null {
  if (!(slug in BAI_KIEM_DINH)) return null;
  const ma = BAI_KIEM_DINH[slug];
  return ma ? { href: urlDungCu(ma), chu: 'Thử trên bàn thẩm định' } : { href: URL_CA, chu: 'Thử một ca kiểm định' };
}
