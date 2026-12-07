// Cảnh 3D của bàn thẩm định (Three.js, WebGL2): lớp ghép nối nền vẽ (src/3d/nen), viên đá (src/3d/da), dụng cụ
// (src/3d/ban/dung-cu), giá đỡ, máy quay, chế độ tập trung, tương tác, hiệu ứng (src/3d/hieu-ung) và hiệu năng
// (src/3d/hieu-nang.ts) thành API CanhBan. Chỉ VẼ: mọi trạng thái (góc xoay, đèn UV, kết quả chất lỏng, độ phóng và
// độ nét của kính lúp) do src/game/ban-tham-dinh.ts quyết định rồi đẩy vào đây. Import động khi trang game chạy.
// Kế hoạch: docs/phien-ban/v15-chot.md (P5: máy quay, bố cục, tập trung, tương tác, lớp ghép).
//
// Chuyển cảnh (chọn dụng cụ): máy quay và viên đá 450 ms ease-out cubic, dụng cụ mới vào theo đường cung ≤ 400 ms,
// dụng cụ khác lùi khỏi khung rồi ẩn, cùng chạy song song trong capNhat của vòng vẽ; lần thứ hai cùng mẫu 150 ms.
// Giảm chuyển động: cắt cảnh, mờ 150 ms. Đứng yên thì không vẽ khung nào (bỏ xoay chậm tự phát của V14).
//
// Đợt hiệu ứng 3D (docs/phien-ban/hieu-ung-3d-ke-hoach.md), A8: MauVat mang ThongSoQuang (quang tính, lưỡng chiết,
// nhân đôi, đa sắc, phân cực) chuyển thẳng vào vật liệu đá; CanhBan hiện thực CanhBanMoRong (capNhatDaSac, datGocTren,
// datUv nhận MauUv). Đèn nhấn và vignette khi dùng dụng cụ ở tap-trung.ts; hai ngón ở kính lúp ở tuong-tac.ts.
// Đợt 2: kính lúp bay lên chắn đường rồi máy quay chui qua (tap-trung.bayLup, sự kiện 'qua-kinh' cho khung tròn của
// UI); ghé mắt vào thị kính khúc xạ kế (gheMat: máy quay tới chén mắt, đậy nắp, thị kính GL hiện dần 200 ms); kính
// lưỡng sắc áp sát đá theo cỡ thật của mẫu (bo-cuc.ts tuTheLuongSac); nối API của A3 (kiemBienDich, loe.doiBac),
// A4 (độ sâu biểu kiến, trường sáng/tối, chuanBi), A6 (thị kính GL, nắp, sợi chỉ, kính phân cực ở thị kính, tấm trên),
// A7 (phatQuangUv, phân cực bậc Thấp, hạt giống cú thả).
import * as THREE from 'three';
import {
  hatGiong, type Bac, type CanhBanMoRong, type DaSac3D, type DiemMay, type DungCu3D, type HinhThuc, type HopBao, type KetQuaNoi,
  type KieuBaoThe, type MaDungCu, type MaTuChoi, type MauUv, type PhanCanh, type SongUV, type ThongSoDa, type ThongSoQuang,
} from '../hop-dong';
import { taoNguCanh } from '../nen/renderer';
import { chonBac, ghiBac } from '../nen/kha-nang';
import { taoMoiTruong } from '../nen/moi-truong';
import { taoDenBan } from '../nen/den';
import { taoHauKy } from '../nen/hau-ky';
import { doiBacVatLieu, donNhom, huyVatLieu, vatLieu, vatLieuChungCua } from '../nen/vat-lieu';
import { easeOutCubic, taoBoLerp } from '../nen/hoat-canh';
import { khoiDa } from '../da/hinh';
import { khoiDaMeBam, taoVatLieuDaMe, type VatLieuDaMe } from '../da/da-me';
import { taoVatLieuDaDongBo, type VatLieuDaV14 } from '../da/vat-lieu-da';
import { taoBaoThe, type QuangBaoThe } from '../da/bao-the';
import { taoDiemLoe } from '../da/diem-loe';
import { taoHieuUng, type HieuUng, type PhatQuangVao } from '../hieu-ung';
import { chuanBiCanh, taoBoDieuTiet } from '../hieu-nang';
import { dichBieuKien, LECH_LOP, type TruongSang } from '../da/lop-bao-the';
import type { TieuDiem } from '../nen/hau-ky';
import { dungBan, PHONG } from './ban-go';
import { chuNhanMau } from '../nen/chu-canvas';
import { dungGiaDo } from './gia-do';
import { GHE_MAT, LUP_MO, MS_CHUYEN, MS_LAP, pQuaKinh, tuTheLuongSac } from './bo-cuc';
import { taoThiKinhGl, type KhungThiKinh, type ThiKinhGl, type TrangThaiHoiTuGl, type TrangThaiKhucXaGl, type TrangThaiLuongSacGl } from './thi-kinh-gl';
import { taoMayQuay, type TrangThaiDat } from './may-quay';
import { taoTapTrung } from './tap-trung';
import { taoTuongTac, type HaiNgon } from './tuong-tac';
import { taoTuChoi, type Hoat } from './tu-choi';
import { dungKhucXaKe } from './dung-cu/khuc-xa-ke';
import { dungPhanCuc } from './dung-cu/phan-cuc';
import { dungLuongSac } from './dung-cu/luong-sac';
import { dungDenUv } from './dung-cu/den-uv';
import { dungChatLong } from './dung-cu/chat-long';
import { dungKinhLup, huongDenBut } from './dung-cu/kinh-lup';

export type { HopBao } from '../hop-dong';
export type { HaiNgon } from './tuong-tac';

/**
 * Mẫu đang bày. Trường quang học (ThongSoQuang: quangTinh, luongChiet, nhanDoi, daSac, phanCuc) đều tuỳ chọn: thiếu =
 * bài không ghi → hiệu ứng tắt. ban-tham-dinh.ts điền từ DaGame (A1: quangTinhCua, nhanDoi, kiemDinh.daSacMau...).
 */
/** Cờ dựng lớp bao thể (#5): kim ba hướng 0/60/120° (A1 kim3HuongCa), kim song song một hướng. */
export type CoBaoThe = { kim3Huong?: boolean; kimSongSong?: boolean };

/**
 * Trường ThongSoQuang (kể cả nBeta, kim3Huong, kimSongSong, tapHop của đợt "hình trong dụng cụ") đều chuyển xuống
 * ThongSoDa (vật liệu đá, phân cực tapHop của A3) và bao thể (kim3Huong, kimSongSong của A4).
 */
export type MauVat = ThongSoQuang & {
  mau: string; kieu: string; hinhThuc: HinhThuc;
  /** Dạng tinh thể khi hinhThuc 'tho' (src/3d/da/hinh-tho.ts); thiếu = cục vỡ chung. */
  dangTho?: string;
  baoThe: KieuBaoThe[]; catKhaiRo: boolean;
  /** Chiết suất (mép thấp trong bài) để vật liệu khúc xạ đúng độ "lửa"; null = dùng 1,55. */
  ri: number | null;
  /** Tán sắc B–G đọc từ bảng bài (V15); null = không có số, tán sắc 0. */
  tanSac: number | null;
  /** v4 3D-Đ8: bài ghi "bán trong … đục" (DaGame.banTrong): cabochon mép sáng, tâm đậm. Thiếu = như cũ. */
  banTrong?: boolean;
  /** v6 (v5 3D-Đ12): bài ghi ánh labrador (DaGame.anhLabrador): kiểu 'anh-trang' vẽ mảng loé. Thiếu = ánh trăng. */
  anhLabrador?: boolean;
  /** v4 3D-Đ11: ca có cờ đá mẹ (mẫu thô còn bám đá mẹ/đất): thêm cục đá mẹ ở đầu vỡ, chỉ hình, không đổi số đo. */
  daMe?: boolean;
  /**
   * v5 3D-Đ14: mã ca (hạt giống, như `?ca=`) in trên nhãn mẫu vật cạnh khay. Nhãn chỉ giữ chữ số (chu-canvas.ts
   * chuNhanMau) nên không lộ tên đá. Thiếu (ca tập, đo thử) = nhãn chỉ ghi hình thức.
   */
  maCa?: number | string | null;
};

export interface CanhBan extends CanhBanMoRong {
  // Giữ nguyên từ V14
  datMauVat(m: MauVat): void;
  /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết), giữ nguyên viên đá và góc xoay. */
  /** co: cờ kim (#5); boolean = kim3Huong (chữ ký Canh của ban-ui/hop-dong.ts). Thiếu = giữ cờ của mẫu. */
  datBaoThe(ds: KieuBaoThe[], co?: boolean | CoBaoThe): void;
  /** Chọn dụng cụ (null = cất). Huỷ hoạt cảnh từ chối đang chạy (promise của nó resolve ngay). */
  cheDo(ma: MaDungCu | null): void;
  /**
   * Góc xoay đá quanh trục đứng (độ). ms (mặc định 0): 0 = đặt ngay (kéo liên tục: gọi mỗi lần con trỏ đổi, không
   * damp); > 0 = tween easeOutCubic từ góc đang hiện, đi đường ngắn (≤ 180°), vd. nút "Xoay đá" 300 ms (kế hoạch #10).
   * Giảm chuyển động: luôn đặt ngay. Lần gọi mới thay lần tween đang chạy.
   */
  datYaw(d: number, ms?: number): void;
  /** Góc xoay đang hiện (độ, trong lúc tween là góc giữa chừng): UI đọc để tính khúc xạ theo đúng hình. */
  yawHien(): number;
  hienBaoThe(v: number): void;
  /**
   * Đèn UV: bat, phát quang dưới sóng này (MauUv của A1/A2; null = trơ), sóng. Nhận cả chuỗi màu kiểu cũ (V15) trong
   * lúc ban-tham-dinh.ts chuyển sang MauUv: chuỗi = cường độ 1, không lân quang.
   */
  datUv(bat: boolean, pq: MauUv | string | null, song: SongUV): void;
  datPhanCuc(s: number): void;
  /** chietSuat (thêm): chiết suất từng lọ theo bài (null = chưa có nguồn, khúc xạ "minh hoạ", quyết định 9). */
  dungCoc(nhan: string[], chietSuat?: (number | null)[]): void;
  /** Khúc xạ trong lọ i chỉ là minh hoạ (bài chưa có chiết suất chất lỏng). */
  khucXaMinhHoa(i: number): boolean;
  /** R5: chặn lúc áp, không chặn lúc chọn. Dụng cụ vẫn tiến vào giữa bàn, đá thử áp rồi lùi về tư thế chờ. */
  tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  /**
   * Thả đá vào cốc i. khiCham gọi đúng một lần khi đá chạm mặt chất lỏng (giảm chuyển động: gọi ngay).
   * Promise trả true khi đá đã tới chỗ; false khi cú thả bị huỷ (mất context, đổi dụng cụ, đổi mẫu): UI không ghi.
   * chenh (thêm, tuỳ chọn): |tỷ trọng đá − tỷ trọng chất lỏng| để hoạt cảnh nhanh chậm đúng độ chênh.
   */
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean>;
  nhacKhoiCoc(): void;
  /** Kính lúp: độ phóng (1–2,5, đổi góc nhìn). */
  datPhong(p: number): void;
  /** 3D: không làm gì (đã thay bằng datTieuCu). Giữ cho hợp đồng chung với cảnh 2D. */
  datMo(px: number): void;
  huy(): void;
  // Mới ở V15
  /** 0–100, cùng thang núm lấy nét: đá dịch theo trục nhìn, bao thể nét theo độ sâu. */
  datTieuCu(z: number): void;
  datDen(d: 'natri' | 'trang'): void;
  /** Hình chiếu của mẫu (viên đá + ổ nhẫn) đã nới 15% mỗi cạnh, px CSS trong khung sân khấu. */
  hopBaoMau(): HopBao | null;
  /** Phần sân khấu bị lớp HTML che ở mép trên/dưới (px): máy quay dời tâm khung hình cho mẫu nằm giữa phần còn lại. */
  datVungTrong(le: { tren: number; duoi: number }): void;
  /**
   * 'chon': bấm dụng cụ trong cảnh (toàn bàn). 're': rê chuột lên dụng cụ (null = rời).
   * 'hop-mau' (thêm): hình chiếu mẫu đổi, báo sau khi chuyển cảnh dừng (để lớp HTML tránh mẫu).
   */
  on(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
  on(su: 'hop-mau', cb: (h: HopBao | null) => void): () => void;
  /**
   * 'hai-ngon' (thêm): chụm/mở hai ngón và kéo hai ngón dọc khi soi kính lúp (màn cảm ứng). Cảnh không tự đổi gì:
   * UI nhân độ phóng với c.tiLe (kẹp 1–2,5) rồi gọi datPhong, cộng c.dy vào núm lấy nét rồi gọi datTieuCu.
   */
  on(su: 'hai-ngon', cb: (c: HaiNgon) => void): () => void;
  /**
   * 'qua-kinh' (thêm): chọn kính lúp, máy quay vừa chui qua thấu kính (hoặc ngay khi chọn, nếu không có hoạt cảnh:
   * lần lặp, giảm chuyển động). ms = thời gian máy quay còn đi tiếp: UI co khung tròn thị kính về đúng cỡ trong chừng
   * ấy (0 = hiện ngay đúng cỡ).
   */
  on(su: 'qua-kinh', cb: (ms: number) => void): () => void;
  /**
   * Khúc xạ kế: ghé mắt vào thị kính (true) hay rời mắt (false). Máy quay tới chén mắt 450 ms, đậy nắp (bài Kiểm định
   * 2), rồi thị kính GL hiện dần 200 ms. Promise xong khi máy quay tới nơi (UI mở thị kính SVG lúc đó). Ngoài chế độ
   * khúc xạ kế: không làm gì. Giảm chuyển động: cắt cảnh, thị kính hiện ngay.
   */
  gheMat(bat: boolean): Promise<void>;
  /**
   * Thị kính khúc xạ kế vẽ bằng WebGL (A6, thi-kinh-gl.ts). tt null = đóng. Trả true khi GL đang vẽ (UI chỉ giữ vành,
   * nút; không tô nền/thang/chỉ của SVG); false ở bậc Thấp: UI vẽ SVG. Đồng thời quay núm thang theo sợi chỉ và lắp/tháo
   * vòng kính phân cực ở thị kính của mô hình. khung: px CSS so với canvas (null = giữa, 36% cạnh ngắn).
   */
  thiKinhKhucXa(tt: TrangThaiKhucXaGl | null, khung?: KhungThiKinh | null): boolean;
  /**
   * Thị kính kính lưỡng sắc bằng WebGL (A6 datLuongSac): hai ô là ảnh thật của đá qua lỗ vào (máy quay phụ), nhân màu
   * hai ô do UI tính (oLuongSac). tt null = đóng. true = GL đang vẽ (UI bỏ hai ô SVG); false ở bậc Thấp.
   */
  thiKinhLuongSac(tt: TrangThaiLuongSacGl | null, khung?: KhungThiKinh | null): boolean;
  /**
   * Hình giao thoa qua quả cầu hội tụ (#20, A6 datHoiTu): chỉ ở chế độ phân cực. tt null = đóng. true = GL đang vẽ
   * (bậc Cao/Vừa); false: UI vẽ SVG. khung null = giữa, 30% cạnh ngắn.
   */
  thiKinhHoiTu(tt: TrangThaiHoiTuGl | null, khung?: KhungThiKinh | null): boolean;
  /** Hạ / cất quả cầu hội tụ trên kính phân cực (#20, A6 MS_CAU 250 ms); khiDoi trả tiến độ 0–1 mỗi khung. */
  datCauHoiTu(bat: boolean, khiDoi?: (tien: number) => void): void;
  /** Thị sai lớp bao thể khi rê chuột ở kính lúp (#18, A4 bt.datThiSai): x, y −1…1, y lên; (0, 0) khi rời khung. */
  datThiSai(x: number, y: number): void;
  /** Hạ chất lượng vật liệu đá (A3 datMucHa 0–3) khi khung chậm, trước khi hạ cả bậc. Bộ điều tiết tự gọi. */
  datMucHa(muc: number): void;
  /** Kính lúp: trường tối (mặc định, đèn bút chiếu xiên) hay trường sáng (đèn sau mẫu). */
  datTruong(t: TruongSang): void;
  /** Mô tả tĩnh cho aria-label: hình thức mẫu, dụng cụ đang cầm (không lộ tên đá). */
  moTa(): string;
  bac(): Bac;
  datBac(b: Bac | 'tu-dong'): void;
  khoanhKhac(k: 'cham' | 'cheo' | 'uv' | 'dau'): void;
  /**
   * Thêm: biên dịch trước mọi shader của cảnh (kể cả dụng cụ đang ẩn, vật liệu mẫu đang bày). Gọi sau datMauVat,
   * chờ xong rồi mới ẩn chữ "Đang dọn bàn". Lần gọi sau trả lại cùng promise; datMauVat tự gọi nếu chưa ai gọi.
   */
  chuanBi(): Promise<void>;
}

// Màu dựng sẵn (không cấp phát trong vòng vẽ). Nền = màu đỉnh phông sau bàn (ban-go.ts PHONG, 3D-Đ14): phông dùng
// chính đối tượng màu nền nên lerp nền sang NEN_UV ở đèn UV cũng làm tối phông.
const MAU_NEN = new THREE.Color(PHONG.nen);
const NEN_UV: Record<SongUV, THREE.Color> = { dai: new THREE.Color('#0b0614'), ngan: new THREE.Color('#050a12') };
const MAU_UV_MAC_DINH = '#e9efff';

const TEN_HINH: Record<HinhThuc, string> = {
  roi: 'đá rời đã mài giác',
  tho: 'đá thô',
  'gan-lo': 'gắn nhẫn, mặt bàn lộ',
  'gan-che': 'gắn nhẫn, chấu che mặt bàn',
};
const TEN_DC: Record<MaDungCu, string> = {
  'kinh-lup': 'kính lúp', 'khuc-xa-ke': 'khúc xạ kế', 'phan-cuc': 'kính phân cực',
  'luong-sac': 'kính lưỡng sắc', 'chat-long': 'chất lỏng nặng', uv: 'đèn UV',
};
/** Mốc (ms kể từ lúc đá bắt đầu thử áp) đá chạm dụng cụ trong hoạt cảnh từ chối (tu-choi.ts). */
const CHAM_TU_CHOI: Record<MaTuChoi, number> = { 'tho-khong-phang': 250, 'chau-che': 250, 'kim-loai-nhan': 350 };
/** Đá nảy nhẹ khi chạm lăng kính (khoảnh khắc 'cham'), ms. */
const MS_NAY = 160;

// Phần tuỳ chọn của các module khác (đã có ở khung hoặc vai khác thêm): gọi qua kiểu này để không vỡ khi bị bỏ.
type CoV14<T> = T & Partial<{ capNhatV14(...a: unknown[]): void }>;
type DungCuMo = DungCu3D & Partial<{ khoanhKhac(k: string): void }>;
/** API quang học mới mà vật liệu đá (A3), dụng cụ (A6) có thể có; gọi qua ?. để không vỡ khi chưa có. */
type CoQuang = Partial<{ capNhatDaSac(ds: DaSac3D | null): void; datGocTren(gocDo: number): void }>;

const vTam = new THREE.Vector3();
/** v7 3D-2: tâm viên đá và hướng tới đèn chủ đạo (thế giới), tính lại mỗi khung. */
const vTamDa = new THREE.Vector3();
const vHuongDen = new THREE.Vector3();

/**
 * khiMatContext: mất context WebGL (cảnh thôi vẽ, cú thả đang chạy bị huỷ). khiPhucHoi (v3, 3D-Đ7): trình duyệt trả lại
 * context. Cảnh này không vẽ lại được (texture sinh bằng GPU đã mất): bên gọi huy() rồi dựng cảnh mới bằng taoCanhBan
 * và phát lại trạng thái (ban-tham-dinh.ts phucHoi3d → dung3D → phatLai: mẫu, hạt giống, dụng cụ, góc xoay, độ nét,
 * UV, góc tấm trên), chờ chuanBi() rồi mới bỏ hình 2D. Mọi trạng thái nằm ở UI nên dựng mới đúng bằng dựng lại
 * (thay cho dungLai() trong kế hoạch). Giới hạn 3 lần mất trong 60 s nằm ở ban-tham-dinh.ts matCtx3d.
 */
export type TuyChonCanhBan = { khiMatContext?: () => void; khiPhucHoi?: () => void };

export function taoCanhBan(khung: HTMLElement, tuyChon: TuyChonCanhBan = {}): CanhBan {
  let daHuy = false;
  let matCtx = false;
  const nc = taoNguCanh(khung, {
    bac: chonBac(), nen: PHONG.nen, bong: true,
    khiMatContext: () => {
      matCtx = true;
      huyHoat();
      cl.huyTha();
      tuyChon.khiMatContext?.();
    },
    khiPhucHoi: () => {
      if (!daHuy) tuyChon.khiPhucHoi?.();
    },
  });
  const { canh, canvas, giam } = nc;
  let bacHien: Bac = nc.bac;
  const mt = taoMoiTruong(nc, 'ban');

  // ---- Bàn, đèn, vật liệu chung ----
  const vl = vatLieu(nc);
  const dungChung = vatLieuChungCua(nc);
  const banGo = dungBan(nc, vl);
  canh.add(banGo.nhom);
  banGo.nhom.userData.ten = 'ban'; // HUD ?debug=hieu-nang gom "calls theo vật" theo tên này (3D-Đ9)
  const tamLot = banGo.tamLot;
  const den = taoDenBan(nc) as CoV14<ReturnType<typeof taoDenBan>>;

  // ---- Viên đá ----
  const nhomDa = new THREE.Group(); // vị trí trên bàn
  const xoay = new THREE.Group(); // góc xoay của người chơi
  nhomDa.add(xoay);
  nhomDa.position.set(0, 0.78, 0);
  nhomDa.scale.setScalar(0.62);
  nhomDa.userData.ten = 'mau';
  canh.add(nhomDa);
  let vat: THREE.Mesh | null = null;
  let vlDa: VatLieuDaV14 | null = null;
  /** Mức hạ chất lượng vật liệu đá (A3 datMucHa 0–3) của cả phiên: mẫu mới giữ mức đã hạ; đổi bậc thì về 0. */
  let mucHa = 0;
  /** Cảnh quanh đá vừa đổi (dụng cụ, nhẫn, đèn, UV): khi chuyển cảnh dừng thì vật liệu đá chụp lại cube (A3 canhDoi). */
  let canhDoiCho = false;
  /** Tiêu điểm kính lúp cho độ sâu trường ảnh (A5 hk.datTieuDiem, chỉ bậc Cao): cập nhật tại chỗ mỗi khung ở kính lúp. */
  const tdLup: TieuDiem = { net: new THREE.Vector3(), tamDa: new THREE.Vector3(), banKinhDa: 0.62 };
  let tdBat = false;
  const vUv = new THREE.Vector3();
  const vUvDen = new THREE.Vector3();
  let loe: (PhanCanh & { datGoc(yaw: number): void; doiBac?(b: Bac): void }) | null = null;
  /** Bán kính ngang lớn nhất của khối đá (toạ độ khối, bất biến khi xoay quanh trục đứng): kính lưỡng sắc áp sát. */
  let banKinhNgang = 1;
  /** Bán kính bao của khối đá (lớn nhất của bán kính ngang, đỉnh, đáy; toạ độ khối): tỉ lệ đá ở kính lúp. */
  let banKinhKhoi = 1;
  const mauUvC = new THREE.Color(MAU_UV_MAC_DINH);
  const baoThe = new THREE.Group(); // chứa lớp bao thể của mẫu đang bày
  const giaDo = dungGiaDo(nc, vl);
  const nhan = giaDo.nhomNhan; // ổ nhẫn
  // v8 3D-2: bao thể (cả vật liệu loé) ẩn khi nghỉ nhưng biên dịch ở phần đầu của chuanBiCanh, trước mốc.
  baoThe.userData.chuanBiDau = true;
  xoay.add(baoThe, nhan);
  let bt: CoV14<ReturnType<typeof taoBaoThe>> | null = null;
  canh.add(giaDo.de);
  xoay.add(giaDo.nhip); // quay cùng đá: càng không quét xuyên đá khi xoay
  /** Các vật tạo nên hình bao của mẫu (viên đá, ổ nhẫn), mảng dùng lại. */
  const vatMau: THREE.Object3D[] = [nhan];

  /** Trạng thái dùng chung giữa lớp ghép, máy quay và hoạt cảnh từ chối. */
  const S: TrangThaiDat & {
    nhomDa: THREE.Group; dinhVat: number; dayVat: number; dinhNhan: number; dangTha(): boolean;
  } = {
    cheDo: 'nghi',
    coNhan: false,
    laTho: false,
    phong: 1,
    tieuCu: 50,
    soCoc: 5,
    choTuChoi: false,
    daDich: new THREE.Vector3(0, 0.78, 0),
    tiLeDich: 0.62,
    nhomDa,
    dangTha: () => cl.dangTha(),
    /** Đỉnh và đáy của khối đá (toạ độ trong khối, trước khi lật), để đặt đá chạm đúng mặt lăng kính. */
    dinhVat: 0.3,
    dayVat: 0.86,
    /** Đỉnh móng chấu (khi lật úp lên lăng kính, đây là điểm thấp nhất). */
    dinhNhan: 0,
  };

  // ---- Dụng cụ (vị trí, tỉ lệ, visible do tap-trung.ts đặt theo bo-cuc.ts) ----
  const cl = dungChatLong(nc, vl);
  const kxk = dungKhucXaKe(nc, vl);
  const pc = dungPhanCuc(nc, vl);
  const ls = dungLuongSac(nc, vl);
  const uvDc = dungDenUv(nc, vl);
  const lup = dungKinhLup(nc, vl);
  const dungCu: DungCu3D[] = [kxk, pc, ls, uvDc, cl, lup];
  for (const d of dungCu) canh.add(d.nhom);
  // #14 (A4): đường cạnh đáy nhân đôi nằm trong nhóm xoay của đá (cùng hệ khối với viên đá).
  xoay.add(lup.canhDay);
  const tc3 = taoTuChoi(nc, vl.kim as THREE.MeshStandardMaterial, cl.nhom, () => cl.xCoc?.(0));

  // ---- Hậu kỳ (P2): bloom, vignette; MSAA ở render target ----
  const hk = taoHauKy(nc);
  /** Thị kính khúc xạ kế bằng WebGL (A6): vẽ đè sau hk.ve(); datDoMo (nếu A6 có) cho lúc hiện dần khi ghé mắt. */
  let tkgl: ThiKinhGl | null = null;
  try { tkgl = taoThiKinhGl(nc); } catch (e) { console.info('[ban-3d] không tạo được thị kính GL', e); }

  // ---- Máy quay, chế độ tập trung (kèm đèn nhấn, vignette theo dụng cụ), tương tác ----
  const mq = taoMayQuay(nc);
  const tt = taoTapTrung(nc, dungCu, { mq, mau: () => vatMau, hk });
  const tg = taoTuongTac(nc, dungCu, { re: (ma) => tt.datRe(ma) });

  // ---- Hiệu ứng (P10) và hiệu năng (P12): lỗi ở đây không được làm hỏng bàn ----
  let hu: HieuUng | null = null;
  try { hu = taoHieuUng(canh, { giam: giam.matches, bac: bacHien }); } catch (e) { console.info('[ban-3d] không tạo được hiệu ứng', e); }
  const khiDoiGiam = () => hu?.datTuyChon?.({ giam: giam.matches });
  giam.addEventListener?.('change', khiDoiGiam);
  let bdt: { khung(dtMs: number): void; dung(): void } | null = null;
  function taoBdt() {
    try { bdt?.dung(); } catch { /* đã dừng */ }
    bdt = null;
    try {
      bdt = taoBoDieuTiet(nc.renderer, {
        bac: bacHien,
        onDoi: () => { nc.doiCo(); nc.yeuCauVe(); },
        // Kế hoạch 3.2 "Hạ bậc": tắt nhân đôi → 3 tia → bỏ BVH về khúc xạ giả, trước khi giảm pixelRatio.
        haChatLuong: () => {
          if (bacHien !== 'cao' || !vlDa || mucHa >= 3) return false;
          mucHa++;
          vlDa.datMucHa(mucHa);
          nc.yeuCauVe();
          return true;
        },
      });
    } catch (e) { console.info('[ban-3d] không tạo được bộ điều tiết', e); }
  }
  taoBdt();

  // ---- Trạng thái vẽ ----
  let yaw = 0;
  /** Tween góc xoay (#10): từ yawTu đi yawLech (đường ngắn) trong yawMs, xong thì đặt đúng yawDich. */
  let yawChay = false, yawTu = 0, yawLech = 0, yawDich = 0, yawBd = 0, yawMs = 0;
  /** Đặt góc xoay đang hiện và báo các phần theo góc (điểm loé, đĩa phân cực, kính lưỡng sắc). Không cấp phát. */
  function apYaw(d: number) {
    yaw = d;
    const r = (d * Math.PI) / 180;
    loe?.datGoc(r);
    if (S.cheDo === 'phan-cuc') pc.datGoc(r);
    else if (S.cheDo === 'luong-sac') ls.datGoc(r);
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  let hienBT = 0;
  let uv: { bat: boolean; coMau: boolean; song: SongUV } = { bat: false, coMau: false, song: 'dai' };
  /** Phát quang của lần bật UV đang sáng (hieu-ung phatQuangUv giữ lân quang theo bài từ lần bật). */
  const pqVao: PhatQuangVao = { mau: MAU_UV_MAC_DINH, cuong: 1, lanQuang: 0 };
  let daPhatQuang = false;
  let sangPC = 0;
  /** Bậc Thấp, chế độ phân cực: emissive phân cực do hieu-ung (A7) ghi; cờ để nhả đúng lúc (không nhả nhầm UV). */
  let pcThap = false;
  /** Ghé mắt khúc xạ kế: chờ máy quay tới chén mắt rồi cho thị kính GL hiện dần. */
  let choGhe: (() => void) | null = null;
  let tkHien = 1, tkBd = -1;
  /** Kính lúp: thời điểm (performance.now) máy quay qua mặt kính, -1 = đã báo. */
  let tQuaKinh = -1;
  const ngheQua = new Set<(ms: number) => void>();
  /** Góc tấm phân cực trên (độ; 90 = bắt chéo, mặc định) và đa sắc đang áp: giữ để áp lại khi đổi mẫu. */
  let gocTren = 90;
  let daSacHien: DaSac3D | null = null;
  let hoat: Hoat | null = null;
  let rungTuChoi = false; // đã rung + vệt đỏ cho lần từ chối đang chạy
  const diemMay: DiemMay = { pos: new THREE.Vector3(), nhin: new THREE.Vector3(), fov: 34 };
  const diemTam: DiemMay = { pos: new THREE.Vector3(), nhin: new THREE.Vector3(), fov: 34 };
  /** Dụng cụ (và 'nghi') đã ghé trong mẫu này: lần thứ hai chuyển cảnh 150 ms. */
  const daGhe = new Set<MaDungCu | 'nghi'>();

  // Viên đá chuyển cùng nhịp máy quay (thay lerp mũ của V14: dừng đúng lúc, không kéo dài 1,3 s).
  const daTu = new THREE.Vector3();
  let daS0 = 0.62, daBd = 0, daMs = 0, daChay = false;
  let nayBd = -1;
  function chuyenDa(ms: number) {
    if (cl.dangTha()) return;
    if (giam.matches || ms <= 0) {
      daChay = false;
      nhomDa.position.copy(S.daDich);
      nhomDa.scale.setScalar(S.tiLeDich);
      return;
    }
    daTu.copy(nhomDa.position);
    daS0 = nhomDa.scale.x;
    daBd = performance.now();
    daMs = ms;
    daChay = true;
  }

  /** Mẫu đang bày (để datBaoThe dựng lại lớp bao thể mà không dựng lại viên đá). */
  let mauHien: MauVat | null = null;
  /** Hạt số của mẫu (băm màu, kiểu cắt, dạng thô): hatCua dựng hàm rand, A3/A4 nhận chính số này. */
  const hatSo = (m: MauVat) => [...m.mau, ...m.kieu, ...(m.dangTho ?? '')].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const hatCua = (m: MauVat) => hatGiong(hatSo(m));
  let khoiHien: ReturnType<typeof khoiDa> | null = null;
  /** 3D-Đ11: cục đá mẹ của mẫu thô (con của vat) và vật liệu dùng chung giữa các mẫu. */
  let meshDaMe: THREE.Mesh | null = null;
  let vlDaMe: VatLieuDaMe | null = null;
  function boDaMe() {
    if (!meshDaMe) return;
    meshDaMe.removeFromParent();
    meshDaMe.geometry.dispose();
    meshDaMe = null;
  }
  function datMauVat(m: MauVat) {
    huyHoat();
    cl.huyTha(); // đổi mẫu giữa lúc thả: huỷ cú thả cũ (promise báo bị huỷ), không để RAF cũ kéo đá mới
    mauHien = m;
    banGo.datNhanMau(chuNhanMau({ maCa: m.maCa, hinhThuc: m.hinhThuc }));
    if (vat) {
      hu?.phatQuang(vat, null, 0);
      daPhatQuang = false;
      pcThap = false;
      boDaMe();
      xoay.remove(vat);
      vat.geometry.dispose();
      vlDa?.huy();
      loe?.huy();
      loe = null;
    }
    const rand = hatCua(m);
    S.laTho = m.hinhThuc === 'tho';
    const ts: ThongSoDa = {
      mau: m.mau, kieu: m.kieu, tho: S.laTho, ...(m.dangTho ? { dangTho: m.dangTho } : {}), ior: m.ri, tanSac: m.tanSac, catKhaiRo: m.catKhaiRo,
      quangTinh: m.quangTinh ?? null, luongChiet: m.luongChiet ?? null, nhanDoi: m.nhanDoi ?? false,
      daSac: m.daSac ?? null, ...(m.phanCuc ? { phanCuc: m.phanCuc } : {}),
      // Đợt "hình trong dụng cụ" (#2, #5, #21): chỉ thêm khi có, thiếu = như cũ.
      ...(m.nBeta != null ? { nBeta: m.nBeta } : {}),
      ...(m.kim3Huong ? { kim3Huong: true } : {}),
      ...(m.kimSongSong ? { kimSongSong: true } : {}),
      ...(m.tapHop ? { tapHop: true } : {}),
      ...(m.banTrong ? { banTrong: true } : {}),
      ...(m.anhLabrador ? { anhLabrador: true } : {}),
    };
    const kd = khoiDa(ts, rand);
    khoiHien = kd;
    S.dinhVat = kd.dinh;
    S.dayVat = kd.day;
    // Mũi nhíp (ở x ≈ 0,62 trong hình nhíp) chạm mép gờ: dời theo bán kính thật của đá (brilliant 1, bậc 1,25).
    kd.hinh.computeBoundingBox();
    const bk = kd.hinh.boundingBox ? kd.hinh.boundingBox.max.x : 1;
    giaDo.nhip.position.x = bk - 0.65; // mũi lấn vào 0,03: hai hàm ôm sát trên dưới gờ, không cắm vào mặt vương miện
    {
      // Một lần mỗi mẫu (không trong vòng vẽ): bán kính ngang lớn nhất qua mọi đỉnh.
      const vt = kd.hinh.attributes.position;
      let r2 = 0;
      for (let i = 0; i < vt.count; i++) { const x = vt.getX(i), z = vt.getZ(i); if (x * x + z * z > r2) r2 = x * x + z * z; }
      banKinhNgang = r2 > 0 ? Math.sqrt(r2) : bk;
    }
    banKinhKhoi = Math.max(banKinhNgang, kd.dinh, kd.day);
    vlDa = taoVatLieuDaDongBo(ts, kd, nc);
    if (mucHa > 0) vlDa.datMucHa(mucHa);
    // A3: trục vệt căng ADR theo hạt của mẫu (#17); nền trường sáng/tối khi đang soi lúp (#18).
    vlDa.datHatPC(hatSo(m));
    vlDa.datTruongLup(S.cheDo === 'kinh-lup' ? truongLup : null);
    // A4 (#14): đường cạnh đáy theo khối đá và lưỡng chiết của mẫu.
    lup.datMauCanh(kd, {
      mau: m.mau, ri: m.ri, luongChiet: m.luongChiet ?? null, nhanDoi: m.nhanDoi ?? false, quangTinh: m.quangTinh ?? null,
      hat: hatSo(m),
    }, S.laTho);
    vat = new THREE.Mesh(kd.hinh, vlDa.vatLieu);
    vat.castShadow = true;
    xoay.add(vat);
    if (m.daMe && S.laTho && kd.hinh.boundingBox) {
      // 3D-Đ11: hạt riêng (hatSo + 1) để không đổi chuỗi rand của bao thể; đáy cục trùng đáy mẫu (không cắm xuống khay).
      vlDaMe ??= taoVatLieuDaMe(bacHien);
      meshDaMe = new THREE.Mesh(khoiDaMeBam(kd.hinh.boundingBox, hatGiong(hatSo(m) + 1)), vlDaMe.vatLieu);
      meshDaMe.castShadow = true;
      meshDaMe.receiveShadow = true;
      meshDaMe.raycast = () => {};
      vat.add(meshDaMe);
    }
    vlDa.ganMesh?.(vat);
    daSacHien = m.daSac ?? null;
    apQuang();
    // Bậc Cao: khúc xạ BVH tải lười do vat-lieu-da.ts tự gọi (đổi vật liệu khi xong; lỗi thì giữ MeshPhysical).
    try { loe = taoDiemLoe(nc, vat, { trong: vlDa.truyenQuaGoc > 0 }); } catch { loe = null; }
    vatMau.length = 0;
    vatMau.push(vat, nhan);
    dungNhan(m.hinhThuc);
    yaw = 0;
    yawChay = false;
    S.choTuChoi = false;
    if (S.gheMat) {
      // Mẫu mới: rời mắt khỏi thị kính (UI mở lại khi đo); promise đang chờ xong luôn.
      S.gheMat = false;
      const x = choGhe;
      choGhe = null;
      x?.();
      tkBd = -1;
      tkgl?.datKhucXa(null);
      kxk.datNap(false);
    }
    daGhe.clear();
    S.tieuCu = 50;
    apCheDo(0);
    dungBaoThe(m, rand);
    apDen();
    apPhanCucThap();
    nc.yeuCauVe();
    nc.yeuCauBong();
    // Biên dịch trước vật liệu của mẫu mới (chương trình thường đã có sẵn: nhanh). P7 có thể gọi chuanBi() ngay sau
    // datMauVat và chờ; lần gọi trong setTimeout trả lại cùng promise.
    if (!choBienDich) {
      huaChuanBi = null;
      window.setTimeout(() => { void chuanBi(); }, 0);
    } else chuanBiLai = true; // v8 3D-2: lần chuẩn bị đang chạy chưa có mẫu này: chạy lại khi xong
  }

  function dungNhan(h: HinhThuc) {
    const r = giaDo.nhan(h);
    S.coNhan = h === 'gan-lo' || h === 'gan-che';
    S.dinhNhan = r?.dinh ?? 0;
    // Kính lúp chọn tỉ lệ theo bán kính bao (#16): có nhẫn thì tính cả chấu ôm gờ (đai dưới đá được phép ra khỏi vòng).
    S.banKinh = S.coNhan ? Math.max(banKinhKhoi, 1.1) : banKinhKhoi;
    canhDoiCho = true;
    apTuTheLuongSac();
  }

  /** Kính lưỡng sắc áp sát mẫu (bo-cuc.ts tuTheLuongSac): theo chỗ đá ở chế độ lưỡng sắc và cỡ thật của mẫu. */
  const tamLs = new THREE.Vector3();
  const tuTheLs = { x: 0, y: 0, z: 0, s: 1, ry: 0 };
  function apTuTheLuongSac() {
    const tiLe = 0.62; // cùng may-quay.ts tinhDich ở chế độ lưỡng sắc
    tamLs.set(0, 0.85 + (S.coNhan ? 0.75 : 0), 0);
    // Chấu nhẫn ôm gờ nhô ra ngoài đá một chút; đá nghiêng 0,32 rad ở chế độ này: cộng lề 0,05 (đơn vị khối).
    const r = (Math.max(banKinhNgang, S.coNhan ? 1.05 : 0) + 0.05) * tiLe;
    tt.datTuTheDung('luong-sac', tuTheLuongSac(tamLs, tiLe, r, tuTheLs));
    // Máy quay phụ ở lỗ vào (A6) nhìn vào tâm mẫu ở chế độ lưỡng sắc; theo `xoay` để vẽ lại khi đá xoay.
    ls.datDich(tamLs, Math.max(banKinhNgang, S.coNhan ? 1.05 : 0) * tiLe, xoay);
  }

  /** Trường sáng/tối của kính lúp: giữ để áp lại khi dựng lại bao thể. */
  let truongLup: TruongSang = 'toi';
  function dungBaoThe(m: MauVat, rand: () => number) {
    bt?.huy();
    // Cờ kim (#5) đi cùng tham số quang; biến trung gian để kiểu QuangBaoThe (A4) thêm trường lúc nào cũng khớp.
    const quang: QuangBaoThe & CoBaoThe = {
      ri: m.ri, luongChiet: m.luongChiet ?? null, nhanDoi: m.nhanDoi ?? false,
      ...(m.kim3Huong ? { kim3Huong: true } : {}), ...(m.kimSongSong ? { kimSongSong: true } : {}),
      ...(m.hinhThuc === 'tho' ? { tho: true } : {}),
    };
    bt = taoBaoThe(nc, m.baoThe, m.catKhaiRo, khoiHien, rand, m.mau, quang);
    bt.datTieuCu?.(S.tieuCu);
    bt.datTruong?.(truongLup);
    baoThe.add(bt.nhom);
  }

  /** Tính đích máy quay và viên đá theo chế độ rồi chuyển (ms 0 = đặt ngay). */
  function apCheDo(ms: number, tre = 0) {
    mq.tinhDich(S, diemMay);
    mq.diToi(diemMay, ms, tre);
    chuyenDa(ms);
    apPhanChieu();
    apTieuDiem();
    nc.yeuCauVe();
    nc.yeuCauBong();
  }

  /**
   * Vệt phản chiếu (và bóng nướng ở bậc không bóng) của đá trên tấm lót (A5 ban-go.ts): chỉ khi đá nằm trên đế giữa bàn
   * (nghỉ, đèn UV, kính lưỡng sắc); nhấc lên dụng cụ khác thì tắt.
   */
  function apPhanChieu() {
    const tren = !!vat && !!mauHien && !cl.dangTha() && (S.cheDo === 'nghi' || S.cheDo === 'uv' || S.cheDo === 'luong-sac');
    banGo.datPhanChieu(tren ? { mau: mauHien!.mau, x: S.daDich.x, z: S.daDich.z, banKinh: banKinhNgang * S.tiLeDich } : null);
  }

  /** Độ sâu trường ảnh kính lúp (A5): bật khi soi kính lúp, tắt khi rời. hau-ky.ts chỉ dùng ở bậc Cao. */
  function apTieuDiem() {
    const bat = S.cheDo === 'kinh-lup' && !!vat;
    if (bat) capNhatTieuDiem();
    if (bat === tdBat) return;
    tdBat = bat;
    hk.datTieuDiem(bat ? tdLup : null);
  }
  const vNet = new THREE.Vector3();
  /** Khoảng cách y giữa hai lớp bao thể kề nhau (đơn vị khối; A4: y đại diện 0,16 / 0 / −0,2). */
  const KHOANG_LOP_Y = 0.18;
  /**
   * Điểm nét theo núm lấy nét (không cấp phát): 50 = lớp giữa (y ≈ 0 trong khối), mỗi 14 nấc một lớp (LECH_LOP,
   * lop-bao-the.ts), các lớp cách nhau ≈ 0,12 đơn vị khối (bao-the.ts chia lớp ở ±0,07); kẹp trong đá; dời biểu kiến
   * y/RI như bao thể (quy ước trình bày, quyết định 8).
   */
  function capNhatTieuDiem() {
    const y0 = Math.min(S.dinhVat, Math.max(-S.dayVat, ((50 - S.tieuCu) / LECH_LOP[2]) * KHOANG_LOP_Y));
    vNet.set(0, y0 + dichBieuKien(y0, S.dinhVat, mauHien?.ri), 0);
    xoay.updateWorldMatrix(true, false);
    tdLup.net.copy(vNet);
    xoay.localToWorld(tdLup.net);
    nhomDa.getWorldPosition(tdLup.tamDa);
    tdLup.banKinhDa = banKinhNgang * nhomDa.scale.x;
  }

  /** Đẩy đa sắc và góc tấm trên vào vật liệu đá (A3), kính lưỡng sắc, kính phân cực (A6). */
  function apQuang() {
    const v = vlDa as (VatLieuDaV14 & CoQuang) | null;
    v?.capNhatDaSac?.(daSacHien);
    v?.datGocTren?.(gocTren);
    (ls as typeof ls & CoQuang).capNhatDaSac?.(daSacHien);
    (pc as typeof pc & CoQuang).datGocTren?.(gocTren);
    ls.lamMoi(); // ảnh thị kính lưỡng sắc vẽ lại (đá đổi màu theo hướng)
  }

  /**
   * Tắt phát quang của đá: hieu-ung (A7) tắt dần e^(−t/τ) theo lân quang nếu lần bật có lân quang (bài ghi), không thì
   * về emissive gốc trong 250 ms. Giảm chuyển động: tắt hẳn ngay.
   */
  function tatPhatQuang() {
    if (!vat || !hu || !daPhatQuang) return;
    daPhatQuang = false;
    hu.phatQuangUv(vat, pqVao, false);
  }

  /** Phân cực ở bậc Thấp (không có lượt vẽ phân cực của A3): emissive = màu phân cực × độ sáng, qua hieu-ung (A7). */
  function apPhanCucThap() {
    if (!vat || !hu) return;
    const bat = bacHien === 'thap' && S.cheDo === 'phan-cuc' && !!vlDa;
    if (bat) {
      hu.phanCuc(vat, vlDa!.mauPC.getHex(), sangPC);
      pcThap = true;
    } else if (pcThap) {
      hu.phanCuc(vat, null, 0);
      pcThap = false;
    }
  }

  /** Đẩy chế độ hiện tại vào đèn, hậu kỳ, vật liệu đá (theo hợp đồng của P1, P2). */
  function apDen() {
    const toi = S.cheDo === 'uv' && uv.bat;
    tt.datToi(toi);
    den.datCheDo(S.cheDo === 'nghi' ? null : S.cheDo, { bat: uv.bat, song: uv.song }, sangPC);
    hk.datUv(toi);
    vlDa?.datCheDo(toi ? 'uv' : S.cheDo === 'phan-cuc' ? 'phan-cuc' : 'thuong', { sang: sangPC, mauUv: uv.coMau ? `#${mauUvC.getHexString()}` : null });
  }

  // ---- Hoạt cảnh từ chối (F6) ----
  const datLaiHoat = () => tc3.datLai(S);
  function huyHoat() {
    if (!hoat) return;
    const x = hoat.xong;
    hoat = null;
    datLaiHoat();
    nc.yeuCauVe();
    x();
  }

  // ---- Biên dịch trước (P12) ----
  let huaChuanBi: Promise<void> | null = null;
  let choBienDich = false;
  /** Có mẫu mới bày trong lúc đang chuẩn bị: chuẩn bị lại một lần khi lần đang chạy xong. */
  let chuanBiLai = false;
  /** Chỉ lần chuẩn bị đầu (mở bàn) mới hoãn vẽ; mẫu sau vẫn vẽ trong lúc biên dịch vật liệu mới (thường đã có sẵn). */
  let chanVe = true;
  function chuanBi(): Promise<void> {
    if (huaChuanBi) return huaChuanBi;
    choBienDich = true;
    const het = new Promise<void>((r) => window.setTimeout(r, 2500));
    // Cảnh (mọi vật liệu, kể cả dụng cụ ẩn) và lượt vẽ RT nhoè của bao thể (A4: chương trình khác lượt chính).
    try { cl.chuanBi(nhomDa); } catch { /* biên dịch lúc vẽ */ }
    const viec = Promise.all([
      chuanBiCanh(nc.renderer, canh, nc.may).catch(() => undefined),
      (bt?.chuanBi?.() ?? Promise.resolve()).catch(() => undefined),
    ]);
    huaChuanBi = Promise.race([viec, het]).then((): Promise<void> | void => {
      // v8 3D-2: mẫu bày giữa lúc đang chuẩn bị (lần đầu chạy theo hẹn 400 ms trước khi có mẫu): chuẩn bị lại cho mẫu
      // đó trước khi mở bàn, không để chương trình của mẫu biên dịch ở khung đầu. Lời gọi cũ chờ cả lần sau.
      if (chuanBiLai && !daHuy) {
        chuanBiLai = false;
        huaChuanBi = null;
        return chuanBi();
      }
      // Shader vá của đá không chạy được trên GPU này: A3 bỏ vá, về MeshPhysical (không để đá đen/lỗi).
      try { vlDa?.kiemBienDich?.(nc.renderer); } catch { /* giữ nguyên */ }
      choBienDich = false;
      chanVe = false;
      // v8 3D-4: không yeuCauBong ở đây. chuanBiCanh đã nướng bóng ở trạng thái thật sau lượt vẽ thử; vật dịch chuyển
      // sau đó tự yêu cầu. Gọi thêm thì khung đầu (thường là khung cuối khi bàn đứng yên) vẽ lại bóng.
      nc.yeuCauVe();
    });
    return huaChuanBi;
  }
  // Chưa ai bày mẫu sau 400 ms: vẫn biên dịch bàn và dụng cụ.
  const henChuanBi = window.setTimeout(() => { void chuanBi(); }, 400);

  // ---- Vòng vẽ (theo yêu cầu; khung chung ở nen/renderer.ts) ----
  const l = taoBoLerp();
  let hoatXongKhung = false;
  const lopGhep: PhanCanh = {
    capNhat(dt, t, dtThoMs) {
      l.batDau();
      const k = giam.matches ? 1 : 1 - Math.exp(-dt * 7); // nhịp của đèn và vật liệu (den.ts suy dt từ k này)
      let dong = mq.capNhat!(dt, t);
      if (tt.capNhat!(dt, t)) dong = true;
      // Kính lúp: máy quay vừa qua mặt kính → báo UI co khung tròn trong thời gian máy quay còn đi.
      if (tQuaKinh >= 0 && t >= tQuaKinh) {
        tQuaKinh = -1;
        baoQuaKinh(mq.conLai());
      }
      // Ghé mắt: máy quay tới chén mắt thì xong promise, thị kính GL hiện dần GHE_MAT.msHien.
      if (choGhe && !mq.dangChuyen()) {
        const x = choGhe;
        choGhe = null;
        tkBd = giam.matches ? -1 : t;
        tkHien = giam.matches ? 1 : 0;
        tkgl?.datDoMo?.(tkHien);
        x();
      }
      if (tkBd >= 0) {
        tkHien = Math.min(1, (t - tkBd) / GHE_MAT.msHien);
        tkgl?.datDoMo?.(tkHien);
        if (tkHien >= 1) tkBd = -1;
        else dong = true;
      }
      let hoatXong = false;
      const eHoat = hoat ? t - hoat.bd - hoat.tre : -1;
      if (hoat && eHoat >= 0) {
        hoatXong = tc3.khungHoat(hoat, eHoat, S);
        const mc = CHAM_TU_CHOI[hoat.ma];
        if (eHoat >= mc && !rungTuChoi) {
          rungTuChoi = true;
          vTam.copy(nhomDa.position);
          vTam.y -= Math.max(S.dinhVat, S.coNhan ? S.dinhNhan : 0) * nhomDa.scale.x;
          hu?.vetDo?.(vTam.clone(), 0.4);
        }
        // Rung ngang tắt dần 200 ms ngay khi chạm (không rung khi giảm chuyển động).
        if (!giam.matches && eHoat >= mc && eHoat < mc + 200) {
          const u = (eHoat - mc) / 200;
          nhomDa.position.x += Math.sin(u * Math.PI * 8) * 0.018 * (1 - u);
        }
      } else if (!cl.dangTha()) {
        let s = S.tiLeDich;
        if (daChay) {
          const p = Math.min(1, Math.max(0, (t - daBd) / daMs));
          const e = easeOutCubic(p);
          nhomDa.position.lerpVectors(daTu, S.daDich, e);
          s = daS0 + (S.tiLeDich - daS0) * e;
          if (p >= 1) daChay = false;
          else dong = true;
          nc.yeuCauBong();
        } else if (nhomDa.position.distanceToSquared(S.daDich) > 1e-10) {
          nhomDa.position.copy(S.daDich); // thao tác tay (núm lấy nét): theo ngay
          nc.yeuCauBong();
        }
        if (nayBd >= 0) {
          const p = (t - nayBd) / MS_NAY;
          if (p >= 1) nayBd = -1;
          else {
            s *= 1 + 0.03 * Math.sin(Math.max(0, p) * Math.PI);
            dong = true;
          }
        }
        if (Math.abs(nhomDa.scale.x - s) > 1e-6) nhomDa.scale.setScalar(s);
      }
      // Đá rời: nằm trên đế nhung khi nghỉ; kẹp bằng nhíp khi soi kính lúp.
      giaDo.de.visible = !S.coNhan && (S.cheDo === 'nghi' || S.cheDo === 'uv' || S.cheDo === 'luong-sac');
      giaDo.nhip.visible = !S.coNhan && S.cheDo === 'kinh-lup';
      tamLot.visible = S.cheDo !== 'khuc-xa-ke' && S.cheDo !== 'phan-cuc';
      // Nhãn mẫu vật (3D-Đ14) ẩn khi dùng dụng cụ, như nhãn chữ của dụng cụ (P3) chỉ hiện ở chế độ của nó.
      banGo.nhanMau.visible = S.cheDo === 'nghi' && banGo.coNhanMau();
      if (yawChay) {
        const p = Math.min(1, Math.max(0, (t - yawBd) / yawMs));
        if (p >= 1) { yawChay = false; apYaw(yawDich); }
        else { apYaw(yawTu + yawLech * easeOutCubic(p)); dong = true; }
      }
      const gocYaw = (yaw * Math.PI) / 180;
      xoay.rotation.set(S.cheDo === 'khuc-xa-ke' ? Math.PI : S.cheDo === 'phan-cuc' ? 0 : S.cheDo === 'kinh-lup' ? 0.18 : 0.32, gocYaw, 0);
      if (bt) {
        bt.datHien(hienBT);
        bt.capNhatV14?.(gocYaw);
        if (bt.capNhat?.(dt, t)) dong = true;
      }
      // A4 (#18): lớp bề mặt còn hiện khi các lớp bao thể chưa nét, nên chỉ theo chế độ.
      baoThe.visible = S.cheDo === 'kinh-lup';
      if (tdBat) capNhatTieuDiem(); // hau-ky đọc lại vector mỗi khung (CoC, bậc Cao)
      // Đèn, vật liệu đá theo chế độ (P2, P1)
      const toi = S.cheDo === 'uv' && uv.bat;
      den.capNhatV14?.(S.cheDo, toi, sangPC, t, l, k);
      if (den.capNhat?.(dt, t)) dong = true;
      // (Ống đèn UV: den-uv.ts tự ghi độ sáng theo nhịp nháy của nó, A7.)
      if (kxk.vlDenNatri) kxk.vlDenNatri.emissiveIntensity = S.cheDo === 'khuc-xa-ke' ? 3 : 0.6;
      // (Cửa sáng kính phân cực: phan-cuc.ts tự đặt cường độ trong onBeforeRender, trường tối đều theo góc tấm trên.)
      vlDa?.capNhatV14({ cheDo: S.cheDo, toi, uvCoMau: uv.coMau, mauUv: mauUvC, sangPC, k, l });
      // v7 3D-2: hiện tượng quang học theo đèn chủ đạo: đèn bút khi soi kính lúp, còn lại đèn bàn. Chỉ đổi uniform.
      if (vlDa && vat) {
        if (S.cheDo === 'kinh-lup') huongDenBut(truongLup, nc.may, vHuongDen);
        else den.huongChinh(vat.getWorldPosition(vTamDa), vHuongDen);
        vlDa.datHuongDen(vHuongDen);
      }
      if (loe?.capNhat?.(dt, t)) dong = true;
      for (const d of dungCu) if (d.capNhat?.(dt, t)) dong = true;
      if (canh.background instanceof THREE.Color) l.LC(canh.background, toi ? NEN_UV[uv.song] : MAU_NEN, k);
      // Hiệu ứng (P10) cập nhật sau vật liệu đá: lúc đang tăng dần phát quang thì hiệu ứng thắng trong khung.
      if (hu?.capNhat(dt)) dong = true;
      bdt?.khung(dtThoMs ?? dt * 1000); // khoảng rAF thật (chưa kẹp 50 ms): đo được khung dài
      if (l.lechVat() > 1e-4 || cl.dangTha() || hoat) nc.yeuCauBong();
      hoatXongKhung = hoatXong;
      const conDong = dong || l.lech() > 1e-4;
      // Chuyển cảnh vừa dừng sau khi đổi dụng cụ/nhẫn/đèn: cube của BVH chụp lại một lần (không chụp giữa chừng).
      if (canhDoiCho && !conDong && !daChay) { canhDoiCho = false; vlDa?.canhDoi(); }
      return conDong;
    },
    sauVe() {
      if (hoatXongKhung && hoat) {
        const x = hoat.xong;
        hoat = null;
        datLaiHoat();
        nhomDa.position.copy(S.daDich);
        nc.yeuCauVe();
        x();
      }
      hoatXongKhung = false;
      tt.sauVe();
    },
    huy() {
      window.clearTimeout(henChuanBi);
      giam.removeEventListener?.('change', khiDoiGiam);
      tg.huy();
      tt.huy();
      mq.huy();
      try { hu?.huy(); } catch { /* đã dọn */ }
      try { bdt?.dung(); } catch { /* đã dừng */ }
      bt?.huy();
      loe?.huy();
      vlDa?.huy();
      boDaMe();
      vlDaMe?.huy();
      vlDaMe = null;
      tkgl?.huy();
      ngheQua.clear();
      for (const d of dungCu) d.huy();
      donNhom(canh, dungChung);
      huyVatLieu(nc);
      banGo.huy();
      giaDo.huy();
      tc3.huy();
      mt.huy();
      den.huy();
      hk.huy();
    },
  };
  // Đổi cỡ khung: đăng ký sau khi mọi biến trạng thái đã khai báo (nc.doiCo gọi lại ngay, đồng bộ).
  nc.khiDoiCo(hk.doiCo);
  let coTruoc = '';
  nc.khiDoiCo((w, h) => {
    // Chỉ đổi pixelRatio (bộ điều tiết P12) thì không đụng máy quay: không cắt ngang chuyển cảnh đang chạy.
    const co = `${w}x${h}`;
    if (co === coTruoc) return;
    coTruoc = co;
    mq.doiCo(w, h);
    apCheDo(0); // khung đổi tỉ lệ: đặt lại điểm máy quay (khung hẹp lùi ra) ngay, không chuyển cảnh
  });
  nc.doiCo();

  // Đổi bậc (người chơi chọn hoặc renderer tự hạ khi máy chậm): vật liệu, BVH, bao thể, dụng cụ, hiệu ứng, bộ điều tiết.
  function apBac(moi: Bac) {
    if (daHuy || moi === bacHien) return;
    bacHien = moi;
    doiBacVatLieu(nc, moi);
    mucHa = 0;
    vlDa?.datMucHa(0);
    vlDa?.doiBac?.(moi);
    vlDaMe?.datBac(moi);
    banGo.doiBac?.(moi); // bóng nướng theo shadow map của bậc mới, clearcoat, sheen
    bt?.doiBac?.(moi);
    loe?.doiBac?.(moi);
    tkgl?.doiBac?.(moi);
    for (const d of dungCu) d.doiBac?.(moi);
    mt.doiBac?.(moi);
    hu?.datTuyChon?.({ bac: moi });
    apPhanCucThap();
    taoBdt();
    nc.yeuCauVe();
    nc.yeuCauBong();
  }
  nc.khiDoiBac?.(apBac);

  nc.datVe(() => {
    if (choBienDich && chanVe) { nc.yeuCauVe(); return; } // lần đầu đang biên dịch trước: chưa vẽ (lớp 2D còn hiện bên dưới)
    hk.ve();
    tkgl?.ve(); // thị kính khúc xạ kế (chỉ vẽ khi mở): đè lên canvas, không RT
  }, [lopGhep], {
    ban: () => cl.dangTha() || hoat !== null,
    nghi: () => false,
  });

  /** Đổi chế độ dụng cụ (dùng chung cho cheDo và tuChoi). Trả thời lượng chuyển cảnh. */
  function doiCheDo(ma: MaDungCu | null): number {
    const moi = ma ?? 'nghi';
    const cu = S.cheDo;
    if (moi !== cu) cl.huyTha();
    S.cheDo = moi;
    if (moi !== 'khuc-xa-ke' && (S.gheMat || cu === 'khuc-xa-ke')) {
      // Rời khúc xạ kế: rời mắt, đóng thị kính GL, mở nắp (khuc-xa-ke.ts tự mở nắp khi không còn 'dang-dung').
      S.gheMat = false;
      const x = choGhe;
      choGhe = null;
      x?.();
      tkBd = -1;
      tkgl?.datKhucXa(null);
    }
    if (cu === 'luong-sac' && moi !== 'luong-sac') tkgl?.datLuongSac(null);
    if (cu === 'phan-cuc' && moi !== 'phan-cuc') tkgl?.datHoiTu(null);
    if (moi !== cu) {
      vlDa?.datTruongLup(moi === 'kinh-lup' ? truongLup : null);
      if (moi !== 'kinh-lup') { vlDa?.datMoDa(0); bt?.datThiSai?.(0, 0); }
    }
    if (moi !== cu) canhDoiCho = true;
    tQuaKinh = -1;
    if (S.cheDo !== 'uv' && uv.bat) {
      tatPhatQuang();
      uv = { bat: false, coMau: false, song: uv.song };
      uvDc.datUv(false, uv.song); // mô hình đèn (cần gạt, ống) về tắt, khớp nút HTML
    }
    const ms = moi === cu ? MS_LAP : daGhe.has(moi) ? MS_LAP : MS_CHUYEN;
    daGhe.add(moi);
    tt.datDangDung(ma, ms);
    tg.datBat(moi === 'nghi');
    tg.datHaiNgon(moi === 'kinh-lup');
    apDen();
    apPhanCucThap();
    return ms;
  }

  function baoQuaKinh(ms: number) {
    for (const cb of ngheQua) {
      try { cb(ms); } catch (e) { console.info('[ban-3d] lỗi ở người nghe qua-kinh', e); }
    }
  }

  /**
   * Chọn kính lúp: lần đầu trong mẫu (ms = MS_CHUYEN) kính bay lên chắn đường, máy quay trễ LUP_MO.treMay rồi chui qua
   * (bo-cuc.ts LUP_MO). Lần lặp, giảm chuyển động, quãng quá ngắn: không bay, báo 'qua-kinh' ngay.
   */
  const tuMay = new THREE.Vector3();
  function vaoKinhLup(ms: number) {
    const coBay = ms >= MS_CHUYEN && !giam.matches;
    apCheDo(ms, coBay ? LUP_MO.treMay : 0);
    if (coBay) {
      // Máy quay qua mặt kính khi easeOutCubic(p) = phanQuang: p = 1 − (1 − phanQuang)^(1/3).
      const pQua = pQuaKinh();
      const tQua = performance.now() + LUP_MO.treMay + pQua * ms;
      if (tt.bayLup(tuMay, diemMay.pos, tQua)) {
        tQuaKinh = tQua;
        return;
      }
    }
    baoQuaKinh(mq.conLai());
  }

  function huy() {
    if (daHuy) return;
    daHuy = true;
    huyHoat();
    cl.huyTha();
    nc.huy();
  }

  const ngheHop = new Set<(h: HopBao | null) => void>();
  tt.khiDoiHop((h) => { for (const cb of ngheHop) cb(h); });

  return {
    datMauVat,
    datBaoThe(ds: KieuBaoThe[], co?: boolean | CoBaoThe) {
      if (!mauHien) return;
      const c: CoBaoThe | null = typeof co === 'boolean' ? { kim3Huong: co, kimSongSong: mauHien.kimSongSong } : co ?? null;
      mauHien = { ...mauHien, baoThe: ds, ...(c ? { kim3Huong: !!c.kim3Huong, kimSongSong: !!c.kimSongSong } : {}) };
      dungBaoThe(mauHien, hatCua(mauHien));
      nc.yeuCauVe();
    },
    cheDo(ma: MaDungCu | null) {
      huyHoat();
      tuMay.copy(nc.may.position); // chỗ máy quay xuất phát (kính lúp bay tới chắn quãng này)
      const ms = doiCheDo(ma);
      S.choTuChoi = false;
      if (ma === 'kinh-lup') vaoKinhLup(ms);
      else apCheDo(ms);
    },
    datYaw(d: number, ms = 0) {
      if (!Number.isFinite(d)) return;
      if (ms <= 0 || giam.matches) {
        yawChay = false;
        apYaw(d);
        return;
      }
      // Đường ngắn: đích cách góc đang hiện ≤ 180° (giữ số người gọi đưa ở lúc xong, cho yawHien khớp st của UI).
      const lech = ((((d - yaw) % 360) + 540) % 360) - 180;
      if (Math.abs(lech) < 1e-6) { yawChay = false; apYaw(d); return; }
      yawTu = yaw;
      yawLech = lech;
      yawDich = d;
      yawBd = performance.now();
      yawMs = ms;
      yawChay = true;
      nc.yeuCauVe();
    },
    yawHien: () => yaw,
    hienBaoThe(v: number) {
      // Kính lúp vừa bắt sáng: loé nhỏ trên mặt đá (P10), một lần mỗi lần vượt ngưỡng.
      if (S.cheDo === 'kinh-lup' && v >= 0.6 && hienBT < 0.6 && hu) {
        nhomDa.getWorldPosition(vTam);
        vTam.y += S.dinhVat * nhomDa.scale.x;
        hu.loeSang(vTam.clone());
      }
      hienBT = v;
      nc.yeuCauVe();
    },
    datUv(bat: boolean, pq: MauUv | string | null, song: SongUV) {
      const truoc = uv.bat;
      // Chuỗi (chữ ký V15) = màu, cường độ 1, không lân quang. MauUv: cường độ theo chữ bài, lân quang theo bài.
      const mauPQ = pq === null ? null : typeof pq === 'string' ? pq : pq.mau;
      const cuong = pq === null ? 0 : typeof pq === 'string' ? 1 : Math.min(1, Math.max(0, pq.cuong));
      const coMau = !!mauPQ && cuong > 0;
      if (!bat && truoc) tatPhatQuang(); // lân quang của lần bật đang tắt (theo pqVao của lần bật)
      uv = { bat, coMau, song };
      if (bat && coMau) {
        pqVao.mau = mauPQ!;
        pqVao.cuong = cuong;
        pqVao.lanQuang = pq !== null && typeof pq !== 'string' ? Math.max(0, pq.lanQuang) : 0;
        // Vật liệu đá (nhánh UV còn lại của V14) ghi cùng giá trị cuối với hieu-ung: màu × cường độ × 1,8.
        mauUvC.set(mauPQ!).multiplyScalar(cuong);
      }
      uvDc.datUv(bat, song);
      apDen(); // den.ts đổi màu ánh UV theo sóng
      // Bật: hieu-ung (A7) sáng dần tới màu × cường độ (95% lúc 450 ms); trơ = tối hẳn, không quầng.
      if (vat && hu && bat) {
        hu.phatQuangUv(vat, coMau ? pqVao : null, true);
        daPhatQuang = true;
      }
      // Phát quang có chiều sâu (A3): mặt quay về đèn UV sáng hơn.
      if (vlDa && bat && coMau) {
        nhomDa.getWorldPosition(vUv);
        vlDa.datPhatQuangSau(1, uvDc.huongToiDen(vUv, vUvDen));
      }
      if (bat !== truoc) canhDoiCho = true;
      ls.lamMoi();
      nc.yeuCauVe();
    },
    capNhatDaSac(ds: DaSac3D | null) {
      daSacHien = ds;
      apQuang();
      nc.yeuCauVe();
    },
    datGocTren(gocDo: number) {
      if (!Number.isFinite(gocDo) || gocDo === gocTren) return;
      gocTren = gocDo;
      apQuang();
      nc.yeuCauVe();
    },
    datPhanCuc(s: number) {
      sangPC = s;
      pc.datSang(s);
      apDen();
      apPhanCucThap();
      nc.yeuCauVe();
    },
    gheMat(bat: boolean): Promise<void> {
      if (S.cheDo !== 'khuc-xa-ke' || S.choTuChoi || daHuy) return Promise.resolve();
      const truocDo = choGhe;
      choGhe = null;
      truocDo?.();
      if (bat === !!S.gheMat) return Promise.resolve();
      S.gheMat = bat;
      // Đậy nắp khi đọc (bài Kiểm định 2), nắp tựa lên đỉnh đá úp trên lăng kính (đơn vị cục bộ của khúc xạ kế).
      const caoDa = (S.dinhVat + (S.coNhan ? 2.175 : S.dayVat)) * S.tiLeDich;
      kxk.datNap(bat, caoDa);
      tkBd = -1;
      apCheDo(MS_CHUYEN);
      if (!bat) {
        tkHien = 0;
        tkgl?.datDoMo?.(0);
        return Promise.resolve();
      }
      tkHien = 0;
      tkgl?.datDoMo?.(0);
      return new Promise<void>((xong) => { choGhe = xong; nc.yeuCauVe(); });
    },
    thiKinhKhucXa(t: TrangThaiKhucXaGl | null, khung?: KhungThiKinh | null): boolean {
      if (t) {
        kxk.datChi(t.chi);
        kxk.datKinhPhanCuc(t.gocPC);
      }
      if (!tkgl) return false;
      const ve = tkgl.datKhucXa(S.cheDo === 'khuc-xa-ke' ? t : null, khung);
      if (ve && !S.gheMat) tkgl.datDoMo(1); // mở không qua ghé mắt (UI cũ): hiện ngay
      return ve;
    },
    thiKinhLuongSac(t: TrangThaiLuongSacGl | null, khung?: KhungThiKinh | null): boolean {
      if (!tkgl) return false;
      const ve = tkgl.datLuongSac(S.cheDo === 'luong-sac' ? t : null, ls.anh, khung);
      if (ve) tkgl.datDoMo(1);
      return ve;
    },
    thiKinhHoiTu(t: TrangThaiHoiTuGl | null, khung?: KhungThiKinh | null): boolean {
      if (!tkgl) return false;
      const ve = tkgl.datHoiTu(S.cheDo === 'phan-cuc' ? t : null, khung);
      if (ve) tkgl.datDoMo(1);
      return ve;
    },
    datCauHoiTu(bat: boolean, khiDoi?: (tien: number) => void) {
      pc.datCauHoiTu(bat, khiDoi);
      nc.yeuCauVe();
    },
    datThiSai(x: number, y: number) {
      bt?.datThiSai?.(x, y);
    },
    datMucHa(muc: number) {
      mucHa = Math.max(0, Math.min(3, Math.round(muc)));
      vlDa?.datMucHa(mucHa);
      nc.yeuCauVe();
    },
    datTruong(t: TruongSang) {
      truongLup = t;
      bt?.datTruong?.(t);
      vlDa?.datTruongLup(S.cheDo === 'kinh-lup' ? t : null);
      nc.yeuCauVe();
    },
    datPhong(p: number) {
      S.phong = p;
      lup.datPhong(p);
      if (S.cheDo === 'kinh-lup') mq.datPhong(p); // #16: chỉ hẹp góc nhìn, máy quay không tiến
      nc.yeuCauVe();
    },
    /**
     * 3D: canvas không mờ (độ nét nằm ở datTieuCu). Ở kính lúp, px lệch nét của UI (0–6) thành nhoè riêng viên đá của A3
     * (datMoDa 0–1, chỉ bậc Vừa/Thấp có tác dụng).
     */
    datMo(px: number) {
      vlDa?.datMoDa(S.cheDo === 'kinh-lup' && Number.isFinite(px) ? Math.min(1, Math.max(0, px / 6)) : 0);
      nc.yeuCauVe();
    },
    dungCoc(nhanSo: string[], chietSuat?: (number | null)[]) {
      cl.dungCoc(nhanSo, chietSuat);
      S.soCoc = nhanSo.length;
      tt.boTriLai('chat-long');
      if (S.cheDo === 'chat-long') apCheDo(0);
      nc.yeuCauVe();
      nc.yeuCauBong();
    },
    tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void> {
      huyHoat();
      const daCo = S.cheDo === ma && !giam.matches;
      const ms = doiCheDo(ma);
      S.choTuChoi = true;
      apCheDo(daCo ? MS_LAP : ms);
      return new Promise<void>((xong) => {
        if (daHuy || matCtx) return xong();
        // Chờ dụng cụ và máy quay tới chỗ rồi mới áp đá.
        const tre = giam.matches ? 0 : daCo ? 0 : Math.max(tt.conLai(ma), mq.conLai());
        rungTuChoi = false;
        hoat = { ma: lyDo, bd: performance.now(), tre, batDau: false, s0: S.tiLeDich, xong };
        nc.yeuCauVe();
      });
    },
    thaChatLong(i: number, ket: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean> {
      huyHoat();
      // Bấm lọ khác khi đá còn đang rơi: kết thúc ngay cú thả cũ (review B-10).
      if (cl.dangTha()) {
        if (cl.xongNgay) cl.xongNgay();
        else cl.huyTha();
      }
      S.choTuChoi = false;
      daChay = false;
      // Đặt dãy cốc ngay vào tư thế dùng để điểm rơi tính đúng cả khi dãy cốc chưa tiến tới nơi.
      tt.xongNgay('chat-long');
      const cham = () => {
        khiCham?.();
        if (!hu) return;
        const v = new THREE.Vector3();
        if (cl.matCoc) cl.matCoc(i, v);
        else nhomDa.getWorldPosition(v);
        const r = (cl.banKinhTrong ?? 0.36) * cl.nhom.scale.x;
        hu.goNuoc(v, r);
        // Bọt sinh trên đỉnh lưới đá (nguon), vỡ ở mặt thoáng của lọ (A7).
        hu.bot(v, ket === 'noi' ? 2 : 4, { nguon: nhomDa, matThoang: v.y });
      };
      // Hạt giống theo mẫu và lọ: cùng ca → cùng độ nghiêng, độ trôi. Tỷ trọng chất lỏng: chat-long.ts đọc nhãn lọ i.
      const hat = mauHien ? (hatCua(mauHien)() * 0x7fffffff + i * 7919) >>> 0 : undefined;
      return cl.tha(i, ket, nhomDa, cham, {
        dayVat: S.dayVat, daDich: S.daDich, daDung: daHuy || matCtx,
        ...(chenh != null ? { chenh } : {}), ...(hat != null ? { hat } : {}),
      });
    },
    khucXaMinhHoa: (i: number) => cl.khucXaMinhHoa(i),
    nhacKhoiCoc() { S.choTuChoi = false; apCheDo(MS_LAP); },
    huy,
    datTieuCu(z: number) {
      S.tieuCu = Math.min(100, Math.max(0, z));
      bt?.datTieuCu?.(S.tieuCu);
      if (S.cheDo === 'kinh-lup' && !hoat && !cl.dangTha()) mq.tinhDich(S, diemTam); // chỉ dời đích của đá
      nc.yeuCauVe();
    },
    datDen(d: 'natri' | 'trang') { kxk.datDen(d); canhDoiCho = true; nc.yeuCauVe(); },
    hopBaoMau() { return tt.hopBaoMau(); },
    datVungTrong(le: { tren: number; duoi: number }) { mq.datVungTrong(le); },
    on(su: 'chon' | 're' | 'hop-mau' | 'hai-ngon' | 'qua-kinh', cb: ((ma: MaDungCu | null) => void) | ((h: HopBao | null) => void) | ((c: HaiNgon) => void) | ((ms: number) => void)) {
      if (su === 'qua-kinh') {
        const f = cb as (ms: number) => void;
        ngheQua.add(f);
        return () => { ngheQua.delete(f); };
      }
      if (su === 'hop-mau') {
        const f = cb as (h: HopBao | null) => void;
        ngheHop.add(f);
        return () => { ngheHop.delete(f); };
      }
      if (su === 'hai-ngon') return tg.on('hai-ngon', cb as (c: HaiNgon) => void);
      return tg.on(su, cb as (ma: MaDungCu | null) => void);
    },
    moTa() {
      const hinh = mauHien ? TEN_HINH[mauHien.hinhThuc] : 'chưa bày';
      return `Mẫu: ${hinh}. ${S.cheDo === 'nghi' ? 'Chưa cầm dụng cụ.' : `Đang dùng ${TEN_DC[S.cheDo]}.`}`;
    },
    bac: () => bacHien,
    datBac(b: Bac | 'tu-dong') {
      ghiBac(b);
      const moi: Bac = b === 'tu-dong' ? chonBac() : b;
      if (moi === bacHien) return;
      nc.datBac?.(moi); // renderer + mọi phần đã đăng ký khiDoiBac (đèn, hậu kỳ, apBac bên dưới)
    },
    khoanhKhac(k: 'cham' | 'cheo' | 'uv' | 'dau') {
      if (k === 'cham') {
        kxk.cham?.();
        if (!giam.matches) nayBd = performance.now();
      } else if (k === 'cheo') pc.loeVach?.();
      const dc = dungCu.find((d) => d.ma === S.cheDo) as DungCuMo | undefined;
      dc?.khoanhKhac?.(k);
      nc.yeuCauVe();
    },
    chuanBi,
  } as CanhBan;
}
