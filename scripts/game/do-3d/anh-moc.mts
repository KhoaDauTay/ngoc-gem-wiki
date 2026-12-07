// A10 (đợt hiệu ứng 3D): ma trận ảnh mốc trước/sau và chấm số đo trình duyệt theo mục 1 của
// docs/phien-ban/hieu-ung-3d-ke-hoach.md. Script này KHÔNG mở trình duyệt: in danh sách cảnh cần chụp (agent chính
// chụp bằng Browser pane / DevTools và chạy trong-trang.js), rồi chấm file kết quả dán về.
//
// Dùng:
//   node scripts/game/do-3d/anh-moc.mts [--goc http://localhost:4321] [--ghi moc/ma-tran.json]
//       in ma trận cảnh (URL + thao tác + phép đo của trong-trang.js).
//   node scripts/game/do-3d/anh-moc.mts --cham moc/<ket-qua>.json [--truoc moc/<truoc>.json]
//       chấm kết quả: { canh: { [id]: { ketQua: __do3d.ketQua(), dungYen?: …, chup?: { [ten]: __do3d.chup(...) } } } }.
//
// Cảnh dùng ?ca=<hạt giống>&da=<slug>: cùng hạt giống → cùng ca (cùng giá trị đo, cùng hình thức). Hạt giống chia hết
// cho 8 → hình thức 'roi' (đá rời), không bật ca khó (ban.ts moHatGiong). &dc=<mã> cầm sẵn dụng cụ.
import { readFileSync, writeFileSync } from 'node:fs';
import { deltaEHex } from './mau.mts';

const doiSo = process.argv.slice(2);
const lay = (k: string) => { const i = doiSo.indexOf(k); return i >= 0 ? doiSo[i + 1] : undefined; };
const GOC = lay('--goc') ?? 'http://localhost:4321';

/** Mục 1 "Ảnh mốc": ruby, ngọc lục bảo, tanzanite, kim cương, zircon × 3 bậc. */
export const DA_MOC = ['hong-ngoc', 'ngoc-luc-bao', 'tanzanite', 'kim-cuong', 'zircon'] as const;
export const BAC = ['cao', 'vua', 'thap'] as const;
const HAT = 4096; // chia hết cho 8 → đá rời
/** v6 (việc 17): đá chụp lại ở kính lúp Xưởng sau commit babe529 (tơ rutil ba hướng). */
export const DA_LUP_XUONG = ['sapphire', 'hong-ngoc'] as const;

type Canh = { id: string; url: string; thaoTac: string[]; do: string[] };
const url = (da: string, bac: string, dc?: string, them = '') =>
  `${GOC}/phong-kiem-dinh/?ca=${HAT}&da=${da}${dc ? `&dc=${dc}` : ''}&bac=${bac}&debug=hieu-nang${them}`;

export function maTran(): Canh[] {
  const ds: Canh[] = [];
  const CHUNG = ['__do3d.batDau() sau khi chữ "Đang dọn bàn" ẩn'];
  for (const da of DA_MOC) for (const bac of BAC) {
    ds.push({
      id: `${da}/${bac}/nghi`, url: url(da, bac), thaoTac: CHUNG,
      do: ['chup({ mauSac: <mau của bài>, anh: true })', 'dungYen(5000)', 'xoay đá 3 s rồi ketQua() (khung, draw, tam giác, LoAF)'],
    });
  }
  // Trạng thái riêng từng dụng cụ (mục 3): ở bậc Cao và Vừa, đá tiêu biểu của dụng cụ đó.
  // Tên lần chụp / đoạn đo theo quy ước dưới đây thì --cham tự so cặp.
  const DC: [string, string[], string[]][] = [
    ['kinh-lup', ['hong-ngoc', 'sapphire', 'zircon', 'ngoc-luc-bao'], ['danhDau("bay-lup") rồi bấm kính lúp (đo khung lúc kính bay)', 'núm lấy nét nông / giữa / sâu: chup "net-nong" / "net-giua" / "net-sau"', 'trường sáng / tối: chup "truong-sang" / "truong-toi"', 'bậc Cao: danhDau("truoc-bvh-lup") trước khi soi, danhDau("bvh-lup") khi đang soi (BVH 6 tia thêm ≤ 2,5 ms GPU)']],
    ['khuc-xa-ke', ['zircon', 'tanzanite', 'ngoc-luc-bao'], ['danhDau("truoc-thi-kinh") trước khi ghé mắt, danhDau("thi-kinh") sau khi thị kính GL hiện (GPU thêm ≤ 0,5 ms)', 'kính phân cực 0° / 90°', 'xoay đá 0 / 45 / 90°']],
    ['phan-cuc', ['hong-ngoc', 'kim-cuong', 'tanzanite', 'spinel'], ['chup vùng "da" (đá) và "truong" (nền trong đĩa, ngoài đá) ở: "goc-tat", "goc-45" (bắt chéo), "song-song-45" (tấm trên 0°)', 'danhDau("truoc-phan-cuc") ở bàn, danhDau("phan-cuc") khi đang dùng (Vừa: thêm ≤ 1,5 ms GPU)', 'phải thấy viên đá, không phải mảng phẳng: vùng "da" khác vùng "truong"']],
    ['luong-sac', ['tanzanite', 'hong-ngoc', 'kim-cuong'], ['xoay ống 0 / 45 / 90°', 'đổi hướng đá (tanzanite ba màu)', 'danhDau("truoc-luong-sac-rt") trước, danhDau("luong-sac-rt") khi mở thị kính (GPU ms RT lưỡng sắc, chỉ in)']],
    ['chat-long', ['hong-ngoc', 'ngoc-luc-bao', 'kim-cuong'], ['thả vào từng lọ', 'chụp giữa cú thả (0,3 s) và sau khi yên']],
    ['uv', ['hong-ngoc', 'zircon', 'kim-cuong'], ['sóng dài / sóng ngắn', 'tắt đèn (lân quang nếu bài ghi)', 'danhDau("bat-tat-uv") rồi bật/tắt, đổi sóng 3 lần: programMoi phải 0']],
  ];
  for (const [dc, dsDa, thao] of DC) for (const da of dsDa) for (const bac of ['cao', 'vua'] as const) {
    ds.push({
      id: `${da}/${bac}/${dc}`, url: url(da, bac, dc), thaoTac: [...CHUNG, `danhDau('mo-${dc}') TRƯỚC khi trang cầm dụng cụ: mở bằng URL thì gọi ngay sau batDau`, ...thao],
      do: ['chup({ anh: true, vung: [{ ten: "dung-cu", … }, { ten: "ban", … }] }) mỗi trạng thái (đèn nhấn: dụng cụ/bàn ≥ 1,5)', 'ketQua() sau mỗi thao tác (LoAF lần đầu mở, programMoi khi bật/tắt, hn.rtToiDa)'],
    });
  }
  // v6 (việc 17): kính lúp trong Xưởng, sapphire (tơ rutil ba hướng ở lớp giữa, commit babe529) và hồng ngọc.
  // id <đá>/<bậc>/xuong-kinh-lup: dc không có trong RT_DUNG_CU nên RT Vừa chấm theo mức 1 của bàn nghỉ; cộng 1 RT kính lúp.
  for (const da of DA_LUP_XUONG) for (const bac of ['cao', 'vua'] as const) {
    ds.push({
      id: `${da}/${bac}/xuong-kinh-lup`, url: `${GOC}/phong-kiem-dinh/xuong/kinh-lup/?da=${da}&bac=${bac}&debug=hieu-nang`,
      thaoTac: ['__do3d.batDau() sau khi sân khấu hiện đá', 'núm lấy nét nông / giữa / sâu: chup "net-nong" / "net-giua" / "net-sau"'],
      do: ['sapphire: kim rutil rõ ở "net-giua", nhạt dần ở nông/sâu (nhìn ảnh, không đo)', 'ketQua() sau khi quay núm'],
    });
  }
  // Giảm chuyển động: ảnh cuối phải trùng bản có hoạt cảnh (mục 1).
  for (const da of ['hong-ngoc', 'kim-cuong'] as const) {
    ds.push({
      id: `${da}/vua/giam-chuyen-dong`, url: url(da, 'vua', 'kinh-lup'),
      thaoTac: [...CHUNG, 'chup "cuoi" sau khi kính lúp mở xong', 'bật Rendering > prefers-reduced-motion: reduce, tải lại, mở kính lúp, chup "cuoi-giam"'],
      do: ['"cuoi" và "cuoi-giam": ΔE tâm và quanh ≤ 2'],
    });
  }
  return ds;
}

// ---------- Chấm ----------
type TomTat = {
  ten: string; khung: { n: number; trungVi: number | null; p95: number | null; max: number | null; tren50: number };
  ve: { khung: number; drawToiDa: number; drawTb: number; tamGiacToiDa: number }; loaf: number[]; programMoi: number;
  heap: { dau: number; cuoi: number } | null;
  hn?: { gpuTrungVi: number | null; gpuP95: number | null; rtToiDa: number; programs: number } | null;
};
type Vung = Record<string, { choi: number; hex: string; deltaE?: number }>;
export type KetQuaCanh = { ketQua?: { doan: TomTat[]; dpr?: number }; dungYen?: TomTat & { khungVe: number }; chup?: Record<string, { vung: Vung }> };
/** ok null = chỉ in (không có ngưỡng, hoặc phải đối chiếu bài). */
export type Dong = { id: string; ok: boolean | null; chu: string };

/** Dụng cụ có RT riêng khi đang dùng (mục 1 "Ngân sách": Vừa ≤ 1 RT ngoài RT của dụng cụ đang dùng). */
const RT_DUNG_CU: Record<string, number> = { 'kinh-lup': 1, 'xuong-kinh-lup': 1, 'luong-sac': 1, 'chat-long': 1 };
/** GPU ms thêm tối đa khi bật (đoạn "truoc-<k>" so với "<k>"), theo 3.4, 3.5 và yêu cầu A3. ms null = chỉ in. */
const GPU_THEM: Record<string, { bac: string | null; ms: number | null }> = {
  'thi-kinh': { bac: null, ms: 0.5 }, 'phan-cuc': { bac: 'vua', ms: 1.5 }, 'bvh-lup': { bac: 'cao', ms: 2.5 }, 'luong-sac-rt': { bac: null, ms: null },
};
/** Đá đẳng hướng trong ma trận: không có góc tắt, không sáng/tối khi xoay. */
const DANG_HUONG = ['spinel', 'kim-cuong'];
const tiSo = (a?: { choi: number }, b?: { choi: number }) => (a && b ? a.choi / Math.max(1e-6, b.choi) : null);

/** Chấm kết quả một lần đo (thuần: không đọc file, không thoát). */
export function chamKetQua(kq: { canh: Record<string, KetQuaCanh> }, truoc?: { canh: Record<string, KetQuaCanh> } | null): Dong[] {
  const ra: Dong[] = [];
  const bao = (id: string, ok: boolean | null, chu: string) => { ra.push({ id, ok, chu }); };
  for (const [id, c] of Object.entries(kq.canh)) {
    const [da, bac, dc] = id.split('/');
    const dangHuong = DANG_HUONG.includes(da!);
    const doan = c.ketQua?.doan ?? [];
    for (const d of doan) {
      const ma = `${id} [${d.ten}]`;
      const laGoc = d.ten === 'dau' || d.ten.startsWith('truoc-');
      // Khung hình: bậc Vừa khi đang dùng dụng cụ: p95 ≤ 20 ms, trung vị ≤ 16,7 ms (đo ở Chrome CPU 4× / Pixel 7).
      if (bac === 'vua' && d.khung.n >= 30) bao(ma, (d.khung.p95 ?? 99) <= 20 && (d.khung.trungVi ?? 99) <= 16.7, `p95 ${d.khung.p95?.toFixed(1)} ms, trung vị ${d.khung.trungVi?.toFixed(1)} ms`);
      // Ngân sách toàn bàn: ≤ 60 draw call, ≤ 150k tam giác (đếm trên mọi lượt vẽ của khung, kể cả RT).
      if (d.ve.khung) bao(ma, d.ve.drawToiDa <= 60 && d.ve.tamGiacToiDa <= 150000, `draw tối đa ${d.ve.drawToiDa}, tam giác tối đa ${d.ve.tamGiacToiDa}`);
      // Không giật: lần đầu mở dụng cụ (LoAF), lúc kính lúp bay (khung > 50 ms); bật/tắt không tạo program mới.
      if (d.ten.startsWith('mo-')) bao(ma, d.loaf.length === 0, `LoAF > 50 ms: ${d.loaf.join(', ') || 'không'}`);
      if (d.ten === 'bay-lup') bao(ma, d.khung.tren50 === 0 && d.loaf.length === 0, `khung > 50 ms: ${d.khung.tren50}, LoAF: ${d.loaf.join(', ') || 'không'}`);
      if (!laGoc) bao(ma, d.programMoi === 0, `program mới ${d.programMoi}`);
      // RT mỗi khung (HUD A5): Vừa ≤ 1 ngoài RT của dụng cụ đang dùng.
      if (bac === 'vua' && d.hn) {
        const cho = 1 + (dc && !laGoc ? RT_DUNG_CU[dc] ?? 0 : 0);
        bao(ma, d.hn.rtToiDa <= cho, `RT mỗi khung tối đa ${d.hn.rtToiDa} (cho phép ${cho})`);
      }
      const gh = GPU_THEM[d.ten];
      const goc = doan.find((x) => x.ten === `truoc-${d.ten}`);
      if (gh && goc?.hn?.gpuTrungVi != null && d.hn?.gpuTrungVi != null && (gh.bac === null || gh.bac === bac)) {
        const them = d.hn.gpuTrungVi - goc.hn.gpuTrungVi;
        bao(ma, gh.ms === null ? null : them <= gh.ms, `GPU thêm ${them.toFixed(2)} ms${gh.ms === null ? '' : ` (≤ ${gh.ms})`}`);
      }
    }
    if (c.dungYen) bao(`${id} [đứng yên 5 s]`, c.dungYen.khungVe === 0 && c.dungYen.programMoi === 0, `khung vẽ ${c.dungYen.khungVe}, program mới ${c.dungYen.programMoi}`);
    const ch = c.chup ?? {};
    for (const [ten, a] of Object.entries(ch)) {
      const tam = a.vung.tam;
      if (tam?.deltaE != null) bao(`${id} [${ten}]`, tam.deltaE <= 5, `ΔE2000 tâm đá so màu bài ${tam.deltaE}`);
      const b = truoc?.canh[id]?.chup?.[ten];
      if (b?.vung.tam && tam) bao(`${id} [${ten}] so trước`, null, `độ chói tâm ${(tiSo(tam, b.vung.tam) ?? 0).toFixed(2)}×, ΔE ${deltaEHex(tam.hex, b.vung.tam.hex).toFixed(1)}`);
      if (a.vung['dung-cu'] && a.vung['ban']) bao(`${id} [${ten}]`, a.vung['dung-cu'].choi >= 1.5 * a.vung['ban'].choi, `vùng dụng cụ / bàn = ${(a.vung['dung-cu'].choi / a.vung['ban'].choi).toFixed(2)} (≥ 1,5)`);
    }
    // Kính phân cực (3.5 "Đo riêng"): trường bắt chéo ≤ 5%, song song ≥ 80% → tỉ số bắt chéo/song song ≤ 0,0625.
    const v = (ten: string, vung: string) => ch[ten]?.vung[vung];
    const tTruong = tiSo(v('goc-45', 'truong'), v('song-song-45', 'truong'));
    if (tTruong !== null) bao(`${id} [trường]`, tTruong <= 0.0625, `trường bắt chéo / song song = ${tTruong.toFixed(3)} (≤ 0,0625)`);
    const tTat = tiSo(v('goc-tat', 'da'), v('goc-45', 'da'));
    if (tTat !== null && !dangHuong) bao(`${id} [góc tắt]`, tTat <= 0.05, `đá ở góc tắt / ở 45° = ${tTat.toFixed(3)} (≤ 0,05)`);
    const t90 = tiSo(v('song-song-45', 'da'), v('goc-45', 'da'));
    if (t90 !== null) bao(`${id} [xoay 90°]`, dangHuong ? null : t90 <= 1.5, `đá song song / bắt chéo = ${t90.toFixed(2)}× (dị hướng ≤ 1,5; ADR ≥ 3 nếu bài ghi)`);
    const tDa = tiSo(v('goc-45', 'da'), v('goc-45', 'truong'));
    if (tDa !== null && !dangHuong) bao(`${id} [thấy viên đá]`, tDa >= 1.5, `đá / trường ở 45° = ${tDa.toFixed(2)} (≥ 1,5: thấy viên đá sáng trên nền tối)`);
    // Giảm chuyển động: ảnh cuối trùng bản có hoạt cảnh.
    for (const vung of ['tam', 'quanh']) {
      const a = v('cuoi', vung), b = v('cuoi-giam', vung);
      if (a && b) { const e = deltaEHex(a.hex, b.hex); bao(`${id} [giảm chuyển động, ${vung}]`, e <= 2, `ΔE ${e.toFixed(2)} (≤ 2)`); }
    }
  }
  return ra;
}

function cham(fileKq: string, fileTruoc?: string) {
  const kq = JSON.parse(readFileSync(fileKq, 'utf8'));
  const truoc = fileTruoc ? JSON.parse(readFileSync(fileTruoc, 'utf8')) : null;
  const ds = chamKetQua(kq, truoc);
  for (const d of ds) console.log(`  ${d.ok === null ? 'IN   ' : d.ok ? 'ĐẠT  ' : 'TRƯỢT'} ${d.id}: ${d.chu}`);
  const truot = ds.filter((d) => d.ok === false).length;
  console.log(truot ? `\n${truot} trượt.` : '\nĐạt hết.');
  process.exit(truot ? 1 : 0);
}

// Chỉ chạy CLI khi gọi thẳng (test import chamKetQua, maTran).
if (import.meta.main) {
  const fileCham = lay('--cham');
  if (fileCham) cham(fileCham, lay('--truoc'));
  else {
    const ds = maTran();
    const fileGhi = lay('--ghi');
    if (fileGhi) { writeFileSync(fileGhi, JSON.stringify(ds, null, 1)); console.log(`Đã ghi ${ds.length} cảnh vào ${fileGhi}`); }
    else for (const c of ds) console.log(`${c.id}\n  ${c.url}\n  - ${[...c.thaoTac, ...c.do].join('\n  - ')}`);
  }
}
