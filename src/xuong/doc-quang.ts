// Đổi trường DaGame.quangPho / DaGame.chelsea (src/game/doc-xuong.ts đọc từ chữ bài, xuat-du-lieu.ts xuất) thành
// thứ hai dụng cụ Xưởng kính quang phổ và kính lọc Chelsea vẽ được. Thuần TS (chạy được trong Node).
// Không có bảng số ở đây: mọi số nm và tên màu lấy từ dữ liệu. Nét bài rào ("có thể", "đôi khi"…) chỉ vẽ khi người dùng bật.
import type { DaGame } from '../game/kiem-dinh.ts';
import type { ChelseaBai, HangChelsea, HangQuangPho, NetPho, QuangPhoBai } from '../game/doc-xuong.ts';

const soViet = (x: number) => String(Math.round(x * 100) / 100).replace('.', ',');
const hoa = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);

/** vach = vạch hẹp, dai = dải rộng, vung = vùng tắt từ đầu tím tới số bài ghi. Độ rộng chỉ là kiểu nét, không phải số đo. */
export type KieuVach = 'vach' | 'dai' | 'vung';
export type Vach = {
  kieu: KieuVach;
  /** nm. vung: tu = 400; den = số bài ghi; mo = nơi bắt đầu nhạt dần khi bài ghi khoảng ("tới 440–445"). */
  tu: number;
  den: number;
  mo?: number;
  /** 0–1 theo mức bài ghi: mạnh 1, yếu 0,55, không ghi 0,8. */
  manh: number;
  /** Số như bài viết ("692,8", "680–690"). */
  chu: string;
  rao: boolean;
};
export type PhoBai = {
  nhan: string;
  chu: string;
  kieu: HangQuangPho['kieu'];
  vach: Vach[];
  khongChanDoan: boolean;
};

const laQuangPho = (v: unknown): v is QuangPhoBai => !!v && typeof v === 'object' && Array.isArray((v as QuangPhoBai).hang);
const laChelsea = (v: unknown): v is ChelseaBai => !!v && typeof v === 'object' && Array.isArray((v as ChelseaBai).hang);
const truong = (d: DaGame | null | undefined, ten: string) => (d ? (d as unknown as Record<string, unknown>)[ten] : null);

function doiNet(n: NetPho): Vach {
  const chu = n.den != null ? `${soViet(n.nm)}–${soViet(n.den)}` : soViet(n.nm);
  const manh = n.muc === 'manh' ? 1 : n.muc === 'yeu' ? 0.55 : 0.8;
  const rao = !!n.rao;
  if (n.kieu === 'tat') {
    const den = n.den ?? n.nm;
    return { kieu: 'vung', tu: 400, den, mo: n.den != null ? n.nm : undefined, manh: 1, chu: n.den != null ? chu : soViet(n.nm), rao };
  }
  return { kieu: n.kieu, tu: n.nm, den: n.den ?? n.nm, manh, chu, rao };
}

function doiHang(h: HangQuangPho): PhoBai {
  return {
    nhan: h.dieuKien ? hoa(h.dieuKien) : '',
    chu: h.chu,
    kieu: h.kieu,
    vach: h.net.filter((n) => n.nm >= 380 && n.nm <= 760).map(doiNet),
    khongChanDoan: !!h.khongChanDoan,
  };
}

export const phoCuaDa = (d: DaGame | null | undefined): PhoBai[] => {
  const v = truong(d, 'quangPho');
  return laQuangPho(v) ? v.hang.map(doiHang) : [];
};

/** Nét được vẽ: nét chắc chắn, thêm nét bài rào khi người dùng bật. */
export const netVe = (p: PhoBai, coRao: boolean) => p.vach.filter((v) => coRao || !v.rao);

const TEN: Record<KieuVach, string> = { vach: 'vạch', dai: 'dải', vung: 'tắt dưới' };

/** Dòng sổ, tối đa 3 số (v16-dac-ta C1): "vạch 692,8, 694,2 nm; tắt dưới 450 nm". Giữ thứ tự bài, gom theo kiểu nét. */
export function tomPho(p: PhoBai, coRao: boolean, toiDa = 3): string {
  const ds = netVe(p, coRao);
  if (!ds.length) return p.kieu === 'khong' ? 'không đặc trưng' : 'bài chỉ tả bằng chữ';
  const phan: { kieu: KieuVach; so: string[] }[] = [];
  for (const v of ds.slice(0, toiDa)) {
    const cuoi = phan[phan.length - 1];
    if (cuoi && cuoi.kieu === v.kieu) cuoi.so.push(v.chu);
    else phan.push({ kieu: v.kieu, so: [v.chu] });
  }
  return phan.map((x) => `${TEN[x.kieu]} ${x.so.join(', ')} nm`).join('; ');
}

/** Câu "Bạn đang thấy" khi phổ rõ: đủ số bài ghi, gom theo kiểu nét. */
export function moTaPho(p: PhoBai, coRao: boolean): string {
  const ds = netVe(p, coRao);
  const nhom = (k: KieuVach) => ds.filter((v) => v.kieu === k).map((v) => v.chu);
  const phan: string[] = [];
  const v = nhom('vach'), d = nhom('dai'), z = nhom('vung');
  if (v.length) phan.push(`vạch tối ở ${v.join(', ')} nm`);
  if (d.length) phan.push(`dải tối ở ${d.join(', ')} nm`);
  if (z.length) phan.push(`tối từ đầu tím tới ${z.join(', ')} nm`);
  return phan.length ? `${hoa(phan.join('; '))}.` : '';
}

// ---------- Chelsea ----------
export type PhanUng = {
  nhan: string;
  chu: string;
  /** Màu vẽ qua kính (minh hoạ); null = bài ghi không phản ứng hoặc không ghi màu. */
  mau: string | null;
  /** Tên màu đúng chữ bài ("đỏ hoặc hồng"). */
  tenMau: string | null;
  khong: boolean;
  yeu: boolean;
  rao: boolean;
  nhuom: boolean;
};

// Màu vẽ là quy ước trình bày; tên màu là chữ bài.
const MAU_VE: Record<string, string> = {
  'đỏ cam': '#e0582c', 'đỏ': '#d42a35', 'hồng': '#e0679a', 'lục': '#3f9a55', 'cam': '#e8822a', 'đỏ tươi': '#e3192f',
};
const mauVe = (ten: string) => MAU_VE[ten] ?? Object.entries(MAU_VE).find(([k]) => ten.includes(k))?.[1] ?? null;

function doiChelsea(h: HangChelsea): PhanUng {
  const ten = h.mau[0] ?? null;
  return {
    nhan: h.dieuKien ? hoa(h.dieuKien) : '',
    chu: h.chu,
    mau: h.phanUng === 'co' && ten ? mauVe(ten) : null,
    tenMau: h.phanUng === 'co' && h.mau.length ? h.mau.join(' hoặc ') : null,
    khong: h.phanUng === 'khong',
    yeu: !!h.yeu,
    rao: !!h.rao,
    nhuom: !!h.nhuom,
  };
}

export const phanUngCuaDa = (d: DaGame | null | undefined): PhanUng[] => {
  const v = truong(d, 'chelsea');
  return laChelsea(v) ? v.hang.map(doiChelsea) : [];
};

/** Màu thân đá theo nhãn hàng ("mẫu lục vàng" → lục) để hình không vẽ màu nhận diện sai biến thể. Minh hoạ. */
export function mauTheoNhan(nhan: string, macDinh: string): string {
  const t = nhan.toLocaleLowerCase('vi');
  const bang: [RegExp, string][] = [
    [/nâu cam/u, '#b8662c'], [/lục vàng/u, '#9bb03a'], [/lam/u, '#2d5fb4'], [/lục/u, '#2f8f55'], [/đỏ/u, '#c2264b'],
    [/hồng/u, '#d77aa0'], [/không màu|trắng/u, '#e6eef2'], [/vàng/u, '#d9b43a'],
  ];
  for (const [re, m] of bang) if (re.test(t)) return m;
  return macDinh;
}
