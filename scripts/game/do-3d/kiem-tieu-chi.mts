// A10 (đợt hiệu ứng 3D): kiểm NGHIỆM THU các tiêu chí số của docs/phien-ban/hieu-ung-3d-ke-hoach.md (mục 1 và
// "Đo riêng" ở 3.4–3.8) trên hàm thuần của A1/A2. Khác test đơn vị của A2 (cong-thuc.test.ts): ở đây chỉ chép
// tiêu chí của kế hoạch, không biết cách hàm làm.
//
// Dùng: node scripts/game/do-3d/kiem-tieu-chi.mts [--khong-chan] [--ghi moc/<ten>.json]
// Mỗi tiêu chí: ĐẠT / TRƯỢT / CHƯA CÓ (hàm chưa viết hoặc đổi tên: không tính trượt, in để biết).
// Thoát mã 1 khi có TRƯỢT (trừ --khong-chan).
import { readFileSync, writeFileSync } from 'node:fs';
import { deltaE2000, rgbSangLab } from './mau.mts';
import { docTatCaBai, kyVong, layHang } from './doc-bai.mts';
import { ganNapTs } from './nap-ts.mts';

const doiSo = process.argv.slice(2);
const khongChan = doiSo.includes('--khong-chan');
const iGhi = doiSo.indexOf('--ghi');
const fileGhi = iGhi >= 0 ? doiSo[iGhi + 1] : null;

type Ket = { nhom: string; ten: string; trangThai: 'dat' | 'truot' | 'chua-co'; chiTiet?: string };
const ket: Ket[] = [];
const nap = async (p: string): Promise<Record<string, any>> => {
  try { return await import(new URL(p, import.meta.url).href); } catch { return {}; }
};
/** Chạy tiêu chí; thiếu hàm → chưa có; ném lỗi → trượt. `f` trả true/false hoặc [ok, chiTiet]. */
function tc(nhom: string, ten: string, can: unknown[], f: () => boolean | [boolean, string]) {
  if (can.some((x) => typeof x !== 'function' && x === undefined)) { ket.push({ nhom, ten, trangThai: 'chua-co' }); return; }
  try {
    const r = f();
    const [ok, ct] = Array.isArray(r) ? r : [r, undefined];
    ket.push({ nhom, ten, trangThai: ok ? 'dat' : 'truot', chiTiet: ct });
  } catch (e) {
    ket.push({ nhom, ten, trangThai: 'truot', chiTiet: `ném lỗi: ${(e as Error).message}` });
  }
}
const rad = (d: number) => (d * Math.PI) / 180;
const so = (x: number, k = 4) => x.toFixed(k);

// Module của src/ import không đuôi (Vite): móc nạp thêm .ts để node đọc được hieu-ung/index.ts, phan-cuc-da.ts…
ganNapTs();
const ct = await nap('../../../src/3d/hieu-ung/cong-thuc.ts');
const ts = await nap('../../../src/3d/da/tan-sac.ts');
const vl = await nap('../../../src/3d/ban/dung-cu/chat-long-vat-ly.ts');
const ban = await nap('../../../src/game/ban.ts');
const mds = await nap('../../../src/game/mau-da-sac.ts');
const hu = await nap('../../../src/3d/hieu-ung/index.ts');
const pcd = await nap('../../../src/3d/da/phan-cuc-da.ts');
const tkgl = await nap('../../../src/3d/ban/thi-kinh-gl.ts');
const kn = await nap('../../../src/3d/nen/kha-nang.ts');
const hk = await nap('../../../src/3d/nen/hau-ky.ts');
const lbt = await nap('../../../src/3d/da/lop-bao-the.ts');
/** Hằng của ban-tham-dinh.ts (giao diện, cần DOM nên không import được): đọc thẳng từ mã nguồn. */
const nguonUi = (() => { try { return readFileSync(new URL('../../../src/game/ban-tham-dinh.ts', import.meta.url), 'utf8'); } catch { return ''; } })();
const soTrongUi = (re: RegExp): number | undefined => { const m = nguonUi.match(re); return m ? Function(`return (${m[1]!.replace('Math.PI', String(Math.PI))})`)() : undefined; };
const DELTA_UI = {
  diHuong: soTrongUi(/const DELTA_DI_HUONG = ([^;]+);/),
  adr: soTrongUi(/const DELTA_ADR = \{ thuong: ([\d.]+)/),
  adrYeu: soTrongUi(/const DELTA_ADR = \{[^}]*yeu: ([\d.]+)/),
};

// ---------- 3.5 Kính phân cực ----------
{
  const f = ct.doSangPhanCucDu as ((t: number, g: number, d: boolean | null, delta?: number) => number | null) | undefined;
  const N = 'phân cực';
  tc(N, 'dị hướng bắt chéo: I ≤ 0,02 ở 0/90/180/270°, ≥ 0,95·max ở 45°', [f], () => {
    const tat = [0, 90, 180, 270].map((d) => f!(rad(d), Math.PI / 2, true)!);
    let max = 0;
    for (let d = 0; d <= 360; d += 0.5) max = Math.max(max, f!(rad(d), Math.PI / 2, true)!);
    const s45 = f!(rad(45), Math.PI / 2, true)!;
    return [tat.every((x) => x <= 0.02) && s45 >= 0.95 * max, `tắt ${tat.map((x) => so(x, 3)).join('/')}, 45° ${so(s45, 3)}, max ${so(max, 3)}`];
  });
  tc(N, 'đẳng hướng: bắt chéo 0, song song 1, mọi góc đá', [f], () => {
    const ok = [0, 30, 45, 77].every((d) => Math.abs(f!(rad(d), Math.PI / 2, false)!) < 1e-9 && Math.abs(f!(rad(d), 0, false)! - 1) < 1e-9);
    return ok;
  });
  tc(N, 'song song + bắt chéo = 1 (đá dị hướng, δ mặc định)', [f], () => {
    let lech = 0;
    for (let d = 0; d < 360; d += 7) lech = Math.max(lech, Math.abs(f!(rad(d), 0, true)! + f!(rad(d), Math.PI / 2, true)! - 1));
    return [lech < 1e-9, `lệch lớn nhất ${lech.toExponential(1)}`];
  });
  tc(N, 'bài không ghi (diHuong null) → null, không cho đo', [f], () => f!(0.3, Math.PI / 2, null) === null);
  tc(N, 'khớp hàm V15 sangPhanCuc (2D cũ) ±0,01 khi bắt chéo', [f, ct.sangPhanCuc], () => {
    let lech = 0;
    for (let d = 0; d < 360; d += 5) lech = Math.max(lech, Math.abs(f!(rad(d), Math.PI / 2, true)! - ct.sangPhanCuc(rad(d), true)));
    return [lech <= 0.01, `lệch ${so(lech)}`];
  });
  tc(N, 'nấc khoá tấm trên 0°/90° (quyết định 3)', [ct.khoaGocTren, ct.nacGocTren], () =>
    ct.khoaGocTren(2) === 0 && ct.khoaGocTren(88) === 90 && ct.khoaGocTren(45) === 45 && ct.nacGocTren(90) === 'cheo' && ct.nacGocTren(0) === 'song-song');
}

// ---------- 3.4 Khúc xạ kế ----------
{
  const f = ct.vachKhucXa as ((t: any, gd: number, gp: number | null, den: 'natri' | 'trang', out?: any) => any) | undefined;
  const N = 'khúc xạ kế';
  const thachAnh = { nThap: 1.544, luongChiet: 0.009, quangTinh: { loai: 'don-truc', dau: '+', suy: false }, tanSac: 0.013, gioiHan: 1.79 };
  const vach = (t: any, gd: number, gp: number | null = null, den: 'natri' | 'trang' = 'natri') => {
    const r = f!(t, rad(gd), gp === null ? null : rad(gp), den);
    return { so: r.so, n: [...r.n].slice(0, r.so), dam: [...r.dam].slice(0, r.so), am: r.am, lech: [...r.lechMau] as number[] };
  };
  tc(N, 'thạch anh 1,544/1,553 xoay 0→90°: ω lệch < 0,0005, ε′ đi hết 0,009', [f], () => {
    let omMin = 9, omMax = 0, epMin = 9, epMax = 0;
    for (let d = 0; d <= 90; d += 1) {
      const v = vach(thachAnh, d);
      const om = v.n[0]!, ep = v.n[v.so - 1]!;
      omMin = Math.min(omMin, om); omMax = Math.max(omMax, om); epMin = Math.min(epMin, ep); epMax = Math.max(epMax, ep);
    }
    return [omMax - omMin < 0.0005 && epMax - epMin >= 0.009 - 1e-9, `ω ${so(omMin)}–${so(omMax)}, ε′ ${so(epMin)}–${so(epMax)}`];
  });
  tc(N, 'kính phân cực 0°/90°: mỗi hướng một vạch, vạch kia < 10% tương phản', [f], () => {
    const a = vach(thachAnh, 90, 90), b = vach(thachAnh, 90, 180);
    const ok = (v: typeof a) => v.so === 2 && Math.max(...v.dam) >= 0.9 && Math.min(...v.dam) < 0.1;
    const khac = a.dam[0]! > 0.5 !== b.dam[0]! > 0.5;
    return [ok(a) && ok(b) && khac, `PC ∥: ${a.dam.map((x) => so(x, 2))}; PC ⊥: ${b.dam.map((x) => so(x, 2))}`];
  });
  tc(N, 'scapolite (đơn trục âm): ε dưới ω, ω đứng yên', [f], () => {
    const sc = { nThap: 1.540, luongChiet: 0.02, quangTinh: { loai: 'don-truc', dau: '-', suy: false }, tanSac: null, gioiHan: 1.79 };
    const v0 = vach(sc, 0), v90 = vach(sc, 90);
    // ω = mép cao: ở 0° chỉ thấy ω (một vạch 1,560); ở 90° ε = 1,540 nằm DƯỚI, ω vẫn 1,560.
    return [Math.abs(v0.n[v0.so - 1]! - 1.56) < 1e-6 && v90.so === 2 && Math.abs(v90.n[1]! - 1.56) < 1e-6 && v90.n[0]! < v90.n[1]!,
      `0°: ${v0.n.map((x) => so(x))}; 90°: ${v90.n.map((x) => so(x))}`];
  });
  tc(N, 'đẳng hướng: một vạch đứng yên', [f], () => {
    const sp = { nThap: 1.718, luongChiet: 0, quangTinh: { loai: 'dang-huong', dau: null, suy: false }, tanSac: 0.02, gioiHan: 1.79 };
    const ds = [0, 33, 90, 145].map((d) => vach(sp, d, d + 10));
    return ds.every((v) => v.so === 1 && Math.abs(v.n[0]! - 1.718) < 1e-9);
  });
  tc(N, 'đá > 1,79: chỉ còn vạch chất lỏng (kết quả âm)', [f], () => {
    const z = vach({ nThap: 1.925, luongChiet: 0.059, quangTinh: { loai: 'don-truc', dau: '+', suy: false }, tanSac: 0.039, gioiHan: 1.79 }, 40);
    const o = vach({ nThap: null, luongChiet: null, vuotThang: true, quangTinh: null, tanSac: null, gioiHan: 1.79 }, 0);
    return z.so === 0 && z.am && o.so === 0 && o.am;
  });
  tc(N, 'không đoán dấu: đơn trục chưa rõ dấu → hai vạch đứng yên', [f], () => {
    const t = { ...thachAnh, quangTinh: { loai: 'don-truc', dau: null, suy: true } };
    const a = vach(t, 0), b = vach(t, 70);
    return a.so === 2 && b.so === 2 && Math.abs(a.n[0]! - b.n[0]!) < 1e-9 && Math.abs(a.n[1]! - b.n[1]!) < 1e-9;
  });
  tc(N, 'viền màu ánh trắng tỉ lệ tanSac ±5%', [f], () => {
    const rong = (bg: number) => { const l = vach({ ...thachAnh, tanSac: bg }, 30, null, 'trang').lech; return Math.max(...l) - Math.min(...l); };
    const r1 = rong(0.022), r2 = rong(0.044);
    const tiLe = r2 / r1;
    const natri = vach(thachAnh, 30, null, 'natri').lech.every((x) => x === 0);
    const khongSo = vach({ ...thachAnh, tanSac: null }, 30, null, 'trang').lech.every((x) => x === 0);
    return [r1 > 0 && Math.abs(tiLe - 2) <= 0.1 && natri && khongSo, `rộng 0,022 → ${r1.toExponential(2)}, 0,044 → ${r2.toExponential(2)}, tỉ lệ ${so(tiLe, 3)}; natri 0: ${natri}; null 0: ${khongSo}`];
  });
  tc(N, 'mép natri sắc: vùng chuyển 10–90% ≤ 0,0012', [ct.matCatKhucXa, f], () => {
    const kq = f!({ ...thachAnh, luongChiet: 0 }, 0, null, 'natri');
    // Tối → sáng khi x tăng (bài Kiểm định 2): đo từ điểm đầu tiên ≥ 10% tới điểm đầu tiên ≥ 90%.
    let x10 = NaN, x90 = NaN;
    for (let x = 1.53; x < 1.56; x += 0.00001) {
      const I = ct.matCatKhucXa(x, kq);
      if (I >= 0.1 && Number.isNaN(x10)) x10 = x;
      if (I >= 0.9 && Number.isNaN(x90)) x90 = x;
    }
    return [x90 - x10 <= 0.0012 && x90 - x10 > 0, `rộng ${so(x90 - x10, 5)}`];
  });
}

// ---------- 3.2 Lửa theo phổ (Cauchy) ----------
{
  const N = 'tán sắc';
  const f = ts.chietSuatTheoBuocSong as ((nD: number, bg: number | null, l: number) => number) | undefined;
  tc(N, 'Cauchy: n(G) − n(B) = BG, n(D) = n_D; null → không tách', [f, ts.VACH_FRAUNHOFER], () => {
    const V = ts.VACH_FRAUNHOFER;
    const kc = f!(2.417, 0.044, V.G) - f!(2.417, 0.044, V.B);
    const d = f!(2.417, 0.044, V.D);
    const nul = f!(1.76, null, V.G) === 1.76 && f!(1.76, 0, V.B) === 1.76;
    return [Math.abs(kc - 0.044) < 1e-9 && Math.abs(d - 2.417) < 1e-12 && nul, `n(G)−n(B) = ${so(kc, 6)}`];
  });
  tc(N, 'mốc B 686,7 nm, D 589,3 nm, G 430,8 nm', [ts.VACH_FRAUNHOFER], () => {
    const V = ts.VACH_FRAUNHOFER;
    return Math.abs(V.B - 0.6867) < 1e-4 && Math.abs(V.D - 0.5893) < 1e-4 && Math.abs(V.G - 0.4308) < 1e-4;
  });
}

// ---------- 3.6 Kính lưỡng sắc ----------
{
  const N = 'lưỡng sắc';
  const f = ct.oLuongSac as ((O: number[], E: number[], th: number, phi: number, tp: number, o1: number[], o2: number[]) => number) | undefined;
  const tt = ct.hexSangTuyenTinh as ((h: string, o: number[], k?: number) => void) | undefined;
  const sRgb = (c: number[]) => c.map((x) => { const v = Math.min(1, Math.max(0, x)); return v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055; });
  const dE = (a: number[], b: number[]) => deltaE2000(rgbSangLab(sRgb(a)), rgbSangLab(sRgb(b)));
  const quet = (O: number[], E: number[], tp: number, phi = 0.37) => {
    const ds: number[] = [];
    const o1 = [0, 0, 0], o2 = [0, 0, 0];
    for (let d = 0; d <= 180; d += 15) { f!(O, E, rad(d), phi, tp, o1, o2); ds.push(dE(o1, o2)); }
    return ds;
  };
  const lin = (h: string) => { const o = [0, 0, 0]; tt!(h, o); return o; };
  tc(N, 'đá không đa sắc/đẳng hướng: ΔE = 0 ở 0/15/…/180°', [f, tt], () => {
    const m = lin('#c0392b');
    const ds = quet(m, m, 1);
    return [Math.max(...ds) < 1e-6, `max ${so(Math.max(...ds), 6)}`];
  });
  tc(N, 'lặp đúng 90°', [f, tt], () => {
    const O = lin('#3355cc'), E = lin('#cc8844');
    const a = quet(O, E, 1, 0.2), b: number[] = [];
    const o1 = [0, 0, 0], o2 = [0, 0, 0];
    for (let d = 90; d <= 270; d += 15) { f!(O, E, rad(d), 0.2, 1, o1, o2); b.push(dE(o1, o2)); }
    return a.every((x, i) => Math.abs(x - b[i]!) < 1e-6);
  });
  // Toàn bộ đá: màu A1 tách từ bài + cường độ theo chữ. Mạnh/rất mạnh → ΔE max ≥ 10; yếu → ≥ 4.
  tc(N, 'toàn bộ đá có đa sắc: ΔE max ≥ 10 (mạnh, rất mạnh), ≥ 4 (yếu)', [f, tt, mds.tachMauDaSac], () => {
    const truot: string[] = [];
    let soDa = 0;
    for (const b of docTatCaBai()) {
      const k = kyVong(b);
      if (!k.daSac) continue;
      const hang = layHang(b, /^Đa sắc/iu) ?? '';
      const r = mds.tachMauDaSac(hang, { donTruc: k.quangTinh.truc === 'don-truc' });
      if (!r.tuBai || r.mau.length < 2 || r.cuong == null) continue;
      soDa++;
      // Hai trục khác nhau nhất (ba màu: cặp xa nhất, người chơi thấy khi đổi hướng đá).
      let max = 0;
      for (let i = 0; i < r.mau.length; i++) for (let j = i + 1; j < r.mau.length; j++) {
        max = Math.max(max, ...quet(lin(r.mau[i].hex), lin(r.mau[j].hex), ct.tuongPhanDaSac ? ct.tuongPhanDaSac(r.cuong) : r.cuong));
      }
      // Kế hoạch chỉ nêu mạnh/rất mạnh ≥ 10 và yếu ≥ 4; mức vừa lấy ngưỡng dưới (4).
      const can = r.cuong >= 0.8 ? 10 : 4;
      if (max < can) truot.push(`${b.slug} (cường ${r.cuong}, ΔE ${max.toFixed(1)} < ${can}: ${r.mau.map((m: any) => m.chu).join(' / ')})`);
    }
    return [truot.length === 0, `${soDa} đá có màu + mức; ${truot.length ? 'trượt: ' + truot.join('; ') : 'đạt hết'}`];
  });
  tc(N, 'màu theo hướng nhìn: nhìn dọc trục c của đá đơn trục = màu O', [ct.mauTheoHuongNhin, tt], () => {
    const O = lin('#2244aa'), E = lin('#aa8833');
    const out = [0, 0, 0];
    ct.mauTheoHuongNhin(0, 0, 1, [...O, ...O, ...E], 1, out);
    return out.every((x, i) => Math.abs(x - O[i]!) < 1e-9);
  });
}

// ---------- 3.8 Đèn UV ----------
{
  const N = 'đèn UV';
  tc(N, '"vàng yếu, mạnh hơn dưới sóng dài" → dài 0,3; ngắn 0,18', [ct.cuongDoUv], () =>
    [Math.abs(ct.cuongDoUv('yeu', 'dai', 'dai') - 0.3) < 1e-9 && Math.abs(ct.cuongDoUv('yeu', 'ngan', 'dai') - 0.18) < 1e-9,
      `dài ${ct.cuongDoUv('yeu', 'dai', 'dai')}, ngắn ${ct.cuongDoUv('yeu', 'ngan', 'dai')}`]);
  tc(N, 'A1 đọc chữ bài: "vàng yếu, mạnh hơn dưới sóng dài" → dài 0,3; ngắn 0,18', [ban.phatQuangUv], () => {
    const chu = 'Vàng yếu, mạnh hơn dưới sóng dài';
    const ca = (song: string) => ({
      dapAn: { slug: 'thu', kiemDinh: { phatQuang: { chu, lop: ['phat-quang'] }, phatQuangDai: { chu, lop: ['phat-quang'] }, phatQuangNgan: { chu, lop: ['phat-quang'] } } },
      quanSat: { phatQuangDai: 'phat-quang', phatQuangNgan: 'phat-quang' }, song,
    });
    const d = ban.phatQuangUv(ca('dai'), 'dai'), n = ban.phatQuangUv(ca('ngan'), 'ngan');
    return [Math.abs(d?.cuong - 0.3) < 1e-6 && Math.abs(n?.cuong - 0.18) < 1e-6 && d?.mauTuBai === true, `dài ${d?.cuong}, ngắn ${n?.cuong}, màu ${d?.mau}`];
  });
  tc(N, '"yếu" tối hơn "mạnh" ≥ 1,8 lần; "mạnh" ≥ 3 lần đá trơ (trơ = 0)', [ct.cuongDoUv], () =>
    ct.cuongDoUv('manh', 'dai') / ct.cuongDoUv('yeu', 'dai') >= 1.8);
  // Đo đúng đường cong game dùng: hieu-ung/index.ts gọi batDanUv(t, MS_UV_BAT) (A7). Thiếu MS_UV_BAT thì đo mặc định.
  tc(N, 'bật dần tới 95% trong 450 ± 50 ms (đường cong hieu-ung/index.ts dùng)', [ct.batDanUv], () => {
    const ms: number | undefined = hu.MS_UV_BAT;
    let t95 = -1;
    for (let t = 0; t <= 2000; t += 1) if ((ms ? ct.batDanUv(t, ms) : ct.batDanUv(t)) >= 0.95) { t95 = t; break; }
    return [t95 >= 400 && t95 <= 500, `95% lúc ${t95} ms (thời lượng ${ms ?? 'mặc định'})`];
  });
  tc(N, 'lân quang tắt dần e^(−t/τ); τ 0 → 0', [ct.lanQuangSau], () =>
    Math.abs(ct.lanQuangSau(1, 1) - Math.exp(-1)) < 1e-12 && ct.lanQuangSau(0.5, 0) === 0 && ct.lanQuangSau(0, 1) === 1);
}

// ---------- 3.7 Chất lỏng nặng ----------
{
  const N = 'chất lỏng';
  const f = vl.moPhongTha as ((o: any) => any) | undefined;
  tc(N, 'chìm: thời gian chạm đáy giảm nghiêm ngặt khi chênh tăng', [f], () => {
    const t = [0.02, 0.05, 0.1, 0.2, 0.4, 0.8, 1.2, 2].map((c) => f!({ ket: 'chim', chenh: c, tyTrongLong: 3.32, hat: 1 }).tChamDay as number);
    return [t.every((x, i) => i === 0 || x < t[i - 1]!), t.map((x) => x?.toFixed(3)).join(' > ')];
  });
  tc(N, 'hướng chìm/nổi rõ ≤ 0,3 s; tổng ≤ 1,6 s', [f], () => {
    const bad: string[] = [];
    for (const ket of ['chim', 'noi', 'lo-lung'] as const) for (const c of [0, 0.03, 0.3, 1.5]) {
      const q = f!({ ket, chenh: c, tyTrongLong: 3.05, hat: 7 });
      if (!(q.tRoRang <= 0.3) || !(q.ms <= 1600)) bad.push(`${ket} chênh ${c}: rõ ${q.tRoRang?.toFixed(2)} s, ${q.ms} ms`);
    }
    return [bad.length === 0, bad.join('; ') || 'đạt'];
  });
  tc(N, 'ba vị trí cuối lệch ≥ 15% chiều cao cột', [f], () => {
    const c = ['chim', 'noi', 'lo-lung'].map((ket) => f!({ ket, chenh: 0.3, hat: 3 }).cuoi as number);
    const lech = Math.min(Math.abs(c[0]! - c[1]!), Math.abs(c[0]! - c[2]!), Math.abs(c[1]! - c[2]!));
    return [lech >= 0.15, `cuối ${c.map((x) => x.toFixed(2)).join(' / ')}`];
  });
  tc(N, 'cùng hạt giống → cùng quỹ đạo; mau(t) không cấp phát (ghi vào out)', [f, vl.taoTrangThaiTha], () => {
    const a = f!({ ket: 'noi', chenh: 0.4, hat: 9 }), b = f!({ ket: 'noi', chenh: 0.4, hat: 9 });
    const o = vl.taoTrangThaiTha();
    const r = a.mau(0.2, o);
    const y1 = o.y;
    b.mau(0.2, o);
    return r === o && Math.abs(o.y - y1) < 1e-12;
  });
}

// ---------- Làm mượt (dùng chung UV, phân cực, núm) ----------
tc('làm mượt', 'không phụ thuộc tốc độ khung: 2 bước 8 ms = 1 bước 16 ms', [ct.lamMuot], () => {
  const a = ct.lamMuot(ct.lamMuot(0, 1, 0.008), 1, 0.008), b = ct.lamMuot(0, 1, 0.016);
  return Math.abs(a - b) < 1e-12;
});

// ---------- Đợt 3: tiêu chí sau khi các vai nối xong ----------

// Khúc xạ kế theo bài kiem-dinh-2 (bước 4): "ranh giới giữa vùng tối phía trên và vùng sáng phía dưới". Thang thị kính
// (thi-kinh.ts y(v), thi-kinh-gl.ts nTuY) đặt chiết suất thấp ở trên, nên dưới n đá phải TỐI, trên n đá SÁNG (vật lý:
// trên n đá phản xạ toàn phần). Đá vượt thang: tối tới vạch chất lỏng.
{
  const N = 'khúc xạ kế';
  const f = ct.vachKhucXa;
  tc(N, 'mặt cắt đúng bài: dưới n đá tối (phía trên thang), trên n đá sáng', [f, ct.matCatKhucXa], () => {
    const kq = f({ nThap: 1.544, luongChiet: 0, quangTinh: { loai: 'dang-huong', dau: null, suy: false }, tanSac: null, gioiHan: 1.79 }, 0, null, 'natri');
    const duoi = ct.matCatKhucXa(1.50, kq), tren = ct.matCatKhucXa(1.60, kq);
    return [duoi <= 0.1 && tren >= 0.9, `I(1,50) = ${so(duoi, 2)}, I(1,60) = ${so(tren, 2)} (cần ≤ 0,1 và ≥ 0,9)`];
  });
  tc(N, 'đá vượt thang: tối tới vạch chất lỏng, sáng sau vạch', [f, ct.matCatKhucXa], () => {
    const kq = f({ nThap: null, luongChiet: null, vuotThang: true, quangTinh: null, tanSac: null, gioiHan: 1.79 }, 0, null, 'natri');
    const truoc = ct.matCatKhucXa(1.70, kq), sau = ct.matCatKhucXa(1.795, kq);
    return [truoc <= 0.1 && sau >= 0.9, `I(1,70) = ${so(truoc, 2)}, I(1,795) = ${so(sau, 2)}`];
  });
}

// Phân cực: phép thử xoay tấm trên 90° (3.5 "Đo riêng"), δ lấy đúng chỗ giao diện dùng (ban-tham-dinh.ts).
{
  const N = 'phân cực';
  const f = ct.doSangPhanCucDu;
  const tiSo90 = (delta: number) => {
    // Chỗ sáng nhất khi bắt chéo (θ = 45°): song song / bắt chéo.
    const cheo = f(rad(45), Math.PI / 2, true, delta)!, ss = f(rad(45), 0, true, delta)!;
    return ss / Math.max(1e-9, cheo);
  };
  tc(N, 'phép thử 90°: ADR sáng lên ≥ 3 lần, dị hướng ≤ 1,5 lần (δ của giao diện)', [f, DELTA_UI.diHuong, DELTA_UI.adr, DELTA_UI.adrYeu], () => {
    const a = tiSo90(DELTA_UI.adr!), y = tiSo90(DELTA_UI.adrYeu!), d = tiSo90(DELTA_UI.diHuong!);
    return [a >= 3 && y >= 3 && d <= 1.5, `ADR ${so(a, 1)}×, ADR yếu ${so(y, 1)}×, dị hướng ${so(d, 2)}×`];
  });
  // Khớp 2D/3D (mục 1): độ sáng lớn nhất khi bắt chéo của lượt vẽ 3D (phan-cuc-da.ts doSangDiem) và của giao diện
  // (sangPC trong ban-tham-dinh.ts) phải lệch ≤ 0,01 với cùng δ bài/ca.
  tc(N, 'khớp 2D/3D dị hướng: 3D dùng δ của ca (phanCuc.delta) ±0,01', [pcd.doSangDiem, f, DELTA_UI.diHuong], () => {
    let lech = 0;
    for (let d = 0; d < 180; d += 3) for (const b of [Math.PI / 2, 0, rad(30)]) {
      lech = Math.max(lech, Math.abs(pcd.doSangDiem(1, rad(d), b, { delta: DELTA_UI.diHuong }) - f(rad(d), b, true, DELTA_UI.diHuong)!));
    }
    return [lech <= 0.01, `lệch ${so(lech)}`];
  });
  tc(N, 'khớp 2D/3D ADR: sáng nhất khi bắt chéo và khi song song lệch ≤ 0,01', [pcd.doSangDiem, pcd.DELTA_ADR, f, DELTA_UI.adr], () => {
    // 3D (A3 đợt 3): δ mỗi điểm = δ của mẫu × (0,5 + nhiễu) (deltaAdrDiem), trung bình (nhiễu 0,5) = δ giao diện;
    // 2D: δ của ca. So độ sáng cực đại theo θ ở điểm trung bình.
    const dTb = pcd.deltaAdrDiem ? pcd.deltaAdrDiem(DELTA_UI.adr!, 0.5) : pcd.DELTA_ADR;
    let max3 = 0, max2 = 0, min3 = 1, min2 = 1;
    for (let d = 0; d < 180; d += 1) {
      max3 = Math.max(max3, pcd.doSangDiem(3, rad(d), Math.PI / 2, { deltaDiem: dTb, phi: 0 }));
      max2 = Math.max(max2, f(rad(d), Math.PI / 2, true, DELTA_UI.adr)!);
      min3 = Math.min(min3, pcd.doSangDiem(3, rad(d), 0, { deltaDiem: dTb, phi: 0 }));
      min2 = Math.min(min2, f(rad(d), 0, true, DELTA_UI.adr)!);
    }
    const lech = Math.max(Math.abs(max3 - max2), Math.abs(min3 - min2));
    return [lech <= 0.01, `bắt chéo max 3D ${so(max3, 3)} (δ ${so(dTb, 2)}) / 2D ${so(max2, 3)} (δ ${DELTA_UI.adr}); song song min 3D ${so(min3, 3)} / 2D ${so(min2, 3)}`];
  });
  tc(N, 'bài không ghi → lượt 3D không vẽ sáng/tối (null)', [pcd.doSangDiem], () => pcd.doSangDiem(-1, 0.3, Math.PI / 2) === null);
}

// Lưỡng sắc: màu ô truy được về chữ bài; màu ô không nhảy > 15% khoảng cách mỗi khung (3.6 "Đo riêng").
{
  const N = 'lưỡng sắc';
  tc(N, 'mọi màu ô truy được về một từ trong dòng "Đa sắc" của bài', [mds.tachMauDaSac], () => {
    const sai: string[] = [];
    let n = 0;
    const thuong = (x: string) => x.normalize('NFC').toLocaleLowerCase('vi');
    for (const b of docTatCaBai()) {
      const k = kyVong(b);
      if (!k.daSac) continue;
      const hang = layHang(b, /^Đa sắc/iu) ?? '';
      const r = mds.tachMauDaSac(hang, { donTruc: k.quangTinh.truc === 'don-truc' });
      if (!r.tuBai) continue;
      for (const m of r.mau) { n++; if (!m.chu || !thuong(hang).includes(thuong(m.chu))) sai.push(`${b.slug}: "${m.chu}"`); }
    }
    return [sai.length === 0, `${n} màu; ${sai.length ? 'không thấy trong bài: ' + sai.join('; ') : 'đều có trong bài'}`];
  });
  tc(N, 'màu ô đổi ≤ 15% khoảng cách mỗi khung (30–144 Hz, khung dài 0,5 s); giảm chuyển động đổi ngay', [tkgl.phanBuocMau], () => {
    const ds = [1 / 144, 1 / 60, 1 / 30, 0.5].map((dt) => tkgl.phanBuocMau(dt, false) as number);
    return [ds.every((x) => x > 0 && x <= 0.15 + 1e-12) && tkgl.phanBuocMau(1 / 60, true) === 1, ds.map((x) => so(x, 3)).join(' / ')];
  });
}

// Bậc (mục 1 "Bậc").
{
  const N = 'bậc';
  tc(N, 'iPhone (cảm ứng, dpr 3, không có deviceMemory) vào Vừa; Pixel 7 vào Vừa', [kn.xepBac], () => {
    const a = kn.xepBac({ nhan: 6, camUng: true, dpr: 3 }), b = kn.xepBac({ nhan: 8, boNho: 8, camUng: true, dpr: 2.625 });
    return [a === 'vua' && b === 'vua', `iPhone ${a}, Pixel 7 ${b}`];
  });
  tc(N, 'chỉ bậc Cao có composer (Vừa, Thấp vẽ thẳng)', [hk.coComposerO], () =>
    hk.coComposerO('cao') === true && hk.coComposerO('vua') === false && hk.coComposerO('thap') === false);
}

// Kính lúp (3.3): độ sâu biểu kiến, nhoè lớp lệch, RT theo bậc.
{
  const N = 'kính lúp';
  tc(N, 'độ sâu biểu kiến = độ sâu thật / RI; không có RI thì không dời', [lbt.doSauBieuKien], () => {
    const dinh = 0.3, y = -0.2;
    const k = lbt.doSauBieuKien(y, dinh, 1.77);
    return [Math.abs((dinh - k) - (dinh - y) / 1.77) < 1e-12 && lbt.doSauBieuKien(y, dinh, null) === y, `sâu thật ${so(dinh - y, 3)} → ${so(dinh - k, 3)}`];
  });
  tc(N, 'lớp lệch hẳn nhoè ≥ 4 px ở mọi cỡ khung; lớp nét 0 px', [lbt.banKinhNhoe], () => {
    const ds = [240, 480, 800, 1440].map((h) => lbt.banKinhNhoe(1, h) as number);
    return [ds.every((x) => x >= 4) && lbt.banKinhNhoe(0, 800) === 0, ds.map((x) => so(x, 1)).join(' / ') + ' px'];
  });
  tc(N, 'RT nhoè: Vừa ≤ 1 RT (mục 1 "Ngân sách"), Thấp 0', [lbt.cachVeLop], () => {
    const mo = [1, 0, 0.8];
    const v = lbt.cachVeLop('vua', mo, 800) as number[], t = lbt.cachVeLop('thap', mo, 800) as number[];
    const rtV = new Set(v.filter((x) => x >= 0)).size, rtT = new Set(t.filter((x) => x >= 0)).size;
    return [rtV <= 1 && rtT === 0, `Vừa ${rtV} RT, Thấp ${rtT}`];
  });
}

// ---------- In ----------
const KY = { dat: 'ĐẠT   ', truot: 'TRƯỢT ', 'chua-co': 'CHƯA CÓ' };
let nhomTruoc = '';
for (const k of ket) {
  if (k.nhom !== nhomTruoc) { console.log(`\n${k.nhom}`); nhomTruoc = k.nhom; }
  console.log(`  ${KY[k.trangThai]} ${k.ten}${k.chiTiet ? `\n          ${k.chiTiet}` : ''}`);
}
const dem = { dat: 0, truot: 0, 'chua-co': 0 };
for (const k of ket) dem[k.trangThai]++;
console.log(`\n${dem.dat} đạt, ${dem.truot} trượt, ${dem['chua-co']} chưa có.`);
if (fileGhi) {
  writeFileSync(fileGhi, JSON.stringify({ taoLuc: new Date().toISOString(), dem, ket }, null, 1));
  console.log(`Đã ghi ${fileGhi}`);
}
process.exit(dem.truot && !khongChan ? 1 : 0);
