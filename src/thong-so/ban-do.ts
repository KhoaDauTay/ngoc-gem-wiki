// Script trình duyệt của Bản đồ thông số: khung nhìn (phóng, kéo trục), vùng đo (kéo, ô số, ?cs=&tt=), lọc quang tính,
// lớp độ cứng, làm nổi (?da=), chú giải khi rê / focus. Hình vẽ dựng lại bằng veSvg (cùng hàm lúc build).
import { chonKhung, coGian, docSo, docThamSo, doanUrl, soUrl, thuoc, trongVung, type Doan, type HopDa, type KhungNhin, type Vung } from './hop.ts';
import { coKhung, sapVe, veSvg, TEN_QUANG } from './ve.ts';
import { soViet } from '../game/doc-thong-so.ts';

type DuLieu = { ds: HopDa[]; khung: Record<'vung-dong' | 'thuong-gap' | 'toan-canh', KhungNhin> };
/** Dung sai quanh một số đo truyền qua URL (?cs=1.76): lựa chọn giao diện, người dùng sửa được trong ô số. */
const DUNG_SAI = { cs: 0.01, tt: 0.05 };
const KEO_TOI_THIEU = 6;

export function khoiDong(goc: HTMLElement) {
  const du: DuLieu = JSON.parse(goc.querySelector<HTMLScriptElement>('script[type="application/json"]')!.textContent!);
  const theoId = new Map(du.ds.map((h) => [h.id, h]));
  const ds = sapVe(du.ds, du.khung['toan-canh']);
  const svg = goc.querySelector<SVGSVGElement>('.bd-svg')!;
  const khungVe = goc.querySelector<HTMLElement>('.bd-khung')!;
  const goi = goc.querySelector<HTMLElement>('.bd-goi')!;
  const form = goc.querySelector<HTMLFormElement>('.bd-form')!;
  const loi = goc.querySelector<HTMLElement>('.bd-loi')!;
  const dem = goc.querySelector<HTMLElement>('.bd-dem')!;
  const dsKq = goc.querySelector<HTMLUListElement>('.bd-ds-kq')!;
  const lienKetKq = goc.querySelector<HTMLElement>('.bd-lk-kq')!;
  const ngoai = goc.querySelector<HTMLElement>('.bd-ngoai')!;
  const nutVe = goc.querySelector<HTMLButtonElement>('.bd-ve-vung')!;
  const oCung = goc.querySelector<HTMLInputElement>('.bd-o-cung input')!;

  const q = new URLSearchParams(location.search);
  const noi = new Set((q.get('da') ?? '').split(',').map((s) => s.trim()).filter((s) => theoId.has(s)));
  let vung: Vung | null = null;
  {
    const cs = docThamSo(q.get('cs'), DUNG_SAI.cs);
    const tt = docThamSo(q.get('tt'), DUNG_SAI.tt);
    if (cs || tt) vung = { cs, tt };
  }
  let tenKhung: keyof DuLieu['khung'] | null = 'thuong-gap';
  let khung: KhungNhin = du.khung['thuong-gap'];
  if (vung) {
    const cacKhung = [du.khung['vung-dong'], du.khung['thuong-gap'], du.khung['toan-canh']];
    khung = chonKhung(vung, cacKhung);
    tenKhung = (['vung-dong', 'thuong-gap', 'toan-canh'] as const)[cacKhung.indexOf(khung)];
  } else if (noi.size) {
    const cacKhung = [du.khung['thuong-gap'], du.khung['toan-canh']];
    const bao = [...noi].map((id) => theoId.get(id)!);
    const k = cacKhung.find((kk) => bao.every((h) => trongVung(h, { cs: kk.cs, tt: kk.tt }))) ?? du.khung['toan-canh'];
    khung = k;
    tenKhung = k === du.khung['toan-canh'] ? 'toan-canh' : 'thuong-gap';
  }
  let quangLoc: string = 'tat-ca';
  let veVungCham = false;
  let co = coKhung(800, 520);

  // ---------- Vẽ ----------
  const ve = () => {
    const rong = Math.round(khungVe.clientWidth) || 800;
    const cao = rong < 480 ? Math.round(Math.min(440, Math.max(340, rong * 1.1))) : Math.round(Math.min(560, Math.max(420, rong * 0.62)));
    co = coKhung(rong, cao);
    svg.setAttribute('viewBox', `0 0 ${rong} ${cao}`);
    svg.setAttribute('width', String(rong));
    svg.setAttribute('height', String(cao));
    svg.innerHTML = veSvg(ds, khung, co, noi);
    anGoi();
    capNhat();
  };

  const cacHop = () => [...svg.querySelectorAll<SVGAElement>('.bd-hop')];

  const vietDoan = (d: Doan | null) => (d ? (d.min === d.max ? soViet(d.min) : `${soViet(d.min)}–${soViet(d.max)}`) : 'mọi giá trị');

  const capNhat = () => {
    goc.classList.toggle('co-vung', !!vung);
    goc.classList.toggle('lop-cung', oCung.checked);
    const loc = quangLoc;
    for (const a of cacHop()) {
      const h = theoId.get(a.dataset.id!)!;
      const hopLoc = loc === 'tat-ca' || h.quang === loc;
      const sang = !!vung && trongVung(h, vung);
      a.classList.toggle('sang', sang && hopLoc);
      a.classList.toggle('mo', !hopLoc || (!!vung && !sang));
    }
    // Khung vùng đo
    const rv = svg.querySelector<SVGRectElement>('.bd-vung');
    if (rv) {
      if (vung) {
        const t = thuoc(khung, co);
        const x0 = vung.cs ? Math.max(t.x0, Math.min(t.x1, t.x(vung.cs.min))) : t.x0;
        const x1 = vung.cs ? Math.max(t.x0, Math.min(t.x1, t.x(vung.cs.max))) : t.x1;
        const y0 = vung.tt ? Math.max(t.y1, Math.min(t.y0, t.y(vung.tt.max))) : t.y1;
        const y1 = vung.tt ? Math.max(t.y1, Math.min(t.y0, t.y(vung.tt.min))) : t.y0;
        // Vùng hẹp hơn 2px vẫn thấy được.
        const w = Math.max(2, x1 - x0);
        const hh = Math.max(2, y1 - y0);
        datRect(rv, x0 - (w - (x1 - x0)) / 2, y0 - (hh - (y1 - y0)) / 2, w, hh);
        rv.setAttribute('visibility', 'visible');
      } else rv.setAttribute('visibility', 'hidden');
    }
    // Ô số
    const dat = (ten: string, x: number | undefined) => {
      const o = form.elements.namedItem(ten) as HTMLInputElement;
      if (document.activeElement !== o) o.value = x == null ? '' : soViet(x);
    };
    dat('cs1', vung?.cs?.min); dat('cs2', vung?.cs?.max); dat('tt1', vung?.tt?.min); dat('tt2', vung?.tt?.max);
    // Nút khung nhìn, lọc
    goc.querySelectorAll<HTMLButtonElement>('[data-khung]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.khung === tenKhung)));
    goc.querySelectorAll<HTMLButtonElement>('[data-quang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.quang === quangLoc)));
    capNhatKetQua();
    capNhatUrl();
  };

  const mucDa = (h: HopDa) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `/da/${h.id}/`;
    a.style.setProperty('--c', h.mau);
    a.textContent = h.ten;
    const so = document.createElement('span');
    so.className = 'bd-so';
    so.textContent = `${h.csGoc}; ${h.ttGoc}`;
    a.append(so);
    li.append(a);
    return li;
  };

  const capNhatKetQua = () => {
    dsKq.replaceChildren();
    lienKetKq.replaceChildren();
    const loc = (h: HopDa) => quangLoc === 'tat-ca' || h.quang === quangLoc;
    let ds2: HopDa[];
    if (vung) {
      ds2 = du.ds.filter((h) => loc(h) && trongVung(h, vung!));
      const tieuDeLoc = quangLoc === 'tat-ca' ? '' : ` (${TEN_QUANG[quangLoc as HopDa['quang']]})`;
      dem.textContent = ds2.length
        ? `${ds2.length} đá trong vùng${tieuDeLoc}: chiết suất ${vietDoan(vung.cs)}, tỷ trọng ${vietDoan(vung.tt)}.`
        : `Không đá nào${tieuDeLoc} chạm vùng chiết suất ${vietDoan(vung.cs)}, tỷ trọng ${vietDoan(vung.tt)}.`;
      const tham = new URLSearchParams();
      if (vung.cs) tham.set('cs', soUrl((vung.cs.min + vung.cs.max) / 2));
      if (vung.tt) tham.set('tt', soUrl((vung.tt.min + vung.tt.max) / 2));
      const kho = document.createElement('a');
      kho.href = `/da/?${tham}`;
      kho.textContent = 'Tra số giữa vùng trong Kho';
      lienKetKq.append(kho);
    } else if (noi.size) {
      ds2 = [...noi].map((id) => theoId.get(id)!);
      dem.textContent = 'Đá đang làm nổi trên bản đồ:';
    } else {
      ds2 = [];
      dem.textContent = 'Chưa có vùng đo. Kéo trên biểu đồ hoặc nhập số để xem đá nào nằm trong.';
    }
    ds2.sort((a, b) => a.ten.localeCompare(b.ten, 'vi'));
    dsKq.append(...ds2.map(mucDa));
    if (ds2.length === 2) {
      const ss = document.createElement('a');
      ss.href = `/so-sanh/?a=${ds2[0].id}&b=${ds2[1].id}`;
      ss.textContent = 'So sánh hai đá này';
      lienKetKq.append(ss);
    }
    lienKetKq.hidden = !lienKetKq.childElementCount;
    // Đá ngoài khung nhìn
    const soNgoai = du.ds.filter((h) => !trongVung(h, { cs: khung.cs, tt: khung.tt })).length;
    ngoai.hidden = soNgoai === 0;
    ngoai.querySelector('span')!.textContent = `${soNgoai} đá nằm ngoài khung nhìn.`;
  };

  const capNhatUrl = () => {
    const u = new URL(location.href);
    u.searchParams.delete('cs');
    u.searchParams.delete('tt');
    if (vung?.cs) u.searchParams.set('cs', doanUrl(vung.cs));
    if (vung?.tt) u.searchParams.set('tt', doanUrl(vung.tt));
    if (u.href !== location.href) history.replaceState(history.state, '', u.href.replace(/%2C/g, ','));
  };

  const datRect = (r: SVGRectElement, x: number, y: number, w: number, h: number) => {
    r.setAttribute('x', String(Math.round(x * 10) / 10));
    r.setAttribute('y', String(Math.round(y * 10) / 10));
    r.setAttribute('width', String(Math.round(w * 10) / 10));
    r.setAttribute('height', String(Math.round(h * 10) / 10));
  };

  // ---------- Chú giải ----------
  let dangGoi: string | null = null;
  const hienGoi = (a: SVGAElement, coLink: boolean) => {
    const h = theoId.get(a.dataset.id!)!;
    dangGoi = h.id;
    cacHop().forEach((x) => x.classList.toggle('dang', x === a));
    goi.replaceChildren();
    const ten = document.createElement(coLink ? 'a' : 'strong');
    if (ten instanceof HTMLAnchorElement) ten.href = `/da/${h.id}/`;
    ten.textContent = h.ten;
    ten.className = 'bd-goi-ten';
    const dl = document.createElement('dl');
    const dong = (dt: string, dd: string) => {
      const a1 = document.createElement('dt');
      a1.textContent = dt;
      const b1 = document.createElement('dd');
      b1.textContent = dd;
      dl.append(a1, b1);
    };
    dong('Chiết suất', h.csGoc);
    dong('Tỷ trọng', h.ttGoc);
    if (h.doCungGoc) dong('Độ cứng', h.doCungGoc);
    if (h.quang !== 'khac') dong('Quang tính', TEN_QUANG[h.quang]);
    goi.append(ten, dl);
    // Hộp trùng khít (vd. ruby và sapphire cùng khoảng): nêu tên để đá nằm dưới không bị giấu.
    const khoa = (x: HopDa) => JSON.stringify([x.cs, x.tt]);
    const trung = du.ds.filter((x) => x.id !== h.id && khoa(x) === khoa(h)).map((x) => x.ten);
    if (trung.length) {
      const p = document.createElement('p');
      p.textContent = `Cùng khoảng với ${trung.join(', ')}`;
      goi.append(p);
    }
    if (h.caNhom) {
      const p = document.createElement('p');
      p.textContent = 'Khoảng của cả nhóm';
      goi.append(p);
    }
    goi.hidden = false;
    // Đặt cạnh hộp, không tràn khung
    const kv = khungVe.getBoundingClientRect();
    const hb = a.getBoundingClientRect();
    const gw = goi.offsetWidth;
    const gh = goi.offsetHeight;
    let x = hb.right - kv.left + 8;
    let y = hb.top - kv.top;
    if (x + gw > kv.width) x = hb.left - kv.left - gw - 8;
    if (x < 0) {
      // Không đủ chỗ hai bên (màn hẹp): đặt dưới hộp.
      x = Math.max(0, Math.min(kv.width - gw, hb.left - kv.left + hb.width / 2 - gw / 2));
      y = hb.bottom - kv.top + 8;
      if (y + gh > kv.height) y = hb.top - kv.top - gh - 8;
    }
    y = Math.max(0, Math.min(y, kv.height - gh));
    goi.style.left = `${Math.round(x)}px`;
    goi.style.top = `${Math.round(y)}px`;
  };
  function anGoi() {
    dangGoi = null;
    goi.hidden = true;
    svg.querySelectorAll('.bd-hop.dang').forEach((x) => x.classList.remove('dang'));
  }

  svg.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse' || keo) return;
    const a = (e.target as Element).closest<SVGAElement>('.bd-hop');
    if (a) hienGoi(a, false);
  });
  svg.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !svg.contains(document.activeElement)) anGoi();
  });
  svg.addEventListener('focusin', (e) => {
    const a = (e.target as Element).closest<SVGAElement>('.bd-hop');
    if (a) hienGoi(a, false);
  });
  svg.addEventListener('focusout', (e) => {
    if (!svg.contains(e.relatedTarget as Node)) anGoi();
  });

  // ---------- Kéo: vùng đo trên vùng vẽ, phóng trên trục ----------
  type Keo = { loai: 'vung' | 'x' | 'y'; x0: number; y0: number; x: number; y: number; id: number; daKeo: boolean };
  let keo: Keo | null = null;
  let chanBam = false;
  let kieuConTro = 'mouse';
  const diem = (e: PointerEvent) => {
    const r = svg.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * co.rong, y: ((e.clientY - r.top) / r.height) * co.cao };
  };
  svg.addEventListener('pointerdown', (e) => {
    kieuConTro = e.pointerType;
    if (e.button !== 0) return;
    const p = diem(e);
    const t = thuoc(khung, co);
    const el = e.target as Element;
    let loai: Keo['loai'] | null = null;
    if (el.classList.contains('bd-truc-x')) loai = 'x';
    else if (el.classList.contains('bd-truc-y')) loai = 'y';
    else if (p.x >= t.x0 && p.x <= t.x1 && p.y >= t.y1 && p.y <= t.y0 && (e.pointerType === 'mouse' || veVungCham)) loai = 'vung';
    if (!loai) return;
    keo = { loai, x0: p.x, y0: p.y, x: p.x, y: p.y, id: e.pointerId, daKeo: false };
    if (e.pointerType !== 'mouse') e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!keo || e.pointerId !== keo.id) return;
    const p = diem(e);
    const t = thuoc(khung, co);
    keo.x = Math.max(t.x0, Math.min(t.x1, p.x));
    keo.y = Math.max(t.y1, Math.min(t.y0, p.y));
    if (!keo.daKeo && Math.hypot(p.x - keo.x0, p.y - keo.y0) < KEO_TOI_THIEU) return;
    if (!keo.daKeo) {
      keo.daKeo = true;
      try { svg.setPointerCapture(e.pointerId); } catch { /* con trỏ đã nhả */ }
      anGoi();
    }
    const r = svg.querySelector<SVGRectElement>('.bd-quet')!;
    const x0 = Math.min(keo.x0, keo.x), y0 = Math.min(keo.y0, keo.y);
    if (keo.loai === 'vung') datRect(r, x0, y0, Math.abs(keo.x - keo.x0), Math.abs(keo.y - keo.y0));
    else if (keo.loai === 'x') datRect(r, x0, t.y1, Math.abs(keo.x - keo.x0), t.y0 - t.y1);
    else datRect(r, t.x0, y0, t.x1 - t.x0, Math.abs(keo.y - keo.y0));
    r.setAttribute('visibility', 'visible');
  });
  const ketThucKeo = (e: PointerEvent, huy: boolean) => {
    if (!keo || e.pointerId !== keo.id) return;
    const k = keo;
    keo = null;
    svg.querySelector('.bd-quet')?.setAttribute('visibility', 'hidden');
    if (!k.daKeo || huy) return;
    chanBam = true;
    setTimeout(() => (chanBam = false), 0);
    const t = thuoc(khung, co);
    const csA = t.raCs(Math.min(k.x0, k.x)), csB = t.raCs(Math.max(k.x0, k.x));
    const ttA = t.raTt(Math.max(k.y0, k.y)), ttB = t.raTt(Math.min(k.y0, k.y));
    const lam = (x: number, n: number) => Math.round(x * 10 ** n) / 10 ** n;
    if (k.loai === 'vung') {
      const w = Math.abs(k.x - k.x0), h = Math.abs(k.y - k.y0);
      vung = {
        cs: w < KEO_TOI_THIEU ? null : { min: lam(csA, 3), max: lam(csB, 3) },
        tt: h < KEO_TOI_THIEU ? null : { min: lam(ttA, 2), max: lam(ttB, 2) },
      };
      if (!vung.cs && !vung.tt) vung = null;
      if (veVungCham) datVeVung(false);
      capNhat();
    } else if (k.loai === 'x' && Math.abs(k.x - k.x0) >= KEO_TOI_THIEU) {
      khung = { cs: { min: lam(csA, 4), max: lam(csB, 4) }, tt: khung.tt };
      tenKhung = null;
      ve();
    } else if (k.loai === 'y' && Math.abs(k.y - k.y0) >= KEO_TOI_THIEU) {
      khung = { cs: khung.cs, tt: { min: lam(ttA, 4), max: lam(ttB, 4) } };
      tenKhung = null;
      ve();
    }
  };
  svg.addEventListener('pointerup', (e) => ketThucKeo(e, false));
  svg.addEventListener('pointercancel', (e) => ketThucKeo(e, true));
  svg.addEventListener('lostpointercapture', (e) => keo && ketThucKeo(e, false));
  svg.addEventListener(
    'click',
    (e) => {
      if (chanBam) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      // Chạm: lần đầu hiện chú giải (có link "mở bài"), chạm lại cùng hộp thì mở bài.
      const a = (e.target as Element).closest<SVGAElement>('.bd-hop');
      if (a && kieuConTro !== 'mouse' && dangGoi !== a.dataset.id) {
        e.preventDefault();
        hienGoi(a, true);
      } else if (!a && kieuConTro !== 'mouse') anGoi();
    },
    true,
  );

  const datVeVung = (bat: boolean) => {
    veVungCham = bat;
    nutVe.setAttribute('aria-pressed', String(bat));
    goc.classList.toggle('dang-ve', bat);
  };
  nutVe.addEventListener('click', () => datVeVung(!veVungCham));

  // ---------- Nút, ô số ----------
  goc.querySelectorAll<HTMLButtonElement>('[data-khung]').forEach((b) =>
    b.addEventListener('click', () => {
      tenKhung = b.dataset.khung as keyof DuLieu['khung'];
      khung = du.khung[tenKhung];
      ve();
    }),
  );
  goc.querySelectorAll<HTMLButtonElement>('[data-phong]').forEach((b) =>
    b.addEventListener('click', () => {
      khung = coGian(khung, Number(b.dataset.phong), du.khung['toan-canh']);
      tenKhung = (Object.keys(du.khung) as (keyof DuLieu['khung'])[]).find((k) => JSON.stringify(du.khung[k]) === JSON.stringify(khung)) ?? null;
      ve();
    }),
  );
  goc.querySelectorAll<HTMLButtonElement>('[data-quang]').forEach((b) =>
    b.addEventListener('click', () => {
      quangLoc = b.dataset.quang!;
      capNhat();
    }),
  );
  oCung.addEventListener('change', capNhat);
  goc.querySelector('.bd-ngoai button')!.addEventListener('click', () => {
    tenKhung = 'toan-canh';
    khung = du.khung['toan-canh'];
    ve();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const lay = (ten: string) => (form.elements.namedItem(ten) as HTMLInputElement).value;
    const cap = (a: string, b: string, ten: string): Doan | null | 'loi' => {
      const x = lay(a).trim() ? docSo(lay(a)) : null;
      const y = lay(b).trim() ? docSo(lay(b)) : null;
      if ((lay(a).trim() && x == null) || (lay(b).trim() && y == null)) {
        loi.textContent = `Số ${ten} chưa đúng dạng (vd. 1,76).`;
        return 'loi';
      }
      if (x == null && y == null) return null;
      const m = x ?? y!, n = y ?? x!;
      return { min: Math.min(m, n), max: Math.max(m, n) };
    };
    loi.textContent = '';
    const cs = cap('cs1', 'cs2', 'chiết suất');
    if (cs === 'loi') return;
    const tt = cap('tt1', 'tt2', 'tỷ trọng');
    if (tt === 'loi') return;
    vung = cs || tt ? { cs, tt } : null;
    if (vung) {
      const ngoaiKhung = (vung.cs && (vung.cs.min < khung.cs.min || vung.cs.max > khung.cs.max)) || (vung.tt && (vung.tt.min < khung.tt.min || vung.tt.max > khung.tt.max));
      if (ngoaiKhung) {
        const cacKhung = [du.khung['vung-dong'], du.khung['thuong-gap'], du.khung['toan-canh']];
        khung = chonKhung(vung, cacKhung);
        tenKhung = (['vung-dong', 'thuong-gap', 'toan-canh'] as const)[cacKhung.indexOf(khung)];
        ve();
        return;
      }
    }
    capNhat();
  });
  goc.querySelector('.bd-xoa')!.addEventListener('click', () => {
    vung = null;
    loi.textContent = '';
    capNhat();
  });

  goc.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (keo) {
        keo = null;
        svg.querySelector('.bd-quet')?.setAttribute('visibility', 'hidden');
      }
      anGoi();
      if (veVungCham) datVeVung(false);
    }
  });

  goc.querySelectorAll<HTMLElement>('[data-can-js]').forEach((x) => (x.hidden = false));
  let cho = 0;
  let rongCu = 0;
  new ResizeObserver(() => {
    const rong = Math.round(khungVe.clientWidth);
    if (rong === rongCu) return;
    rongCu = rong;
    cancelAnimationFrame(cho);
    cho = requestAnimationFrame(ve);
  }).observe(khungVe);
}
