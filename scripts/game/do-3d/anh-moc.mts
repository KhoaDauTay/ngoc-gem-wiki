// A10 (đợt hiệu ứng 3D): ma trận ảnh mốc trước/sau và chấm số đo trình duyệt theo mục 1 của
// docs/phien-ban/hieu-ung-3d-ke-hoach.md. Script này KHÔNG mở trình duyệt: in danh sách cảnh cần chụp (agent chính
// chụp bằng Browser pane / DevTools và chạy trong-trang.js), rồi chấm file kết quả dán về.
//
// Dùng:
//   node scripts/game/do-3d/anh-moc.mts [--goc http://localhost:4321] [--ghi moc/ma-tran.json]
//       in ma trận cảnh (URL + thao tác + phép đo của trong-trang.js).
//   node scripts/game/do-3d/anh-moc.mts --cham moc/<ket-qua>.json [--truoc moc/<truoc>.json]
//       chấm kết quả: { canh: { [id]: { ketQua: __do3d.ketQua(), dungYen?: …, chup?: { [ten]: __do3d.chup(...) } } } }.
//   node scripts/game/do-3d/anh-moc.mts --chon v7 [--goc …]       chỉ in các cảnh của mốc hiện tượng v7 (v8 3D-1).
//   node scripts/game/do-3d/anh-moc.mts --cham <kq.json> --ghi-moc moc/v7-hien-tuong.json [--chi-v7] [--ghi-chu "…"]
//       ghi bản gọn làm mốc (không ảnh, kèm dòng chấm).
//
// Cảnh dùng ?ca=<hạt giống>&da=<slug>: cùng hạt giống → cùng ca (cùng giá trị đo, cùng hình thức). Hạt giống chia hết
// cho 8 → hình thức 'roi' (đá rời), không bật ca khó (ban.ts moHatGiong). &dc=<mã> cầm sẵn dụng cụ.
// v7 3D-5: thêm hiện tượng quang học (mắt mèo, opal, ánh trăng, ánh labrador, đổi màu) ở Kho và bàn, bậc Vừa và Thấp;
// đá thô ?hinh=tho ở kính lúp 1,0×; 4 cảnh 375×812 (3D-6: chuẩn bị tới khung đầu, khung chặn lúc chuẩn bị); opal ở kính
// lúp đổi đèn bút (3D-2, bậc Vừa và Cao). Số đo từ lưới điểm ảnh (chup({ luoi })) là hàm thuần ở cuối mục "Chấm".
// Sao: chưa đá nào mang kiểu 'sao' (3D-4 để đợt sau), nên chỉ chấm bằng hàm thuần ở kiem-tieu-chi.mts.
// v8 3D-1: mốc pixel của cảnh hiện tượng v7 (moc/v7-hien-tuong.json): `--chon v7` in riêng các cảnh đó (canhMocV7),
// `--cham <kq> --ghi-moc moc/v7-hien-tuong.json` ghi bản gọn (rutGonMoc: số đo, lưới, dòng chấm; bỏ ảnh). So lần sau
// với mốc: so-moc.mts --hien-tuong. v8 3D-6: thêm opal ở kính lúp Xưởng, đổi trường tối ↔ sáng (xuong-kinh-lup-den-but).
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

/** v7 3D-5: hiện tượng quang học có ảnh mốc. chup(laKho): tên các lần chụp và thao tác giữa chúng. */
type HienTuong = {
  id: 'mat-meo' | 'opal' | 'anh-trang' | 'labrador' | 'doi-mau'; da: string; tieuChi: string;
  chup(laKho: boolean): { ten: string[]; thao(xoay: string): string[] };
};
const XOAY_20 = { ten: ['xoay-0', 'xoay-20'], thao: (x: string) => [`chup "xoay-0"; ${x} 20° quanh trục đứng; chup "xoay-20"`] };
const XOAY_90 = {
  ten: Array.from({ length: 10 }, (_, i) => `xoay-${i * 10}`),
  thao: (x: string) => [`chup "xoay-0", rồi ${x} từng bước 10° tới 90°, mỗi bước chup "xoay-<góc>"`],
};
export const HIEN_TUONG: readonly HienTuong[] = [
  { id: 'mat-meo', da: 'chrysoberyl-mat-meo', tieuChi: 'dải rộng ≤ 15% bề ngang, đỉnh / trung vị ≥ 1,6, xoay 20° dời ≥ 10%', chup: () => XOAY_20 },
  { id: 'opal', da: 'opal', tieuChi: '≥ 30% ô đổi sắc độ ≥ 60° khi xoay 0→90°', chup: () => XOAY_90 },
  { id: 'anh-trang', da: 'da-mat-trang', tieuChi: 'thuỳ sáng: p98 / trung vị ≥ 1,3; xoay 20° tâm thuỳ dời ≥ 10%', chup: () => XOAY_20 },
  { id: 'labrador', da: 'labradorite', tieuChi: '≥ 30% ô đổi trạng thái loé khi xoay 0→90°', chup: () => XOAY_90 },
  {
    id: 'doi-mau', da: 'alexandrite',
    tieuChi: 'Kho: sắc độ tâm lệch ≥ 60° giữa đèn ngày và đèn vàng, mỗi chế độ ΔE2000 ≤ 8 so màu bài; bàn: chỉ in (3D-3 để đợt sau)',
    chup: (laKho) => (laKho
      ? { ten: ['den-ngay', 'den-vang'], thao: () => ['bấm "Đèn ngày", chup "den-ngay" (mauSac: màu bài dưới ánh sáng ngày)', 'bấm "Đèn vàng", chờ 1 s, chup "den-vang" (mauSac: màu bài dưới đèn sợi đốt)'] }
      : XOAY_20),
  },
];
/** v7 3D-5: đá thô ở kính lúp 1,0× (thạch anh tím: sọc ngang; kim cương bát diện: trigon; tourmaline: sọc dọc). */
export const DA_THO = ['thach-anh-tim', 'kim-cuong', 'tourmaline'] as const;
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
  // v7 3D-5: hiện tượng quang học, mỗi hiện tượng × (Kho, bàn) × (Vừa, Thấp).
  const LUOI = 'luoi: [{ ten: "da", x, y, w, h, nx: 32, ny: 32 }] ôm sát viên đá (đặt theo lần chụp đầu, giữ nguyên cho các lần sau)';
  for (const ht of HIEN_TUONG) for (const noi of ['kho', 'ban'] as const) for (const bac of ['vua', 'thap'] as const) {
    const laKho = noi === 'kho';
    const xoay = laKho ? 'kéo ngang trên khung xem trước' : 'kéo xoay đá trên bàn';
    const c = ht.chup(laKho);
    ds.push({
      id: `${ht.da}/${bac}/ht-${noi}`,
      url: laKho ? `${GOC}/da/?thu-muc=tat-ca&bac=${bac}&debug=hieu-nang` : url(ht.da, bac),
      thaoTac: [
        ...(laKho ? [`bật giảm chuyển động (Rendering > prefers-reduced-motion) để đá không tự xoay; bấm tệp ${ht.da} (li[data-id="${ht.da}"])`] : []),
        laKho ? '__do3d.batDau() sau khi khung xem trước hiện đá' : CHUNG[0]!,
        `danhDau("xoay") rồi ${xoay}`,
        ...c.thao(xoay),
      ],
      do: [
        `chup({ ${LUOI}${ht.id === 'doi-mau' && laKho ? ', mauSac: <màu bài của chế độ đèn>' : ''} }) tên ${c.ten.join(', ')}`,
        `ketQua() (đoạn "xoay": programMoi 0); chấm: ${ht.tieuChi}`,
      ],
    });
  }
  // v7 3D-5: đá thô ở kính lúp 1,0× (tiêu chí cũ 3D-Đ3).
  for (const da of DA_THO) {
    ds.push({
      id: `${da}/vua/tho-lup`,
      url: `${GOC}/phong-kiem-dinh/?thu=1&dapan=${da}&hinh=tho&dc=kinh-lup&bac=vua&debug=hieu-nang`,
      thaoTac: [...CHUNG, 'mở kính lúp, độ phóng 1,0×, xoay đá cho một mặt lăng trụ (mặt chứa trục c) quay về máy'],
      do: [
        'chup "lup" với luoi: [{ ten: "mat", x, y, w, h, nx: 1, ny: 32 }]: dải dọc theo trục c trên một mặt lăng trụ',
        'dạng có đầu vỡ: thêm vung [{ ten: "dau-vo", … }, { ten: "mat-tinh-the", … }] cùng lần chụp',
        'chấm: độ lệch chuẩn độ chói dọc trục c ≥ 0,03; đầu vỡ tối hơn mặt tinh thể ≥ 15%',
      ],
    });
  }
  // v7 3D-6: 375×812, bậc Vừa: chuẩn bị tới khung đầu, khung chặn lúc chuẩn bị, đi qua 6 dụng cụ không sinh chương trình.
  const K375 = 'resize_window 375×812 TRƯỚC khi mở URL (chuẩn bị chạy ngay lúc nạp trang)';
  const HN375 = 'ketQua(): hn.msToiKhungDau ≤ 600, hn.khungDaiChuanBi = 0';
  ds.push(
    {
      id: 'hong-ngoc/vua/375-nghi', url: url('hong-ngoc', 'vua'),
      thaoTac: [K375, ...CHUNG, 'chờ HUD ghi "nền … ms" (phần nền xong); danhDau("qua-6-dung-cu") rồi lần lượt bấm 6 dụng cụ trên giá, mỗi cái chờ 1 s'],
      do: [`${HN375}; đoạn "qua-6-dung-cu": programMoi 0, hnMoi khớp programMoi`],
    },
    {
      id: 'chrysoberyl-mat-meo/vua/375-ht-ban', url: url('chrysoberyl-mat-meo', 'vua'),
      thaoTac: [K375, ...CHUNG, 'danhDau("xoay") rồi kéo xoay đá', ...XOAY_20.thao('kéo xoay đá trên bàn')],
      do: [`chup({ ${LUOI} })`, `${HN375}; dải như cảnh ht-ban`],
    },
    {
      id: 'opal/vua/375-kho', url: `${GOC}/da/?thu-muc=tat-ca&bac=vua&debug=hieu-nang`,
      thaoTac: [K375, 'bấm tệp opal, mở khung xem trước', '__do3d.batDau() khi đá hiện'],
      do: ['chup({ anh: true }) tên "nghi"', HN375],
    },
    {
      id: 'sapphire/vua/375-xuong-kinh-lup', url: `${GOC}/phong-kiem-dinh/xuong/kinh-lup/?da=sapphire&bac=vua&debug=hieu-nang`,
      thaoTac: [K375, '__do3d.batDau() sau khi sân khấu hiện đá', 'danhDau("num") rồi quay núm lấy nét nông tới sâu'],
      do: [`${HN375}; đoạn "num": hnMoi khớp programMoi (HUD khớp __do3d, treo từ v6)`],
    },
  );
  // v7 3D-2: opal ở kính lúp, đổi đèn bút tối ↔ sáng (Vừa; Cao là ảnh mốc kính lúp bậc Cao còn treo từ v6).
  for (const bac of ['vua', 'cao'] as const) {
    ds.push({
      id: `opal/${bac}/kinh-lup-den-but`, url: `${GOC}/phong-kiem-dinh/?thu=1&dapan=opal&dc=kinh-lup&bac=${bac}&debug=hieu-nang`,
      thaoTac: [...CHUNG, 'mở kính lúp, chờ đá yên', 'danhDau("doi-den-but") rồi kéo núm đèn bút về tối, chup "den-but-toi"; kéo về sáng, chup "den-but-sang"'],
      do: [`chup({ ${LUOI}, anh: true })`, 'chấm: ≥ 30% ô đổi trạng thái loé; đoạn "doi-den-but" programMoi 0'],
    });
  }
  // v8 3D-6: opal ở kính lúp Xưởng, đèn bút theo trường (san-khau.ts datNguonDen): đổi trường đổi ô loé, không biên dịch.
  for (const bac of ['vua', 'cao'] as const) {
    ds.push({
      id: `opal/${bac}/xuong-kinh-lup-den-but`, url: `${GOC}/phong-kiem-dinh/xuong/kinh-lup/?da=opal&bac=${bac}&debug=hieu-nang`,
      thaoTac: ['__do3d.batDau() sau khi sân khấu hiện đá', 'chọn trường tối, chup "truong-toi"', 'danhDau("doi-truong") rồi chọn trường sáng, chup "truong-sang"'],
      do: [`chup({ ${LUOI} })`, 'chấm: ≥ 30% ô đổi sắc độ ≥ 60° giữa hai trường (in kèm phần ô đổi loé); đoạn "doi-truong" programMoi 0'],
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

/**
 * v8 3D-1: cảnh của mốc pixel v7 (moc/v7-hien-tuong.json): hiện tượng × Kho/bàn × Vừa/Thấp, đá thô ở kính lúp, 4 cảnh
 * 375, opal đèn bút (bàn) và đổi trường (Xưởng), kính lúp Xưởng bậc Cao.
 */
export function canhMocV7(ds: Canh[] = maTran()): Canh[] {
  return ds.filter((c) => {
    const [, bac, dc = ''] = c.id.split('/');
    return /^ht-/.test(dc) || dc === 'tho-lup' || dc.startsWith('375-') || dc === 'kinh-lup-den-but'
      || dc === 'xuong-kinh-lup-den-but' || (dc === 'xuong-kinh-lup' && bac === 'cao');
  });
}

// ---------- Chấm ----------
type TomTat = {
  ten: string; khung: { n: number; trungVi: number | null; p95: number | null; max: number | null; tren50: number };
  ve: { khung: number; drawToiDa: number; drawTb: number; tamGiacToiDa: number }; loaf: number[]; programMoi: number;
  heap: { dau: number; cuoi: number } | null;
  hn?: { gpuTrungVi: number | null; gpuP95: number | null; rtToiDa: number; programs: number } | null;
};
type Vung = Record<string, { choi: number; hex: string; deltaE?: number }>;
/** Bản chụp HUD lúc gọi ketQua() (trong-trang.js, v7 3D-6). */
type HnCuoi = { msChuanBi: number | null; msChuanBiNen: number | null; msToiKhungDau: number | null; khungDaiChuanBi: number | null; programsMoi: number | null };
type Chup = { vung: Vung; luoi?: Record<string, Luoi> };
export type KetQuaCanh = {
  ketQua?: { doan: (TomTat & { hnMoi?: number | null })[]; dpr?: number; hn?: HnCuoi | null };
  dungYen?: TomTat & { khungVe: number };
  chup?: Record<string, Chup>;
};
/** ok null = chỉ in (không có ngưỡng, hoặc phải đối chiếu bài). */
export type Dong = { id: string; ok: boolean | null; chu: string };

/** Dụng cụ có RT riêng khi đang dùng (mục 1 "Ngân sách": Vừa ≤ 1 RT ngoài RT của dụng cụ đang dùng). */
const RT_DUNG_CU: Record<string, number> = { 'kinh-lup': 1, 'xuong-kinh-lup': 1, 'xuong-kinh-lup-den-but': 1, 'kinh-lup-den-but': 1, 'luong-sac': 1, 'chat-long': 1 };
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
      // v7 3D-6: HUD và __do3d cùng một mốc "mới sau chuẩn bị".
      if (!laGoc && d.hnMoi != null) bao(`${ma} [HUD khớp __do3d]`, d.hnMoi === d.programMoi, `HUD mới sau chuẩn bị +${d.hnMoi}, __do3d ${d.programMoi}`);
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
    const laHt = !!dc && /(^|-)ht-/.test(dc);
    for (const [ten, a] of Object.entries(ch)) {
      const tam = a.vung.tam;
      // Cảnh hiện tượng: tâm đá có loé, dải; đổi màu chấm riêng (≤ 8) ở chamHienTuong.
      if (tam?.deltaE != null && !laHt) bao(`${id} [${ten}]`, tam.deltaE <= 5, `ΔE2000 tâm đá so màu bài ${tam.deltaE}`);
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
    // v7 3D-5 (hiện tượng, đá thô), 3D-6 (375), 3D-2 (đèn bút).
    if (laHt) for (const d of chamHienTuong(da!, dc!, ch)) bao(`${id} ${d.ten}`, d.ok, d.chu);
    if (dc === 'tho-lup') for (const d of chamDaTho(ch)) bao(`${id} ${d.ten}`, d.ok, d.chu);
    const hn = c.ketQua?.hn;
    if (dc?.startsWith('375-') && hn) {
      bao(`${id} [chuẩn bị tới khung đầu]`, hn.msToiKhungDau != null && hn.msToiKhungDau <= 600,
        `${hn.msToiKhungDau ?? '?'} ms (≤ 600; phần đầu ${hn.msChuanBi ?? '?'} ms, nền ${hn.msChuanBiNen ?? 'chưa xong'})`);
      bao(`${id} [khung chặn > 100 ms lúc chuẩn bị]`, hn.khungDaiChuanBi === 0, `${hn.khungDaiChuanBi ?? '?'} (0)`);
    }
    if (dc === 'kinh-lup-den-but') {
      const a = ch['den-but-toi']?.luoi?.da, b = ch['den-but-sang']?.luoi?.da;
      if (a && b) { const f = phanODoiLoe([a, b]); bao(`${id} [đèn bút đổi loé]`, f >= 0.3, `${(f * 100).toFixed(0)}% ô đổi trạng thái loé (≥ 30%)`); }
    }
    // v8 3D-6: Xưởng, trường tối ↔ sáng: tiêu chí là sắc độ (docs/nang-cap/v8.md), phần ô đổi loé chỉ in.
    if (dc === 'xuong-kinh-lup-den-but') {
      const a = ch['truong-toi']?.luoi?.da, b = ch['truong-sang']?.luoi?.da;
      if (a && b) {
        const f = phanODoiSac([a, b]);
        bao(`${id} [đổi trường: sắc độ]`, f >= 0.3, `${(f * 100).toFixed(0)}% ô đổi sắc độ ≥ 60° (≥ 30%)`);
        bao(`${id} [đổi trường: loé]`, null, `${(phanODoiLoe([a, b]) * 100).toFixed(0)}% ô đổi trạng thái loé`);
      }
    }
    // Giảm chuyển động: ảnh cuối trùng bản có hoạt cảnh.
    for (const vung of ['tam', 'quanh']) {
      const a = v('cuoi', vung), b = v('cuoi-giam', vung);
      if (a && b) { const e = deltaEHex(a.hex, b.hex); bao(`${id} [giảm chuyển động, ${vung}]`, e <= 2, `ΔE ${e.toFixed(2)} (≤ 2)`); }
    }
  }
  return ra;
}

// ---------- v7 3D-5: số đo trên lưới điểm ảnh (thuần) ----------
/** Lưới của chup({ luoi }) (trong-trang.js): nx × ny ô theo hàng, cw, ch cỡ ô (điểm ảnh canvas). */
export type Luoi = { nx: number; ny: number; cw?: number; ch?: number; choi: number[]; sac: (number | null)[]; bao?: number[] };
type O = { i: number; x: number; y: number; v: number };

/** Ô nằm trong elip nội tiếp khung lưới (viên đá; lưới một hàng hay một cột lấy hết), toạ độ tâm ô theo điểm ảnh. */
export function oTrongDa(l: Luoi): O[] {
  const cw = l.cw ?? 1, ch = l.ch ?? 1;
  const ds: O[] = [];
  for (let j = 0; j < l.ny; j++) for (let i = 0; i < l.nx; i++) {
    const u = (i + 0.5) / l.nx - 0.5, w = (j + 0.5) / l.ny - 0.5;
    if (l.nx > 1 && l.ny > 1 && u * u + w * w > 0.25) continue;
    const k = j * l.nx + i;
    const v = l.choi[k];
    if (v == null || !Number.isFinite(v)) continue;
    ds.push({ i: k, x: (i + 0.5) * cw, y: (j + 0.5) * ch, v });
  }
  return ds;
}
const phanViSo = (a: number[], p: number) => {
  if (!a.length) return Number.NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]!;
};
const beNgang = (l: Luoi) => l.nx * (l.cw ?? 1);

/**
 * Dải sáng (mắt mèo) hay thuỳ sáng (ánh trăng): ô ≥ trung vị + 0,5·(p98 − trung vị). tiSoDinh = p98 / trung vị; huong:
 * trục chính của các ô sáng; rong: bề dày theo phương vuông góc (p5–p95, cộng một ô) / bề ngang đá; tam: trọng tâm.
 * null khi không có ô nào trong đá.
 */
export function doDai(l: Luoi): { tiSoDinh: number; rong: number; tam: [number, number]; huong: [number, number]; soO: number } | null {
  const ds = oTrongDa(l);
  if (!ds.length) return null;
  const vs = ds.map((o) => o.v);
  const tv = phanViSo(vs, 0.5), dinh = phanViSo(vs, 0.98);
  const tiSoDinh = dinh / Math.max(tv, 1e-6);
  const nguong = tv + 0.5 * (dinh - tv);
  const sang = dinh > tv ? ds.filter((o) => o.v >= nguong) : [];
  if (!sang.length) return { tiSoDinh, rong: 0, tam: [Number.NaN, Number.NaN], huong: [1, 0], soO: 0 };
  const mx = sang.reduce((s, o) => s + o.x, 0) / sang.length, my = sang.reduce((s, o) => s + o.y, 0) / sang.length;
  let sxx = 0, syy = 0, sxy = 0;
  for (const o of sang) { const dx = o.x - mx, dy = o.y - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
  const goc = 0.5 * Math.atan2(2 * sxy, sxx - syy);
  const u: [number, number] = [Math.cos(goc), Math.sin(goc)];
  const v: [number, number] = [-u[1], u[0]];
  const chieu = sang.map((o) => (o.x - mx) * v[0] + (o.y - my) * v[1]);
  const oTheoV = Math.abs(v[0]) * (l.cw ?? 1) + Math.abs(v[1]) * (l.ch ?? 1);
  const rong = (phanViSo(chieu, 0.95) - phanViSo(chieu, 0.05) + oTheoV) / beNgang(l);
  return { tiSoDinh, rong, tam: [mx, my], huong: u, soO: sang.length };
}

/** Dải dời bao nhiêu giữa hai lần chụp, theo phương vuông góc với dải lần đầu, phần bề ngang đá. */
export function doiDai(a: Luoi, b: Luoi): number {
  const x = doDai(a), y = doDai(b);
  if (!x?.soO || !y?.soO) return Number.NaN;
  return Math.abs((y.tam[0] - x.tam[0]) * -x.huong[1] + (y.tam[1] - x.tam[1]) * x.huong[0]) / beNgang(a);
}

/** Thuỳ sáng dời bao nhiêu (khoảng cách hai trọng tâm, phần bề ngang đá). */
export function doiThuy(a: Luoi, b: Luoi): number {
  const x = doDai(a), y = doDai(b);
  if (!x?.soO || !y?.soO) return Number.NaN;
  return Math.hypot(y.tam[0] - x.tam[0], y.tam[1] - x.tam[1]) / beNgang(a);
}

/**
 * Số đỉnh sáng quanh vòng (0,3–0,95 bán kính đá), soCung cung, làm mượt [1 2 1]; đỉnh phải cao hơn đáy + 0,5·(cao − đáy).
 * Một dải qua vòm (mắt mèo) ra 2, sao 6 cánh ra 6. Cung không có ô nào: 0.
 */
export function soDinhVong(l: Luoi, soCung = 24): number {
  const cx = beNgang(l) / 2, cy = (l.ny * (l.ch ?? 1)) / 2;
  const tong = new Array<number>(soCung).fill(0), dem = new Array<number>(soCung).fill(0);
  for (const o of oTrongDa(l)) {
    const dx = (o.x - cx) / cx, dy = (o.y - cy) / cy;
    const r = Math.hypot(dx, dy);
    if (r < 0.3 || r > 0.95) continue;
    const k = Math.floor((((Math.atan2(dy, dx) / (2 * Math.PI)) + 1) % 1) * soCung) % soCung;
    tong[k]! += o.v;
    dem[k]!++;
  }
  if (dem.some((n) => n === 0)) return 0;
  const tb = tong.map((t, k) => t / dem[k]!);
  const m = tb.map((_, k) => (tb[(k + soCung - 1) % soCung]! + 2 * tb[k]! + tb[(k + 1) % soCung]!) / 4);
  const hi = Math.max(...m), lo = Math.min(...m);
  if (!(hi > lo)) return 0;
  const nguong = lo + 0.5 * (hi - lo);
  let n = 0;
  for (let k = 0; k < soCung; k++) {
    const truoc = m[(k + soCung - 1) % soCung]!, sau = m[(k + 1) % soCung]!;
    if (m[k]! >= nguong && m[k]! > truoc && m[k]! >= sau) n++;
  }
  return n;
}

/** Khoảng sắc độ nhỏ nhất (độ) chứa mọi sắc độ đã cho, trên vòng màu. */
export function khoangSac(ds: number[]): number {
  if (ds.length < 2) return 0;
  const s = ds.map((h) => ((h % 360) + 360) % 360).sort((a, b) => a - b);
  let ho = 360 - s[s.length - 1]! + s[0]!;
  for (let i = 1; i < s.length; i++) ho = Math.max(ho, s[i]! - s[i - 1]!);
  return 360 - ho;
}

/** Phần ô trong đá có sắc độ đổi ≥ nguong độ qua các lần chụp (chỉ tính lần ô có màu rõ: bao ≥ 0,15). */
export function phanODoiSac(ds: Luoi[], nguong = 60): number {
  const o = ds.length ? oTrongDa(ds[0]!) : [];
  if (!o.length) return 0;
  let n = 0;
  for (const { i } of o) {
    const hs: number[] = [];
    for (const l of ds) { const h = l.sac[i]; if (h != null && (l.bao?.[i] ?? 1) >= 0.15) hs.push(h); }
    if (khoangSac(hs) >= nguong) n++;
  }
  return n / o.length;
}

/** Phần ô trong đá đổi trạng thái loé (độ chói ≥ 1,5 × trung vị của chính lần chụp đó) ít nhất một lần. */
export function phanODoiLoe(ds: Luoi[]): number {
  if (ds.length < 2) return 0;
  const o = oTrongDa(ds[0]!);
  if (!o.length) return 0;
  const loe = ds.map((l) => {
    const tv = phanViSo(oTrongDa(l).map((x) => x.v), 0.5);
    return (i: number) => (l.choi[i] ?? 0) >= 1.5 * tv;
  });
  let n = 0;
  for (const { i } of o) { const a = loe[0]!(i); if (loe.some((f) => f(i) !== a)) n++; }
  return n / o.length;
}

/** Độ lệch chuẩn độ chói của mọi ô (dải dọc trục c của đá thô). */
export function lechChuanChoi(l: Luoi): number {
  const v = l.choi.filter((x) => Number.isFinite(x));
  if (v.length < 2) return 0;
  const tb = v.reduce((s, x) => s + x, 0) / v.length;
  return Math.sqrt(v.reduce((s, x) => s + (x - tb) ** 2, 0) / v.length);
}

/** Sắc độ (độ) của màu hex; null khi gần xám. */
export function sacHex(hex: string): number | null {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];
  const mx = Math.max(r, g, b), c = mx - Math.min(r, g, b);
  if (!(c > 0.04)) return null;
  const x = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
  return ((x * 60) + 360) % 360;
}

type DongHt = { ten: string; ok: boolean | null; chu: string };
const HT_THEO_DA = new Map<string, HienTuong['id']>(HIEN_TUONG.map((h) => [h.da, h.id]));

/** Chấm một cảnh hiện tượng (v7 3D-5) từ các lần chụp có lưới "da". */
export function chamHienTuong(da: string, dc: string, ch: Record<string, Chup>): DongHt[] {
  const ra: DongHt[] = [];
  const ht = HT_THEO_DA.get(da);
  const L = (ten: string) => ch[ten]?.luoi?.da;
  const laKho = dc.endsWith('kho');
  const quet = Object.keys(ch).filter((k) => /^xoay-\d+$/.test(k))
    .sort((a, b) => Number(a.slice(5)) - Number(b.slice(5))).map(L).filter((x): x is Luoi => !!x);
  const pt = (x: number) => `${(x * 100).toFixed(1)}%`;
  if (ht === 'mat-meo') {
    const a = L('xoay-0'), b = L('xoay-20');
    const d = a ? doDai(a) : null;
    if (a && d) {
      ra.push({ ten: '[mắt mèo: bề rộng dải]', ok: d.soO > 0 && d.rong <= 0.15, chu: `${pt(d.rong)} bề ngang (≤ 15%)` });
      ra.push({ ten: '[mắt mèo: đỉnh / trung vị]', ok: d.tiSoDinh >= 1.6, chu: `${d.tiSoDinh.toFixed(2)} (≥ 1,6)` });
      ra.push({ ten: '[mắt mèo: số đỉnh quanh vòng]', ok: null, chu: `${soDinhVong(a)} (một dải qua vòm: 2)` });
    }
    if (a && b) { const s = doiDai(a, b); ra.push({ ten: '[mắt mèo: xoay 20°]', ok: s >= 0.1, chu: `dải dời ${pt(s)} bề ngang (≥ 10%)` }); }
  } else if (ht === 'anh-trang') {
    const a = L('xoay-0'), b = L('xoay-20');
    const d = a ? doDai(a) : null;
    if (d) ra.push({ ten: '[ánh trăng: thuỳ sáng]', ok: d.tiSoDinh >= 1.3, chu: `p98 / trung vị ${d.tiSoDinh.toFixed(2)} (≥ 1,3)` });
    if (a && b) { const s = doiThuy(a, b); ra.push({ ten: '[ánh trăng: xoay 20°]', ok: s >= 0.1, chu: `tâm thuỳ dời ${pt(s)} (≥ 10%)` }); }
  } else if (ht === 'opal') {
    if (quet.length >= 2) { const f = phanODoiSac(quet); ra.push({ ten: '[opal: đổi sắc]', ok: f >= 0.3, chu: `${pt(f)} ô đổi sắc độ ≥ 60° qua ${quet.length} góc (≥ 30%)` }); }
  } else if (ht === 'labrador') {
    if (quet.length >= 2) { const f = phanODoiLoe(quet); ra.push({ ten: '[labrador: mảng loé]', ok: f >= 0.3, chu: `${pt(f)} ô đổi trạng thái loé qua ${quet.length} góc (≥ 30%)` }); }
  } else if (ht === 'doi-mau') {
    const n = ch['den-ngay']?.vung.tam, v = ch['den-vang']?.vung.tam;
    if (laKho && n && v) {
      const hn = sacHex(n.hex), hv = sacHex(v.hex);
      const lech = hn == null || hv == null ? 0 : khoangSac([hn, hv]);
      ra.push({ ten: '[đổi màu: sắc độ]', ok: lech >= 60, chu: `đèn ngày ${n.hex}, đèn vàng ${v.hex}: lệch ${lech.toFixed(0)}° (≥ 60°)` });
      for (const [ten, x] of [['đèn ngày', n], ['đèn vàng', v]] as const) {
        if (x.deltaE != null) ra.push({ ten: `[đổi màu: ${ten} so màu bài]`, ok: x.deltaE <= 8, chu: `ΔE2000 ${x.deltaE} (≤ 8)` });
      }
    } else if (!laKho) {
      const t = ch['xoay-0']?.vung.tam;
      if (t) ra.push({ ten: '[đổi màu trên bàn]', ok: null, chu: `tâm ${t.hex} (bàn chưa có công tắc đèn: 3D-3)` });
    }
  }
  return ra;
}

/** Đá thô ở kính lúp (tiêu chí cũ 3D-Đ3). */
export function chamDaTho(ch: Record<string, Chup>): DongHt[] {
  const ra: DongHt[] = [];
  const c = ch.lup;
  if (!c) return ra;
  const mat = c.luoi?.mat;
  if (mat) { const s = lechChuanChoi(mat); ra.push({ ten: '[đá thô: vân dọc trục c]', ok: s >= 0.03, chu: `độ lệch chuẩn độ chói ${s.toFixed(3)} (≥ 0,03)` }); }
  const vo = c.vung['dau-vo'], tt = c.vung['mat-tinh-the'];
  if (vo && tt) { const k = vo.choi / Math.max(tt.choi, 1e-6); ra.push({ ten: '[đá thô: đầu vỡ]', ok: k <= 0.85, chu: `đầu vỡ / mặt tinh thể ${k.toFixed(2)} (≤ 0,85)` }); }
  return ra;
}

/**
 * v8 3D-1: bản gọn của một lần đo để làm mốc: giữ số đo (ketQua, dungYen), vùng và lưới của mỗi lần chụp, bỏ ảnh
 * (giuAnh: giữ), kèm các dòng chấm lúc ghi. Chỉ giữ cảnh có trong `chon` (mặc định mọi cảnh).
 */
export function rutGonMoc(kq: { canh: Record<string, KetQuaCanh & { chup?: Record<string, Chup & { anh?: string }> }> }, o: { ghiChu?: string; chon?: Set<string>; giuAnh?: boolean } = {}) {
  const canh: Record<string, KetQuaCanh> = {};
  for (const [id, c] of Object.entries(kq.canh)) {
    if (o.chon && !o.chon.has(id)) continue;
    const chup: Record<string, Chup> = {};
    for (const [ten, a] of Object.entries(c.chup ?? {})) {
      const { anh, ...con } = a as Chup & { anh?: string; w?: number; h?: number; luc?: number };
      chup[ten] = o.giuAnh && anh ? { ...con, anh } as Chup : con;
    }
    canh[id] = { ...(c.ketQua ? { ketQua: c.ketQua } : {}), ...(c.dungYen ? { dungYen: c.dungYen } : {}), ...(c.chup ? { chup } : {}) };
  }
  const gon = { canh };
  return { ghiChu: o.ghiChu ?? '', soCanh: Object.keys(canh).length, cham: chamKetQua(gon), ...gon };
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
  const fileMoc = lay('--ghi-moc');
  if (fileCham && fileMoc) {
    const kq = JSON.parse(readFileSync(fileCham, 'utf8'));
    const m = rutGonMoc(kq, { ghiChu: lay('--ghi-chu') ?? kq.ghiChu, chon: doiSo.includes('--chi-v7') ? new Set(canhMocV7().map((c) => c.id)) : undefined });
    writeFileSync(fileMoc, JSON.stringify(m, null, 1));
    console.log(`Đã ghi mốc ${m.soCanh} cảnh vào ${fileMoc}`);
  } else if (fileCham) cham(fileCham, lay('--truoc'));
  else {
    const ds = lay('--chon') === 'v7' ? canhMocV7() : maTran();
    const fileGhi = lay('--ghi');
    if (fileGhi) { writeFileSync(fileGhi, JSON.stringify(ds, null, 1)); console.log(`Đã ghi ${ds.length} cảnh vào ${fileGhi}`); }
    else {
      for (const c of ds) console.log(`${c.id}\n  ${c.url}\n  - ${[...c.thaoTac, ...c.do].join('\n  - ')}`);
      console.log(`\n${ds.length} cảnh.`);
    }
  }
}
