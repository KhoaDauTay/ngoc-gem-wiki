// Hợp đồng giao diện bàn thẩm định (cảnh 3D/2D, lớp HTML, màn kết, hướng dẫn, thị kính, thuật ngữ trong sổ).
// Viết ở bước KHUNG của Phiên bản 15 (docs/phien-ban/v15-chot.md mục 3.3) và ĐÓNG BĂNG: vai nào cần đổi thì ghi vào
// báo cáo, agent chính quyết. Chỉ chứa kiểu và hằng, không import three.
import type { CaBan, KetLuanNguonGoc, MaDungCu, KieuBaoThe, KetQuaNoi, MaTuChoi, SongUV } from '../ban';
import type { DaGame, DungCu, MaPhepDo } from '../kiem-dinh';
import type { MauVat, HopBao } from '../../3d/ban';
import type { DaSac3D, MauUv } from '../../3d/hop-dong';
import type { KetQuaKhucXa } from '../../3d/hieu-ung/cong-thuc';

/** Cảnh dùng chung cho 3D và 2D. Phần "?" chỉ 3D có. */
export type Canh = {
  datMauVat(m: MauVat): void;
  /**
   * Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết). `kim3Huong` (#5, ban.ts kim3HuongCa): kim xếp
   * ba hướng 0/60/120°; thiếu = giữ cờ của MauVat đang bày.
   */
  datBaoThe(ds: KieuBaoThe[], kim3Huong?: boolean): void;
  cheDo(ma: MaDungCu | null): void;
  /**
   * Góc xoay đá (độ). ms (#10, A8): 0 / thiếu = đặt ngay (kéo liên tục, gọi mỗi lần đổi); > 0 = tween đường ngắn. Cảnh 2D
   * bỏ qua ms.
   */
  datYaw(d: number, ms?: number): void; hienBaoThe(v: number): void;
  /** Góc xoay đang hiện (độ), kể cả giữa lúc tween (cảnh 3D). */
  yawHien?(): number;
  /**
   * Đèn UV (đợt hiệu ứng 3D, 3.8; chữ ký của CanhBanMoRong trong src/3d/hop-dong.ts). pq null = trơ. Khi tắt đèn bên
   * gọi vẫn truyền pq của lần bật để cảnh cho lân quang tắt dần (pq.lanQuang > 0).
   */
  datUv(bat: boolean, pq: MauUv | null, song: SongUV): void;
  /** Đợt hiệu ứng 3D (CanhBanMoRong): cảnh nào chưa có thì bỏ qua. */
  capNhatDaSac?(ds: DaSac3D | null): void; datGocTren?(gocDo: number): void;
  /** Kính lúp (3.3): trường sáng / trường tối của đèn bút (bao-the.ts datTruong). */
  datTruong?(t: 'sang' | 'toi'): void;
  /**
   * Thị kính khúc xạ kế vẽ bằng WebGL (A6 thi-kinh-gl.ts qua cảnh). tt null = đóng. Trả true khi GL đang vẽ: thị kính
   * SVG bỏ nền, thang, sợi chỉ (giữ vành và nút). `khung`: khung tròn, px CSS tính từ góc trên trái của canvas.
   */
  thiKinhKhucXa?(tt: TrangThaiKhucXaCanh | null, khung?: { x: number; y: number; r: number } | null): boolean;
  /**
   * Thị kính kính lưỡng sắc vẽ bằng WebGL, có ảnh thật của đá qua lỗ vào (A6). tt null = đóng. true = GL đang vẽ: SVG
   * bỏ hai ô màu (giữ tên màu, vành, nút). false (bậc Thấp, 2D): SVG vẽ như cũ.
   */
  thiKinhLuongSac?(tt: { mau: readonly [string, string]; yaw?: number; dangKeo?: boolean } | null, khung?: { x: number; y: number; r: number } | null): boolean;
  /**
   * Hình giao thoa qua quả cầu hội tụ bằng WebGL (#20, A6 datHoiTu). tt null = đóng. `goc` hướng đá (độ), `tien` 0–1
   * tiến độ hạ cầu. true = GL đang vẽ; false (bậc Thấp, 2D): SVG vẽ. khung null = giữa, 30% cạnh ngắn.
   */
  thiKinhHoiTu?(tt: { hinh: HinhHoiTu | null; goc: number; tien?: number } | null, khung?: { x: number; y: number; r: number } | null): boolean;
  /** Hạ (true) / cất quả cầu hội tụ trên kính phân cực (#20, 250 ms); khiDoi trả tiến độ 0–1 mỗi khung. */
  datCauHoiTu?(bat: boolean, khiDoi?: (tien: number) => void): void;
  /**
   * Thị sai lớp bao thể khi rê chuột trên sân khấu kính lúp (#18, A4): x, y −1…1 so với tâm khung, y hướng lên; (0, 0)
   * khi con trỏ rời khung.
   */
  datThiSai?(x: number, y: number): void;
  /** Khúc xạ trong lọ chất lỏng i chỉ là minh hoạ (bài chưa có chiết suất chất lỏng, quyết định 9). */
  khucXaMinhHoa?(i: number): boolean;
  datPhanCuc(s: number): void; dungCoc(nhan: string[], chietSuat?: (number | null)[]): void; tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  /** true = đá đã tới chỗ; false = cú thả bị huỷ (không ghi). */
  /** chenh = |tỷ trọng mẫu − chất lỏng|: 3D cho đá chìm/nổi nhanh hơn khi chênh lớn (2D bỏ qua). */
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean>;
  datPhong(p: number): void; datMo(px: number): void; huy(): void;
  datTieuCu?(z: number): void; datDen?(d: 'natri' | 'trang'): void; hopBaoMau?(): HopBao | null;
  datVungTrong?(le: { tren: number; duoi: number }): void;
  /** 'hai-ngon' (3D, màn cảm ứng, đang soi kính lúp): chụm/mở và kéo dọc hai ngón (tuong-tac.ts). */
  on?: {
    (su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void;
    (su: 'hai-ngon', cb: (c: HaiNgonCanh) => void): () => void;
    /** Kính lúp 3D: máy quay vừa chui qua thấu kính, ms = thời gian còn đi tiếp (UI co khung tròn trong chừng ấy). */
    (su: 'qua-kinh', cb: (ms: number) => void): () => void;
  };
  /** Khúc xạ kế 3D: ghé mắt vào thị kính (true) / rời (false). Xong khi máy quay tới nơi; UI mở thị kính lúc đó. */
  gheMat?(bat: boolean): Promise<void>;
  moTa?(): string;
  khoanhKhac?(k: 'cham' | 'cheo' | 'uv' | 'dau'): void;
};

/** Thứ tự z trên sân khấu (P7 dùng trong CSS, P9 dùng cho thị kính). */
export const Z_SAN = { CANH: 0, VIEN_KINH: 1, THI_KINH: 2, CHU: 3, BANG: 4 } as const;

export interface BanUI {
  goc: HTMLElement; sanKhau: HTMLElement; thoCung: boolean; giam: MediaQueryList;
  bao(chu: string): void;                    // vùng live duy nhất [data-thong-bao]
  dungCuDangCam(): MaDungCu | null;
  hopBaoMau(): HopBao | null;
  on(su: 'chon-dung-cu' | 'ghi' | 'loai' | 'chon-nghi-van' | 'dong-dau' | 'ca-moi', cb: (...a: unknown[]) => void): () => void;
}

export type KetMau = 'dung' | 'sai' | 'lab' | 'sai-ng';
export interface KetQuaMau {
  ca: CaBan; dc: DungCu;
  thuTu: MaPhepDo[];                         // phép đo theo thứ tự đã ghi
  doanSai: string[]; loaiTay: string[];      // slug
  ket: KetMau; diem: number; thu: boolean;   // thu = đo thử từ trang đá, không tính điểm
  chonNguonGoc: KetLuanNguonGoc | null;
  /** Link hồ sơ mẫu vật của đá (phần mẫu đã kiểm), chỉ khi ca vừa ghi dòng sổ của mẫu vào Lịch sử. */
  hoSo?: string;
}
export interface DongCa {
  da: DaGame; khach: DaGame; dung: boolean; dungLoai: boolean; doanSai: number;
  soDo: number; toiThieu: number; diem: number;
  nguonGoc: KetLuanNguonGoc | null; chonNguonGoc: KetLuanNguonGoc | null;
  /** v7 GD-4: kênh đầu tiên tách được nghi vấn chọn sai đầu tiên (kenhNham của man-ket.ts); không sai thì null. Bản lưu cũ không có. */
  kenhTach?: MaPhepDo | null;
}

// P9 cung cấp
export type TaoManKet = (k: KetQuaMau, hd: { tiep(): void; hetCa: boolean }) => HTMLElement;
export type TaoTongKet = (ds: DongCa[], hd: { moi(): void }) => HTMLElement;
export type SuHuongDan = 'chon-dung-cu' | 'ghi' | 'loai' | 'chon-nghi-van' | 'dong-dau';
export type TaoHuongDan = (ui: BanUI) => { batDau(): void; buoc(su: SuHuongDan): void; xemLai(): void; boQua(): void; dangChay(): boolean };
/*
 * Thị kính (kế hoạch docs/3d/hinh-trong-dung-cu/ke-hoach.md, đợt 0). Một kiểu dùng chung cho thị kính SVG
 * (ban-ui/thi-kinh.ts), thị kính GL (src/3d/ban/thi-kinh-gl.ts) và bên dựng trạng thái (ban-tham-dinh.ts). Hai bên vẽ
 * chỉ đọc kiểu này, không đọc `st` của bàn. Trường mới đều tuỳ chọn để bên dựng thêm dần; thiếu = hành vi cũ.
 */

/**
 * Hình học hai ô kính lưỡng sắc (#12), hệ 0–100 của khung tròn thị kính: hai ô sát nhau ở `xGiua`, mép chung mềm
 * `mem` đơn vị (pha tuyến tính hai màu), không vạch tối giữa (`vachGiua` false). SVG và GL cùng đọc hằng này.
 */
export const O_LS = { x0: 12, xGiua: 50, x1: 88, y0: 27, y1: 73, mem: 0.4, vachGiua: false } as const;

/**
 * Cửa sổ thang khúc xạ kế (#8). Quy ước trình bày, không phải số liệu ngọc học: mở thị kính thấy toàn thang
 * [KX_THANG_TU, gioiHan + KX_THANG_DU]; kéo sợi chỉ thì nội suy KX_CHUYEN_MS sang cửa sổ rộng KX_CUA_SO_PHONG quanh
 * sợi chỉ. Giảm chuyển động: nhảy ngay.
 */
export const KX_THANG_TU = 1.35;
export const KX_THANG_DU = 0.02;
export const KX_CUA_SO_PHONG = 0.1;
export const KX_CHUYEN_MS = 200;

/** Cửa sổ thang đang hiện trong thị kính: [chiết suất ở mép dưới khung, ở mép trên]; tu < den. */
export type CuaSoThang = [tu: number, den: number];

/** Hình giao thoa qua quả cầu hội tụ (#20). null = không có hình (đá đẳng hướng, bài không ghi quang tính). */
export type HinhHoiTu = 'chu-thap' | 'hyperbol' | 'mat-bo';

export type TrangThaiThiKinh =
  /**
   * Khúc xạ kế (đợt hiệu ứng 3D, 3.4): `kq` do vachKhucXa (hieu-ung/cong-thuc.ts) tính; SVG và thị kính GL cùng vẽ
   * bằng matCatKhucXa(x, kq, kenh). `gocDa` (độ, liên tục 0–360 từ #10) là hướng đá người chơi xoay trên lăng kính;
   * `gocPC` (độ) góc kính phân cực ở thị kính, null = không đặt kính.
   * `cuaSo`: cửa sổ thang đang hiện (#8), bên dựng tự nội suy giữa toàn thang và cửa sổ phóng; bước vạch suy từ độ
   * rộng cửa sổ. `diem`: đo điểm cabochon, vẽ đốm giọt dầu tại y(chi) thay cho vạch (#19). Ánh trắng = `den: 'trang'`.
   */
  | {
    ma: 'khuc-xa-ke'; chi: number; kq: KetQuaKhucXa; den: 'natri' | 'trang'; cuaSo: CuaSoThang; gocDa: number;
    gocPC: number | null; diem: boolean;
    /** Đang kéo sợi chỉ / xoay đá: GL lấy mẫu lại bảng mỗi khung, không damp. */
    dangKeo?: boolean;
    /**
     * Độ nhoè thêm của mép, nhân vào kq.doSac (#19, quy ước trình bày): 1 = sắc (có giọt dầu, đã đậy nắp); >1 khi
     * chưa có giọt hoặc chưa đậy nắp. Thiếu = 1.
     */
    nhoe?: number;
    /** true = thị kính GL của cảnh đang vẽ trường nhìn: SVG chỉ giữ vành (không tô nền, thang, sợi chỉ). */
    gl?: boolean;
  }
  /**
   * Kính lưỡng sắc: `huong` = hướng nhìn qua đá (0–2), chỉ để vẽ số hướng; tên màu chỉ có sau khi đã ghi.
   * `mau` đã tính sẵn theo góc và hướng (bên vẽ không pha thêm).
   */
  | {
    ma: 'luong-sac'; mau: [string, string]; ten?: [string, string]; huong: number;
    /**
     * Hệ số đa sắc của hướng nhìn hiện tại (#11, heSoHuong trong hieu-ung/cong-thuc.ts), 0–1: 0 = nhìn dọc trục quang
     * (hai ô bằng nhau). Chỉ để bên vẽ biết, không in ra chữ. Thiếu = 1.
     */
    heSoHuong?: number;
    /** Góc xoay kính (độ): vạch 0/45/90/135 trên vành và pattern giác (bậc Thấp, 2D) quay theo (#12, #13). */
    yaw?: number;
    dangKeo?: boolean;
    /** true = thị kính GL vẽ hai ô (ảnh thật). */
    gl?: boolean;
  }
  /**
   * Kính phân cực (3.5): `goc` hướng đá (độ), `gocTren` góc tấm trên so với tấm dưới (độ; 90 = bắt chéo, 0 = song song),
   * `sang` độ sáng của đá do doSangPhanCucDu tính (null = bài không ghi, không vẽ sáng/tối), `truong` độ sáng trường
   * nhìn (cos² góc tấm trên). Thị kính SVG không phủ tối cả đĩa (#4): độ sáng của đá do cảnh vẽ.
   */
  | {
    ma: 'phan-cuc'; goc: number; gocTren: number; sang: number | null; truong: number;
    /** true = thị kính GL (A6, quad thứ ba) vẽ quả cầu hội tụ: SVG không vẽ hình giao thoa. Thiếu = SVG vẽ. */
    gl?: boolean;
    dangKeo?: boolean;
    /**
     * Quả cầu hội tụ (#20): `bat` đã hạ cầu; `hinh` loại hình giao thoa (null = không có hình); `tien` 0–1 tiến độ hạ
     * cầu (hoạt cảnh 250 ms, thiếu = 1). Không nhãn, không ghi sổ. Thiếu cả trường = chưa hạ.
     */
    cauHoiTu?: { bat: boolean; hinh: HinhHoiTu | null; tien?: number };
  };
/** Sự kiện hai ngón (khớp HaiNgon của src/3d/ban/tuong-tac.ts): tiLe > 1 = mở ra, dy px CSS (dương = xuống). */
export type HaiNgonCanh = { pha: 'bat-dau' | 'doi' | 'het'; tiLe: number; dy: number };
/** Phần trạng thái khúc xạ kế thị kính GL cần (khớp TrangThaiKhucXaGl của src/3d/ban/thi-kinh-gl.ts). */
export type TrangThaiKhucXaCanh = {
  kq: KetQuaKhucXa; den: 'natri' | 'trang'; chi: number; cuaSo: readonly [number, number]; gocPC: number | null;
  /** #19: đo điểm (đốm giọt dầu), độ nhoè thêm, đang kéo. Thiếu = như cũ. */
  diem?: boolean; nhoe?: number; dangKeo?: boolean;
};
export type TaoThiKinh = (ui: BanUI, khung: HTMLElement) => {
  mo(tt: TrangThaiThiKinh): void; capNhat(tt: TrangThaiThiKinh): void; dong(): void; huy(): void;
  /** Khung tròn của thị kính, px CSS so với góc trên trái của `khung` (bỏ qua transform lúc mở); null khi đóng. */
  vungTron(): { x: number; y: number; r: number } | null;
};
export type GanThuatNgu = (el: HTMLElement, tu: Map<string, { ten: string; dinhNghia: string; href: string }>) => void;
