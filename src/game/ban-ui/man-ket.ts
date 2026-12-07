// Màn kết một mẫu và tổng kết ca trực của bàn thẩm định (P9, V15; docs/phien-ban/v15-chot.md mục 1.3).
// Khuôn: một tiêu đề (kết quả + điểm), một bảng đối chiếu (kênh đã đo × nghi vấn, ✕ ở ô đã loại), tối đa hai dòng
// chữ, hàng cuối: link bài, link Lịch sử, thêm link "So sánh X và Y" khi đã chọn sai ít nhất một lần (linkSoSanh), một
// nút "Mẫu tiếp". Không in nguồn (nguồn chỉ ở bài viết). Bảng chỉ dựng SAU khi người chơi đóng dấu: lúc này
// mới được chỉ ra kênh nào loại nghi vấn nào (luật nghi vấn mới, mục 1.2 d).
// Import nội bộ có đuôi .ts để man-ket.test.ts chạy bằng node (không import do-vui: file đó kéo luu.ts, cau-hoi.ts).
import { CAC_BUOC, doanPhanBiet, type DaGame, type DungCu, type MaPhepDo } from '../kiem-dinh.ts';
import { soViet } from '../doc-thong-so.ts';
import {
  GIA_DUNG_CU, TEN_KET_LUAN_NG, TEN_NGAN_NG, TEN_NOI, giaTriNgan, khopQuanSat, lyDoNguonGoc, noiChim,
  phepDoDuocDung, tenKenh, type CaBan, type KetLuanNguonGoc, type MaDungCu, type QuanSat,
} from '../ban.ts';
import { URL_LICH_SU } from '../lien-ket-url.ts';
import { tenDayDu, tenHaiDong } from '../../ten-da.ts';
import type { TienDoBac } from '../luu.ts';
import type { DongCa, KetQuaMau, TaoManKet, TaoTongKet } from './hop-dong.ts';

/** Như tao của do-vui.ts. */
function tao<K extends keyof HTMLElementTagNameMap>(the: K, thuocTinh: Record<string, string> = {}, ...con: (Node | string)[]) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh)) el.setAttribute(k, v);
  el.append(...con);
  return el;
}

const BAI_NGUON_GOC = '/chu-de/kiem-dinh-7-tong-hop-va-xu-ly/';
const XUONG = '/phong-kiem-dinh/xuong/';
/** Id thật của mục "Nhận biết & kiểm định" ở trang đá (markdoc.config.mjs đổi tiêu đề thành neo không dấu). */
const NEO_NHAN_BIET = '#nhan-biet-kiem-dinh';
const thuong = (s: string) => s.toLocaleLowerCase('vi');
const an = (chu: string) => tao('span', { class: 'visually-hidden' }, chu);
/** v8 GD-3: tên ở hàng bảng; có tên Việt thì thêm dòng nhỏ (kiểu .mk-viet ở ca-kiem-dinh.astro). */
const tenHang = (d: Pick<DaGame, 'ten' | 'tenViet'>, chinh: Node | string = tenHaiDong(d).chinh): (Node | string)[] => {
  const phu = tenHaiDong(d).phu;
  return phu ? [chinh, tao('span', { class: 'mk-viet' }, phu)] : [chinh];
};

// ---------- Bảng đối chiếu ----------
/** Một cột của bảng = một nhóm kênh (mọi cốc chất lỏng gộp thành cột "Tỷ trọng"). */
type Cot = { khoa: string; ten: string; ma: MaPhepDo[] };
const TEN_COT: Record<string, string> = {
  chietSuat: 'Chiết suất', luongChiet: 'Lưỡng chiết', tyTrong: 'Tỷ trọng', phanCuc: 'Phân cực', daSac: 'Đa sắc',
  phatQuangDai: 'UV dài', phatQuangNgan: 'UV ngắn', catKhai: 'Cát khai',
};
const khoaCot = (ma: MaPhepDo): string | null =>
  ma.startsWith('chatLong-') ? 'tyTrong' : ma in TEN_COT ? ma : null; // bao thể, dấu vết: manh mối chữ, không thành cột

function cacCot(thuTu: MaPhepDo[]): Cot[] {
  const ra = new Map<string, Cot>();
  for (const ma of thuTu) {
    const k = khoaCot(ma);
    if (!k) continue;
    const c = ra.get(k) ?? { khoa: k, ten: TEN_COT[k], ma: [] };
    if (!c.ma.includes(ma)) c.ma.push(ma);
    ra.set(k, c);
  }
  // Thứ tự cột cố định theo bảng, không theo thứ tự đo: đọc ngang dễ hơn.
  const thuTuCot = Object.keys(TEN_COT);
  return [...ra.values()].sort((a, b) => thuTuCot.indexOf(a.khoa) - thuTuCot.indexOf(b.khoa));
}

/**
 * Ô giá trị trong bài của một nghi vấn cho phép đo `ma` (L15): một hàm cho bảng đối chiếu ở màn kết và bảng số lúc đo
 * (ban-tham-dinh.ts), để cùng một ô không ghi hai chữ khác nhau. Chỉ số hay nhãn ngắn (giaTriNgan của ban.ts); bài không
 * ghi thì "–", bài ghi nhưng không xếp được lớp thì "tuỳ mẫu".
 */
export function oNghiVan(d: DaGame, ma: MaPhepDo): string {
  return giaTriNgan(d, ma) ?? '–';
}

/** Kết quả đo trên mẫu, dạng ô bảng (ngắn, cùng chữ với sổ ghi). */
function oMau(c: Cot, qs: QuanSat, dc: DungCu, dapAn: DaGame): string {
  switch (c.khoa) {
    case 'chietSuat':
      if (!qs.ri) return '–';
      return 'otl' in qs.ri ? `âm (trên ${soViet(dc.khucXaKe.gioiHan)})` : soViet(qs.ri.gt, 3);
    case 'luongChiet':
      return qs.luongChiet === null ? '–' : soViet(qs.luongChiet, 3);
    case 'tyTrong':
      if (qs.tyTrong === null) return '–';
      return c.ma.map((ma) => {
        const cl = dc.chatLong.danhSach[Number(ma.slice(9))];
        return cl ? `${soViet(cl.tyTrong)}: ${TEN_NOI[noiChim(qs.tyTrong!, cl.tyTrong, dc.chatLong.dungSai)]}` : '';
      }).filter(Boolean).join(', ');
    case 'phanCuc':
      // v4 GD-6: điều sẽ thấy, cùng bộ chữ với hàng nghi vấn (giaTriNgan). Thể tập hợp bán trong: luôn sáng.
      if (!qs.dangHuong) return dapAn.tapHop ? 'luôn sáng' : '–';
      return qs.dangHuong === 'dang-huong' ? 'tối suốt vòng' : 'sáng tối 4 lần';
    case 'daSac':
      return !qs.daSac ? 'tuỳ mẫu' : qs.daSac === 'co' ? 'có' : 'không thấy';
    case 'phatQuangDai':
    case 'phatQuangNgan': {
      const o = qs[c.khoa];
      return !o ? 'chưa rõ' : o === 'tro' ? 'trơ' : 'phát quang';
    }
    case 'catKhai':
      return !qs.catKhai ? '–' : qs.catKhai === 'ro' ? 'rõ' : 'không thấy';
  }
  return '–';
}

/** Giá trị trong bài của một nghi vấn, chỉ số và nhãn ngắn (cùng hàm với bảng số lúc đo). */
const oBai = (c: Cot, d: DaGame): string => (c.ma.length ? oNghiVan(d, c.ma[0]!) : '–');

const loaiO = (c: Cot, d: DaGame, qs: QuanSat, dc: DungCu) => c.ma.some((ma) => khopQuanSat(d, ma, qs, dc) === false);

/** Bảng đối chiếu: hàng Mẫu + mỗi nghi vấn một hàng; ô kênh đã loại nghi vấn có ✕ kèm chữ ẩn "loại". */
function bangDoiChieu(ca: CaBan, dc: DungCu, cot: Cot[]): HTMLElement {
  const qs = ca.quanSat;
  const dapAn = ca.dapAn;
  const coCang = cot.some((c) => c.khoa === 'phanCuc') && qs.dangHuong === 'dang-huong';
  const bang = tao('table', { class: 'mk-bang' },
    tao('caption', { class: 'visually-hidden' }, 'Đối chiếu số đo với từng nghi vấn. Dấu ✕: phép đo loại nghi vấn đó.'),
    tao('thead', {}, tao('tr', {}, tao('th', { scope: 'col' }, an('Mẫu vật hoặc nghi vấn')), ...cot.map((c) => tao('th', { scope: 'col', 'data-cot': c.khoa }, c.ten)))),
    tao('tbody', {},
      tao('tr', { class: 'mk-hang-mau' }, tao('th', { scope: 'row' }, 'Mẫu'), ...cot.map((c) => tao('td', {}, oMau(c, qs, dc, dapAn)))),
      ...ca.nghiVan.map((d) => {
        const la = d.slug === dapAn.slug;
        // Không link: màn kết chỉ một link (Đọc bài) ở dòng cuối.
        return tao('tr', la ? { class: 'mk-dap-an' } : {},
          tao('th', { scope: 'row' }, ...tenHang(d), la ? an(' (đáp án)') : ''),
          ...cot.map((c) => {
            const loai = !la && loaiO(c, d, qs, dc);
            return tao('td', loai ? { class: 'mk-loai' } : {}, oBai(c, d), loai ? tao('span', { 'aria-hidden': 'true', class: 'mk-x' }, ' ✕') : '', loai ? an(' loại') : '');
          }));
      })),
  );
  // Lời rào khoa học (van-phong-lab.md mục 3): tối suốt vòng có thể do căng nội tại.
  if (coCang) bang.append(tao('tfoot', {}, tao('tr', {}, tao('td', { colspan: String(cot.length + 1) }, 'Tối suốt vòng có thể do căng nội tại.'))));
  return tao('div', { class: 'mk-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng đối chiếu, cuộn ngang được' }, bang);
}

/** Phép đo đầu tiên trên bàn (theo hình thức mẫu) tách được nghi vấn x khỏi mẫu. */
const kenhTach = (ca: CaBan, dc: DungCu, x: DaGame): MaPhepDo | undefined =>
  phepDoDuocDung(ca.hinhThuc, dc).find((m) => khopQuanSat(x, m, ca.quanSat, dc) === false);

/**
 * v7 GD-4: kênh đầu tiên tách được nghi vấn đã chọn sai đầu tiên (cùng kenhTach với cauPhanBiet, linkXuong). Ghi vào
 * DongCa khi kết thúc mẫu; không chọn sai lần nào thì null.
 */
export function kenhNham(ca: CaBan, dc: DungCu, doanSai: string[]): MaPhepDo | null {
  const x = doanSai.map((s) => ca.nghiVan.find((d) => d.slug === s)).find(Boolean);
  return (x && kenhTach(ca, dc, x)) ?? null;
}

/**
 * v7 GD-7: nhãn nút kết luận (trước là "Đóng dấu"; review UI/UX 46: người mới không hiểu chữ này). Sổ chưa có phép đo thì nhãn nói rõ và thêm một dòng; không chặn, không gợi ý dụng cụ.
 * Ca tập giữ nhãn cũ.
 */
export function nhanDongDau(ten: string | null, soDo: number, tap = false): { nut: string; dong: string | null } {
  if (!ten) return { nut: 'Chọn một nghi vấn để kết luận', dong: null };
  if (soDo > 0 || tap) return { nut: `Kết luận: ${ten}`, dong: null };
  return { nut: `Kết luận khi chưa đo: ${ten}`, dong: 'Sổ chưa có phép đo nào.' };
}

/** Nghi vấn sai còn lại sau các kênh đã đo (không có ✕ nào). */
const conLai = (ca: CaBan, dc: DungCu, cot: Cot[]): DaGame | undefined =>
  ca.nghiVan.find((d) => d.slug !== ca.dapAn.slug && !cot.some((c) => loaiO(c, d, ca.quanSat, dc)));

/**
 * Một câu (≤ 12 chữ) chỉ khi bảng chưa tách hết: còn nghi vấn không có ✕ nào. Nêu phép đo trên bàn tách được nó.
 */
function cauPhanBiet(ca: CaBan, dc: DungCu, cot: Cot[]): string | null {
  const x = conLai(ca, dc, cot);
  const ma = x && kenhTach(ca, dc, x);
  return x && ma ? `Phép đo tách được ${x.ten}: ${tenKenh(ma)}.` : null;
}

/**
 * v4 GD-7: link "So ở Xưởng" cho cặp đáp án và nghi vấn x, dụng cụ là kênh đầu tiên tách được (cùng kenhTach với
 * cauPhanBiet). Chỉ dùng trong <details> "Cách phân biệt" của màn kết (ca đã kết luận). Quyết định: docs/nang-cap/v4.md GD-7.
 */
function linkXuong(ca: CaBan, dc: DungCu, x: DaGame): HTMLElement | null {
  const ma = kenhTach(ca, dc, x);
  const dcXuong = ma ? DC_CUA(ma) : null;
  if (!dcXuong) return null;
  const g = GIA_DUNG_CU.find((y) => y.ma === dcXuong);
  const q = new URLSearchParams({ da: ca.dapAn.slug, so: x.slug });
  return tao('a', { href: `${XUONG}${dcXuong}/?${q}`, class: 'pkd-lien' }, `So ở Xưởng${g ? ` bằng ${thuong(g.ten)}` : ''}`);
}

// ---------- Nguồn gốc ----------
/** Một lý do ngắn cho bước nguồn gốc (≤ 20 chữ), giữ lời rào của Kiểm định 7. */
function lyDoNgan(ca: CaBan, sai: boolean): string {
  const ng = ca.dapAnNguonGoc!;
  const qs = ca.quanSat.nguonGoc;
  const dau = sai ? `Đúng là: ${TEN_NGAN_NG[ng]}. ` : '';
  if (ng === 'tu-nhien') return `${dau}Không thấy dấu hiệu. Chưa thể nói đá chưa xử lý.`;
  if (ng === 'gui-lab') return `${dau}${qs?.biChe ? 'Chấu che cạnh đá. ' : ''}Chưa đủ căn cứ trên bàn. Gửi lab là kết luận đúng.`;
  const vet = qs?.dauVet.slice(0, 2) ?? [];
  return vet.length ? `${dau}Dấu vết: ${vet.join(', ')}.` : `${dau}Mẫu ${TEN_NGAN_NG[ng]}.`;
}

function trichBai(ca: CaBan): HTMLElement | null {
  const cau = lyDoNguonGoc(ca).slice(0, 3);
  if (!cau.length) return null;
  return tao('details', { class: 'mk-gap' }, tao('summary', {}, 'Trích bài'),
    ...cau.map((c) => tao('blockquote', {}, tao('p', {}, c), tao('footer', {}, `Bài ${ca.dapAn.ten}`))));
}

// ---------- Dụng cụ của một kênh (link Xưởng, dòng nhầm ở tổng kết) ----------
const DC_CUA = (ma: MaPhepDo): MaDungCu | null =>
  ma.startsWith('chatLong-') ? 'chat-long'
    : ma === 'chietSuat' || ma === 'luongChiet' ? 'khuc-xa-ke'
    : ma === 'phanCuc' ? 'phan-cuc'
    : ma === 'daSac' ? 'luong-sac'
    : ma.startsWith('phatQuang') ? 'uv'
    : ma === 'catKhai' || ma === 'baoThe' || ma === 'dauVet' ? 'kinh-lup'
    : null;

// ---------- So sánh cặp vừa nhầm ----------
/**
 * Link "So sánh X và Y" (/so-sanh/?a=&b=) khi đã chọn sai ít nhất một lần: X = nghi vấn chọn sai đầu tiên, Y = đáp án.
 * Mọi đá trong dữ liệu game đều có trang (slug lấy từ collection da), chỉ cần hai slug khác nhau. Không nói dụng cụ nào
 * tách được cặp: bảng so sánh chỉ đặt hai bài cạnh nhau.
 */
export function linkSoSanh(ca: CaBan, doanSai: string[]): { href: string; chu: string } | null {
  const x = doanSai.map((s) => ca.nghiVan.find((d) => d.slug === s)).find(Boolean);
  const y = ca.dapAn;
  if (!x || !x.slug || !y.slug || x.slug === y.slug) return null;
  const q = new URLSearchParams({ a: x.slug, b: y.slug });
  return { href: `/so-sanh/?${q}`, chu: `So sánh ${x.ten} và ${y.ten}` };
}

// ---------- Màn kết một mẫu ----------
export const taoManKet: TaoManKet = (k: KetQuaMau, hd) => {
  const { ca, dc } = k;
  const dapAn = ca.dapAn;
  const ten = dapAn.ten;
  const tenTieuDe = tenDayDu(dapAn); // v8 GD-3: "Ruby (Hồng ngọc)"

  const diem = k.thu ? '' : k.diem > 0 ? ` +${k.diem}` : ' 0 điểm';
  const ng = k.chonNguonGoc;
  const tieuDe = k.ket === 'sai' ? `Đáp án: ${tenTieuDe}.${diem}`
    : k.ket === 'sai-ng' ? `Đúng loài ${tenTieuDe}, sai nguồn gốc.${diem}`
    : `Kết luận đúng: ${tenTieuDe}${ng ? `, ${thuong(TEN_KET_LUAN_NG[ng])}` : ''}.${diem}`;
  const h = tao('h3', { tabindex: '-1' }, tieuDe);
  const khoi = tao('div', { class: 'pkd-ket mk' }, h);
  // Review UI/UX 16: nói rõ lời khai của khách ngay dưới tiêu đề (tiêu đề nói về kết luận của người chơi).
  const khachDung = ca.khachNoi.slug === dapAn.slug;
  khoi.append(tao('p', { class: 'mk-khach' }, khachDung ? `Khách khai ${ca.khachNoi.ten}: đúng.`
    : `Khách khai ${ca.khachNoi.ten}: sai, đá là ${ten}.`));
  // Hàng link + nút "Mẫu tiếp" ngay dưới, không nằm cuối khối (không phải cuộn mới thấy).
  const hangCuoi = tao('p', { class: 'pkd-hang mk-cuoi' });
  khoi.append(hangCuoi);

  const coNguonGoc = ca.dapAnNguonGoc !== null && ng !== null;
  const cot = cacCot(k.thuTu);
  if (cot.length) khoi.append(bangDoiChieu(ca, dc, cot));
  const cau = cauPhanBiet(ca, dc, cot);

  if (coNguonGoc) {
    khoi.append(tao('p', {}, lyDoNgan(ca, k.ket === 'sai-ng')));
    const trich = trichBai(ca);
    if (trich) khoi.append(trich);
  } else {
    khoi.append(tao('p', {}, `${k.thuTu.length} phép đo, tối thiểu ${ca.doKho}.`));
    if (cau) khoi.append(tao('p', {}, cau));
  }

  // "Cách phân biệt" (gập sẵn, không có bước nguồn gốc vì đã có lý do + Trích bài): cặp đáp án với nghi vấn đã đoán sai,
  // không đoán sai thì nghi vấn bảng chưa tách. Trong đó: câu deNham nguyên văn (chỉ khi chưa có câu kênh `cau`, giữ
  // tối đa 3 dòng chữ) và v4 GD-7 link "So ở Xưởng". Link Xưởng chỉ nằm trong <details>.
  const sai = k.doanSai.map((s) => ca.nghiVan.find((x) => x.slug === s)).find(Boolean);
  const cap = coNguonGoc ? undefined : sai ?? conLai(ca, dc, cot);
  const pb = cap && !cau ? doanPhanBiet(dapAn, cap).find((t) => t.cachPhanBiet) : undefined;
  const xuong = cap ? linkXuong(ca, dc, cap) : null;
  if (pb || xuong) {
    khoi.append(tao('details', { class: 'mk-gap' }, tao('summary', {}, 'Cách phân biệt'),
      ...(pb ? [tao('blockquote', {}, tao('p', {}, pb.cachPhanBiet!), tao('footer', {}, `Bài ${pb.cua.ten}`))] : []),
      ...(xuong ? [tao('p', { class: 'mk-xuong' }, xuong)] : [])));
  }

  const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, hd.hetCa ? 'Xem tổng kết' : 'Mẫu tiếp');
  tiep.addEventListener('click', () => hd.tiep());
  const doc = coNguonGoc
    ? tao('a', { href: BAI_NGUON_GOC, class: 'pkd-lien' }, 'Đọc Kiểm định 7')
    // v4 GD-4: ca thử mở từ mục "Nhận biết & kiểm định" của bài thì link về đúng mục đó.
    : tao('a', { href: `/da/${dapAn.slug}/${k.thu ? NEO_NHAN_BIET : ''}`, class: 'pkd-lien' }, `Đọc bài ${ten}`);
  // Một link (Đọc bài) + nút Mẫu tiếp; link Lịch sử nằm ở tổng kết ca trực. v5 GD-10: ca luyện mỏ đúng loài thêm link trang mỏ.
  // 2026-12-07: ca vừa ghi dòng sổ vào Lịch sử (k.hoSo) thêm link phụ "Hồ sơ mẫu vật".
  const mo = ca.mo && k.ket !== 'sai' && !k.thu
    ? tao('a', { href: `/mo/${ca.mo.slug}/`, class: 'mk-phu' }, `Mỏ ${ca.mo.ten}`) : '';
  // Đã chọn sai: link so sánh cặp vừa nhầm (kiểu link phụ như link mỏ).
  const ss = linkSoSanh(ca, k.doanSai);
  const soSanh = ss ? tao('a', { href: ss.href, class: 'mk-phu' }, ss.chu) : '';
  // Hồ sơ mẫu vật: dòng sổ của mẫu này đã ghi kèm ca (chỉ ca vào Lịch sử), xem cạnh chữ bài.
  const hoSo = k.hoSo ? tao('a', { href: k.hoSo, class: 'mk-phu' }, 'Hồ sơ mẫu vật') : '';
  hangCuoi.append(doc, mo, soSanh, hoSo, tiep);
  return khoi;
};

// ---------- Tổng kết ca trực ----------
const chuNguonGoc = (d: DongCa) => {
  if (d.nguonGoc === null || d.chonNguonGoc === null) return '–';
  return d.chonNguonGoc === d.nguonGoc ? `đúng (${TEN_NGAN_NG[d.nguonGoc]})` : `sai (đúng: ${TEN_NGAN_NG[d.nguonGoc]})`;
};
const BUOC_CUA: Record<MaDungCu, number> = { 'kinh-lup': 1, 'khuc-xa-ke': 2, 'phan-cuc': 3, 'luong-sac': 3, 'chat-long': 4, uv: 5 };

const SO_CHU = ['', 'một', 'hai', 'ba', 'bốn', 'năm'];

/**
 * v7 GD-4: dòng nhầm của tổng kết (chỉ hiện sau khi ca trực xong). Mẫu nhầm = chọn sai ít nhất một lần (kể cả trả
 * mẫu). Dụng cụ = dụng cụ của kenhTach gặp nhiều nhất trong các mẫu đó. Không có mẫu nhầm thì null.
 */
export function dongNham(caTruc: DongCa[]): { chu: string; dungCu: MaDungCu | null } | null {
  const nham = caTruc.filter((d) => d.doanSai > 0 || !d.dungLoai);
  if (!nham.length) return null;
  const dem = new Map<MaDungCu, number>();
  for (const d of nham) {
    const ma = d.kenhTach ? DC_CUA(d.kenhTach) : null;
    if (ma) dem.set(ma, (dem.get(ma) ?? 0) + 1);
  }
  // Hoà thì theo thứ tự GIA_DUNG_CU (thứ tự trên bàn).
  const dc = GIA_DUNG_CU.map((g) => g.ma).filter((m) => dem.has(m))
    .reduce<MaDungCu | null>((a, b) => (a === null || dem.get(b)! > dem.get(a)! ? b : a), null);
  const dau = `Nhầm ở ${nham.length} mẫu`;
  if (!dc) return { chu: `${dau}.`, dungCu: null };
  const ten = thuong(GIA_DUNG_CU.find((g) => g.ma === dc)!.ten);
  const n = dem.get(dc)!;
  return { chu: `${dau}: ${ten} tách được${n < nham.length ? ` ${SO_CHU[n] ?? n} mẫu` : ''}.`, dungCu: dc };
}

/** Link đọc tiếp của tổng kết: bài Kiểm định của dụng cụ ở dòng nhầm, không có thì bài tổng quan. */
function docTiep(dc: MaDungCu | null): HTMLElement {
  const b = dc ? CAC_BUOC.find((x) => x.so === BUOC_CUA[dc]) : undefined;
  return b ? tao('a', { href: b.bai, class: 'pkd-lien' }, `Đọc Kiểm định ${b.so}: ${b.ten}`)
    : tao('a', { href: '/chu-de/kiem-dinh-da-quy/', class: 'pkd-lien' }, 'Đọc bài Kiểm định đá quý');
}

/**
 * v8 GD-5: một dòng tiến độ Bậc 2 ở tổng kết (luật BAC_2 của luu.ts: 3 ca trực liền, mỗi ca đúng từ 4/5). Không huy
 * hiệu, không link. Ca vừa xong đã nằm trong lịch sử nên không nhắc lại số đúng của nó (đã có ở hàng "Đúng").
 */
export function dongBac(td: TienDoBac): string {
  if (td.bac === 2) return 'Đang ở Bậc 2: mẫu nào cũng cần ít nhất hai phép đo.';
  return `Bậc 2: ${Math.min(td.lien, td.can)}/${td.can} ca trực liền đúng từ 4/5.`;
}

export const taoTongKet = (caTruc: DongCa[], hd: Parameters<TaoTongKet>[1], bac?: TienDoBac): HTMLElement => {
  const dung = caTruc.filter((d) => d.dung).length;
  const khaiSai = caTruc.filter((d) => d.khach.slug !== d.da.slug).length;
  const batSai = caTruc.filter((d) => d.dung && d.khach.slug !== d.da.slug).length;
  const gon = caTruc.filter((d) => d.dung && d.soDo <= d.toiThieu).length;
  const h = tao('h3', { tabindex: '-1' }, 'Tổng kết ca trực');
  const so = tao('dl', { class: 'mk-so' },
    tao('div', {}, tao('dt', {}, 'Đúng'), tao('dd', {}, `${dung}/${caTruc.length}`)),
    tao('div', {}, tao('dt', {}, 'Bắt được khai sai'), tao('dd', {}, `${batSai}/${khaiSai}`)),
    tao('div', {}, tao('dt', {}, 'Giải gọn'), tao('dd', {}, `${gon} mẫu`)));
  const bang = tao('table', { class: 'mk-bang mk-tong' },
    tao('caption', { class: 'visually-hidden' }, 'Từng mẫu trong ca trực'),
    tao('thead', {}, tao('tr', {}, ...['Mẫu', 'Đá', 'Khách khai', 'Kết luận', 'Nguồn gốc', 'Đo / tối thiểu', 'Điểm'].map((t) => tao('th', { scope: 'col' }, t)))),
    tao('tbody', {}, ...caTruc.map((d, i) => tao('tr', {},
      tao('td', {}, String(i + 1)),
      tao('th', { scope: 'row' }, ...tenHang(d.da, tao('a', { href: `/da/${d.da.slug}/` }, d.da.ten))),
      tao('td', {}, d.khach.slug === d.da.slug ? 'đúng' : `sai (${d.khach.ten})`),
      tao('td', {}, d.dungLoai ? (d.doanSai ? `đúng, sai ${d.doanSai} lần` : 'đúng') : 'trả mẫu'),
      tao('td', {}, chuNguonGoc(d)),
      tao('td', {}, `${d.soDo}/${d.toiThieu}`),
      tao('td', {}, String(d.diem))))));
  const nham = dongNham(caTruc);
  const doc = docTiep(nham?.dungCu ?? null);
  const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Mở ca trực mới');
  tiep.addEventListener('click', () => hd.moi());
  return tao('div', { class: 'pkd-ket mk' }, h, so,
    tao('div', { class: 'mk-cuon', tabindex: '0', role: 'region', 'aria-label': 'Bảng tổng kết, cuộn ngang được' }, bang),
    ...(bac ? [tao('p', { class: 'mk-bac' }, dongBac(bac))] : []),
    // v7 GD-4: một dòng khi có mẫu nhầm, link Xưởng của dụng cụ tách được (lớp mk-xuong: vùng bấm 44px).
    ...(nham ? [tao('p', { class: 'mk-nham mk-xuong' }, nham.chu,
      ...(nham.dungCu ? [' ', tao('a', { href: `${XUONG}${nham.dungCu}/` }, 'Thử ở Xưởng')] : []))] : []),
    tao('p', { class: 'pkd-hang mk-cuoi' }, doc, tao('a', { href: URL_LICH_SU, class: 'mk-phu' }, 'Lịch sử'), tiep));
};
