// Xem trước 3D của Kho đá (Kho.astro, trang chủ và /da/). V15, vai P6: dựng trên nền vẽ chung src/3d/nen
// (vòng vẽ theo yêu cầu, môi trường studio, đèn Kho) và viên đá chung src/3d/da (khối giác như bàn thẩm định,
// vật liệu khúc xạ theo chiết suất, tán sắc chỉ khi bài có số). Module này chỉ được import động khi người đọc
// chọn ô đá đầu tiên, nên three.js không nằm trong lần tải trang đầu.
//
// Sân khấu: nền tối có quầng màu đá vẽ trên canvas (scene.background dạng ảnh), để phần khúc xạ của viên đá
// nhìn xuyên thấy quầng sáng thay vì nền xám trống. Bóng tiếp xúc nướng sẵn dưới đá. Không composer, không
// shadow map: tối đa khoảng 5 lượt vẽ.
//
// Chuyển động: xoay chậm khi để yên (tối đa 30 khung/giây, chỉ khi khung đang trong màn và đang bật), kéo ngang để
// xoay có quán tính, chuột kéo dọc để nghiêng (giới hạn). Màn cảm ứng: touch-action pan-y, kéo dọc vẫn cuộn trang.
// Giảm chuyển động: không tự xoay, không quán tính, đứng yên hẳn (0 khung khi không chạm).
import * as THREE from 'three';
import { LOP, hatGiong, type Bac, type PhanCanh } from '../hop-dong';
import { taoNguCanh } from '../nen/renderer';
import { chonBac } from '../nen/kha-nang';
import { taoMoiTruong } from '../nen/moi-truong';
import { taoDenKho } from '../nen/den';
import { bongDaTrong } from '../nen/bong-nuong';
import { khoiDa, type KhoiDaCum } from '../da/hinh';
import { taoVatLieuDaMe, type VatLieuDaMe } from '../da/da-me';
import { taoVatLieuDa, type DoiMau3D, type ThongSoDaBT, type VatLieuDaV14 } from '../da/vat-lieu-da';
import { chuanBiCanh } from '../hieu-nang';

/**
 * tho: hiện dạng đá thô (dangTho theo src/3d/da/dang-tho.ts) thay cho hình đã mài. Kiểu `tinh-the` dùng dangTho để dựng
 * cụm tinh thể trên đá mẹ (v4 3D-Đ11). banTrong: bài ghi "bán trong … đục" (DaGame.banTrong): cabochon mép sáng, tâm đậm.
 * anhLabrador (v5 3D-Đ12): bài ghi ánh labrador (bang-kiem-dinh.ts anhLabradorTuBai), kiểu 'anh-trang' vẽ mảng loé.
 * doiMau (v5 3D-Đ13): hai màu bài ghi dưới đèn ngày / đèn vàng (bang-kiem-dinh.ts doiMauTuBai, lấy `ngay`, `vang`).
 */
export type DaXemTruoc = {
  mau: string; kieu: string; ior: number | null; tanSac: number | null; tho?: boolean; dangTho?: string; banTrong?: boolean;
  anhLabrador?: boolean; doiMau?: DoiMau3D | null;
};

/** Nguồn sáng của Kho (v5 3D-Đ13): 'ngay' 6500 K, 'vang' 2800 K. */
export type NguonSang = 'ngay' | 'vang';

export type XemTruoc = {
  /** Đổi viên đá. Nguồn sáng về đèn ngày. */
  hien(t: DaXemTruoc): void;
  /**
   * v5 3D-Đ13: đổi nguồn sáng (đèn ngày / đèn vàng) cho đá có doiMau: màu đá trộn giữa hai màu bài ghi, đèn Kho đổi
   * 6500 K ↔ 2800 K. Gọi trong lúc đá đang biên dịch thì áp khi đá hiện. Trả true nếu viên đá vừa chọn có doiMau
   * (không có thì không đổi gì: nút không nên hiện).
   */
  datNguonSang(n: NguonSang): boolean;
  chay(bat: boolean): void;
  huy(): void;
};

const NEN_TOI = '#13212a'; // --muc: cùng màu nền tối của khung .san trong Kho.astro
const TOC_XOAY = 0.4; // rad/giây khi để yên
const GIAM_CHAN = 3.2; // quán tính tắt dần theo e^(-k·t)
const NGHIENG_MIN = -0.35, NGHIENG_MAX = 0.7;
/**
 * Phơi sáng riêng cho xem trước (chỉ Kho): đá sẫm (almandine, sapphire, ruby, alexandrite) có thân màu nằm ở hấp thụ
 * Beer–Lambert của khúc xạ giả, quãng tia qua nhiều mặt giác nên thân gần đen trên sân khấu tối. Nâng phơi sáng theo
 * độ chói (tuyến tính) của màu nhận diện: Y = Y_SANG thì giữ 1, sẫm hơn thì tăng theo luỹ thừa PS_MU, trần PS_MAX.
 * Nền canvas sRGB không qua tone mapping nên không đổi; Neutral tone mapping nén phần loé giác.
 */
const Y_SANG = 0.35, PS_MU = 0.3, PS_MAX = 1.6;
const DEBUG = typeof location !== 'undefined' && new URLSearchParams(location.search).get('debug') === 'hieu-nang';

/** Kho dùng bậc Vừa trên máy bàn (không khúc xạ BVH), Thấp trên máy yếu. */
function bacKho(): Bac {
  try {
    return chonBac() === 'thap' ? 'thap' : 'vua';
  } catch {
    return 'vua';
  }
}

function phoiSang(mau: string): number {
  const c = new THREE.Color(mau); // tuyến tính
  const y = Math.max(1e-3, 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b);
  return Math.min(PS_MAX, Math.max(1, (Y_SANG / y) ** PS_MU));
}

/** Nền sân khấu: tối, quầng màu đá ở giữa hơi thấp (chỗ đèn rọi xuống), thêm nhiễu 1/255 chống dải màu. */
function veNen(g: CanvasRenderingContext2D, mau: string) {
  const c = g.canvas, w = c.width, h = c.height;
  const toi = new THREE.Color(NEN_TOI);
  const da = new THREE.Color(mau);
  const giua = toi.clone().lerp(da, 0.5).lerp(new THREE.Color('#ffffff'), 0.06);
  const vua = toi.clone().lerp(da, 0.22);
  g.fillStyle = NEN_TOI;
  g.fillRect(0, 0, w, h);
  const qr = g.createRadialGradient(w * 0.5, h * 0.56, 0, w * 0.5, h * 0.56, w * 0.62);
  qr.addColorStop(0, `#${giua.getHexString()}`);
  qr.addColorStop(0.42, `#${vua.getHexString()}`);
  qr.addColorStop(1, NEN_TOI);
  g.fillStyle = qr;
  g.fillRect(0, 0, w, h);
  // Vệt đèn rọi từ trên xuống: hình thang rất nhạt.
  const vet = g.createLinearGradient(0, 0, 0, h * 0.7);
  vet.addColorStop(0, 'rgba(255,255,255,0.07)');
  vet.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = vet;
  g.beginPath();
  g.moveTo(w * 0.42, 0);
  g.lineTo(w * 0.58, 0);
  g.lineTo(w * 0.78, h * 0.7);
  g.lineTo(w * 0.22, h * 0.7);
  g.closePath();
  g.fill();
  const anh = g.getImageData(0, 0, w, h);
  const p = anh.data;
  let s = 12345;
  for (let i = 0; i < p.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const n = (s >>> 30) - 1.5; // −1,5 … 1,5: mảng Uint8Clamped làm tròn về −1, 0, 1, 2
    p[i] += n; p[i + 1] += n; p[i + 2] += n;
  }
  g.putImageData(anh, 0, 0);
}

/**
 * v8.5: mất context WebGL rồi được trả (webglcontextrestored) thì ngữ cảnh cũ không vẽ lại được (renderer.ts): huỷ sân
 * khấu cũ, dựng sân khấu mới trên cùng khung, hiện lại viên đá, nguồn sáng và trạng thái chạy cuối cùng. Trong lúc mất,
 * canvas trống nên icon 2D nằm dưới lộ ra.
 */
export function taoXemTruoc(khung: HTMLElement): XemTruoc {
  let daHuy = false;
  let daCuoi: DaXemTruoc | null = null;
  let nguonCuoi: NguonSang = 'ngay';
  let chayCuoi = true;
  const dung = (): XemTruoc => dungXemTruoc(khung, () => {
    if (daHuy) return;
    // Sau sự kiện, không dựng renderer mới ngay trong hàm nghe của canvas cũ.
    queueMicrotask(() => {
      if (daHuy) return;
      xt.huy();
      xt = dung();
      xt.chay(chayCuoi);
      if (daCuoi) {
        xt.hien(daCuoi);
        if (nguonCuoi !== 'ngay') xt.datNguonSang(nguonCuoi);
      }
    });
  });
  let xt = dung();
  return {
    hien(t) { daCuoi = t; nguonCuoi = 'ngay'; xt.hien(t); },
    datNguonSang(n) { nguonCuoi = n; return xt.datNguonSang(n); },
    chay(bat) { chayCuoi = bat; xt.chay(bat); },
    huy() { daHuy = true; xt.huy(); },
  };
}

function dungXemTruoc(khung: HTMLElement, khiPhucHoi: () => void): XemTruoc {
  const t0 = performance.now();
  const bac = bacKho();
  // tuDieuChinh: false — Kho không được tự hạ bậc (ghiBac ghi khoá 'ban3d-bac' của bàn thẩm định) hay đổi pixelRatio.
  const nc = taoNguCanh(khung, {
    bac, nen: null, bong: false, tuDieuChinh: false, may: { fov: 30, gan: 0.1, xa: 40 }, khiPhucHoi,
  });
  const { renderer, canh, may, canvas, giam } = nc;
  // Không có composer nên không có MSAA của render target: khung nhỏ (khoảng 16 × 13 rem) nên vẽ dày hơn màn
  // một chút để cạnh giác mịn (siêu lấy mẫu), vẫn rẻ.
  renderer.setPixelRatio(Math.min(2, Math.max(1, devicePixelRatio) * (bac === 'thap' ? 1 : 1.5)));
  may.position.set(0, 1.55, 5.4);
  may.lookAt(0, -0.05, 0);

  const moiTruong = taoMoiTruong(nc, 'kho');
  const den = taoDenKho(nc);

  const cvNen = document.createElement('canvas');
  cvNen.width = cvNen.height = 256;
  const gNen = cvNen.getContext('2d', { willReadFrequently: true })!;
  const texNen = new THREE.CanvasTexture(cvNen);
  texNen.colorSpace = THREE.SRGBColorSpace;
  canh.background = texNen;

  const nhom = new THREE.Group();
  canh.add(nhom);
  let vat: THREE.Mesh | null = null;
  let vl: VatLieuDaV14 | null = null;
  /** Nguồn sáng người đọc chọn (0 ngày, 1 vàng) và đá vừa chọn có đổi màu không (v5 3D-Đ13). */
  let nguonMuon = 0;
  let dmCho: DoiMau3D | null = null;
  let mauNen = '';
  let khoi: KhoiDaCum | null = null;
  /** Vật liệu đá mẹ của cụm tinh thể: dựng khi cần lần đầu, dùng lại cho mọi cụm. */
  let vlDaMe: VatLieuDaMe | null = null;
  let bong: THREE.Mesh | null = null;

  // ---- Xoay ----
  let rx = 0.12, ry = -0.6, vy = 0;
  let keo = false, x0 = 0, y0 = 0, tTruoc = 0;
  let dangChay = true;
  const apXoay = () => nhom.rotation.set(rx, ry, 0);
  apXoay();

  canvas.style.touchAction = 'pan-y';
  canvas.style.cursor = 'grab';
  const xuong = (e: PointerEvent) => {
    if (e.button !== 0) return;
    keo = true;
    vy = 0;
    x0 = e.clientX; y0 = e.clientY; tTruoc = e.timeStamp;
    try { canvas.setPointerCapture(e.pointerId); } catch { /* bỏ qua */ }
    canvas.style.cursor = 'grabbing';
  };
  const di = (e: PointerEvent) => {
    if (!keo) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    x0 = e.clientX; y0 = e.clientY;
    const d = dx * 0.011;
    ry += d;
    // Nghiêng chỉ với chuột/bút: trên màn cảm ứng kéo dọc là cuộn trang.
    if (e.pointerType !== 'touch') rx = Math.max(NGHIENG_MIN, Math.min(NGHIENG_MAX, rx + dy * 0.008));
    const dt = Math.max(8, e.timeStamp - tTruoc) / 1000;
    tTruoc = e.timeStamp;
    vy = vy * 0.6 + (d / dt) * 0.4;
    apXoay();
    nc.yeuCauVe();
  };
  const buong = (huy: boolean) => {
    if (!keo) return;
    keo = false;
    canvas.style.cursor = 'grab';
    // Đứng tay quá 80 ms trước khi buông thì không văng; giảm chuyển động thì không quán tính.
    if (huy || giam.matches || performance.now() - tTruoc > 80) vy = 0;
    vy = Math.max(-6, Math.min(6, vy));
    nc.yeuCauVe();
  };
  const len = () => buong(false);
  const huyKeo = () => buong(true);
  canvas.addEventListener('pointerdown', xuong);
  canvas.addEventListener('pointermove', di);
  canvas.addEventListener('pointerup', len);
  canvas.addEventListener('pointercancel', huyKeo); // trình duyệt nhận cuộn dọc
  canvas.addEventListener('lostpointercapture', len);
  const doiGiam = () => { if (giam.matches) vy = 0; nc.yeuCauVe(); };
  giam.addEventListener('change', doiGiam);

  const tuXoay = () => dangChay && !keo && !giam.matches && vy === 0 && vat !== null;

  const phanXoay: PhanCanh = {
    capNhat(dt) {
      if (keo || !vat) return false;
      if (vy !== 0) {
        ry += vy * dt;
        vy *= Math.exp(-GIAM_CHAN * dt);
        if (Math.abs(vy) < 0.05) vy = 0;
        apXoay();
        return vy !== 0;
      }
      if (tuXoay()) {
        ry += TOC_XOAY * dt;
        apXoay();
      }
      return false;
    },
    huy() { /* dọn ở huy() chung */ },
  };
  // Vật liệu đá có thể có phần động riêng (BVH, hiệu ứng): uỷ quyền cho vật liệu đang hiện.
  // v7 3D-2: hiện tượng quang học (mắt mèo, sao, opal, ánh trăng) theo hướng đèn rọi thật, tính lại mỗi khung.
  const tamDa = new THREE.Vector3();
  const huongDen = new THREE.Vector3();
  const phanDa: PhanCanh = {
    capNhat: (dt, t) => {
      if (vl && vat) vl.datHuongDen(den.huongChinh(vat.getWorldPosition(tamDa), huongDen));
      return vl?.capNhat?.(dt, t) ?? false;
    },
    huy() { /* dọn ở huy() chung */ },
  };

  let daVeDau = false;
  nc.datVe(() => {
    renderer.render(canh, may);
    if (vat && !daVeDau) {
      daVeDau = true;
      khung.dataset.ve = '1';
      if (DEBUG) console.info(`[kho 3D] ảnh đầu sau ${Math.round(performance.now() - t0)} ms (bậc ${bac})`);
    }
  }, [moiTruong, den, phanDa, phanXoay], { nghi: () => tuXoay() });

  // ---- Đổi viên đá ----
  let luot = 0;
  // Biên dịch shader nối đuôi nhau; huỷ vật liệu chỉ sau khi lượt biên dịch đang chạy xong,
  // nếu không three.js (checkMaterialsReady) đọc vật liệu đã huỷ khi đổi đá nhanh.
  let dangBienDich: Promise<unknown> = Promise.resolve();
  const sauBienDich = (fn: () => void) => { dangBienDich = dangBienDich.then(fn, fn); };
  const donVat = (m: THREE.Mesh | null, v: VatLieuDaV14 | null, k: KhoiDaCum | null) => {
    if (m) nhom.remove(m);
    sauBienDich(() => { v?.huy(); k?.hinh.dispose(); k?.daMe?.dispose(); });
  };

  /** Màu đá theo nguồn sáng hiện tại (đá có doiMau), hay màu nhận diện. */
  const mauTheoNguon = (mau: string, dm: DoiMau3D | null, k: number) =>
    dm ? `#${new THREE.Color(dm.ngay).lerp(new THREE.Color(dm.vang), k).getHexString()}` : mau;
  /** Nền, đèn, phơi sáng theo nguồn sáng (đá có doiMau); chỉ đổi màu và uniform. */
  const apNguon = (k: number, mau: string, dm: DoiMau3D | null, doiPhoiSang: boolean) => {
    const m = mauTheoNguon(mau, dm, k);
    if (m !== mauNen) {
      mauNen = m;
      veNen(gNen, m);
      texNen.needsUpdate = true;
    }
    den.datMau(m);
    den.datNguonSang(dm ? k : 0);
    if (doiPhoiSang) renderer.toneMappingExposure = phoiSang(m);
    nc.yeuCauVe();
  };

  async function hien(t: DaXemTruoc) {
    const so = ++luot;
    const dm = t.doiMau && t.doiMau.ngay && t.doiMau.vang ? { ngay: t.doiMau.ngay, vang: t.doiMau.vang } : null;
    dmCho = dm;
    nguonMuon = 0;
    apNguon(0, t.mau, dm, false);
    const ps = phoiSang(mauTheoNguon(t.mau, dm, 0));

    const ts: ThongSoDaBT = {
      mau: t.mau, kieu: t.kieu, tho: !!t.tho, ...((t.tho || t.kieu === 'tinh-the') && t.dangTho ? { dangTho: t.dangTho } : {}),
      ior: t.ior, tanSac: t.tanSac, ...(t.banTrong ? { banTrong: true } : {}),
      ...(t.anhLabrador ? { anhLabrador: true } : {}), ...(dm ? { doiMau: dm } : {}),
    };
    const k = khoiDa(ts, hatGiong(7), { cum: true });
    let v: VatLieuDaV14;
    try {
      v = await taoVatLieuDa(nc, ts, k);
    } catch {
      k.hinh.dispose();
      k.daMe?.dispose();
      return;
    }
    if (so !== luot || nc.daDung()) { v.huy(); k.hinh.dispose(); k.daMe?.dispose(); return; }
    const m = new THREE.Mesh(k.hinh, v.vatLieu);
    if (k.daMe) {
      // Cụm tinh thể (3D-Đ11): đá mẹ là con của mesh tinh thể (xoay, nghiêng cùng), một lần vẽ thêm.
      vlDaMe ??= taoVatLieuDaMe(bac);
      const me = new THREE.Mesh(k.daMe, vlDaMe.vatLieu);
      me.raycast = () => {};
      m.add(me);
    }
    m.position.y = (k.day - k.dinh) / 2; // tâm khối về gốc để xoay và nghiêng quanh giữa viên đá
    // Biên dịch shader trước khi hiện (đá cũ vẫn ở trên sân khấu trong lúc chờ), lần đầu bấm không giật.
    m.visible = false;
    nhom.add(m);
    const bienDich = dangBienDich.then(() => chuanBiCanh(renderer, canh, may)).catch(() => { /* vẽ thẳng */ });
    dangBienDich = bienDich;
    await bienDich;
    if (so !== luot || nc.daDung()) { donVat(m, v, k); return; }
    donVat(vat, vl, khoi);
    renderer.toneMappingExposure = ps; // cùng lúc đá mới hiện (đá cũ không đổi sáng trong lúc chờ biên dịch)
    m.visible = true;
    vat = m; vl = v; khoi = k;
    // Người đọc bấm đèn vàng trong lúc chờ biên dịch: áp ngay khi đá hiện.
    if (nguonMuon > 0 && v.datNguonSang(nguonMuon)) apNguon(nguonMuon, t.mau, dm, true);

    // Bóng tiếp xúc pha màu đá, nằm dưới đáy viên đá (không xoay theo đá).
    if (bong) { canh.remove(bong); bong.geometry.dispose(); (bong.material as THREE.Material).dispose(); }
    bong = bongDaTrong(nc, t.mau);
    const cao = k.dinh + k.day;
    bong.position.y = -cao / 2 - 0.22;
    bong.scale.setScalar(1.15);
    // Sau nắp độ sâu của đá: nửa bóng nằm sau đá (máy nhìn xuống) không hoà lên đáy đá trong suốt.
    bong.traverse((o) => { o.renderOrder = LOP.KINH; });
    canh.add(bong);

    ry = -0.6;
    vy = 0;
    apXoay();
    nc.yeuCauVe();
  }

  let mauHien = '';
  return {
    hien(t) { mauHien = t.mau; void hien(t); },
    datNguonSang(n) {
      if (!dmCho) return false;
      nguonMuon = n === 'vang' ? 1 : 0;
      // Đá đang hiện là đá vừa chọn (đã biên dịch xong): đổi ngay. Chưa thì hien() áp khi đá hiện.
      if (vl?.coDoiMau && vl.datNguonSang(nguonMuon)) apNguon(nguonMuon, mauHien, dmCho, true);
      return true;
    },
    chay(bat) {
      if (bat === dangChay) return;
      dangChay = bat;
      nc.yeuCauVe();
    },
    huy() {
      luot++;
      giam.removeEventListener('change', doiGiam);
      canvas.removeEventListener('pointerdown', xuong);
      canvas.removeEventListener('pointermove', di);
      canvas.removeEventListener('pointerup', len);
      canvas.removeEventListener('pointercancel', huyKeo);
      canvas.removeEventListener('lostpointercapture', len);
      donVat(vat, vl, khoi);
      vat = null; vl = null; khoi = null;
      const me = vlDaMe;
      vlDaMe = null;
      sauBienDich(() => me?.huy());
      if (bong) { bong.geometry.dispose(); (bong.material as THREE.Material).dispose(); bong = null; }
      canh.background = null;
      texNen.dispose();
      delete khung.dataset.ve;
      nc.huy(); // gọi huy() của môi trường và đèn
    },
  };
}
