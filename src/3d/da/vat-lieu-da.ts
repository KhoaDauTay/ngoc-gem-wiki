// Vật liệu viên đá. Đường chính là MeshPhysicalMaterial (mọi bậc, cũng là fallback của khúc xạ BVH):
//   - bậc Cao: màu đá trong suốt nằm ở độ hấp thụ (attenuation, transmission); attenuationDistance tự bù theo tỉ lệ
//     hiển thị nên ruby, sapphire, ngọc lục bảo giữ màu khi đổi từ toàn bàn sang kính lúp (datTiLe để ép tay);
//   - bậc Vừa, Thấp: không transmission (không render target); phần đi xuyên đá là khúc xạ giả (khuc-xa-gia.ts):
//     tia nảy trên mặt giác thật của khối, đọc môi trường 1–3 lần, hấp thụ theo quãng (Thấp: nhuộm một mức);
//   - tán sắc = dispersionTuBG(số B–G trong bài, chiết suất); bài không có số → 0 (không bịa);
//   - mọi vá shader của đá gom ở đây, một customProgramCacheKey, uniform khai báo sẵn (quyết định 7): bật/tắt chế
//     độ không biên dịch lại. Phát quang có chiều sâu: uPQHuong (0 = emissive phẳng như cũ), uPQDen;
//   - cabochon: thân mờ, clearcoat, ánh sáng "quấn" (wrap) giả tán xạ dưới bề mặt; mắt mèo, sao qua hieu-ung.ts;
//     opal (phản sắc theo ô), ánh trăng, ánh labrador (ts.anhLabrador) cũng qua hieu-ung.ts (v5 3D-Đ12), không iridescence/sheen;
//   - đổi màu theo nguồn sáng (v5 3D-Đ13, ts.doiMau): datNguonSang trộn màu hấp thụ và màu thân giữa hai màu bài ghi;
//   - cabochon bán trong (v4 3D-Đ8, ts.banTrong: bài ghi khoảng "bán trong … đục"): màu khuếch tán theo độ dày vòm t(r)
//     (Beer–Lambert, mép mỏng nhạt sáng, tâm dày đậm) cộng ánh xuyên sau ở chỗ mỏng; Thấp chỉ sáng mép. Khoá thêm `bt`;
//   - khối thô (3D-Đ3): vân mặt theo dạng (sọc, hố tam giác, mòn, vỡ vỏ sò) vá trong không gian cục bộ, đầu vỡ (aVo)
//     nhám 0,6 và ít truyền qua; shader ở hinh-tho.ts (vaShaderTho), khoá thêm `tho:<vanMat>`, đổi bậc chỉ đổi uniform;
//   - giữa hai kính phân cực (Cao, Vừa): tắt khúc xạ, thân đá tối nhưng GIỮ phản chiếu Fresnel của mặt (#4,
//     envMapIntensity × PC_MT 0,6): ở góc tắt vẫn thấy mép giác; độ sáng/tối là lượt vẽ cộng
//     sáng phan-cuc-da.ts (θ đọc từ ma trận, góc tấm trên, đường sáng qua giác). Thấp: emissive do hieu-ung/index.ts
//     (lớp ghép gọi hu.phanCuc; ở đây không ghi emissive nữa, quyết định 6), mặt đá đổi màu theo độ sáng;
//   - dưới đèn UV: tắt khúc xạ; emissive do hieu-ung/index.ts ghi (một chủ emissive, quyết định 6), ở đây không ghi;
//   - đa sắc (bài ghi): màu hấp thụ theo hướng nhìn trong hệ trục tinh thể (capNhatDaSac; Cao BVH, Vừa khúc xạ giả);
//   - soi kính lúp (#18): datMoDa nhoè riêng viên đá khi lệch nét ở bậc Vừa/Thấp (cộng roughness, nhoè môi trường đọc
//     qua đá; bậc Cao đã có CoC nên bỏ qua); datTruongLup đổi nền sau đá (trường tối gần đen, trường sáng đĩa đèn);
//   - hạ chất lượng (datMucHa, hieu-nang.ts gọi khi khung chậm): 1 tắt nhân đôi BVH, 2 soi lúp vẫn 3 bước sóng,
//     3 bỏ BVH và transmission: bậc Cao vẽ đá bằng khúc xạ giả như Vừa (không RT khúc xạ).
// Bậc Cao + đá giác trong suốt: thử khúc xạ BVH (khuc-xa-bvh.ts, import động, chunk riêng); lỗi thì giữ MeshPhysical.
// Mesh chỉ đổi sang shader BVH sau khi shader đã biên dịch cho đúng cảnh (đèn, bóng, đích vẽ; v2 3D-Đ2).
//
// Thứ tự vẽ (chế độ tập trung, bao thể theo độ sâu): viên đá KHÔNG ghi độ sâu khi còn nhìn xuyên được
// (đá trong suốt ở danh sách transmissive, đá đục và shader BVH ở danh sách trong suốt), nên bao thể bên trong
// (bao-the.ts, depthTest: true) vẫn bị nhẫn, chấu, dụng cụ che đúng chiều sâu mà không bị mặt đá che.
// Sau bao thể, một "nắp độ sâu" (mesh con chỉ ghi depth, renderOrder LOP.NAP đặt thẳng trên mesh, groupOrder 0) điền lại
// độ sâu mặt trước của đá, để nhãn và mọi thứ vẽ sau nằm phía sau mẫu bị mẫu che.
import * as THREE from 'three';
import { LOP, type Bac, type DaSac3D, type KhoiDa, type MaDungCu, type NguCanh, type ThongSoDa, type VatLieuDa } from '../hop-dong';
import type { BoLerp } from '../nen/hoat-canh';
import type { TruongSang } from './lop-bao-the';
import { dispersionTuBG } from './tan-sac';
import { ganHieuUng, type HieuUngVatLieu } from './hieu-ung';
import { GLSL_BAN_TRONG_XUYEN, IOR_VE_KHI_THIEU, maTruong, mauHapThu, taoBanTrong, taoKhucXaGia } from './khuc-xa-gia';
import { CAB } from './hinh';
import { taoLuotPhanCuc, type LuotPhanCuc } from './phan-cuc-da';
import type { KhucXaBvh } from './khuc-xa-bvh';
import { bienDichTruoc, dangKyBienThe } from '../hieu-nang';
import { uniformTho, vaShaderTho, vanMatCua } from './hinh-tho';

const TRANG = new THREE.Color('#fff');
/** Cự ly hấp thụ ở tỉ lệ 1 (đơn vị cục bộ của đá). 0,8 ở tỉ lệ 0,62 của V14 → giữ màu V14 ở góc toàn bàn. */
const CU_LY_GOC = 1.29;
/**
 * Giữa hai kính phân cực (Cao, Vừa): mặt đá còn bao nhiêu màu và phản chiếu môi trường (quy ước trình bày). #4: giữ
 * phản chiếu Fresnel (0,3 → 0,6) để ở góc tắt vẫn thấy mép giác; màu thân hạ 0,1 → 0,06 để phần khuếch tán (cũng nhân
 * envMapIntensity) không sáng thêm: thân đá vẫn tối.
 */
export const PC_MAU = 0.06;
export const PC_MT = 0.6;
/** Lệch nét hẳn (moDa = 1) cộng thêm bao nhiêu roughness vào mặt đá (bậc Vừa/Thấp; quy ước trình bày). */
export const MO_DA_NHAM = 0.35;
/** Độ "quấn" ánh sáng của cabochon (giả tán xạ dưới bề mặt). */
const WRAP = 0.4;
/**
 * 3D-Đ8: kiểu cắt dùng vòm CAB được nhuộm theo độ dày khi bài ghi bán trong. Không gồm `cabochon-van` (malachite,
 * ngọc lam: vân đục là chính, giữ như cũ) và opal (đã có lớp phản sắc riêng).
 */
const KIEU_BAN_TRONG = new Set(['cabochon', 'anh-trang', 'mat-meo', 'sao']);
/**
 * ThongSoDa kèm các cờ hop-dong.ts chưa khai báo (bàn và Kho điền khi DaGame có): banTrong (v4 3D-Đ8), anhLabrador
 * (v5 3D-Đ12: bài ghi ánh labrador), doiMau (v5 3D-Đ13: hai màu bài ghi dưới đèn ngày / đèn vàng, mã sRGB).
 */
export type ThongSoDaBT = ThongSoDa & { banTrong?: boolean; anhLabrador?: boolean; doiMau?: DoiMau3D };
/** Hai màu đổi theo nguồn sáng (v5 3D-Đ13), mã sRGB đọc từ câu của bài (bang-kiem-dinh.ts doiMauTuBai). */
export type DoiMau3D = { ngay: string; vang: string };
/** Hex hợp lệ "#rrggbb" (dữ liệu từ ngoài vào: sai thì coi như không có đổi màu). */
const laHex = (h: unknown): h is string => typeof h === 'string' && /^#[0-9a-f]{6}$/iu.test(h);

export type CheDoDa = 'thuong' | 'phan-cuc' | 'uv';

export type VatLieuDaV14 = VatLieuDa & {
  /** Vật liệu MeshPhysical (mesh dựng bằng vật liệu này; khi BVH sẵn sàng, mesh được đổi sang shader BVH tự động). */
  vatLieu: THREE.MeshPhysicalMaterial;
  /** Độ trong gốc (0 = đục), mọi bậc: bậc Cao là transmission, Vừa/Thấp là mức khúc xạ giả. */
  truyenQuaGoc: number;
  mauGoc: THREE.Color;
  /** Màu bề mặt đá trong suốt (gần trắng). */
  mauBeMat: THREE.Color;
  /** Màu phát sáng giữa hai kính phân cực. */
  mauPC: THREE.Color;
  /** Vật liệu đang gắn trên mesh (MeshPhysical hoặc shader BVH). */
  readonly vatLieuHien: THREE.Material;
  /**
   * Gắn mesh của viên đá: đặt renderOrder, thêm nắp độ sâu, cho phép đổi sang shader BVH.
   * Không gọi thì tự gắn ở khung vẽ đầu tiên (qua onBeforeRender).
   */
  ganMesh(m: THREE.Mesh): void;
  /** Nhánh vật liệu đá của vòng vẽ V14 (vẫn dùng được; tương đương datCheDo + capNhat). */
  capNhatV14(o: { cheDo: MaDungCu | 'nghi'; toi: boolean; uvCoMau: boolean; mauUv: THREE.Color; sangPC: number; k: number; l: BoLerp }): void;
  /** Có hiệu ứng mắt mèo / sao không (thông tin cho lớp ghép). */
  hieuUng: boolean;
  /**
   * Phát quang có chiều sâu (3.8): emissive × mix(1, max(N·L,0)·(1 − 0,4·Fresnel), muc). muc 0 = phẳng như cũ.
   * huongDen: hướng thế giới từ đá tới đèn UV (không cần chuẩn hoá). Chỉ đổi uniform, không biên dịch lại.
   */
  datPhatQuangSau(muc: number, huongDen?: THREE.Vector3): void;
  /** v7 3D-2 (hop-dong.ts VatLieuDa.datHuongDen): hướng tới đèn chủ đạo cho mắt mèo, sao, opal, ánh trăng. */
  datHuongDen(huong: THREE.Vector3): void;
  /**
   * Gọi sau khi biên dịch (chuanBiCanh): chương trình của đá không chạy được (GPU không nhận vá khúc xạ giả) thì bỏ
   * vá, về MeshPhysical không transmission như bậc Thấp cũ. Trả false khi đã phải hạ.
   */
  kiemBienDich(r: THREE.WebGLRenderer): boolean;
  /** Đa sắc (3.6): màu đá theo hướng nhìn. null = tắt. Chỉ đổi uniform. */
  capNhatDaSac(ds: DaSac3D | null): void;
  /** Góc tấm phân cực trên (độ; 90 bắt chéo, 0 song song) cho lượt vẽ phân cực. */
  datGocTren(gocDo: number): void;
  /** Dụng cụ, nhẫn hay đèn quanh đá vừa đổi: bậc Cao chụp lại cảnh phản chiếu trong đá khi đá đứng yên. */
  canhDoi(): void;
  /** Biên dịch trước lượt vẽ phân cực (đỡ giật lần đầu mở kính phân cực). */
  chuanBi(): Promise<void>;
  /**
   * Hạ chất lượng vật liệu đá (kế hoạch 3.2 "Hạ bậc", thứ tự cố định): 0 đủ; 1 tắt nhân đôi cạnh đáy; 2 thêm: soi lúp
   * vẫn 3 bước sóng; 3 thêm: bỏ BVH và transmission, bậc Cao dùng khúc xạ giả. Gọi lại với số nhỏ hơn để nâng.
   */
  datMucHa(muc: number): void;
  /** Mức hạ đang áp (0–3). */
  readonly mucHa: number;
  /**
   * #18 nhoè riêng viên đá khi lệch nét (0 = nét, 1 = lệch hẳn). Chỉ có tác dụng ở bậc Vừa và Thấp (bậc Cao đã có CoC
   * của hậu kỳ). Chỉ đổi uniform/roughness, không biên dịch lại. Thôi soi lúp thì gọi lại với 0.
   */
  datMoDa(muc: number): void;
  /**
   * #18 nền sau đá khi soi lúp: 'toi' = trường tối (ánh sáng xuyên đá còn 0,15), 'sang' = trường sáng (đèn sau đá, tia
   * ló xuống thấy đĩa sáng đều), null = không soi lúp (như thường). Vừa/Thấp: khúc xạ giả; Cao: khúc xạ BVH.
   */
  datTruongLup(t: TruongSang | null): void;
  /** #17 hạt giống của ca: trục vệt căng ADR dưới kính phân cực. Chưa gọi thì băm theo màu + chiết suất. */
  datHatPC(hat: number): void;
  /**
   * v5 3D-Đ13: nguồn sáng 0 = đèn ngày, 1 = đèn vàng (giá trị giữa thì trộn). Đá có doiMau thì màu hấp thụ (khúc xạ
   * giả, BVH, attenuationColor) và màu thân trộn giữa hai màu bài ghi; đá không có thì không đổi gì. Chỉ đổi giá trị
   * uniform, không biên dịch lại. Trả true nếu đá có đổi màu.
   */
  datNguonSang(t: number): boolean;
  /** Đá có dữ liệu đổi màu theo nguồn sáng không. */
  readonly coDoiMau: boolean;
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Hàm tải BVH của từng vật liệu (taoVatLieuDa chờ nó). */
const TAI_BVH = new WeakMap<object, () => Promise<void>>();

/** Đá có được dùng shader khúc xạ BVH không (đá giác trong suốt, không mài tròn, không quá tối, không thô). */
export function hopKhucXa(ts: ThongSoDa, khoi: KhoiDa): boolean {
  if (ts.tho || khoi.mai) return false;
  const hsl = { h: 0, s: 0, l: 0 };
  new THREE.Color(ts.mau).getHSL(hsl, THREE.SRGBColorSpace);
  return hsl.l >= 0.12 && ts.kieu !== 'anh-trang' && ts.kieu !== 'opal';
}

/**
 * Dựng vật liệu ngay (đồng bộ). nc (tuỳ chọn) cho bậc chất lượng và khúc xạ BVH chạy nền ở bậc Cao:
 * có nc và bậc Cao thì shader BVH được tải lười, mesh đổi sang khi sẵn sàng (gọi nc.yeuCauVe()).
 */
export function taoVatLieuDaDongBo(ts: ThongSoDa, khoi: KhoiDa, nc?: NguCanh): VatLieuDaV14 {
  const { mai } = khoi;
  const laTho = ts.tho;
  // Đá thô có dạng tinh thể: mặt tinh thể tự nhiên bóng như thuỷ tinh, trong hơn; cuội mòn và cục vỡ thì mờ.
  const matTinhThe = laTho && !!ts.dangTho && ts.dangTho !== 'cuoi' && ts.dangTho !== 'khoi';
  const laCuoi = laTho && ts.dangTho === 'cuoi';
  let bac: Bac = nc?.bac ?? 'vua';
  const coNen = nc ? nc.canh.background != null : true; // Kho: nền trong suốt
  const mauGoc = new THREE.Color(ts.mau);
  const hsl = { h: 0, s: 0, l: 0 };
  mauGoc.getHSL(hsl, THREE.SRGBColorSpace); // độ sáng theo sRGB (như mắt thấy); V14 đo trong không gian tuyến tính nên đá lục, lam đậm bị coi là đen
  const toiDen = hsl.l < 0.12; // đá đen/rất sẫm: không cho ánh sáng đi qua
  const iorThat = ts.ior ?? IOR_VE_KHI_THIEU;
  const ior = Math.min(2.333, Math.max(1.3, iorThat));
  const thau = !mai && !toiDen;
  const laAnhTrang = ts.kieu === 'anh-trang';
  const laOpal = ts.kieu === 'opal';
  const truyenQuaDay = laTho ? (thau ? (matTinhThe ? 0.7 : 0.35) : 0) : thau ? 1 : laAnhTrang ? 0.3 : laOpal ? 0.35 : 0;
  // Transmission thật chỉ ở bậc Cao (chưa hạ mức 3); Vừa, Thấp dùng khúc xạ giả (không render target).
  let mucHa = 0;
  const caoThat = (b: Bac) => b === 'cao' && mucHa < 3;
  const truyenQuaBac = (b: Bac) => (caoThat(b) ? truyenQuaDay : 0);
  const kxgBac = (b: Bac) => (caoThat(b) ? 0 : truyenQuaDay);
  let truyenQuaGoc = truyenQuaBac(bac);
  let kxgMuc = kxgBac(bac);
  const tanSac = thau && !laTho ? dispersionTuBG(ts.tanSac, iorThat) : 0;
  const mauBeMat = mauGoc.clone().lerp(TRANG, 0.12);
  const mauPC = mauGoc.clone().lerp(TRANG, 0.5);
  // ---- Đổi màu theo nguồn sáng (v5 3D-Đ13): hai đầu màu thân và màu hấp thụ; null = đá không đổi màu ----
  const dmGoc = (ts as ThongSoDaBT).doiMau;
  const doiMau = dmGoc && laHex(dmGoc.ngay) && laHex(dmGoc.vang)
    ? {
      mau: [new THREE.Color(dmGoc.ngay), new THREE.Color(dmGoc.vang)] as const,
      hap: [mauHapThu(dmGoc.ngay), mauHapThu(dmGoc.vang)] as const,
    }
    : null;
  /** Màu hấp thụ đang áp (khúc xạ giả, BVH); đổi theo nguồn sáng khi có doiMau. */
  const hapHien = doiMau ? doiMau.hap[0].clone() : mauHapThu(ts.mau);
  if (doiMau) {
    mauGoc.copy(doiMau.mau[0]);
    mauBeMat.copy(mauGoc).lerp(TRANG, 0.12);
    mauPC.copy(mauGoc).lerp(TRANG, 0.5);
  }
  // Vân mặt đá thô (3D-Đ3): uniform dựng một lần, bậc Thấp chỉ còn sọc, hố tam giác.
  const vanMat = laTho ? vanMatCua(ts.dangTho) : null;
  const uTho = laTho ? uniformTho(ts.dangTho, khoi.hinh, bac === 'thap') : null;
  const nhamGoc = laTho ? (matTinhThe ? 0.14 : laCuoi ? 0.45 : 0.7) : mai ? (laAnhTrang ? 0.5 : 0.4) : 0.0;

  const vatLieu = new THREE.MeshPhysicalMaterial({
    // Màu của đá trong suốt nằm ở độ hấp thụ (attenuation), bề mặt gần trắng để giác phản chiếu sạch.
    color: truyenQuaDay > 0.5 && !laTho ? mauBeMat : mauGoc,
    transmission: truyenQuaGoc,
    ior,
    thickness: 1.4,
    attenuationColor: mauGoc,
    attenuationDistance: CU_LY_GOC * 0.62,
    dispersion: tanSac,
    roughness: nhamGoc,
    metalness: toiDen && !mai ? 0.25 : 0,
    clearcoat: mai ? 1 : 0,
    clearcoatRoughness: 0.03,
    // v5 3D-Đ12: opal, ánh trăng không còn iridescence/sheen đều; hiện tượng bề mặt vẽ trong hieu-ung.ts.
    sheen: ts.kieu === 'ngoc-trai' ? 1 : 0,
    sheenColor: '#f6e8ff',
    sheenRoughness: 1,
    iridescence: ts.kieu === 'ngoc-trai' ? 0.6 : 0,
    specularIntensity: 1,
    envMapIntensity: thau ? 2.4 : 1.4, // envGoc
    flatShading: !mai && !laCuoi,
    emissive: '#000000',
  });

  // ---- Bản vá shader: wrap lighting cho cabochon, dải mắt mèo / sao, khúc xạ giả, phát quang có chiều sâu ----
  const hu: HieuUngVatLieu | null = ganHieuUng(ts.kieu, {
    ior: ts.ior, anhLabrador: !!(ts as ThongSoDaBT).anhLabrador, thap: bac === 'thap',
  });
  const vaWrap = mai && !laTho;
  const bt = vaWrap && !!(ts as ThongSoDaBT).banTrong && KIEU_BAN_TRONG.has(ts.kieu)
    ? taoBanTrong({ mau: ts.mau, cao: CAB.cao, go: CAB.go, sz: ts.kieu === 'cabochon' ? 0.8 : 1, thap: bac === 'thap' })
    : null;
  let coBt = false;
  const kxg = truyenQuaDay > 0
    ? taoKhucXaGia({ ior: iorThat, tanSac: tanSac, mau: ts.mau, hinh: khoi.hinh })
    : null;
  kxg?.datBac(bac === 'thap');
  if (kxg) kxg.u.uKxg.value = kxgMuc; // chế độ đầu là 'thuong'
  if (kxg && doiMau) (kxg.u.uKxgHapThu.value as THREE.Color).copy(hapHien);
  let kxgBo = false;
  const uPQ = { uPQHuong: { value: 0 }, uPQDen: { value: new THREE.Vector3(0, 1, 0) } };
  {
    vatLieu.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uPQ);
      s.fragmentShader = 'uniform float uPQHuong;\nuniform vec3 uPQDen;\n' + s.fragmentShader.replace(
        'vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',
        `if ( uPQHuong > 0.0 ) {
    vec3 pqL = normalize( ( viewMatrix * vec4( uPQDen, 0.0 ) ).xyz );
    float pqF = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 5.0 );
    totalEmissiveRadiance *= mix( 1.0, max( dot( normal, pqL ), 0.0 ) * ( 1.0 - 0.4 * pqF ), uPQHuong );
  }
  vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;`,
      );
      // Bán trong vá trước khúc xạ giả: PARS của khúc xạ giả đọc gBtDay khi có DA_BAN_TRONG.
      coBt = !!bt?.va(s);
      if (!kxgBo) kxg?.va(s);
      if (vaWrap) {
        // Quấn sáng phần khuếch tán: max(0,(N·L+w)/(1+w)) thay N·L (sửa đúng một dòng của RE_Direct_Physical, three r181);
        // phần phản xạ gương giữ nguyên. Không tìm thấy dòng (three đổi) thì bỏ qua, không hỏng shader.
        s.fragmentShader = s.fragmentShader.replace(
          '#include <lights_physical_pars_fragment>',
          `#define DA_WRAP ${WRAP.toFixed(2)}
` + THREE.ShaderChunk.lights_physical_pars_fragment.replace(
            'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
            'reflectedLight.directDiffuse += saturate( ( dot( geometryNormal, directLight.direction ) + DA_WRAP ) / ( 1.0 + DA_WRAP ) ) * directLight.color * BRDF_Lambert( material.diffuseColor );'
              + (coBt ? `\n  ${GLSL_BAN_TRONG_XUYEN}` : ''),
          ),
        );
      }
      hu?.va(s);
      // Đá thô vá cuối: neo vào dòng outgoingLight sau khi uPQ, khúc xạ giả đã chèn.
      if (uTho && vanMat) {
        Object.assign(s.uniforms, uTho);
        vaShaderTho(s, vanMat);
      }
    };
    vatLieu.customProgramCacheKey = () =>
      `da2:${vaWrap ? 'w' : ''}${bt ? 'bt' : ''}:${hu?.khoa ?? ''}:${kxg && !kxgBo ? 'g' : ''}${vanMat ? `:tho:${vanMat}` : ''}`;
  }

  const envGoc = vatLieu.envMapIntensity;

  // ---- Trạng thái chế độ (datCheDo / capNhatV14 dùng chung) ----
  let cheDo: CheDoDa = 'thuong';
  let sangPC = 0;
  let coMauUv = false;
  let tiLeTay: number | null = null;
  /** Đang soi kính lúp (BVH: 6 bước sóng). */
  let lup = false;
  /** Đa sắc và góc tấm trên đang áp (giữ để áp lại khi BVH, lượt phân cực ra đời sau). */
  let daSac: DaSac3D | null = ts.daSac ?? null;
  let gocTren = 90;
  /** #18: nhoè khi lệch nét (0–1) và trường khi soi lúp; #17: hạt giống ca (null = dự phòng). */
  let moDa = 0;
  let truongLup: TruongSang | null = null;
  let hatPC: number | null = null;
  /** Mốc thời gian lần làm mượt θ trước (performance.now, ms). */
  let tTheta = 0;
  kxg?.datDaSac(daSac);

  // ---- Lượt vẽ phân cực (chỉ trên bàn: Kho không có kính phân cực) ----
  let luotPC: LuotPhanCuc | null = null;
  const cuongPC = toiDen ? 0 : truyenQuaDay >= 0.5 ? 1 : 0.5;
  const taoLuotPC = (m: THREE.Mesh) => {
    if (!nc || !coNen || luotPC) return;
    luotPC = taoLuotPhanCuc({
      hinh: m.geometry, quang: ts, ior: iorThat, hap: mauHapThu(ts.mau), kxg: kxgBo ? null : kxg,
      cuong: cuongPC, phang: !mai, bac,
    });
    luotPC.datGocTren(gocTren);
    luotPC.datSangNgoai(sangPC);
    if (hatPC != null) luotPC.datHat(hatPC);
    m.add(luotPC.mesh);
  };

  // ---- Mesh, nắp độ sâu, BVH ----
  let mesh: THREE.Mesh | null = null;
  let nap: THREE.Mesh | null = null;
  const vlNap = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true });
  let bvh: KhucXaBvh | null = null;
  /** Chương trình BVH đã biên dịch cho mesh này với đèn của cảnh thật (3D-Đ2): chưa thì mesh giữ MeshPhysical. */
  let bvhSan = false;
  let bvhHuy: (() => void) | null = null;
  let huaBvh: Promise<void> | null = null;
  let daHuy = false;
  const hopBvh = hopKhucXa(ts, khoi);

  const dongDoSau = () => {
    // Đá còn nhìn xuyên được (transmission > 0, hay đá đục vẽ trong danh sách trong suốt): không ghi độ sâu.
    vatLieu.depthWrite = !(vatLieu.transmission > 0 || vatLieu.transparent);
  };
  // Đá đục (không bao giờ có transmission): vẽ trong danh sách trong suốt, sau vật đục, để bao thể và nắp độ sâu
  // vẽ sau nó. Đá trong suốt giữ transparent = false (danh sách transmissive), tránh alpha của RT khúc xạ.
  const datDanhSach = () => {
    vatLieu.transparent = truyenQuaGoc === 0 && coNen;
    vatLieu.opacity = 1;
    vatLieu.needsUpdate = true;
    dongDoSau();
  };
  datDanhSach();

  function ganMesh(m: THREE.Mesh) {
    if (mesh === m) return;
    mesh = m;
    m.renderOrder = LOP.MAU;
    // Kho cũng cần nắp: bóng tiếp xúc trong suốt phía sau đá không được hoà lên mặt đá trong suốt.
    nap?.removeFromParent();
    // Mesh (không bọc Group): Group có renderOrder sẽ đặt groupOrder, đẩy nắp xuống cuối danh sách, vô tác dụng.
    const n = new THREE.Mesh(m.geometry, vlNap);
    n.renderOrder = LOP.NAP; // sau bao thể và điểm loé, trước kính dụng cụ, hiệu ứng, nhãn
    n.raycast = () => {};
    n.castShadow = false;
    n.receiveShadow = false;
    nap = n;
    m.add(nap);
    luotPC?.huy();
    luotPC = null;
    taoLuotPC(m);
    // Bậc Cao: đá đang mang bvh.vl thì vatLieu (UV, phân cực đổi sang) không nằm trong cảnh lúc chuanBiCanh; khai báo
    // để biên dịch sẵn cả hai (A5), bật UV/phân cực lần đầu không giật.
    dangKyBienThe(m, vatLieu);
    if (bvh) {
      if (!bvhSan) void bienDichBvh(m, bvh);
      dangKyBienThe(m, bvh.vl);
    }
  }

  /**
   * 3D-Đ2: biên dịch shader BVH cho mesh (bản sao trong cảnh tạm, đèn và bóng của cảnh thật, đúng đích vẽ) rồi mới cho
   * mesh đổi sang. Đổi ngay thì lần vẽ đầu biên dịch đồng bộ (giật). Trong lúc chờ, mesh giữ MeshPhysical.
   */
  function bienDichBvh(m: THREE.Mesh, sm: KhucXaBvh): Promise<void> {
    if (!nc) return Promise.resolve();
    return bienDichTruoc(nc.renderer, nc.canh, nc.may, m, [sm.vl]).then(() => {
      if (bvh !== sm || daHuy) return;
      bvhSan = true;
      capVatLieuMesh();
      nc.yeuCauVe();
    });
  }

  const thuocTiLe = (o: THREE.Object3D) => {
    const e = o.matrixWorld.elements;
    return Math.hypot(e[0], e[1], e[2]);
  };
  vatLieu.onBeforeRender = (_r, _s, may, _g, obj) => {
    if (!mesh && (obj as THREE.Mesh).isMesh) ganMesh(obj as THREE.Mesh);
    kxg?.capNhat(obj, may);
    // Bù cự ly hấp thụ theo tỉ lệ hiển thị: quãng tia trong three = thickness × tỉ lệ, nên chia cùng tỉ lệ thì
    // màu (hấp thụ trên quãng đi) không đổi khi đá phóng to hay thu nhỏ.
    const k = tiLeTay ?? thuocTiLe(obj);
    if (k > 0) vatLieu.attenuationDistance = CU_LY_GOC * k;
  };

  /** Bậc Cao: chụp lại cảnh phản chiếu trong đá khi cần (ngoài lượt render, trước khi vẽ khung này). */
  const truocVeBvh = () => {
    if (mesh && bvh && mesh.material === bvh.vl) bvh.truocVe(mesh);
  };
  const muonBvh = () => !!bvh && bvhSan && caoThat(bac) && cheDo === 'thuong';
  function capVatLieuMesh() {
    if (!mesh) return;
    const dich = muonBvh() ? bvh!.vl : vatLieu;
    if (mesh.material !== dich) {
      mesh.material = dich;
      nc?.yeuCauVe();
    }
  }

  function taiBvh(): Promise<void> {
    if (huaBvh) return huaBvh;
    if (!nc || !caoThat(bac) || !hopBvh || bvh || daHuy) return Promise.resolve();
    huaBvh = import('./khuc-xa-bvh')
      .then((m) => m.taoKhucXa(nc, khoi, ts))
      .then(async (sm) => {
        if (!sm) { huaBvh = null; return; }
        if (daHuy || !caoThat(bac)) { huaBvh = null; sm.dispose(); return; }
        bvh = sm;
        bvhSan = false;
        bvhHuy = () => sm.dispose();
        sm.datMucHa(mucHa);
        sm.datLup(lup);
        sm.datDaSac(daSac);
        sm.datTruong(maTruong(truongLup));
        if (doiMau) sm.datHapThu(hapHien);
        // Chưa có mesh: ganMesh biên dịch khi gắn. Có mesh: chờ biên dịch xong (bienDichBvh tự đổi vật liệu).
        if (mesh) {
          const m = mesh;
          const xong = bienDichBvh(m, sm);
          dangKyBienThe(m, sm.vl);
          await xong;
        }
        huaBvh = null;
      })
      .catch((e) => {
        huaBvh = null;
        baoLoiBvh(e);
      });
    return huaBvh;
  }

  // ---- Áp chế độ (một bước lerp với hệ số k) ----
  function apDung(k: number, l?: BoLerp): boolean {
    const toi = cheDo === 'uv';
    // Giữa hai kính phân cực và dưới đèn UV, ánh sáng đi qua đá do người chơi điều khiển (sáng/tối, phát quang),
    // nên tắt khúc xạ để màu phát ra đọc được. Gần tới đích thì gán thẳng (0 thật thì three bỏ lượt vẽ khúc xạ).
    const dichT = cheDo === 'phan-cuc' || toi ? 0 : truyenQuaGoc;
    const dT = Math.abs(dichT - vatLieu.transmission);
    l?.ghi(dT);
    // (MeshPhysicalMaterial tự tăng version khi transmission qua 0, three đổi chương trình đúng lúc.)
    vatLieu.transmission = dT < 1e-3 ? dichT : lerp(vatLieu.transmission, dichT, k);
    dongDoSau();
    let dong = dT >= 1e-3;
    if (kxg) {
      // Khúc xạ giả: cùng nhịp với transmission (tắt khi phân cực, UV). Chỉ đổi uniform.
      const dichG = cheDo === 'thuong' ? kxgMuc : 0;
      const g = kxg.u.uKxg;
      const dG = Math.abs(dichG - (g.value as number));
      l?.ghi(dG);
      g.value = dG < 1e-3 ? dichG : lerp(g.value as number, dichG, k);
      if (dG >= 1e-3) dong = true;
    }
    // Emissive: một chủ là hieu-ung/index.ts (quyết định 6; UV, phân cực bậc Thấp qua hu.phanCuc). Ở đây không ghi.
    // Bài không ghi (chế độ -1): lượt cộng ẩn, đá giữ tối đều (không vẽ sáng/tối, không cho đo).
    const pcCaoVua = cheDo === 'phan-cuc' && bac !== 'thap' && !!luotPC;
    if (toi && coMauUv) {
      vatLieu.color.copy(mauGoc).multiplyScalar(0.3);
    } else if (cheDo === 'phan-cuc') {
      // Cao, Vừa: mặt đá tối, sáng/tối do lượt cộng sáng. Thấp (hay lượt vẽ không có): màu theo độ sáng như V15.
      vatLieu.color.copy(mauGoc).multiplyScalar(pcCaoVua ? PC_MAU : 0.15 + sangPC * 0.85);
    } else {
      vatLieu.color.copy(truyenQuaDay > 0.5 ? mauBeMat : mauGoc);
    }
    vatLieu.envMapIntensity = pcCaoVua ? envGoc * PC_MT : envGoc;
    // #18 nhoè lệch nét: bậc Vừa/Thấp (Cao có CoC). Gán thẳng (người chơi kéo núm, đã mượt ở phía gọi).
    const mo = bac !== 'cao' ? moDa : 0;
    const nham = Math.min(1, nhamGoc + MO_DA_NHAM * mo);
    if (vatLieu.roughness !== nham) vatLieu.roughness = nham;
    kxg?.datMo(mo);
    luotPC?.datHien(cheDo === 'phan-cuc');
    hu?.datCuongDo(cheDo === 'thuong' ? 1 : 0);
    capVatLieuMesh();
    return dong;
  }

  /**
   * #17 làm mượt θ của lượt phân cực (chỉ hình). dt đo bằng performance.now (capNhatV14 không có dt). Trả độ lệch
   * còn lại (rad): > 0 thì vòng vẽ phải chạy tiếp để θ đuổi kịp.
   */
  function buocPC(): number {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const dt = tTheta > 0 ? (now - tTheta) / 1000 : 0;
    tTheta = now;
    if (!luotPC || cheDo !== 'phan-cuc') return 0;
    return luotPC.buocTheta(dt, !!nc?.giam.matches);
  }

  /**
   * Biên dịch trước lượt vẽ phân cực. ShaderMaterial không dùng đèn nhưng khoá chương trình của three vẫn gồm số đèn,
   * số bóng: biên dịch trong cảnh trống (như trước v2) ra khoá lệch, một chương trình thừa sinh sau chuanBiCanh (HUD
   * Vừa: "da-phan-cuc"). Nay lấy đèn của cảnh thật qua bienDichTruoc (3D-Đ2b), khoá trùng bản chuanBiCanh đã có.
   */
  function chuanBiPC(): Promise<void> {
    if (!nc || !luotPC) return Promise.resolve();
    return bienDichTruoc(nc.renderer, nc.canh, nc.may, luotPC.mesh, [luotPC.vatLieu]);
  }

  /** Áp bậc b (đổi bậc hoặc mức hạ 3 đổi): khúc xạ giả / transmission / BVH theo caoThat. */
  function apBac(b: Bac) {
    bac = b;
    kxgMuc = kxgBo ? 0 : kxgBac(b);
    kxg?.datBac(b === 'thap');
    bt?.datBac(b === 'thap');
    hu?.datBac?.(b === 'thap');
    if (uTho) uTho.uThoBac.value = b === 'thap' ? 0 : 1;
    if (kxg && cheDo === 'thuong') kxg.u.uKxg.value = kxgMuc;
    luotPC?.doiBac(b);
    const moi = truyenQuaBac(b);
    if (moi !== truyenQuaGoc) {
      truyenQuaGoc = moi;
      vatLieu.transmission = cheDo === 'thuong' ? moi : 0;
      datDanhSach();
    }
    if (!caoThat(b) && bvh) {
      if (mesh && mesh.material === bvh.vl) mesh.material = vatLieu;
      bvhHuy?.();
      bvh = null;
      bvhSan = false;
      bvhHuy = null;
    }
    void taiBvh();
    nc?.yeuCauVe();
  }

  const ketQua: VatLieuDaV14 = {
    vatLieu, mauGoc, mauBeMat, mauPC,
    get truyenQuaGoc() { return truyenQuaDay; },
    get vatLieuHien() { return (mesh?.material as THREE.Material | undefined) ?? vatLieu; },
    get khucXa() { return !!mesh && !!bvh && mesh.material === bvh.vl; },
    hieuUng: !!hu,
    ganMesh,
    datHuongDen(h) { hu?.datHuongDen(h); },
    datPhatQuangSau(muc, huongDen) {
      uPQ.uPQHuong.value = Math.max(0, Math.min(1, muc));
      if (huongDen && huongDen.lengthSq() > 0) uPQ.uPQDen.value.copy(huongDen).normalize();
      nc?.yeuCauVe();
    },
    kiemBienDich(r) {
      void chuanBiPC();
      if (!kxg || kxgBo) return true;
      const ct = (r.properties.get(vatLieu) as { currentProgram?: { diagnostics?: { runnable: boolean } } }).currentProgram;
      if (!ct?.diagnostics || ct.diagnostics.runnable) return true;
      kxgBo = true;
      kxgMuc = 0;
      kxg.u.uKxg.value = 0;
      vatLieu.needsUpdate = true;
      console.info('[da-3d] khúc xạ giả không biên dịch được, dùng vật liệu thường');
      nc?.yeuCauVe();
      return false;
    },
    capNhatDaSac(ds) {
      daSac = ds;
      kxg?.datDaSac(ds);
      bvh?.datDaSac(ds);
      nc?.yeuCauVe();
    },
    datGocTren(gocDo) {
      if (!Number.isFinite(gocDo)) return;
      gocTren = gocDo;
      luotPC?.datGocTren(gocDo);
      nc?.yeuCauVe();
    },
    canhDoi() {
      bvh?.canhDoi();
      nc?.yeuCauVe();
    },
    chuanBi: chuanBiPC,
    datTiLe(k: number) { tiLeTay = k > 0 ? k : null; },
    datCheDo(c, t) {
      if (c !== cheDo) bvh?.canhDoi();
      cheDo = c;
      if (t?.sang != null) {
        sangPC = t.sang;
        luotPC?.datSangNgoai(sangPC);
      }
      if (t && 'mauUv' in t) coMauUv = !!t.mauUv;
      capVatLieuMesh();
      nc?.yeuCauVe();
    },
    capNhat(dt: number) {
      const k = 1 - Math.exp(-Math.max(0, dt) * 10);
      const dong = apDung(nc?.giam.matches ? 1 : k);
      const tre = buocPC();
      truocVeBvh();
      return dong || tre > 0;
    },
    capNhatV14({ cheDo: cd, toi, uvCoMau, sangPC: s, k, l }) {
      const moi: CheDoDa = toi ? 'uv' : cd === 'phan-cuc' ? 'phan-cuc' : 'thuong';
      if (moi !== cheDo) bvh?.canhDoi();
      cheDo = moi;
      const laLup = cd === 'kinh-lup';
      if (laLup !== lup) {
        lup = laLup;
        bvh?.datLup(lup);
        bvh?.canhDoi();
      }
      if (s !== sangPC) {
        sangPC = s;
        luotPC?.datSangNgoai(s);
      }
      coMauUv = uvCoMau;
      apDung(k, l);
      l?.ghi(buocPC());
      truocVeBvh();
    },
    get mucHa() { return mucHa; },
    datMucHa(m) {
      const moi = Math.max(0, Math.min(3, Math.floor(Number.isFinite(m) ? m : 0)));
      if (moi === mucHa) return;
      const cuCao = caoThat(bac);
      mucHa = moi;
      bvh?.datMucHa(moi);
      if (caoThat(bac) !== cuCao) apBac(bac);
      nc?.yeuCauVe();
    },
    doiBac(b: Bac) {
      if (b === bac) return;
      apBac(b);
    },
    datMoDa(muc) {
      const m = Number.isFinite(muc) ? Math.min(1, Math.max(0, muc)) : 0;
      if (m === moDa) return;
      moDa = m;
      nc?.yeuCauVe(); // áp trong capNhat (apDung) của khung tới
    },
    datTruongLup(t) {
      const moi = t === 'sang' || t === 'toi' ? t : null;
      if (moi === truongLup) return;
      truongLup = moi;
      kxg?.datTruong(maTruong(moi));
      bvh?.datTruong(maTruong(moi));
      nc?.yeuCauVe();
    },
    datHatPC(hat) {
      if (!Number.isFinite(hat)) return;
      hatPC = hat;
      luotPC?.datHat(hat);
      nc?.yeuCauVe();
    },
    coDoiMau: !!doiMau,
    datNguonSang(t) {
      if (!doiMau) return false;
      const k = Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
      hapHien.lerpColors(doiMau.hap[0], doiMau.hap[1], k);
      if (kxg) (kxg.u.uKxgHapThu.value as THREE.Color).copy(hapHien);
      bvh?.datHapThu(hapHien);
      // Màu thân, màu bề mặt, attenuation (bậc Cao) theo cùng hệ số; apDung đọc mauGoc/mauBeMat ở khung tới.
      mauGoc.lerpColors(doiMau.mau[0], doiMau.mau[1], k);
      mauBeMat.copy(mauGoc).lerp(TRANG, 0.12);
      mauPC.copy(mauGoc).lerp(TRANG, 0.5);
      vatLieu.attenuationColor.copy(mauGoc);
      vatLieu.color.copy(truyenQuaDay > 0.5 && !laTho ? mauBeMat : mauGoc);
      bvh?.canhDoi();
      nc?.yeuCauVe();
      return true;
    },
    huy() {
      daHuy = true;
      if (mesh && bvh && mesh.material === bvh.vl) mesh.material = vatLieu;
      luotPC?.huy();
      luotPC = null;
      nap?.removeFromParent();
      nap = null;
      vlNap.dispose();
      bvhHuy?.();
      bvh = null;
      hu?.huy();
      kxg?.huy();
      vatLieu.dispose();
    },
  };
  TAI_BVH.set(ketQua, taiBvh);
  void taiBvh();
  return ketQua;
}

let daBaoLoi = false;
function baoLoiBvh(e: unknown) {
  if (daBaoLoi) return;
  daBaoLoi = true;
  console.info('[da-3d] khúc xạ BVH không dùng được, dùng vật liệu thường:', e);
}

/**
 * Vật liệu đá theo hợp đồng V15: bậc Cao thử khúc xạ BVH (import động khuc-xa-bvh.ts, chunk riêng);
 * lỗi thì dùng MeshPhysical, không ném lỗi. Promise xong khi BVH đã sẵn (hoặc đã biết là không dùng).
 */
export async function taoVatLieuDa(nc: NguCanh, ts: ThongSoDa, khoi: KhoiDa): Promise<VatLieuDaV14> {
  const v = taoVatLieuDaDongBo(ts, khoi, nc);
  try {
    await TAI_BVH.get(v)?.();
  } catch (e) {
    baoLoiBvh(e);
  }
  return v;
}
