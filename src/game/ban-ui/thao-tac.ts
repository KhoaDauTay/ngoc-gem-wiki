/**
 * P11 (V15): bộ điều khiển kéo dùng chung cho bàn thẩm định.
 *
 * Một hàm `ganKeo(el, tc)` gắn vào một phần tử (thanh trượt `<input type="range">`, núm, sợi chỉ,
 * hay cả sân khấu) để kéo như vật thật:
 * - chuột, cảm ứng, bút: pointer capture, theo tay ngay trong `pointermove` (không làm mượt, không trễ);
 * - quán tính + giảm chấn khi buông (tuỳ chọn `quanTinh`), tự tắt khi người dùng giảm chuyển động;
 * - bám vạch (`bam`): hút vào vạch khi tới gần, rung nhẹ `navigator.vibrate(8)` mỗi lần bám;
 * - bàn phím: mũi tên (Shift = bước vừa `buocVua`, mặc định bước lớn), PageUp/PageDown, Home/End;
 * - Esc, chuột phải, hoặc nút phải bấm thêm khi đang giữ chuột trái: huỷ, trả về giá trị trước lần kéo;
 * - con trỏ grab/grabbing; phần tử không phải `input` được gán `role="slider"` và các `aria-value*`.
 *
 * Không cấp phát trong `pointermove` hay vòng quán tính (mẫu vận tốc dùng mảng cố định).
 * Không import three.js: file nằm trong chunk tải sẵn của trang ca kiểm định.
 * `touch-action` do CSS của bàn (P7) đặt; file này không đổi.
 */

export interface TuyChonKeo {
  min: number;
  max: number;
  giaTri: number;
  /** Bước phím mũi tên; giá trị báo ra được làm tròn theo bước này. Mặc định: 1/100 khoảng. */
  buoc?: number;
  /** Bước Shift + mũi tên (bước vừa). Mặc định: bước lớn như PageUp. */
  buocVua?: number;
  /** Vòng tròn (góc xoay): vượt `max` thì quay về `min`, không chặn ở hai đầu. */
  vong?: boolean;
  /** Trượt tiếp sau khi buông, chậm dần. Mặc định `false` (dụng cụ đo không có quán tính). */
  quanTinh?: boolean;
  /** Hằng thời gian giảm chấn của quán tính (giây). Mặc định TAU_GIAM. */
  tauGiam?: number;
  /** Các vạch để bám. */
  bam?: number[];
  /** Nhãn cho trình đọc màn hình (chỉ gán khi phần tử chưa có nhãn). */
  nhan: string;
  onDoi(v: number): void;
  /** Gọi khi giá trị đã dừng hẳn: sau quán tính/bám, hoặc khi nhả phím. */
  onBuong?(v: number): void;
  /** Gọi sau khi đã trả về giá trị cũ (Esc, chuột phải). */
  onHuy?(): void;

  // Tuỳ chọn thêm (ngoài hợp đồng tối thiểu, đều có mặc định)
  /** 'tuyet-doi': vị trí con trỏ trên phần tử = giá trị (thanh trượt). 'tuong-doi': kéo bao nhiêu px đổi bấy nhiêu (xoay, núm).
   *  Mặc định: `input[type=range]` là tuyệt đối, còn lại tương đối. */
  kieu?: 'tuyet-doi' | 'tuong-doi';
  /** Trục kéo. 'y': kéo lên là tăng. Mặc định 'x'. */
  truc?: 'x' | 'y';
  /** Đơn vị giá trị mỗi px (kiểu tương đối). Mặc định: cả khoảng trên chiều dài phần tử (tối thiểu 200 px). */
  doNhay?: number;
  /** Bán kính hút của vạch, cùng đơn vị giá trị. Mặc định 1,5% khoảng. */
  banKinhBam?: number;
  /** Chữ đọc cho `aria-valuetext`. */
  chu?(v: number): string;
  /** `false`: không gán role/tabindex/aria-* (vd. gắn vào cả sân khấu, nơi có phần tử con và nhãn riêng). Mặc định `true`. */
  ganAria?: boolean;
}

export interface DieuKhienKeo {
  /** Đặt giá trị từ bên ngoài (không gọi `onDoi`); dừng quán tính đang chạy. */
  datGiaTri(v: number): void;
  /** Gỡ mọi sự kiện, dừng hoạt cảnh. */
  huy(): void;
}

/** Hằng số vật lý của quán tính (theo cảm giác cuộn quán tính quen thuộc trên điện thoại). */
const TAU_GIAM = 0.325; // s: vận tốc còn 1/e sau 325 ms
const CUA_SO_VAN_TOC = 100; // ms: chỉ tính các mẫu trong 100 ms cuối
const DUNG_TRUOC_KHI_BUONG = 60; // ms: đứng yên lâu hơn mức này trước khi buông thì không trượt
const NGUONG_CHUOT = 3; // px
const NGUONG_CHAM = 6; // px
const MS_HUT = 150; // ms: hút vào vạch sau khi buông
const SO_MAU = 8;

export function ganKeo(el: HTMLElement, tc: TuyChonKeo): DieuKhienKeo {
  const min = Math.min(tc.min, tc.max);
  const max = Math.max(tc.min, tc.max);
  const khoang = max - min || 1;
  const buoc = tc.buoc && tc.buoc > 0 ? tc.buoc : khoang / 100;
  const vong = !!tc.vong;
  const tau = tc.tauGiam && tc.tauGiam > 0 ? tc.tauGiam : TAU_GIAM;
  const bam = (tc.bam ?? []).filter((x) => Number.isFinite(x)).slice().sort((a, b) => a - b);
  const rBam = tc.banKinhBam ?? khoang * 0.015;
  const laInput = el instanceof HTMLInputElement && el.type === 'range';
  const kieu = tc.kieu ?? (laInput ? 'tuyet-doi' : 'tuong-doi');
  const trucY = tc.truc === 'y';
  const mqGiam = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const giam = () => !!mqGiam?.matches;

  // ---- Trạng thái ----
  let v = chuan(tc.giaTri); // giá trị liên tục bên trong
  let vBao = lamTron(v); // giá trị đã báo ra
  let dangBam: number | null = null; // vạch đang bám (khi kéo)
  let goc = v; // giá trị trước lần thao tác hiện tại (để huỷ)

  // Kéo
  let idKeo: number | null = null;
  let daKeo = false; // đã vượt ngưỡng
  let xDau = 0, yDau = 0;
  let viTriTruoc = 0; // tọa độ trục kéo ở sự kiện trước (kiểu tương đối)
  let loaiTro = 'mouse';
  // Mẫu vận tốc: vòng tròn cố định
  const mauT = new Float64Array(SO_MAU);
  const mauV = new Float64Array(SO_MAU);
  let soMau = 0, dauMau = 0;

  // Hoạt cảnh sau khi buông
  let raf = 0;
  let tTruoc = 0;
  let vanToc = 0; // đơn vị/s
  let hutTu = 0, hutToi = 0, hutT0 = 0, dangHut = false;
  let dichBam: number | null = null; // vạch quán tính đang nhắm tới

  // Bàn phím
  let choBuongPhim = false;

  // ---- Tiện ích ----
  function chuan(x: number): number {
    if (!Number.isFinite(x)) return min;
    if (vong) {
      const r = (x - min) % khoang;
      return min + (r < 0 ? r + khoang : r);
    }
    return x < min ? min : x > max ? max : x;
  }
  function lamTron(x: number): number {
    const q = Math.round((x - min) / buoc) * buoc + min;
    // bỏ sai số dấu phẩy động theo số chữ số của bước
    const chuSo = Math.min(10, Math.max(0, Math.ceil(-Math.log10(buoc)) + 1));
    const t = Number(q.toFixed(chuSo));
    return vong && t >= max ? min : t;
  }
  /** Khoảng cách có dấu từ a tới b (vòng: theo đường ngắn). */
  function lech(a: number, b: number): number {
    let d = b - a;
    if (vong) {
      d = ((d % khoang) + khoang) % khoang;
      if (d > khoang / 2) d -= khoang;
    }
    return d;
  }
  function vachGan(x: number): number | null {
    let tot: number | null = null, dTot = Infinity;
    for (let i = 0; i < bam.length; i++) {
      const d = Math.abs(lech(x, bam[i]));
      if (d < dTot) { dTot = d; tot = bam[i]; }
    }
    return tot;
  }
  function rung() {
    if (giam()) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(8);
    } catch { /* trình duyệt chặn: bỏ qua */ }
  }

  const coAria = tc.ganAria !== false;
  function capNhatAria(x: number) {
    if (!coAria) return;
    if (laInput) {
      (el as HTMLInputElement).value = String(x);
    } else {
      el.setAttribute('aria-valuenow', String(x));
    }
    if (tc.chu) el.setAttribute('aria-valuetext', tc.chu(x));
  }

  /** Đặt giá trị hiển thị; gọi onDoi khi giá trị đã làm tròn đổi. */
  function dat(x: number, baoRa: boolean) {
    v = chuan(x);
    const q = lamTron(v);
    if (q === vBao) return;
    vBao = q;
    capNhatAria(q);
    if (baoRa) tc.onDoi(q);
  }

  // ---- Vòng hoạt cảnh (quán tính, hút vạch) ----
  function dungHoat() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    vanToc = 0;
    dangHut = false;
    dichBam = null;
    if (idKeo === null) document.removeEventListener('keydown', onPhimKhiKeo, true);
  }
  function batHoat() {
    if (raf) return;
    // Esc huỷ được cả khi vật đang trượt mà focus ở chỗ khác
    document.addEventListener('keydown', onPhimKhiKeo, true);
    tTruoc = 0;
    raf = requestAnimationFrame(khung);
  }
  function xongHoat() {
    dungHoat();
    tc.onBuong?.(vBao);
  }
  function batDauHut(toi: number) {
    if (giam()) {
      dat(toi, true);
      xongHoat();
      return;
    }
    vanToc = 0;
    hutTu = v;
    hutToi = toi;
    hutT0 = -1;
    dangHut = true;
    batHoat();
  }
  function khung(t: number) {
    raf = 0;
    if (dangHut) {
      if (hutT0 < 0) hutT0 = t;
      const p = Math.min(1, (t - hutT0) / MS_HUT);
      const e = 1 - (1 - p) * (1 - p) * (1 - p); // ease-out cubic
      dat(hutTu + lech(hutTu, hutToi) * e, true);
      if (p >= 1) {
        dat(hutToi, true);
        xongHoat();
        return;
      }
      raf = requestAnimationFrame(khung);
      return;
    }
    const dt = tTruoc ? Math.min(0.05, (t - tTruoc) / 1000) : 1 / 60;
    tTruoc = t;
    const giamHs = Math.exp(-dt / tau);
    const quang = vanToc * tau * (1 - giamHs); // tích phân chính xác của v0·e^(−t/τ)
    vanToc *= giamHs;
    let x = v + quang;
    let cham = false;
    if (!vong && (x <= min || x >= max)) {
      x = x <= min ? min : max;
      cham = true;
    }
    dat(x, true);
    if (cham || Math.abs(vanToc) < khoang * 0.02) {
      if (dichBam !== null) {
        const g = dichBam;
        dichBam = null;
        rung();
        batDauHut(g); // phần còn lại (rất ngắn) hút nốt vào vạch
        return;
      }
      xongHoat();
      return;
    }
    raf = requestAnimationFrame(khung);
  }

  // ---- Kéo ----
  function toaDo(e: PointerEvent) {
    return trucY ? e.clientY : e.clientX;
  }
  function giaTriTuyetDoi(e: PointerEvent): number {
    const r = el.getBoundingClientRect();
    // input range: tâm nút trượt chạy trong [lề, dài − lề]
    const le = laInput ? 8 : 0;
    const dai = (trucY ? r.height : r.width) - 2 * le;
    if (dai <= 0) return v;
    let p = trucY ? (r.bottom - le - e.clientY) / dai : (e.clientX - r.left - le) / dai;
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    return min + p * khoang;
  }
  function doNhay(): number {
    if (tc.doNhay) return tc.doNhay;
    const r = el.getBoundingClientRect();
    return khoang / Math.max(200, trucY ? r.height : r.width);
  }
  function themMau(t: number) {
    mauT[dauMau] = t;
    mauV[dauMau] = v;
    dauMau = (dauMau + 1) % SO_MAU;
    if (soMau < SO_MAU) soMau++;
  }
  function tinhVanToc(tNay: number): number {
    if (soMau < 2) return 0;
    const iMoi = (dauMau - 1 + SO_MAU) % SO_MAU;
    if (tNay - mauT[iMoi] > DUNG_TRUOC_KHI_BUONG) return 0;
    let iCu = iMoi;
    for (let k = 1; k < soMau; k++) {
      const i = (iMoi - k + SO_MAU) % SO_MAU;
      if (mauT[iMoi] - mauT[i] > CUA_SO_VAN_TOC) break;
      iCu = i;
    }
    const dt = (mauT[iMoi] - mauT[iCu]) / 1000;
    if (dt <= 0.005) return 0;
    const vt = lech(mauV[iCu], mauV[iMoi]) / dt;
    const tran = khoang * 3;
    return vt > tran ? tran : vt < -tran ? -tran : vt;
  }

  /** Áp giá trị thô khi kéo, có hút vạch. */
  function keoToi(tho: number) {
    const x = chuan(tho);
    if (bam.length) {
      const g = vachGan(x);
      if (g !== null && Math.abs(lech(x, g)) <= rBam) {
        if (dangBam !== g) {
          dangBam = g;
          rung();
        }
        dat(g, true);
        // giữ giá trị thô để kéo tiếp ra khỏi vạch được
        vTho = x;
        return;
      }
    }
    dangBam = null;
    vTho = x;
    dat(x, true);
  }
  let vTho = v; // giá trị theo tay (không hút), dùng cho kiểu tương đối

  function batDauKeo(e: PointerEvent) {
    daKeo = true;
    try { el.setPointerCapture(e.pointerId); } catch { /* phần tử đã rời DOM */ }
    el.style.cursor = 'grabbing';
    el.dataset.dangKeo = '';
    document.addEventListener('keydown', onPhimKhiKeo, true);
    document.addEventListener('contextmenu', onMenu, true);
    window.addEventListener('blur', onBlur);
  }

  function ketThucKeo() {
    if (daKeo) {
      try { if (idKeo !== null && el.hasPointerCapture(idKeo)) el.releasePointerCapture(idKeo); } catch { /* bỏ qua */ }
      el.style.cursor = 'grab';
      delete el.dataset.dangKeo;
      document.removeEventListener('keydown', onPhimKhiKeo, true);
      document.removeEventListener('contextmenu', onMenu, true);
      window.removeEventListener('blur', onBlur);
    }
    idKeo = null;
    daKeo = false;
    dangBam = null;
  }

  function huyThaoTac() {
    const coKeo = idKeo !== null || raf !== 0;
    ketThucKeo();
    dungHoat();
    if (!coKeo && vBao === lamTron(goc)) return;
    v = goc;
    vTho = goc;
    const q = lamTron(goc);
    if (q !== vBao) {
      vBao = q;
      capNhatAria(q);
      tc.onDoi(q);
    }
    tc.onHuy?.();
  }

  function onDown(e: PointerEvent) {
    if (idKeo !== null) {
      // nút thứ hai (chuột phải) khi đang kéo: huỷ
      if (e.pointerType === 'mouse' && e.button === 2) {
        e.preventDefault();
        huyThaoTac();
      }
      return;
    }
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!e.isPrimary) return;
    const dangChay = raf !== 0;
    dungHoat(); // chạm vào lúc đang trượt: dừng lại như bắt vật đang quay
    if (!dangChay) goc = v; // đang quán tính thì Esc vẫn trả về trước lần kéo đầu
    idKeo = e.pointerId;
    loaiTro = e.pointerType;
    xDau = e.clientX;
    yDau = e.clientY;
    viTriTruoc = toaDo(e);
    vTho = v;
    soMau = 0;
    dauMau = 0;
    if (laInput) e.preventDefault(); // chặn thanh trượt gốc tự nhảy, ta tự tính
    if (kieu === 'tuyet-doi') {
      batDauKeo(e);
      if (laInput || document.activeElement !== el) el.focus({ preventScroll: true });
      keoToi(giaTriTuyetDoi(e));
      themMau(e.timeStamp);
    }
  }

  function onMove(e: PointerEvent) {
    if (idKeo === null || e.pointerId !== idKeo) return;
    // chuột trái đang giữ, bấm thêm chuột phải (sự kiện chord đến dưới dạng pointermove)
    if (e.pointerType === 'mouse' && e.button === 2) {
      huyThaoTac();
      return;
    }
    if (!daKeo) {
      const nguong = loaiTro === 'mouse' ? NGUONG_CHUOT : NGUONG_CHAM;
      const dx = e.clientX - xDau, dy = e.clientY - yDau;
      if (dx * dx + dy * dy < nguong * nguong) return;
      batDauKeo(e);
      // không bỏ đoạn đã kéo qua ngưỡng: tính từ điểm bấm, để vật theo đúng tay
    }
    if (kieu === 'tuyet-doi') {
      keoToi(giaTriTuyetDoi(e));
    } else {
      const p = toaDo(e);
      const d = (trucY ? viTriTruoc - p : p - viTriTruoc) * doNhay();
      viTriTruoc = p;
      keoToi(vTho + d);
    }
    themMau(e.timeStamp);
  }

  function onUp(e: PointerEvent) {
    if (idKeo === null || e.pointerId !== idKeo) return;
    const daKeoThat = daKeo;
    const vt = daKeoThat && e.type === 'pointerup' ? tinhVanToc(e.timeStamp) : 0;
    ketThucKeo();
    if (!daKeoThat) return; // chỉ là bấm: để sự kiện click chạy như thường
    if (tc.quanTinh && !giam() && Math.abs(vt) > khoang * 0.05) {
      vanToc = vt;
      // Có vạch: điểm dừng dự kiến (v + vận tốc·τ) gần vạch nào thì chỉnh vận tốc để dừng đúng vạch đó.
      if (bam.length) {
        const dich = v + vt * tau;
        const g = vachGan(dich);
        if (g !== null && Math.abs(lech(dich, g)) <= rBam * 2) {
          vanToc = lech(v, g) / tau;
          dichBam = g;
        }
      }
      batHoat();
      return;
    }
    if (bam.length && !giam()) {
      const g = vachGan(v);
      if (g !== null && Math.abs(lech(v, g)) <= rBam && g !== v) {
        batDauHut(g);
        return;
      }
    }
    tc.onBuong?.(vBao);
  }

  function onPhimKhiKeo(e: KeyboardEvent) {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    huyThaoTac();
  }
  function onMenu(e: Event) {
    e.preventDefault();
    huyThaoTac();
  }
  function onBlur() {
    // mất focus cửa sổ giữa lúc kéo: giữ giá trị, kết thúc như buông tay
    if (idKeo === null) return;
    ketThucKeo();
    tc.onBuong?.(vBao);
  }

  // ---- Bàn phím trên phần tử ----
  function onPhim(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') {
      // trong lúc quán tính/hút: huỷ; còn lại để trang xử lý Esc
      if (raf) {
        e.preventDefault();
        huyThaoTac();
      }
      return;
    }
    const lon = Math.max(buoc * 10, khoang / 10);
    let d = 0;
    let toi: number | null = null;
    switch (e.key) {
      case 'ArrowRight': case 'ArrowUp': d = e.shiftKey ? (tc.buocVua ?? lon) : buoc; break;
      case 'ArrowLeft': case 'ArrowDown': d = -(e.shiftKey ? (tc.buocVua ?? lon) : buoc); break;
      case 'PageUp': d = lon; break;
      case 'PageDown': d = -lon; break;
      case 'Home': if (!vong) toi = min; break;
      case 'End': if (!vong) toi = max; break;
      default: return;
    }
    if (d === 0 && toi === null) return;
    e.preventDefault();
    if (raf) dungHoat();
    if (!choBuongPhim) goc = v;
    choBuongPhim = true;
    // Bước phím đi từ giá trị đã làm tròn, để luôn rơi đúng lưới bước
    dat(toi ?? vBao + d, true);
    vTho = v;
  }
  function onNhaPhim(e: KeyboardEvent) {
    if (!choBuongPhim) return;
    if (e.key.startsWith('Arrow') || e.key === 'PageUp' || e.key === 'PageDown' || e.key === 'Home' || e.key === 'End') {
      choBuongPhim = false;
      tc.onBuong?.(vBao);
    }
  }
  function onRoi() {
    if (choBuongPhim) {
      choBuongPhim = false;
      tc.onBuong?.(vBao);
    }
  }

  // ---- Đồng bộ khi thanh trượt gốc đổi bằng đường khác (công nghệ hỗ trợ, form) ----
  function onInputGoc() {
    if (idKeo !== null) return;
    const x = Number((el as HTMLInputElement).value);
    if (!Number.isFinite(x)) return;
    dungHoat();
    v = chuan(x);
    vTho = v;
    const q = lamTron(v);
    if (q === vBao) return;
    vBao = q;
    tc.onDoi(q);
  }
  function onChangeGoc() {
    if (idKeo !== null || raf) return;
    tc.onBuong?.(vBao);
  }

  // ---- Gắn ----
  const capTruoc = {
    cursor: el.style.cursor,
    role: el.getAttribute('role'),
    tabindex: el.getAttribute('tabindex'),
    label: el.getAttribute('aria-label'),
  };
  el.style.cursor = 'grab';
  if (!coAria) {
    /* sân khấu: P7 tự đặt nhãn */
  } else if (laInput) {
    const ip = el as HTMLInputElement;
    if (ip.labels?.length === 0 && !capTruoc.label && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', tc.nhan);
  } else {
    if (!capTruoc.role) el.setAttribute('role', 'slider');
    if (capTruoc.tabindex === null) el.setAttribute('tabindex', '0');
    if (!capTruoc.label && !el.getAttribute('aria-labelledby')) el.setAttribute('aria-label', tc.nhan);
    if (el.getAttribute('role') === 'slider') {
      el.setAttribute('aria-valuemin', String(min));
      el.setAttribute('aria-valuemax', String(max));
      if (trucY) el.setAttribute('aria-orientation', 'vertical');
    }
  }
  capNhatAria(vBao);

  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('lostpointercapture', onUp);
  el.addEventListener('keydown', onPhim);
  el.addEventListener('keyup', onNhaPhim);
  el.addEventListener('blur', onRoi);
  if (laInput) {
    el.addEventListener('input', onInputGoc);
    el.addEventListener('change', onChangeGoc);
  }

  return {
    datGiaTri(x: number) {
      dungHoat();
      v = chuan(x);
      vTho = v;
      goc = v;
      dangBam = null;
      if (idKeo !== null && kieu === 'tuong-doi') soMau = 0; // kéo tiếp từ giá trị mới
      vBao = lamTron(v);
      capNhatAria(vBao);
    },
    huy() {
      ketThucKeo();
      dungHoat();
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('lostpointercapture', onUp);
      el.removeEventListener('keydown', onPhim);
      el.removeEventListener('keyup', onNhaPhim);
      el.removeEventListener('blur', onRoi);
      if (laInput) {
        el.removeEventListener('input', onInputGoc);
        el.removeEventListener('change', onChangeGoc);
      }
      el.style.cursor = capTruoc.cursor;
      delete el.dataset.dangKeo;
    },
  };
}
