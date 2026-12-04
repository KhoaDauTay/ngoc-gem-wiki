/**
 * Âm thanh dụng cụ của bàn thẩm định (V14, F4).
 *
 * Web Audio tự tổng hợp, không tải tệp âm thanh. V15 thêm 'cham' và 'tick' (gain ≤ 0,04). Tắt mặc định; lựa chọn nhớ trong
 * localStorage (khoá 'ngoc-pkd-am-thanh', giá trị 'bat'). Không tiếng nào đổi theo dữ liệu ẩn
 * của ca: cùng một thao tác luôn phát cùng một tiếng (vd. chất lỏng nổi, chìm hay lơ lửng như nhau).
 *
 * Đồ thị: nguồn → Gain (đường bao) → master 0,6 → DynamicsCompressor → destination.
 * Import trong Node/SSR không ném lỗi: mọi truy cập trình duyệt đều nằm trong hàm và có kiểm tra.
 */

export type TenAm = 'dungCu' | 'den' | 'denTat' | 'chiKhop' | 'chatLong' | 'ghiSo' | 'dau' | 'dauNhe' | 'tuChoi' | 'nut' | 'cham' | 'tick';

/** dinh = gain đỉnh lớn nhất của tiếng (trước master). */
export const BANG_AM: Readonly<Record<TenAm, { dinh: number; moTa: string }>> = Object.freeze({
  dungCu: { dinh: 0.18, moTa: 'Cạch khẽ khi đặt dụng cụ lên bàn' },
  den: { dinh: 0.15, moTa: 'Hai tiếng tách của công tắc đèn UV' },
  denTat: { dinh: 0.12, moTa: 'Một tiếng tách khi tắt đèn' },
  chiKhop: { dinh: 0.07, moTa: 'Tiếng chạm nhẹ khi đọc đúng mép bóng' },
  chatLong: { dinh: 0.12, moTa: 'Tiếng bõm khi đá chạm mặt chất lỏng' },
  ghiSo: { dinh: 0.05, moTa: 'Ba nét bút sột soạt khi ghi sổ' },
  dau: { dinh: 0.3, moTa: 'Tiếng thịch của con dấu kết luận' },
  dauNhe: { dinh: 0.12, moTa: 'Tiếng đặt dấu nhẹ khi trả mẫu' },
  tuChoi: { dinh: 0.06, moTa: 'Tiếng chạm khẽ khi dụng cụ không áp được' },
  nut: { dinh: 0.03, moTa: 'Tiếng tách rất nhỏ của núm lấy nét, mỗi 3 nấc' },
  cham: { dinh: 0.04, moTa: 'Tiếng chạm thuỷ tinh khẽ khi đá úp lên lăng kính' },
  tick: { dinh: 0.03, moTa: 'Tiếng tích khẽ khi đá qua góc tắt dưới kính phân cực' },
});

const KHOA = 'ngoc-pkd-am-thanh';
const MASTER = 0.6;
const KHOANG_NUT_MS = 40;
/** Núm lấy nét: chỉ phát mỗi NAC_NUT nấc (lăn chuột, phím) để tiếng không dồn. */
const NAC_NUT = 3;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let nhieu: AudioBuffer | null = null;
/** Lựa chọn trong phiên, dùng khi localStorage không đọc/ghi được. */
let batPhien: boolean | null = null;
let lanNutCuoi = -Infinity;
let demNut = 0;
let daGanHienAn = false;

/** localStorage của trình duyệt; null ở SSR/Node (tránh getter localStorage thử nghiệm của Node). */
function kho(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

type HamTaoCtx = new () => AudioContext;

function lopCtx(): HamTaoCtx | null {
  if (typeof globalThis === 'undefined') return null;
  const g = globalThis as unknown as { AudioContext?: HamTaoCtx; webkitAudioContext?: HamTaoCtx; window?: unknown };
  if (typeof g.window === 'undefined') return null;
  return g.AudioContext ?? g.webkitAudioContext ?? null;
}

/** Có Web Audio (AudioContext / webkitAudioContext); false khi SSR/Node. */
export function coAmThanh(): boolean {
  return lopCtx() !== null;
}

/** Theo localStorage 'ngoc-pkd-am-thanh' === 'bat'; mặc định tắt. */
export function dangBat(): boolean {
  if (batPhien !== null) return batPhien;
  try {
    return kho()?.getItem(KHOA) === 'bat';
  } catch {
    return false;
  }
}

function taoCtx(): AudioContext | null {
  if (ctx) return ctx;
  const L = lopCtx();
  if (!L) return null;
  try {
    const c = new L();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.12;
    comp.connect(c.destination);
    const m = c.createGain();
    m.gain.value = MASTER;
    m.connect(comp);
    // Nhiễu trắng mono 1 s, tạo một lần.
    const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate)), c.sampleRate);
    const kenh = b.getChannelData(0);
    for (let i = 0; i < kenh.length; i++) kenh[i] = Math.random() * 2 - 1;
    ctx = c;
    master = m;
    nhieu = b;
    return c;
  } catch {
    return null;
  }
}

function resume(): void {
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** Ghi lựa chọn. Bật: tạo/resume ctx (gọi trong handler của người dùng). Tắt: suspend. */
export function batAmThanh(bat: boolean): void {
  batPhien = bat;
  try {
    const k = kho();
    if (k) {
      if (bat) k.setItem(KHOA, 'bat');
      else k.removeItem(KHOA);
    }
  } catch {
    /* giữ lựa chọn trong phiên */
  }
  if (bat) {
    if (taoCtx()) resume();
  } else if (ctx && ctx.state === 'running') {
    ctx.suspend().catch(() => {});
  }
}

// ---------- Khối dựng tiếng ----------

/** Đường bao: 0 → đỉnh (linear) → 0,0001 (exponential), dừng nguồn sau t + dur + 0,02. */
function baoGain(c: AudioContext, t: number, dinh: number, dur: number, len = 0.003): GainNode {
  const g = c.createGain();
  const a = Math.min(len, dur * 0.5);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(dinh, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(master!);
  return g;
}

function nguonNhieu(c: AudioContext, t: number, dur: number): AudioBufferSourceNode {
  const s = c.createBufferSource();
  s.buffer = nhieu;
  s.playbackRate.value = 0.9 + Math.random() * 0.2;
  // Bắt đầu ở vị trí ngẫu nhiên trong bộ đệm để các nét không giống hệt nhau.
  const lech = Math.random() * Math.max(0, 1 - dur - 0.05);
  s.start(t, lech);
  s.stop(t + dur + 0.02);
  return s;
}

function nhieuLoc(
  c: AudioContext,
  t: number,
  dur: number,
  dinh: number,
  loai: BiquadFilterType,
  tanSo: number,
  q = 0.7,
): void {
  const s = nguonNhieu(c, t, dur);
  const f = c.createBiquadFilter();
  f.type = loai;
  f.frequency.value = tanSo;
  f.Q.value = q;
  s.connect(f);
  f.connect(baoGain(c, t, dinh, dur, 0.001));
}

function dao(
  c: AudioContext,
  t: number,
  dur: number,
  dinh: number,
  kieu: OscillatorType,
  tu: number,
  den?: number,
  thoiGianTruot = dur,
): void {
  const o = c.createOscillator();
  o.type = kieu;
  o.frequency.setValueAtTime(tu, t);
  if (den !== undefined && den !== tu) o.frequency.exponentialRampToValueAtTime(den, t + thoiGianTruot);
  o.connect(baoGain(c, t, dinh, dur));
  o.start(t);
  o.stop(t + dur + 0.02);
}

const CACH_PHAT: Record<TenAm, (c: AudioContext, t: number) => void> = {
  dungCu(c, t) {
    nhieuLoc(c, t, 0.025, 0.18, 'bandpass', 2200, 6);
    dao(c, t, 0.04, 0.08, 'sine', 900, 600);
  },
  den(c, t) {
    nhieuLoc(c, t, 0.008, 0.15, 'highpass', 3000);
    nhieuLoc(c, t + 0.055, 0.008, 0.08, 'highpass', 3000);
  },
  denTat(c, t) {
    nhieuLoc(c, t, 0.01, 0.12, 'highpass', 2400);
  },
  chiKhop(c, t) {
    dao(c, t, 0.12, 0.07, 'sine', 1320);
    dao(c, t, 0.12, 0.02, 'triangle', 1980);
  },
  chatLong(c, t) {
    dao(c, t, 0.15, 0.12, 'sine', 500, 1100, 0.06);
    nhieuLoc(c, t, 0.15, 0.05, 'lowpass', 800);
  },
  ghiSo(c, t) {
    for (let i = 0; i < 3; i++) {
      const tan = 4000 * (0.9 + Math.random() * 0.2);
      nhieuLoc(c, t + i * 0.09, 0.07, 0.05, 'bandpass', tan, 1.5);
    }
  },
  dau(c, t) {
    dao(c, t, 0.18, 0.3, 'sine', 110, 55);
    nhieuLoc(c, t, 0.06, 0.15, 'lowpass', 400);
  },
  dauNhe(c, t) {
    dao(c, t, 0.14, 0.12, 'sine', 140, 90);
  },
  tuChoi(c, t) {
    dao(c, t, 0.05, 0.06, 'triangle', 220);
    nhieuLoc(c, t, 0.02, 0.04, 'bandpass', 1200);
  },
  nut(c, t) {
    nhieuLoc(c, t, 0.006, 0.03, 'highpass', 6000);
  },
  cham(c, t) {
    // Thuỷ tinh chạm thuỷ tinh: hai hoạ âm cao, tắt rất nhanh.
    dao(c, t, 0.06, 0.03, 'sine', 2650);
    dao(c, t, 0.03, 0.01, 'triangle', 3980);
  },
  tick(c, t) {
    nhieuLoc(c, t, 0.004, 0.02, 'highpass', 5000);
    dao(c, t, 0.02, 0.01, 'sine', 1800);
  },
};

/** Phát một tiếng. Tắt hay chưa có ctx: bỏ. Ctx 'suspended': resume() và bỏ tiếng này (không dồn tiếng). */
export function phat(ten: TenAm, treMs = 0): void {
  try {
    if (!dangBat() || !ctx || !master || !nhieu) return;
    if (ctx.state !== 'running') {
      resume();
      return;
    }
    if (ten === 'nut') {
      demNut = (demNut + 1) % NAC_NUT;
      if (demNut !== 1 % NAC_NUT) return; // nấc 1, 4, 7… phát
      const bay = typeof performance !== 'undefined' ? performance.now() : Date.now();
      if (bay - lanNutCuoi < KHOANG_NUT_MS) return;
      lanNutCuoi = bay;
    }
    const t = ctx.currentTime + Math.max(0, treMs) / 1000 + 0.005;
    CACH_PHAT[ten](ctx, t);
  } catch {
    /* âm thanh không bao giờ làm hỏng trò chơi */
  }
}

/**
 * Gắn công tắc. Không có Web Audio: ẩn label cha. Đặt checked theo lựa chọn đã nhớ.
 * Đã bật từ trước: chờ thao tác đầu tiên của người dùng để tạo/resume ctx (chính sách autoplay).
 */
export function ganCongTac(o: HTMLInputElement | null): void {
  if (!o) return;
  if (!coAmThanh()) {
    const nhan = o.closest('label');
    if (nhan) (nhan as HTMLElement).hidden = true;
    else o.hidden = true;
    return;
  }
  o.checked = dangBat();
  o.addEventListener('change', () => batAmThanh(o.checked));
  if (dangBat() && typeof document !== 'undefined') {
    const moKhoa = () => {
      document.removeEventListener('pointerdown', moKhoa, true);
      document.removeEventListener('keydown', moKhoa, true);
      if (dangBat() && taoCtx()) resume();
    };
    document.addEventListener('pointerdown', moKhoa, { once: true, capture: true });
    document.addEventListener('keydown', moKhoa, { once: true, capture: true });
  }
  if (!daGanHienAn && typeof document !== 'undefined') {
    daGanHienAn = true;
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.visibilityState === 'hidden') {
        if (ctx.state === 'running') ctx.suspend().catch(() => {});
      } else if (dangBat()) resume();
    });
  }
}
