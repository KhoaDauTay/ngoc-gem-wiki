// Phần chạy trên trình duyệt của /phong-kiem-dinh/ca-kiem-dinh/: một ca = một mẫu đá lạ, 4–6 nghi vấn,
// 4 lượt đo. Dụng cụ mở dần theo 7 bước của loạt bài Kiểm định (kiem-dinh.ts: CAC_BUOC).
// Vanilla TS, dựng DOM bằng textContent (không innerHTML với dữ liệu).
import {
  NGAN_SACH, BUOC_CUOI, CAC_BUOC, CA_MOI_BUOC, buocDaMo, cacPhepDo, dauHieu, doanPhanBiet, hopNhau, moTaKetQua, taoCa,
  type Ca, type DaGame, type MaPhepDo, type PhepDo,
} from './kiem-dinh';
import { $, tao, taiDuLieu, veBangDiem } from './do-vui';
import { docTienDo, ghiTienDo } from './luu';

const SAI_TOI_DA = 2;
type TrangThai = { ca: Ca; daDo: MaPhepDo[]; doanSai: string[]; xong: boolean };

const MO_TA_BUOC: Record<number, string> = {
  1: 'Kính lúp tìm mặt cát khai; độ cứng chỉ để học thang Mohs, thực tế không cào đá đã mài.',
  2: 'Chất lỏng tiếp xúc 1,81: chiết suất cao hơn thì không đọc được, kể cả lưỡng chiết.',
  3: 'Phân cực: đẳng hướng hay dị hướng. Lưỡng sắc: hai ô cùng màu hay khác màu.',
  4: 'Thả mẫu vào chất lỏng biết trước tỷ trọng: nổi, lơ lửng hay chìm.',
  5: 'Trơ hay phát quang dưới tia cực tím.',
  6: 'Đọc bao thể bài viết mô tả. Đây là manh mối chữ: dụng cụ không tự loại nghi vấn.',
};

export async function khoiDong(goc: HTMLElement) {
  const dl = await taiDuLieu(goc);
  if (!dl) return;
  const thongBao = $('[data-thong-bao]', goc);
  const bao = (chu: string) => {
    thongBao.textContent = '';
    setTimeout(() => (thongBao.textContent = chu), 60);
  };
  const dc = dl.dungCu;
  const phep = cacPhepDo(dc);
  const tenPhep = (ma: MaPhepDo) => phep.find((p) => p.ma === ma)!.ten;
  let soCa = 0;
  let s: TrangThai;

  const khuVuc = $('[data-khu-choi]', goc);
  const hinh = $('[data-hinh]', goc);
  const luot = $('[data-luot]', goc);
  const theCa = $('[data-the-ca]', goc);
  const diemEl = $('[data-bang-diem]', goc);
  const dungCuEl = $('[data-dung-cu]', goc);
  const ketQuaEl = $<HTMLOListElement>('[data-ket-qua]', goc);
  const nghiVanEl = $<HTMLOListElement>('[data-nghi-van]', goc);
  const phanHoi = $('[data-phan-hoi]', goc);
  const oMoHet = $<HTMLInputElement>('[data-mo-het]', goc);
  const oKho = $<HTMLInputElement>('[data-kho]', goc);

  const tienDo = () => docTienDo('kiemDinh');
  const buoc = () => buocDaMo(tienDo().dung, tienDo().moHet);
  const conLuot = () => NGAN_SACH - s.daDo.length;
  const biLoai = (d: DaGame) => s.daDo.filter((ma) => hopNhau(s.ca.dapAn, d, ma, dc) === false).map(tenPhep);

  const td0 = tienDo();
  oMoHet.checked = !!td0.moHet;
  oKho.checked = !!td0.kho;
  const doiTuyChon = () => {
    const td = tienDo();
    td.moHet = oMoHet.checked;
    td.kho = oKho.checked;
    ghiTienDo('kiemDinh', td);
    bao(`Áp dụng từ ca tiếp theo.${oMoHet.checked ? ' Mọi dụng cụ đã mở.' : ''}`);
    if (!s.daDo.length && !s.xong) caMoi(); // chưa đo gì thì đổi ca ngay
  };
  oMoHet.addEventListener('change', doiTuyChon);
  oKho.addEventListener('change', doiTuyChon);

  function caMoi() {
    // ?da=<slug>: chọn sẵn đáp án cho ca đầu (để thử/kiểm tra một ca cụ thể).
    const chon = soCa === 0 ? new URLSearchParams(location.search).get('da') ?? undefined : undefined;
    const tc = { buoc: buoc(), kho: oKho.checked };
    const ca = (chon && (taoCa(dl!, Math.random, chon, tc) || taoCa(dl!, Math.random, chon, { buoc: tc.buoc })))
      || taoCa(dl!, Math.random, undefined, tc) || taoCa(dl!, Math.random, undefined, { buoc: tc.buoc });
    if (!ca) {
      $('[data-dang-tai]', goc).textContent = 'Chưa đủ dữ liệu để tạo ca chơi.';
      return;
    }
    soCa++;
    s = { ca, daDo: [], doanSai: [], xong: false };
    hinh.replaceChildren();
    const mau = goc.querySelector<HTMLTemplateElement>(`template[data-sprite="${ca.dapAn.slug}"]`);
    if (mau) hinh.append(mau.content.cloneNode(true));
    $('[data-so-ca]', goc).textContent = String(soCa);
    theCa.textContent = `${ca.kho ? 'Ca khó: có đá dễ nhầm' : 'Ca thường'}. Dùng được dụng cụ bước 1–${ca.buoc}.`;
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
    veBangDiem(diemEl, tienDo());
  }

  function nutDungCu(p: PhepDo) {
    const coDuLieu = !!dauHieu(s.ca.dapAn, p.ma, dc);
    const daDung = s.daDo.includes(p.ma);
    const tat = s.xong || daDung || !coDuLieu || conLuot() === 0;
    const nhan = p.nhom === 'chatLong' ? p.ten.replace('Chất lỏng ', '') : p.ten;
    const nut = tao('button', { type: 'button', class: 'pkd-nut', 'data-ma': p.ma }, nhan);
    if (p.nhom === 'chatLong') nut.setAttribute('aria-label', p.ten);
    if (tat) nut.setAttribute('aria-disabled', 'true');
    // Dụng cụ mà bài viết về mẫu này chưa ghi kết quả: tắt, không tốn lượt (không bịa kết quả).
    const ghiChu = daDung ? 'đã đo' : !coDuLieu ? 'bài chưa ghi' : !p.loaiTru ? 'manh mối chữ' : '';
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
    const mo = s.ca.buoc;
    const caDung = tienDo().dung;
    const ds = tao('ol', { class: 'pkd-buoc-ds' });
    for (const b of CAC_BUOC.filter((x) => x.so <= BUOC_CUOI)) {
      const khoa = b.so > mo;
      const li = tao('li', { class: 'pkd-buoc' + (khoa ? ' pkd-buoc-khoa' : '') },
        tao('span', { class: 'pkd-buoc-so', 'aria-hidden': 'true' }, String(b.so)),
        tao('p', { class: 'pkd-buoc-ten' }, `Bước ${b.so}: ${b.ten}`, tao('a', { href: b.bai }, 'Đọc bài')));
      if (khoa) {
        const can = (b.so - 2) * CA_MOI_BUOC - caDung;
        li.append(tao('p', { class: 'pkd-buoc-mo-ta' }, can > 0
          ? `Mở sau ${can} ca giải đúng nữa.`
          : 'Mở từ ca tiếp theo.'));
      } else {
        li.append(tao('p', { class: 'pkd-buoc-mo-ta' }, MO_TA_BUOC[b.so]));
        li.append(tao('div', { class: 'pkd-hang', role: 'group', 'aria-label': `Dụng cụ bước ${b.so}` },
          ...phep.filter((p) => p.buoc === b.so).map(nutDungCu)));
      }
      ds.append(li);
    }
    dungCuEl.replaceChildren(ds);
  }

  function do_(p: PhepDo) {
    s.daDo.push(p.ma);
    const cau = moTaKetQua(s.ca.dapAn, p.ma, dc);
    const loaiMoi = s.ca.nghiVan.filter((d) => hopNhau(s.ca.dapAn, d, p.ma, dc) === false);
    ketQuaEl.append(tao('li', {}, tao('strong', {}, `${p.ten}. `), cau));
    veDungCu();
    veNghiVan();
    capNhatDem();
    const loai = !p.loaiTru ? ' Dụng cụ này không tự loại nghi vấn: hãy tự đọc.'
      : loaiMoi.length ? ` Loại được: ${loaiMoi.map((d) => d.ten).join(', ')}.` : ' Chưa loại được nghi vấn nào.';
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

  /** Ghi tiến độ khi ca kết thúc. Chuỗi đúng = số ca liên tiếp gọi đúng ngay lần đầu. */
  function ghiCa(giai: boolean, diem: number) {
    const td = tienDo();
    const buocTruoc = buocDaMo(td.dung, td.moHet);
    td.tong++;
    if (giai) {
      td.dung++;
      td.diem += diem;
    }
    if (giai && !s.doanSai.length) {
      td.chuoi++;
      td.chuoiCao = Math.max(td.chuoiCao, td.chuoi);
    } else td.chuoi = 0;
    ghiTienDo('kiemDinh', td);
    const buocSau = buocDaMo(td.dung, td.moHet);
    return buocSau > buocTruoc ? CAC_BUOC[buocSau - 1] : null;
  }

  function ketLuan(d: DaGame) {
    const dapAn = s.ca.dapAn;
    phanHoi.hidden = false;
    phanHoi.replaceChildren();
    if (d.slug === dapAn.slug) {
      const chuoi = s.doanSai.length ? 0 : tienDo().chuoi;
      const thuong = s.doanSai.length ? 0 : 10 * Math.min(chuoi, 5);
      const diem = Math.max(0, 100 + 20 * conLuot() - 30 * s.doanSai.length + (s.ca.kho ? 50 : 0) + thuong);
      const moi = ghiCa(true, diem);
      const chiTiet = [
        '100', conLuot() ? `cộng ${20 * conLuot()} cho ${conLuot()} lượt đo còn dư` : '',
        s.doanSai.length ? `trừ ${30 * s.doanSai.length} cho lần đoán sai` : '',
        s.ca.kho ? 'cộng 50 cho ca khó' : '', thuong ? `cộng ${thuong} thưởng chuỗi đúng` : '',
      ].filter(Boolean).join(', ');
      ketThuc(`Đúng: mẫu này là ${dapAn.ten}.`, `+${diem} điểm (${chiTiet}).`, false, moi);
      return;
    }
    s.doanSai.push(d.slug);
    const het = s.doanSai.length >= SAI_TOI_DA;
    const tieuDe = tao('h3', { tabindex: '-1' }, `Chưa đúng: mẫu này không phải ${d.ten}.`);
    phanHoi.append(tieuDe);
    // Còn lượt đoán: chỉ gợi ý dụng cụ (không trích deNham, vì đoạn trích nêu tên đáp án).
    const phanBiet = phep.filter((p) => p.buoc <= s.ca.buoc && hopNhau(dapAn, d, p.ma, dc) === false);
    const chuaDung = phanBiet.filter((p) => !s.daDo.includes(p.ma));
    if (!het) {
      phanHoi.append(tao('p', {}, chuaDung.length
        ? `Gợi ý: ${chuaDung.map((p) => p.ten).join(', ')} tách được mẫu này với ${d.ten}.`
        : `Kết quả bạn đã đo đủ để loại ${d.ten}. Xem lại phần kết quả đo.`));
      phanHoi.append(tao('p', {}, tao('a', { href: `/da/${d.slug}/` }, `Đọc bài ${d.ten}`)));
    }
    veNghiVan();
    if (het) {
      ghiCa(false, 0);
      ketThuc(`Đáp án: ${dapAn.ten}.`, 'Đã đoán sai hai lần nên ca này không tính điểm, chuỗi đúng về 0.', true, null);
      // Lời giải: đoạn cachPhanBiet thật của bài, ưu tiên đoạn nói về đá đã đoán nhầm.
      const trich = s.doanSai.flatMap((slug) => doanPhanBiet(dapAn, s.ca.nghiVan.find((x) => x.slug === slug)!));
      const ds = trich.length ? trich : dapAn.deNham.filter((n) => n.cachPhanBiet).map((n) => ({ ...n, cua: dapAn }));
      const khoi = phanHoi.querySelector('.pkd-ket')!;
      const chen = khoi.querySelector('.pkd-bang')!.nextSibling;
      khoi.insertBefore(tao('h4', {}, trich.length ? 'Cách phân biệt' : `Đá dễ nhầm với ${dapAn.ten}`), chen);
      for (const t of ds.slice(0, 3)) {
        khoi.insertBefore(tao('blockquote', {}, tao('p', {}, t.cachPhanBiet!), tao('footer', {}, `Bài ${t.cua.ten}, mục “${t.ten}”`)), chen);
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

  function ketThuc(tieuDe: string, dong: string, noi: boolean, buocMoi: (typeof CAC_BUOC)[number] | null) {
    s.xong = true;
    const dapAn = s.ca.dapAn;
    const h = tao('h3', { tabindex: '-1' }, tieuDe);
    const t = dapAn.thongSo;
    const bang = tao('dl', { class: 'pkd-bang' });
    const kd = dapAn.kiemDinh;
    const hang: [string, string | undefined][] = [
      ['Chiết suất', t.chietSuat?.goc], ['Lưỡng chiết', kd?.luongChiet?.goc], ['Tỷ trọng', t.tyTrong?.goc],
      ['Độ cứng Mohs', t.doCung?.goc], ['Hệ tinh thể', t.heTinhThe],
    ];
    for (const [k, v] of hang) if (v) bang.append(tao('dt', {}, k), tao('dd', {}, v));
    const khoi = tao('div', { class: 'pkd-ket' }, h, tao('p', {}, dong));
    if (buocMoi) khoi.append(tao('p', {}, tao('strong', {}, `Đã mở bước ${buocMoi.so}: ${buocMoi.ten}. `), tao('a', { href: buocMoi.bai }, 'Đọc bài của bước này')));
    khoi.append(tao('p', {}, `Số liệu của ${dapAn.ten} trên trang:`), bang);
    if (dapAn.nguon.length) khoi.append(tao('p', { class: 'pkd-nguon' }, `Nguồn: ${dapAn.nguon.map((n) => n.sach).join('; ')}.`));
    const tiep = tao('button', { type: 'button', class: 'pkd-nut pkd-chinh' }, 'Ca tiếp theo');
    tiep.addEventListener('click', () => {
      caMoi();
      $('[data-tieu-de-ca]', goc).focus();
    });
    khoi.append(tao('p', { class: 'pkd-hang' }, tao('a', { href: `/da/${dapAn.slug}/`, class: 'pkd-lien' }, `Đọc bài ${dapAn.ten}`), tiep));
    if (noi) phanHoi.append(khoi);
    else phanHoi.replaceChildren(khoi);
    veDungCu();
    veNghiVan();
    capNhatDem();
    h.focus();
    bao(`${tieuDe} ${dong}${buocMoi ? ` Đã mở bước ${buocMoi.so}.` : ''}`);
  }

  // Phím số 1–6: đưa tiêu điểm tới nghi vấn tương ứng (không tự kết luận, tránh bấm nhầm).
  // Nghe trên cả trang (tiêu điểm có thể đang ở body), trừ khi đang gõ vào ô nhập.
  document.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || khuVuc.hidden) return;
    if (/^[1-6]$/.test(e.key) && !(e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]'))) {
      const nut = nghiVanEl.querySelector<HTMLElement>(`[data-so="${e.key}"]`);
      if (nut) {
        e.preventDefault();
        nut.focus();
      }
    }
  });

  caMoi();
}
