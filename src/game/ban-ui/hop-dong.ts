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
  /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết). */
  datBaoThe(ds: KieuBaoThe[]): void;
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void; hienBaoThe(v: number): void;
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
  thiKinhLuongSac?(tt: { mau: readonly [string, string] } | null, khung?: { x: number; y: number; r: number } | null): boolean;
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
}
export interface DongCa {
  da: DaGame; khach: DaGame; dung: boolean; dungLoai: boolean; doanSai: number;
  soDo: number; toiThieu: number; diem: number;
  nguonGoc: KetLuanNguonGoc | null; chonNguonGoc: KetLuanNguonGoc | null;
}

// P9 cung cấp
export type TaoManKet = (k: KetQuaMau, hd: { tiep(): void; hetCa: boolean }) => HTMLElement;
export type TaoTongKet = (ds: DongCa[], hd: { moi(): void }) => HTMLElement;
export type SuHuongDan = 'chon-dung-cu' | 'ghi' | 'loai' | 'chon-nghi-van' | 'dong-dau';
export type TaoHuongDan = (ui: BanUI) => { batDau(): void; buoc(su: SuHuongDan): void; xemLai(): void; boQua(): void; dangChay(): boolean };
export type TrangThaiThiKinh =
  /**
   * Khúc xạ kế (đợt hiệu ứng 3D, 3.4): `kq` do vachKhucXa (hieu-ung/cong-thuc.ts) tính; SVG và thị kính GL cùng vẽ
   * bằng matCatKhucXa(x, kq, kenh). `gocDa` (độ, 0/45/90/135) là hướng đá người chơi xoay trên lăng kính;
   * `gocPC` (độ) góc kính phân cực ở thị kính, null = không đặt kính.
   */
  | {
    ma: 'khuc-xa-ke'; chi: number; kq: KetQuaKhucXa; den: 'natri' | 'trang'; cuaSo: [number, number]; gocDa: number;
    gocPC: number | null; diem: boolean;
    /** true = thị kính GL của cảnh đang vẽ trường nhìn: SVG chỉ giữ vành (không tô nền, thang, sợi chỉ). */
    gl?: boolean;
  }
  /** Kính lưỡng sắc: `huong` = hướng nhìn qua đá (0–2), chỉ để vẽ số hướng; tên màu chỉ có sau khi đã ghi. */
  | { ma: 'luong-sac'; mau: [string, string]; ten?: [string, string]; huong: number; /** true = thị kính GL vẽ hai ô (ảnh thật). */ gl?: boolean }
  /**
   * Kính phân cực (3.5): `goc` hướng đá (độ), `gocTren` góc tấm trên so với tấm dưới (độ; 90 = bắt chéo, 0 = song song),
   * `sang` độ sáng của đá do doSangPhanCucDu tính (null = bài không ghi, không vẽ sáng/tối), `truong` độ sáng trường
   * nhìn (cos² góc tấm trên). `phuToi`: chỉ cảnh 2D cần lớp tối trong thị kính (3D đã có trường tối thật).
   */
  | { ma: 'phan-cuc'; goc: number; gocTren: number; sang: number | null; truong: number; lanTat: number; can: number; phuToi: boolean };
/** Sự kiện hai ngón (khớp HaiNgon của src/3d/ban/tuong-tac.ts): tiLe > 1 = mở ra, dy px CSS (dương = xuống). */
export type HaiNgonCanh = { pha: 'bat-dau' | 'doi' | 'het'; tiLe: number; dy: number };
/** Phần trạng thái khúc xạ kế thị kính GL cần (khớp TrangThaiKhucXaGl của src/3d/ban/thi-kinh-gl.ts). */
export type TrangThaiKhucXaCanh = {
  kq: KetQuaKhucXa; den: 'natri' | 'trang'; chi: number; cuaSo: readonly [number, number]; gocPC: number | null;
};
export type TaoThiKinh = (ui: BanUI, khung: HTMLElement) => {
  mo(tt: TrangThaiThiKinh): void; capNhat(tt: TrangThaiThiKinh): void; dong(): void; huy(): void;
  /** Khung tròn của thị kính, px CSS so với góc trên trái của `khung` (bỏ qua transform lúc mở); null khi đóng. */
  vungTron(): { x: number; y: number; r: number } | null;
};
export type GanThuatNgu = (el: HTMLElement, tu: Map<string, { ten: string; dinhNghia: string; href: string }>) => void;
