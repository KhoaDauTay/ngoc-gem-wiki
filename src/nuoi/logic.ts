// Bàn nuôi tinh thể: hàm thuần (không DOM, không three), dùng cả lúc build và phía trình duyệt. Test: logic.test.ts.
// Kết quả không phải mô phỏng hoá học: chỉ tra bảng kết quả bài đã ghi (collection moiTruongNuoi), cái đầu tiên khớp thắng.

export type Nac = 'khong' | 'it' | 'nhieu';
export type DieuKienNac = Nac | 'co';
export type DangNuoi =
  | 'tam-luc-giac' | 'thung-luc-giac' | 'bat-dien' | 'boule' | 'lang-tru-luc-giac' | 'lang-tru-chop'
  | 'lang-tru-bon-phuong' | 'manh-mon' | 'khong';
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

// ---------- Nấc của từng chất (suy từ bảng kết quả) ----------
type CoDieuKien = { dieuKien?: readonly { chat: string; nac: DieuKienNac }[] | null };

/** Nấc "có" của chất hai nấc: nấc mặc định nếu mặc định có chất, không thì "chút ít". */
export function nacCo(c: Pick<ChatNuoi, 'macDinh'>): Nac {
  return c.macDinh !== 'khong' ? c.macDinh : 'it';
}

/**
 * Các nấc chọn được của mỗi chất: chất nào có điều kiện "chút ít" hay "nhiều" ở một kết quả thì ba nấc
 * (không, chút ít, nhiều); còn lại hai nấc (không, có), nấc "có" theo nacCo.
 */
export function nacCuaChat(chat: readonly ChatNuoi[], ketQua: readonly CoDieuKien[]): Record<string, readonly Nac[]> {
  const ba = new Set<string>();
  for (const k of ketQua) for (const d of k.dieuKien ?? []) if (d.nac === 'it' || d.nac === 'nhieu') ba.add(d.chat);
  return Object.fromEntries(chat.map((c) => [c.ma, ba.has(c.ma) ? MUC_NAC : (['khong', nacCo(c)] as const)]));
}

/** Vị trí của nấc trong danh sách nấc; nấc lạ (từ URL cũ, chất hai nấc) coi như nấc "có" trên cùng. */
function viTriNac(n: Nac, ds: readonly Nac[]): number {
  const i = ds.indexOf(n);
  if (i >= 0) return i;
  return n === 'khong' ? 0 : ds.length - 1;
}

/** Bấm vào lọ: xoay vòng nấc (không → chút ít → nhiều → không; hai nấc: không ↔ có). */
export function nacXoay(n: Nac, ds: readonly Nac[]): Nac {
  if (!ds.length) return n;
  if (!ds.includes(n)) return n === 'khong' ? ds[Math.min(1, ds.length - 1)] : 'khong';
  return ds[(ds.indexOf(n) + 1) % ds.length];
}

/** Phím mũi tên: tăng (+1) hay giảm (-1) một nấc, dừng ở hai đầu. Nấc lạ giữ nguyên khi tăng. */
export function nacBuoc(n: Nac, ds: readonly Nac[], huong: 1 | -1): Nac {
  if (!ds.length) return n;
  const i = viTriNac(n, ds);
  const j = Math.min(ds.length - 1, Math.max(0, i + huong));
  return j === i ? n : ds[j];
}

/** Một cách đặt sẵn kệ: nấc từng chất, và chỉ số kết quả (trong bảng) mà cách đặt này cho ra. */
export type DatSan = { ketQua: number; nac: Record<string, Nac> };

/**
 * Mỗi kết quả bài ghi một cách đặt sẵn chọn ra đúng kết quả đó (cái đầu khớp thắng, nên không chỉ đặt theo điều kiện
 * của nó). Duyệt mọi tổ hợp nấc chọn được, lấy tổ hợp gần cách đặt "ngây thơ" nhất: chất có điều kiện thì theo điều kiện
 * ("có" = chút ít, hay nấc "có" của chất hai nấc), chất khác thì không có. Kết quả không tới được thì bỏ (test bắt).
 */
export function cacDatSan(chat: readonly ChatNuoi[], ketQua: readonly CoDieuKien[]): DatSan[] {
  const nacDs = nacCuaChat(chat, ketQua);
  const bang = ketQua.map((k) => ({ dieuKien: [...(k.dieuKien ?? [])] }));
  const ra: DatSan[] = [];
  bang.forEach((k, i) => {
    const ngay: Record<string, Nac> = Object.fromEntries(chat.map((c) => [c.ma, 'khong' as Nac]));
    for (const d of k.dieuKien) {
      const c = chat.find((x) => x.ma === d.chat);
      if (c) ngay[d.chat] = d.nac === 'co' ? nacCo(c) : d.nac;
    }
    // Mỗi chất chỉ thử các nấc hợp điều kiện của chính kết quả này, nấc "ngây thơ" trước.
    const thu = chat.map((c) => {
      const dk = k.dieuKien.filter((d) => d.chat === c.ma);
      const hop = (nacDs[c.ma] ?? MUC_NAC).filter((n) => dk.every((d) => khopNac(d.nac, n)));
      return [ngay[c.ma], ...hop.filter((n) => n !== ngay[c.ma])];
    });
    const tot: { nac: Record<string, Nac> | null; diem: number } = { nac: null, diem: Infinity };
    const dang: Record<string, Nac> = {};
    const duyet = (j: number, diem: number) => {
      if (diem >= tot.diem) return;
      if (j === chat.length) {
        if (chonKetQua(bang, dang) === k) { tot.nac = { ...dang }; tot.diem = diem; }
        return;
      }
      for (const n of thu[j]) {
        dang[chat[j].ma] = n;
        duyet(j + 1, diem + (n === ngay[chat[j].ma] ? 0 : 1));
      }
    };
    duyet(0, 0);
    if (tot.nac) ra.push({ ketQua: i, nac: tot.nac });
  });
  return ra;
}

/**
 * Chia dải Đặt sẵn thành phần hiện (tối đa `toiDa` nút, chưa kể "Về như đầu") và phần ẩn sau nút "Thêm n cách đặt".
 * Ưu tiên: mỗi đá khác nhau một nút (cách đặt ít điều kiện nhất của đá đó; đá của kệ ban đầu `daDau` đã có "Về như đầu"),
 * rồi biến thể màu của các đá, rồi kết quả không có đá hay không hình thành, cuối cùng "Bỏ hết các chất" (kệ trống).
 * Đủ chỗ thì hiện hết. `ds` đã bỏ cách đặt trùng kệ ban đầu.
 */
export function chiaDatSan(
  ds: readonly DatSan[],
  ketQua: readonly { da?: string | null; khongMoc?: boolean | null; dieuKien?: readonly unknown[] | null }[],
  daDau: string | null = null,
  toiDa = 3,
): { hien: DatSan[]; an: DatSan[] } {
  if (ds.length <= toiDa) return { hien: [...ds], an: [] };
  const kq = (d: DatSan) => ketQua[d.ketQua];
  const soDk = (d: DatSan) => kq(d)?.dieuKien?.length ?? 0;
  const coDa = (d: DatSan) => !!kq(d)?.da && !kq(d)?.khongMoc;
  const trong = (d: DatSan) => Object.values(d.nac).every((n) => n === 'khong');
  const dau: DatSan[] = [];
  const da = new Set(daDau ? [daDau] : []);
  for (const d of ds) {
    const slug = kq(d)?.da;
    if (!coDa(d) || trong(d) || !slug || da.has(slug)) continue;
    da.add(slug);
    // Cách đặt ít điều kiện nhất của đá này (ca cơ bản), giữ thứ tự bảng khi bằng nhau.
    dau.push(ds.filter((x) => kq(x)?.da === slug && coDa(x) && !trong(x)).reduce((tot, x) => (soDk(x) < soDk(tot) ? x : tot)));
  }
  const con = ds.filter((d) => !dau.includes(d));
  const xep = [...dau, ...con.filter((d) => coDa(d) && !trong(d)), ...con.filter((d) => !coDa(d) && !trong(d)), ...con.filter(trong)];
  return { hien: xep.slice(0, toiDa), an: xep.slice(toiDa) };
}

/**
 * Lời của một cách đặt sẵn: chỉ nói nấc từng chất, không nói ra đá gì. Chất ba nấc nói nấc, chất hai nấc gom thành
 * một cụm "có …": "Magie nhiều; có nhôm, crom".
 */
export function loiDatSan(nac: Readonly<Record<string, Nac>>, chat: readonly ChatNuoi[], nacDs: Readonly<Record<string, readonly Nac[]>>): string {
  const ba: string[] = [];
  const hai: string[] = [];
  for (const c of chat) {
    const n = nac[c.ma] ?? 'khong';
    if (n === 'khong') continue;
    const ten = c.ten.replace(/\s*\(.*\)$/, '').toLocaleLowerCase('vi');
    if ((nacDs[c.ma]?.length ?? 3) < 3) hai.push(ten);
    else ba.push(`${ten} ${TEN_NAC[n].toLocaleLowerCase('vi')}`);
  }
  const chu = [ba.join(', '), hai.length ? `có ${hai.join(', ')}` : ''].filter(Boolean).join('; ');
  return chu ? chu.charAt(0).toLocaleUpperCase('vi') + chu.slice(1) : 'Bỏ hết các chất';
}

/** Chữ nấc hiện trên lọ: ba nấc theo TEN_NAC, hai nấc "Có" / "Không có". */
export function tenNacLo(n: Nac, ds: readonly Nac[]): string {
  if (ds.length < 3) return n === 'khong' ? TEN_NAC.khong : 'Có';
  return TEN_NAC[n];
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

/**
 * Phần đã qua (0–1) của cả dãy giai đoạn cùng vai với giai đoạn đang chạy. Môi trường có hai giai đoạn "sau" liền nhau
 * (phun trào rồi phong hoá) thì cảnh biết đang ở nửa nào: giai đoạn "sau" thứ k trong m giai đoạn "sau" cho (k + trong) / m.
 */
export function trongCungVai(t: number, giaiDoan: readonly Pick<GiaiDoan, 'vaiTro'>[]): number {
  if (!giaiDoan.length) return 0;
  const { i, trong } = giaiDoanTai(t, giaiDoan.length);
  const vai = giaiDoan[i]?.vaiTro;
  const cung = giaiDoan.map((g, j) => (g.vaiTro === vai ? j : -1)).filter((j) => j >= 0);
  const k = cung.indexOf(i);
  return k < 0 ? trong : kep((k + trong) / cung.length);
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
