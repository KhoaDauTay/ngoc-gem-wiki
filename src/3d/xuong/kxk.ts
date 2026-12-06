// Lớp 3D của khúc xạ kế trong Xưởng (src/xuong/dung-cu/khuc-xa-ke.ts nạp lười). Ghép sân khấu Xưởng (san-khau.ts)
// với mô hình khúc xạ kế của bàn (ban/dung-cu/khuc-xa-ke.ts, chỉ import): đá úp mặt bàn lên bán trụ, giọt dầu loang
// khi nhỏ, đèn natri / trắng, vòng kính phân cực ở thị kính, núm thang theo số đọc. Kéo ngang = xoay đá trên lăng kính.
// Vạch bóng do trang tính (vachKhucXa) và vẽ ở thị kính 2D; ở đây không có số.
import { taoSanKhau, type DaSanKhau, type DaTrenSan } from './san-khau';
import { dungKhucXaKe, MAT_LANG_KINH } from '../ban/dung-cu/khuc-xa-ke';

export type Kxk3D = {
  khung: HTMLElement;
  datDa(d: DaSanKhau): Promise<void>;
  /** Góc xoay đá trên lăng kính (độ). */
  datGoc(gocDo: number, tucThi?: boolean): void;
  datDen(d: 'natri' | 'trang'): void;
  /** Có dầu tiếp xúc (giọt hiện, loang khi vừa nhỏ). */
  datDau(co: boolean, vuaNho?: boolean): void;
  /** Kính phân cực ở thị kính: góc (độ) hoặc null = tháo. */
  datKinhPhanCuc(gocDo: number | null): void;
  /** Núm thang theo số đọc. */
  datChi(n: number): void;
  huy(): void;
};

/** Tỉ lệ đá trên lăng kính (mặt lăng kính rộng ~0,5; khối đá bán kính ~1). */
const TI_LE_DA = 0.2;

export function dungKxk3D(cha: HTMLElement, o: { khiXoay(gocDo: number): void }): Kxk3D {
  const san = taoSanKhau(cha, {
    keo: 'da',
    quyDao: { nhin: [0.1, 0.55, 0], ngang: 0.25, cao: 0.6, cach: 5 },
    gioiHan: { caoMin: 0.1, caoMax: 1.4 },
    nhan: 'Khúc xạ kế. Kéo ngang hoặc dùng phím mũi tên để xoay đá trên lăng kính, phím cộng trừ để phóng.',
  });
  const kx = dungKhucXaKe(san.nguCanh, san.vatLieu);
  san.datDungCu(kx, { trangThai: 'dang-dung' });
  kx.vlDenNatri.emissiveIntensity = 3;
  const giot = kx.boPhan.giot;
  if (giot) giot.visible = false;
  san.vuaKhung(null, 1.05, true);

  let da: DaTrenSan | null = null;
  let yawBao = Number.NaN;
  const theo = san.them({
    capNhat() {
      const y = san.yawDa();
      if (y !== yawBao) {
        yawBao = y;
        o.khiXoay(((((y * 180) / Math.PI) % 360) + 360) % 360);
      }
      return false;
    },
    huy() { /* không giữ gì */ },
  });

  return {
    khung: san.khung,
    async datDa(d) {
      const moi = await san.datDa(d, { tiLe: TI_LE_DA, nhuomNen: false, bong: false });
      if (!moi) return;
      moi.xoay.rotation.x = Math.PI; // úp mặt bàn xuống lăng kính
      moi.nhom.position.set(0, MAT_LANG_KINH + moi.nuaCao * TI_LE_DA, 0);
      da = moi;
      san.ve();
    },
    datGoc(g, tucThi = true) { san.datYawDa((g * Math.PI) / 180, tucThi); },
    datDen(d) { kx.datDen(d); kx.vlDenNatri.emissiveIntensity = 3; san.ve(); },
    datDau(co, vuaNho = false) {
      if (giot) giot.visible = co;
      if (co && vuaNho) kx.cham();
      san.ve();
    },
    datKinhPhanCuc(g) { kx.datKinhPhanCuc(g); },
    datChi(n) { kx.datChi(n); },
    huy() {
      void da;
      theo();
      san.huy();
    },
  };
}
