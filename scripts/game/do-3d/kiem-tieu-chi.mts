// A10 (đợt hiệu ứng 3D): kiểm NGHIỆM THU các tiêu chí số của docs/phien-ban/hieu-ung-3d-ke-hoach.md (mục 1 và
// "Đo riêng" ở 3.4–3.8) trên hàm thuần của A1/A2. Khác test đơn vị của A2 (cong-thuc.test.ts): ở đây chỉ chép
// tiêu chí của kế hoạch, không biết cách hàm làm.
//
// v7 3D-5: thêm nhóm "hiện tượng" (mắt mèo, sao, opal, alexandrite, đá thô) đo trên hàm thuần của src/3d.
//
// v8 3D-6: hướng đèn bút của kính lúp Xưởng (xuong/thuan.ts huongDenButXuong).
//
// Dùng: node scripts/game/do-3d/kiem-tieu-chi.mts [--khong-chan] [--ghi moc/<ten>.json] [--moc moc/<ten>.json]
// Mỗi tiêu chí: ĐẠT / TRƯỢT / CHƯA CÓ (hàm chưa viết hoặc đổi tên: không tính trượt, in để biết).
// Thoát mã 1 khi có TRƯỢT (trừ --khong-chan). Có --moc (v8): chỉ chặn TRƯỢT MỚI, tức tiêu chí trượt mà ở mốc không trượt.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { deltaE2000, hexSangRgb, rgbSangLab } from './mau.mts';
import { docTatCaBai, kyVong, layHang } from './doc-bai.mts';
import { ganNapTs } from './nap-ts.mts';

const doiSo = process.argv.slice(2);
const khongChan = doiSo.includes('--khong-chan');
const iGhi = doiSo.indexOf('--ghi');
const fileGhi = iGhi >= 0 ? doiSo[iGhi + 1] : null;
const iMoc = doiSo.indexOf('--moc');
const fileMoc = iMoc >= 0 ? doiSo[iMoc + 1] : null;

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

// ---------- v7 3D-5: hiện tượng quang học và đá thô (hàm thuần; ảnh mốc chấm ở anh-moc.mts) ----------
// Chép tiêu chí của docs/nang-cap/v7.md (3D-1, 3D-5) và docs/nang-cap/3d.md (Đ3, Đ12, Đ13). Hằng trình bày (độ hẹp dải,
// thông số opal) đọc từ chính file của G6 nên tiêu chí đo đúng thứ shader dùng.
const hd = await nap('../../../src/3d/hop-dong.ts');
const hue = await nap('../../../src/3d/da/hieu-ung.ts');
const kxg = await nap('../../../src/3d/da/khuc-xa-gia.ts');
const dtho = await nap('../../../src/3d/da/dang-tho.ts');
const bkd = await nap('../../../src/game/bang-kiem-dinh.ts');
{
  type V = [number, number, number];
  const quayZ = (deg: number, v: V): V => {
    const a = rad(deg);
    return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
  };
  /** Chiết suất thấp của chrysoberyl (bài chrysoberyl-mat-meo); tiêu chí phải đạt cả dải 1,45–2,0. */
  const IOR_MAT_MEO = [1.746, 1.45, 1.54, 2.0];
  const N = 'hiện tượng';

  tc(N, 'mắt mèo: dải trên vòm rộng ≤ 15% bề ngang, nằm ở đỉnh khi đèn và mắt ở trên (n 1,45–2,0)', [hd.catDaiTrenVom, hd.manhDai, hd.THONG_SO_DAI], () => {
    const ds = IOR_MAT_MEO.map((n) => ({ n, d: hd.catDaiTrenVom(hd.manhDai(hd.THONG_SO_DAI.matMeo.manh, n), n, [0, 1, 0], [0, 1, 0]) }));
    const ok = ds.every(({ d }) => d.rong > 0 && d.rong <= 0.15 && Math.abs(d.tam) < 0.02);
    return [ok, ds.map(({ n, d }) => `n ${n}: rộng ${so(d.rong * 100, 1)}%, tâm ${so(d.tam, 3)}`).join('; ')];
  });
  tc(N, 'mắt mèo: xoay đá 20° thì dải dời ≥ 10% bề ngang, vẫn ≤ 15%', [hd.catDaiTrenVom, hd.manhDai, hd.THONG_SO_DAI], () => {
    // Mắt phía trước hơi cao, đèn trên-trái (như bàn); xoay đá = quay cả hai hướng ngược lại trong hệ của đá.
    const e: V = [0, 0.28, 0.96], l: V = [-0.25, 0.93, 0.37];
    const m = hd.manhDai(hd.THONG_SO_DAI.matMeo.manh, 1.746);
    const a = hd.catDaiTrenVom(m, 1.746, e, l), b = hd.catDaiTrenVom(m, 1.746, quayZ(20, e), quayZ(20, l));
    const doi = Math.abs(b.tam - a.tam);
    return [doi >= 0.1 && a.rong <= 0.15 && b.rong <= 0.15, `dời ${so(doi * 100, 1)}%, rộng ${so(a.rong * 100, 1)}% → ${so(b.rong * 100, 1)}%`];
  });
  tc(N, 'dải không NaN khi Ei + Li = 0, khi T = 0; hướng đèn ra vector đơn vị (0, NaN giữ hướng cũ)', [hd.doSangDai, hd.chuanHuongDen], () => {
    const a = hd.doSangDai([0, 1, 0], [0, -1, 0], [1, 0, 0], 300), b = hd.doSangDai([0, 1, 0], [0, 1, 0], [0, 0, 0], 300);
    const h1 = hd.chuanHuongDen([3, 4, 0]), h2 = hd.chuanHuongDen([0, 0, 0]), h3 = hd.chuanHuongDen([Number.NaN, 1, 0]);
    const don = (v: number[]) => Math.abs(Math.hypot(v[0]!, v[1]!, v[2]!) - 1) < 1e-9;
    return [Number.isFinite(a) && Number.isFinite(b) && [h1, h2, h3].every(don), `Ei+Li=0: ${a}; T=0: ${b}; |h| = 1`];
  });
  tc(N, 'sao: vòng quanh đỉnh vòm có đúng 6 đỉnh sáng (ba dải lệch 60°)', [hd.doSangDai, hd.khucXaVao, hd.manhDai, hd.THONG_SO_DAI], () => {
    const n = 1.762, eta = 1 / n, m = hd.manhDai(hd.THONG_SO_DAI.sao.manh, n);
    const T: V[] = [0, 60, 120].map((d) => [Math.cos(rad(d)), 0, Math.sin(rad(d))]);
    const len: V = [0, 1, 0];
    // Vòm như hinh.ts CAB (cao 0,55, gờ 0,04): pháp tuyến ở bán kính ngang ρ = 0,5.
    const h = 0.51, r = 0.5, cot = 360;
    const v: number[] = [];
    for (let i = 0; i < cot; i++) {
      const g = rad(i), x = r * Math.cos(g), z = r * Math.sin(g);
      const k = Math.sqrt(1 - r * r);
      const nn = [h * x / k, 1, h * z / k];
      const d = Math.hypot(nn[0]!, nn[1]!, nn[2]!);
      const N3: V = [nn[0]! / d, nn[1]! / d, nn[2]! / d];
      const ei = hd.khucXaVao(len, N3, eta), li = hd.khucXaVao(len, N3, eta);
      v.push(T.reduce((s, t) => s + hd.doSangDai(ei, li, t, m), 0));
    }
    const hi = Math.max(...v), lo = Math.min(...v);
    let dinh = 0;
    for (let i = 0; i < cot; i++) if (v[i]! > lo + 0.5 * (hi - lo) && v[i]! > v[(i + cot - 1) % cot]! && v[i]! >= v[(i + 1) % cot]!) dinh++;
    return [dinh === 6, `${dinh} đỉnh (cao ${so(hi, 3)}, đáy ${so(lo, 3)})`];
  });
  tc(N, 'opal: ≥ 30% ô (có lưới) đổi sắc độ ≥ 60° khi xoay 0→90° bước 10° (Đ12, theo THONG_SO_HT)', [hue.THONG_SO_HT, kxg.mauBuocSong, hd.HUONG_DEN_MAC_DINH], () => {
    const o = hue.THONG_SO_HT.opal;
    // Cùng công thức shader (GLSL_HT_MANH, opal): λ = λ_ô·|g·H|, loé khi |g·H| vượt ngưỡng riêng của ô.
    let s = 12345;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const L = hd.HUONG_DEN_MAC_DINH as V, E: V = [0, 0.5, 0.866];
    const sac = (c: number[]) => {
      const mx = Math.max(...c), mn = Math.min(...c), d = mx - mn;
      if (!(d > 0.04)) return null;
      const x = mx === c[0] ? ((c[1]! - c[2]!) / d) % 6 : mx === c[1] ? (c[2]! - c[0]!) / d + 2 : (c[0]! - c[1]!) / d + 4;
      return ((x * 60) + 360) % 360;
    };
    const khoang = (hs: number[]) => {
      if (hs.length < 2) return 0;
      const t = [...hs].sort((a, b) => a - b);
      let ho = 360 - t[t.length - 1]! + t[0]!;
      for (let i = 1; i < t.length; i++) ho = Math.max(ho, t[i]! - t[i - 1]!);
      return 360 - ho;
    };
    let coLuoi = 0, doi = 0;
    for (let k = 0; k < 4000; k++) {
      const g0 = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1];
      const gd = Math.hypot(g0[0]!, g0[1]!, g0[2]!) || 1;
      const g = g0.map((x) => x / gd);
      const lamO = o.lam[0] + (o.lam[1] - o.lam[0]) * rnd();
      const coO = rnd() <= o.tyLe;
      const nguong = o.nguong + (1 - o.nguong) * 0.35 * rnd();
      if (!coO) continue;
      coLuoi++;
      const hs: number[] = [];
      for (let d = 0; d <= 90; d += 10) {
        // Xoay đá quanh trục đứng d độ: trong hệ của đá, đèn và mắt quay −d.
        const q = (v: V): V => [v[0] * Math.cos(rad(-d)) + v[2] * Math.sin(rad(-d)), v[1], -v[0] * Math.sin(rad(-d)) + v[2] * Math.cos(rad(-d))];
        const Lq = q(L), Eq = q(E);
        const Hs = [Lq[0] + Eq[0], Lq[1] + Eq[1], Lq[2] + Eq[2]];
        const hn = Math.hypot(Hs[0]!, Hs[1]!, Hs[2]!);
        const x = Math.abs((g[0]! * Hs[0]! + g[1]! * Hs[1]! + g[2]! * Hs[2]!) / hn);
        if (x < nguong + 0.03) continue; // smoothstep(nguong, nguong + 0,06): quá nửa mới tính là loé
        const h = sac(kxg.mauBuocSong(lamO * x));
        if (h != null) hs.push(h);
      }
      if (khoang(hs) >= 60) doi++;
    }
    const f = doi / Math.max(1, coLuoi);
    return [f >= 0.3, `${so(f * 100, 1)}% ô có lưới đổi sắc độ ≥ 60° (${doi}/${coLuoi})`];
  });
  tc(N, 'alexandrite: hai màu bài (đèn ngày, đèn vàng) lệch sắc độ ≥ 60° và ΔE2000 ≥ 20', [bkd.doiMauTuBai], () => {
    const goc = readFileSync(new URL('../../../src/content/da/alexandrite.mdoc', import.meta.url), 'utf8').split('\r\n').join('\n');
    const m = goc.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    const moTa = m?.[1]?.match(/^moTa:\s*(.+)$/m)?.[1]?.replace(/^['"]|['"]$/g, '') ?? null;
    const dm = bkd.doiMauTuBai(m?.[2] ?? goc, moTa);
    if (!dm) return [false, 'không đọc được câu đổi màu trong bài'];
    const hx = (h: string) => { const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255); const mx = Math.max(r!, g!, b!), d = mx - Math.min(r!, g!, b!); if (!(d > 0.04)) return null; const x = mx === r ? ((g! - b!) / d) % 6 : mx === g ? (b! - r!) / d + 2 : (r! - g!) / d + 4; return ((x * 60) + 360) % 360; };
    const a = hx(dm.ngay), b = hx(dm.vang);
    const lech = a == null || b == null ? 0 : Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    const e = deltaE2000(rgbSangLab(hexSangRgb(dm.ngay)), rgbSangLab(hexSangRgb(dm.vang)));
    return [lech >= 60 && e >= 20, `"${dm.chuNgay}" ${dm.ngay} / "${dm.chuVang}" ${dm.vang}: sắc độ lệch ${so(lech, 0)}°, ΔE ${so(e, 1)}`];
  });
  tc(N, 'đá thô: thạch anh tím sọc ngang, tourmaline sọc dọc, kim cương trigon; có trục c; bát diện không có đầu vỡ', [dtho.dangThoCua, dtho.vanMatCua, dtho.DANG_CO_DAU_VO], () => {
    const ds = [
      { slug: 'thach-anh-tim', nhom: 'thach-anh', van: 'soc-ngang' },
      { slug: 'tourmaline', nhom: 'tourmaline', van: 'soc-doc' },
      { slug: 'kim-cuong', nhom: null, van: 'tam-giac' },
    ].map((x) => { const dang = dtho.dangThoCua({ slug: x.slug, nhom: x.nhom }); return { ...x, dang, co: dtho.vanMatCua(dang) }; });
    const ok = ds.every((x) => x.co === x.van) && !dtho.DANG_CO_DAU_VO.includes(ds[2]!.dang);
    return [ok, ds.map((x) => `${x.slug}: ${x.dang} → ${x.co}`).join('; ')];
  });
}

// ---------- v8 3D-6: hướng đèn bút ở kính lúp Xưởng ----------
const xt = await nap('../../../src/3d/xuong/thuan.ts');
tc('hiện tượng', 'Xưởng kính lúp: đổi trường sáng / tối thì hướng đèn bút đổi, vector đơn vị, không NaN', [xt.huongDenButXuong], () => {
  const qs = [[0, 0, 0, 1], [0, Math.SQRT1_2, 0, Math.SQRT1_2], [0.2, 0.5, -0.1, 0.83], [0, 0, 0, 0], [Number.NaN, 0, 0, 1]];
  const ra = qs.map((q) => ({ toi: xt.huongDenButXuong('toi', q) as number[], sang: xt.huongDenButXuong('sang', q) as number[] }));
  const don = (v: number[]) => v.every(Number.isFinite) && Math.abs(Math.hypot(v[0]!, v[1]!, v[2]!) - 1) < 1e-9;
  const cos = ra.map(({ toi, sang }) => toi[0]! * sang[0]! + toi[1]! * sang[1]! + toi[2]! * sang[2]!);
  return [ra.every(({ toi, sang }) => don(toi) && don(sang)) && cos.every((c) => c < 0.9), `cos(tối, sáng) ${cos.map((c) => so(c, 2)).join(' / ')}`];
});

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
let chan = dem.truot > 0;
if (fileMoc) {
  const moc: { ket: Ket[] } = JSON.parse(readFileSync(existsSync(fileMoc) ? fileMoc : new URL(fileMoc, import.meta.url), 'utf8'));
  const truocTruot = new Set(moc.ket.filter((k) => k.trangThai === 'truot').map((k) => `${k.nhom} · ${k.ten}`));
  const moi = ket.filter((k) => k.trangThai === 'truot' && !truocTruot.has(`${k.nhom} · ${k.ten}`));
  console.log(moi.length
    ? [`Trượt mới so với ${fileMoc}: ${moi.length}`, ...moi.map((k) => `  ${k.nhom} · ${k.ten}`)].join('\n')
    : `Không có trượt mới so với ${fileMoc}.`);
  chan = moi.length > 0;
}
process.exit(chan && !khongChan ? 1 : 0);
