// A10 (đợt hiệu ứng 3D): bộ đo chạy TRONG TRANG /phong-kiem-dinh/ (dán vào DevTools hoặc javascript_tool của
// Browser pane). Không sửa code game: chỉ bọc requestAnimationFrame và các lệnh vẽ của context WebGL đang có.
// JS thường (không TypeScript, không import) để dán thẳng. Chạy lại nhiều lần không sao (idempotent).
//
// API (window.__do3d):
//   batDau()            gắn móc; gọi NGAY sau khi trang mở xong bàn (chữ "Đang dọn bàn" đã ẩn).
//   danhDau(ten)        mở đoạn đo mới (vd. 'mo-kinh-lup' trước khi bấm dụng cụ). ketQua() tính theo từng đoạn.
//   ketQua()            { doan: [{ ten, khung: {n, trungVi, p95, max, tren50}, ve: {khung, drawToiDa, drawTb, tamGiacToiDa},
//                          loaf: [ms…], programMoi, heap }], tong }
//   dungYen(ms = 5000)  Promise: không chạm gì trong ms; trả { khungVe, programMoi, heapDau, heapCuoi } (tiêu chí "Đứng yên").
//   chup(o)             Promise: đọc điểm ảnh NGAY sau khung game vẽ kế tiếp. o = { vung: [{ ten, x, y, w, h }] (tỉ lệ 0–1
//                       của canvas; mặc định 'tam' = hình tròn giữa r 0,06 và 'quanh' = vành 0,10–0,18), mauSac: '#hex' (so ΔE
//                       màu tâm), anh: true (kèm dataURL 256 px), luoi: [{ ten, x, y, w, h, nx, ny }] (v7: lưới nx × ny ô
//                       trên khung ôm viên đá, mỗi ô độ chói tuyến tính, sắc độ (độ, null khi gần xám), độ bão hoà) }.
//                       Trả { vung: { ten: { choi, mau, hex, deltaE? } }, luoi?: { ten: { nx, ny, cw, ch, choi[], sac[], bao[] } },
//                       w, h, anh? }. cw, ch: cỡ ô theo điểm ảnh canvas (để đo bề rộng theo cùng một thước).
//   soSanh(a, b, ten)   tỉ số độ chói vùng `ten` của hai lần chụp (a/b) và ΔE2000 màu trung bình.
//   deltaE(hexA, hexB)  ΔE2000 (cùng công thức scripts/game/do-3d/mau.mts).
//   hieuNang()          bản chụp globalThis.__hieuNang3d (HUD của A5, cần ?debug=hieu-nang): gpuMs, rtKhung, programs…
// Mỗi khung có vẽ, nếu có __hieuNang3d thì ghi thêm GPU ms và số RT của khung: ketQua() trả hn: { gpuTrungVi, gpuP95,
// rtToiDa, programs } cho tiêu chí "Ngân sách" (Vừa ≤ 1 RT ngoài RT dụng cụ) và GPU ms từng dụng cụ (3.4–3.6).
// Đếm draw call, tam giác: tự đếm bằng móc gl.draw*, không cần HUD; ?debug=hieu-nang vẫn nên bật để có log renderer.info.
// v7 3D-6: programMoi chỉ đếm linkProgram NGOÀI lúc biên dịch trước (cờ chung globalThis.__chuanBi3d của
// src/3d/hieu-nang.ts trongChuanBi), cùng mốc với "mới sau chuẩn bị" của HUD; linkProgram lúc chuẩn bị đếm riêng ở
// programChuanBi (phần nền của chuanBiCanh chạy cả khi đang đo). LoAF: chỉ ghi khi trang đang hiện và blockingDuration
// > 50 ms (longtask: duration), giá trị ghi là thời gian chặn. ketQua().hn là bản chụp HUD lúc gọi (chuẩn bị, tới khung
// đầu, khung chặn > 100 ms lúc chuẩn bị); mỗi đoạn có hnMoi = số "mới sau chuẩn bị" của HUD tăng trong đoạn.
(() => {
  if (window.__do3d?.daGan) return;
  const canvasGame = () => {
    const ds = [...document.querySelectorAll('[data-canh] canvas, canvas')];
    return ds.sort((a, b) => b.width * b.height - a.width * a.height)[0] ?? null;
  };

  // ---------- màu ----------
  const tt = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const lab = ([r, g, b]) => {
    const R = tt(r), G = tt(g), B = tt(b);
    const X = (0.4124564 * R + 0.3575761 * G + 0.1804375 * B) / 0.95047;
    const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
    const Z = (0.0193339 * R + 0.119192 * G + 0.9503041 * B) / 1.08883;
    const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
    return { L: 116 * f(Y) - 16, a: 500 * (f(X) - f(Y)), b: 200 * (f(Y) - f(Z)) };
  };
  const de2000 = (x, y) => {
    const rad = Math.PI / 180;
    const C1 = Math.hypot(x.a, x.b), C2 = Math.hypot(y.a, y.b), Cm = (C1 + C2) / 2;
    const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
    const a1 = (1 + G) * x.a, a2 = (1 + G) * y.a;
    const C1p = Math.hypot(a1, x.b), C2p = Math.hypot(a2, y.b);
    const goc = (b, a) => (a === 0 && b === 0 ? 0 : ((Math.atan2(b, a) / rad) + 360) % 360);
    const h1 = goc(x.b, a1), h2 = goc(y.b, a2);
    let dh = 0;
    if (C1p * C2p !== 0) { dh = h2 - h1; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
    const dL = y.L - x.L, dC = C2p - C1p, dH = 2 * Math.sqrt(C1p * C2p) * Math.sin((dh / 2) * rad);
    const Lm = (x.L + y.L) / 2, Cmp = (C1p + C2p) / 2;
    let hm = h1 + h2;
    if (C1p * C2p !== 0) hm = Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
    const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
    const RC = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
    const SL = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T;
    const RT = -Math.sin(2 * 30 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad) * RC;
    return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * (dC / SC) * (dH / SH));
  };
  const hexRgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
  const rgbHex = (c) => '#' + c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255).toString(16).padStart(2, '0')).join('');
  const deltaE = (a, b) => de2000(lab(hexRgb(a)), lab(hexRgb(b)));

  // ---------- trạng thái ----------
  const S = {
    daGan: true, doan: [], khungVeTrongTask: 0, drawKhung: 0, tamGiacKhung: 0, programMoi: 0, choChup: [],
    canvas: null, gl: null,
  };
  const doanMoi = (ten) => {
    const h = window.__hieuNang3d ?? globalThis.__hieuNang3d;
    const d = {
      ten, batDau: performance.now(), dt: [], ve: [], hn: [], loaf: [], programMoi: 0, programChuanBi: 0,
      hnMoiDau: h?.programsMoi ? h.programsMoi.length : null, hnMoc: h?.mocLuc ?? null,
      heapDau: performance.memory?.usedJSHeapSize ?? null,
    };
    S.doan.push(d);
    return d;
  };
  const hienTai = () => S.doan[S.doan.length - 1] ?? doanMoi('dau');

  function ganGl() {
    const c = canvasGame();
    if (!c || c === S.canvas) return !!S.gl;
    const gl = c.getContext('webgl2') ?? c.getContext('webgl');
    if (!gl) return false;
    S.canvas = c; S.gl = gl;
    for (const ten of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) {
      const goc = gl[ten];
      if (typeof goc !== 'function') continue;
      gl[ten] = function (...a) {
        S.drawKhung++;
        // drawElements(mode, count, …) / drawArrays(mode, first, count)
        const dem = ten.startsWith('drawArrays') ? a[2] : ten === 'drawRangeElements' ? a[3] : a[1];
        const inst = ten.endsWith('Instanced') ? a[a.length - 1] : 1;
        if (a[0] === gl.TRIANGLES) S.tamGiacKhung += (dem / 3) * inst;
        return goc.apply(this, a);
      };
    }
    const link = gl.linkProgram;
    gl.linkProgram = function (p) {
      if ((globalThis.__chuanBi3d ?? 0) > 0) hienTai().programChuanBi++;
      else { S.programMoi++; hienTai().programMoi++; }
      return link.call(this, p);
    };
    return true;
  }

  // ---------- móc rAF: sau MỖI callback của game, nếu khung vừa có lệnh vẽ thì ghi số và chụp (trước khi trình duyệt
  // ghép hình nên preserveDrawingBuffer: false vẫn đọc được) ----------
  const rafGoc = window.requestAnimationFrame.bind(window);
  let tTruoc = 0;
  window.requestAnimationFrame = (cb) => rafGoc((t) => {
    cb(t);
    if (S.drawKhung > 0) ketThucCallback(t);
  });
  function ketThucCallback(t) {
    if (S.drawKhung === 0) return;
    const d = hienTai();
    if (tTruoc) d.dt.push(t - tTruoc);
    tTruoc = t;
    d.ve.push([S.drawKhung, Math.round(S.tamGiacKhung)]);
    const hn = window.__hieuNang3d ?? globalThis.__hieuNang3d;
    if (hn) d.hn.push([hn.gpuMs, hn.rtKhung, hn.programs]);
    S.drawKhung = 0; S.tamGiacKhung = 0;
    if (S.choChup.length) {
      const ds = S.choChup.splice(0);
      for (const x of ds) { try { x.xong(docDiemAnh(x.o)); } catch (e) { x.loi(e); } }
    }
  }
  // Khung không vẽ (đứng yên) thì không có callback có lệnh vẽ: tTruoc reset sau 200 ms rảnh để khoảng nghỉ không bị tính là khung dài.
  setInterval(() => { if (tTruoc && performance.now() - tTruoc > 200) tTruoc = 0; }, 100)?.unref?.(); // unref: chỉ cho test node

  try {
    new PerformanceObserver((l) => {
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      for (const e of l.getEntries()) {
        const chan = e.blockingDuration ?? e.duration;
        if (chan > 50) hienTai().loaf.push(Math.round(chan));
      }
    })
      .observe({ type: 'long-animation-frame', buffered: false });
  } catch { /* trình duyệt không có LoAF */ }

  function docDiemAnh(o = {}) {
    const c = S.canvas;
    const W = c.width, H = c.height;
    const k = Math.min(1, 640 / Math.max(W, H));
    const w = Math.round(W * k), h = Math.round(H * k);
    const tam = document.createElement('canvas');
    tam.width = w; tam.height = h;
    const x2 = tam.getContext('2d', { willReadFrequently: true });
    x2.drawImage(c, 0, 0, w, h);
    const px = x2.getImageData(0, 0, w, h).data;
    const vung = o.vung ?? [
      { ten: 'tam', tron: true, x: 0.5, y: 0.5, r: 0.06 },
      { ten: 'quanh', tron: true, x: 0.5, y: 0.5, r: 0.18, rTrong: 0.1 },
    ];
    const kq = {};
    for (const v of vung) {
      let n = 0, sr = 0, sg = 0, sb = 0, sl = 0;
      const R = (v.r ?? 0) * Math.min(w, h), Rt = (v.rTrong ?? 0) * Math.min(w, h);
      const x0 = v.tron ? Math.floor(v.x * w - R) : Math.floor(v.x * w), y0 = v.tron ? Math.floor(v.y * h - R) : Math.floor(v.y * h);
      const x1 = v.tron ? Math.ceil(v.x * w + R) : Math.ceil((v.x + v.w) * w), y1 = v.tron ? Math.ceil(v.y * h + R) : Math.ceil((v.y + v.h) * h);
      for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
        if (v.tron) { const d = Math.hypot(x - v.x * w, y - v.y * h); if (d > R || d < Rt) continue; }
        const i = (y * w + x) * 4;
        const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
        sr += r; sg += g; sb += b; sl += 0.2126 * tt(r) + 0.7152 * tt(g) + 0.0722 * tt(b); n++;
      }
      const mau = n ? [sr / n, sg / n, sb / n] : [0, 0, 0];
      kq[v.ten] = { n, choi: n ? sl / n : 0, hex: rgbHex(mau) };
      if (o.mauSac && n) kq[v.ten].deltaE = +deltaE(rgbHex(mau), o.mauSac).toFixed(2);
    }
    const ra = { w: W, h: H, vung: kq, luc: Math.round(performance.now()) };
    if (o.luoi) {
      ra.luoi = {};
      for (const v of o.luoi) {
        const nx = Math.max(1, Math.round(v.nx ?? 32)), ny = Math.max(1, Math.round(v.ny ?? 32));
        const choi = [], sac = [], bao = [];
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const x0 = Math.floor((v.x + (v.w * i) / nx) * w), x1 = Math.max(x0 + 1, Math.floor((v.x + (v.w * (i + 1)) / nx) * w));
          const y0 = Math.floor((v.y + (v.h * j) / ny) * h), y1 = Math.max(y0 + 1, Math.floor((v.y + (v.h * (j + 1)) / ny) * h));
          let n = 0, sr = 0, sg = 0, sb = 0, sl = 0;
          for (let y = Math.max(0, y0); y < Math.min(h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(w, x1); x++) {
            const k = (y * w + x) * 4;
            const r = px[k] / 255, g = px[k + 1] / 255, b = px[k + 2] / 255;
            sr += r; sg += g; sb += b; sl += 0.2126 * tt(r) + 0.7152 * tt(g) + 0.0722 * tt(b); n++;
          }
          const [r, g, b] = n ? [sr / n, sg / n, sb / n] : [0, 0, 0];
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
          let hue = null;
          if (c > 0.04) {
            hue = mx === r ? ((g - b) / c) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4;
            hue = Math.round(((hue * 60) + 360) % 360);
          }
          choi.push(n ? +(sl / n).toFixed(4) : 0); sac.push(hue); bao.push(+(mx > 0 ? c / mx : 0).toFixed(3));
        }
        ra.luoi[v.ten] = { nx, ny, cw: +((v.w * W) / nx).toFixed(2), ch: +((v.h * H) / ny).toFixed(2), choi, sac, bao };
      }
    }
    if (o.anh) {
      const n = document.createElement('canvas');
      const kk = 256 / Math.max(w, h);
      n.width = Math.round(w * kk); n.height = Math.round(h * kk);
      n.getContext('2d').drawImage(tam, 0, 0, n.width, n.height);
      ra.anh = n.toDataURL('image/webp', 0.8);
    }
    return ra;
  }

  const phanVi = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
  const tomTat = (d) => ({
    ten: d.ten,
    khung: { n: d.dt.length, trungVi: phanVi(d.dt, 0.5), p95: phanVi(d.dt, 0.95), max: d.dt.length ? Math.max(...d.dt) : null, tren50: d.dt.filter((x) => x > 50).length },
    ve: {
      khung: d.ve.length,
      drawToiDa: d.ve.length ? Math.max(...d.ve.map((x) => x[0])) : 0,
      drawTb: d.ve.length ? +(d.ve.reduce((s, x) => s + x[0], 0) / d.ve.length).toFixed(1) : 0,
      tamGiacToiDa: d.ve.length ? Math.max(...d.ve.map((x) => x[1])) : 0,
    },
    hn: d.hn.length ? {
      gpuTrungVi: phanVi(d.hn.map((x) => x[0]).filter((x) => x != null), 0.5),
      gpuP95: phanVi(d.hn.map((x) => x[0]).filter((x) => x != null), 0.95),
      rtToiDa: Math.max(...d.hn.map((x) => x[1] ?? 0)),
      programs: d.hn[d.hn.length - 1][2],
    } : null,
    loaf: d.loaf, programMoi: d.programMoi, programChuanBi: d.programChuanBi,
    hnMoi: (() => {
      const h = window.__hieuNang3d ?? globalThis.__hieuNang3d;
      // HUD đếm lại từ mốc mới (mẫu mới): đoạn vắt qua hai mốc thì không so được.
      if (!h?.programsMoi || d.hnMoiDau == null || (h.mocLuc ?? null) !== d.hnMoc) return null;
      return h.programsMoi.length - d.hnMoiDau;
    })(),
    heap: d.heapDau != null ? { dau: d.heapDau, cuoi: performance.memory?.usedJSHeapSize } : null,
    giay: +((performance.now() - d.batDau) / 1000).toFixed(1),
  });

  window.__do3d = {
    daGan: true,
    batDau() { const ok = ganGl(); if (!S.doan.length) doanMoi('dau'); return ok ? 'đã gắn' : 'chưa thấy canvas WebGL (bàn chưa mở?)'; },
    danhDau(ten) { ganGl(); doanMoi(ten); return ten; },
    ketQua() {
      const h = window.__hieuNang3d ?? globalThis.__hieuNang3d;
      const hn = h ? {
        msChuanBi: h.msChuanBi ?? null, msChuanBiNen: h.msChuanBiNen ?? null, msToiKhungDau: h.msToiKhungDau ?? null,
        khungDaiChuanBi: h.khungDaiChuanBi ?? null, programsMoi: h.programsMoi ? h.programsMoi.length : null, bac: h.bac,
      } : null;
      return { doan: S.doan.map(tomTat), canvas: S.canvas ? [S.canvas.width, S.canvas.height] : null, dpr: devicePixelRatio, url: location.search, khung: [innerWidth, innerHeight], hn };
    },
    dungYen(ms = 5000) {
      ganGl();
      const d = doanMoi('dung-yen');
      return new Promise((xong) => setTimeout(() => xong({ ...tomTat(d), khungVe: d.ve.length, dat: d.ve.length === 0 && d.programMoi === 0 }), ms));
    },
    chup(o = {}) {
      if (!ganGl()) return Promise.reject(new Error('không thấy canvas WebGL'));
      return new Promise((xong, loi) => {
        S.choChup.push({ o, xong, loi });
        // Bàn đứng yên thì không vẽ: rê chuột nhẹ trên canvas để game vẽ lại một khung (không đổi trạng thái).
        setTimeout(() => {
          if (!S.choChup.length) return;
          const r = S.canvas.getBoundingClientRect();
          S.canvas.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 2, clientY: r.top + 2, bubbles: true, pointerType: 'mouse' }));
        }, 150);
        setTimeout(() => { const i = S.choChup.findIndex((x) => x.o === o); if (i >= 0) { S.choChup.splice(i, 1); loi(new Error('không có khung nào được vẽ trong 2 s')); } }, 2000);
      });
    },
    soSanh(a, b, ten = 'tam') {
      const x = a.vung[ten], y = b.vung[ten];
      return { tiSoChoi: y.choi > 0 ? +(x.choi / y.choi).toFixed(3) : null, deltaE: +deltaE(x.hex, y.hex).toFixed(2) };
    },
    deltaE,
    hieuNang() { const h = window.__hieuNang3d ?? globalThis.__hieuNang3d; return h ? { ...h } : null; },
  };
})();
