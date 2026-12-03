// Phần chạy trên trình duyệt của /phong-kiem-dinh/: một ca = một mẫu đá lạ, 4–6 nghi vấn, 4 lượt đo.
// Vanilla TS, dựng DOM bằng textContent (không innerHTML với dữ liệu).
import {
  PHIEN_BAN, NGAN_SACH, cacPhepDo, dauHieu, doanPhanBiet, hopNhau, moTaKetQua, taoCa,
  type Ca, type DaGame, type DuLieuGame, type MaPhepDo, type PhepDo,
} from './kiem-dinh';

const SAI_TOI_DA = 2;
type TrangThai = { ca: Ca; daDo: MaPhepDo[]; doanSai: string[]; xong: boolean; diem: number };

const $ = <T extends HTMLElement>(sel: string, goc: ParentNode = document) => goc.querySelector<T>(sel)!;
function tao<K extends keyof HTMLElementTagNameMap>(the: K, thuocTinh: Record<string, string> = {}, ...con: (Node | string)[]) {
  const el = document.createElement(the);
  for (const [k, v] of Object.entries(thuocTinh)) el.setAttribute(k, v);
  el.append(...con);
  return el;
}

export async function khoiDong(goc: HTMLElement) {
  const thongBao = $<HTMLElement>('[data-thong-bao]', goc);
  const bao = (chu: string) => {
    thongBao.textContent = '';
    setTimeout(() => (thongBao.textContent = chu), 60);
  };

  let dl: DuLieuGame;
  try {
    const r = await fetch(goc.dataset.duLieu!);
    dl = await r.json();
  } catch {
    $('[data-dang-tai]', goc).textContent = 'Không tải được dữ liệu. Vui lòng tải lại trang.';
    return;
  }
  if (dl.phienBan !== PHIEN_BAN) {
    $('[data-dang-tai]', goc).textContent = 'Trò chơi đang được cập nhật, vui lòng tải lại trang.';
    return;
  }
  const dc = dl.dungCu;
  const phep = cacPhepDo(dc);
  const tenPhep = (ma: MaPhepDo) => phep.find((p) => p.ma === ma)!.ten;
  let tongDiem = 0;
  let soCa = 0;
  let s: TrangThai;

  const khuVuc = $<HTMLElement>('[data-khu-choi]', goc);
  const hinh = $<HTMLElement>('[data-hinh]', goc);
  const luot = $<HTMLElement>('[data-luot]', goc);
  const diemEl = $<HTMLElement>('[data-diem]', goc);
  const dungCuEl = $<HTMLElement>('[data-dung-cu]', goc);
  const ketQuaEl = $<HTMLOListElement>('[data-ket-qua]', goc);
  const nghiVanEl = $<HTMLOListElement>('[data-nghi-van]', goc);
  const phanHoi = $<HTMLElement>('[data-phan-hoi]', goc);

  const conLuot = () => NGAN_SACH - s.daDo.length;
  const biLoai = (d: DaGame) =>
    s.daDo.filter((ma) => hopNhau(s.ca.dapAn, d, ma, dc) === false).map(tenPhep);

  function caMoi() {
    // ?da=<slug>: chọn sẵn đáp án cho ca đầu (để thử/kiểm tra một ca cụ thể).
    const chon = soCa === 0 ? new URLSearchParams(location.search).get('da') ?? undefined : undefined;
    const ca = (chon && taoCa(dl, Math.random, chon)) || taoCa(dl);
    if (!ca) {
      $('[data-dang-tai]', goc).textContent = 'Chưa đủ dữ liệu để tạo ca chơi.';
      return;
    }
    soCa++;
    s = { ca, daDo: [], doanSai: [], xong: false, diem: 0 };
    hinh.replaceChildren();
    const mau = goc.querySelector<HTMLTemplateElement>(`template[data-sprite="${ca.dapAn.slug}"]`);
    if (mau) hinh.append(mau.content.cloneNode(true));
    $('[data-so-ca]', goc).textContent = String(soCa);
    ketQuaEl.replaceChildren();
    phanHoi.hidden = true;
    phanHoi.replaceChildren();
    $('[data-dang-tai]', goc).hidden = true;
    khuVuc.hidden = false;
    veDungCu();
    veNghiVan();
    capNhatDem();
  }

  function capNhatDem() {
    luot.textContent = `Còn ${conLuot()}/${NGAN_SACH} lượt đo`;
    diemEl.textContent = `Điểm: ${tongDiem}`;
  }

  function nutDungCu(p: PhepDo) {
    const coDuLieu = !!dauHieu(s.ca.dapAn, p.ma, dc);
    const daDung = s.daDo.includes(p.ma);
    const tat = s.xong || daDung || !coDuLieu || conLuot() === 0;
    const nut = tao('button', { type: 'button', class: 'pkd-nut', 'data-ma': p.ma }, p.nhom === 'chatLong' ? p.ten.replace('Chất lỏng ', '') : p.ten);
    if (tat) nut.setAttribute('aria-disabled', 'true');
    const ghiChu = daDung ? 'đã đo' : !coDuLieu ? 'không đo được trên mẫu này' : '';
    if (ghiChu) nut.append(tao('span', { class: 'pkd-ghi' }, ghiChu));
    nut.addEventListener('click', () => {
      if (nut.getAttribute('aria-disabled') === 'true') {
        if (!s.xong && conLuot() === 0) bao('Hết lượt đo. Hãy chọn kết luận.');
        return;
      }
      do_(p);
    });
    return nut;
  }

  function veDungCu() {
    const nhom = (tieuDe: string, moTa: string, ds: PhepDo[]) =>
      tao('div', { class: 'pkd-nhom-dc', role: 'group', 'aria-label': tieuDe },
        tao('p', { class: 'pkd-nhan' }, tieuDe, tao('span', {}, moTa)),
        tao('div', { class: 'pkd-hang' }, ...ds.map(nutDungCu)));
    const chatLong = phep.filter((p) => p.nhom === 'chatLong');
    dungCuEl.replaceChildren(
      nhom('Đo quang học', 'Khúc xạ kế dùng chất lỏng tiếp xúc 1,81.', phep.filter((p) => p.nhom === 'khucXa' || p.nhom === 'phanCuc')),
      ...(chatLong.length ? [nhom('Chất lỏng nặng', 'Thả mẫu vào chất lỏng có tỷ trọng biết trước: nổi, lơ lửng hay chìm.', chatLong)] : []),
      nhom('Độ cứng', 'Trong thực tế không cào thử đá đã mài; ở đây chỉ để học thang Mohs.', phep.filter((p) => p.nhom === 'doCung')),
    );
  }

  function do_(p: PhepDo) {
    s.daDo.push(p.ma);
    const cau = moTaKetQua(s.ca.dapAn, p.ma, dc);
    const loaiMoi = s.ca.nghiVan.filter((d) => hopNhau(s.ca.dapAn, d, p.ma, dc) === false);
    ketQuaEl.append(tao('li', {}, tao('strong', {}, `${p.ten}. `), cau));
    veDungCu();
    veNghiVan();
    capNhatDem();
    const loai = loaiMoi.length ? ` Loại được: ${loaiMoi.map((d) => d.ten).join(', ')}.` : ' Chưa loại được nghi vấn nào.';
    bao(`${p.ten}: ${cau}${loai} Còn ${conLuot()} lượt.`);
    dungCuEl.querySelector<HTMLElement>(`[data-ma="${p.ma}"]`)?.focus();
  }

  function veNghiVan() {
    nghiVanEl.replaceChildren(
      ...s.ca.nghiVan.map((d, i) => {
        const lyDo = biLoai(d);
        const sai = s.doanSai.includes(d.slug);
        const li = tao('li', { class: 'pkd-nv' + (lyDo.length || sai ? ' pkd-mo' : '') });
        const nut = tao('button', { type: 'button', class: 'pkd-nut pkd-chon', 'data-so': String(i + 1) },
          tao('span', { class: 'pkd-so', 'aria-hidden': 'true' }, String(i + 1)),
          tao('span', {}, `Kết luận: ${d.ten}`));
        if (s.xong || sai) nut.setAttribute('aria-disabled', 'true');
        nut.addEventListener('click', () => {
          if (nut.getAttribute('aria-disabled') !== 'true') ketLuan(d);
        });
        li.append(nut);
        const trangThai = sai ? 'Đã đoán, không đúng.' : lyDo.length ? `Không khớp: ${lyDo.join(', ').toLocaleLowerCase('vi')}.` : 'Còn khả năng.';
        li.append(tao('span', { class: 'pkd-tt' }, trangThai));
        return li;
      }),
    );
  }

  function ketLuan(d: DaGame) {
    const dapAn = s.ca.dapAn;
    phanHoi.hidden = false;
    phanHoi.replaceChildren();
    if (d.slug === dapAn.slug) {
      s.diem = Math.max(0, 100 + 20 * conLuot() - 30 * s.doanSai.length);
      tongDiem += s.diem;
      ketThuc(`Đúng: mẫu này là ${dapAn.ten}.`, `+${s.diem} điểm (100, cộng 20 cho mỗi lượt đo còn dư, trừ 30 cho mỗi lần đoán sai).`);
      return;
    }
    s.doanSai.push(d.slug);
    const het = s.doanSai.length >= SAI_TOI_DA;
    const tieuDe = tao('h3', { tabindex: '-1' }, `Chưa đúng: mẫu này không phải ${d.ten}.`);
    phanHoi.append(tieuDe);
    // Còn lượt đoán: chỉ gợi ý dụng cụ (không trích deNham, vì đoạn trích nêu tên đáp án).
    const phanBiet = phep.filter((p) => hopNhau(dapAn, d, p.ma, dc) === false);
    const chuaDung = phanBiet.filter((p) => !s.daDo.includes(p.ma));
    if (!het) {
      phanHoi.append(tao('p', {}, chuaDung.length
        ? `Gợi ý: ${chuaDung.map((p) => p.ten).join(', ')} tách được mẫu này với ${d.ten}.`
        : `Kết quả bạn đã đo đủ để loại ${d.ten}. Xem lại phần kết quả đo.`));
      phanHoi.append(tao('p', {}, tao('a', { href: `/da/${d.slug}/` }, `Đọc bài ${d.ten}`)));
    }
    veNghiVan();
    if (het) {
      ketThuc(`Đáp án: ${dapAn.ten}.`, 'Đã đoán sai hai lần nên ca này không tính điểm.', true);
      // Lời giải: đoạn cachPhanBiet thật của bài, ưu tiên đoạn nói về đá đã đoán nhầm.
      const trich = s.doanSai.flatMap((slug) => doanPhanBiet(dapAn, s.ca.nghiVan.find((x) => x.slug === slug)!));
      const ds = trich.length
        ? trich
        : dapAn.deNham.filter((n) => n.cachPhanBiet).map((n) => ({ ...n, cua: dapAn }));
      const khoi = phanHoi.querySelector('.pkd-ket')!;
      const chen = khoi.querySelector('.pkd-bang')!.nextSibling;
      khoi.insertBefore(tao('h4', {}, trich.length ? 'Cách phân biệt' : `Đá dễ nhầm với ${dapAn.ten}`), chen);
      for (const t of ds) {
        khoi.insertBefore(tao('blockquote', {}, tao('p', {}, t.cachPhanBiet!),
          tao('footer', {}, `Bài ${t.cua.ten}, mục “${t.ten}”`)), chen);
      }
      if (!ds.length) khoi.insertBefore(tao('p', {}, 'Bài viết chưa có đoạn so sánh riêng.'), chen);
      for (const slug of s.doanSai) {
        const x = s.ca.nghiVan.find((v) => v.slug === slug)!;
        khoi.insertBefore(tao('p', {}, tao('a', { href: `/da/${x.slug}/` }, `Đọc bài ${x.ten}`)), chen);
      }
    } else {
      phanHoi.append(tao('p', {}, `Bạn còn ${SAI_TOI_DA - s.doanSai.length} lần đoán. Đo thêm hoặc chọn nghi vấn khác.`));
      tieuDe.focus();
      bao(`Chưa đúng, không phải ${d.ten}.`);
    }
  }

  function ketThuc(tieuDe: string, dong: string, noi = false) {
    s.xong = true;
    const dapAn = s.ca.dapAn;
    const h = tao('h3', { tabindex: '-1' }, tieuDe);
    const t = dapAn.thongSo;
    const bang = tao('dl', { class: 'pkd-bang' });
    const hang: [string, string | undefined][] = [
      ['Chiết suất', t.chietSuat?.goc], ['Tỷ trọng', t.tyTrong?.goc], ['Độ cứng Mohs', t.doCung?.goc], ['Hệ tinh thể', t.heTinhThe],
    ];
    for (const [k, v] of hang) if (v) bang.append(tao('dt', {}, k), tao('dd', {}, v));
    const khoi = tao('div', { class: 'pkd-ket' }, h, tao('p', {}, dong),
      tao('p', {}, `Số liệu của ${dapAn.ten} trên trang:`), bang);
    if (dapAn.nguon.length) khoi.append(tao('p', { class: 'pkd-nguon' }, `Nguồn: ${dapAn.nguon.map((n) => n.sach).join('; ')}.`));
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Ca tiếp theo');
    tiep.addEventListener('click', () => {
      caMoi();
      $<HTMLElement>('[data-tieu-de-ca]', goc).focus();
    });
    khoi.append(tao('p', { class: 'pkd-hang' }, tao('a', { href: `/da/${dapAn.slug}/`, class: 'pkd-lien' }, `Đọc bài ${dapAn.ten}`), tiep));
    if (noi) phanHoi.append(khoi);
    else phanHoi.replaceChildren(khoi);
    veDungCu();
    veNghiVan();
    capNhatDem();
    h.focus();
    bao(`${tieuDe} ${dong}`);
  }

  // Phím số 1–6: đưa tiêu điểm tới nghi vấn tương ứng (không tự kết luận, tránh bấm nhầm).
  goc.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || khuVuc.hidden) return;
    if (/^[1-6]$/.test(e.key) && !(e.target instanceof HTMLInputElement)) {
      const nut = nghiVanEl.querySelector<HTMLElement>(`[data-so="${e.key}"]`);
      if (nut) { e.preventDefault(); nut.focus(); }
    }
  });

  caMoi();
}
