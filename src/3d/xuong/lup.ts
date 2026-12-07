// Lớp 3D của kính lúp 10× trong Xưởng (src/xuong/dung-cu/kinh-lup.ts nạp lười). Một sân khấu Xưởng (san-khau.ts)
// cho một viên đá, nhìn gần từ trên như qua thị kính; lớp bao thể theo độ sâu của bàn (da/bao-the.ts, chỉ import):
// ba lớp, lớp lệch tiêu cự thì nhoè, đèn bút trường tối / trường sáng (HUONG_DEN_BUT). Kiểu bao thể do trang suy
// từ chữ bài (kieuBaoThe); hình chỉ minh hoạ, chữ bài là dữ kiện. Kéo ngang = xoay đá.
// v8 3D-6: hiện tượng của đá (ô loé opal, dải mắt mèo) theo hướng đèn bút của trường đang chọn (san.datNguonDen),
// cùng hằng HUONG_DEN_BUT với kính lúp của bàn; đổi trường chỉ đổi uniform.
import * as THREE from 'three';
import { taoSanKhau, type DaSanKhau, type DaTrenSan } from './san-khau';
import { taoBaoThe, type BaoTheV14, type TruongSang } from '../da/bao-the';
import { hatGiong, type KieuBaoThe } from '../hop-dong';
import { huongDenButXuong } from './thuan';

export type DaLup = DaSanKhau & { baoThe: KieuBaoThe[]; catKhaiRo: boolean; kim3Huong?: boolean };

export type Lup3D = {
  khung: HTMLElement;
  datDa(d: DaLup): Promise<void>;
  /** Núm lấy nét 0–100 (50 = lớp giữa rõ). */
  datTieuCu(z: number): void;
  datTruong(t: TruongSang): void;
  datGoc(gocDo: number, tucThi?: boolean): void;
  huy(): void;
};

const NEN_SANG = new THREE.Color('#d9dcd6');
const hatSlug = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

export function dungLup3D(cha: HTMLElement, o: { khiXoay(gocDo: number): void; nhan?: string }): Lup3D {
  const san = taoSanKhau(cha, {
    keo: 'da',
    san: false,
    quyDao: { nhin: [0, 0.6, 0], ngang: 0, cao: 0.95, cach: 3.6 },
    // cachMin 1,8: phóng gần nhất vẫn ở ngoài khối đá (bán kính ~1), không cắt vào đá (kế hoạch #16).
    gioiHan: { caoMin: 0.2, caoMax: 1.45, cachMin: 1.8, cachMax: 6 },
    nhan: o.nhan ?? 'Đá nhìn qua kính lúp. Kéo ngang hoặc dùng phím mũi tên để xoay đá, phím cộng trừ để phóng.',
  });
  let da: DaTrenSan | null = null;
  let bt: BaoTheV14 | null = null;
  let tieuCu = 50;
  let truong: TruongSang = 'toi';
  let yawBao = Number.NaN;
  let nenToi: THREE.Scene['background'] = san.canh.background;
  const qMay = new THREE.Quaternion();
  const mangQ = [0, 0, 0, 1];
  san.datNguonDen((out) => {
    san.may.getWorldQuaternion(qMay);
    mangQ[0] = qMay.x; mangQ[1] = qMay.y; mangQ[2] = qMay.z; mangQ[3] = qMay.w;
    return out.set(...huongDenButXuong(truong, mangQ));
  });

  const theo = san.them({
    capNhat(dt, t) {
      const y = san.yawDa();
      if (y !== yawBao) {
        yawBao = y;
        o.khiXoay(((((y * 180) / Math.PI) % 360) + 360) % 360);
      }
      if (bt) {
        // Không cửa sổ góc: bao thể khối luôn hiện, chỉ nhoè theo nét; mặt phản xạ tự loé theo góc trong bao-the.ts.
        bt.datHien(1);
        bt.capNhatV14(y);
        return bt.capNhat?.(dt, t) ?? false;
      }
      return false;
    },
    doiBac(b) { bt?.doiBac(b); },
    huy() { /* bt dọn ở datDa / huy */ },
  });

  function apNen() {
    if (truong === 'sang') {
      if (san.canh.background !== NEN_SANG) nenToi = san.canh.background;
      san.canh.background = NEN_SANG;
    } else if (san.canh.background === NEN_SANG) san.canh.background = nenToi;
    san.ve();
  }

  return {
    khung: san.khung,
    async datDa(d) {
      const moi = await san.datDa(d, { tiLe: 1, bong: false });
      if (!moi) return;
      bt?.huy();
      bt = null;
      da = moi;
      const goc = new THREE.Group();
      goc.position.copy(moi.mesh.position); // toạ độ khối: bao thể theo mặt bàn (dinh) của khối
      moi.xoay.add(goc);
      bt = taoBaoThe(san.nguCanh, d.baoThe, d.catKhaiRo, moi.khoi, hatGiong(hatSlug(d.slug)), d.mau, {
        ri: moi.ts.ior, luongChiet: moi.ts.luongChiet ?? null, nhanDoi: moi.ts.nhanDoi ?? false, kim3Huong: !!d.kim3Huong,
      });
      bt.datTieuCu(tieuCu);
      bt.datTruong(truong);
      bt.datHien(1);
      goc.add(bt.nhom);
      void bt.chuanBi().then(() => san.ve());
      san.vuaKhung(moi.mesh, 0.9, true);
      san.ve();
    },
    datTieuCu(z) { tieuCu = z; bt?.datTieuCu(z); san.ve(); },
    datTruong(t) { truong = t; bt?.datTruong(t); apNen(); },
    datGoc(g, tucThi = true) { san.datYawDa((g * Math.PI) / 180, tucThi); },
    huy() {
      void da;
      theo();
      if (san.canh.background === NEN_SANG) san.canh.background = nenToi;
      bt?.huy();
      bt = null;
      san.huy();
    },
  };
}
