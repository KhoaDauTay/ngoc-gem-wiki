// Nạp dữ liệu và module dụng cụ của Xưởng (docs/lab/xuong-hop-dong.md).
// Không import three.js; dụng cụ nào cần 3D thì tự import() lười bên trong gan().
import type { DaGame, DuLieuGame } from '../game/kiem-dinh.ts';
import type { DungCuXuong, DuLieuXuong, MaXuong } from './hop-dong.ts';
import { ghepBoSung, type BaoTheGocXuong, type BoSungXuong } from './bo-sung.ts';

/**
 * 'gon' (mặc định) = du-lieu-ban.json, bản bàn thẩm định dùng (~280 KB): đủ thongSo, kiemDinh, quangTinh, nguonGoc,
 * deNham có daKhop, dungCu. Chữ trích đã che tên đá. 'day-du' = du-lieu.json (~520 KB): thêm baoTheGoc (chưa che tên),
 * xuLy, mo, noiXuatHien, mọi mục deNham. Trang Xưởng không dùng 'day-du' (v5 PD-2): cần chữ chưa che tên hay đủ deNham
 * thì dùng napBoSung() / napDuLieuBoSung().
 */
export type KieuDuLieu = 'gon' | 'day-du';

const URL_DU_LIEU: Record<KieuDuLieu, string> = {
  // Trùng urlDuLieu('ban') của cat-du-lieu.ts; không import file đó để khỏi kéo cau-hoi.ts vào bundle.
  gon: '/phong-kiem-dinh/du-lieu-ban.json',
  'day-du': '/phong-kiem-dinh/du-lieu.json',
};

const boNho = new Map<KieuDuLieu, Promise<DuLieuXuong>>();

/** Tải dữ liệu một lần mỗi trang (cache theo kiểu). Lỗi mạng thì xoá cache để lần gọi sau thử lại. */
export function napDuLieu(kieu: KieuDuLieu = 'gon'): Promise<DuLieuXuong> {
  let p = boNho.get(kieu);
  if (!p) {
    p = fetch(URL_DU_LIEU[kieu])
      .then((r) => {
        if (!r.ok) throw new Error(`Không tải được dữ liệu Xưởng (${r.status})`);
        return r.json() as Promise<DuLieuGame>;
      })
      .then((dl) => ({
        phienBan: dl.phienBan,
        taoLuc: dl.taoLuc,
        dungCu: dl.dungCu,
        da: dl.da,
        theoSlug: new Map(dl.da.map((d): [string, DaGame] => [d.slug, d])),
        dayDu: kieu === 'day-du',
      }));
    p.catch(() => boNho.delete(kieu));
    boNho.set(kieu, p);
  }
  return p;
}

let boSung: Promise<BoSungXuong> | null = null;
let baoTheGoc: Promise<BaoTheGocXuong> | null = null;

function taiJson<T>(url: string): Promise<T> {
  return fetch(url).then((r) => {
    if (!r.ok) throw new Error(`Không tải được dữ liệu Xưởng (${r.status})`);
    return r.json() as Promise<T>;
  });
}

/**
 * Bản bổ sung (v5 PD-2, ~14 KB gzip): bao thể nguyên văn và mục deNham bản gọn bỏ (bo-sung.ts). Bàn phân loại dùng
 * qua napDuLieuBoSung(). Chỉ cần bao thể thì dùng napBaoTheGoc().
 */
export function napBoSung(): Promise<BoSungXuong> {
  if (!boSung) {
    const p = taiJson<BoSungXuong>('/phong-kiem-dinh/du-lieu-bao-the.json');
    p.catch(() => { boSung = null; });
    boSung = p;
  }
  return boSung;
}

/**
 * Chỉ bao thể nguyên văn (v6 #16, ~3 KB): kính lúp, kính hiển vi đọc baoTheGoc mà không tải phần deNham.
 * Bản bổ sung đã tải (hoặc đang tải) thì dùng lại, khỏi gọi mạng lần nữa.
 */
export function napBaoTheGoc(): Promise<BaoTheGocXuong> {
  if (boSung) return boSung;
  if (!baoTheGoc) {
    const p = taiJson<BaoTheGocXuong>('/phong-kiem-dinh/du-lieu-bao-the-goc.json');
    p.catch(() => { baoTheGoc = null; });
    baoTheGoc = p;
  }
  return baoTheGoc;
}

/** Bản gọn ghép bản bổ sung: có baoTheGoc và đủ mục deNham như bản đầy đủ (bàn phân loại). */
export async function napDuLieuBoSung(): Promise<DuLieuXuong> {
  const [gon, bs] = await Promise.all([napDuLieu('gon'), napBoSung()]);
  const da = gon.da.map((d) => ghepBoSung(d, bs));
  return { ...gon, da, theoSlug: new Map(da.map((d): [string, DaGame] => [d.slug, d])) };
}

// Mỗi dụng cụ một chunk riêng. Dùng import.meta.glob (lazy) thay cho bảng import('./dung-cu/x.ts') viết tay:
// Vite vẫn tách mỗi file một chunk, và file chưa viết không làm hỏng dev/build (bảng viết tay sẽ báo lỗi
// "Failed to resolve import" cho tới khi đủ 18 file).
const MODULE = import.meta.glob<{ default: DungCuXuong }>('./dung-cu/*.ts');

/**
 * true = đã có file src/xuong/dung-cu/<ma>.ts. Phía server (frontmatter) dev server có thể giữ bản glob cũ tới khi
 * file này được lưu lại hay khởi động lại; build luôn đúng. Trang [ma].astro vì thế để glob phía trình duyệt quyết định.
 */
export const coDungCu = (ma: MaXuong) => `./dung-cu/${ma}.ts` in MODULE;

/** Tải module dụng cụ. Chưa có file thì trả null (trang hiện "Sắp có"). */
export async function napDungCu(ma: MaXuong): Promise<DungCuXuong | null> {
  const nap = MODULE[`./dung-cu/${ma}.ts`];
  return nap ? (await nap()).default : null;
}
