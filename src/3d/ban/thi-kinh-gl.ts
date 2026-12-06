// Thị kính khúc xạ kế vẽ bằng WebGL (đợt hiệu ứng 3D 3.4, A6). Một quad ShaderMaterial vẽ đè lên canvas sẵn có bằng
// setScissor/setViewport ngay sau lượt vẽ cảnh (và sau composer ở bậc Cao): không render target, 1 draw call.
// Bậc Cao, Vừa; bậc Thấp giữ thị kính SVG (ban-ui/thi-kinh.ts).
//
// Khớp 2D/3D: độ sáng mỗi hàng của thị kính KHÔNG tính lại trong shader. Mỗi lần trạng thái đo đổi (xoay đá, kính
// phân cực, đèn, kéo sợi chỉ), CPU lấy mẫu matCatKhucXa (hieu-ung/cong-thuc.ts, cùng hàm thị kính SVG dùng) theo
// kênh R/G/B thành bảng 1D 2048 điểm, shader chỉ đọc bảng (lọc tuyến tính). Mép natri rộng 0,001 chiết suất ≈ 18 điểm,
// sai số nội suy + làm tròn 8 bit < 0,01 (test thi-kinh-gl.test.ts).
// Cùng ánh xạ toạ độ với SVG: y% = 6 + (n − a)/(b − a)·88 trong khung tròn đường kính 100, chiết suất thấp ở trên.
// Thang: vạch mỗi 0,005 (vạch dài mỗi 0,01) vẽ bằng khoảng cách (sắc ở mọi cỡ), số lấy từ chu-canvas.ts (font site).
// Quầng tối mép + thị sai: con ngươi lệch theo con trỏ (≤ 6% đường kính), chỉ khi người chơi rê chuột; giảm chuyển
// động thì không lệch. Không hoạt cảnh tự chạy.
//
// Thị kính kính lưỡng sắc (3.6, Đợt 2): cùng cách vẽ đè, quad thứ hai. Hai ô cạnh nhau đúng toạ độ ô SVG (x 17–50 và
// 50–83, y 31–69). Màu mỗi ô là màu do oLuongSac tính (A9 truyền tt.mau, cùng số thị kính SVG tô): khớp 2D/3D vì
// shader không tính màu, chỉ nhân màu đó với độ sáng TƯƠNG ĐỐI của ảnh đá thật nhìn từ lỗ vào (dung-cu/luong-sac.ts:
// độ chói điểm / độ chói trung bình vùng giữa đá), nên ở giữa đá màu ô đúng bằng tt.mau. Nền sau đá (độ sâu xa hơn
// ngưỡng) không phân cực: hai ô như nhau, xám trung tính theo độ chói. Bậc Thấp hoặc chưa có ảnh: tô phẳng như SVG.
// Màu ô đổi dần (damp, mỗi khung tối đa 15% khoảng cách còn lại), chỉ khi thị kính đang mở và màu đích đổi;
// giảm chuyển động: đổi ngay.
import * as THREE from 'three';
import type { Bac, NguCanh, PhanCanh } from '../hop-dong.ts';
import { matCatKhucXa, type KetQuaKhucXa } from '../hieu-ung/cong-thuc.ts';
import { veChu } from '../nen/chu-canvas.ts';
import type { AnhLuongSac } from './dung-cu/luong-sac.ts';

/** Khung tròn của thị kính, px CSS tính từ góc trên trái của canvas. */
export type KhungThiKinh = { x: number; y: number; r: number };

/** Trạng thái đo khúc xạ kế (cùng các trường A9 truyền cho thị kính SVG). */
export type TrangThaiKhucXaGl = {
  kq: KetQuaKhucXa;
  den: 'natri' | 'trang';
  chi: number;
  cuaSo: readonly [number, number];
  /** Góc kính phân cực ở thị kính (độ), null = không đặt kính. Chỉ vẽ vạch chỉ hướng trên vành. */
  gocPC: number | null;
};

/** Trạng thái thị kính lưỡng sắc: màu hai ô (sRGB hex, do oLuongSac tính ở ban-tham-dinh.ts). */
export type TrangThaiLuongSacGl = { mau: readonly [string, string] };

export type ThiKinhGl = PhanCanh & {
  /** Bậc hiện tại vẽ được thị kính GL (Cao, Vừa). */
  coThe(): boolean;
  /**
   * Mở/cập nhật (tt khác null) hoặc đóng (null). Trả true nếu GL đang vẽ (UI ẩn phần hình của SVG, giữ nút và vành);
   * false ở bậc Thấp hoặc lỗi: UI vẽ SVG như cũ. Gọi lại mỗi khi trạng thái đo đổi (không gọi mỗi khung).
   */
  datKhucXa(tt: TrangThaiKhucXaGl | null, khung?: KhungThiKinh | null): boolean;
  /**
   * Thị kính kính lưỡng sắc: mở/cập nhật (tt khác null) hoặc đóng (null). `anh` = ảnh thật từ lỗ vào (ls.anh); null
   * thì tô phẳng. Trả true nếu GL đang vẽ (UI ẩn hai ô màu của SVG, giữ tên màu, vành, nút); false ở bậc Thấp.
   */
  datLuongSac(tt: TrangThaiLuongSacGl | null, anh?: AnhLuongSac | null, khung?: KhungThiKinh | null): boolean;
  /** Đặt khung tròn (px CSS so với canvas). Không gọi thì dùng khung mặc định giống SVG: giữa, bán kính 36% cạnh ngắn. */
  datKhung(k: KhungThiKinh | null): void;
  /** Vẽ đè lên canvas. Lớp ghép gọi ngay sau hk.ve() trong datVe. Không làm gì khi đóng. */
  ve(): void;
  /** Độ hiện 0–1 (ghé mắt khúc xạ kế: hiện dần 200 ms do lớp ghép tính; giảm chuyển động thì 1 ngay). Uniform, không biên dịch lại. */
  datDoMo(a: number): void;
};

// ---- Màu trường sáng / tối (trang trí, cùng giá trị thị kính SVG; không phải số đo) ----
const SANG_NATRI = '#e6d77c';
const SANG_TRANG = '#cfe08a';
const TOI = '#14160f';
const MAU_CHI = '#6e1b17';
const MAU_PC = '#ffd27a';

/** Số điểm bảng 1D. */
export const SO_DIEM = 2048;
/** Thang có số: 1,30 … 1,86 (đủ phủ cửa sổ 0,10 quanh mọi vị trí sợi chỉ). */
const SO_DAU = 130;
const SO_CUOI = 186;
const SO_O = SO_CUOI - SO_DAU + 1;
/** Ô số trong atlas (px) và trong khung (đơn vị khung 100). */
const O_RONG = 80, O_CAO = 48;
const O_W = 16, O_H = 9.6, O_TAM_X = 31;

/** Phần chiết suất ứng với hàng y% (0–100) của khung: cùng ánh xạ SVG. */
export function bienBang(a: number, b: number): [number, number] {
  const w = b - a;
  return [a - (6 / 88) * w, b + (6 / 88) * w];
}

/**
 * Lấy mẫu matCatKhucXa vào bảng RGBA8 (SO_DIEM điểm) phủ cả khung [x0, x1]. Natri: một kênh chép ra ba; ánh trắng:
 * mỗi kênh một mặt cắt (viền màu theo tán sắc của bài). Không cấp phát. Thuần (dùng được trong test node).
 */
export function layMauBang(kq: KetQuaKhucXa, den: 'natri' | 'trang', x0: number, x1: number, out: Uint8Array): void {
  const n = out.length >> 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1);
    let r: number, g: number, b: number;
    if (den === 'natri') r = g = b = matCatKhucXa(x, kq);
    else { r = matCatKhucXa(x, kq, 0); g = matCatKhucXa(x, kq, 1); b = matCatKhucXa(x, kq, 2); }
    out[i * 4] = Math.round(r * 255);
    out[i * 4 + 1] = Math.round(g * 255);
    out[i * 4 + 2] = Math.round(b * 255);
    out[i * 4 + 3] = 255;
  }
}

/** Đọc bảng như shader (lọc tuyến tính giữa hai điểm), kênh k, tại chiết suất x. Dùng để test khớp 2D/3D. */
export function docBang(bang: Uint8Array, x0: number, x1: number, x: number, k: 0 | 1 | 2 = 0): number {
  const n = bang.length >> 2;
  const t = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) * (n - 1);
  const i = Math.min(n - 2, Math.floor(t));
  const f = t - i;
  return (bang[i * 4 + k]! * (1 - f) + bang[(i + 1) * 4 + k]! * f) / 255;
}

const DINH = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const MANH = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uBang;
uniform sampler2D uSo;
uniform vec3 uSang;
uniform vec3 uToi;
uniform vec3 uMauChi;
uniform vec3 uMauPC;
uniform vec4 uCuaSo;   // a, b, x0, x1
uniform float uChi;
uniform vec2 uThiSai;  // lệch con ngươi, đơn vị khung (y xuống dưới)
uniform float uPx;     // số đơn vị khung ứng với 1 px màn hình
uniform float uDoMo;   // 0–1: hiện dần khi ghé mắt (datDoMo)
uniform float uGocPC;  // rad; < -50 = không có kính phân cực

// Hàng y (đơn vị khung) → chiết suất, và ngược lại.
float nTuY(float y) { return uCuaSo.x + (y - 6.0) / 88.0 * (uCuaSo.y - uCuaSo.x); }
float yTuN(float n) { return 6.0 + (n - uCuaSo.x) / (uCuaSo.y - uCuaSo.x) * 88.0; }
// Phủ một đoạn [a, b] theo một trục, mép mềm một px.
float doan(float v, float a, float b) { return smoothstep(a - uPx * 0.5, a + uPx * 0.5, v) * (1.0 - smoothstep(b - uPx * 0.5, b + uPx * 0.5, v)); }

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * 100.0;
  vec2 c = p - 50.0;
  float r = length(c);
  float matNa = 1.0 - smoothstep(50.0 - uPx * 1.5, 50.0, r);
  if (matNa <= 0.0) discard;

  // Trường sáng/tối: đọc bảng matCatKhucXa.
  float n = nTuY(p.y);
  float t = clamp((n - uCuaSo.z) / (uCuaSo.w - uCuaSo.z), 0.0, 1.0);
  vec3 I = texture2D(uBang, vec2(t, 0.5)).rgb;
  vec3 mau = mix(uToi, uSang, I);

  // Vạch thang mỗi 0,005; vạch dài mỗi 0,01 (x 38–46), vạch ngắn x 38–43; nét 0,5 đơn vị.
  float k = floor(n / 0.005 + 0.5);
  float dy = abs(p.y - yTuN(k * 0.005));
  float lon = 1.0 - step(0.5, mod(k, 2.0));
  float ngang = doan(p.x, 38.0, mix(43.0, 46.0, lon));
  float vach = (1.0 - smoothstep(0.25 - uPx * 0.5, 0.25 + uPx * 0.5, dy)) * ngang;
  mau = mix(mau, vec3(0.0), vach * 0.75);

  // Số của vạch dài gần nhất (atlas dọc, mỗi ô một số 1,30 … 1,86).
  float k2 = floor(n / 0.01 + 0.5);
  float hang = k2 - ${SO_DAU.toFixed(1)};
  vec2 o = vec2((p.x - (${O_TAM_X.toFixed(1)} - ${(O_W / 2).toFixed(1)})) / ${O_W.toFixed(1)}, (p.y - (yTuN(k2 * 0.01) - ${(O_H / 2).toFixed(2)})) / ${O_H.toFixed(2)});
  if (hang >= 0.0 && hang < ${SO_O.toFixed(1)} && o.x >= 0.0 && o.x <= 1.0 && o.y >= 0.0 && o.y <= 1.0) {
    float a = texture2D(uSo, vec2(o.x, 1.0 - (hang + o.y) / ${SO_O.toFixed(1)})).a;
    mau = mix(mau, vec3(0.0), a * 0.8);
  }

  // Sợi chỉ: đường ngang nét 0,7 + tam giác nhỏ phía trên ở giữa.
  float yc = yTuN(uChi);
  float chi = 1.0 - smoothstep(0.35 - uPx * 0.5, 0.35 + uPx * 0.5, abs(p.y - yc));
  float u = (yc - p.y) / 2.4;
  float tg = step(0.0, u) * step(u, 1.0) * (1.0 - smoothstep(u - uPx, u + uPx, abs(p.x - 50.0)));
  mau = mix(mau, uMauChi, max(chi, tg));

  // Vạch hướng truyền của kính phân cực trên vành (hai đầu đối xứng).
  if (uGocPC > -50.0) {
    vec2 h = vec2(sin(uGocPC), -cos(uGocPC));
    float doc = abs(dot(c, h));
    float lech = abs(dot(c, vec2(-h.y, h.x)));
    float pc = doan(doc, 42.0, 48.5) * (1.0 - smoothstep(0.6 - uPx * 0.5, 0.6 + uPx * 0.5, lech));
    mau = mix(mau, uMauPC, pc);
  }

  // Quầng tối: con ngươi lệch theo thị sai; vành đen mảnh ở mép.
  float dc = length(c - uThiSai);
  float quang = 1.0 - 0.85 * smoothstep(36.0, 54.0, dc);
  float vien = smoothstep(48.6 - uPx, 49.3, r);
  gl_FragColor = vec4(mau * quang * (1.0 - vien), matNa * uDoMo);
}
`;

// ---- Lưỡng sắc ----
/** Hai ô thị kính (đơn vị khung 100), cùng ô SVG ở ban-ui/thi-kinh.ts. */
export const O_LS = { x0: 17, xGiua: 50, x1: 83, y0: 31, y1: 69 } as const;
const NEN_LS = '#0d0d0f';
/** Hệ số damp (1/s) và trần mỗi khung (kế hoạch 3.6: màu ô không nhảy quá 15% khoảng cách mỗi khung). */
const DAMP_LS = 9;
export const TRAN_BUOC_LS = 0.15;

/**
 * Một bước đổi màu ô: phần khoảng cách còn lại đi được trong dt giây = min(15%, 1 − e^(−λ·dt)); giảm chuyển động → 1.
 * Thuần, dùng trong test.
 */
export function phanBuocMau(dtGiay: number, giam: boolean): number {
  if (giam) return 1;
  return Math.min(TRAN_BUOC_LS, 1 - Math.exp(-DAMP_LS * Math.max(0, dtGiay)));
}

/** Điểm (x, y) đơn vị khung thuộc ô nào: 1, 2, 0 = ngoài ô (nền), null = trên vạch chia (nét 0,6). Cùng hình SVG. */
export function oCuaDiem(x: number, y: number): 0 | 1 | 2 | null {
  if (y < O_LS.y0 || y > O_LS.y1 || x < O_LS.x0 || x > O_LS.x1) return 0;
  if (Math.abs(x - O_LS.xGiua) <= 0.3) return null;
  return x < O_LS.xGiua ? 1 : 2;
}

const f1 = (x: number) => x.toFixed(1);
const MANH_LS = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uAnh;
uniform sampler2D uSau;
uniform float uCoAnh;
uniform vec3 uSo;      // near, far, ngưỡng độ sâu tuyến tính (xa hơn ngưỡng là nền)
uniform vec3 uO1;      // màu ô 1 (sRGB)
uniform vec3 uO2;      // màu ô 2 (sRGB)
uniform vec3 uNen;
uniform vec2 uThiSai;
uniform float uPx;
uniform float uDoMo;

float sauTT(vec2 uv) {
  float d = texture2D(uSau, uv).r;
  return uSo.x * uSo.y / (uSo.y - d * (uSo.y - uSo.x));
}
float doChoi(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float matNaDa(vec2 uv) { return 1.0 - smoothstep(uSo.z * 0.985, uSo.z * 1.015, sauTT(uv)); }

void main() {
  vec2 p = vec2(vUv.x, 1.0 - vUv.y) * 100.0;
  vec2 c = p - 50.0;
  float r = length(c);
  float matNa = 1.0 - smoothstep(50.0 - uPx * 1.5, 50.0, r);
  if (matNa <= 0.0) discard;

  vec3 mau = uNen;
  float trongO = step(${f1(31)}, p.y) * step(p.y, ${f1(69)}) * step(${f1(17)}, p.x) * step(p.x, ${f1(83)});
  if (trongO > 0.0) {
    bool mot = p.x < ${f1(50)};
    vec3 mauO = mot ? uO1 : uO2;
    vec2 uv = vec2((p.x - (mot ? ${f1(17)} : ${f1(50)})) / ${f1(33)}, 1.0 - (p.y - ${f1(31)}) / ${f1(38)});
    mau = mauO;
    if (uCoAnh > 0.5) {
      // Độ chói trung bình vùng giữa đá (5 điểm, chỉ điểm thuộc đá): ở giữa đá màu ô đúng bằng màu oLuongSac.
      float tong = 0.0, w = 0.0, m;
      vec2 q;
      q = vec2(0.5, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.3, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.7, 0.5); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.5, 0.3); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      q = vec2(0.5, 0.7); m = matNaDa(q); tong += m * doChoi(texture2D(uAnh, q).rgb); w += m;
      float Lc = w > 0.5 ? tong / w : 0.0;
      vec3 rgb = texture2D(uAnh, uv).rgb;
      float L = doChoi(rgb);
      float da = matNaDa(uv);
      // Độ sáng tương đối (tuyến tính) → hệ số sRGB; điểm loé rất sáng ngả về trắng.
      float k = Lc > 1e-4 ? clamp(L / Lc, 0.0, 3.0) : 1.0;
      float ks = pow(k, 1.0 / 2.2);
      vec3 mauDa = mauO * min(ks, 1.0) + vec3(1.0) * max(ks - 1.0, 0.0) * 0.45;
      vec3 mauNen = vec3(pow(clamp(L, 0.0, 1.0), 1.0 / 2.2));
      mau = mix(mauNen, mauDa, da);
      // Tối dần ở mép mỗi ô (ảnh của lỗ vào chữ nhật).
      vec2 e = (uv - 0.5) * vec2(1.7, 1.5);
      mau *= 1.0 - 0.3 * smoothstep(0.55, 1.05, length(e));
    }
    // Vạch chia giữa hai ô (nét 0,6).
    float chia = 1.0 - smoothstep(0.3 - uPx * 0.5, 0.3 + uPx * 0.5, abs(p.x - ${f1(50)}));
    mau = mix(mau, uNen, chia);
  }

  float dc = length(c - uThiSai);
  float quang = 1.0 - 0.85 * smoothstep(36.0, 54.0, dc);
  float vien = smoothstep(48.6 - uPx, 49.3, r);
  gl_FragColor = vec4(mau * quang * (1.0 - vien), matNa * uDoMo);
}
`;

/** Atlas số thang từ veChu (font site). Vẽ lại ô khi font thật nạp xong. */
function taoAtlasSo(yeuCauVe: () => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = O_RONG;
  c.height = O_CAO * SO_O;
  const g = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace; // chỉ đọc kênh a
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const ve = (i: number, nguon: CanvasImageSource) => {
    g.clearRect(0, i * O_CAO, O_RONG, O_CAO);
    g.drawImage(nguon, 0, i * O_CAO, O_RONG, O_CAO);
  };
  for (let i = 0; i < SO_O; i++) {
    const chu = ((SO_DAU + i) / 100).toFixed(2).replace('.', ',');
    let t: THREE.CanvasTexture | null = null;
    t = veChu(chu, {
      font: 'be-vietnam', co: 40, mau: '#000', rong: 160,
      khiVeLai: () => {
        if (!t) return;
        ve(i, t.image as HTMLCanvasElement);
        tex.needsUpdate = true;
        yeuCauVe();
      },
    });
    ve(i, t.image as HTMLCanvasElement);
    t.dispose(); // texture chưa từng lên GPU; giữ canvas của nó cho lần vẽ lại
  }
  tex.needsUpdate = true;
  return tex;
}

export function taoThiKinhGl(nc: NguCanh): ThiKinhGl {
  const { renderer, canvas, giam } = nc;
  let bac: Bac = nc.bac;
  /** Chế độ đang vẽ: khúc xạ kế, lưỡng sắc, hoặc đóng. */
  let cheDo: 'kx' | 'ls' | null = null;
  let mo = false;
  let khungNgoai: KhungThiKinh | null = null;
  const khung: KhungThiKinh = { x: 0, y: 0, r: 0 };
  const coThe = () => bac !== 'thap';

  const bang = new Uint8Array(SO_DIEM * 4);
  const texBang = new THREE.DataTexture(bang, SO_DIEM, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  texBang.minFilter = THREE.LinearFilter;
  texBang.magFilter = THREE.LinearFilter;
  texBang.wrapS = texBang.wrapT = THREE.ClampToEdgeWrapping;
  texBang.generateMipmaps = false;
  texBang.colorSpace = THREE.NoColorSpace;

  let texSo: THREE.CanvasTexture | null = null;
  const trong = new THREE.DataTexture(new Uint8Array(4), 1, 1); // ô số rỗng cho tới khi atlas dựng xong
  trong.needsUpdate = true;

  // Shader ghi thẳng giá trị sRGB như SVG trộn màu (không tone mapping, không đổi không gian màu): Color.set đổi hex
  // sang tuyến tính, nên đổi ngược lại để uniform giữ đúng số sRGB.
  const goc = (h: string) => new THREE.Color(h).convertLinearToSRGB();
  const SANG = { natri: goc(SANG_NATRI), trang: goc(SANG_TRANG) };
  const U = {
    uBang: { value: texBang as THREE.Texture },
    uSo: { value: trong as THREE.Texture },
    uSang: { value: goc(SANG_NATRI) },
    uToi: { value: goc(TOI) },
    uMauChi: { value: goc(MAU_CHI) },
    uMauPC: { value: goc(MAU_PC) },
    uCuaSo: { value: new THREE.Vector4(1.5, 1.6, 1.49, 1.61) },
    uChi: { value: 1.55 },
    uThiSai: { value: new THREE.Vector2() },
    uPx: { value: 0.3 },
    uGocPC: { value: -100 },
    uDoMo: { value: 1 },
  };
  const vl = new THREE.ShaderMaterial({
    vertexShader: DINH, fragmentShader: MANH, uniforms: U,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), vl);
  quad.frustumCulled = false;
  const canhTk = new THREE.Scene();
  canhTk.add(quad);
  const mayTk = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // ---- Lưỡng sắc: quad thứ hai, chung quầng và thị sai ----
  const trongSau = new THREE.DataTexture(new Uint8Array(4), 1, 1); // chỗ giữ cho tới khi có ảnh
  trongSau.needsUpdate = true;
  const ULS = {
    uAnh: { value: trongSau as THREE.Texture },
    uSau: { value: trongSau as THREE.Texture },
    uCoAnh: { value: 0 },
    uSo: { value: new THREE.Vector3(0.05, 6, 1) },
    uO1: { value: goc(NEN_LS) },
    uO2: { value: goc(NEN_LS) },
    uNen: { value: goc(NEN_LS) },
    uThiSai: U.uThiSai,
    uPx: U.uPx,
    uDoMo: U.uDoMo,
  };
  const vlLs = new THREE.ShaderMaterial({
    vertexShader: DINH, fragmentShader: MANH_LS, uniforms: ULS,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  });
  const quadLs = new THREE.Mesh(quad.geometry, vlLs);
  quadLs.frustumCulled = false;
  const canhLs = new THREE.Scene();
  canhLs.add(quadLs);
  /** Màu đích hai ô (số sRGB) và thời điểm khung trước, cho damp. */
  const dichO1 = new THREE.Color(), dichO2 = new THREE.Color();
  let anhLs: AnhLuongSac | null = null;
  let tTruoc = -1;

  // Biên dịch trước (KHR_parallel_shader_compile nếu có) và dựng atlas số lúc rảnh: lần mở đầu không giật.
  let daChuanBi = false;
  const chuanBi = () => {
    if (daChuanBi || !coThe()) return;
    daChuanBi = true;
    try {
      void renderer.compileAsync(canhTk, mayTk).catch(() => undefined);
      void renderer.compileAsync(canhLs, mayTk).catch(() => undefined);
    } catch { /* biên dịch lúc vẽ */ }
    const dung = () => {
      if (texSo) return;
      try {
        texSo = taoAtlasSo(() => { if (mo) nc.yeuCauVe(); });
        U.uSo.value = texSo;
        if (mo) nc.yeuCauVe();
      } catch { /* không có canvas 2D: thang không số */ }
    };
    const ric = (globalThis as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(dung, { timeout: 1500 });
    else setTimeout(dung, 200);
  };
  chuanBi();

  // ---- Khung và thị sai ----
  const hopCanvas = { left: 0, top: 0 };
  const tinhKhung = () => {
    if (khungNgoai) { khung.x = khungNgoai.x; khung.y = khungNgoai.y; khung.r = khungNgoai.r; return; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    khung.x = w / 2; khung.y = h / 2; khung.r = 0.36 * Math.min(w, h);
  };
  const khiRe = (e: PointerEvent) => {
    if (!mo || giam.matches || khung.r <= 0) return;
    // Lệch con ngươi ngược hướng con trỏ (mắt dời sang phải thì quầng tối lấn từ bên phải), tối đa 6 đơn vị khung.
    let dx = (e.clientX - hopCanvas.left - khung.x) / khung.r;
    let dy = (e.clientY - hopCanvas.top - khung.y) / khung.r;
    const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; }
    U.uThiSai.value.set(-dx * 6, -dy * 6);
    nc.yeuCauVe();
  };
  const nghe = (bat: boolean) => {
    if (bat) {
      const h = canvas.getBoundingClientRect();
      hopCanvas.left = h.left; hopCanvas.top = h.top;
      window.addEventListener('pointermove', khiRe, { passive: true });
    } else {
      window.removeEventListener('pointermove', khiRe);
      U.uThiSai.value.set(0, 0);
    }
  };

  const kichThuoc = new THREE.Vector2();
  const vpCu = new THREE.Vector4();
  const scCu = new THREE.Vector4();

  const dong = () => {
    cheDo = null;
    anhLs = null;
    if (!mo) return;
    mo = false;
    nghe(false);
    nc.yeuCauVe();
  };

  const api: ThiKinhGl = {
    coThe,
    datKhung(k) {
      khungNgoai = k ? { ...k } : null;
      tinhKhung();
      if (mo) {
        const h = canvas.getBoundingClientRect();
        hopCanvas.left = h.left; hopCanvas.top = h.top;
        nc.yeuCauVe();
      }
    },
    datKhucXa(tt, k) {
      if (k !== undefined) api.datKhung(k);
      if (!tt || !coThe()) {
        if (cheDo === 'kx' || !coThe()) dong();
        return false;
      }
      chuanBi();
      cheDo = 'kx';
      const [a, b] = tt.cuaSo;
      const [x0, x1] = bienBang(a, b);
      layMauBang(tt.kq, tt.den, x0, x1, bang);
      texBang.needsUpdate = true;
      U.uCuaSo.value.set(a, b, x0, x1);
      U.uChi.value = tt.chi;
      U.uSang.value.copy(SANG[tt.den]);
      U.uGocPC.value = tt.gocPC == null ? -100 : (tt.gocPC * Math.PI) / 180;
      if (!mo) { mo = true; tinhKhung(); nghe(true); }
      nc.yeuCauVe();
      return true;
    },
    datLuongSac(tt, anh, k) {
      if (k !== undefined) api.datKhung(k);
      if (!tt || !coThe()) {
        if (cheDo === 'ls' || !coThe()) dong();
        return false;
      }
      chuanBi();
      const moi = cheDo !== 'ls';
      cheDo = 'ls';
      if (anh !== undefined) anhLs = anh;
      // Color.set đổi hex sang tuyến tính; đổi ngược để uniform giữ số sRGB như SVG tô.
      dichO1.set(tt.mau[0]).convertLinearToSRGB();
      dichO2.set(tt.mau[1]).convertLinearToSRGB();
      if (moi) {
        // Mở: không damp từ màu cũ; ảnh vẽ lại ở khung tới.
        ULS.uO1.value.copy(dichO1);
        ULS.uO2.value.copy(dichO2);
        tTruoc = -1;
        anhLs?.capNhat(true);
      }
      if (!mo) { mo = true; tinhKhung(); nghe(true); }
      nc.yeuCauVe();
      return true;
    },
    ve() {
      if (!mo || !coThe() || !cheDo || U.uDoMo.value <= 0) return;
      if (!khungNgoai) tinhKhung();
      if (khung.r < 2) return;
      let canhVe = canhTk;
      if (cheDo === 'ls') {
        canhVe = canhLs;
        // Ảnh thật từ lỗ vào: vẽ lại RT (nếu đổi) trước khi đặt scissor.
        const co = !!anhLs && anhLs.capNhat();
        const m = co ? anhLs!.mau : null, sd = co ? anhLs!.sau : null;
        if (m && sd) {
          ULS.uAnh.value = m;
          ULS.uSau.value = sd;
          ULS.uSo.value.set(anhLs!.gan, anhLs!.xa, anhLs!.nguong);
          ULS.uCoAnh.value = 1;
        } else ULS.uCoAnh.value = 0;
        // Màu ô đổi dần về đích (≤ 15% mỗi khung), chỉ khi còn lệch.
        const bay = performance.now();
        const dt = tTruoc < 0 ? 1 / 60 : Math.min(0.1, (bay - tTruoc) / 1000);
        tTruoc = bay;
        const f = phanBuocMau(dt, giam.matches);
        const o1 = ULS.uO1.value, o2 = ULS.uO2.value;
        o1.lerp(dichO1, f);
        o2.lerp(dichO2, f);
        const lech = Math.max(
          Math.abs(o1.r - dichO1.r), Math.abs(o1.g - dichO1.g), Math.abs(o1.b - dichO1.b),
          Math.abs(o2.r - dichO2.r), Math.abs(o2.g - dichO2.g), Math.abs(o2.b - dichO2.b),
        );
        if (lech < 0.002) { o1.copy(dichO1); o2.copy(dichO2); tTruoc = -1; } else nc.yeuCauVe();
      }
      renderer.getSize(kichThuoc);
      const d = 2 * khung.r;
      const x = khung.x - khung.r;
      const y = kichThuoc.y - (khung.y + khung.r); // gốc viewport ở dưới trái
      U.uPx.value = 100 / (d * renderer.getPixelRatio());
      renderer.getViewport(vpCu);
      renderer.getScissor(scCu);
      const scBat = renderer.getScissorTest();
      const xoa = renderer.autoClear;
      const rt = renderer.getRenderTarget();
      renderer.setRenderTarget(null);
      renderer.autoClear = false;
      renderer.setScissorTest(true);
      renderer.setScissor(x, y, d, d);
      renderer.setViewport(x, y, d, d);
      renderer.render(canhVe, mayTk);
      renderer.setScissorTest(scBat);
      renderer.setScissor(scCu);
      renderer.setViewport(vpCu);
      renderer.autoClear = xoa;
      renderer.setRenderTarget(rt);
    },
    datDoMo(a) {
      const v = Math.min(1, Math.max(0, a));
      if (v === U.uDoMo.value) return;
      U.uDoMo.value = v;
      if (mo) nc.yeuCauVe();
    },
    doiBac(b) {
      bac = b;
      if (!coThe() && mo) dong();
      chuanBi();
      nc.yeuCauVe();
    },
    huy() {
      nghe(false);
      quad.geometry.dispose();
      vl.dispose();
      vlLs.dispose();
      trongSau.dispose();
      texBang.dispose();
      trong.dispose();
      texSo?.dispose();
    },
  };
  return api;
}
