// Bàn phân loại 3D (lớp thêm của /phong-kiem-dinh/xuong/phan-loai/). Một hàng khay có nhãn theo KHAY/THU_TU_KHAY
// của src/xuong/phan-loai.ts; mỗi khay bày tối đa MAU_TOI_DA_KHAY mẫu đá 3D đúng màu, đúng kiểu giác của đá mẫu
// (mẫu là đá khác có trang thì là đá đó). Không luật, không kết quả: chỉ minh hoạ thao tác mà trang đã làm bằng DOM.
// Chuyển động (chỉ chạy khi có việc, đứng yên không vẽ):
// - đặt dụng cụ lên mẫu: khối dụng cụ đơn giản bay theo cung từ mép bàn xuống trên mẫu, mẫu nhún, đèn nhấn khay loé;
// - đổi đá: mẫu và khay cũ thu nhỏ rồi biến, khay mới hiện, mẫu mới hạ xuống khay (lệch nhau theo khay);
// - chọn mẫu / đặt: máy quay trượt nhẹ về phía khay mà vẫn giữ cả bàn trong khung; rê chuột (hay kéo ngang trên cảm
//   ứng) xoay nhẹ quỹ đạo.
// v8.5: khung hẹp (điện thoại) xếp khay hai hàng (soCotKhay), xếp lại khi khung đổi cỡ; nhãn khay phóng theo khung.
// Chạm một mẫu 3D = bấm nút mẫu tương ứng ở danh sách DOM (trang lo phần còn lại).
import * as THREE from 'three';
import type { DaSanKhau, QuyDao } from './thuan';
import {
  MAU_TOI_DA_KHAY, banKinhBan, cachVuaDiem, diemCung, emRa, kep, nhun, soCotKhay, viTriKhay, viTriMauTrongKhay,
  xungSang,
} from './ban-thuan';
import { donNhomRieng, donVatLieu, moBan, nhanChu, taoDa, vlDac, type Da3D } from './ban-chung';

export type MauBan3D = { id: string; slugDa: string };
export type KhayBan3D = { ma: string; ten: string; mau: MauBan3D[] };

export type BanPhanLoai3D = {
  /** Bày các khay của đá đang chọn (mỗi lần đổi đá). */
  datBan(khay: KhayBan3D[], theoSlug: ReadonlyMap<string, DaSanKhau>): void;
  /** Mẫu đang chọn (null = nhìn cả bàn). */
  chon(mauId: string | null): void;
  /** Vừa đặt dụng cụ `dc` lên mẫu. */
  dat(dc: string, mauId: string): void;
  huy(): void;
};

const FOV = 30;
const MAT_KHAY = 0.08; // mặt nỉ của khay (y)
const DEN_NGHI = 0, DEN_CHON = 16, DEN_LOE = 46;
const CAO_MAY = 0.74; // góc ngẩng máy quay (rad)
const LE_KHUNG = 0.94; // điểm xa nhất của bàn nằm trong 94% nửa khung (lệch theo con trỏ đã tính riêng)
/** Nhãn khay: bề rộng (đơn vị cảnh), cỡ chữ canvas, chiều cao chữ ước lượng (đơn vị cảnh) để phóng theo khung. */
const NHAN_RONG = 1.2, NHAN_CO = 54, NHAN_CAO_CHU = 0.12;
/** Chữ nhãn tối thiểu trên màn (px, chiều cao chữ), phóng nhãn tối đa NHAN_PHONG lần để đạt. */
const NHAN_PX = 10, NHAN_PHONG = 1.25;

/** Khối dụng cụ đơn giản (biểu tượng, không phải mô hình đo): gốc ở đáy, cao khoảng 0,3. */
function taoDungCu(ma: string): THREE.Group {
  const g = new THREE.Group();
  const kim = vlDac('#c9ced1', 0.3, 0.9);
  const toi = vlDac('#2a3238', 0.45, 0.2);
  const kinh = vlDac('#cfe6ef', 0.05, 0, { transparent: true, opacity: 0.35, depthWrite: false });
  const add = (geo: THREE.BufferGeometry, vl: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, vl);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };
  switch (ma) {
    case 'kinh-lup':
      add(new THREE.TorusGeometry(0.12, 0.018, 10, 32), kim, 0, 0.14, 0, Math.PI / 2);
      add(new THREE.CircleGeometry(0.115, 32), kinh, 0, 0.14, 0, -Math.PI / 2).renderOrder = 4.7;
      add(new THREE.CylinderGeometry(0.018, 0.022, 0.22, 10), toi, 0.22, 0.14, 0, 0, 0, Math.PI / 2);
      break;
    case 'khuc-xa-ke':
      add(new THREE.BoxGeometry(0.34, 0.12, 0.2), toi, 0, 0.1);
      add(new THREE.BoxGeometry(0.12, 0.02, 0.1), vlDac('#e8f0f2', 0.2, 0), 0.06, 0.17, 0);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), kim, -0.2, 0.12, 0, 0, 0, Math.PI / 2);
      break;
    case 'phan-cuc':
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), vlDac('#33424c', 0.2, 0.1), 0, 0.02);
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 32), vlDac('#55666f', 0.15, 0.1, { transparent: true, opacity: 0.7 }), 0, 0.26);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.24, 8), kim, 0.14, 0.14, 0);
      break;
    case 'luong-sac':
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 16), kim, 0, 0.12, 0, 0, 0, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 16), toi, -0.16, 0.12, 0, 0, 0, Math.PI / 2);
      break;
    case 'chat-long':
      add(new THREE.CylinderGeometry(0.1, 0.09, 0.24, 24, 1, true), kinh, 0, 0.12).renderOrder = 4.7;
      add(new THREE.CylinderGeometry(0.088, 0.085, 0.15, 24), vlDac('#9fc3c9', 0.1, 0, { transparent: true, opacity: 0.55 }), 0, 0.08);
      break;
    case 'uv':
      add(new THREE.BoxGeometry(0.34, 0.07, 0.11), toi, 0, 0.16);
      add(new THREE.BoxGeometry(0.28, 0.012, 0.06), vlDac('#8f6bff', 0.4, 0, { emissive: '#7a55ff', emissiveIntensity: 1.6 }), 0, 0.12);
      break;
    default: // quang-pho
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.28, 14), kim, 0, 0.12, 0, 0, 0, Math.PI / 2);
      add(new THREE.CylinderGeometry(0.045, 0.04, 0.05, 14), toi, 0.16, 0.12, 0, 0, 0, Math.PI / 2);
  }
  return g;
}

type Khay3D = {
  ma: string;
  goc: THREE.Group;
  ni: THREE.MeshStandardMaterial;
  nhan: THREE.Mesh;
  i: number;
  mau: { id: string; da: Da3D | null; x: number; z: number }[];
};

export async function taoBanPhanLoai(
  khung: HTMLElement, o: { khiLoi(): void; khiCham(mauId: string): void },
): Promise<BanPhanLoai3D> {
  const ban = moBan(khung, { khiLoi: o.khiLoi, khiCham: o.khiCham, fov: FOV });
  const { canh, dongHo, denNhan, nc } = ban;

  // Mặt bàn
  const matBan = new THREE.Mesh(new THREE.BoxGeometry(14, 0.2, 5), vlDac('#33434d', 0.85, 0));
  matBan.position.y = -0.1;
  canh.add(matBan);

  let khay: Khay3D[] = [];
  let soKhay = 1;
  let soCot = 1;
  let dangChon: string | null = null;
  let luot = 0;
  const dungCu = new Map<string, THREE.Group>();
  let dcHien: { ma: string; g: THREE.Group } | null = null;

  // ---- Máy quay ----
  const tiLeKhung = () => Math.max(0.4, khung.clientWidth / Math.max(1, khung.clientHeight));
  /** Tâm bàn theo chiều sâu: một hàng cong về sau; nhiều hàng thì nhãn hàng trước kéo tâm ra trước. */
  const tamZ = () => (soCot < soKhay ? 0.1 : -0.15);
  /**
   * Cự ly để mọi khay, mẫu và nhãn khay lọt khung: chiếu từng góc thật (ban-thuan.ts cachVuaDiem), tính cả lệch theo con
   * trỏ (±0,22 rad ngang, ±0,1 rad cao) để rê chuột tới mép canvas cũng không cắt khay hai đầu hay nhãn.
   */
  const diemBan = (): [number, number, number][] => {
    const ds: [number, number, number][] = [];
    const s = khay[0]?.nhan.scale.x ?? 1;
    const nuaNhan = (NHAN_RONG / 2) * s;
    // Chưa bày khay (lúc mở): khớp theo bàn năm khay để máy quay không bắt đầu sát mặt bàn rồi lùi ra.
    const tam: [number, number][] = khay.length
      ? khay.map((k) => [k.goc.position.x, k.goc.position.z])
      : [0, 1, 2, 3, 4].map((i) => viTriKhay(5, i, soCotKhay(5, tiLeKhung())));
    for (const [x, z] of tam) {
      for (const dx of [-0.67, 0.67]) for (const dz of [-0.5, 0.5]) for (const y of [0, 0.4]) ds.push([x + dx, y, z + dz]);
      for (const dx of [-nuaNhan, nuaNhan]) for (const [dz, y] of [[-0.14 * s, 0.15 * s], [0.14 * s, 0]]) ds.push([x + dx, 0.075 + y, z + 0.66 + dz]);
    }
    return ds;
  };
  const cachBan = (nhin: [number, number, number], ngang: number) => {
    const ds = diemBan();
    const ngangs = [ngang - 0.22, ngang, ngang + 0.22];
    return Math.max(...[CAO_MAY - 0.1, CAO_MAY, CAO_MAY + 0.1].map((c) => cachVuaDiem(ds, nhin, c, ngangs, FOV, tiLeKhung(), LE_KHUNG)));
  };
  const quyDaoToan = (): QuyDao => { const nhin: [number, number, number] = [0, 0.05, tamZ()]; return { nhin, ngang: 0, cao: CAO_MAY, cach: cachBan(nhin, 0) }; };
  // Trượt nhẹ về phía khay, cự ly tính lại theo đích mới: khay ở mép không bị cắt.
  const quyDaoKhay = (k: Khay3D): QuyDao => {
    const nhin: [number, number, number] = [k.goc.position.x * 0.25, 0.05, tamZ() + (k.goc.position.z - tamZ()) * 0.25];
    const ngang = k.goc.position.x * 0.02;
    return { nhin, ngang, cao: CAO_MAY, cach: cachBan(nhin, ngang) };
  };
  const khayCua = (id: string | null) => (id ? khay.find((k) => k.mau.some((m) => m.id === id)) ?? null : null);
  const bayToi = (ms: number) => {
    const k = khayCua(dangChon);
    ban.bayMay(k ? quyDaoKhay(k) : quyDaoToan(), ms);
  };
  /** Nhãn khay phóng theo khung: chữ cao ít nhất NHAN_PX px trên màn (trần NHAN_PHONG). */
  const coNhan = () => {
    const h = Math.max(1, khung.clientHeight);
    const pxMoiDonVi = h / (2 * quyDaoToan().cach * Math.tan((FOV * Math.PI) / 360));
    const s = kep(NHAN_PX / (NHAN_CAO_CHU * pxMoiDonVi), 1, NHAN_PHONG);
    for (const k of khay) k.nhan.scale.setScalar(s);
  };
  /** Xếp khay theo tỉ lệ khung (một hàng / hai hàng); đổi số cột thì đặt lại vị trí khay. */
  const xepKhay = () => {
    const cot = soCotKhay(soKhay, tiLeKhung());
    if (cot === soCot) return false;
    soCot = cot;
    for (const k of khay) { const [x, z] = viTriKhay(soKhay, k.i, soCot); k.goc.position.set(x, 0, z); }
    return true;
  };
  nc.khiDoiCo(() => {
    if (xepKhay()) datDen(khayCua(dangChon), 0);
    coNhan();
    bayToi(0);
  });
  bayToi(0);

  // ---- Đèn nhấn ----
  let denMuon = DEN_NGHI;
  const datDen = (k: Khay3D | null, ms = 320) => {
    const tu = denNhan.intensity;
    denMuon = k ? DEN_CHON : DEN_NGHI;
    if (k) {
      denNhan.position.set(k.goc.position.x * 0.8, 4.2, 1.4);
      denNhan.target.position.set(k.goc.position.x, 0, k.goc.position.z);
      denNhan.target.updateMatrixWorld();
    }
    const dich = denMuon;
    dongHo.them('den', ms, (p) => { denNhan.intensity = tu + (dich - tu) * emRa(p); });
    nc.yeuCauVe();
  };

  // ---- Khay ----
  function dungKhay(k: KhayBan3D, i: number, n: number): Khay3D {
    const goc = new THREE.Group();
    const [x, z] = viTriKhay(n, i, soCot);
    goc.position.set(x, 0, z);
    const vien = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.07, 1.0), vlDac('#c5cfcb', 0.7, 0));
    vien.position.y = 0.035;
    const ni = new THREE.MeshStandardMaterial({ color: '#1d2b34', roughness: 0.95, metalness: 0, emissive: '#f6f019', emissiveIntensity: 0 });
    const mat = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.02, 0.9), ni);
    mat.position.y = MAT_KHAY - 0.01;
    const nhan = nhanChu(k.ten, NHAN_RONG, () => nc.yeuCauVe(), NHAN_CO);
    nhan.position.set(0, 0.075, 0.66);
    goc.add(vien, mat, nhan);
    const dau = k.mau[0]?.id;
    if (dau) for (const m of [vien, mat, nhan]) m.userData.chon = dau;
    const ds = k.mau.slice(0, MAU_TOI_DA_KHAY);
    return {
      ma: k.ma, goc, ni, nhan, i,
      mau: ds.map((m, j) => { const [mx, mz] = viTriMauTrongKhay(ds.length, j); return { id: m.id, da: null, x: mx, z: mz }; }),
    };
  }

  function boKhay(cu: Khay3D[]) {
    cu.forEach((k, i) => {
      const s0 = k.goc.scale.x;
      dongHo.them(`bo-${k.ma}-${luot}-${i}`, 220, (p) => {
        const s = Math.max(0.001, s0 * (1 - emRa(p)));
        k.goc.scale.setScalar(s);
        if (p >= 1) {
          k.goc.removeFromParent();
          for (const m of k.mau) m.da?.huy();
          donNhomRieng(k.goc);
        }
      }, i * 30);
    });
    nc.yeuCauVe();
  }

  const tiLeDa = (m: number) => (m >= 3 ? 0.11 : m === 2 ? 0.13 : 0.17);

  async function datBan(ds: KhayBan3D[], theoSlug: ReadonlyMap<string, DaSanKhau>) {
    const so = ++luot;
    boKhay(khay);
    if (dcHien) { an(dcHien.g); dcHien = null; }
    dangChon = null;
    soKhay = Math.max(1, ds.length);
    soCot = soCotKhay(soKhay, tiLeKhung());
    const moi = ds.map((k, i) => dungKhay(k, i, ds.length));
    khay = moi;
    coNhan();
    datDen(null);
    bayToi(520);
    // Khay mới hiện (nở từ mặt bàn), lệch nhau 40 ms.
    moi.forEach((k, i) => {
      k.goc.scale.set(1, 0.001, 1);
      canh.add(k.goc);
      dongHo.them(`khay-${k.ma}-${so}`, 260, (p) => { k.goc.scale.set(1, Math.max(0.001, emRa(p)), 1); }, 120 + i * 40);
    });
    nc.yeuCauVe();
    // Đá: dựng song song, biên dịch một lần, rồi hạ xuống khay.
    const viec: Promise<void>[] = [];
    for (const k of moi) {
      for (const m of k.mau) {
        const slug = ds.find((x) => x.ma === k.ma)?.mau.find((x) => x.id === m.id)?.slugDa;
        const d = slug ? theoSlug.get(slug) : undefined;
        if (!d) continue;
        viec.push(taoDa(ban, d, tiLeDa(k.mau.length)).then((da) => {
          if (!da) return;
          if (so !== luot || ban.daDung()) { da.huy(); return; }
          m.da = da;
          da.nhom.position.set(m.x, MAT_KHAY, m.z);
          da.xoay.rotation.y = (m.x + m.z) * 2.1;
          da.nhom.visible = false;
          da.mesh.userData.chon = m.id;
          k.goc.add(da.nhom);
        }));
      }
    }
    await Promise.all(viec);
    if (so !== luot || ban.daDung()) return;
    await ban.bienDich();
    if (so !== luot || ban.daDung()) return;
    moi.forEach((k, i) => k.mau.forEach((m, j) => {
      const da = m.da;
      if (!da) return;
      const s = da.nhom.scale.x;
      da.nhom.visible = true;
      dongHo.them(`ha-${m.id}-${so}`, 380, (p) => {
        const e = emRa(p);
        da.nhom.position.y = MAT_KHAY + 0.7 * (1 - e);
        da.nhom.scale.setScalar(Math.max(0.001, s * (0.35 + 0.65 * e)));
      }, i * 60 + j * 30);
    }));
    nc.yeuCauVe();
  }

  // ---- Dụng cụ ----
  function an(g: THREE.Group) {
    const s0 = g.scale.x;
    dongHo.them(`an-dc-${g.id}`, 160, (p) => {
      g.scale.setScalar(Math.max(0.001, s0 * (1 - p)));
      if (p >= 1) g.visible = false;
    });
  }
  const diemDau = (): [number, number, number] => [banKinhBan(soKhay, soCot) + 0.6, 1.5, 0.9];
  const tam = new THREE.Vector3();

  function dat(dc: string, mauId: string) {
    const k = khayCua(mauId);
    const m = k?.mau.find((x) => x.id === mauId);
    if (!k || !m) return;
    chon(mauId);
    let g = dungCu.get(dc);
    if (!g) { g = taoDungCu(dc); g.visible = false; canh.add(g); dungCu.set(dc, g); }
    if (dcHien && dcHien.g !== g) an(dcHien.g);
    const tu: [number, number, number] = dcHien?.g === g && g.visible ? [g.position.x, g.position.y, g.position.z] : diemDau();
    dcHien = { ma: dc, g };
    // Đích: ngay trên mẫu (đỉnh viên đá + khoảng hở), lệch nhẹ về phía máy quay.
    const da = m.da;
    const caoDa = da ? da.cao * da.nhom.scale.x : 0.2;
    k.goc.localToWorld(tam.set(m.x, MAT_KHAY, m.z));
    const toi: [number, number, number] = [tam.x + 0.05, tam.y + caoDa + 0.12, tam.z + 0.12];
    // Dụng cụ vừa bị ẩn (đổi đá) mà chọn lại ngay: kết thúc hoạt cảnh ẩn trước, không để nó thu nhỏ dụng cụ đang bay.
    dongHo.them(`an-dc-${g.id}`, 1, () => {});
    g.visible = true;
    g.position.set(...tu);
    g.scale.setScalar(1);
    g.rotation.set(0, -0.5, 0.35);
    const out: [number, number, number] = [0, 0, 0];
    const BAY = 460;
    dongHo.them('bay-dc', BAY, (p) => {
      diemCung(tu, toi, 0.55, p, out);
      g!.position.set(out[0], out[1], out[2]);
      g!.rotation.set(0, -0.5 + 0.5 * emRa(p), 0.35 * (1 - emRa(p)));
    });
    // Mẫu nhún khi dụng cụ chạm tới; đèn nhấn khay loé; nỉ khay ánh vàng rồi tắt.
    if (da) {
      const y0 = MAT_KHAY;
      dongHo.them(`nhun-${m.id}`, 260, (p) => {
        da.nhom.position.y = y0 + nhun(p, 0.045);
      }, BAY - 60);
    }
    dongHo.them('loe', 760, (p) => {
      if (p <= 0) return; // đang chờ trễ: không đè hoạt cảnh 'den' (đèn chuyển khay)
      const x = xungSang(p);
      denNhan.intensity = denMuon + (DEN_LOE - denMuon) * x;
      k.ni.emissiveIntensity = 0.22 * x;
    }, BAY - 80);
    nc.yeuCauVe();
  }

  function chon(mauId: string | null) {
    const truoc = khayCua(dangChon);
    dangChon = mauId;
    const k = khayCua(mauId);
    if (k !== truoc || !k) { bayToi(560); datDen(k); }
  }

  return {
    datBan: (ds, theo) => { void datBan(ds, theo); },
    chon,
    dat,
    huy() {
      luot++;
      dongHo.xongHet();
      for (const k of khay) { for (const m of k.mau) m.da?.huy(); donNhomRieng(k.goc); }
      khay = [];
      for (const g of dungCu.values()) donNhomRieng(g);
      dungCu.clear();
      donNhomRieng(matBan);
      ban.huy();
      donVatLieu();
    },
  };
}
