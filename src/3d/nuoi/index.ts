// Sân khấu 3D của Bàn nuôi tinh thể (src/pages/phong-kiem-dinh/nuoi-tinh-the.astro), nạp lười qua src/nuoi/nap-canh.ts.
// Dựng trên sân khấu Xưởng (src/3d/xuong/san-khau.ts taoSanKhau): renderer theo bậc Cao / Vừa / Thấp, vẽ theo yêu cầu,
// môi trường studio, đèn rọi Kho, hậu kỳ (bloom ở Cao), máy quay quỹ đạo kéo để xoay (cảm ứng: kéo dọc vẫn cuộn
// trang), dừng khi khuất màn hình, mất context. Thêm: bàn lab tối, kệ lọ chất (ke-lo.ts), bình chứa theo kiểu cảnh
// (binh.ts), tinh thể theo dạng (tinh-the.ts), một đèn nóng màu cam (luôn có, chỉ đổi cường độ: không biên dịch lại).
// Vòng vẽ: chỉ giữ khi đồng hồ chạy (s.chay) hoặc người dùng đang kéo; dừng thì mỗi capNhat vẽ một khung.
// Giảm chuyển động (s.tinh): không lửa lay, không hạt, không bọt.
// Khung `.nt-nhin` (role=img) giữ vai trò ảnh: khung sân khấu bỏ role/tabindex/nhãn, canvas aria-hidden (renderer.ts).
// Lỗi WebGL lúc dựng: ném lỗi (nap-canh.ts giữ 2D). Mất context giữa chừng: tự dựng cảnh 2D (canh-2d.ts) trên chính
// svg của khung và chuyển capNhat sang đó.
import * as THREE from 'three';
import type { Bac, PhanCanh } from '../hop-dong';
import type { Canh, KieuCanh, TrangThaiCanh } from '../../nuoi/canh.ts';
import type { VaiGiaiDoan } from '../../nuoi/logic.ts';
import { taoCanh } from '../../nuoi/canh-2d.ts';
import { taoSanKhau, type SanKhau } from '../xuong/san-khau';
import { chuanBiCanh } from '../hieu-nang';
import { taoTinhThe } from './tinh-the';
import { taoKeLo } from './ke-lo';
import { taoBinh, texQuang, type KetBinh } from './binh';

const SO_VAI: Record<VaiGiaiDoan, number> = { 'chuan-bi': 0, 'bien-doi': 1, moc: 2, sau: 3 };
/** Giới hạn xoay ngang quanh góc ban đầu (rad), để luôn nhìn mặt trước bình. */
const NGANG_TOI_DA = 0.62;
const MS_CHO_KHUNG_DAU = 2500;

/** Dọn mọi geometry, vật liệu, texture gắn trên vật liệu trong một nhóm (mỗi thứ một lần). */
function donNhom(goc: THREE.Object3D) {
  const hinh = new Set<THREE.BufferGeometry>();
  const vl = new Set<THREE.Material>();
  goc.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry) hinh.add(m.geometry);
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => vl.add(x));
    else if (mat) vl.add(mat);
    if ((o as THREE.Light).isLight) (o as THREE.Light).dispose();
  });
  const tex = new Set<THREE.Texture>();
  for (const m of vl) {
    for (const v of Object.values(m)) if (v && (v as THREE.Texture).isTexture) tex.add(v as THREE.Texture);
  }
  goc.removeFromParent();
  hinh.forEach((g) => g.dispose());
  vl.forEach((m) => m.dispose());
  tex.forEach((t) => t.dispose());
}

export async function taoSanKhauNuoi(khung: HTMLElement, kieu: KieuCanh): Promise<Canh | null> {
  const svg = khung.querySelector<SVGSVGElement>('svg');
  // Khung sân khấu phủ lên svg 2D trong lúc dựng (khung đầu vẽ xong thì trang mới ẩn svg): cần khung định vị.
  // Đánh dấu bằng data-nuoi-vi-tri: sân khấu mới có thể dựng trong lúc sân khấu cũ chưa gỡ (đổi nơi liên tiếp).
  if (getComputedStyle(khung).position === 'static') {
    khung.style.position = 'relative';
    khung.dataset.nuoiViTri = '';
  }

  let san: SanKhau | null = null;
  let goc: THREE.Group | null = null;
  let tq: THREE.Texture | null = null;
  let daHuy = false;
  let canh2d: Canh | null = null;
  let cuoi: TrangThaiCanh | null = null;
  let xongKhungDau: (() => void) | null = null;
  /** Đã trả Canh cho trang: từ lúc này mới được nhận svg khi mất context (trước đó trang vẫn giữ cảnh 2D của nó). */
  let daTra = false;

  /** Gỡ position đã đặt khi không còn sân khấu nào trong khung (gọi sau san.huy()). */
  const traViTri = () => {
    if (khung.dataset.nuoiViTri === undefined || khung.querySelector('[data-san-khau]')) return;
    khung.style.position = '';
    delete khung.dataset.nuoiViTri;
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
      // Mất context: rơi về 2D trên chính svg của khung (trang chỉ gọi capNhat của cảnh này).
      khiMatContext: () => {
        if (daHuy || canh2d || !svg || !daTra) return;
        try {
          canh2d = taoCanh(svg, kieu);
          svg.style.display = '';
          if (san) san.khung.style.display = 'none';
          if (cuoi) canh2d.capNhat(cuoi);
        } catch (e) {
          console.warn('[nuôi 3D] không dựng lại được 2D', e);
        }
      },
      khiPhucHoi: () => { /* đã chuyển sang 2D: không dựng lại 3D */ },
    });
    const sk = san;
    // Khung sân khấu: không phải nhóm điều khiển riêng (khung ngoài là ảnh), phủ kín khung ngoài.
    for (const a of ['role', 'aria-roledescription', 'aria-label', 'tabindex']) sk.khung.removeAttribute(a);
    sk.khung.style.position = 'absolute';
    sk.khung.style.inset = '0';
    sk.khung.style.width = sk.khung.style.height = '';
    sk.canvas.style.display = 'block';

    const nc = sk.nguCanh;
    goc = new THREE.Group();
    goc.name = 'ban-nuoi';
    sk.canh.add(goc);

    // ---- Bàn lab ----
    const ban = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.3, 3.4), new THREE.MeshStandardMaterial({ color: '#2b3a46', roughness: 0.72, metalness: 0.05 }));
    ban.position.set(0, -0.15, 0.15);
    ban.receiveShadow = true;
    const nep = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: '#c5cfcb', roughness: 0.5 }));
    nep.position.set(0, -0.02, 1.85);
    goc.add(ban, nep);

    // ---- Đèn thêm (số đèn cố định suốt phiên) ----
    const troi = new THREE.HemisphereLight('#dfe8ec', '#2b3a46', 0.55);
    const denNong = new THREE.PointLight('#ff7a2a', 0, 4, 2);
    goc.add(troi, denNong);

    // ---- Bình chứa, kệ lọ, tinh thể ----
    tq = texQuang();
    const binh = taoBinh(kieu, tq);
    goc.add(binh.nhom);
    denNong.position.set(...binh.den);
    const ke = taoKeLo(() => sk.ve());
    goc.add(ke.nhom);
    const tinh = taoTinhThe(sk.bac());
    goc.add(tinh.mesh);
    sk.datQuyDao({ nhin: binh.nhin, cach: binh.cach, cao: binh.cao, ngang: 0 }, true);

    let daChuanBi = false;
    const ket: KetBinh = { x: 0, y: 0, z: 0, co: 0.5, neo: 'day', keoDai: false, sang: 0, nhiet: 0 };

    const phan: PhanCanh = {
      capNhat(dt, t) {
        // Giữ máy quay trong cung trước bình (giới hạn của sân khấu không kẹp góc ngang).
        const q = sk.quyDao();
        if (Math.abs(q.ngang) > NGANG_TOI_DA) sk.datQuyDao({ ngang: Math.sign(q.ngang) * NGANG_TOI_DA });
        if (cuoi?.chay && !cuoi.tinh) binh.hoatCanh?.(dt, t);
        return false;
      },
      sauVe() {
        if (xongKhungDau) { const f = xongKhungDau; xongKhungDau = null; f(); }
      },
      doiBac(b: Bac) { tinh.datBac(b); },
      huy() { /* dọn trong huy() của cảnh, trước san.huy() */ },
    };
    sk.them(phan);

    const canh: Canh = {
      capNhat(s) {
        cuoi = s;
        if (daHuy) return;
        if (canh2d) { canh2d.capNhat(s); return; }
        ke.capNhat(s.lo);
        binh.capNhat(s, SO_VAI[s.vai] ?? 0, ket);
        tinh.dat(s.dang, s.mau, s.lon, ket);
        denNong.intensity = ket.nhiet * 3.5;
        sk.giuVe('dong-ho', s.chay && !s.tinh);
        nc.yeuCauBong();
        sk.ve();
        if (!daChuanBi) {
          // Lần đầu có kệ lọ: biên dịch sẵn cả phần đang ẩn (biển, sỏi, quầng nóng, bọt…) để kéo tua không giật.
          daChuanBi = true;
          void chuanBiCanh(nc.renderer, sk.canh, sk.may).catch(() => { /* biên dịch khi vẽ */ });
        }
      },
      huy() {
        if (daHuy) return;
        daHuy = true;
        xongKhungDau?.();
        xongKhungDau = null;
        try {
          tinh.huy();
          ke.huy();
          if (goc) donNhom(goc);
          tq?.dispose();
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
    await new Promise<void>((xong) => {
      const h = window.setTimeout(() => { xongKhungDau = null; xong(); }, MS_CHO_KHUNG_DAU);
      xongKhungDau = () => { window.clearTimeout(h); xong(); };
    });
    if (daHuy || nc.renderer.getContext().isContextLost()) {
      canh.huy?.();
      return null;
    }
    daTra = true;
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
