// Kho lớn: sổ Lịch sử, hồ sơ mẫu vật, phiếu bàn đôi, phiếu bàn phân cấp. Nằm trong IndexedDB (idb-keyval) để khỏi đụng
// trần ~5 MB của localStorage (docs/nang-cap/thu-vien.md, Đợt B). API đồng bộ kiểu Storage để chỗ gọi cũ không đổi:
// đọc từ bản trong RAM, ghi vào RAM ngay rồi ghi IndexedDB sau (gộp các lần ghi gần nhau thành một giao dịch).
// napKho() nạp một lần lúc khởi động; trang đọc lịch sử lúc tải chờ nó trước khi vẽ phần phụ thuộc.
// Lần nạp đầu chép dữ liệu cũ từ localStorage sang và đánh dấu đã chuyển. Nạp IndexedDB xong thì xoá bản localStorage của
// các khoá lớn (từ 2026-12-22; trước đó giữ lại để quay về được): bản đó không còn được đọc, chỉ chiếm chỗ.
// Không có IndexedDB (node test, trình duyệt chặn, lỗi hay quá lâu khi mở) thì đọc/ghi thẳng localStorage như trước.
// Nhiều tab: ghi xong báo qua BroadcastChannel, tab kia đọc lại khoá đó; tab được xem lại (visibilitychange) cũng đọc lại.
import { createStore, delMany, getMany, setMany } from 'idb-keyval';

/** Khoá chuyển sang IndexedDB (ghi tay, khỏi import ban-doi.ts, phan-cap.ts). Kho nhỏ (tuỳ chọn, cờ, tiến độ) ở localStorage. */
export const KHOA_LON = ['ngoc-lich-su', 'ngoc-ho-so', 'ngoc-ban-doi', 'ngoc-phieu-phan-cap'] as const;
/** Trong IndexedDB: danh sách khoá đã chép từ localStorage. */
export const KHOA_DA_CHUYEN = 'ngoc-kho-da-chuyen';
/** Sự kiện trên window khi tab khác đổi một khoá lớn (thay cho sự kiện `storage` của localStorage). */
export const SU_KIEN_DOI = 'ngoc-kho';

/** Lớp lưu bất đồng bộ (idb-keyval, hoặc bản giả trong test). */
export type NenKho = {
  getMany(khoa: string[]): Promise<unknown[]>;
  setMany(ds: [string, unknown][]): Promise<void>;
  delMany(khoa: string[]): Promise<void>;
};
type KhoCu = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
/** Gộp bản trong IndexedDB (tab khác vừa ghi) với bản trong RAM chưa ghi xuống. Không có thì bản RAM thắng. */
export type HopNhat = (nen: string, ram: string) => string;
export type KenhKho = { gui(khoa: string[]): void; nghe(f: (khoa: string[]) => void): void };

export type TuyChonKho = {
  khoa: readonly string[];
  /** Lớp IndexedDB; null = không có, đi thẳng `cu`. Gọi một lần lúc tạo kho. */
  nen: () => NenKho | null;
  /** localStorage (null khi bị chặn). */
  cu: () => KhoCu | null;
  /** Gộp ghi: chờ bấy nhiêu ms sau lần ghi cuối. */
  tre?: number;
  /** Chờ IndexedDB mở tối đa bấy nhiêu ms, quá thì dùng localStorage. */
  han?: number;
  kenh?: KenhKho | null;
  /** Báo một khoá vừa đổi do tab khác. */
  baoDoi?: (khoa: string) => void;
  hen?: (f: () => void, ms: number) => unknown;
  huyHen?: (h: unknown) => void;
};

export type KhoLon = {
  getItem(khoa: string): string | null;
  setItem(khoa: string, gt: string): void;
  removeItem(khoa: string): void;
  /** Nạp từ IndexedDB (một lần, các lần gọi sau trả cùng promise). Không bao giờ lỗi. */
  nap(): Promise<void>;
  /** Đọc lại từ IndexedDB các khoá tab khác có thể đã đổi; trả các khoá đổi thật. */
  napLai(khoa?: readonly string[]): Promise<string[]>;
  /** Ghi ngay những gì còn chờ. */
  ghiNgay(): Promise<void>;
  datHopNhat(khoa: string, f: HopNhat): void;
  /** 'cho': đang nạp; 'idb': IndexedDB; 'local': localStorage. */
  readonly cheDo: 'cho' | 'idb' | 'local';
};

export function taoKhoLon(tc: TuyChonKho): KhoLon {
  const quanLy = new Set(tc.khoa);
  const tre = tc.tre ?? 120;
  const hen = tc.hen ?? ((f, ms) => setTimeout(f, ms));
  const huyHen = tc.huyHen ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  const docCu = (): KhoCu | null => {
    try { return tc.cu(); } catch { return null; }
  };
  let nen: NenKho | null = null;
  try { nen = tc.nen(); } catch { nen = null; }
  let cheDo: KhoLon['cheDo'] = nen ? 'cho' : 'local';
  const ram = new Map<string, string | null>();
  /** Khoá đổi trong RAM chưa ghi xuống. */
  const ban = new Set<string>();
  /** Số lần đổi mỗi khoá trong tab này: đọc lại từ IndexedDB thì bỏ khoá đã đổi trong lúc chờ. */
  const lanDoi = new Map<string, number>();
  const hopNhat = new Map<string, HopNhat>();
  let choGhi: unknown = null;
  let dangGhi: Promise<void> = Promise.resolve();
  let hua: Promise<void> | null = null;

  const danhDau = (k: string) => {
    ban.add(k);
    lanDoi.set(k, (lanDoi.get(k) ?? 0) + 1);
  };
  const henGhi = () => {
    if (cheDo !== 'idb') return;
    if (choGhi !== null) huyHen(choGhi);
    choGhi = hen(() => { choGhi = null; void ghiNgay(); }, tre);
  };

  function ghiCu(k: string, v: string | null) {
    const c = docCu();
    if (!c) return;
    try {
      if (v === null) c.removeItem(k); else c.setItem(k, v);
    } catch { /* đầy hay bị chặn: chỉ còn bản trong RAM */ }
  }

  function ghiNgay(): Promise<void> {
    if (choGhi !== null) { huyHen(choGhi); choGhi = null; }
    if (cheDo !== 'idb' || !nen || !ban.size) return dangGhi;
    const ds = [...ban];
    ban.clear();
    const dat = ds.filter((k) => ram.get(k) != null).map((k): [string, unknown] => [k, ram.get(k)!]);
    const xoa = ds.filter((k) => ram.get(k) == null);
    const n = nen;
    // Nối đuôi lần ghi trước: hai giao dịch không chồng nhau, bản sau luôn đè bản trước.
    dangGhi = dangGhi.then(async () => {
      try {
        if (dat.length) await n.setMany(dat);
        if (xoa.length) await n.delMany(xoa);
        tc.kenh?.gui(ds);
      } catch {
        // IndexedDB từ chối (đầy, bị xoá giữa chừng): ghi localStorage để không mất lần ghi này.
        for (const k of ds) ghiCu(k, ram.get(k) ?? null);
      }
    });
    return dangGhi;
  }

  async function nap(): Promise<void> {
    if (!nen) { cheDo = 'local'; return; }
    const n = nen;
    const tatCa = [...tc.khoa, KHOA_DA_CHUYEN];
    try {
      const gt = await voiHan(n.getMany(tatCa), tc.han ?? 2500);
      const dc = gt[gt.length - 1];
      const daChuyen = new Set(Array.isArray(dc) ? dc.filter((x): x is string => typeof x === 'string') : []);
      const chuyen: [string, unknown][] = [];
      const doc = new Map<string, string | null>();
      tc.khoa.forEach((k, i) => {
        let v = typeof gt[i] === 'string' ? (gt[i] as string) : null;
        if (v === null && !daChuyen.has(k)) {
          // Di trú một lần: chép bản localStorage sang (xoá bản cũ sau khi nạp xong).
          let c: string | null = null;
          try { c = docCu()?.getItem(k) ?? null; } catch { c = null; }
          if (c !== null) { v = c; chuyen.push([k, c]); }
        }
        doc.set(k, v);
      });
      const thieu = tc.khoa.filter((k) => !daChuyen.has(k));
      if (thieu.length) await voiHan(n.setMany([...chuyen, [KHOA_DA_CHUYEN, [...daChuyen, ...thieu]]]), tc.han ?? 2500);
      for (const [k, v] of doc) {
        if (!ban.has(k)) { ram.set(k, v); continue; }
        // Ghi trong lúc đang nạp: gộp với bản vừa đọc (xoá thì giữ xoá).
        const r = ram.get(k) ?? null;
        const f = hopNhat.get(k);
        if (r !== null && v !== null && f) ram.set(k, f(v, r));
      }
      cheDo = 'idb';
      // Mọi khoá lớn đã nằm trong IndexedDB: bỏ bản localStorage cũ (kể cả bản ghi lúc từng phải về localStorage).
      const c = docCu();
      if (c) for (const k of tc.khoa) {
        try { if (c.getItem(k) !== null) c.removeItem(k); } catch { /* bị chặn: để đó */ }
      }
      if (ban.size) void ghiNgay();
    } catch {
      // Không mở được IndexedDB: về localStorage, đổ những gì đã ghi trong lúc chờ.
      cheDo = 'local';
      for (const k of ban) ghiCu(k, ram.get(k) ?? null);
      ban.clear();
      ram.clear();
    }
  }

  async function napLai(khoa: readonly string[] = tc.khoa): Promise<string[]> {
    if (cheDo !== 'idb' || !nen) return [];
    const ds = khoa.filter((k) => quanLy.has(k));
    if (!ds.length) return [];
    await dangGhi;
    const truoc = ds.map((k) => lanDoi.get(k) ?? 0);
    let gt: unknown[];
    try { gt = await nen.getMany(ds); } catch { return []; }
    const doi: string[] = [];
    ds.forEach((k, i) => {
      const v = typeof gt[i] === 'string' ? (gt[i] as string) : null;
      const cu = ram.get(k) ?? null;
      if ((lanDoi.get(k) ?? 0) !== truoc[i] || ban.has(k)) {
        // Tab này cũng vừa ghi khoá đó: gộp (nếu có luật gộp) rồi ghi lại bản gộp.
        const f = hopNhat.get(k);
        if (f && v !== null && cu !== null) {
          const g = f(v, cu);
          if (g !== cu) { ram.set(k, g); danhDau(k); henGhi(); doi.push(k); }
        }
        return;
      }
      if (v !== cu) { ram.set(k, v); doi.push(k); }
    });
    for (const k of doi) tc.baoDoi?.(k);
    return doi;
  }

  tc.kenh?.nghe((khoa) => { void napLai(khoa); });

  return {
    get cheDo() { return cheDo; },
    getItem(k) {
      if (!quanLy.has(k) || cheDo === 'local') return docCu()?.getItem(k) ?? null;
      if (cheDo === 'idb' || ram.has(k)) return ram.get(k) ?? null;
      // Đang nạp, chưa ghi gì: tạm đọc bản localStorage (trang nên chờ napKho để khỏi thấy bản cũ).
      return docCu()?.getItem(k) ?? null;
    },
    setItem(k, v) {
      if (!quanLy.has(k) || cheDo === 'local') {
        const c = docCu();
        if (!c) throw new Error('Không có localStorage');
        c.setItem(k, v);
        return;
      }
      ram.set(k, String(v));
      danhDau(k);
      henGhi();
    },
    removeItem(k) {
      if (!quanLy.has(k) || cheDo === 'local') { docCu()?.removeItem(k); return; }
      ram.set(k, null);
      danhDau(k);
      henGhi();
    },
    nap() { return (hua ??= nap()); },
    napLai,
    ghiNgay,
    datHopNhat(k, f) { hopNhat.set(k, f); },
  };
}

function voiHan<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((ok, loi) => {
    const h = setTimeout(() => loi(new Error('IndexedDB quá lâu')), ms);
    p.then((v) => { clearTimeout(h); ok(v); }, (e) => { clearTimeout(h); loi(e); });
  });
}

// ---------- Bản dùng trên trang ----------
const coIdb = (() => {
  try { return typeof indexedDB !== 'undefined' && indexedDB !== null; } catch { return false; }
})();
const coWindow = typeof window !== 'undefined' && typeof document !== 'undefined';

function taoKenh(): KenhKho | null {
  if (!coWindow || typeof BroadcastChannel === 'undefined') return null;
  try {
    const bc = new BroadcastChannel(SU_KIEN_DOI);
    return {
      gui: (khoa) => { try { bc.postMessage({ khoa }); } catch { /* bỏ qua */ } },
      nghe: (f) => bc.addEventListener('message', (e: MessageEvent) => {
        const k = (e.data as { khoa?: unknown } | null)?.khoa;
        if (Array.isArray(k)) f(k.filter((x): x is string => typeof x === 'string'));
      }),
    };
  } catch {
    return null;
  }
}

export const khoLon: KhoLon = taoKhoLon({
  khoa: KHOA_LON,
  nen: () => {
    if (!coIdb || !coWindow) return null;
    const store = createStore('ngoc', 'kho');
    return {
      getMany: (k) => getMany(k, store),
      setMany: (ds) => setMany(ds, store),
      delMany: (k) => delMany(k, store),
    };
  },
  cu: () => (typeof localStorage === 'undefined' ? null : localStorage),
  kenh: taoKenh(),
  baoDoi: (khoa) => { if (coWindow) dispatchEvent(new CustomEvent(SU_KIEN_DOI, { detail: { khoa } })); },
});

/** Nạp kho lớn từ IndexedDB. Trang đọc lịch sử, hồ sơ, phiếu lúc tải: `await napKho()` trước khi vẽ. */
export const napKho = (): Promise<void> => khoLon.nap();

if (coWindow && khoLon.cheDo === 'cho') {
  // Bắt đầu nạp ngay khi module chạy, không chờ trang gọi.
  void napKho();
  // Rời trang hay ẩn tab: ghi ngay phần còn chờ. Quay lại tab: đọc lại (tab khác có thể đã ghi).
  addEventListener('pagehide', () => { void khoLon.ghiNgay(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void khoLon.ghiNgay();
    else void khoLon.napLai();
  });
}
