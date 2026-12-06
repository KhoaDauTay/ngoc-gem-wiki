// Lớp 3D của kính phân cực trong Xưởng (src/xuong/dung-cu/phan-cuc.ts nạp lười). Ghép sân khấu Xưởng (san-khau.ts)
// với mô hình kính phân cực của bàn (ban/dung-cu/phan-cuc.ts, chỉ import). Độ sáng của đá do trang tính bằng
// doSangPhanCucDu (cong-thuc.ts) rồi đưa vào; ở đây chỉ vẽ. Kéo ngang trên sân khấu = xoay bàn đá.
import * as THREE from 'three';
import { taoSanKhau, type DaSanKhau, type DaTrenSan } from './san-khau';
import { dungPhanCuc, MAT_DIA_PC } from '../ban/dung-cu/phan-cuc';
import type { Bac } from '../hop-dong';

export type Pc3D = {
  khung: HTMLElement;
  datDa(d: DaSanKhau): Promise<void>;
  /** Góc bàn đá (độ). tucThi = đặt ngay (thanh trượt), không quay tới. */
  datGoc(gocDo: number, tucThi?: boolean): void;
  /** Góc tấm trên (độ, 90 = bắt chéo); null = tháo tấm trên. */
  datGocTren(gocDo: number | null): void;
  /** Độ sáng của đá giữa hai tấm (0–1); null = bài không ghi (đá vẽ như thường). */
  datSang(s: number | null): void;
  /** Quả cầu giao thoa đặt trên đá. */
  datCau(bat: boolean): void;
  bac(): Bac;
  huy(): void;
};

/** Tỉ lệ đá trên đĩa mẫu (đĩa bán kính 0,62; khối đá bán kính ~1). */
const TI_LE_DA = 0.4;

export function dungPc3D(cha: HTMLElement, o: { khiXoay(gocDo: number): void; khiXong?(): void }): Pc3D {
  const san = taoSanKhau(cha, {
    keo: 'da',
    quyDao: { nhin: [0, 0.75, 0], ngang: 0.35, cao: 0.62, cach: 6 },
    gioiHan: { caoMin: 0.1, caoMax: 1.4 },
    nhan: 'Kính phân cực. Kéo ngang hoặc dùng phím mũi tên để xoay bàn đá, phím cộng trừ để phóng.',
  });
  const pc = dungPhanCuc(san.nguCanh, san.vatLieu);
  san.datDungCu(pc, { trangThai: 'dang-dung' });
  san.vuaKhung(null, 1.1, true);

  let gocTren: number | null = 90;
  let sang: number | null = null;
  let da: DaTrenSan | null = null;
  let yawBao = Number.NaN;

  // Quả cầu giao thoa: cầu thuỷ tinh nhỏ đặt trên đá (vật liệu thuỷ tinh chung của sân khấu).
  const cau = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 20), san.vatLieu.thuyTinh(0.4));
  cau.visible = false;
  san.canh.add(cau);

  function apDa() {
    const v = da?.vatLieu;
    if (!v) return;
    v.datGocTren(gocTren ?? 0);
    if (gocTren == null || sang == null) v.datCheDo('thuong');
    else v.datCheDo('phan-cuc', { sang });
    san.ve();
  }
  function datCau() {
    if (!da) return;
    cau.position.set(0, MAT_DIA_PC + da.nuaCao * 2 * TI_LE_DA + 0.22, 0);
  }

  // Đĩa mẫu quay theo đá; báo góc cho trang mỗi khi đổi (kéo, phím).
  const theo = san.them({
    capNhat() {
      const y = san.yawDa();
      if (y !== yawBao) {
        yawBao = y;
        pc.datGoc(y);
        const d = ((((y * 180) / Math.PI) % 360) + 360) % 360;
        o.khiXoay(d);
      }
      return false;
    },
    huy() { /* không giữ gì */ },
  });

  return {
    khung: san.khung,
    async datDa(d) {
      const moi = await san.datDa(d, { tiLe: TI_LE_DA, nhuomNen: false });
      if (!moi) return;
      moi.nhom.position.set(0, MAT_DIA_PC + moi.nuaCao * TI_LE_DA, 0);
      da = moi;
      apDa();
      datCau();
      san.ve();
      o.khiXong?.();
    },
    datGoc(gocDo, tucThi = true) {
      san.datYawDa((gocDo * Math.PI) / 180, tucThi);
    },
    datGocTren(g) {
      gocTren = g;
      const tren = pc.boPhan.nhomTren;
      if (tren) tren.visible = g != null;
      pc.datGocTren(g ?? 0);
      apDa();
    },
    datSang(s) {
      sang = s;
      apDa();
    },
    datCau(bat) {
      cau.visible = bat;
      datCau();
      san.ve();
    },
    bac: () => san.bac(),
    huy() {
      theo();
      cau.removeFromParent();
      cau.geometry.dispose(); // vật liệu thuỷ tinh là của sân khấu (cache), không dispose
      san.huy();
    },
  };
}
