// P10 (V15): công thức thuần cho hiệu ứng phép đo. Không import three, không DOM: dùng được ở 3D, cảnh 2D,
// thị kính SVG và test node. Mọi hàm đều không cấp phát (trừ quyDaoTha tạo một object khi bắt đầu thả).
import type { KetQuaNoi } from '../../game/ban';
import type { QuangTinh } from '../hop-dong';
import { BUOC_SONG_RGB, lechChietSuat } from '../da/tan-sac.ts';

export const kep = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
export const easeOutCubic = (p: number) => 1 - (1 - kep(p)) ** 3;
export const easeInOut = (p: number) => { const x = kep(p); return x * x * (3 - 2 * x); };

/**
 * Độ sáng của đá giữa hai kính phân cực bắt chéo, 0–1.
 * Vật lý (định luật Malus cho đá dị hướng giữa hai kính bắt chéo): I = I0 · sin²(2θ) · sin²(δ/2);
 * phần sin²(δ/2) là hằng với một mẫu nên gộp vào `sangMax`. Tối ở 0°, 90°, 180°, 270° (bốn lần mỗi vòng),
 * sáng nhất ở 45°. Đá đẳng hướng (hoặc nhìn dọc trục quang): luôn 0.
 * `theta` tính bằng radian, là góc giữa hướng rung của đá và kính dưới.
 */
export function sangPhanCuc(theta: number, diHuong: boolean, sangMax = 1): number {
  if (!diHuong) return 0;
  const s = Math.sin(2 * theta);
  return sangMax * s * s;
}

/** Số lần qua góc tắt khi xoay từ a tới b (radian, cùng chiều hay ngược chiều đều được). */
export function soLanQuaGocTat(a: number, b: number): number {
  const buoc = Math.PI / 2;
  return Math.abs(Math.floor(b / buoc) - Math.floor(a / buoc));
}

/**
 * Làm mượt theo hàm mũ không phụ thuộc tốc độ khung: sau `tau` giây đi được 63% quãng còn lại.
 * Dùng cho độ sáng phân cực, cường độ phát quang, núm lấy nét.
 */
export function lamMuot(hienTai: number, dich: number, dtGiay: number, tau = 0.08): number {
  if (tau <= 0) return dich;
  const k = 1 - Math.exp(-Math.max(0, dtGiay) / tau);
  return hienTai + (dich - hienTai) * k;
}

export type QuyDaoTha = {
  /** Tổng thời lượng (ms), 500–1400 theo độ chênh tỷ trọng. */
  ms: number;
  /**
   * Độ sâu chuẩn hoá theo thời gian p (0–1): 0 = mặt chất lỏng, 1 = đáy lọ. Có thể âm một chút
   * (đá nổi nhô lên khỏi mặt). Hướng chìm/nổi rõ trong 0,3 s đầu.
   */
  sau(p: number): number;
  /** Độ sâu cuối. */
  cuoi: number;
};

/**
 * Quỹ đạo đá thả vào chất lỏng nặng, có quán tính và giảm chấn:
 * - chìm: rơi nhanh dần tới vận tốc giới hạn, chạm đáy nảy rất nhẹ;
 * - nổi: lao xuống theo quán tính rồi bị đẩy lên, vượt mặt một chút và dao động tắt dần;
 * - lơ lửng: lặn tới giữa, dao động tắt dần quanh độ sâu giữa.
 * `chenh` = |tỷ trọng đá − tỷ trọng chất lỏng| (0 nếu không biết): chênh càng lớn càng nhanh.
 */
export function quyDaoTha(ket: KetQuaNoi, chenh: number): QuyDaoTha {
  const c = kep(Math.abs(chenh) / 1.2);
  if (ket === 'chim') {
    const ms = 1100 - 600 * c;            // 500–1100 ms
    return {
      ms, cuoi: 1,
      sau(p) {
        const x = kep(p);
        const tCham = 0.82;
        if (x < tCham) {
          // gia tốc rồi tới vận tốc giới hạn: s(t) ~ t²/(t+k), chuẩn hoá về 1 tại tCham
          const t = x / tCham, k = 0.35;
          return ((t * t) / (t + k)) * (1 + k);
        }
        const q = (x - tCham) / (1 - tCham);
        return 1 - 0.035 * Math.sin(q * Math.PI) * (1 - q);
      },
    };
  }
  if (ket === 'noi') {
    const ms = 1200 - 500 * c;            // 700–1200 ms
    const lan = 0.3 + 0.15 * (1 - c);     // độ lặn tối đa do quán tính (đá nhẹ hơn nhiều lặn nông)
    // dao động tắt dần quanh vị trí nổi (−0,04), bắt đầu bằng cú lặn; sin(w) = 0 tại p = 1 nên kết thúc liền
    const w = 2 * Math.PI * 1.5, z = 5.5;
    const xp = Math.atan2(w, z) / w;
    const A = (lan + 0.04) / (Math.exp(-z * xp) * Math.sin(w * xp));
    return {
      ms, cuoi: -0.04,
      sau(p) {
        const x = kep(p);
        return -0.04 + A * Math.exp(-z * x) * Math.sin(w * x);
      },
    };
  }
  // lơ lửng
  const ms = 1400;
  return {
    ms, cuoi: 0.5,
    sau(p) {
      const x = kep(p);
      const w = 2 * Math.PI * 1.5, z = 3.6;
      // tới 0,5 nhanh rồi lắc nhẹ quanh 0,5
      return 0.5 * easeOutCubic(x * 2.2) + 0.08 * Math.exp(-z * x) * Math.sin(w * x) * kep(x * 4);
    },
  };
}

/** Cường độ phát quang khi bật đèn UV: tăng dần (ống đèn nóng lên), 0–1 theo thời gian t (ms). */
export function batDanUv(tMs: number, ms = 450): number {
  return easeOutCubic(tMs / ms);
}

// =====================================================================================================================
// Đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md), Đợt 0, A2. Mỗi số đo hiện trên màn (vạch khúc xạ, độ sáng
// phân cực, màu lưỡng sắc, cường độ UV) do MỘT hàm dưới đây tính; 3D, thị kính GL, SVG 2D và test cùng gọi.
// Không cấp phát trong vòng vẽ: hàm nhận `out` để ghi vào.
// =====================================================================================================================

// ---------- Kính phân cực ----------

/** δ mặc định (quy ước trình bày, quyết định 8): π → sin²(δ/2) = 1, đá dị hướng sáng hẳn ở 45°. */
export const DELTA_MAC_DINH = Math.PI;
/** Góc tấm trên (rad) khi bắt chéo. */
export const GOC_CHEO = Math.PI / 2;

/**
 * Độ sáng giữa hai kính phân cực, 0–1, tấm trên lệch tấm dưới góc `gocTren` (rad; π/2 = bắt chéo, 0 = song song).
 *   I = cos²β − sin2θ · sin2(θ − β) · sin²(δ/2)
 * Bắt chéo: sin²2θ·sin²(δ/2) (Malus, như sangPhanCuc). Song song: 1 − sin²2θ·sin²(δ/2). Đẳng hướng (δ = 0): cos²β.
 * `theta` (rad): hướng rung của đá so với tấm dưới. ADR / lượt vẽ đá theo điểm: truyền θ + φ của điểm đó.
 * diHuong null (bài không ghi) → null: không vẽ sáng/tối, UI không cho ghi (bỏ hằng 0,3 cũ).
 */
export function doSangPhanCucDu(theta: number, gocTren: number, diHuong: boolean | null, delta = DELTA_MAC_DINH): number | null {
  if (diHuong == null) return null;
  const cb = Math.cos(gocTren);
  if (!diHuong) return cb * cb;
  const sd = Math.sin(delta / 2);
  return kep(cb * cb - Math.sin(2 * theta) * Math.sin(2 * (theta - gocTren)) * sd * sd);
}

/** Nấc khoá tấm trên (quyết định 3): trong `nac` độ quanh 0° hoặc 90° thì hút về đúng nấc. Vào/ra theo độ, kẹp 0–90. */
export function khoaGocTren(gocDo: number, nac = 4): number {
  const g = kep(gocDo, 0, 90);
  if (g <= nac) return 0;
  if (g >= 90 - nac) return 90;
  return g;
}
/** Tên nấc của góc tấm trên (độ): 'cheo' | 'song-song' | null (giữa hai nấc). */
export const nacGocTren = (gocDo: number): 'cheo' | 'song-song' | null =>
  gocDo >= 90 - 1e-6 ? 'cheo' : gocDo <= 1e-6 ? 'song-song' : null;

// ---------- Khúc xạ kế ----------

export type DauVaoKhucXa = {
  /** Mép bóng thấp trên mẫu (QuanSat.ri.gt); null = bài không ghi chiết suất. */
  nThap: number | null;
  /** Lưỡng chiết trên mẫu (QuanSat.luongChiet); 0 / null = một vạch. */
  luongChiet: number | null;
  /** QuanSat.ri là { otl: true }: mọi vạch đá vượt thang. */
  vuotThang?: boolean;
  quangTinh: QuangTinh | null;
  /** nβ của đá lưỡng trục nếu bài ghi; thiếu thì hai vạch đứng yên, chỉ đổi độ đậm. */
  nBeta?: number | null;
  /** Tán sắc B–G bài ghi; null → ánh trắng chỉ nhoè, không tách màu. */
  tanSac: number | null;
  /** Chiết suất chất lỏng tiếp xúc = giới hạn thang (dữ liệu: dc.khucXaKe.gioiHan). */
  gioiHan: number;
  /** Bề rộng vùng mờ của vạch chất lỏng dưới giới hạn (bài Kiểm định 2: vạch mờ quanh giới hạn); mặc định 0,02. */
  rongChatLong?: number;
  /** Đo điểm (cabochon): một vạch nhoè, không đọc lưỡng chiết. */
  diem?: boolean;
};

export type KetQuaKhucXa = {
  /** Số vạch đá thấy được (0–2), sắp tăng dần trong n[0..so). */
  so: number;
  n: [number, number];
  /** Độ đậm (tương phản) mỗi vạch 0–1: không kính phân cực → 1; có kính → cos²/sin²(gócPC − gócĐá). */
  dam: [number, number];
  /** Kết quả âm: đá có chiết suất nhưng mọi vạch ≥ giới hạn; chỉ còn vạch chất lỏng. */
  am: boolean;
  /** Bài không ghi chiết suất. */
  khongDuLieu: boolean;
  chatLong: number;
  rongChatLong: number;
  /** Nửa bề rộng vùng chuyển của mép đá: natri 0,0005; ánh trắng 0,004 (có số tán sắc) / 0,008 (không); điểm 0,005. */
  doSac: number;
  /** Lệch vị trí mép theo kênh R, G, B (ánh trắng, Cauchy theo tanSac); natri hoặc không có số → 0. */
  lechMau: [number, number, number];
  /** Chênh hai vạch đang thấy (0 nếu một vạch). */
  chenh: number;
};

export const taoKetQuaKhucXa = (): KetQuaKhucXa => ({
  so: 0, n: [0, 0], dam: [0, 0], am: false, khongDuLieu: true, chatLong: 0, rongChatLong: 0.02,
  doSac: 0.0005, lechMau: [0, 0, 0], chenh: 0,
});

export const DO_SAC_NATRI = 0.0005;
/** Ánh trắng: mép nhoè gấp đôi đợt trước (#19, quy ước trình bày; bài: ánh trắng làm ranh giới kém sắc). */
export const DO_SAC_TRANG = 0.004;
export const DO_SAC_TRANG_KHONG_SO = 0.008;
export const DO_SAC_DIEM = 0.005;

/**
 * Vạch bóng khúc xạ kế (3.4). Góc tính bằng rad. `gocDa`: góc xoay đá trên lăng kính (bên gọi đã cộng góc ngẫu nhiên
 * của mẫu), `gocPC`: góc kính phân cực ở thị kính, null = không đặt kính.
 *   Đơn trục: ω đứng yên; ε′ = ω + (ε − ω)·sin²θ. Dấu + → ω = mép thấp; dấu − → ω = mép cao (scapolite: ε dưới ω).
 *   Lưỡng trục có nβ: vạch thấp đi nα → nβ, vạch cao nβ → nγ (cùng θ). Không nβ, hoặc đơn trục không rõ dấu
 *   (không đoán dấu): hai vạch đứng yên, chỉ đổi độ đậm.
 *   Kính phân cực: vạch thứ nhất (ω / nα) đậm cos²(gocPC − gocDa), vạch kia sin²(…).
 *   Vạch ≥ giới hạn chất lỏng bị bỏ; không còn vạch nào → am.
 */
export function vachKhucXa(ts: DauVaoKhucXa, gocDa: number, gocPC: number | null, den: 'natri' | 'trang',
  out: KetQuaKhucXa = taoKetQuaKhucXa()): KetQuaKhucXa {
  out.chatLong = ts.gioiHan;
  out.rongChatLong = ts.rongChatLong ?? 0.02;
  out.so = 0; out.am = false; out.chenh = 0;
  out.lechMau[0] = out.lechMau[1] = out.lechMau[2] = 0;
  out.khongDuLieu = ts.nThap == null && !ts.vuotThang;
  const trang = den === 'trang';
  out.doSac = ts.diem ? DO_SAC_DIEM
    : trang ? (ts.tanSac != null && ts.tanSac > 0 ? DO_SAC_TRANG : DO_SAC_TRANG_KHONG_SO) : DO_SAC_NATRI;
  if (trang) for (let k = 0; k < 3; k++) out.lechMau[k] = lechChietSuat(ts.tanSac, BUOC_SONG_RGB[k]!);
  if (ts.vuotThang) { out.am = true; return out; }
  if (ts.nThap == null) return out;

  const lo = ts.nThap;
  const bc = ts.luongChiet && ts.luongChiet > 0 && !ts.diem ? ts.luongChiet : 0;
  const haiVach = bc > 0;
  let a = lo, b = lo;
  if (haiVach) {
    const hi = lo + bc;
    const qt = ts.quangTinh;
    const s2 = Math.sin(gocDa) ** 2;
    if (qt?.loai === 'don-truc' && qt.dau === '+') { a = lo; b = lo + (hi - lo) * s2; }
    else if (qt?.loai === 'don-truc' && qt.dau === '-') { a = hi; b = hi + (lo - hi) * s2; }
    else if (qt?.loai === 'luong-truc' && ts.nBeta != null && ts.nBeta >= lo && ts.nBeta <= hi) {
      a = lo + (ts.nBeta - lo) * s2;
      b = ts.nBeta + (hi - ts.nBeta) * s2;
    } else { a = lo; b = hi; }
  }
  let da = 1, db = 1;
  if (haiVach && gocPC != null) {
    const c = Math.cos(gocPC - gocDa);
    da = c * c; db = 1 - da;
  }
  // a = vạch thứ nhất (ω / nα), b = vạch kia; sắp tăng dần, bỏ vạch vượt giới hạn
  const L = ts.gioiHan;
  if (!haiVach || Math.abs(a - b) < 1e-7) ghiVach(out, a, 1, L); // trùng nhau: một vạch
  else if (a <= b) { ghiVach(out, a, da, L); ghiVach(out, b, db, L); }
  else { ghiVach(out, b, db, L); ghiVach(out, a, da, L); }
  if (out.so === 0) out.am = true;
  if (out.so === 2) out.chenh = out.n[1] - out.n[0];
  return out;
}

function ghiVach(out: KetQuaKhucXa, n: number, d: number, L: number) {
  if (n < L && out.so < 2) { out.n[out.so] = n; out.dam[out.so] = d; out.so++; }
}

/** Kết quả âm (#9, quy ước trình bày): vùng sau vạch chất lỏng sáng không quá mức này; thang không có mép đá. */
export const TRAN_SANG_AM = 0.35;
/** Ánh trắng (#19, quy ước trình bày): ba kênh pha về độ sáng trung bình 50% để viền màu nhạt, không thành sọc cầu vồng. */
export const BAO_HOA_TRANG = 0.5;

/**
 * Độ sáng thị kính khúc xạ kế tại vị trí thang `x`, 0 = tối, 1 = sáng; kênh 0/1/2 = R/G/B (ánh trắng lệch mép theo
 * lechMau, rồi giảm bão hoà BAO_HOA_TRANG), bỏ trống = không tách màu. Thang tăng từ trên xuống; theo bài Kiểm định 2
 * ("vùng tối phía trên và vùng sáng phía dưới"): dưới chiết suất đá (phía trên thang) tối, trên chiết suất đá sáng
 * (phản xạ toàn phần); hai vạch → giữa sáng theo tỉ lệ độ đậm, mỗi mép có viền màu riêng.
 * Kết quả âm (đá có số nhưng mọi vạch vượt thang): cả thang tối, chỉ một vệt mờ của chất lỏng quanh `chatLong`
 * (gauss nửa rộng rongChatLong/2), sau vệt sáng mờ; không chỗ nào sáng hơn TRAN_SANG_AM. Bài không ghi chiết suất:
 * chỉ còn mép chất lỏng như cũ. Không cấp phát.
 */
export function matCatKhucXa(x: number, kq: KetQuaKhucXa, kenh?: 0 | 1 | 2): number {
  const l = kq.lechMau;
  if (kenh == null || (l[0] === l[1] && l[1] === l[2])) return matCatKenh(x, kq, kenh == null ? 0 : l[kenh]);
  const r = matCatKenh(x, kq, l[0]), g = matCatKenh(x, kq, l[1]), b = matCatKenh(x, kq, l[2]);
  const tb = (r + g + b) / 3;
  return tb + ((kenh === 0 ? r : kenh === 1 ? g : b) - tb) * BAO_HOA_TRANG;
}

function matCatKenh(x: number, kq: KetQuaKhucXa, lech: number): number {
  const r = Math.max(1e-4, kq.rongChatLong);
  if (kq.am && kq.so === 0) {
    const s = r / 2, u = (x - kq.chatLong) / s;
    const vet = Math.exp(-0.5 * u * u);
    const sau = 0.5 * easeInOut((x - kq.chatLong + r / 2) / r);
    return TRAN_SANG_AM * Math.max(vet, sau);
  }
  let I = 1;
  if (kq.so > 0) {
    let s = 0, t = 0;
    const d = kq.doSac;
    for (let i = 0; i < kq.so; i++) {
      const w = kq.dam[i]!;
      s += w * (1 - easeInOut((x - (kq.n[i]! + lech) + d) / (2 * d)));
      t += w;
    }
    I = t > 1e-6 ? s / t : 1;
  }
  // I·L là phần TỐI-hoá ngược (sáng phía chiết suất thấp); độ sáng thật là phần bù.
  return 1 - I * (1 - easeInOut((x - kq.chatLong + r) / r));
}

/** Đốm giọt dầu khi đo điểm (#19), đơn vị khung thị kính (khung 100, thang y% = 6 + (n − a)/(b − a)·88). */
export const DOM_DIEM_RONG = 14;
export const DOM_DIEM_CAO = 8;
/** Nền thị kính lúc đo điểm: thang sáng đều mờ (quy ước trình bày). */
export const NEN_DIEM = 0.3;

/** Nửa chiều cao đốm tính theo chiết suất, cho cửa sổ thang [a, b]. */
export const nuaCaoDiem = (a: number, b: number) => ((DOM_DIEM_CAO / 2) / 88) * (b - a);

/**
 * Độ sáng thị kính đo điểm tại điểm khung (xKhung, yKhung) (0–100), cửa sổ thang [a, b], đốm đặt tại chiết suất
 * `chi` (vị trí đầu người nhìn = sợi chỉ). Trong đốm, mỗi hàng sáng theo matCatKhucXa của chiết suất hàng đó: đốm ở dưới
 * chiết suất đá tối cả, trên sáng cả, ngay tại thì nửa trên tối nửa dưới sáng. Ngoài đốm: NEN_DIEM. Mép đốm mềm
 * (nội suy trong 15% bán kính cuối). Không cấp phát.
 */
export function doSangDiem(xKhung: number, yKhung: number, a: number, b: number, chi: number, kq: KetQuaKhucXa,
  kenh?: 0 | 1 | 2): number {
  const n = a + ((yKhung - 6) / 88) * (b - a);
  const u = (xKhung - 50) / (DOM_DIEM_RONG / 2);
  const v = (n - chi) / Math.max(1e-9, nuaCaoDiem(a, b));
  const r = Math.sqrt(u * u + v * v);
  const trong = 1 - easeInOut((r - 0.85) / 0.15);
  if (trong <= 0) return NEN_DIEM;
  return NEN_DIEM + (matCatKhucXa(n, kq, kenh) - NEN_DIEM) * trong;
}

// ---------- Kính lưỡng sắc, đá đổi màu theo hướng nhìn ----------

/** sRGB hex ('#rrggbb' hoặc '#rgb') → RGB tuyến tính 0–1 ghi vào out[o..o+2]. */
export function hexSangTuyenTinh(hex: string, out: Float32Array | number[], o = 0): void {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = h[0]! + h[0] + h[1] + h[1] + h[2] + h[2];
  const v = parseInt(h.slice(0, 6), 16) || 0;
  for (let k = 0; k < 3; k++) {
    const c = ((v >> (16 - 8 * k)) & 255) / 255;
    out[o + k] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }
}

/** RGB tuyến tính → sRGB hex. */
export function tuyenTinhSangHex(r: number, g: number, b: number): string {
  const m = (c: number) => {
    const x = kep(c);
    const s = x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055;
    return Math.round(s * 255).toString(16).padStart(2, '0');
  };
  return `#${m(r)}${m(g)}${m(b)}`;
}

/**
 * Màu hai ô kính lưỡng sắc (3.6). `O`, `E`: màu hai trục (RGB tuyến tính, chỉ số 0..2). Ô 1 = k·O + (1−k)·E,
 * ô 2 = (1−k)·O + k·E với k = cos²(θ − φ): chênh giữa hai ô ∝ |cos 2(θ − φ)|, lặp mỗi 90°, bằng 0 ở 45°.
 * `tuongPhan` (quyết định 8) kéo hai màu trục về trung bình của chúng. Trả |cos 2(θ − φ)|·tuongPhan.
 * Đá không đa sắc / đẳng hướng: truyền O = E (hai ô luôn bằng nhau).
 */
export function oLuongSac(O: ArrayLike<number>, E: ArrayLike<number>, theta: number, phi: number, tuongPhan: number,
  o1: Float32Array | number[], o2: Float32Array | number[]): number {
  const c = Math.cos(theta - phi);
  const k = c * c;
  const tp = kep(tuongPhan);
  for (let i = 0; i < 3; i++) {
    const tb = (O[i]! + E[i]!) / 2;
    const oo = tb + (O[i]! - tb) * tp, ee = tb + (E[i]! - tb) * tp;
    o1[i] = k * oo + (1 - k) * ee;
    o2[i] = (1 - k) * oo + k * ee;
  }
  return Math.abs(Math.cos(2 * (theta - phi))) * tp;
}

/**
 * Độ tương phản hai ô (và màu đá theo hướng) từ cường độ đa sắc theo chữ bài (CUONG_DO_CHU, quyết định 8). Màu trục đã
 * là chữ bài ("vàng nhạt" / "vàng"), nên không kéo về trung bình quá mạnh: sàn 0,4 để "yếu" vẫn phân biệt được
 * (kế hoạch 3.6: ΔE ≥ 4), "rất mạnh" giữ đúng màu bài. Quy ước trình bày, không phải số đo. null = bài không ghi mức → 1.
 */
export const TUONG_PHAN_SAN = 0.4;
export const tuongPhanDaSac = (cuong: number | null | undefined): number =>
  cuong == null ? 1 : TUONG_PHAN_SAN + (1 - TUONG_PHAN_SAN) * kep(cuong);

/** Cặp trục thấy được của đá ba màu theo hướng đá (0, 1, 2): XY, YZ, XZ. Đổi hướng đá → đổi cặp. */
export const CAP_BA_MAU: readonly (readonly [number, number])[] = [[0, 1], [1, 2], [0, 2]];

/**
 * Màu thân đá nhìn theo hướng v (hệ trục đá, không cần chuẩn hoá), ánh sáng không phân cực (3.6 "đá đổi màu khi
 * xoay"): trọng số trục i = (1 − v̂ᵢ²)/2 (tổng = 1). `mau`: 3 màu trục X, Y, Z liền nhau (9 số, RGB tuyến tính);
 * đơn trục: X = Y = O, Z = E (trục c). `tuongPhan` kéo về trung bình. Ghi vào out[0..2]. Shader của A3 dùng đúng
 * công thức này (test so với hàm này).
 */
export function mauTheoHuongNhin(vx: number, vy: number, vz: number, mau: ArrayLike<number>, tuongPhan: number,
  out: Float32Array | number[]): void {
  const l2 = vx * vx + vy * vy + vz * vz || 1;
  const w0 = (1 - (vx * vx) / l2) / 2, w1 = (1 - (vy * vy) / l2) / 2, w2 = (1 - (vz * vz) / l2) / 2;
  const tp = kep(tuongPhan);
  for (let k = 0; k < 3; k++) {
    const tb = (mau[k]! + mau[3 + k]! + mau[6 + k]!) / 3;
    const x = tb + (mau[k]! - tb) * tp, y = tb + (mau[3 + k]! - tb) * tp, z = tb + (mau[6 + k]! - tb) * tp;
    out[k] = w0 * x + w1 * y + w2 * z;
  }
}

// ---------- Đèn UV ----------

/**
 * Quy ước trình bày chữ → cường độ (quyết định 8; không phải số đo, không ghi sổ). A1 tách chữ trong bài rồi gọi
 * cuongDoUv; bài không ghi mức thì 'vua'.
 */
export const CUONG_DO_CHU = { 'rat-manh': 1, manh: 0.8, vua: 0.55, yeu: 0.3, 'rat-yeu': 0.18 } as const;
export type MucCuongDo = keyof typeof CUONG_DO_CHU;
/** "Mạnh hơn dưới sóng X": sóng kia nhân hệ số này. */
export const HE_SO_SONG_KIA = 0.6;
/** Màu phát quang khi bài không nêu màu (3.8). */
export const MAU_PQ_KHONG_RO = '#e9efff';

/**
 * Cường độ phát quang dưới một sóng. `song` = sóng đang bật, `manhHonDuoi` = sóng bài ghi "mạnh hơn dưới …"
 * (null = bài không so). Ví dụ "vàng yếu, mạnh hơn dưới sóng dài": dài 0,3; ngắn 0,18.
 */
export function cuongDoUv(muc: MucCuongDo | null, song: 'dai' | 'ngan', manhHonDuoi: 'dai' | 'ngan' | null = null): number {
  const c = CUONG_DO_CHU[muc ?? 'vua'];
  return manhHonDuoi && manhHonDuoi !== song ? c * HE_SO_SONG_KIA : c;
}

/** Lân quang sau khi tắt đèn t giây: e^(−t/τ); τ ≤ 0 → 0. */
export function lanQuangSau(tGiay: number, tau: number): number {
  return tau > 0 ? Math.exp(-Math.max(0, tGiay) / tau) : 0;
}

/** Độ → rad (UI dùng thang độ, hàm thuần dùng rad). */
export const doSangRad = (d: number) => (d * Math.PI) / 180;

// =====================================================================================================================
// Đợt "hình trong dụng cụ" (docs/3d/hinh-trong-dung-cu/ke-hoach.md), A2. Hàm thuần, không import three, có test node.
// =====================================================================================================================

// ---------- Màu: sRGB tuyến tính ↔ CIELAB (D65), ΔE76 ----------

const XN = 0.95047, YN = 1, ZN = 1.08883;
const E_LAB = 216 / 24389, K_LAB = 24389 / 27;
const fLab = (t: number) => (t > E_LAB ? Math.cbrt(t) : (K_LAB * t + 16) / 116);
const fLabNguoc = (f: number) => (f * f * f > E_LAB ? f * f * f : (116 * f - 16) / K_LAB);

/** RGB tuyến tính (0–1) → Lab D65, ghi out[o..o+2] = L, a, b. */
export function tuyenTinhSangLab(r: number, g: number, b: number, out: Float32Array | number[], o = 0): void {
  const X = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b;
  const Y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const Z = 0.0193339 * r + 0.119192 * g + 0.9503041 * b;
  const fx = fLab(X / XN), fy = fLab(Y / YN), fz = fLab(Z / ZN);
  out[o] = 116 * fy - 16;
  out[o + 1] = 500 * (fx - fy);
  out[o + 2] = 200 * (fy - fz);
}

/** Lab D65 → RGB tuyến tính, KHÔNG kẹp (bên gọi tự xử lý ngoài gam). Ghi out[o..o+2]. */
export function labSangTuyenTinh(L: number, a: number, b: number, out: Float32Array | number[], o = 0): void {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200;
  const X = XN * fLabNguoc(fx), Y = YN * fLabNguoc(fy), Z = ZN * fLabNguoc(fz);
  out[o] = 3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  out[o + 1] = -0.969266 * X + 1.8760108 * Y + 0.041556 * Z;
  out[o + 2] = 0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
}

/** ΔE76 (khoảng cách Lab) giữa hai màu sRGB hex. */
export function deltaE76Hex(h1: string, h2: string): number {
  const c = [0, 0, 0, 0, 0, 0];
  hexSangTuyenTinh(h1, c, 0); hexSangTuyenTinh(h2, c, 3);
  const l = [0, 0, 0, 0, 0, 0];
  tuyenTinhSangLab(c[0]!, c[1]!, c[2]!, l, 0); tuyenTinhSangLab(c[3]!, c[4]!, c[5]!, l, 3);
  return Math.hypot(l[0]! - l[3]!, l[1]! - l[4]!, l[2]! - l[5]!);
}

// ---------- #7 Kính lưỡng sắc: ΔE đích theo mức chữ bài ----------

/**
 * ΔE76 đích giữa hai ô kính lưỡng sắc (ở góc chênh lớn nhất) theo mức chữ bài. QUY ƯỚC TRÌNH BÀY (cùng loại quyết định
 * 8), không phải số đo, không ghi sổ: để "yếu" luôn ít khác màu hơn "mạnh", bất kể hai tên màu trong bài xa hay gần.
 */
export const DE_DICH = { 'rat-yeu': 5, yeu: 8, vua: 16, manh: 28, 'rat-manh': 40 } as const;
/** Sai số chấp nhận quanh đích (tiêu chí kế hoạch mục 4). */
export const DE_SAI_SO = 0.15;
/** Đẩy các màu ra xa nhau tối đa bấy nhiêu lần (màu bài ghi gần nhau): tránh biến "không màu" thành màu gắt. */
export const DE_DAY_TOI_DA = 3;

const MUC_TANG: readonly MucCuongDo[] = ['rat-yeu', 'yeu', 'vua', 'manh', 'rat-manh'];

/**
 * ΔE đích theo cường độ (số 0–1 của CUONG_DO_CHU / cuongTheoChu; "yếu đến vừa" = trung bình hai mức) hoặc tên mức.
 * Nội suy tuyến tính giữa (0,18 → 5), (0,3 → 8), (0,55 → 16), (0,8 → 28), (1 → 40); ngoài khoảng thì kẹp.
 */
export function deltaEDich(cuong: number | MucCuongDo): number {
  if (typeof cuong === 'string') return DE_DICH[cuong];
  if (cuong <= CUONG_DO_CHU[MUC_TANG[0]!]) return DE_DICH[MUC_TANG[0]!];
  for (let i = 1; i < MUC_TANG.length; i++) {
    const m0 = MUC_TANG[i - 1]!, m1 = MUC_TANG[i]!;
    const c0 = CUONG_DO_CHU[m0], c1 = CUONG_DO_CHU[m1];
    if (cuong <= c1) return DE_DICH[m0] + ((cuong - c0) / (c1 - c0)) * (DE_DICH[m1] - DE_DICH[m0]);
  }
  return DE_DICH['rat-manh'];
}

/**
 * Kéo (hoặc đẩy) các màu trục (2 hoặc 3, sRGB hex) quanh màu trung bình của chúng trong Lab, để ΔE76 lớn nhất giữa
 * hai màu bất kỳ bằng `dich` (trong ±DE_SAI_SO, thường sát hơn nhiều). Giữ màu trung bình (sắc độ chung của đá), chỉ
 * đổi độ xa nhau. Ra ngoài gam sRGB thì kẹp rồi tìm nhị phân lại hệ số. Màu trùng nhau (ΔE ≈ 0) → trả nguyên. Đẩy tối
 * đa DE_DAY_TOI_DA lần (khi đó có thể chưa tới đích). Một lần mỗi ca (≤ 32 lượt thử), không gọi trong vòng vẽ.
 * Kết quả dùng với tuongPhan = 1.
 */
export function keoMauTheoDeltaE(mau: readonly string[], dich: number): string[] {
  const n = mau.length;
  if (n < 2 || !(dich > 0)) return [...mau];
  const lab: number[] = new Array(n * 3).fill(0);
  const rgb = [0, 0, 0];
  for (let i = 0; i < n; i++) { hexSangTuyenTinh(mau[i]!, rgb); tuyenTinhSangLab(rgb[0]!, rgb[1]!, rgb[2]!, lab, 3 * i); }
  const tb = [0, 0, 0];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) tb[k] = tb[k]! + lab[3 * i + k]! / n;
  const ra: number[] = new Array(n * 3).fill(0);
  const l2: number[] = new Array(n * 3).fill(0);
  // màu ở hệ số k (đã kẹp gam) ghi vào `ra` (RGB tuyến tính); trả ΔE lớn nhất giữa các cặp
  const thu = (k: number): number => {
    for (let i = 0; i < n; i++) {
      labSangTuyenTinh(tb[0]! + (lab[3 * i]! - tb[0]!) * k, tb[1]! + (lab[3 * i + 1]! - tb[1]!) * k,
        tb[2]! + (lab[3 * i + 2]! - tb[2]!) * k, ra, 3 * i);
      for (let c = 0; c < 3; c++) ra[3 * i + c] = kep(ra[3 * i + c]!);
      tuyenTinhSangLab(ra[3 * i]!, ra[3 * i + 1]!, ra[3 * i + 2]!, l2, 3 * i);
    }
    let m = 0;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      m = Math.max(m, Math.hypot(l2[3 * i]! - l2[3 * j]!, l2[3 * i + 1]! - l2[3 * j + 1]!, l2[3 * i + 2]! - l2[3 * j + 2]!));
    }
    return m;
  };
  const goc = thu(1);
  if (goc < 1e-6) return [...mau];
  let k = Math.min(dich / goc, DE_DAY_TOI_DA);
  let d = thu(k);
  if (Math.abs(d - dich) > 0.01 * dich) {
    // kẹp gam làm lệch: ΔE tăng theo k, tìm nhị phân trên [0, DE_DAY_TOI_DA]
    let lo = 0, hi = DE_DAY_TOI_DA;
    if (thu(hi) <= dich) lo = hi;
    else for (let it = 0; it < 30 && hi - lo > 1e-5; it++) {
      const m = (lo + hi) / 2;
      if (thu(m) < dich) lo = m; else hi = m;
    }
    k = (lo + hi) / 2;
    d = thu(k);
  }
  const kq: string[] = [];
  for (let i = 0; i < n; i++) kq.push(tuyenTinhSangHex(ra[3 * i]!, ra[3 * i + 1]!, ra[3 * i + 2]!));
  return kq;
}

/**
 * Màu trục kính lưỡng sắc theo mức chữ bài. `cuong` null (bài không ghi mức) → giữ nguyên màu bài. Dùng thay cho
 * tuongPhanDaSac: màu trả về đi với tuongPhan = 1 (oLuongSac, mauTheoHuongNhin, DaSac3D.tuongPhan).
 */
export function mauDaSacTheoMuc(mau: readonly string[], cuong: number | MucCuongDo | null | undefined): string[] {
  return cuong == null ? [...mau] : keoMauTheoDeltaE(mau, deltaEDich(cuong));
}

// ---------- #11 Kính lưỡng sắc: hệ số theo hướng nhìn ----------

/** Ba góc (độ) giữa hướng nhìn và trục c của đá đơn trục ở ba hướng "Đổi hướng": vuông góc, 45°, dọc trục. */
export const GOC_HUONG_DON_TRUC = [90, 45, 0] as const;
/**
 * Đá lưỡng trục: ba hướng cho ba mức chênh khác nhau, không hướng nào bằng 0. QUY ƯỚC TRÌNH BÀY (hướng ngẫu nhiên
 * hiếm khi trùng trục quang); số không phải đo.
 */
export const HE_SO_LUONG_TRUC = [1, 0.8, 0.6] as const;

const HOAN_VI_3: readonly (readonly [number, number, number])[] = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
const viTri = (huong: number, hat: number) =>
  HOAN_VI_3[((Math.floor(hat) % 6) + 6) % 6]![((Math.floor(huong) % 3) + 3) % 3]!;

/**
 * Góc (rad) giữa hướng nhìn và trục c ở hướng `huong` (0, 1, 2) của đá đơn trục; thứ tự ba góc xáo theo `hat`
 * (hạt giống ca, số nguyên). Dùng cho #11 và độ tách nhân đôi (#14). Đá khác: π/2.
 */
export function gocTrucCHuong(qt: QuangTinh | null | undefined, huong: number, hat = 0): number {
  if (qt?.loai !== 'don-truc') return Math.PI / 2;
  return doSangRad(GOC_HUONG_DON_TRUC[viTri(huong, hat)]!);
}

/**
 * Hệ số nhân vào chênh màu hai ô kính lưỡng sắc ở hướng `huong` (0, 1, 2), xáo theo `hat` (hạt giống ca).
 * - Đơn trục (bài ghi): sin²(góc với trục c): vuông góc 1, 45° 0,5, dọc trục c 0 (hai ô bằng nhau, chỉ có tia thường).
 * - Lưỡng trục (bài ghi): HE_SO_LUONG_TRUC xáo theo hạt, ba mức khác nhau, đều > 0.
 * - Đẳng hướng: 0.
 * - Quang tính suy từ hệ tinh thể (`suy`) hoặc không có: 1 ở cả ba hướng (không thêm hiện tượng bài không ghi).
 * Nhân vào tuongPhan (oLuongSac) sau khi đã kéo màu theo mauDaSacTheoMuc.
 */
export function heSoHuong(qt: QuangTinh | null | undefined, huong: number, hat = 0): number {
  if (!qt || qt.suy) return 1;
  if (qt.loai === 'dang-huong') return 0;
  const h = viTri(huong, hat);
  if (qt.loai === 'luong-truc') return HE_SO_LUONG_TRUC[h]!;
  const s = Math.sin(doSangRad(GOC_HUONG_DON_TRUC[h]!));
  const v = s * s;
  return v < 1e-12 ? 0 : v;
}

// ---------- #14 Kính lúp: độ tách nhân đôi cạnh giác ----------

/**
 * Px CSS tách hai ảnh của cạnh giác đáy cho mỗi đơn vị lưỡng chiết, ở phóng 1×. QUY ƯỚC TRÌNH BÀY, chọn để zircon
 * (0,059) tách ≈ 3,5 px và peridot (0,036) ≈ 2,2 px ở phóng 2,5× (kế hoạch #14); không phải số đo.
 */
export const HE_SO_NHAN_DOI = 24;

/**
 * Độ tách nhân đôi (px CSS) = HE_SO_NHAN_DOI · luongChiet · |sin(góc trục c, hướng nhìn)| · phóng.
 * Chỉ khi bài ghi nhân đôi (`nhanDoi`) và có số lưỡng chiết; không thì 0 (kim cương, spinel). `gocTrucCV` rad.
 */
export function doTachNhanDoi(luongChiet: number | null | undefined, gocTrucCV: number, phong: number,
  nhanDoi = true): number {
  if (!nhanDoi || !luongChiet || luongChiet <= 0 || !(phong > 0)) return 0;
  return HE_SO_NHAN_DOI * luongChiet * Math.abs(Math.sin(gocTrucCV)) * phong;
}

// ---------- #20 Kính phân cực: quả cầu hội tụ (hình giao thoa) ----------

export type LoaiGiaoThoa = 'dang-huong' | 'don-truc' | 'luong-truc' | 'mat-bo';

/** Tham số hình giao thoa. QUY ƯỚC TRÌNH BÀY: số vòng, khoảng cách hai mắt trục, độ quay tâm không lấy từ bài. */
export type ThamSoGiaoThoa = {
  /** Số vòng tối từ tâm ra mép đĩa. Mặc định 3. */
  vong?: number;
  /** Góc bàn xoay (rad). Đơn trục: chữ thập không đổi; lưỡng trục: hai nhánh hyperbol quay theo và mở ra. */
  xoay?: number;
  /** Lưỡng trục: nửa khoảng cách hai mắt trục theo bán kính đĩa, 0–1. Mặc định 0,45. */
  tachTruc?: number;
  /** Mắt bò (thạch anh, quay mặt phẳng phân cực): góc quay ở tâm (rad). Mặc định 1,1. */
  quayTam?: number;
};

/**
 * Cường độ giữa hai kính bắt chéo tại (x, y) trong đĩa thị trường (bán kính 1, tâm 0), 0–1. Ngoài đĩa: 0.
 *   I = sin²(2ψ) · sin²(δ/2), ψ = hướng rung so với kính dưới.
 * - Đơn trục (nhìn dọc trục c): ψ = góc phương vị, δ = 2π·vong·r² → chữ thập tối + vòng tối đồng tâm.
 * - Lưỡng trục (nhìn theo đường phân giác nhọn): hai mắt trục ở ±tachTruc trên trục đã xoay; ψ = trung bình hai góc
 *   tới hai mắt trục (quy tắc Biot–Fresnel), δ ∝ r₁·r₂ → hai nhánh tối qua hai mắt trục (thẳng chữ thập ở xoay 0,
 *   tách thành hai hyperbol khi xoay), vòng dạng số 8 quanh mắt trục.
 * - Mắt bò: như đơn trục nhưng tâm không có chữ thập: trong vòng thứ nhất sáng sin²(quayTam), chữ thập bắt đầu từ
 *   ngoài vòng đó (hoà trộn mềm, quy ước trình bày).
 * - Đẳng hướng: 0.
 * Shader của A6 dùng đúng công thức này (test so với hàm này).
 */
export function cuongDoGiaoThoa(x: number, y: number, loai: LoaiGiaoThoa, ts: ThamSoGiaoThoa = {}): number {
  const r2 = x * x + y * y;
  if (r2 > 1 || loai === 'dang-huong') return 0;
  const N = ts.vong ?? 3;
  const xoay = ts.xoay ?? 0;
  if (loai === 'luong-truc') {
    const d = ts.tachTruc ?? 0.45;
    const cx = Math.cos(xoay) * d, cy = Math.sin(xoay) * d;
    const x1 = x - cx, y1 = y - cy, x2 = x + cx, y2 = y + cy;
    const psi = (Math.atan2(y1, x1) + Math.atan2(y2, x2)) / 2;
    const tich = Math.sqrt(x1 * x1 + y1 * y1) * Math.sqrt(x2 * x2 + y2 * y2);
    const sd = Math.sin((Math.PI * N * tich) / (1 + d * d));
    const s2 = Math.sin(2 * psi);
    return s2 * s2 * sd * sd;
  }
  const s2 = Math.sin(2 * Math.atan2(y, x));
  const sd = Math.sin(Math.PI * N * r2);
  const uni = s2 * s2 * sd * sd;
  if (loai === 'don-truc') return uni;
  // mắt bò: vòng tối thứ nhất ở r² = 1/N
  const t = r2 * N;
  const w = Math.exp(-2.5 * t * t);
  const q = Math.sin(ts.quayTam ?? 1.1);
  return (1 - w) * uni + w * q * q;
}

// ---------- #17 Kính phân cực: nhiễu kéo dãn cho ADR (bản CPU, cho 2D/Xưởng) ----------

const bam2 = (i: number, j: number, hat: number) => {
  let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(hat | 0, 1274126177)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/**
 * Nhiễu giá trị 2D (0–1) kéo dãn dọc trục góc `gocTruc` (rad) `keo` lần: vệt căng dài kiểu lưỡng chiết dị thường.
 * `tanSo` = số ô nhiễu trên một đơn vị theo chiều ngang trục. Cùng `hat` → cùng hình. Không cấp phát.
 */
export function nhieuKeoDan(x: number, y: number, gocTruc: number, keo: number, hat = 0, tanSo = 6): number {
  const c = Math.cos(gocTruc), s = Math.sin(gocTruc);
  const u = ((x * c + y * s) * tanSo) / Math.max(1, keo);
  const v = (-x * s + y * c) * tanSo;
  const i = Math.floor(u), j = Math.floor(v);
  const fu = u - i, fv = v - j;
  const su = fu * fu * (3 - 2 * fu), sv = fv * fv * (3 - 2 * fv);
  const a = bam2(i, j, hat), b = bam2(i + 1, j, hat), e = bam2(i, j + 1, hat), d = bam2(i + 1, j + 1, hat);
  return a + (b - a) * su + (e - a) * sv + (a - b - e + d) * su * sv;
}
