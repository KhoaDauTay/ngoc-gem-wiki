// Bàn nuôi tinh thể: hàm thuần (không DOM, không three), dùng cả lúc build và phía trình duyệt. Test: logic.test.ts.
// Kết quả không phải mô phỏng hoá học: chỉ tra bảng kết quả bài đã ghi (collection moiTruongNuoi), cái đầu tiên khớp thắng.

export type Nac = 'khong' | 'it' | 'nhieu';
export type DieuKienNac = Nac | 'co';
export type DangNuoi = 'tam-luc-giac' | 'thung-luc-giac' | 'bat-dien' | 'boule' | 'lang-tru-luc-giac' | 'lang-tru-chop' | 'khong';
export type VaiGiaiDoan = 'chuan-bi' | 'bien-doi' | 'moc' | 'sau';

export type ChatNuoi = { ma: string; ten: string; kyHieu?: string; mau: string; macDinh: Nac };
export type GiaiDoan = { ten: string; moTa?: string; thoiGian?: string; vaiTro: VaiGiaiDoan };
export type KetQuaNuoi = {
  ten: string;
  da?: string | null;
  mau: string;
  dang: DangNuoi;
  /** Bài ghi đá này không hình thành ở môi trường đang xem: không vẽ tinh thể mọc. */
  khongMoc?: boolean;
  dieuKien: { chat: string; nac: DieuKienNac }[];
  giaiThich: string;
  dauHieu: string[];
};

export const MUC_NAC: readonly Nac[] = ['khong', 'it', 'nhieu'];
export const SO_NAC: Record<Nac, number> = { khong: 0, it: 1, nhieu: 2 };
export const TEN_NAC: Record<Nac, string> = { khong: 'Không có', it: 'Chút ít', nhieu: 'Nhiều' };

export function khopNac(dk: DieuKienNac, nac: Nac): boolean {
  if (dk === 'co') return nac !== 'khong';
  return dk === nac;
}

/** Kết quả đầu tiên mà mọi điều kiện đều khớp; chất không có trên kệ coi là "không có". null: bài chưa ghi. */
export function chonKetQua<K extends Pick<KetQuaNuoi, 'dieuKien'>>(ds: readonly K[], nac: Readonly<Record<string, Nac>>): K | null {
  for (const k of ds) {
    if (k.dieuKien.every((d) => khopNac(d.nac, nac[d.chat] ?? 'khong'))) return k;
  }
  return null;
}

export function nacMacDinh(chat: readonly ChatNuoi[]): Record<string, Nac> {
  return Object.fromEntries(chat.map((c) => [c.ma, c.macDinh]));
}

/** Nấc kế tiếp khi chạm lọ: không → chút ít → nhiều → không. */
export function nacKe(n: Nac): Nac {
  return MUC_NAC[(SO_NAC[n] + 1) % MUC_NAC.length];
}

// ---------- Đồng hồ ----------
/** Mỗi giai đoạn chiếm một phần bằng nhau của thanh thời gian t ∈ [0, 1]. */
export function giaiDoanTai(t: number, n: number): { i: number; trong: number } {
  const k = Math.max(1, Math.floor(n));
  const x = kep(t) * k;
  const i = Math.min(k - 1, Math.floor(x));
  return { i, trong: kep(x - i) };
}

/** Độ lớn tinh thể 0–1: chỉ tăng trong các giai đoạn "mọc", êm ở đầu và cuối, giữ nguyên sau đó. */
export function doLon(t: number, giaiDoan: readonly Pick<GiaiDoan, 'vaiTro'>[]): number {
  const n = giaiDoan.length;
  if (!n) return 0;
  const moc = giaiDoan.map((g, i) => (g.vaiTro === 'moc' ? i : -1)).filter((i) => i >= 0);
  if (!moc.length) return kep(t) >= 1 ? 1 : 0;
  const x = kep(t) * n;
  let xong = 0;
  for (const i of moc) xong += kep(x - i);
  return muot(xong / moc.length);
}

/** Mọi thứ cảnh cần ở thời điểm t: giai đoạn (chỉ số, vai trò, phần đã qua), độ lớn tinh thể. */
export function trangThaiTai(t: number, giaiDoan: readonly Pick<GiaiDoan, 'vaiTro'>[]): { i: number; vai: VaiGiaiDoan; trong: number; lon: number } {
  const { i, trong } = giaiDoanTai(t, giaiDoan.length);
  return { i, vai: giaiDoan[i]?.vaiTro ?? 'chuan-bi', trong, lon: doLon(t, giaiDoan) };
}

/** Tốc độ đồng hồ: số giây để chạy hết thanh ở tốc độ thường; chậm thì kéo dài gấp bốn. */
export const GIAY_MOT_VONG = 24;
export const TOC_DO = [
  { ma: 'cham', ten: 'Chậm', he: 0.25 },
  { ma: 'thuong', ten: 'Thường', he: 1 },
  { ma: 'nhanh', ten: 'Nhanh', he: 4 },
] as const;
export type MaTocDo = (typeof TOC_DO)[number]['ma'];

/** Bước đồng hồ sau dt giây. Không vượt 1. */
export function buocDongHo(t: number, dt: number, he: number): number {
  if (!Number.isFinite(dt) || dt <= 0 || !Number.isFinite(he) || he <= 0) return kep(t);
  return kep(t + (dt * he) / GIAY_MOT_VONG);
}

// ---------- URL ----------
const VIET_NAC: Record<Nac, string> = { khong: '0', it: '1', nhieu: '2' };
const DOC_NAC: Record<string, Nac> = { '0': 'khong', '1': 'it', '2': 'nhieu' };

/** "al2,cr1" → { al: 'nhieu', cr: 'it' }; bỏ mã lạ, chất không ghi lấy nấc mặc định. */
export function docThem(chuoi: string | null | undefined, chat: readonly ChatNuoi[]): Record<string, Nac> {
  const nac = nacMacDinh(chat);
  if (chuoi == null) return nac;
  const co = new Set(chat.map((c) => c.ma));
  for (const c of chat) nac[c.ma] = 'khong';
  for (const phan of chuoi.split(',')) {
    const m = /^([a-z0-9-]+?)([012])$/.exec(phan.trim());
    if (m && co.has(m[1])) nac[m[1]] = DOC_NAC[m[2]];
  }
  return nac;
}

/** Chỉ ghi chất khác "không có", theo thứ tự trên kệ. */
export function vietThem(nac: Readonly<Record<string, Nac>>, chat: readonly ChatNuoi[]): string {
  return chat.filter((c) => (nac[c.ma] ?? 'khong') !== 'khong').map((c) => c.ma + VIET_NAC[nac[c.ma]]).join(',');
}

export function docT(chuoi: string | null | undefined): number {
  const n = Number(chuoi);
  return chuoi == null || chuoi === '' || !Number.isFinite(n) ? 0 : kep(n / 100);
}

function kep(x: number): number {
  return Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0;
}
function muot(x: number): number {
  const y = kep(x);
  return y * y * (3 - 2 * y);
}
