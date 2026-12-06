// Đo "Không giật" và "375px" (kế hoạch docs/3d/hinh-trong-dung-cu/ke-hoach.md, mục 4) trên bàn thẩm định.
// Dán cả file vào javascript_tool (hoặc console) trên /phong-kiem-dinh/ca-kiem-dinh/?thu=1&dapan=<slug>&dc=<ma>&canh=2d|3d.
// Tuỳ chọn: đặt trước window.DO_GIAT_OPT = { dc: 'phan-cuc', doiDungCu: true, nutLap: 4, buocToiDa: 120 }.
// Trả về một đối tượng JSON. Chỉ đổi trạng thái dụng cụ trên trang (đo thử, không điểm).
window.doGiat = async (opt = {}) => {
  const dc = opt.dc ?? new URL(location.href).searchParams.get('dc');
  const NUT_LAP = opt.nutLap ?? 4; // số lần bấm mỗi nút
  const BUOC_TOI_DA = opt.buocToiDa ?? 120; // số nấc tối đa khi kéo một thanh
  const NGUONG = opt.nguong ?? 1; // px
  const cho = (ms) => new Promise((r) => setTimeout(r, ms));
  // Pane/tab bị che có thể không chạy requestAnimationFrame (vẫn visible): chờ tối đa 120 ms rồi đo đồng bộ
  // (getBoundingClientRect ép bố cục). rafLo > 0 nghĩa là trang vẽ chậm/không vẽ, layoutShift có thể thiếu hoặc lệch giai đoạn.
  let rafLo = 0;
  const khung = () => new Promise((r) => {
    let xong = false;
    const t = setTimeout(() => { if (!xong) { xong = true; rafLo++; r(); } }, 120);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!xong) { xong = true; clearTimeout(t); r(); } }));
  });
  const tron = (x) => Math.round(x * 10) / 10;

  const gia = document.querySelector('[data-gia]');
  const bang = () => document.querySelector('[data-bang-dc]');

  // ---- Khoá ổn định cho từng phần tử (bảng dụng cụ có thể dựng lại) ----
  const chu = (el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);
  function moTa(el) {
    if (!(el instanceof Element)) return el?.nodeName ?? '?';
    const d = [...el.attributes]
      .filter((a) => a.name.startsWith('data-') && !a.name.startsWith('data-astro'))
      .map((a) => `[${a.name}]`).join('');
    const c = el.classList.length ? '.' + [...el.classList].join('.') : '';
    return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + d + c;
  }

  // ---- Layout shift, gom theo giai đoạn ----
  let giaiDoan = 'nap';
  const ls = [];
  let po = null;
  try {
    po = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        ls.push({
          giaiDoan, value: +e.value.toFixed(4), hadRecentInput: e.hadRecentInput,
          nguon: (e.sources ?? []).slice(0, 4).map((s) => ({
            nut: s.node ? moTa(s.node) : null,
            truoc: s.previousRect && { x: tron(s.previousRect.x), y: tron(s.previousRect.y), w: tron(s.previousRect.width) },
            sau: s.currentRect && { x: tron(s.currentRect.x), y: tron(s.currentRect.y), w: tron(s.currentRect.width) },
          })),
        });
      }
    });
    po.observe({ type: 'layout-shift', buffered: false });
  } catch { /* không có layout-shift */ }

  function theoDoi() {
    const ds = [];
    const b = bang();
    if (b) ds.push(...b.querySelectorAll('input[type=range], button, output, label, .bt-num'));
    if (gia) ds.push(...gia.querySelectorAll('button'));
    const dem = new Map();
    const kq = new Map();
    for (const el of ds) {
      const k0 = moTa(el);
      const n = (dem.get(k0) ?? 0) + 1;
      dem.set(k0, n);
      kq.set(n > 1 ? `${k0}:${n}` : k0, el);
    }
    return kq;
  }
  function chup() {
    const m = new Map();
    for (const [k, el] of theoDoi()) {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) continue; // đang ẩn
      m.set(k, { x: r.x + scrollX, y: r.y + scrollY, w: r.width, chu: chu(el) });
    }
    return m;
  }

  // ---- Ghi một nhóm thao tác ----
  const nhom = [];
  let swMax = document.documentElement.scrollWidth;
  let tkMin = Infinity;
  function doPhu() {
    swMax = Math.max(swMax, document.documentElement.scrollWidth);
    const tk = document.querySelector('.tk:not([hidden]) .tk-o') ?? document.querySelector('.tk:not([hidden])');
    if (tk) { const w = tk.getBoundingClientRect().width; if (w) tkMin = Math.min(tkMin, w); }
  }
  async function ghi(ten, thaoTac) {
    giaiDoan = ten;
    await khung();
    const truoc = chup();
    const lech = new Map();
    const lsTruoc = ls.length;
    const so = (sau) => {
      for (const [k, a] of truoc) {
        const b = sau.get(k);
        if (!b) { if (!lech.has(k)) lech.set(k, { mat: true }); continue; }
        const l = lech.get(k) ?? { dx: 0, dy: 0, dw: 0, chu: new Set() };
        if (l.mat) continue;
        const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y), dw = Math.abs(b.w - a.w);
        l.dx = Math.max(l.dx, dx); l.dy = Math.max(l.dy, dy); l.dw = Math.max(l.dw, dw);
        if (l.chu.size < 6) l.chu.add(b.chu);
        if (!l.vd && (dx > NGUONG || dy > NGUONG || dw > NGUONG)) {
          l.vd = { truoc: { x: tron(a.x), y: tron(a.y), w: tron(a.w), chu: a.chu }, sau: { x: tron(b.x), y: tron(b.y), w: tron(b.w), chu: b.chu } };
        }
        lech.set(k, l);
      }
      doPhu();
    };
    await thaoTac(async () => { await khung(); so(chup()); });
    await khung();
    so(chup());
    const vuot = [];
    for (const [k, l] of lech) {
      if (l.mat) { vuot.push({ phanTu: k, mat: true }); continue; }
      if (l.dx > NGUONG || l.dy > NGUONG || l.dw > NGUONG) {
        vuot.push({ phanTu: k, dx: tron(l.dx), dy: tron(l.dy), dw: tron(l.dw), chu: [...l.chu], vd: l.vd });
      }
    }
    const lsNhom = ls.slice(lsTruoc);
    nhom.push({
      ten, soPhanTu: truoc.size, vuot1px: vuot,
      layoutShift: +lsNhom.reduce((s, e) => s + e.value, 0).toFixed(4), soLayoutShift: lsNhom.length,
    });
  }

  // ---- Chọn dụng cụ ----
  const nutDc = (ma) => gia?.querySelector(`button[data-ma="${ma}"]`);
  const dangCam = () => gia?.querySelector('button[data-ma][aria-pressed="true"]')?.dataset.ma ?? null;
  if (dc && dangCam() !== dc) { nutDc(dc)?.click(); await cho(500); }
  await khung();
  const dcDo = dangCam();

  // ---- Kéo mọi thanh min → max từng nấc ----
  const thanh = [...(bang()?.querySelectorAll('input[type=range]') ?? [])];
  for (const o of thanh) {
    const sel = o.id ? '#' + o.id : null;
    const lay = () => (sel && document.querySelector(sel)) || o;
    const min = +o.min || 0, max = +o.max || 100;
    const step = o.step === 'any' ? (max - min) / 100 : (+o.step || 1);
    const soNac = Math.max(1, Math.min(BUOC_TOI_DA, Math.round((max - min) / step)));
    const v0 = o.value;
    const dat = (v) => { const x = lay(); x.value = String(v); x.dispatchEvent(new Event('input', { bubbles: true })); };
    await ghi(`keo ${sel ?? moTa(o)}`, async (so) => {
      for (let i = 0; i <= soNac; i++) { dat(min + (max - min) * i / soNac); await so(); }
      dat(v0);
      await so();
    });
  }

  // ---- Bấm mọi nút trong bảng dụng cụ NUT_LAP lần ----
  const boQua = opt.boQua ?? '[data-tra-ve], .tk-roi';
  const nut = [...(bang()?.querySelectorAll('button') ?? [])]
    .filter((b) => !b.matches(boQua) && !b.hidden && b.getAttribute('aria-disabled') !== 'true');
  for (const b0 of nut) {
    const ma = moTa(b0), nhan = b0.getAttribute('aria-label'), ten = chu(b0) || nhan || ma;
    const tim = () => (b0.isConnected ? b0 : null)
      ?? (nhan ? bang()?.querySelector(`button[aria-label="${nhan}"]`) : null)
      ?? [...(bang()?.querySelectorAll('button') ?? [])].find((x) => moTa(x) === ma);
    await ghi(`bam ${ten}`, async (so) => {
      for (let i = 0; i < NUT_LAP; i++) {
        const b = tim();
        if (!b) break;
        b.click();
        await cho(150);
        await so();
      }
      const roi = document.querySelector('.tk:not([hidden]) .tk-roi'); // rời thị kính nếu nút vừa mở
      if (roi) { roi.click(); await cho(150); await so(); }
    });
  }

  // ---- Đổi qua các dụng cụ trên giá: nút đầu tiên phải đứng yên ----
  let doiDc = null;
  if (opt.doiDungCu && gia) {
    const cacMa = [...gia.querySelectorAll('button[data-ma]')].map((b) => b.dataset.ma).slice(0, opt.soDungCu ?? 6);
    const dau = () => { const r = gia.querySelector('button[data-ma]').getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width }; };
    const r0 = dau();
    const lechDau = { dx: 0, dy: 0, dw: 0 };
    const tung = [];
    giaiDoan = 'doi-dung-cu';
    const lsTruoc = ls.length;
    for (const ma of [...cacMa, dcDo].filter(Boolean)) {
      if (dangCam() !== ma) nutDc(ma)?.click();
      await cho(500); await khung();
      const r = dau();
      tung.push({ ma, dy: tron(r.y - r0.y), dx: tron(r.x - r0.x), sw: document.documentElement.scrollWidth });
      lechDau.dx = Math.max(lechDau.dx, Math.abs(r.x - r0.x));
      lechDau.dy = Math.max(lechDau.dy, Math.abs(r.y - r0.y));
      lechDau.dw = Math.max(lechDau.dw, Math.abs(r.w - r0.w));
      doPhu();
    }
    const l = ls.slice(lsTruoc);
    doiDc = {
      nutDau: { dx: tron(lechDau.dx), dy: tron(lechDau.dy), dw: tron(lechDau.dw) }, tung,
      layoutShift: +l.reduce((s, e) => s + e.value, 0).toFixed(4),
    };
  }

  // ---- Vùng bấm < 44px trong bàn (giá + bảng dụng cụ + thanh trên cùng của bàn) ----
  const nho = [];
  const vung = gia?.closest('[data-ban], .bt, .ban-tham-dinh') ?? gia?.parentElement?.parentElement ?? document.body;
  for (const el of vung.querySelectorAll('button, input, select, a[href], [role=button], [role=slider]')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (r.width < 44 || r.height < 44) nho.push({ phanTu: moTa(el), chu: chu(el) || el.getAttribute('aria-label'), w: tron(r.width), h: tron(r.height) });
  }

  await cho(200);
  po?.disconnect();
  doPhu();
  return {
    url: location.pathname + location.search,
    khung: `${innerWidth}×${innerHeight}`,
    dpr: devicePixelRatio,
    anNen: document.hidden,
    rafLo, // số lần rAF không chạy kịp (trang không vẽ)
    dungCu: dcDo,
    innerWidth,
    scrollWidthMax: swMax,
    thiKinhMin: Number.isFinite(tkMin) ? tron(tkMin) : null,
    layoutShiftTong: +ls.reduce((s, e) => s + e.value, 0).toFixed(4),
    nhom,
    doiDungCu: doiDc,
    vungBamNho: nho,
    layoutShiftChiTiet: ls.slice(0, 20),
  };
};
// Chạy nền, lưu kết quả vào window.DO_GIAT_KQ; chờ tối đa 40 s (giới hạn của javascript_tool).
// Chạy lại với tuỳ chọn khác: window.doGiat({ dc: 'kinh-lup' }).then((r) => (window.DO_GIAT_KQ = r)).
window.DO_GIAT_KQ = null;
window.DO_GIAT_P = window.doGiat(window.DO_GIAT_OPT ?? {}).then((r) => (window.DO_GIAT_KQ = r), (e) => (window.DO_GIAT_KQ = { loi: String(e) }));
await Promise.race([window.DO_GIAT_P, new Promise((r) => setTimeout(() => r({ dangChay: true, xem: 'window.DO_GIAT_KQ' }), 40000))]);

