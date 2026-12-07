// Hồ sơ mẫu vật (review-san-pham.md 3.1): hàm thuần cho thanh hồ sơ ở trang dụng cụ và trang /phong-kiem-dinh/ho-so/.
// Lưu trữ ở src/game/luu.ts (moHoSo, ghiPhepDoHoSo…). Cột "Bài ghi" chỉ đặt chữ bài cạnh số người dùng đọc: không so,
// không chấm, không tô khớp hay lệch. Không in nguồn (chỉ link bài).
import type { DaGame } from '../game/kiem-dinh.ts';
import type { PhepDoHoSo } from '../game/luu.ts';
import type { ThemXuongDa } from '../game/doc-xuong.ts';
import { DANH_MUC, type MaXuong, type ThongTinDungCu } from './hop-dong.ts';
import { MAU_SAC } from '../lua-chon.ts';

export const URL_HO_SO = '/phong-kiem-dinh/ho-so/';

/** Dụng cụ có thể ghi vào hồ sơ: 14 dụng cụ Xưởng (hai bàn không theo một đá). */
export const DUNG_CU_HO_SO = DANH_MUC.filter((t) => t.nhom !== 'ban');

/** Dụng cụ có dữ liệu cho đá này, theo thứ tự trang mục Xưởng. */
export const dungCuCuaDaHoSo = (d: DaGame): ThongTinDungCu[] => DUNG_CU_HO_SO.filter((t) => !t.sapCo && t.canDuLieu(d));

/** "4/9": số dụng cụ đã có lần đọc trên số dụng cụ có dữ liệu cho đá. */
export function tienDoHoSo(phepDo: Record<string, PhepDoHoSo>, d: DaGame): { n: number; tong: number } {
  const ds = dungCuCuaDaHoSo(d);
  return { n: ds.filter((t) => phepDo[t.ma]).length, tong: ds.length };
}

const vn = (x: number, le: number) => x.toFixed(le).replace('.', ',');
/** Số người dùng tự đọc, thành chữ ngắn; null khi phép đo không có số. */
export function chuSoDoc(p: Pick<PhepDoHoSo, 'cs' | 'tt' | 'ttTu' | 'ttDen'>): string | null {
  const ds: string[] = [];
  if (p.cs) ds.push(`Chiết suất ${vn(p.cs, 3)}`);
  if (p.tt) ds.push(`Tỷ trọng ${vn(p.tt, 2)}`);
  else if (p.ttTu && p.ttDen) ds.push(`Tỷ trọng giữa ${vn(p.ttTu, 2)} và ${vn(p.ttDen, 2)}`);
  return ds.length ? ds.join('; ') : null;
}

const TEN_QT = { 'dang-huong': 'đẳng hướng', 'don-truc': 'đơn trục', 'luong-truc': 'lưỡng trục' } as const;
const TEN_DAU = { duong: 'dương', am: 'âm' } as const;
const hoa = (s: string) => s.replace(/^./u, (c) => c.toLocaleUpperCase('vi'));

/**
 * Điều bài viết ghi cho đá ở dụng cụ `ma`, mỗi phần tử một dòng. Rỗng = bài chưa ghi. Chữ lấy nguyên từ dữ liệu game
 * (đọc từ bài), không viết thêm. Bao thể dùng bản chưa che tên khi dữ liệu có (napDuLieuBoSung).
 */
export function baiGhiCho(ma: MaXuong, d: DaGame): string[] {
  const kd = d.kiemDinh;
  const ts = d.thongSo;
  const them = d as DaGame & ThemXuongDa;
  switch (ma) {
    case 'khuc-xa-ke': {
      const ds: string[] = [];
      if (ts.chietSuat) ds.push(`Chiết suất ${ts.chietSuat.goc}`);
      if (kd?.luongChiet) ds.push(`Lưỡng chiết ${kd.luongChiet.goc}`);
      return ds;
    }
    case 'chat-long': case 'can-thuy-tinh': case 'can-carat':
      return ts.tyTrong ? [`Tỷ trọng ${ts.tyTrong.goc}`] : [];
    case 'do-cung':
      return ts.doCung ? [`Độ cứng ${ts.doCung.goc}`] : [];
    case 'phan-cuc': {
      if (d.tapHop) return ['Thể tập hợp: luôn sáng khi xoay'];
      if (d.dangHuong === 'dang-huong') {
        const dt = d.phanCucDiThuong;
        return [`Đẳng hướng${dt ? `, tắt sáng dị thường${dt.yeu ? ' yếu' : ''}` : ''}`];
      }
      if (d.dangHuong === 'di-huong') {
        const q = d.quangTinh;
        return [`Dị hướng${q && q.loai !== 'dang-huong' ? `, ${TEN_QT[q.loai]}${q.dau ? ` ${TEN_DAU[q.dau as keyof typeof TEN_DAU] ?? ''}`.trimEnd() : ''}` : ''}`];
      }
      return [];
    }
    case 'luong-sac':
      return kd?.daSac?.chu ? [kd.daSac.chu] : [];
    case 'uv': {
      const dai = kd?.phatQuangDai?.chu, ngan = kd?.phatQuangNgan?.chu;
      if ((dai || ngan) && dai !== ngan) return [dai && `Sóng dài: ${dai}`, ngan && `Sóng ngắn: ${ngan}`].filter((x): x is string => !!x);
      const c = kd?.phatQuang?.chu ?? dai ?? ngan;
      return c ? [c] : [];
    }
    case 'quang-pho':
      return (them.quangPho?.hang ?? []).map((h) => h.chu).filter(Boolean);
    case 'chelsea':
      return (them.chelsea?.hang ?? []).map((h) => h.chu).filter(Boolean);
    case 'so-mau': {
      const ten = d.mauSac.map((m) => MAU_SAC.find((x) => x.value === m)?.label).filter((x): x is NonNullable<typeof x> => !!x);
      return ten.length ? [hoa(ten.join(', ').toLocaleLowerCase('vi'))] : [];
    }
    case 'thu-kim-cuong':
      return (them.thuKimCuong ?? []).map((h) =>
        [h.ten, h.butNhiet && `bút nhiệt: ${h.butNhiet}`, h.butDien && `bút điện: ${h.butDien}`].filter(Boolean).join('; '));
    case 'kinh-lup': {
      const ds: string[] = [];
      if (kd?.catKhai?.chu) ds.push(`Cát khai: ${kd.catKhai.chu}`);
      const bt = kd?.baoTheGoc?.length ? kd.baoTheGoc : kd?.baoThe ?? [];
      if (bt[0]) ds.push(`Bao thể: ${bt[0]}`);
      return ds;
    }
    case 'hien-vi': {
      return kd?.baoTheGoc?.length ? kd.baoTheGoc : kd?.baoThe ?? [];
    }
    default:
      return [];
  }
}
