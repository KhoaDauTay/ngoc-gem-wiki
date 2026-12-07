// Đèn bàn thẩm định và đèn Kho (đặc tả mỹ thuật mục 3.2, V15 P2).
// Bàn: một SpotLight ấm duy nhất đổ bóng (35°, penumbra 0,6) chiếu chéo trên-trái, một fill trung tính 0,25; môi
// trường studio (moi-truong.ts) lo phần sáng dịu, nên bỏ HemisphereLight và các PointLight thừa của V14, kể cả đèn
// loé tự quay (điểm loé giờ theo góc xoay của người chơi, src/3d/da/diem-loe.ts). Không đèn nào tự chuyển động.
// Rig UV: đèn bàn tắt trong 120 ms, môi trường còn 0,05, ánh tím bão hoà thấp không sáng hơn phần đá phát quang.
// Đợt hiệu ứng 3D (mục 3.8): ánh UV là SpotLight đặt ngay dưới cửa Wood của đèn ở tư thế dùng (bo-cuc.ts TU_THE_DUNG.uv),
// nón 25°, penumbra 0,8, không đổ bóng, bật/tắt bằng intensity (không đổi số đèn: không biên dịch lại). Ngoài nón
// không có ánh tím: bàn quanh đá tối, chỉ vệt tròn trên nỉ (den-uv.ts) và đá phát quang sáng.
// Kính phân cực: đèn dưới (nguồn sáng xuyên qua kính) theo độ sáng giữa hai kính. Số đèn không đổi theo chế độ
// (chỉ đổi cường độ) để không biên dịch lại shader khi chọn dụng cụ.
// v4 (3D-Đ10) bậc Thấp: chỉ giữ đèn bàn và fill. Ánh UV và đèn dưới phân cực ẩn hẳn (visible = false: three không đếm
// đèn ẩn, mỗi fragment bớt hai đèn); phần sáng đó do emissive của hieu-ung/index.ts lo (đường Thấp đã có) cùng vệt
// trên nỉ của den-uv.ts. Số đèn chỉ đổi khi đổi bậc (renderer biên dịch lại một lần); trong một bậc vẫn cố định.
// Kho: spot rọi từ trên pha màu đá 25%, fill yếu, viền sau, quầng màu đá sau viên đá trên nền tối.
import * as THREE from 'three';
import type { Bac, MaDungCu, NguCanh, PhanCanh, SongUV } from '../hop-dong';
import type { BoLerp } from './hoat-canh';
import { CUONG_DO_MT } from './moi-truong';

/** Màu ống đèn UV theo sóng (tím: sóng dài, lam: sóng ngắn); dùng cho ống đèn của dụng cụ. */
export const ONG_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#9a6bff'), ngan: new THREE.Color('#6fb0ff') };
/** Ánh của đèn UV lên cảnh: bão hoà thấp hơn ống đèn (đá phát quang phải là chỗ màu nhất). */
export const ANH_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#7f6aa8'), ngan: new THREE.Color('#6a82a6') };

/** Cường độ đích của từng đèn theo chế độ. */
const DEN = {
  ban: 90, banPhanCuc: 20, banToi: 0,
  fill: 0.25, fillPhanCuc: 0.03, fillToi: 0,
  mtPhanCuc: 0.08, mtToi: 0.05,
  uv: 1.6, // SpotLight cách mẫu ≈ 1,6 (PointLight cũ 2,2 ở ≈ 1,9): giữ độ rọi trên đá như V15
} as const;
/** Hằng thời gian (1/s) của lerp đèn: 25/s ≈ 120 ms tới 95%, cho đèn bàn tắt khi bật UV. */
const NHANH = 25;
const KICH_BONG: Record<Bac, number> = { cao: 1024, vua: 512, thap: 512 };
/**
 * Chùm UV (quy ước trình bày, quyết định 8): gốc ngay dưới cửa Wood của đèn ở tư thế dùng (thân ở y 2,05, z 0,15; cửa
 * Wood ở −0,135 cục bộ), rọi thẳng xuống tâm mẫu. Góc nửa nón 25° phủ đá và nhẫn (bán kính ≈ 0,7 ở mặt lót).
 */
export const DEN_UV = { goc: [0, 1.9, 0.15] as const, dich: [0, 0.3, 0] as const, nuaNon: 25, penumbra: 0.8, xa: 6 } as const;

const hsl = { h: 0, s: 0, l: 0 };

export type DenBan = PhanCanh & {
  datCheDo(ma: MaDungCu | null, uv: { bat: boolean; song: SongUV }, sangPC: number): void;
  denBan: THREE.SpotLight;
  fill: THREE.DirectionalLight;
  /** Ánh UV: SpotLight dưới cửa Wood, rọi xuống mẫu (target ở DEN_UV.dich). */
  denUv: THREE.SpotLight;
  denDuoi: THREE.PointLight;
  /**
   * Phần đèn của vòng vẽ (gọi mỗi khung từ ban/index.ts; giữ chữ ký V14). Lerp qua bộ lerp của bàn để vòng vẽ biết
   * còn động hay không. Tham số t không còn dùng (không đèn tự quay). Nếu đã gọi datCheDo thì dùng trạng thái đó.
   */
  capNhatV14(cheDo: MaDungCu | 'nghi', toi: boolean, sangPC: number, t: number, l: BoLerp, k: number): void;
  /** v7 3D-2: hướng thế giới từ điểm `tu` (tâm viên đá) tới đèn bàn, ghi vào out (chưa chuẩn hoá). */
  huongChinh(tu: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
};

/** Vị trí thế giới của đèn (đèn có thể là con của nhóm khác). */
const _viTri = new THREE.Vector3();
const huongToi = (den: THREE.Light, tu: THREE.Vector3, out: THREE.Vector3) =>
  out.copy(den.getWorldPosition(_viTri)).sub(tu);

type NguCanhCoBac = NguCanh & { khiDoiBac?(cb: (b: Bac) => void): void };

export function taoDenBan(nc: NguCanhCoBac): DenBan {
  const { canh } = nc;
  const denBan = new THREE.SpotLight('#ffc996', DEN.ban, 16, THREE.MathUtils.degToRad(35), 0.6, 1.6);
  denBan.position.set(-1.6, 6, 2.4);
  denBan.target.position.set(0, 0.4, 0);
  denBan.castShadow = true;
  denBan.shadow.bias = -0.0005;
  denBan.shadow.normalBias = 0.01;
  denBan.shadow.radius = 3;
  // Hộp chiếu bóng chỉ ôm vùng bàn (3–9 đơn vị từ đèn). SpotLightShadow tự gán far = light.distance (16) mỗi lần cập
  // nhật, nên tạm đổi distance trong lúc tính ma trận bóng; ánh sáng vẫn dùng distance 16.
  denBan.shadow.camera.near = 3;
  denBan.shadow.camera.far = 9;
  {
    const sh = denBan.shadow;
    const goc = sh.updateMatrices.bind(sh);
    sh.updateMatrices = (l: THREE.SpotLight) => {
      const d = l.distance;
      l.distance = 9;
      goc(l);
      l.distance = d;
    };
  }
  const datKichBong = (b: Bac) => {
    const n = KICH_BONG[b];
    if (denBan.shadow.mapSize.x === n) return;
    denBan.shadow.mapSize.set(n, n);
    denBan.shadow.map?.dispose();
    denBan.shadow.map = null; // three tạo lại map đúng cỡ ở lần vẽ bóng kế
    nc.yeuCauBong();
  };
  datKichBong(nc.bac);
  canh.add(denBan, denBan.target);

  const fill = new THREE.DirectionalLight('#f2efe9', DEN.fill);
  fill.position.set(2.5, 2.5, 4);
  canh.add(fill);

  const denUv = new THREE.SpotLight(ANH_UV.dai, 0, DEN_UV.xa, THREE.MathUtils.degToRad(DEN_UV.nuaNon), DEN_UV.penumbra, 2);
  denUv.position.set(...DEN_UV.goc);
  denUv.target.position.set(...DEN_UV.dich);
  denUv.castShadow = false;
  canh.add(denUv, denUv.target);
  const denDuoi = new THREE.PointLight('#fff8ee', 0, 5);
  denDuoi.position.set(0, 0.2, 0);
  canh.add(denDuoi);

  /** Bậc Thấp: ẩn đèn UV và đèn dưới (đổi số đèn: chỉ làm khi đổi bậc). */
  const apBacDen = (b: Bac) => {
    const hien = b !== 'thap';
    denUv.visible = hien;
    denDuoi.visible = hien;
    denUv.userData.anTheoBac = denDuoi.userData.anTheoBac = !hien; // hieu-nang.ts không thử bật khi biên dịch sẵn
  };
  apBacDen(nc.bac);

  /** Trạng thái do datCheDo đặt (null = chưa ai gọi, dùng tham số của capNhatV14). */
  let tt: { ma: MaDungCu | null; uv: { bat: boolean; song: SongUV }; sangPC: number } | null = null;

  const doiBac = (b: Bac) => { datKichBong(b); apBacDen(b); };
  nc.khiDoiBac?.(doiBac);

  return {
    denBan, fill, denUv, denDuoi,
    datCheDo(ma, uv, sangPC) {
      tt = { ma, uv: { bat: uv.bat, song: uv.song }, sangPC };
      denUv.color.copy(ANH_UV[uv.song]);
      nc.yeuCauVe();
    },
    capNhatV14(cheDo, toi, sangPC, _t, l, k) {
      if (tt) {
        cheDo = tt.ma ?? 'nghi';
        toi = cheDo === 'uv' && tt.uv.bat;
        sangPC = tt.sangPC;
      }
      const pc = cheDo === 'phan-cuc';
      // Đèn bàn và môi trường đổi nhanh (≈120 ms) khi bật/tắt UV; còn lại theo nhịp chung k của bàn.
      const dt = k >= 1 ? 1 : -Math.log(1 - k) / 7; // suy ra dt từ k = 1 − e^(−7·dt)
      const kN = k >= 1 ? 1 : 1 - Math.exp(-dt * NHANH);
      const { L } = l;
      denBan.intensity = L(denBan.intensity, toi ? DEN.banToi : pc ? DEN.banPhanCuc : DEN.ban, kN);
      fill.intensity = L(fill.intensity, toi ? DEN.fillToi : pc ? DEN.fillPhanCuc : DEN.fill, kN);
      canh.environmentIntensity = L(canh.environmentIntensity, toi ? DEN.mtToi : pc ? DEN.mtPhanCuc : CUONG_DO_MT.ban, kN);
      denUv.intensity = L(denUv.intensity, toi ? DEN.uv : 0, k);
      if (toi) {
        // Ánh tím bão hoà thấp, kể cả khi lớp ghép đặt lại màu bão hoà của ống đèn.
        denUv.color.getHSL(hsl);
        if (hsl.s > 0.3) denUv.color.setHSL(hsl.h, 0.3, Math.min(hsl.l, 0.55));
      }
      denDuoi.intensity = pc ? 2 + sangPC * 10 : 0;
    },
    doiBac,
    huongChinh: (tu, out) => huongToi(denBan, tu, out),
    huy() {
      canh.remove(denBan, denBan.target, fill, denUv, denUv.target, denDuoi);
      denBan.dispose();
      fill.dispose();
      denUv.dispose();
      denDuoi.dispose();
    },
  };
}

/**
 * Màu (sRGB, 0–1) của nguồn bức xạ vật đen ở nhiệt độ màu K, xấp xỉ theo khớp đường cong của Tanner Helland
 * (1000–40000 K). 6500 K ≈ trắng, 2800 K ≈ cam vàng của đèn sợi đốt. Quy ước trình bày (v5 3D-Đ13).
 */
export function mauNhietDo(k: number): [number, number, number] {
  const t = (Number.isFinite(k) ? Math.min(40000, Math.max(1000, k)) : 6500) / 100;
  const chan = (x: number) => Math.min(255, Math.max(0, x)) / 255;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  return [chan(r), chan(g), chan(b)];
}
/** Nhiệt độ màu đèn Kho theo nguồn sáng (v5 3D-Đ13): đèn ngày, đèn vàng (sợi đốt). */
export const NHIET_DO_KHO = { ngay: 6500, vang: 2800 } as const;

/** Quầng sáng sau viên đá (canvas gradient tròn, tô màu bằng color của SpriteMaterial). */
function taoQuang(): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const vl = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false });
  const s = new THREE.Sprite(vl);
  s.renderOrder = -1;
  return s;
}

/**
 * Đèn khung xem trước của Kho: "sân khấu tối đèn rọi màu đá". Spot từ trên (ánh trắng pha màu đá 25%), fill yếu
 * phía trước, viền sau, quầng màu đá sau viên đá. Viên đá đặt quanh gốc toạ độ, máy quay nhìn từ +z (P6).
 * Đèn đứng yên (không tự quay, kể cả khi không giảm chuyển động): chuyển động là việc của viên đá.
 */
export function taoDenKho(nc: NguCanh): PhanCanh & {
  datMau(mau: string): void;
  /** v5 3D-Đ13: 0 = đèn ngày (6500 K), 1 = đèn vàng (2800 K); giữa thì trộn. Chỉ đổi màu đèn (không biên dịch lại). */
  datNguonSang(t: number): void;
  quang: THREE.Sprite;
  /** v7 3D-2: hướng thế giới từ điểm `tu` (tâm viên đá) tới đèn rọi, ghi vào out (chưa chuẩn hoá). */
  huongChinh(tu: THREE.Vector3, out: THREE.Vector3): THREE.Vector3;
} {
  const { canh } = nc;
  const trang = new THREE.Color('#ffffff');
  const tmp = new THREE.Color();
  /** Màu nguồn sáng (tuyến tính) nhân vào mọi đèn Kho. */
  const nguon = new THREE.Color('#ffffff');
  // Cân trắng theo 6500 K: đèn ngày giữ đúng màu cũ (trắng), đèn vàng = tỉ lệ từng kênh 2800 K / 6500 K.
  const ngay = new THREE.Color().setRGB(...mauNhietDo(NHIET_DO_KHO.ngay), THREE.SRGBColorSpace);
  const vang = new THREE.Color().setRGB(...mauNhietDo(NHIET_DO_KHO.vang), THREE.SRGBColorSpace);
  vang.setRGB(vang.r / Math.max(ngay.r, 1e-3), vang.g / Math.max(ngay.g, 1e-3), vang.b / Math.max(ngay.b, 1e-3));
  ngay.setRGB(1, 1, 1);
  const ro = new THREE.SpotLight('#ffffff', 40, 12, THREE.MathUtils.degToRad(28), 0.55, 1.6);
  ro.position.set(0.6, 5, 1.2);
  ro.target.position.set(0, 0, 0);
  ro.castShadow = nc.renderer.shadowMap.enabled;
  if (ro.castShadow) {
    ro.shadow.mapSize.set(512, 512);
    ro.shadow.radius = 4;
    ro.shadow.bias = -0.0005;
    ro.shadow.camera.near = 2;
    ro.shadow.camera.far = 8;
  }
  canh.add(ro, ro.target);
  const fill = new THREE.DirectionalLight('#ffffff', 0.35);
  fill.position.set(-2, 1.2, 4);
  canh.add(fill);
  const vien = new THREE.DirectionalLight('#ffffff', 1.1);
  vien.position.set(-2.5, 1.5, -3);
  canh.add(vien);
  const quang = taoQuang();
  quang.position.set(0, 0.15, -1.6);
  quang.scale.setScalar(4.2);
  // Tắt: sprite trong suốt sau đá hoà lên mặt đá trong suốt (đá không ghi độ sâu) thành màng màu đục; nền canvas
  // của Kho (xem-truoc.ts veNen) đã vẽ quầng màu đá. Giữ đối tượng để không đổi API.
  quang.visible = false;
  canh.add(quang);

  const apMau = () => {
    ro.color.copy(trang).lerp(tmp, 0.25).multiply(nguon);
    vien.color.copy(trang).lerp(tmp, 0.35).multiply(nguon);
    fill.color.copy(nguon);
  };

  return {
    quang,
    huongChinh: (tu, out) => huongToi(ro, tu, out),
    datMau(mau: string) {
      tmp.set(mau);
      apMau();
      (quang.material as THREE.SpriteMaterial).color.copy(tmp);
      nc.yeuCauVe();
    },
    datNguonSang(t: number) {
      const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
      nguon.lerpColors(ngay, vang, k);
      apMau();
      nc.yeuCauVe();
    },
    huy() {
      canh.remove(ro, ro.target, fill, vien, quang);
      ro.dispose();
      fill.dispose();
      vien.dispose();
      const vl = quang.material as THREE.SpriteMaterial;
      vl.map?.dispose();
      vl.dispose();
    },
  };
}
