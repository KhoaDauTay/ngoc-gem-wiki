// Bàn phân cấp 3D (lớp thêm của /phong-kiem-dinh/xuong/phan-cap/). Bàn tròn, sáu trạm theo TRAM của
// src/xuong/phan-cap.ts đặt quanh mép (mỗi trạm một góc bàn, có nhãn tên). Không luật, không kết quả: các trạm
// thật vẫn chạy ở vùng nhìn DOM bên dưới; lớp này chỉ cho thấy đang ở trạm nào và viên đá đang đặt.
// Chuyển động (chỉ chạy khi có việc, đứng yên không vẽ):
// - đổi trạm: máy quay bay sang trạm mới (500–700 ms theo khoảng cách, msBayTram); viên đá ở trạm cũ thu nhỏ, hiện
//   lại trên đế trạm mới;
// - đá đặt trên đế xoay chậm: đế quay chậm dần rồi dừng (8 giây) mỗi lần tới trạm hay đổi đá, rồi đứng yên;
// - trạm độ sạch: kính lúp hạ xuống trên viên đá khi tới trạm, nhấc lên khi rời;
// - trạm ngọc trai: hạt vừa xâu rơi xuống dây, các hạt khác dời chỗ theo chuỗi (màu hạt lấy từ khay hạt của trang);
// - trạm báo điều thấy (SU_KIEN_THAY): đèn nhấn loé nhẹ.
// Chạm một trạm 3D = bấm nút trạm tương ứng ở trang.
import * as THREE from 'three';
import type { DaSanKhau } from './thuan';
import { emRa, msBayTram, nhun, quyDaoTram, viTriHat, viTriTram, xungSang } from './ban-thuan';
import { donNhomRieng, donVatLieu, moBan, nhanChu, taoDa, vlDac, type Da3D } from './ban-chung';

export type TramBan3D = { ma: string; ten: string };
export type BanPhanCap3D = {
  /** Đổi trạm (chỉ số trong danh sách trạm). */
  datTram(i: number): void;
  /** Viên đá đặt trên đế trạm đang mở (null = không có, vd. trạm ngọc trai). */
  datDa(d: DaSanKhau | null): void;
  /** Hạt đang trên chuỗi, theo thứ tự xâu (màu thân hạt). */
  datHat(mau: readonly string[]): void;
  /** Trạm vừa báo điều thấy: đèn nhấn loé nhẹ. */
  nhip(): void;
  huy(): void;
};

const FOV = 34;
const HAT_TOI_DA = 9; // trùng TOI_DA của chuỗi ở phan-cap.ts
const MS_XOAY = 8000, GOC_XOAY = 2.4;
const DEN_TRAM = 14, DEN_LOE = 34;
const LUP_CAO = 1.15, LUP_THAP = 0.62;
const TI_LE_DA = 0.25;

type Tram3D = {
  ma: string;
  goc: THREE.Group;
  /** Đế xoay; viên đá là con của đế. */
  de: THREE.Group;
  /** Độ cao mặt đế (gốc cục bộ của trạm). */
  deY: number;
  lup?: THREE.Group;
  hat?: { day: THREE.Group; ds: THREE.Mesh[]; vl: THREE.MeshPhysicalMaterial[] };
};

export async function taoBanPhanCap(
  khung: HTMLElement, o: { tram: readonly TramBan3D[]; dau: number; khiLoi(): void; khiCham(ma: string): void },
): Promise<BanPhanCap3D> {
  const ban = moBan(khung, { khiLoi: o.khiLoi, khiCham: o.khiCham, fov: FOV });
  const { canh, dongHo, denNhan, nc } = ban;
  const n = Math.max(1, o.tram.length);

  const matBan = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.2, 72), vlDac('#33434d', 0.85, 0));
  matBan.position.y = -0.1;
  canh.add(matBan);

  const kim = vlDac('#b9c0c3', 0.3, 0.85);
  const toi = vlDac('#26313a', 0.5, 0.2);
  const giay = vlDac('#e4e8e5', 0.8, 0);
  const kinh = vlDac('#cfe6ef', 0.05, 0, { transparent: true, opacity: 0.32, depthWrite: false });

  function dungTram(t: TramBan3D, i: number): Tram3D {
    const goc = new THREE.Group();
    const [x, z] = viTriTram(n, i);
    goc.position.set(x, 0, z);
    goc.rotation.y = Math.atan2(x, z); // +z cục bộ hướng ra mép bàn (phía máy quay)
    const tam = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.015, 48), vlDac('#41525d', 0.9, 0));
    tam.position.y = 0.008;
    const nhan = nhanChu(t.ten, 1.1, () => nc.yeuCauVe());
    nhan.position.set(0, 0.03, 0.9);
    goc.add(tam, nhan);
    for (const m of [tam, nhan]) m.userData.chon = t.ma;
    let deY = 0.06;
    const de = new THREE.Group();
    const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, vl: THREE.Material, px = 0, py = 0, pz = 0, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(geo, vl);
      m.position.set(px, py, pz);
      m.rotation.set(rx, 0, rz);
      g.add(m);
      return m;
    };
    const tr: Tram3D = { ma: t.ma, goc, de, deY };
    switch (t.ma) {
      case 'mau-kc': {
        // Khay trắng với hàng đá mẫu so màu (khối nhỏ minh hoạ, không phải cấp thật).
        add(goc, new THREE.BoxGeometry(1.15, 0.04, 0.3), giay, 0, 0.02, -0.5);
        const vlMau = vlDac('#f4f4ef', 0.15, 0, { transparent: true, opacity: 0.85 });
        for (let k = 0; k < 5; k++) add(goc, new THREE.OctahedronGeometry(0.06), vlMau, -0.4 + k * 0.2, 0.1, -0.5);
        break;
      }
      case 'mau-da':
        add(goc, new THREE.BoxGeometry(0.9, 0.5, 0.02), vlDac('#9aa3a7', 0.9, 0), 0, 0.25, -0.55, -0.15);
        break;
      case 'giac-cat':
        add(goc, new THREE.CircleGeometry(0.42, 40, 0, Math.PI), giay, 0, 0.02, -0.5);
        break;
      case 'khoi-luong':
        // Cân: thân, cột, đĩa cân là đế (đá đặt trên đĩa).
        add(goc, new THREE.BoxGeometry(0.7, 0.1, 0.5), toi, 0, 0.05, 0);
        add(goc, new THREE.BoxGeometry(0.24, 0.015, 0.1), vlDac('#a9d6c8', 0.3, 0, { emissive: '#4f8f7c', emissiveIntensity: 0.5 }), 0, 0.105, 0.2);
        deY = 0.12;
        break;
      case 'do-sach': {
        const lup = new THREE.Group();
        add(lup, new THREE.TorusGeometry(0.22, 0.025, 10, 40), kim, 0, 0, 0, Math.PI / 2);
        add(lup, new THREE.CircleGeometry(0.21, 40), kinh, 0, 0, 0, -Math.PI / 2).renderOrder = 4.7;
        add(lup, new THREE.CylinderGeometry(0.025, 0.03, 0.4, 10), toi, 0.42, 0, 0, 0, Math.PI / 2);
        lup.position.set(0, LUP_CAO, 0);
        goc.add(lup);
        tr.lup = lup;
        break;
      }
      case 'ngoc-trai': {
        // Viên ngọc trên đế (minh hoạ), dây chuỗi giữa hai cột phía sau.
        const vlNgoc = new THREE.MeshPhysicalMaterial({ color: '#f2ece4', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.2, sheen: 0.6, sheenColor: new THREE.Color('#f0d3da') });
        add(de, new THREE.SphereGeometry(0.17, 32, 20), vlNgoc, 0, 0.17, 0);
        const day = new THREE.Group();
        day.position.set(0, 0.62, -0.5);
        for (const sx of [-0.82, 0.82]) add(goc, new THREE.CylinderGeometry(0.02, 0.025, 0.66, 10), toi, sx, 0.33, -0.5);
        const diem: THREE.Vector3[] = [];
        for (let k = 0; k <= 24; k++) { const t2 = k / 24; diem.push(new THREE.Vector3((t2 - 0.5) * 1.64, -4 * 0.24 * t2 * (1 - t2), 0)); }
        add(day, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(diem), 48, 0.006, 6), vlDac('#b9c3c7', 0.6, 0));
        const ds: THREE.Mesh[] = [], vl: THREE.MeshPhysicalMaterial[] = [];
        const geo = new THREE.SphereGeometry(0.075, 20, 14);
        for (let k = 0; k < HAT_TOI_DA; k++) {
          const v = new THREE.MeshPhysicalMaterial({ color: '#f2ece4', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.2 });
          const m = new THREE.Mesh(k ? geo.clone() : geo, v);
          m.visible = false;
          day.add(m);
          ds.push(m); vl.push(v);
        }
        goc.add(day);
        tr.hat = { day, ds, vl };
        break;
      }
    }
    add(de, new THREE.CylinderGeometry(0.3, 0.33, 0.04, 40), kim, 0, -0.02, 0);
    de.position.y = deY + 0.04;
    tr.deY = deY + 0.04;
    goc.add(de);
    canh.add(goc);
    return tr;
  }
  const tram = o.tram.map((t, i) => dungTram(t, i));

  let iTram = Math.min(Math.max(0, o.dau), n - 1);
  let da: Da3D | null = null;
  let luot = 0;

  const datDenTram = (i: number) => {
    const [x, z] = viTriTram(n, i);
    denNhan.position.set(x * 1.25, 4.2, z * 1.25);
    denNhan.target.position.set(x, 0, z);
    denNhan.target.updateMatrixWorld();
  };
  datDenTram(iTram);
  denNhan.intensity = DEN_TRAM;

  const xoayDe = (tr: Tram3D) => {
    const g0 = tr.de.rotation.y;
    dongHo.them('xoay', MS_XOAY, (p) => { tr.de.rotation.y = g0 + GOC_XOAY * emRa(p); });
  };
  const lup = (tr: Tram3D, ha: boolean, tre = 0) => {
    if (!tr.lup) return;
    const l = tr.lup;
    const y0 = l.position.y, y1 = ha ? LUP_THAP : LUP_CAO;
    dongHo.them(`lup-${tr.ma}`, 520, (p) => { l.position.y = y0 + (y1 - y0) * emRa(p); }, tre);
  };

  const quyDao = (i: number) => {
    const q = quyDaoTram(n, i);
    // Nhìn lệch ra mép bàn một chút: nhãn trạm ở mép không bị cắt dưới khung.
    q.nhin[0] *= 1.12; q.nhin[2] *= 1.12;
    // Khung hẹp (màn điện thoại): lùi máy ra một chút để thấy trọn trạm.
    const tl = khung.clientWidth / Math.max(1, khung.clientHeight);
    if (tl < 1.8) q.cach *= 1 + (1.8 - Math.max(0.8, tl)) * 0.35;
    return q;
  };
  ban.bayMay(quyDao(iTram), 0);
  nc.khiDoiCo(() => ban.bayMay(quyDao(iTram), 0));
  lup(tram[iTram]!, true);

  function datTram(i: number) {
    const moi = Math.min(Math.max(0, Math.floor(i)), n - 1);
    if (moi === iTram) return;
    luot++; // viên đá đang dựng cho trạm cũ bị bỏ
    const cu = tram[iTram]!;
    const ms = msBayTram(n, iTram, moi);
    iTram = moi;
    ban.bayMay(quyDao(moi), ms);
    lup(cu, false);
    lup(tram[moi]!, true, ms * 0.6);
    // Đèn nhấn tắt ở trạm cũ, sáng ở trạm mới khi máy quay gần tới.
    dongHo.them('den', ms, (p) => {
      if (p < 0.5) denNhan.intensity = DEN_TRAM * (1 - p * 2);
      else { if (denNhan.target.position.distanceToSquared(tram[moi]!.goc.position) > 1e-6) datDenTram(moi); denNhan.intensity = DEN_TRAM * (p - 0.5) * 2; }
    });
    // Viên đá rời đế cũ (thu nhỏ); trang sẽ gọi datDa cho trạm mới.
    boDa(da);
    da = null;
    nc.yeuCauVe();
  }

  function boDa(d: Da3D | null) {
    if (!d) return;
    const s0 = d.nhom.scale.x;
    dongHo.them(`bo-da-${d.nhom.id}`, 200, (p) => {
      d.nhom.scale.setScalar(Math.max(0.001, s0 * (1 - emRa(p))));
      if (p >= 1) d.huy();
    });
  }

  let slugHien: string | null = null;
  async function datDa(d: DaSanKhau | null) {
    const so = ++luot;
    const tr = tram[iTram]!;
    if (d && da && slugHien === d.slug && da.nhom.parent === tr.de) return;
    boDa(da);
    da = null;
    slugHien = d?.slug ?? null;
    if (!d) { xoayDe(tr); nc.yeuCauVe(); return; }
    const v = await taoDa(ban, d, TI_LE_DA);
    if (!v) return;
    if (so !== luot || ban.daDung()) { v.huy(); return; }
    v.nhom.visible = false;
    tr.de.add(v.nhom);
    await ban.bienDich();
    if (so !== luot || ban.daDung()) { v.huy(); return; }
    da = v;
    v.nhom.visible = true;
    // Hạ xuống đế (nở từ nhỏ), nhún khi chạm, rồi đế xoay chậm dần.
    dongHo.them('ha-da', 360, (p) => {
      const e = emRa(p);
      v.nhom.position.y = 0.45 * (1 - e);
      v.nhom.scale.setScalar(Math.max(0.001, TI_LE_DA * (0.4 + 0.6 * e)));
    }, 120);
    dongHo.them('nhun-da', 240, (p) => { if (v.nhom.parent) v.nhom.position.y = nhun(p, 0.03); }, 480);
    xoayDe(tr);
    nc.yeuCauVe();
  }

  let soHat = 0;
  let hatCu = '';
  function datHat(mau: readonly string[]) {
    const h = tram.find((t) => t.hat)?.hat;
    if (!h) return;
    const khoa = mau.join(',');
    if (khoa === hatCu) return; // trang vẽ lại khay hạt mà chuỗi không đổi: không làm gì
    hatCu = khoa;
    const m = Math.min(HAT_TOI_DA, mau.length);
    const moiXau = m === soHat + 1;
    soHat = m;
    h.ds.forEach((b, k) => {
      if (k >= m) { b.visible = false; return; }
      const c = mau[k];
      if (c && /^#[0-9a-f]{6}$/iu.test(c)) h.vl[k]!.color.set(c);
      const [x, y] = viTriHat(m, k, HAT_TOI_DA, 1.64, 0.24);
      const toi = y + 0.075;
      const x0 = b.visible ? b.position.x : x, y0 = b.visible ? b.position.y : toi;
      const roi = moiXau && k === m - 1;
      b.visible = true;
      if (roi) {
        dongHo.them(`hat-${k}`, 320, (p) => {
          const e = p * p; // rơi: nhanh dần
          b.position.set(x, toi + 0.55 * (1 - e), 0);
        });
        dongHo.them(`hat-nay-${k}`, 200, (p) => { b.position.y = toi + nhun(p, -0.025); }, 320);
      } else {
        dongHo.them(`hat-${k}`, 260, (p) => { const e = emRa(p); b.position.set(x0 + (x - x0) * e, y0 + (toi - y0) * e, 0); });
      }
    });
    nc.yeuCauVe();
  }

  let nhipCuoi = 0;
  function nhip() {
    const bay = performance.now();
    if (bay - nhipCuoi < 700) return;
    nhipCuoi = bay;
    dongHo.them('loe', 650, (p) => { denNhan.intensity = DEN_TRAM + (DEN_LOE - DEN_TRAM) * xungSang(p); });
    nc.yeuCauVe();
  }

  return {
    datTram,
    datDa: (d) => { void datDa(d); },
    datHat,
    nhip,
    huy() {
      luot++;
      dongHo.xongHet();
      da?.huy();
      da = null;
      for (const t of tram) donNhomRieng(t.goc);
      donNhomRieng(matBan);
      ban.huy();
      donVatLieu();
    },
  };
}
