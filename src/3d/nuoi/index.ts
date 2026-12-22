// Sân khấu 3D của Bàn nuôi tinh thể (src/pages/phong-kiem-dinh/nuoi-tinh-the.astro), nạp lười qua src/nuoi/nap-canh.ts.
// Dựng trên sân khấu Xưởng (src/3d/xuong/san-khau.ts taoSanKhau): renderer theo bậc Cao / Vừa / Thấp, vẽ theo yêu cầu,
// môi trường studio, đèn rọi Kho, hậu kỳ (bloom ở Cao), máy quay quỹ đạo kéo để xoay (cảm ứng: kéo dọc vẫn cuộn
// trang), dừng khi khuất màn hình. Thêm: bàn lab tối, kệ lọ chất (ke-lo.ts), bình chứa theo kiểu cảnh (binh.ts),
// tinh thể theo dạng (tinh-the.ts), một đèn nóng màu cam (luôn có, chỉ đổi cường độ: không biên dịch lại).
// Một sân khấu cho cả phiên: đổi môi trường thì doiKieu() chỉ thay bình chứa (giữ renderer, PMREM, kệ, tinh thể).
// Vòng vẽ: trang gọi capNhat mỗi khung khi đồng hồ chạy (mỗi capNhat xin vẽ một khung), nên không cần giữ vòng vẽ.
// Bóng: shadow map chỉ vẽ lại khi hình bóng đổi đáng kể (chuKyBong: vật đổ bóng đổi chỗ, cỡ, hiện/ẩn quá một nấc).
// Giảm chuyển động (s.tinh): không lửa lay, không hạt, không bọt.
// Khung `.nt-nhin` (role=img) giữ vai trò ảnh: khung sân khấu bỏ role/tabindex/nhãn, canvas aria-hidden (renderer.ts).
// Khung sân khấu trong suốt (opacity 0) tới khi khung đầu vẽ xong: svg 2D bên dưới vẫn thấy trong lúc biên dịch.
// Lỗi WebGL lúc dựng: ném lỗi (nap-canh.ts giữ 2D). Mất context: báo tc.khiMat; trang huỷ sân khấu và tự dựng lại 2D
// trên svg của nó (svg chỉ có một chủ là trang).
// Chạm lọ: nhận trên khung sân khấu (sân khấu bắt con trỏ vào khung khi kéo, nên pointerup tới khung). Chạm = ngón di
// dưới 6 px và nhấc đúng con trỏ đã ấn; không đụng việc xoay máy quay. Trúng nhiều hộp thì lấy lọ có tâm gần điểm chạm
// nhất trên màn hình. Canvas không nhận Tab: bàn phím dùng nút lọ DOM của trang.
import * as THREE from 'three';
import type { Bac, PhanCanh } from '../hop-dong';
import type { Canh, KieuCanh, TrangThaiCanh } from '../../nuoi/canh.ts';
import type { VaiGiaiDoan } from '../../nuoi/logic.ts';
import { taoSanKhau, type SanKhau } from '../xuong/san-khau';
import { chuanBiCanh } from '../hieu-nang';
import { taoTinhThe } from './tinh-the';
import { taoKeLo } from './ke-lo';
import { taoBinh, texQuang, type Binh, type KetBinh } from './binh';

const SO_VAI: Record<VaiGiaiDoan, number> = { 'chuan-bi': 0, 'bien-doi': 1, moc: 2, sau: 3 };
/** Giới hạn xoay ngang quanh góc ban đầu (rad), để luôn nhìn mặt trước bình. */
const NGANG_TOI_DA = 0.62;
/** Nấc lượng tử của chữ ký bóng (đơn vị thế giới, tỉ lệ): đổi dưới một nấc thì giữ shadow map cũ. */
const NAC_BONG = 1 / 40;

export type TuyChonNuoi = {
  /** Bên gọi bỏ lượt dựng này (đổi ý, rời trang): dừng ngay, không gắn canvas, trả null. */
  signal?: AbortSignal;
  /** Mất WebGL context (lúc dựng hay sau khi đã trả Canh). Bên gọi huỷ sân khấu và dùng 2D. */
  khiMat?(): void;
  /** Trạng thái trang hiện giờ (nơi đang mở và trạng thái cảnh): sân khấu áp nó trước khi hiện, để không lộ cảnh trống. */
  layTrangThai?(): { kieu: KieuCanh; s: TrangThaiCanh } | null;
  /** Người dùng chạm một lọ trên kệ 3D (mã chất); `diem`: toạ độ client chỗ chạm (đặt nhãn nổi). */
  khiBamLo?(ma: string, diem?: { x: number; y: number }): void;
};

/** Ngón (hay chuột) di quá ngần này (px) thì là kéo xoay, không phải chạm. */
const NGUONG_CHAM = 6;

/**
 * Dọn mọi geometry, vật liệu, texture gắn trên vật liệu trong một nhóm (mỗi thứ một lần). `giu`: texture dùng chung,
 * không dọn. Bỏ qua geometry của THREE.Sprite (three.js dùng chung một geometry cho mọi sprite).
 */
function donNhom(goc: THREE.Object3D, giu?: ReadonlySet<THREE.Texture>) {
  const hinh = new Set<THREE.BufferGeometry>();
  const vl = new Set<THREE.Material>();
  goc.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !(o as THREE.Sprite).isSprite) hinh.add(m.geometry);
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => vl.add(x));
    else if (mat) vl.add(mat);
    if ((o as THREE.Light).isLight) (o as THREE.Light).dispose();
    // InstancedMesh giữ buffer instanceMatrix trên GPU: chỉ xoá khi chính mesh phát dispose.
    if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
  });
  const tex = new Set<THREE.Texture>();
  for (const m of vl) {
    for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture && !giu?.has(v as THREE.Texture)) tex.add(v as THREE.Texture);
  }
  goc.removeFromParent();
  hinh.forEach((g) => g.dispose());
  vl.forEach((m) => m.dispose());
  tex.forEach((t) => t.dispose());
}

/**
 * Chữ ký hình bóng: mọi vật đang hiện có đổ bóng (và nhóm chứa chúng) theo vị trí, cỡ, góc quay đứng, geometry,
 * lượng tử theo NAC_BONG. Nhóm ẩn thì cả nhánh không vào chữ ký (traverseVisible), nên hiện/ẩn cũng đổi chữ ký.
 */
function chuKyBong(goc: THREE.Object3D): number {
  let h = 17;
  const q = (x: number) => Math.round(x / NAC_BONG);
  const tron = (x: number) => { h = (Math.imul(h, 31) + x) | 0; };
  goc.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    const laNhom = (o as THREE.Group).isGroup === true;
    if (!laNhom && !(m.isMesh && o.castShadow)) return;
    tron(o.id);
    tron(q(o.position.x)); tron(q(o.position.y)); tron(q(o.position.z));
    tron(q(o.scale.x)); tron(q(o.scale.y)); tron(q(o.scale.z));
    tron(q(o.rotation.y));
    if (m.isMesh) tron(m.geometry.id);
  });
  return h;
}

export async function taoSanKhauNuoi(khung: HTMLElement, kieu: KieuCanh, tc: TuyChonNuoi = {}): Promise<Canh | null> {
  const { signal } = tc;
  if (signal?.aborted) return null;
  // Khung sân khấu phủ lên svg 2D (trang ẩn svg khi khung đầu vẽ xong): cần khung định vị.
  let datViTri = false;
  if (getComputedStyle(khung).position === 'static') {
    khung.style.position = 'relative';
    datViTri = true;
  }

  let san: SanKhau | null = null;
  let goc: THREE.Group | null = null;
  let tq: THREE.Texture | null = null;
  let daHuy = false;
  let daMat = false;
  let cuoi: TrangThaiCanh | null = null;
  /** Lượt chờ khung đầu: gọi để kết thúc (đã vẽ, bỏ, mất context, huỷ). */
  let xongCho: (() => void) | null = null;
  let daVeKhungDau = false;
  const ketThucCho = () => { const f = xongCho; xongCho = null; f?.(); };
  const khiBo = () => ketThucCho();
  signal?.addEventListener('abort', khiBo, { once: true });

  const traViTri = () => {
    signal?.removeEventListener('abort', khiBo);
    if (!datViTri) return;
    datViTri = false;
    khung.style.position = '';
  };

  try {
    san = taoSanKhau(khung, {
      nen: '#1d2730',
      san: false,
      keo: 'quy-dao',
      chamCuon: true,
      fov: 32,
      quyDao: { nhin: [0, 0.8, 0], ngang: 0, cao: 0.3, cach: 7.6 },
      gioiHan: { caoMin: 0.06, caoMax: 0.85, cachMin: 4.2, cachMax: 11 },
      // Mất context: báo bên gọi (trang dựng lại 2D trên svg của nó); đang chờ khung đầu thì thôi chờ, trả null.
      khiMatContext: () => {
        if (daHuy || daMat) return;
        daMat = true;
        ketThucCho();
        try { tc.khiMat?.(); } catch (e) { console.warn('[nuôi 3D] khiMat lỗi', e); }
      },
      khiPhucHoi: () => { /* trang đã chuyển sang 2D: không dựng lại 3D */ },
    });
    const sk = san;
    // Khung sân khấu: không phải nhóm điều khiển riêng (khung ngoài là ảnh), phủ kín khung ngoài.
    for (const a of ['role', 'aria-roledescription', 'aria-label', 'tabindex']) sk.khung.removeAttribute(a);
    sk.khung.style.position = 'absolute';
    sk.khung.style.inset = '0';
    sk.khung.style.width = sk.khung.style.height = '';
    // Trong suốt tới khi khung đầu vẽ xong (svg 2D bên dưới vẫn thấy), không nhận kéo lúc đó.
    sk.khung.style.opacity = '0';
    sk.khung.style.pointerEvents = 'none';
    sk.canvas.style.display = 'block';

    const nc = sk.nguCanh;
    const g = new THREE.Group();
    goc = g;
    g.name = 'ban-nuoi';
    sk.canh.add(g);

    // ---- Bàn lab ----
    const ban = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 3.4), new THREE.MeshStandardMaterial({ color: '#2b3a46', roughness: 0.72, metalness: 0.05 }));
    ban.position.set(0, -0.15, 0.15);
    ban.receiveShadow = true;
    const nep = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: '#c5cfcb', roughness: 0.5 }));
    nep.position.set(0, -0.02, 1.85);
    g.add(ban, nep);

    // ---- Đèn thêm (số đèn cố định suốt phiên) ----
    const troi = new THREE.HemisphereLight('#dfe8ec', '#2b3a46', 0.55);
    const denNong = new THREE.PointLight('#ff7a2a', 0, 4, 2);
    g.add(troi, denNong);

    // ---- Bình chứa, kệ lọ, tinh thể ----
    const texChung = texQuang();
    tq = texChung;
    const giuTex: ReadonlySet<THREE.Texture> = new Set([texChung]);
    let kieuHien = kieu;
    let binh: Binh = taoBinh(kieu, texChung);
    const datBinh = (b: Binh) => {
      g.add(b.nhom);
      denNong.position.set(...b.den);
      sk.datQuyDao({ nhin: b.nhin, cach: b.cach, cao: b.cao, ngang: 0 }, true);
    };
    datBinh(binh);
    const ke = taoKeLo(() => sk.ve());
    g.add(ke.nhom);
    const tinh = taoTinhThe(sk.bac());
    g.add(tinh.mesh);

    let daChuanBi = false;
    let bongCu = NaN;
    /** Kệ lọ còn hoạt cảnh (mức chất, nhô) ở khung trước. */
    let keDong = false;
    let chayCu = false;
    let daNapTrangThai = false;
    const ket: KetBinh = { x: 0, y: 0, z: 0, co: 0.5, neo: 'day', keoDai: false, sang: 0, nhiet: 0 };

    const phan: PhanCanh = {
      capNhat(dt, t) {
        // Giữ máy quay trong cung trước bình (giới hạn của sân khấu không kẹp góc ngang).
        const q = sk.quyDao();
        if (Math.abs(q.ngang) > NGANG_TOI_DA) sk.datQuyDao({ ngang: Math.sign(q.ngang) * NGANG_TOI_DA });
        if (cuoi?.chay && !cuoi.tinh) binh.hoatCanh?.(dt, t);
        // Lọ đang dâng/hạ hay nhô: giữ vòng vẽ; xong thì vẽ lại bóng một lần cho đúng hình nghỉ.
        const loDong = ke.buoc(dt);
        if (keDong && !loDong) { bongCu = chuKyBong(g); nc.yeuCauBong(); }
        keDong = loDong;
        return loDong;
      },
      sauVe() {
        if (daVeKhungDau) return;
        // Khung đầu: áp trạng thái thật của trang (đúng nơi, có kệ, có tinh thể) rồi chờ thêm một khung mới hiện,
        // kẻo 2D nhảy sang 3D trống.
        if (!daNapTrangThai) {
          daNapTrangThai = true;
          const tt = tc.layTrangThai?.();
          if (tt) {
            if (tt.kieu !== kieuHien) canh.doiKieu?.(tt.kieu);
            canh.capNhat(tt.s);
            return;
          }
        }
        daVeKhungDau = true;
        sk.khung.style.opacity = '';
        sk.khung.style.pointerEvents = '';
        ketThucCho();
      },
      doiBac(b: Bac) { tinh.datBac(b); },
      huy() { /* dọn trong huy() của cảnh, trước san.huy() */ },
    };
    sk.them(phan);

    const ap = (s: TrangThaiCanh) => {
      // Kệ dựng lại (đổi nơi): vòng rê của kệ cũ đã bỏ, quên lọ đang rê để lần rê sau hiện lại vòng.
      if (ke.capNhat(s.lo, s.tinh) && reMa !== null) { reMa = null; sk.canvas.style.cursor = ''; }
      ket.mon = 0; // chỉ bình bazan-mang đặt mặt rỗ; bình khác giữ mặt nhẵn
      binh.capNhat(s, SO_VAI[s.vai] ?? 0, ket);
      tinh.dat(s.dang, s.mau, s.lon, ket);
      denNong.intensity = ket.nhiet * 3.5;
      // Bóng: chỉ vẽ lại shadow map khi hình bóng đổi quá một nấc, và một lần khi đồng hồ dừng (khung nghỉ đúng hình).
      const ck = chuKyBong(g);
      const vuaDung = chayCu && !s.chay;
      chayCu = s.chay;
      if (ck !== bongCu || vuaDung) { bongCu = ck; nc.yeuCauBong(); }
      sk.ve();
      if (!daChuanBi) {
        // Lần đầu có kệ lọ (và sau mỗi lần đổi bình): biên dịch sẵn cả phần đang ẩn (biển, sỏi, quầng nóng, bọt…)
        // để kéo tua không giật.
        daChuanBi = true;
        void chuanBiCanh(nc.renderer, sk.canh, sk.may).catch(() => { /* biên dịch khi vẽ */ });
      }
    };

    // ---- Chạm lọ, rê chuột lên lọ ----
    const ray = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const tam = new THREE.Vector3();
    const dangHien = (o: THREE.Object3D | null) => {
      for (; o; o = o.parent) if (!o.visible) return false;
      return true;
    };
    /** Vật đặc che lọ: mesh đang hiện, không trong suốt, mặt trước (bỏ hạt, quầng, nước, kính, lòng nồi). */
    const che = (o: THREE.Object3D) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !dangHien(o)) return false;
      const vl = m.material as THREE.Material | THREE.Material[];
      return !(Array.isArray(vl) ? vl : [vl]).some((x) => x.transparent || x.side === THREE.BackSide || !x.visible);
    };
    /** Lọ dưới điểm client (x, y): trúng nhiều hộp thì lấy lọ có tâm gần điểm nhất trên màn hình. */
    const loTai = (x: number, y: number): string | null => {
      const r = sk.canvas.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, sk.may);
      let ma: string | null = null;
      let gan = Infinity;
      // Hộp trúng trước (rẻ): không trúng lọ nào thì khỏi xét bình (rê chuột gọi mỗi lần di).
      const trung = ray.intersectObjects(ke.hopTrung() as THREE.Object3D[], false);
      if (!trung.length) return null;
      // Lọ khuất sau bình chứa (xoay máy quay): chạm vào bình không đổi chất.
      const vatChe = ray.intersectObject(binh.nhom, true).find((h) => che(h.object))?.distance ?? Infinity;
      for (const h of trung) {
        if (h.distance > vatChe) continue;
        h.object.getWorldPosition(tam).project(sk.may);
        const d = Math.hypot(((tam.x + 1) / 2) * r.width + r.left - x, ((1 - tam.y) / 2) * r.height + r.top - y);
        if (d < gan) { gan = d; ma = String(h.object.userData.ma); }
      }
      return ma;
    };
    let cham: { id: number; x: number; y: number; di: number } | null = null;
    let reMa: string | null = null;
    const datRe = (ma: string | null) => {
      if (ma === reMa) return;
      reMa = ma;
      ke.datRe(ma);
      sk.canvas.style.cursor = ma ? 'pointer' : '';
      sk.ve();
    };
    const xuongCham = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // Ngón thứ hai chạm xuống khi ngón đầu chưa nhấc: là chụm, không phải chạm.
      // (Chuột chỉ một con trỏ: lượt cũ lỡ mất pointerup thì bỏ, bắt đầu lượt mới.)
      if (cham && e.pointerType !== 'mouse' && cham.id !== e.pointerId) { cham.di = Infinity; return; }
      cham = { id: e.pointerId, x: e.clientX, y: e.clientY, di: 0 };
    };
    const diCham = (e: PointerEvent) => {
      if (cham && e.pointerId === cham.id) cham.di = Math.max(cham.di, Math.hypot(e.clientX - cham.x, e.clientY - cham.y));
      if (e.pointerType !== 'mouse' || daHuy || daMat) return;
      // Đang kéo xoay: bỏ vòng sáng (con trỏ "nắm" của sân khấu hiện lại).
      datRe(e.buttons ? null : loTai(e.clientX, e.clientY));
    };
    const lenCham = (e: PointerEvent) => {
      const c = cham;
      if (c && c.id !== e.pointerId) return; // ngón phụ nhấc: chờ ngón đầu
      cham = null;
      if (!c || c.di > NGUONG_CHAM || daHuy || daMat || !tc.khiBamLo) return;
      const ma = loTai(e.clientX, e.clientY);
      if (ma) tc.khiBamLo(ma, { x: e.clientX, y: e.clientY });
    };
    const huyCham = () => { cham = null; };
    const roiCham = (e: PointerEvent) => { if (e.pointerType === 'mouse') datRe(null); };
    const khungCham = sk.khung;
    khungCham.addEventListener('pointerdown', xuongCham);
    khungCham.addEventListener('pointermove', diCham);
    khungCham.addEventListener('pointerup', lenCham);
    khungCham.addEventListener('pointercancel', huyCham);
    khungCham.addEventListener('pointerleave', roiCham);
    const goCham = () => {
      khungCham.removeEventListener('pointerdown', xuongCham);
      khungCham.removeEventListener('pointermove', diCham);
      khungCham.removeEventListener('pointerup', lenCham);
      khungCham.removeEventListener('pointercancel', huyCham);
      khungCham.removeEventListener('pointerleave', roiCham);
      sk.canvas.style.cursor = '';
    };

    const canh: Canh = {
      capNhat(s) {
        cuoi = s;
        if (daHuy || daMat) return;
        ap(s);
      },
      doiKieu(k) {
        if (daHuy || daMat || k === kieuHien) return;
        kieuHien = k;
        // Thay bình chứa tại chỗ: renderer, môi trường, kệ, tinh thể giữ nguyên. Texture quầng dùng chung giữ lại.
        donNhom(binh.nhom, giuTex);
        binh = taoBinh(k, texChung);
        datBinh(binh);
        daChuanBi = false;
        bongCu = NaN;
        // Trạng thái cũ là của nơi trước: chỉ vẽ lại, trang gọi capNhat ngay sau.
        sk.ve();
      },
      huy() {
        if (daHuy) return;
        daHuy = true;
        ketThucCho();
        goCham();
        try {
          tinh.huy();
          ke.huy();
          donNhom(g);
          texChung.dispose();
        } catch (e) {
          console.warn('[nuôi 3D] dọn cảnh lỗi', e);
        }
        sk.huy();
        traViTri();
      },
    };
    // Lần đầu: tinh thể ẩn, kệ trống tới khi trang gọi capNhat.
    sk.ve();
    // Chờ khung đầu vẽ xong (đã biên dịch shader) rồi mới trả: trang ẩn svg 2D lúc đó, không nháy nền trống.
    // Không có hạn chờ: máy chậm thì svg 2D cứ hiện tới khi 3D vẽ được. Chỉ dừng chờ khi bị bỏ, mất context, huỷ.
    if (!daVeKhungDau && !signal?.aborted && !daMat) await new Promise<void>((xong) => { xongCho = xong; });
    if (daHuy || daMat || signal?.aborted || nc.renderer.getContext().isContextLost()) {
      canh.huy?.();
      return null;
    }
    signal?.removeEventListener('abort', khiBo);
    return canh;
  } catch (e) {
    daHuy = true;
    try {
      if (goc) donNhom(goc);
      tq?.dispose();
      san?.huy();
    } catch { /* đang dọn sau lỗi */ }
    traViTri();
    throw e;
  }
}
