// Hợp đồng giao diện bàn thẩm định (cảnh 3D/2D, lớp HTML, màn kết, hướng dẫn, thị kính, thuật ngữ trong sổ).
// Viết ở bước KHUNG của Phiên bản 15 (docs/phien-ban/v15-chot.md mục 3.3) và ĐÓNG BĂNG: vai nào cần đổi thì ghi vào
// báo cáo, agent chính quyết. Chỉ chứa kiểu và hằng, không import three.
import type { CaBan, KetLuanNguonGoc, MaDungCu, KieuBaoThe, KetQuaNoi, MaTuChoi, SongUV } from '../ban';
import type { DaGame, DungCu, MaPhepDo } from '../kiem-dinh';
import type { MauVat, HopBao } from '../../3d/ban';

/** Cảnh dùng chung cho 3D và 2D. Phần "?" chỉ 3D có. */
export type Canh = {
  datMauVat(m: MauVat): void;
  /** Dựng lại lớp bao thể của mẫu đang bày (bước nguồn gốc thêm dấu vết). */
  datBaoThe(ds: KieuBaoThe[]): void;
  cheDo(ma: MaDungCu | null): void;
  datYaw(d: number): void; hienBaoThe(v: number): void; datUv(bat: boolean, mau: string | null, song: SongUV): void;
  datPhanCuc(s: number): void; dungCoc(nhan: string[]): void; tuChoi(ma: MaDungCu, lyDo: MaTuChoi): Promise<void>;
  /** true = đá đã tới chỗ; false = cú thả bị huỷ (không ghi). */
  /** chenh = |tỷ trọng mẫu − chất lỏng|: 3D cho đá chìm/nổi nhanh hơn khi chênh lớn (2D bỏ qua). */
  thaChatLong(i: number, k: KetQuaNoi, khiCham?: () => void, chenh?: number): Promise<boolean>;
  datPhong(p: number): void; datMo(px: number): void; huy(): void;
  datTieuCu?(z: number): void; datDen?(d: 'natri' | 'trang'): void; hopBaoMau?(): HopBao | null;
  datVungTrong?(le: { tren: number; duoi: number }): void;
  on?(su: 'chon' | 're', cb: (ma: MaDungCu | null) => void): () => void; moTa?(): string;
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
  | { ma: 'khuc-xa-ke'; chi: number; vach: number[]; am: boolean; den: 'natri' | 'trang'; cuaSo: [number, number] }
  | { ma: 'luong-sac'; mau: [string, string]; ten?: [string, string] }
  | { ma: 'phan-cuc'; goc: number; sang: number; lanTat: number; can: number };
export type TaoThiKinh = (ui: BanUI, khung: HTMLElement) => { mo(tt: TrangThaiThiKinh): void; capNhat(tt: TrangThaiThiKinh): void; dong(): void; huy(): void };
export type GanThuatNgu = (el: HTMLElement, tu: Map<string, { ten: string; dinhNghia: string; href: string }>) => void;
