# Kế hoạch V15 (nghiên cứu 11 agent, 2026-12-04)

Lưu từ workflow nghiên cứu, chưa thực hiện. Trước khi làm phải đối chiếu với code sau V14.

# Kế hoạch làm V15: bàn thẩm định "thật và đẹp" (9 agent song song, 1 agent kiểm cuối, 1 agent tài liệu)

Tôi chỉ đọc file, không sửa gì. Kế hoạch dựa trên hiện trạng ở commit `219b218`:
- `src/game/ban-3d.ts` dài 796 dòng, gồm một hàm lớn `taoCanhBan` trả về một object API. `ban-tham-dinh.ts` gọi object này qua các hàm `datMauVat`, `cheDo`, `datYaw`, `hienBaoThe`, `datUv`, `datPhanCuc`, `datPhong`, `datMo`, `dungCoc`, `tuChoi`, `thaChatLong`, `nhacKhoiCoc`.
- `src/game/ban-tham-dinh.ts` dài 742 dòng, `ban-tham-dinh.css` 165 dòng, `ca-kiem-dinh.astro` 68 dòng, `ban.ts` 315 dòng.
- Số tán sắc B–G **chưa có trong dữ liệu game**. Dispersion hiện tính theo `(ior − 1,45) × 2,5` ở `ban-3d.ts:475`. Số B–G chỉ nằm trong bảng ở thân bài đá (37 chỗ ghi "tán sắc" trong `src/content/da/*.mdoc`). Vì vậy cần một bảng số liệu có nguồn riêng cho game.

**Điều kiện bắt đầu:** V14 đã merge vào `main` và `npm run build` xanh. Bước đầu tiên của Giai đoạn 0 là đọc diff của V14 (âm thanh, kết luận thứ hai, UV dài/ngắn, Esc, từ chối 3D) và cập nhật lại tên hàm trong hợp đồng dưới đây cho khớp.

---

## 1. Cách chạy

| Giai đoạn | Ai làm | Nội dung | Điều kiện qua |
|---|---|---|---|
| **0. Dựng khung** (tuần tự, chạy trước) | **A1** (cảnh 3D) và **A8** (giao diện), chạy song song với nhau | Tách file thành các module, **chỉ chuyển code, không đổi hành vi**. Mỗi module có hàm stub đúng chữ ký trong hợp đồng. `ban-3d.ts` và `ban-tham-dinh.ts` gọi sẵn các stub đó | `npm run kiem` và `npm run build` xanh. Chơi một ca thấy giống hệt V14 (so ảnh chụp 4 chế độ). Hai file `hop-dong` bị **đóng băng** |
| **1. Làm song song** | A1–A9 | Mỗi agent chỉ điền module của mình | Đạt tiêu chí xong riêng của từng agent |
| **2. Ghép, kiểm** | A10 | Merge, build, quét, review, đo hiệu năng | Đạt mục 5 |
| **3. Tài liệu** | A11 (có thể bắt đầu từ Giai đoạn 1, chốt sau A10) | v15.md, CLAUDE.md, HANDOFF, decision.md | |

Quy tắc chung cho mọi agent:
- Mỗi agent làm trong **git worktree riêng**, nhánh `v15/<mã agent>`. Agent làm việc không tự commit vào `main`; A10 merge theo thứ tự A1 → A2 → … → A9.
- Chỉ sửa file trong cột "Được sửa" của mình.
- Cần đổi hợp đồng thì nhắn A1 (cảnh) hoặc A8 (giao diện). Chỉ chủ hợp đồng được sửa `hop-dong.ts`, và mỗi lần sửa phải báo lại cho mọi agent.
- Không tạo `new THREE.Vector3` hay `Color` trong vòng vẽ; dùng biến tạm khai báo ở đầu module.
- Mọi vật liệu và geometry tạo ra phải được dọn trong `huy()`.
- Chữ giao diện tiếng Việt có dấu, không IN HOA, không đậm 700, không "→", không chuỗi "A · B · C".
- Tôn trọng `nc.giam` (prefers-reduced-motion).
- Không dùng tài sản ngoài, không gọi CDN, không tải file về máy.

---

## 2. Cây module sau Giai đoạn 0

```
src/game/ban-3d.ts                 ← A1: chỉ còn lớp ghép, giữ API công khai (CanhBan)
src/game/ban-3d/
  hop-dong.ts                      ← A1 (đóng băng sau GĐ0)
  bac.ts, may-quay.ts, hoat-canh.ts← A1
  moi-truong.ts, hau-ky.ts         ← A2
  tan-sac.ts, vat-lieu-da.ts,
  cabochon-glsl.ts, hinh-tho.ts    ← A3
  khuc-xa-bvh.ts, khuc-xa-glsl.ts,
  diem-loe.ts, bao-the.ts          ← A4
  vat-lieu-thu-tuc.ts, mat-ban.ts,
  bong-nuong.ts, chu-canvas.ts,
  nhan.ts                          ← A5
  dung-cu/kinh-lup.ts, nhip.ts, khuc-xa-ke.ts, phan-cuc.ts,
          luong-sac.ts, chat-long.ts, den-uv.ts, chung.ts   ← A6
  tuong-tac.ts                     ← A7
src/game/ban-tham-dinh.ts          ← A8: chỉ còn lớp ghép giao diện
src/game/ban-ui/
  hop-dong.ts                      ← A8 (đóng băng sau GĐ0)
  ngan-keo.ts, dong-ghi.ts, tuy-chon.ts, phim.ts           ← A8
  thi-kinh.ts, thi-kinh.css, huong-dan.ts, doi-chieu.ts    ← A9
```

---

## 3. Chín agent làm song song

### A1. Lõi cảnh: renderer, bậc chất lượng, vẽ theo yêu cầu, máy quay

**Mục tiêu**
- Dựng khung Giai đoạn 0.
- Vẽ theo yêu cầu (cờ `canVe`): đứng yên thì 0 khung vẽ.
- Chọn bậc Cao / Vừa / Thấp lúc khởi động, đo 2 giây đầu, hạ tối đa một lần rồi khoá vào `localStorage` khoá `ban3d-bac`.
- Gọi `compileAsync` trước khung đầu.
- Máy quay đi giữa các điểm đặt sẵn: 450 ms, ease-out cubic, đi theo cung quanh tâm đá. Khi giảm chuyển động thì cắt cảnh kèm mờ 150 ms. Đổi đích giữa chừng được.
- Cho máy quay lệch có giới hạn ±40° ngang, ±15° dọc, tự về sau 4 giây (không tự về khi giảm chuyển động).
- Có helper `duongCung` cho dụng cụ bay.
- `?debug=hieu-nang` in `renderer.info`.
- Bỏ đèn `loe` tự quay 1,4 s (phần thay thế do A4 làm).

**Được sửa:** `src/game/ban-3d.ts`, `src/game/ban-3d/hop-dong.ts`, `bac.ts`, `may-quay.ts`, `hoat-canh.ts`.

**Hợp đồng (`ban-3d/hop-dong.ts`):**
```ts
export type Bac = 'cao' | 'vua' | 'thap';
export type MaDungCu = 'kinh-lup' | 'khuc-xa-ke' | 'phan-cuc' | 'luong-sac' | 'chat-long' | 'uv';
export interface NguCanh {
  renderer: THREE.WebGLRenderer; canh: THREE.Scene; may: THREE.PerspectiveCamera;
  bac: Bac; giam: MediaQueryList; hatGiong: number; webgl2: boolean;
  yeuCauVe(): void;                         // vẽ ít nhất 1 khung nữa
  giuVe(id: string, bat: boolean): void;    // giữ vòng vẽ khi có hoạt cảnh
}
export interface PhanCanh { capNhat?(dt: number, t: number): boolean; doiBac?(b: Bac): void; huy(): void; }
export interface DiemMay { pos: THREE.Vector3; nhin: THREE.Vector3; fov: number; }
export interface ThongSoQuang {
  ior: number; ior2?: number; bg: number | null; mau: string;
  trong: 'trong' | 'mo' | 'duc'; kieuCat: 'brilliant' | 'bac' | 'cabochon' | 'tho';
  hieuUng?: 'mat-meo' | 'sao-6' | 'sao-4' | 'opal' | 'anh-trang' | null;
  catKhaiRo?: boolean; phatQuang?: { dai?: string | null; ngan?: string | null; manh?: number };
}
export interface DungCu extends PhanCanh {
  id: MaDungCu; nhom: THREE.Group; hitbox: THREE.Mesh; vien: THREE.Object3D;
  viTriNghi: THREE.Vector3; viTriDung: THREE.Vector3; tiLe: number;
  diemMay: DiemMay; diemThiKinh?: DiemMay; boPhan: Record<string, THREE.Object3D>;
}
```
- `hoat-canh.ts` có `tween(ms, f, ease?) → {huy()}` và `duongCung(obj, toi: Vector3, caoNhac: number, ms: number) → Promise<void> & {huy()}`.
- `may-quay.ts` có `diToi(d: DiemMay)`, `lech(dx, dy)`, `veToanBan()`.

**API công khai của `CanhBan`** (giữ đủ hàm cũ, thêm hàm mới dưới dạng stub ngay ở Giai đoạn 0):
- Hàm mới: `datTieuCu(z)` thay `datMo` (giữ `datMo` làm vỏ tương thích), `datDen('trang' | 'natri')`, `cheDoNhin('thi-kinh' | 'dung-cu')`, `datBac(b | 'tu-dong')`, `bac()`, `moTa(): string` (cho aria-label), `veToanBan()`, `xoayDaBuoc(dYaw, dNghieng)`, `phong(k)`, `reDungCu(id | null)`, `khoanhKhac('cham' | 'cheo' | 'uv' | 'dau')`, `toi(phanTram, ms)`, `chieuNhan(): {id, x, y, chan: boolean}[]`.
- Sự kiện: `on('chon' | 're' | 'phanCuc', cb)`.
- `datUv` nhận thêm sóng `'dai' | 'ngan'` (điểm nối với V14).

**Xong khi:**
- Giai đoạn 0 không đổi hình ảnh.
- Đứng yên 5 giây thì `renderer.info.render.frame` không tăng.
- Throttle CPU 4× thì bậc tự hạ đúng một lần và nhớ qua lần tải lại.
- Giảm chuyển động thì không có chuyển động tự phát nào.
- ≤ 60 draw call, ≤ 150k tam giác ở góc toàn bàn.

### A2. Ánh sáng, môi trường, hậu kỳ

**Mục tiêu**
- Môi trường studio tự dựng bằng `PMREMGenerator.fromScene`, gọi xong thì `dispose`:
  - nền `#0b0a09`;
  - softbox 2800 K cường độ 6;
  - 2 dải đèn bên cường độ 3;
  - tấm phản quang 0,8;
  - một ô cửa sổ lạnh 1,5.
- `environmentIntensity` 0,9–1,0.
- Một SpotLight ấm duy nhất đổ bóng (35°, penumbra 0,6), một fill 0,25. Bỏ HemisphereLight và các PointLight thừa.
- `shadowMap.autoUpdate = false`, có hàm `capNhatBong()`. Map 1024 ở bậc Cao, 512 ở bậc Vừa. Kiểm cảnh báo deprecate của `PCFSoftShadowMap` trong r181.
- Sương `FogExp2` mật độ thấp.
- Rig UV:
  - đèn bàn tắt trong 120 ms;
  - môi trường giảm còn 0,05;
  - ánh tím bão hoà thấp, không sáng hơn phần đá phát quang;
  - nhận sóng dài/ngắn của V14.
- Hậu kỳ:
  - `WebGLRenderTarget` HalfFloat, `samples` 4 ở Cao, 2 ở Vừa; canvas đặt `antialias: false`;
  - `UnrealBloomPass` ngưỡng 1,0, strength 0,35, radius 0,4; bậc Vừa chạy nửa độ phân giải;
  - ShaderPass `hoanThien` gộp vignette 0,25/0,8, grain 0,015 (đứng yên khi giảm chuyển động) và dither 1/255;
  - `OutputPass`.
- Tone mapping: `NeutralToneMapping`, exposure 1,0. Chụp so với AgX trên ruby, emerald, tanzanite, kim cương rồi chốt.
- Bậc Thấp: không composer, `render()` trực tiếp; vignette làm bằng gradient CSS, A8 thêm class `.bt-san[data-bac=thap]`.

**Được sửa:** `src/game/ban-3d/moi-truong.ts`, `src/game/ban-3d/hau-ky.ts`.

**API:**
- `taoMoiTruong(nc) → PhanCanh & { denBan: THREE.SpotLight; datUv(bat: boolean, song: 'dai' | 'ngan' | null): void; capNhatBong(): void; datToi(k: number): void }`
- `taoHauKy(nc) → { ve(): void; doiCo(w, h, dpr): void; doiBac(b): void; huy(): void }`

**Xong khi:**
- Hết răng cưa ở cạnh giác và cạnh nhẫn khi phóng 200%.
- Kiểm rò rỉ: chụp khi mọi dụng cụ tắt thì đá là điểm sáng nhất.
- Phần trang trí có bão hoà ≤ 30; hue lạnh ≤ 5% khung hình.
- Ở bậc Thấp, đá dưới UV vẫn đọc được màu nhờ emissive.

### A3. Vật liệu đá: dispersion theo số liệu, cabochon, khối thô

**Mục tiêu**
- Tạo `tan-sac.ts`: bảng `{ maDa: { bg, nguon, trang? } }`.
  - Chép **từ bảng có nguồn sẵn trong bài đá**; không bịa số.
  - `trang` theo quy ước Q1: chuỗi, có nháy, khoảng trang dùng "–".
  - Đá chưa có số thì `bg: null`, khi dùng đặt 0,1 và ghi chú "minh hoạ".
- `dispersionTuBG(bg, ior) = clamp(12·bg/(ior−1), 0, 1)`, lấy theo Khronos KHR_materials_dispersion. Kiểm lại: kim cương ≈ 0,37, corundum ≈ 0,28, demantoid ≈ 0,77.
- Bù `attenuationDistance = gốc × tiLe` để màu đá không đổi khi đổi dụng cụ.
- Đường MeshPhysical cho đá giác, cũng là fallback của BVH: transmission, ior, dispersion đã sửa.
- Bậc Thấp: không transmission, chỉ env + ior.
- Cabochon:
  - `roughness` 0,35–0,5, transmission 0–0,5, `clearcoat 1`;
  - wrap lighting w ≈ 0,4 qua `onBeforeCompile`;
  - mắt mèo dùng dải Kajiya-Kay;
  - sao 6 cánh (3 dải lệch 60°) và sao 4 cánh (2 dải lệch 90°), nguồn Yokoi 1986;
  - opal: iridescence + thickness map Voronoi vẽ trên canvas;
  - đá mặt trăng: sheen `#a9c8ff`;
  - mọi hiệu ứng chạy theo đèn và góc kéo, không tự trôi.
- Khối thô: Icosahedron biến dạng như hiện tại, thêm normal nhiễu cao tần, `roughness` 0,6–0,8; `catKhaiRo` thì có vài mặt gương.
- UV: `emissive` = màu phát quang theo sóng, cường độ 1,5–2.

**Được sửa:** `src/game/ban-3d/tan-sac.ts`, `vat-lieu-da.ts`, `cabochon-glsl.ts`, `hinh-tho.ts`.

**API:**
- `taoVatLieuDa(nc, tq: ThongSoQuang) → { vatLieu: THREE.Material; datTiLe(k): void; datUv(song: 'dai' | 'ngan' | null): void; datPhanCuc(bat: boolean): void; doiBac(b): void; huy(): void }`
- `dungHinhTho(nc, tq, rand) → THREE.BufferGeometry`
- `thongSoQuangTu(mau: MauVat) → ThongSoQuang` (đọc `tan-sac.ts` và dữ liệu loài)

**Xong khi:**
- Mọi số trong `tan-sac.ts` có `nguon`, đúng quy ước Q1.
- Ruby, sapphire và emerald không đổi màu khi đổi từ toàn bàn sang kính lúp.
- Mắt mèo và sao dịch theo góc kéo; giảm chuyển động thì đứng yên.
- Tắt màu (grayscale) vẫn còn chữ mô tả UV và đa sắc (phần chữ do A8/A9 làm).

### A4. Quang học trong đá: khúc xạ BVH, điểm loé tính trên CPU, bao thể lấy nét

**Mục tiêu**
- Thêm `three-mesh-bvh`, MIT. Kiểm phiên bản tương thích three 0.181 lúc cài.
- Port GLSL `MeshRefractionMaterial` từ pmndrs/drei sang `khuc-xa-glsl.ts`, **giữ dòng ghi giấy phép MIT** ở đầu file, đối chiếu tên include `BVHShaderGLSL` theo bản cài.
- Uniform:
  - `bounces` 3 ở bậc Cao, 2 ở bậc Vừa;
  - ior theo loài, fresnel 1;
  - `aberrationStrength = dispersion × 0,02`;
  - hấp thụ Beer–Lambert theo quãng đường tia đi trong đá.
- Tải lười cùng chunk three.
- Trả `null` để dùng fallback của A3 khi: không có WebGL2, bậc Thấp, đang dùng phân cực hoặc UV, hoặc FPS < 40 trong 2 giây đầu (đọc cờ từ `bac.ts`).
- Brilliant cho mảng sáng tối "mosaic" và lửa li ti; giác bậc cho mảng lớn kiểu "hall of mirrors", ít lửa.
- Điểm loé:
  - mỗi khung duyệt khoảng 60 pháp tuyến giác;
  - mặt nào có `reflect(view, n)` lệch hướng softbox ≤ 4° thì đặt sprite additive 16 px, độ sáng > 1 để bloom bắt;
  - chỉ ở cạnh hoặc đỉnh giác;
  - chỉ đổi khi góc xoay hay máy quay đổi.
- Bao thể:
  - bật `depthTest`, chỉ bỏ kiểm độ sâu với chính viên đá (stencil hoặc thứ tự vẽ);
  - kim bao thể tối thiểu 1,5 px màn hình;
  - mỗi bao thể có `z` riêng; `|z − tiêu cự| < 0,02` thì nét, xa hơn thì sprite to ra và nhạt đi;
  - bỏ `filter: blur` của CSS.

**Được sửa:** `src/game/ban-3d/khuc-xa-bvh.ts`, `khuc-xa-glsl.ts`, `diem-loe.ts`, `bao-the.ts`, `package.json` và `package-lock.json` (chỉ A4 được sửa hai file này).

**API:**
- `taoVatLieuKhucXa(nc, geo, tq) → Promise<THREE.ShaderMaterial | null>`
- `taoDiemLoe(nc, mesh, huongSoftbox: THREE.Vector3) → PhanCanh`
- `taoBaoThe(nc, mau: MauVat, rand) → { nhom: THREE.Group; datTieuCu(z: number): void; datHien(v: number): void; huy(): void }`

**Xong khi:**
- Kim cương và zircon có lửa nhìn thấy rõ, thạch anh lửa ít.
- Fallback hoạt động khi tắt WebGL2 (`?webgl1`).
- Bao thể không còn vẽ xuyên qua nhẫn hay dụng cụ.
- Núm lấy nét làm nét lần lượt từng lớp bao thể.
- Ở bậc Vừa, Android tầm trung đạt ≤ 22 ms mỗi khung.

### A5. Bàn, vật liệu thủ tục, bóng nướng sẵn, chữ trong cảnh, nhẫn

**Mục tiêu**
- Texture sinh trên canvas từ `hatGiong`: fBm → height → normal Sobel → roughness. 512 px ở bậc Cao, 256 px ở Vừa và Thấp.
- Thư viện vật liệu dùng chung, mỗi loại tạo một lần:
  - crôm (metalness 1, roughness 0,08) và đen anod;
  - thép chải xước, `anisotropy` 0,7;
  - vàng 18K `#e8b86a` và vàng hồng `#e3a87a`, roughness 0,12 có vết xước;
  - thuỷ tinh: transmission 1, có thickness, không đặt `transparent`;
  - nhựa đen sần cam, cao su.
- Mặt bàn gỗ óc chó:
  - pha `#2a1a10` và `#5a3b24` theo vân;
  - normal 0,35; clearcoat 0,35, clearcoatRoughness 0,4;
  - mép vát; vệt mòn sáng hơn ở vùng làm việc;
  - `texture.anisotropy` 8 trên máy bàn, 4 trên điện thoại.
- Tấm lót: Lathe dày khoảng 1 cm, `#141416`, sheen 0,6.
- Vật dụng phụ tối đa 2 món (phiếu giấy ngà, khay giấy lau), bão hoà ≤ 30.
- Bóng tiếp xúc nướng sẵn: canvas 128 px, hình tròn hoặc chữ nhật, opacity 0,5–0,7. Đá trong suốt không đổ bóng đặc; thay bằng plane gradient pha màu loài, opacity 0,25, thêm vệt caustic ở bậc Cao.
- `chu-canvas.ts`: vẽ chữ ở 2× bằng Be Vietnam Pro hoặc Literata tự host, chờ `document.fonts.ready`; thay `system-ui` trong `taoNhanChu`.
- Nhẫn:
  - đai Lathe comfort-fit;
  - ổ 4 hoặc 6 chấu, chấu che bớt girdle;
  - kẹp nhẫn đặt trên tấm lót;
  - không bù sáng cho phần đáy đá bị ổ che.

**Được sửa:** `src/game/ban-3d/vat-lieu-thu-tuc.ts`, `mat-ban.ts`, `bong-nuong.ts`, `chu-canvas.ts`, `nhan.ts`.

**API:**
- `vatLieu(nc) → { crom, denAnod, thepChai, vang18, vangHong, thuyTinh(thickness), nhuaDen, caoSu, ni }`, có cache
- `taoTextureThuTuc(nc, loai: 'go' | 'ni' | 'chai' | 'xuoc' | 'san-cam', px) → { map?, normalMap, roughnessMap }`
- `dungMatBan(nc) → PhanCanh & { nhom }`
- `bongNuong(nc, hinh: 'tron' | 'chu-nhat', rong, sau, dam = 0.6) → THREE.Mesh`
- `bongDaTrong(nc, mau) → THREE.Mesh`
- `veChu(chu, { font: 'literata' | 'be-vietnam'; co; mau; rong }) → Promise<THREE.CanvasTexture>`
- `dungNhan(nc, h: HinhThuc, vl) → { nhom; oDa: THREE.Object3D; huy() }`

**Xong khi:**
- Không còn Box hay Cylinder cạnh sắc ở bàn và nhẫn.
- Chữ trong cảnh hiện đúng dấu `ữ ặ ễ ỹ ở Ộ Ữ`.
- Không dụng cụ nào trông lơ lửng.
- Texture sinh một lần mỗi phiên, tổng < 30 ms trên máy bàn.

### A6. Mô hình dụng cụ và hoạt cảnh chất lỏng nặng

**Mục tiêu:** dựng lại 7 dụng cụ theo bảng ở mục 4 của đặc tả mỹ thuật. Mọi dụng cụ:
- có RoundedBox (segments 2–3), Lathe hoặc Extrude có bevel;
- có đế cao su và bóng nướng (dùng `bongNuong` của A5);
- có chữ khắc vẽ bằng `veChu`;
- có tỉ lệ thật (1 đơn vị ≈ 10 cm).

Từng dụng cụ:
- Kính lúp 10×: triplet thấy rõ 3 lớp ở mép, vỏ gấp xoay quanh chốt.
- Nhíp: thép chải, đầu có rãnh khía, con trượt khoá.
- Khúc xạ kế:
  - bán trụ ior 1,88, nắp bản lề, thị kính chếch 35°;
  - lọ dung dịch, đèn LED 589 nm rời, các bộ phận đặt tên trong `boPhan`;
  - giọt dầu loang khi có khoảnh khắc `cham`.
- Kính phân cực:
  - polarizer đứng yên, đĩa mẫu xoay riêng, analyzer xoay được;
  - có vạch khắc ở 0/90/180/270°;
  - `diemThiKinh` nhìn thẳng từ trên, khoảng (0; 4,6; 0,6).
- Kính lưỡng sắc: ống nhôm anod đen, lỗ vào chữ nhật.
- Chất lỏng nặng:
  - lọ Lathe có độ dày thành, mặt thoáng có khum, nhãn "3,32";
  - đá chìm hoặc nổi với tốc độ tỉ lệ theo độ chênh tỷ trọng; lơ lửng thì nảy nhẹ;
  - mặt thoáng có gợn; giảm chuyển động thì đá đặt thẳng vào vị trí cuối và gợn đứng yên;
  - camera ở (0; 2,2; 4,8), fov 30.
- Đèn UV: cửa kính Wood, công tắc gạt dài/ngắn có chữ, hộp tối.

**Được sửa:** `src/game/ban-3d/dung-cu/*.ts`. File `chung.ts` chứa bảng `VI_TRI` (vị trí nghỉ, vị trí dùng, điểm máy) và hàm tạo hitbox (to hơn mô hình 30%) cùng viền (shell mặt sau phóng 1,02, màu `#e8dcc2`, opacity 0,6, mặc định ẩn).

**API:**
- Mỗi file export `dung<Ten>(nc, vl) → DungCu`.
- `chat-long.ts` export thêm `{ dungCoc(nhanSo: string[]); tha(i, ket: KetQuaNoi): Promise<void>; nhac(): void }`, thay `dungCoc`/`thaChatLong`/`nhacKhoiCoc` cũ. A1 nối vào API cũ.
- `khuc-xa-ke.ts` có `datDen('trang' | 'natri')`.
- `phan-cuc.ts` có `datGoc(rad)` và `datGocTren(rad)` (cho ADR); phát sự kiện qua callback khi đĩa qua góc tắt.

**Xong khi:**
- Mỗi dụng cụ có tối đa 8 draw call.
- Tên trong `boPhan` khớp với bảng hợp đồng (A7 cần).
- Chất lỏng nặng cho 3 kết quả nổi, chìm, lơ lửng phân biệt được cả khi tắt màu.

### A7. Tương tác trên cảnh: raycaster, xoay/nghiêng/véo, đồng bộ với giá HTML

**Mục tiêu**
- Raycaster trên `DungCu.hitbox`:
  - rê chuột (pointer: fine) thì dụng cụ nhấc 0,03 đơn vị trong 150 ms, hiện viền mỏng, con trỏ đổi thành pointer;
  - chạm thì nhấc lên và viền dày;
  - bấm thì phát sự kiện `chon`;
  - dụng cụ đang bị chặn thì làm xám (bão hoà −50%) và không di chuyển.
- Dụng cụ vào giữa bàn và về chỗ bằng `duongCung` (cao 0,15, 400 ms), không xuyên qua đá; dụng cụ cũ về theo cung thấp hơn; ngắt giữa chừng được.
- Xoay đá:
  - kéo ngang xoay 1:1;
  - thả tay thì quán tính tắt dần 300 ms (tắt khi giảm chuyển động);
  - kéo dọc nghiêng ±25°.
- Véo:
  - ở kính lúp: véo = phóng 1–2,5×, hai ngón xoay vặn = lấy nét;
  - ngoài kính lúp: phóng nhẹ 0,85–1,25×;
  - máy bàn: Ctrl/Shift + lăn chuột = phóng, lăn chuột = lấy nét.
- Kéo trên dụng cụ:
  - vòng phân cực: kéo vòng quanh đá để xoay đĩa;
  - lưỡng sắc: kéo ngang xoay ống 0–180°;
  - khúc xạ kế: kéo dọc trong khung thị kính để dời sợi chỉ (nhận sự kiện từ lớp phủ của A9 qua API của A8).
- Esc bỏ thao tác đang kéo, trả về giá trị trước khi kéo (điểm nối V14).
- `touch-action: none` chỉ gắn trên canvas khi khu chơi đang mở; lúc kéo đặt `user-select: none`.
- `chieuNhan()`: toạ độ màn hình của nhãn từng dụng cụ, cập nhật khi máy quay đổi.

**Được sửa:** `src/game/ban-3d/tuong-tac.ts`.

**API:**
```ts
taoTuongTac(nc, ds: DungCu[], xoay: THREE.Group, cb: {
  chon(id): void; re(id | null): void;
  keo(loai: 'yaw' | 'nghieng' | 'goc-pc' | 'goc-ls' | 'phong' | 'net', v: number, xong: boolean): void
}) → PhanCanh & { reDungCu(id | null): void; datCheDo(ma: MaDungCu | null): void; datChan(ids: MaDungCu[]): void; chieuNhan(): {id, x, y, chan}[] }
```
Trong đó `xong = true` nghĩa là người chơi đã buông tay; giao diện ghi sổ đúng lúc này.

**Xong khi:**
- Bấm vào dụng cụ trong cảnh cho kết quả giống bấm nút giá.
- Rê chuột hoặc focus nút giá HTML làm nổi viền đúng dụng cụ 3D, và ngược lại.
- Trên điện thoại 390×844 không nhầm cuộn trang với kéo.
- Không cấp phát bộ nhớ trong `pointermove`.

### A8. Bố cục và phản hồi giao diện (dựng khung giao diện ở Giai đoạn 0)

**Mục tiêu**
- Giai đoạn 0:
  - tách `ban-tham-dinh.ts` thành lớp ghép cộng `ban-ui/*`;
  - thêm vào `ca-kiem-dinh.astro` các vùng `[data-thi-kinh] hidden`, `[data-huong-dan]`, `<dialog data-doi-chieu>`, `[data-dong-ghi]`, `[data-chip-nghi-van]`, `[data-nhan-3d]`, nút "Về toàn bàn" và nút "Tuỳ chọn" (aria-label "Tuỳ chọn");
  - viết `ban-ui/hop-dong.ts`.
- Bố cục:
  - máy bàn (≥ 64rem): bỏ cột `.bt-gia` 15rem; giá HTML thành hàng nút gọn ngay dưới sân khấu; `.bt-bang` thành lớp phủ ở mép dưới sân khấu, cao tối đa 30%, nền `rgba(18,14,11,.82)`, chỉ hiện khi đang cầm dụng cụ; cột phải dính, sổ ghi cuộn bên trong;
  - tablet (48–64rem): cột phải thành ngăn kéo bên phải, mặc định mở nếu rộng ≥ 56rem;
  - điện thoại dọc: sân khấu 56dvh dính trên cùng; thanh dụng cụ cuộn ngang; ngăn kéo sổ ghi và nghi vấn có 3 nấc (đóng / 40dvh / 85dvh) với tab "Nghi vấn" và "Sổ ghi"; đáy dính có nút "Sổ ghi (n)" và "Kết luận" kèm chú thích "Còn n nghi vấn"; cộng `safe-area-inset-bottom`; `overscroll-behavior: contain`;
  - điện thoại xoay ngang: sân khấu 62vw bên trái.
- Dòng ghi nổi trên sân khấu: đứng yên cho đến lần ghi sau hoặc khi đổi dụng cụ; `aria-live="polite"` đọc một lần; lúc đang kéo hiện chữ mờ "Buông tay để ghi".
- Chip "Còn N/6 nghi vấn": số cũ gạch ngang mờ dần 200 ms rồi hiện số mới.
- Nhãn 3D trên màn cảm ứng (12 px, nền tối mờ) lấy vị trí từ `chieuNhan()`.
- Nút giá và nhãn có 3 trạng thái: chưa dùng; đã dùng (dấu tích cộng số tóm tắt); bị chặn (lý do lấy từ chữ từ chối của V14).
- Phím:
  - A–F chọn dụng cụ, bỏ nhãn chữ trên nút nếu không gắn phím;
  - mũi tên: xoay 15° hoặc nghiêng;
  - PageUp/PageDown: phóng; Home: về toàn bàn; ?: mở bảng phím tắt (`<dialog>`);
  - 1–6 chọn nghi vấn (giữ như cũ).
- `aria-valuetext` cho mọi thanh trượt; canvas `role="img"` với aria-label lấy từ `canh.moTa()`.
- Focus thấy rõ (2px, không glow); vùng chạm ≥ 44 px; ngăn kéo có focus trap ở nấc đầy.
- Tuỳ chọn:
  - Chất lượng hình: Tự động / Cao / Vừa / Tiết kiệm (gọi `canh.datBac`);
  - Nhãn màu bằng chữ;
  - Rung (`navigator.vibrate(8)`, mặc định tắt);
  - Âm thanh (V14, chỉ đặt chỗ);
  - Xem lại hướng dẫn (gọi A9).
- Chữ gợi ý đổi theo `pointer: coarse`.

**Được sửa:** `src/game/ban-tham-dinh.ts`, `src/game/ban-tham-dinh.css`, `src/pages/phong-kiem-dinh/ca-kiem-dinh.astro`, `src/game/ban-ui/hop-dong.ts`, `ngan-keo.ts`, `dong-ghi.ts`, `tuy-chon.ts`, `phim.ts`, và `src/game/luu.ts` (khoá tuỳ chọn `pkd-tuy-chon`).

**Hợp đồng (`ban-ui/hop-dong.ts`):**
```ts
export interface BanUI {
  canh: CanhBan; giam: MediaQueryList; thoCung: boolean;      // pointer: coarse
  ghi(dong: { dungCu: MaDungCu; chu: string; gach: number[] }): void;
  conNghiVan(): { con: number; tong: number };
  dungCuDangCam(): MaDungCu | null;
  datGiaTri(loai: 'chi-so' | 'goc-pc' | 'goc-ls' | 'net' | 'phong', v: number, xong: boolean): void;
  on(su: 'chon' | 'ghi' | 'ket-luan' | 'doi-mau' | 'tuy-chon', cb: (...a: any[]) => void): () => void;
  tuyChon: { nhanMau: boolean; rung: boolean };
}
```

**Xong khi** (đạt các tiêu chí mục 1 và mục 9 của đặc tả UX):
- Trên 390×844, vừa kéo sợi chỉ vừa thấy thang số mà không phải cuộn trang.
- Thấy nghi vấn bị gạch mà không phải mở sổ.
- Đi trọn một ca chỉ bằng bàn phím.
- Không có chữ IN HOA, không đậm 700.
- Lớp dự phòng khi từ chối 3D (của V14) vẫn giữ cùng bố cục.

### A9. Thị kính, hướng dẫn ca tập, khoảnh khắc khép lại, phiếu đối chiếu

**Mục tiêu**
- Khung thị kính tròn chung, đường kính 72% cạnh ngắn của sân khấu, dùng lại `.bt-kinh`. Mở từ 0 tới đủ trong 250 ms; giảm chuyển động thì chỉ mờ dần 150 ms. Có nút "Rời mắt khỏi thị kính".
- Khúc xạ kế, vẽ bằng **SVG/HTML** đè lên canvas:
  - nửa trên tối, nửa dưới sáng ngả xanh vàng;
  - thang 1,30–1,81, vạch chia 0,01, vạch mờ của dung dịch ở 1,79–1,81;
  - ánh sáng trắng cho mép bóng nhoè cầu vồng, natri 589 nm cho mép sắc nét (nút đèn gọi `canh.datDen`);
  - đá lưỡng chiết cho hai vạch dịch khi xoay đá;
  - kéo dọc trong khung thì gọi `ui.datGiaTri('chi-so', …)`.
- Kính lưỡng sắc: hai ô chữ nhật đứng sát nhau, viền tối; có tên màu cạnh mỗi ô khi bật "Nhãn màu" hoặc khi ô đã đổi màu rõ.
- Kính phân cực: nhìn từ trên (`canh.cheDoNhin('thi-kinh')`) cộng khung tròn; đồng hồ "Sáng tối n/4"; chữ trạng thái "sáng tối 4 lần mỗi vòng" hoặc "tối suốt vòng".
- Ca tập ở ca 1 khi chưa có khoá `pkd-da-tap`:
  - mẫu dễ, 4 nghi vấn, giải được bằng khúc xạ kế cộng kính phân cực;
  - 5 bước gợi ý theo ngữ cảnh, đặt cạnh đúng vật, không chồng lên lời khách;
  - bàn tay minh hoạ một lần; giảm chuyển động thì là hình tĩnh có mũi tên lên xuống;
  - có nút "Bỏ qua hướng dẫn";
  - phiếu ghi "Mẫu tập", không tính điểm.
- Lần đầu cầm mỗi dụng cụ ở các ca sau: một dòng gợi ý lấy từ `thaoTac`, khoá theo dụng cụ trong `pkd-dc-da-dung`.
- Khoảnh khắc khép lại: gọi `canh.khoanhKhac(...)` khi đá chạm lăng kính, khi phân cực bắt chéo, khi bật UV, khi đóng dấu.
- Kết luận sai:
  - vết mực nhỏ, cảnh tối đi 10% trong 1,5 giây (`canh.toi`);
  - `<dialog>` phiếu đối chiếu "Khách khai / Kết quả đo / Đáp án", chỉ ra phép đo nào lẽ ra đã bác được nghi vấn;
  - phải chạy cùng kết luận thứ hai của V14 (điểm nối).

**Được sửa:** `src/game/ban-ui/thi-kinh.ts`, `thi-kinh.css`, `huong-dan.ts`, `doi-chieu.ts`, và `src/game/ban.ts` (chỉ thêm hàm chọn mẫu tập `mauTap()` và cờ `tap`, không đổi luật hiện có).

**API:**
- `taoThiKinh(ui: BanUI, goc: HTMLElement) → { mo(ma: 'khuc-xa-ke' | 'luong-sac' | 'phan-cuc' | 'kinh-lup'): void; dong(): void; capNhat(trangThai): void }`
- `taoHuongDan(ui, goc) → { batDau(tap: boolean): void; xemLai(): void; boQua(): void }`
- `moDoiChieu(ui, ket: { khai; do: DongSo[]; dapAn; leRaBac: MaDungCu[] }) → void`

**Xong khi:**
- Thang đo và hai ô màu nằm trên sân khấu; HTML gốc vẫn là DOM song song cho trình đọc màn hình.
- Tắt màu vẫn giải được ca nhờ chữ đi kèm.
- Ca tập đi hết 5 bước mà không có hộp chữ mở đầu; khoá nhớ qua lần tải lại.
- Không có confetti, nháy đỏ, rung màn hình hay glow.

---

## 4. Ai sở hữu file nào (kiểm trùng)

| File | Chủ |
|---|---|
| `ban-3d.ts`, `ban-3d/{hop-dong,bac,may-quay,hoat-canh}.ts` | A1 |
| `ban-3d/{moi-truong,hau-ky}.ts` | A2 |
| `ban-3d/{tan-sac,vat-lieu-da,cabochon-glsl,hinh-tho}.ts` | A3 |
| `ban-3d/{khuc-xa-bvh,khuc-xa-glsl,diem-loe,bao-the}.ts`, `package.json`, `package-lock.json` | A4 |
| `ban-3d/{vat-lieu-thu-tuc,mat-ban,bong-nuong,chu-canvas,nhan}.ts` | A5 |
| `ban-3d/dung-cu/*` | A6 |
| `ban-3d/tuong-tac.ts` | A7 |
| `ban-tham-dinh.ts`, `.css`, `ca-kiem-dinh.astro`, `luu.ts`, `ban-ui/{hop-dong,ngan-keo,dong-ghi,tuy-chon,phim}.ts` | A8 |
| `ban-ui/{thi-kinh.ts,thi-kinh.css,huong-dan,doi-chieu}.ts`, `ban.ts` | A9 |
| `decision.md`, `docs/**`, `CLAUDE.md` | A11 |
| Các file của V14 (âm thanh…) | Không ai sửa; A8 chỉ gọi |

Không có file nào có hai chủ. Thứ tự phụ thuộc lúc chạy: A5 cấp vật liệu cho A6; A6 cấp `DungCu` cho A7; A3 và A4 dùng chung `ThongSoQuang`; A1 ghép tất cả. Nhờ khung Giai đoạn 0 đã có stub, không agent nào phải chờ agent khác mới bắt đầu được.

---

## 5. A10. Agent kiểm cuối

**Được sửa:** chỉ sửa lỗi ghép (import, kiểu) và commit. Lỗi logic thì trả về đúng chủ file.

**Việc cần làm**
1. Merge các nhánh `v15/a1` … `v15/a9` theo thứ tự.
2. Chạy `npm install`, kiểm giấy phép `three-mesh-bvh` (MIT), kiểm dòng ghi giấy phép MIT trong `khuc-xa-glsl.ts`.
3. Chạy `npm run kiem`, `npm run build`, `npm run quet`. Cả ba phải không lỗi.
4. Kiểm tay trên `/phong-kiem-dinh/ca-kiem-dinh/`, kể cả `?hinh=tho`, `?webgl1`, `?debug=hieu-nang`:
   - không có lỗi console;
   - ≤ 60 draw call, ≤ 150k tam giác;
   - khung ≤ 16 ms trên máy bàn; ≤ 22 ms với Chrome throttle CPU 4× (thay cho Android tầm trung nếu không có máy thật);
   - đứng yên 5 giây thì 0 khung vẽ.
5. Chụp ảnh ở 1440×900 và 390×844 cho cả 7 chế độ. Chụp ruby, emerald, tanzanite, kim cương dưới Neutral và AgX.
6. Kiểm rò rỉ (mọi dụng cụ tắt), ảnh xám, `prefers-reduced-motion`, đi trọn ca chỉ bằng bàn phím, trình đọc màn hình (mỗi phép đo đọc đúng một câu), dấu `ữ ặ ễ ỹ ở Ộ Ữ` trên mọi chữ vẽ vào canvas.
7. Chạy skill `web-design-guidelines` cho `ban-tham-dinh.css`, `thi-kinh.css` và `ca-kiem-dinh.astro`.
8. Chạy `/code-review` mức high cho toàn bộ diff.
9. Kiểm `npm run build` cho thấy chunk three cộng BVH chỉ tải lười ở trang ca kiểm định.
10. Commit một lần lên `main` (git config local của repo) kèm dòng `Co-Authored-By`, push để Vercel build. Mở bản chạy thật kiểm lại.

---

## 6. A11. Agent tài liệu

**Được sửa:** `docs/phien-ban/v15.md` (mới), `docs/HANDOFF.md`, `CLAUDE.md` (hàng `/phong-kiem-dinh/` trong bảng Cấu trúc và dòng Stack nếu thêm gói), `decision.md`, `docs/game/thiet-ke-game.md`.

**Việc cần làm**
- Viết v15.md theo mẫu ở `docs/phien-ban/README.md`: kế hoạch, bảng chia file theo agent, kết quả, mục "Nhận xét sau khi lên" để trống.
- Ghi sơ đồ module `ban-3d/` và `ban-ui/` vào CLAUDE.md, cùng cách thử `?debug=hieu-nang` và `?webgl1`, khoá localStorage (`ban3d-bac`, `pkd-da-tap`, `pkd-dc-da-dung`, `pkd-tuy-chon`), và gói `three-mesh-bvh`.
- Chép các quyết định ở mục 7 vào `decision.md` theo skill tu-quyet-dinh, cập nhật kết quả thật sau khi A10 chụp so Neutral với AgX.
- Ghi vào HANDOFF những việc còn treo: kính hiển vi trường tối, chuyển sang pmndrs `postprocessing`, HDRI 1k CC0, N8AO, WebGPU khi three ≥ r185, cộng những đá còn thiếu số B–G.

---

## 7. Quyết định stack (agent chính chép vào `decision.md`)

1. **Giữ `WebGLRenderer` của three 0.181**, chưa chuyển WebGPU/TSL: còn thử nghiệm, chậm trên điện thoại, r182 có hồi quy. Xem lại khi three ≥ r185.
2. **Giữ `EffectComposer` của addons** (RenderPass, UnrealBloomPass, một ShaderPass tự viết, OutputPass). Chưa dùng pmndrs `postprocessing`, chỉ cân nhắc khi cần AO hoặc DOF toàn màn. Không trộn hai loại composer.
3. **MSAA nằm trên render target của composer** (`samples` 4 ở Cao, 2 ở Vừa), canvas đặt `antialias: false`. Bậc Thấp bỏ composer, dùng MSAA của canvas.
4. **`NeutralToneMapping`** thay ACES, vì ACES làm lệch màu ruby và sapphire mà game lại dạy nhận màu. Chuyển sang AgX nếu ảnh so sánh cho thấy Neutral gắt ở phần sáng. Ghi kết quả so sánh.
5. **Có dùng `three-mesh-bvh` (MIT)** cùng GLSL port từ drei (MIT, giữ dòng ghi giấy phép), chỉ ở bậc Cao và Vừa, có fallback MeshPhysical, tải lười.
6. **Không dùng HDRI.** Môi trường studio tự dựng bằng `PMREMGenerator.fromScene`, 0 byte. Phương án sau này: Poly Haven `studio_small_09` 1k (CC0), tự host. Hiện chỉ là đề xuất, không tải về.
7. **Texture đều sinh bằng code** (fBm theo `hatGiong`); không dùng ảnh ngoài, không KTX2/Draco.
8. **Không dùng** GTAO/SSAO, BokehPass, OutlinePass, selective bloom hai composer, hay N8AO trên điện thoại. Lấy nét làm bằng sprite bao thể theo độ sâu; viền làm bằng shell mặt sau; bloom tự thành chọn lọc nhờ ngưỡng 1,0.
9. **Dispersion tính theo số B–G có nguồn:** `clamp(12·BG/(n−1), 0, 1)`. Bỏ công thức `(ior − 1,45) × 2,5`. Đá chưa có số thì đặt 0,1 kèm ghi chú "minh hoạ".
10. **Ba bậc chất lượng** Cao / Vừa / Thấp: chọn lúc khởi động, hạ tối đa một lần, khoá vào `ban3d-bac`, có tuỳ chọn tay.
11. **Vẽ theo yêu cầu** thay vòng vẽ liên tục.
12. **Bỏ đèn `loe` tự quay**; điểm loé tính trên CPU theo góc người chơi xoay.
13. **Bố cục:** bỏ cột giá 15rem; giá HTML thành hàng nút dưới sân khấu (giữ cho truy cập); bảng điều khiển đè mép dưới sân khấu; trên điện thoại sổ ghi và nghi vấn là ngăn kéo.
14. **Thị kính khúc xạ kế và lưỡng sắc vẽ bằng SVG/HTML** đè lên canvas, không vẽ trong 3D: rẻ, sắc nét, trình đọc màn hình đọc được.
15. **Một quy ước cầm dụng cụ:** chạm để chọn, chạm lần nữa hoặc Esc để trả về; kéo chỉ dùng cho thao tác liên tục.
16. **Ca tập:** mẫu thạch anh hoặc spinel rời, 4 nghi vấn, không tính điểm. Khoá localStorage `pkd-da-tap` và `pkd-dc-da-dung`; tuỳ chọn ở `pkd-tuy-chon`. Rung mặc định tắt.
17. **Tách `ban-3d.ts` và `ban-tham-dinh.ts` thành module** (`src/game/ban-3d/`, `src/game/ban-ui/`). A1 và A8 dựng khung ở Giai đoạn 0, đóng băng hợp đồng, rồi 9 agent mới làm song song.
18. **Làm việc bằng worktree** theo nhánh `v15/<agent>`. A10 merge và là người duy nhất commit lên `main`.

---

## 8. Những file tôi đã đọc

- `F:\ngoc-gem-wiki\src\game\ban-3d.ts`
- `F:\ngoc-gem-wiki\src\game\ban-tham-dinh.ts`
- `F:\ngoc-gem-wiki\src\game\ban-tham-dinh.css`
- `F:\ngoc-gem-wiki\src\pages\phong-kiem-dinh\ca-kiem-dinh.astro`
- `F:\ngoc-gem-wiki\src\game\ban.ts`
- `F:\ngoc-gem-wiki\docs\phien-ban\v12.md`, `F:\ngoc-gem-wiki\docs\phien-ban\v13.md`
- `F:\ngoc-gem-wiki\decision.md` (đích ghi quyết định; tôi không sửa)

---

ĐẶC TẢ UX: BÀN THẨM ĐỊNH 3D (V15). Tôi chỉ đọc file, không sửa gì.

Đã đọc thêm: src/game/ban-tham-dinh.css (lưới .bt-ban), src/pages/phong-kiem-dinh/ca-kiem-dinh.astro (cấu trúc DOM), docs/phien-ban/v13.md, và grep ban-3d.ts / ban-tham-dinh.ts (VI_TRI_CAMERA, pointerdown, wheel, matchMedia giảm chuyển động).
Phạm vi: không đụng các mục V14 đang làm (kết luận tổng hợp/xử lý, UV dài/ngắn, âm thanh, Esc, từ chối 3D). Chỗ nào chạm tới V14 thì chỉ ghi "điểm nối".

======================================================================
0. NGUYÊN TẮC CHỐT (áp cho mọi mục)
======================================================================
N1. Viên đá luôn là thứ sáng nhất, bão hoà nhất. Bàn, dụng cụ và UI phải trầm xuống. Phép thử cho mọi chi tiết mới: "nó làm đá nổi hơn hay tranh chỗ?"
N2. Chỉ một quy ước cầm/đặt dụng cụ: CHẠM/BẤM để chọn, chạm lần nữa (hoặc nút "Trả về giá", hoặc Esc của V14) để trả về. KÉO chỉ dùng cho thao tác liên tục: xoay đá, kéo sợi chỉ, vặn núm, nghiêng. Không có kéo-thả dụng cụ.
N3. Đo xong thì ghi lại bằng chữ và số. Màu không bao giờ là kênh duy nhất; phép thử là "tắt màu vẫn giải được".
N4. Phản hồi có chọn lọc. Mỗi phép đo có một khoảnh khắc khép lại nhỏ (100–200 ms). Chỉ dấu kết luận là hiệu ứng rõ. Cấm rung màn hình, nháy đỏ, confetti, glow.
N5. Giảm chuyển động (prefers-reduced-motion): máy quay cắt cảnh kèm mờ dần 150 ms; không tự xoay; không vòng lặp lấp lánh. Thao tác người chơi tự tay làm (kéo, véo, vặn) giữ nguyên.
N6. Chữ tiếng Việt có dấu đủ, không IN HOA, không đậm 700, số dùng tabular-nums, không "A · B · C", không "→".

======================================================================
1. BỐ CỤC
======================================================================
Hiện trạng: lưới 'phieu' / 'san gia' / 'bang bang' cộng cột .bt-ben (sổ ghi và nghi vấn). Cột này rơi xuống dưới cả bàn khi màn hẹp hơn 64rem. Hậu quả: núm điều khiển nằm dưới sân khấu, sổ ghi nằm ngoài màn hình, vừa kéo núm vừa nhìn đá là không làm được.

Mục tiêu: mắt luôn ở sân khấu. Núm điều khiển ở mép sân khấu. Kết quả đo hiện ngay trên sân khấu, rồi mới vào sổ.

1A. DESKTOP (≥ 64rem): ba vùng cố định kiểu Papers, Please
┌───────────────────────── phiếu mẫu (1 dòng gọn, mở rộng được) ─────────────────────────┐
│ ┌───────────────────────────── SÂN KHẤU 16:10 ─────────────────────┐ ┌── BÊN PHẢI ──────┐ │
│ │ [chip "Còn 4/6 nghi vấn"]                     [Chất lượng hình ▾]│ │ Nghi vấn (1–6)   │ │
│ │                                                                   │ │  - gạch ngang    │ │
│ │                (cảnh 3D: giá dụng cụ nằm TRONG cảnh,              │ │    kèm lý do     │ │
│ │                 ở mép sau bàn)                                    │ │                  │ │
│ │                                                                   │ │ Sổ ghi (cuộn,    │ │
│ │ [dòng ghi nổi: "Chiết suất 1,544–1,553. Gạch 2"]                  │ │  mới nhất trên)  │ │
│ │ ┌────────── BẢNG ĐIỀU KHIỂN đè mép dưới, nền tối mờ ──────────┐  │ │                  │ │
│ │ │ tên dụng cụ · gợi ý 1 dòng · núm/thanh trượt · [Trả về giá]  │  │ │ [Kết luận]       │ │
│ │ └──────────────────────────────────────────────────────────────┘  │ └──────────────────┘ │
│ └───────────────────────────────────────────────────────────────────┘                      │
│ Giá dụng cụ HTML: một hàng nút nhỏ ngay dưới sân khấu (cho bàn phím, trình đọc màn hình)    │
└─────────────────────────────────────────────────────────────────────────────────────────────┘
- Bỏ cột .bt-gia 15rem cạnh sân khấu: nó lặp lại đúng những vật đã bày trong cảnh. Sân khấu rộng thêm khoảng 15rem.
- Giá HTML vẫn giữ (yêu cầu truy cập), nhưng đổi thành hàng nút gọn, dính ngay dưới sân khấu.
- Bảng điều khiển (.bt-bang) chuyển thành lớp phủ ở mép dưới sân khấu, cao tối đa 30% sân khấu, nền rgba(18,14,11,.82). Chỉ hiện khi đang cầm một dụng cụ.
- Cột phải dính (position: sticky; top: 1rem), cao tối đa 100dvh − 2rem, sổ ghi cuộn bên trong.

1B. ĐIỆN THOẠI DỌC (< 48rem): sân khấu trên, công cụ trong tầm ngón cái
┌──────────── phiếu mẫu thu gọn: "Mẫu 2/5 · đá rời, tròn" [i] ─┐   (dòng này được dùng dấu "·" vì là siêu dữ liệu ngắn; nếu soát kỹ thì đổi thành hai chip)
│ SÂN KHẤU: 56dvh, sticky top 0                                  │
│  [chip Còn 4/6]                                     [⋯ tuỳ chọn]│
│  dòng ghi nổi                                                   │
├──────────── BẢNG ĐIỀU KHIỂN (chỉ khi cầm dụng cụ) ─────────────┤
│  núm/thanh trượt cao ≥ 44px, chữ gợi ý 1 dòng                   │
├──────────── THANH DỤNG CỤ cuộn ngang, có biểu tượng + tên ─────┤
│  [Kính lúp][Khúc xạ kế][Phân cực][Lưỡng sắc][Chất lỏng][UV]     │
├──────────── ĐÁY DÍNH: [Sổ ghi (3) ▴]          [Kết luận] ──────┤
└──────────────────── + env(safe-area-inset-bottom) ─────────────┘
- Sổ ghi và nghi vấn gộp thành một NGĂN KÉO trượt lên (bottom sheet). Có 3 nấc: đóng / nửa (40dvh) / đầy (85dvh), kéo tay nắm hoặc bấm. Tab trong ngăn: "Nghi vấn" và "Sổ ghi". overscroll-behavior: contain.
- Mở ngăn kéo thì sân khấu không bị che hết: ở nấc nửa vẫn thấy được 16dvh sân khấu.
- Nút Kết luận luôn ở đáy. Chưa đủ căn cứ thì nút vẫn bật (kết luận là quyền của người chơi), nhưng có chú thích nhỏ "Còn 3 nghi vấn".
- Điện thoại xoay ngang (pointer: coarse, cao < 30rem): sân khấu bên trái chiếm 62vw cao 100dvh, bên phải là bảng điều khiển + thanh dụng cụ dọc + ngăn sổ.

1C. TABLET (48–64rem): giống desktop nhưng cột phải biến thành ngăn kéo bên phải (mở bằng nút "Sổ ghi"). Mặc định ngăn mở nếu rộng ≥ 56rem.

======================================================================
2. TƯƠNG TÁC TRỰC TIẾP TRÊN CẢNH
======================================================================
2A. Chọn dụng cụ ngay trong cảnh (raycaster)
- Mỗi dụng cụ có một nhóm Object3D tên "dc:<id>" kèm một hitbox vô hình (hộp to hơn mô hình khoảng 30%, để chạm dễ trên điện thoại).
- Rê chuột (pointer: fine): dụng cụ nhấc lên 2–4 mm (khoảng 0,03 đơn vị) trong 150 ms ease-out. Viền mảnh theo đúng hình dụng cụ (vẽ lại mesh ở mặt sau, phóng 1,02, màu #e8dcc2, opacity .6; KHÔNG dùng OutlinePass vì tốn thêm một lượt vẽ). Con trỏ đổi thành pointer. Nhãn tên tiếng Việt (HTML, chiếu toạ độ 3D lên màn hình) hiện cạnh vật.
- Bấm vào: dụng cụ tiến vào giữa bàn, như khi bấm nút giá. Đang cầm dụng cụ khác thì dụng cụ đó tự về chỗ trước.
- Cảm ứng: không có rê chuột, nên ở góc nhìn toàn bàn mọi dụng cụ luôn có nhãn nhỏ cố định (chữ 12px, nền tối mờ). Chạm xuống thì phản hồi ngay: nhấc 2 mm và viền dày.
- Đồng bộ hai chiều: rê chuột hoặc focus nút giá HTML thì dụng cụ 3D tương ứng cũng nổi viền, và ngược lại.
- Dụng cụ bị chặn bởi hình thức mẫu (đã có từ V12): ở toàn bàn thì làm xám (bão hoà −50%). Bấm vào thì không di chuyển; dòng ghi nổi giải thích lý do, lấy từ chữ từ chối của V14 (điểm nối).

2B. Xoay và nghiêng đá
- Ở chế độ nghỉ và chế độ kính lúp:
  - Một ngón hoặc chuột trái kéo ngang: xoay đá quanh trục đứng, 1:1, không easing khi đang kéo; thả tay thì có quán tính tắt dần 300 ms (tắt quán tính khi giảm chuyển động).
  - Kéo dọc: nghiêng ±25° để xem vương miện và đáy (audit A7).
- Máy quay không orbit tự do. Chỉ cho máy quay lệch ±40° ngang, ±15° dọc quanh điểm đặt sẵn, và tự về sau 4 giây không thao tác (giảm chuyển động: không tự về).
- Nút "Về toàn bàn" (phím Home) luôn có ở góc sân khấu.

2C. Véo (pinch) và lăn chuột
- Kính lúp: véo hai ngón = phóng (1–2,5×). Hai ngón xoay vặn = lấy nét (ngoài thanh trượt). Trên desktop: lăn chuột = lấy nét như hiện tại, Ctrl/Shift + lăn = phóng.
- Ngoài kính lúp: véo = phóng nhẹ (0,85–1,25×) quanh điểm đặt sẵn.
- Không dùng kéo ngang bằng hai ngón (tránh nhầm với cuộn).
- touch-action: none chỉ gắn trên canvas khi khu chơi đang mở. Phần trang còn lại giữ touch-action: manipulation. Lúc kéo thì đặt user-select: none.

2D. Thao tác ngay trên dụng cụ (thay cho thanh trượt khi có thể; thanh trượt vẫn giữ làm lối thay thế và cho trình đọc màn hình)
- Khúc xạ kế: khung thị kính tròn đè lên sân khấu (mục 3). Kéo dọc trong khung để dời sợi chỉ đọc số. Bấm nút đèn đổi giữa ánh sáng trắng và natri 589 nm: ánh sáng trắng cho vạch bóng nhoè cầu vồng, natri cho vạch sắc nét. Đây là khoảnh khắc "thật" (theo báo cáo dụng cụ).
- Kính phân cực: kéo vòng quanh đá để xoay đĩa đặt mẫu. Có núm riêng "Xoay kính trên 90°" để thử lưỡng chiết bất thường (ADR) nếu dữ liệu có.
- Kính lưỡng sắc: kéo ngang để xoay ống kính 0–180°; hai ô màu nằm trong khung tròn trên sân khấu.
- Chất lỏng nặng: bấm vào cốc để thả đá. Tốc độ chìm hoặc nổi theo độ chênh tỷ trọng, gợn sóng mặt thoáng (audit B16). Giảm chuyển động: đá đặt thẳng về vị trí cuối, mờ dần.
- Đèn UV: bấm vào công tắc trên thân đèn (công tắc dài/ngắn là phần của V14, điểm nối).
- Mọi thao tác kéo đều có thể bỏ giữa chừng: Esc (V14) đưa về giá trị trước khi kéo.
- Ghi vào sổ khi buông tay, như hiện tại, nhưng luật này phải hiện ra cho người chơi thấy: lúc đang kéo, dòng ghi nổi hiện chữ mờ "Buông tay để ghi" cùng giá trị đang đọc.

======================================================================
3. "NHÌN QUA THỊ KÍNH": đưa phép đo vào sân khấu
======================================================================
Hiện nay thang khúc xạ kế và hai ô lưỡng sắc là HTML trong bảng điều khiển, nằm ngoài cảnh (audit A3).
- Một khung tròn chung "thị kính", đặt chính giữa sân khấu, đường kính 72% cạnh ngắn của sân khấu, viền đen mềm (dùng lại .bt-kinh).
  - Kính lúp: cảnh 3D phóng to (như hiện tại).
  - Khúc xạ kế: nửa trên tối, nửa dưới sáng ngả xanh vàng, thang 1,30–1,81, vạch mờ của dung dịch ở 1,79–1,81. Đá lưỡng chiết cho hai vạch bóng dịch khi xoay đá. Vẽ bằng HTML/SVG đè lên canvas (rẻ, sắc nét, đọc được bằng trình đọc màn hình).
  - Kính lưỡng sắc: hai ô chữ nhật đứng sát nhau, viền tối. Kèm chữ màu cạnh mỗi ô ("lục vàng", "lục lam") khi bật "Nhãn màu" hoặc khi ô đã đổi màu rõ.
  - Kính phân cực: chế độ nhìn thẳng từ trên xuống (đổi điểm đặt máy quay, audit B17) cộng khung tròn. Cường độ sáng tối theo góc xoay. Đồng hồ góc nhỏ ghi số lần sáng tối đã thấy, ví dụ "Sáng tối 2/4".
- Chuyển vào thị kính: khung tròn mở từ đường kính 0 tới đủ, 250 ms, đồng thời máy quay đi vào. Giảm chuyển động: chỉ mờ dần 150 ms.
- Có nút "Rời mắt khỏi thị kính" để xem lại cả dụng cụ, vì người học cần thấy máy hoạt động ra sao.

======================================================================
4. PHẢN HỒI
======================================================================
4A. Dòng ghi nổi trên sân khấu (audit A2)
- Mỗi lần sổ có dòng mới thì hiện một dải chữ ở mép trên bảng điều khiển, dạng: "Khúc xạ kế: 1,762–1,770. Gạch 2: spinel, thuỷ tinh."
- Dải đứng yên cho đến lần ghi tiếp theo, hoặc khi đổi dụng cụ. Không tự biến mất theo hẹn giờ (art bible §8.8).
- Cùng lúc đó, chip "Còn N/6 nghi vấn" đổi số: số cũ gạch ngang mờ dần trong 200 ms rồi hiện số mới. Ngăn sổ đóng thì nút "Sổ ghi (n)" tăng số đếm.
- aria-live="polite" đọc đúng câu đó một lần, không đọc theo từng khung hình.

4B. Bốn khoảnh khắc khép lại (mỗi cái chỉ 100–200 ms, không nảy lò xo)
1. Đá chạm lăng kính hoặc đế: đá hạ 1 mm rồi đứng yên, giọt dung dịch loang nhẹ.
2. Kính phân cực "bắt chéo": cường độ sáng giảm theo góc, và ở các góc tắt 0/90/180/270° có một vạch khắc nhỏ trên vòng xoay.
3. Bật UV: đèn bàn tắt trong 120 ms, cả cảnh tối gần đen, sau đó đá phát quang. Quầng tím của đèn không được sáng hơn phần đá phát quang. Âm "click" thuộc V14.
4. Dấu kết luận: giữ như V13 (110 ms, không nảy). Kết luận sai thì hiện vết mực nhỏ cộng phiếu đối chiếu "Khách khai / Kết quả đo / Đáp án", chỉ ra phép đo nào lẽ ra đã bác được nghi vấn. Cảnh tối đi 10% trong 1,5 giây.
- navigator.vibrate(8) khi khoảnh khắc 1 và 3 xảy ra: chỉ trên Android, tắt được trong Tuỳ chọn, mặc định tắt (đi cùng nút âm thanh của V14).

4C. Lấp lánh gắn với tay người chơi
- Bỏ đèn "loe" tự quay vòng 1,4 giây. Chỗ loé tính theo góc xoay mà người chơi kéo (điểm loé tính trên CPU, theo báo cáo da-quy-render §3).
- Chỉ cho loé ở viền giác, không bao giờ ở giữa mặt giác. Độ chênh lớp cảm giác ≤ 12 điểm V.

4D. Phân biệt trạng thái dụng cụ
- Nút giá và nhãn 3D có ba trạng thái: chưa dùng; đã dùng (dấu tích nhỏ cộng số đo tóm tắt, ví dụ "1,54"); bị chặn (xám, có dòng lý do).
- Gợi ý ngầm cho thứ tự đo: dụng cụ chưa dùng mà có thể gạch thêm nghi vấn thì KHÔNG được làm nổi bật (để thứ tự đo vẫn là kỹ năng). Chỉ chế độ "Tập" ở ca đầu mới có gợi ý này.

======================================================================
5. ONBOARDING CA ĐẦU ("ca tập" trá hình)
======================================================================
- Ca 1 của ca trực đầu tiên (chưa có khoá localStorage `pkd-da-tap`): chọn mẫu dễ. Đề xuất thạch anh hoặc spinel rời, 4 nghi vấn, giải được bằng khúc xạ kế cộng kính phân cực.
- Không có hộp chữ mở đầu. Trình tự gợi ý theo ngữ cảnh, mỗi bước một dòng gắn cạnh đúng vật, bước sau chỉ hiện khi bước trước đã làm đúng một lần:
  1. (Sau khi phiếu mẫu hiện xong và lời khách đã đọc xong, không chồng lên nhau) Mũi chỉ nhẹ quanh khúc xạ kế: "Chạm vào khúc xạ kế để đưa nó vào giữa bàn."
  2. Trong thị kính: "Kéo lên xuống để đặt sợi chỉ lên mép vạch bóng." Kèm bàn tay động minh hoạ một lần (giảm chuyển động: hình tĩnh có mũi tên lên xuống). Màn cảm ứng thì đổi chữ: "Kéo ngón tay"; chuột: "Kéo chuột". Chữ chọn theo pointer: coarse.
  3. Khi buông tay: "Buông tay là đã ghi vào sổ. Nghi vấn không khớp bị gạch." Đồng thời chip "Còn N/4" nhấp nháy viền một lần.
  4. "Thử kính phân cực: xoay đá một vòng, đếm số lần sáng tối."
  5. Còn một nghi vấn: "Đủ căn cứ. Bấm Kết luận."
- Lần đầu cầm mỗi dụng cụ khác ở các ca sau: một dòng gợi ý "cách cầm" lấy từ thaoTac. Dòng này tắt sau lần dùng đúng đầu tiên, khoá theo từng dụng cụ trong localStorage `pkd-dc-da-dung`.
- Luôn có nút "Bỏ qua hướng dẫn" ở góc sân khấu. Trong Tuỳ chọn có "Xem lại hướng dẫn".
- Mẫu tập không tính điểm, phiếu ghi "Mẫu tập".

======================================================================
6. CHUYỂN CẢNH VÀ MÁY QUAY
======================================================================
- Máy quay chỉ đi giữa các điểm đặt sẵn (VI_TRI_CAMERA): toàn bàn, mỗi dụng cụ, thị kính.
  - Đi 450 ms, ease-out cubic, đi theo cung tròn quanh tâm đá, không đi thẳng.
  - Không rung, không nhấp nhô, không nhoè chuyển động.
- Dụng cụ tiến vào giữa: nhấc lên theo vòng cung (cao khoảng 0,15) rồi hạ xuống, 400 ms, không xuyên qua đá (audit B18). Dụng cụ cũ về chỗ cùng lúc theo cung thấp hơn.
- Chuyển mẫu trong ca: mẫu cũ lùi vào khay, phiếu lật, mẫu mới đặt lên đế. Tổng 700 ms.
- Giảm chuyển động: mọi chuyển cảnh trên đổi thành cắt cảnh kèm mờ dần 150 ms. Dụng cụ xuất hiện ngay tại vị trí đích.
- Ngắt được giữa chừng: chọn dụng cụ khác khi đang bay thì đổi đích ngay từ vị trí hiện tại, không chờ xong.
- Tab ẩn hoặc sân khấu ra khỏi màn hình thì dừng vẽ (giữ như hiện có). Thêm "vẽ theo yêu cầu" (báo cáo hiệu năng §4): đứng yên thì không vẽ, nhờ đó máy yếu không nóng.

======================================================================
7. TRUY CẬP
======================================================================
- Canvas có role="img" và aria-label động, mô tả đang xem gì, ví dụ: "Bàn thẩm định. Đang dùng khúc xạ kế, đá úp trên lăng kính."
- Mọi thao tác trên cảnh đều có lối HTML song song:
  - Dụng cụ: các <button> trong giá, phím tắt A–F (sửa luôn lỗi audit A5: nhãn A–F hiện có nhưng không gắn phím).
  - Núm: <input type=range> có aria-valuetext ("Lấy nét 62, gần đúng nét"; "Sợi chỉ ở 1,544").
  - Xoay đá: phím mũi tên trái/phải 15° mỗi lần, lên/xuống để nghiêng, PageUp/PageDown để phóng.
- Phím: Tab qua dụng cụ; Enter để chọn hoặc ghi; 1–6 chọn nghi vấn (đã có); Home về toàn bàn; ? mở bảng phím tắt; Esc thuộc V14.
- Focus luôn thấy được (:focus-visible viền 2px, không glow). Khi một dụng cụ được chọn bằng chuột trong cảnh, focus chuyển sang nút tương ứng trong bảng điều khiển.
- Màu không đứng một mình: UV ghi "phát quang đỏ vừa"; lưỡng sắc ghi tên hai màu; phân cực ghi "sáng tối 4 lần mỗi vòng" hoặc "tối suốt vòng".
- Vùng chạm ≥ 44 px. Ngăn kéo có focus trap khi ở nấc đầy. Hộp thoại dùng <dialog>.
- Tuỳ chọn (nút "⋯" ở góc sân khấu; nút có aria-label "Tuỳ chọn"):
  - Chất lượng hình: Tự động / Cao / Vừa / Tiết kiệm (theo báo cáo hiệu năng).
  - Nhãn màu bằng chữ: bật/tắt.
  - Rung: bật/tắt.
  - Âm thanh: V14.
  - Xem lại hướng dẫn.
- Thiếu WebGL hoặc máy quá yếu: phần dự phòng/từ chối 3D là của V14 (điểm nối). Đặc tả này yêu cầu dự phòng đó vẫn giữ cùng bố cục (thị kính HTML, sổ, nghi vấn) để người chơi không phải học lại.

======================================================================
8. ƯU TIÊN THEO TÁC ĐỘNG / CHI PHÍ
======================================================================
Bậc 1: tác động cao, chi phí thấp (làm trước; chủ yếu CSS/HTML và vài chục dòng TS)
 1. Bảng điều khiển đè mép dưới sân khấu; sân khấu dính trên điện thoại; bỏ cột giá 15rem. [ban-tham-dinh.css, .astro]
 2. Dòng ghi nổi trên sân khấu cộng chip "Còn N/6", nối với ghi() hiện có. [ban-tham-dinh.ts]
 3. Ngăn kéo sổ ghi và nghi vấn trên điện thoại, nút Kết luận dính đáy, safe-area. [css/astro]
 4. Gắn phím A–F cho dụng cụ; mũi tên xoay đá; Home; aria-valuetext cho núm. [ts]
 5. Chữ gợi ý theo pointer: coarse; "Buông tay để ghi" lúc đang kéo. [ts]
 6. Vẽ theo yêu cầu (lợi cả pin lẫn độ mượt), dụng cụ bay theo cung, bỏ new Vector3 mỗi khung. [ban-3d.ts]
 7. Bỏ đèn loé tự quay, chỗ loé theo góc người chơi kéo. [ban-3d.ts]

Bậc 2: tác động cao, chi phí vừa
 8. Raycaster: rê chuột/chạm dụng cụ trong cảnh, hitbox, nhấc lên, viền mặt sau, nhãn chiếu toạ độ, đồng bộ với nút giá.
 9. Khung "thị kính" chung: khúc xạ kế (kèm công tắc ánh sáng trắng/natri), lưỡng sắc, phân cực nhìn từ trên với đồng hồ "Sáng tối n/4".
10. Onboarding ca tập: 5 bước gợi ý theo ngữ cảnh cộng khoá localStorage, có Bỏ qua.
11. Nghiêng đá ±25°, máy quay lệch ±40°/±15° rồi tự về; véo để phóng hoặc lấy nét.
12. Bốn khoảnh khắc khép lại (đá chạm, bắt chéo, UV tắt đèn bàn, dấu); phiếu đối chiếu khi sai.

Bậc 3: hoàn thiện, chi phí cao hơn hoặc phụ thuộc phần render
13. Chất lỏng nặng có gợn sóng và tốc độ chìm theo độ chênh tỷ trọng.
14. Tuỳ chọn Chất lượng hình gắn với bộ đo FPS (báo cáo hiệu năng §3–4).
15. Rung trên Android (tắt mặc định).
16. Bố cục điện thoại xoay ngang.

Phần "thật và đẹp" của render (dispersion theo số B–G, môi trường studio tương phản cao, MSAA cho composer, AgX hoặc Neutral, vật liệu gỗ/da/kim loại sinh bằng code, shader BVH) thuộc đặc tả của trưởng render. Riêng hai mục ảnh hưởng UX nên làm cùng Bậc 1:
- Sửa MSAA của composer: cạnh giác đang răng cưa, làm hỏng cảm giác "thật".
- Bù attenuationDistance theo tiLeDich (audit B9), để màu đá không nhảy khi đổi dụng cụ. Nếu không, người học bị nhầm màu.

======================================================================
9. TIÊU CHÍ NGHIỆM THU UX
======================================================================
- Điện thoại 390×844: vừa kéo sợi chỉ khúc xạ kế vừa thấy thang số, không phải cuộn trang. Thấy kết quả gạch nghi vấn mà không phải mở sổ.
- Làm trọn một ca chỉ bằng bàn phím. Làm trọn một ca với trình đọc màn hình: mỗi phép đo được đọc đúng một câu.
- Bật giảm chuyển động: không có chuyển động nào không do người chơi gây ra (không tự xoay, không loé tự chạy, máy quay cắt cảnh).
- Ảnh xám (bỏ hết màu) vẫn giải được ca.
- Chụp khung hình khi mọi dụng cụ đều tắt: đá là điểm sáng nhất, không có điểm nào vượt ngưỡng lớp cảm giác.
- Android tầm trung: khung ≤ 22 ms khi đang thao tác, 0 khung vẽ khi đứng yên.

File liên quan (chỉ đọc):
- F:\ngoc-gem-wiki\src\game\ban-tham-dinh.css (dòng 8–14 lưới .bt-ban, 61–62 .bt-gia, 76 .bt-bang, 114 .bt-ben)
- F:\ngoc-gem-wiki\src\pages\phong-kiem-dinh\ca-kiem-dinh.astro (dòng 32–54 cấu trúc khu chơi)
- F:\ngoc-gem-wiki\src\game\ban-tham-dinh.ts (538 pointerdown, 559 wheel, 52 giam())
- F:\ngoc-gem-wiki\src\game\ban-3d.ts (24 VI_TRI_CAMERA, 141 matchMedia giảm chuyển động, 612 chọn điểm đặt máy quay)
- F:\ngoc-gem-wiki\docs\phien-ban\v13.md

Khi áp dụng, các quyết định mở (mẫu ca tập là gì, khoá localStorage đặt tên ra sao, bỏ cột giá) cần ghi vào F:\ngoc-gem-wiki\decision.md theo skill tu-quyet-dinh.

---

# Đặc tả hình ảnh: bàn thẩm định "thật và đẹp" (Giám đốc mỹ thuật, phiên bản dự kiến V15)

Tôi chỉ đọc file, không sửa gì. Đã đối chiếu với code: `package.json` có `three ^0.181.0`. Trong `src/game/ban-3d.ts`: `VI_TRI_CAMERA` ở dòng 23–31, ACES ở dòng 145, nền `#120e0b` ở dòng 154, camera fov 34 ở dòng 159, bloom 0.25/0.45/0.82 ở dòng 407, có `giacBrilliant`/`giacBac`, và hình thô dựng từ Icosahedron. Máy này không có npm nên tôi chưa kiểm được phiên bản gói trên registry. Số phiên bản ghi dưới đây lấy từ các báo cáo, phải kiểm lại lúc cài.

V14 đang sửa đúng những file này (`ban-3d.ts`, `ban-tham-dinh.ts/.css`). Vì vậy mọi việc dưới đây chỉ bắt đầu **sau khi V14 merge**.

---

## 0. Ba nguyên tắc chung

1. **Viên đá là thứ duy nhất được rực.** Bàn, dụng cụ và giao diện đều để trầm.
   - Phần trang trí có độ bão hoà ≤ 30 (HSV), mặt giác sáng nhất của đá ≥ 55, hai bên chênh nhau ≥ 25.
   - Hue lạnh (lục, lam, tím) ở phần trang trí chiếm ≤ 5% khung hình.
   - Gặp chi tiết mới thì tự hỏi: "nó làm đá nổi lên hay giành chỗ của đá?" Không chắc thì chọn bản trầm hơn.
2. **Đúng ngọc học trước, đẹp sau.** Lửa, màu, phát quang, đa sắc và ánh sao đều tính từ dữ liệu của loài (có nguồn), không vẽ riêng shader cho từng loài.
   - Thông tin chẩn đoán luôn kèm chữ, không bao giờ chỉ dựa vào màu.
   - Ở bậc chất lượng nào cũng không được bỏ mất dữ liệu học: màu UV, đa sắc, nhịp sáng tối dưới kính phân cực.
3. **Ánh sáng chia hai lớp.**
   - Lớp chẩn đoán (UV, khúc xạ kế, kính lúp) chỉ bật khi người chơi chủ động; chuyển trong ≤ 250 ms rồi đứng yên; chênh ≥ 40 điểm V.
   - Lớp cảm giác (điểm loé, bụi trong chóp đèn) chênh ≤ 12 điểm V, chỉ nằm ở viền giác, không bao giờ ở giữa mặt giác.
   - Kiểm tra "rò rỉ": chụp một khung khi mọi dụng cụ đều tắt; không điểm nào được vượt ngưỡng lớp cảm giác.

Màu: lấy **vai trò và tỷ lệ** từ art bible (gỗ óc chó ấm, đúng một màu báo "sai", đúng một màu cho UV), nhưng chữ và giao diện theo token CLAUDE.md (`--muc`, `--lien-ket`, Literata + Be Vietnam Pro, không IN HOA, không đậm 700). Dấu kết luận viết chữ thường.

---

## 1. Stack đã chọn

| Hạng mục | Chọn | Giấy phép | Ghi chú |
|---|---|---|---|
| Renderer | `WebGLRenderer` của three 0.181, **giữ nguyên** | MIT | Chưa chuyển WebGPU/TSL: còn thử nghiệm, chậm trên mobile, r182 bị hồi quy. Xem lại khi three ≥ r185 |
| Hậu kỳ | **Giữ addons** `EffectComposer` (RenderPass, UnrealBloomPass, một ShaderPass tự viết, OutputPass) | MIT | Có thể đổi sang pmndrs `postprocessing` 6.x (peer three ≥0.168 <0.188) ở bản sau, chỉ khi cần thêm AO hoặc DOF toàn màn. Không trộn hai loại composer |
| Khúc xạ nhiều lần nảy cho đá giác | `three-mesh-bvh` (dòng 0.9.x/0.10.x, khoảng 28 kB gzip) + GLSL của `MeshRefractionMaterial` chép từ pmndrs/drei, giữ nguyên dòng ghi giấy phép MIT, không cần React | MIT | Tải lười cùng chunk three. Đối chiếu tên include GLSL (`BVHShaderGLSL`) theo đúng bản cài |
| Môi trường | **Studio tự dựng** qua `PMREMGenerator.fromScene` | 0 byte | Không dùng HDRI ở bản này. Nếu sau này muốn "phòng thật": Poly Haven `studio_small_09` 1k .exr (khoảng 1,3 MB, CC0), tự host trong `public/`, tải lười. Chỉ là đề xuất, không tải về |
| Vật liệu bàn và dụng cụ | Texture sinh trên canvas (fBm có seed `hatGiong` → height → normal Sobel → roughness), `MeshPhysicalMaterial` cho các mặt chính | 0 byte | Không dùng ảnh ngoài, không gọi CDN |
| Hình học | `RoundedBoxGeometry` (addons, segments 2–3), `LatheGeometry`, `ExtrudeGeometry` có bevel | MIT | Bỏ hết cạnh sắc của Box/Cylinder |
| Tone mapping | **`NeutralToneMapping`** (Khronos PBR Neutral), exposure khoảng 1.0 | — | ACES làm ruby ngả cam, sapphire ngả tím. Game dạy nhận màu nên cần màu trung thực. Trước khi chốt, chụp so ruby, emerald, tanzanite dưới Neutral và AgX; nếu Neutral cho phần sáng gắt hơn thì dùng AgX |
| Chữ trong cảnh (nhãn cốc, thang đo, khắc "10x") | CanvasTexture vẽ ở 2× bằng font tự host (Be Vietnam Pro / Literata), chờ `document.fonts.ready` rồi mới vẽ | — | Thay `system-ui` |
| Không dùng | GTAO/SSAO, BokehPass, selective bloom hai composer, KTX2/Draco, N8AO trên điện thoại | | Đắt, hoặc không cần vì hình học đều sinh bằng code |

---

## 2. Vật liệu đá theo kiểu cắt

**Sửa ngay cho mọi kiểu: dispersion lấy theo số liệu.**
- Công thức: `dispersion = clamp(12 · BG / (n − 1), 0, 1)`. Nguồn: Khronos KHR_materials_dispersion, giá trị = 20/Abbe.
- Kết quả: kim cương khoảng 0,37; corundum 0,28; thạch anh 0,29; zircon 0,5; demantoid 0,77.
- Số B–G (độ tán sắc từ vạch B đến vạch G) lấy từ bảng có nguồn của bài đá. Đá chưa có số B–G thì đặt 0,1, ghi chú "minh hoạ".
- Bỏ công thức cũ `(ior − 1,45) × 2,5`, vì nó cho kim cương khoảng 2,4.
- Bù màu theo tỉ lệ: `attenuationDistance = gốc × tiLeDich`, để độ bão hoà không đổi khi đá phóng to hay thu nhỏ giữa các dụng cụ.

**2a. Giác brilliant và giác bậc (đá trong):**
- Bậc Cao và Vừa: dùng shader dò tia trên BVH. Uniform: `bounces` = 3 trên máy bàn, 2 trên điện thoại; `ior` theo loài; `fresnel 1`; `aberrationStrength = dispersion × 0,02`; `color` = màu loài. Thêm hệ số hấp thụ Beer–Lambert theo quãng đường tia đi trong đá, để đá to thì màu sâu hơn.
- Hai kiểu cắt cho hai cảm giác khác nhau:
  - Brilliant: mảng sáng tối kiểu "mosaic" cùng lửa li ti.
  - Bậc (emerald cut): mảng sáng tối lớn hình bậc thang, kiểu "hall of mirrors". Lửa ít hơn hẳn. Điều này có thật và nên giữ để dạy.
- Fallback về `MeshPhysicalMaterial` (transmission, ior, dispersion đã sửa) khi: không có WebGL2, ở bậc Thấp, đang dùng kính phân cực hay đèn UV, hoặc FPS < 40 trong 2 giây đầu.
- **Điểm loé tính trên CPU:**
  - Mỗi khung duyệt khoảng 60 pháp tuyến giác. Mặt nào có `reflect(view, n)` lệch hướng softbox không quá 4° thì đặt một sprite additive nhỏ (16 px, màu trắng ấm, `emissiveIntensity` > 1 để bloom bắt được).
  - Điểm loé chỉ đặt ở cạnh hoặc đỉnh giác.
  - Bỏ đèn `loe` tự quay 1,4 s: điểm loé phải sinh ra từ góc người chơi xoay.
- Bao thể:
  - Bật lại `depthTest`, chỉ bỏ kiểm độ sâu với mặt của chính viên đá (dùng stencil, hoặc vẽ sau đá với depthFunc riêng).
  - Kim bao thể bán kính tối thiểu 1,5 px màn hình để khỏi nhấp nháy.
  - Mỗi bao thể có một độ sâu `z` riêng, dùng cho cơ chế lấy nét (mục 4.1).

**2b. Cabochon đục hoặc mờ** (ngọc bích, ruby/sapphire cabochon, ngọc lam):
- Thông số: `roughness` 0,35–0,5, `transmission` 0,2–0,5 (bằng 0 nếu đá đục hẳn), `thickness` lớn, `attenuationDistance` ngắn, `clearcoat 1`, `clearcoatRoughness 0.03`.
- Giả tán xạ dưới bề mặt bằng wrap lighting `max(0,(N·L+w)/(1+w))` pha màu loài, w khoảng 0,4, viết qua `onBeforeCompile`.
- Hiệu ứng quang học, mỗi cái thêm 10–20 dòng GLSL, chỉ bật khi dữ liệu loài có hiệu ứng đó:
  - **Mắt mèo**: một dải Kajiya-Kay `exp(-k·(H·T)²)`, T vuông góc với hướng sợi bao thể.
  - **Sao 6 cánh**: 3 dải lệch nhau 0°/60°/120°; sao 4 cánh dùng 2 dải lệch 90°. Nguồn: Yokoi et al. 1986.
  - **Opal**: `iridescence 1` + `iridescenceThicknessMap` là Voronoi vẽ trên canvas. Bản đẹp hơn là mỗi ô một hướng lưới, màu tính theo `H·hướng`.
  - **Đá mặt trăng**: `sheen 0.8`, `sheenColor #a9c8ff`, `sheenRoughness 0.5`, `transmission` khoảng 0,3.
  - Hiệu ứng chạy theo đèn và góc kéo, không tự trôi.

**2c. Khối thô:**
- Icosahedron biến dạng như hiện tại, thêm normal map nhiễu tần số cao (mặt vỡ, vỏ phong hoá), `roughness` 0,6–0,8, `transmission` thấp.
- Nếu `catKhaiRo` thì có vài mặt phẳng sáng như gương.

**2d. Đá trên nhẫn:**
- Vật liệu như 2a hoặc 2b.
- Ổ và chấu dùng vàng (mục 5.8), chấu che bớt girdle.
- Phần đáy đá bị ổ che nên lượng sáng trả về ít hơn, đúng như thật. Không bù sáng.

---

## 3. Ánh sáng, môi trường, hậu kỳ

**3.1 Môi trường studio tự dựng** (`fromScene` một lần, sau đó gọi `pmrem.dispose()`):
- Hộp nền gần đen `#0b0a09`.
- Một softbox lớn ấm 2800 K, dạng tấm chữ nhật 3×1,5, đặt trên-trái, cường độ 6.
- Hai dải đèn mảnh trung tính hai bên, cường độ 3, để mặt giác có dải sáng tối xen nhau.
- Một tấm phản quang yếu phía trước, cường độ 0,8.
- Một ô "cửa sổ" lạnh rất nhỏ, cường độ 1,5, chỉ để mặt kính và mặt crôm có điểm bắt sáng. Đây là chỗ hue lạnh duy nhất, nằm dưới mức 5% khung hình.
- `environmentIntensity` 0,9–1,0, cao hơn mức 0,5 hiện tại vì môi trường đã tối hơn.

**3.2 Rig đèn:**
- Đèn bàn: một SpotLight ấm 2700–3000 K chiếu chéo trên-trái, góc 35°, penumbra 0,6, là đèn duy nhất đổ bóng.
- Fill: DirectionalLight trung tính cường độ 0,25.
- Bỏ ba PointLight, vì môi trường đã đảm nhận việc fill.
- Bóng:
  - `shadowMap.autoUpdate = false`, đặt `needsUpdate` khi đổi mẫu hoặc khi dụng cụ đã dừng hẳn.
  - Map 1024 ở bậc Cao, 512 ở bậc Vừa. Dùng `PCFShadowMap` + `radius`, hoặc VSM. Kiểm cảnh báo deprecate của `PCFSoftShadowMap` trong r181.
  - Đá trong suốt không đổ bóng đặc (`castShadow = false`); thay vào đó là một plane gradient tròn pha màu loài, opacity 0,25. Có thể thêm vệt caustic nhỏ hình elip sáng ở bậc Cao.
- **Bóng tiếp xúc nướng sẵn:** mỗi dụng cụ có một plane gradient tròn hoặc chữ nhật vẽ trên canvas 128 px, theo đúng đế của nó, opacity 0,5–0,7. Chi phí gần 0. Cách này sửa lỗi "lơ lửng" và lỗi hở bóng (peter-panning).
- **Rig UV** (art bible §2.3):
  - Đèn bàn tắt, kèm tiếng click của V14.
  - Môi trường giảm còn 0,05; nền lerp về gần đen.
  - Ánh tím của đèn: bão hoà thấp, cường độ ≤ độ sáng của vùng đá phát quang.
  - Đá phát quang qua `emissive` = màu phát quang của loài với `emissiveIntensity` 1,5–2, nên bloom tự bắt. Bậc Thấp không có bloom nhưng vẫn đọc được bằng emissive.
  - Có dòng chữ đi kèm, ví dụ "phát quang đỏ mạnh".

**3.3 Chuỗi hậu kỳ:**
1. Composer nhận `new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 })` (bậc Vừa dùng 2). Đặt `antialias: false` trên canvas. Đây là cách sửa răng cưa giác: hiện MSAA của canvas không có tác dụng vì mọi thứ vẽ vào target không có MSAA.
2. `UnrealBloomPass`: ngưỡng 1,0, strength 0,35, radius 0,4. Ở bậc Vừa render bloom ở nửa độ phân giải. Chỉ những thứ có độ sáng > 1 mới loé: điểm loé giác, đá phát quang, cửa đèn UV. Như vậy bloom tự trở thành chọn lọc mà không cần layers.
3. Một `ShaderPass "hoanThien"` tự viết, gộp ba thứ:
   - Vignette: độ tối 0,25, bán kính 0,8.
   - Grain: biên độ 0,015, tĩnh hoặc đổi 12 fps. Đứng yên khi `prefers-reduced-motion`.
   - Dither 1/255 chống dải màu trên nền tối.
4. `OutputPass` (Neutral tone mapping và sRGB).

Bậc Thấp: bỏ composer, gọi `renderer.render()` trực tiếp với `antialias: true`; vignette làm bằng gradient CSS đè lên canvas.

---

## 4. Từng dụng cụ

Đơn vị cảnh: 1 đơn vị ≈ 10 cm (giữ thang bàn hiện tại). Kích thước dưới đây là kích thước thật, đổi theo tỉ lệ đó; mỗi dụng cụ vẫn có `tiLe` hiển thị riêng như bây giờ. Mọi dụng cụ đều có đế cao su, bóng nướng sẵn, cạnh bo, và chữ khắc vẽ bằng texture.

| Dụng cụ | Bộ phận | Tỉ lệ thật | Vật liệu |
|---|---|---|---|
| **Kính lúp 10× triplet gấp** | Thấu kính Ø18–21 mm dày, thấy rõ 3 lớp ở mép; vành đen mờ; vỏ gấp xoay quanh chốt; chữ khắc "10x" | Mở ra chừng 60×24×18 mm | Vỏ crôm sắc (`metalness 1`, `roughness 0.08`) phối đen anod; thấu kính `transmission 1`, `ior 1.52`, mép ánh lục `attenuationColor #d8efe6` |
| **Nhíp đá** | Thân thép dài khoảng 16 cm, đầu thon có rãnh khía, con trượt khoá ở giữa | 160×10 mm | Thép chải xước, `anisotropy 0.7` dọc thân |
| **Khúc xạ kế** | Hộp RoundedBox; bán trụ thuỷ tinh N-LaSF ở giữa mặt trên; nắp bản lề; cửa sổ sáng phía sau; thị kính chếch 35° về phía người xem, có nắp phân cực xoay được; lọ dung dịch nâu sẫm có que thuỷ tinh; đèn LED 589 nm rời chiếu vào cửa sau | 150×70×70 mm | Nhựa đen sần cam (`roughness 0.45`, `clearcoat 0.25`, normal 0,15); bán trụ `ior 1.88` có vết xước mảnh; giọt dầu `transmission`, `ior 1.79` |
| **Kính phân cực để bàn** | Đế hộp có đèn; tấm polarizer tròn Ø55 mm đứng yên; đĩa đặt mẫu xoay riêng; cột đứng; analyzer có vành tròn cách 100 mm, xoay được; cầu conoscope trên que | Cao 220 mm | Đế nhựa xám đen; cột thép chải; tấm lọc là `MeshPhysical` tối, ánh tím xám rất nhạt |
| **Kính lưỡng sắc calcite** | Ống Ø15 mm dài 65 mm, lỗ vào chữ nhật 2×4 mm, thị kính có viền cao su | 65×15 mm | Nhôm anod đen + nhẫn crôm, đầu cao su khía (`roughness 0.95`) |
| **Chất lỏng nặng** | Lọ thuỷ tinh 20 ml (Lathe có độ dày thành, đáy dày, miệng tròn), nút; methylene iodide màu vàng nâu, bromoform gần như không màu; viên đá chuẩn nằm sẵn trong lọ; nhãn giấy ghi "3,32" | Ø30×55 mm | Thuỷ tinh `transmission 1`, `thickness 0.1`, không đặt `transparent`; chất lỏng `transmission` + `attenuationColor` theo loại dung dịch; mặt thoáng là đĩa cong có khum |
| **Đèn UV + hộp tối** | Thân hộp cầm tay, cửa kính Wood tím gần đen, công tắc gạt sóng dài/sóng ngắn có chữ; hộp xem lòng đen mờ, ô nhìn phía trước | 150×60×30 mm | Nhựa xám; cửa lọc `MeshPhysical` tối có ánh tím; bóng đèn emissive tím bão hoà thấp |
| **Nhẫn** | Đai Lathe bán nguyệt dẹt kiểu comfort-fit; ổ 4 hoặc 6 chấu; nằm trong **kẹp nhẫn** hoặc khe nhung trên tấm lót | Đai rộng 2–3 mm | Vàng 18K `#e8b86a` (hồng `#e3a87a`), `roughness 0.12` có vết xước lên 0,3 |

Khi rảnh, dựng thêm kính hiển vi trường tối: cột, đế lớn, nhìn từ trên xuống thấy vòng sáng quanh đĩa đen. Hiện chưa có trong game, không thuộc phạm vi V15.

### 4.1 Camera và "khoảnh khắc thật" của từng dụng cụ

Quy tắc chung:
- Camera chỉ đi giữa các điểm đặt sẵn, mỗi lần 450 ms ease-out (cubic), không rung, không nhấp nhô.
- Khi `prefers-reduced-motion`: cắt cảnh kèm mờ dần 150 ms.
- Ở chế độ nghỉ cho xoay quanh có giới hạn: ±25° dọc, ±40° ngang, véo để phóng.
- Dụng cụ đi vào theo **đường cung**: nhấc lên khoảng 0,3 rồi hạ xuống, dùng vector tạm dùng lại, không tạo `new Vector3` mỗi khung.
- Luôn có một nút để về góc toàn bàn.

| Chế độ | Camera (x, y, z, fov) | Nhìn thấy gì |
|---|---|---|
| Nghỉ | 0, 2.5, 5.6, 34 (như hiện tại) + xoay giới hạn | Toàn bàn; dụng cụ xếp ở mép theo ô cố định |
| Kính lúp | Như hiện tại (`LUP_LECH`, fov chia cho độ phóng) + khung tròn | Mặt phẳng nét đi xuyên viên đá: bao thể nào có `|z − tiêu cự| < 0,02` thì sắc nét, xa hơn thì mờ dần (vẽ sprite bao thể to ra và nhạt đi, **không dùng BokehPass**, bỏ `filter: blur` của CSS). Núm lấy nét dời **đá**, không dời kính. Khi dùng nhíp thì đá nằm ngang, kẹp ở girdle, mặt bàn quay về phía kính |
| Khúc xạ kế | Tiếp cận như hiện tại, rồi mở **khung tròn "nhìn qua thị kính"** đè lên sân khấu | Thang đo (số đen trên nền xanh vàng, 1,30–1,81, vạch chia 0,01, có vạch mờ 1,79–1,81 do dung dịch); nửa trên tối, nửa dưới sáng. Ánh sáng trắng cho vạch bóng nhoè cầu vồng; bật LED 589 nm thì vạch sắc nét. Đá lưỡng chiết cho hai vạch, xoay đá thì vạch dịch |
| Kính phân cực | **Nhìn thẳng từ trên** (khoảng 0, 4.6, 0.6) + khung tròn đúng bằng vành analyzer | Trường tối. Đá lưỡng chiết sáng tối 4 lần mỗi vòng xoay; đá đơn chiết tối suốt; khối đa tinh thể sáng suốt. Có chữ ghi trạng thái đi kèm |
| Kính lưỡng sắc | Như hiện tại, rồi mở khung **hai ô chữ nhật đứng sát nhau, viền tối** đè lên sân khấu | Hai ô đổi màu khi xoay kính; đá ba sắc phải xoay theo nhiều hướng. Có chữ đi kèm |
| Chất lỏng nặng | 0, 2.2, 4.8, 30 (gần hơn, ngang tầm lọ) | Đá chìm hoặc nổi với tốc độ tỉ lệ theo độ chênh tỷ trọng; lơ lửng thì nảy nhẹ; gợn sóng ở mặt thoáng (gợn đứng yên khi giảm chuyển động) |
| UV | Như hiện tại, nhìn vào ô hộp tối | Rig UV ở mục 3.2 |

Đặt thang đo, mép bóng và hai ô lưỡng sắc **trên sân khấu**: đưa chúng ra khỏi bảng HTML bên dưới (audit A3). Phần HTML gốc giữ lại làm DOM song song cho trình đọc màn hình.

---

## 5. Bàn, tấm lót, phông

1. **Mặt bàn gỗ óc chó phủ dầu**:
   - Mép bàn vát, nhìn thấy được ở cạnh dưới khung hình.
   - Texture 512 px (256 px ở bậc Vừa): `map` pha `#2a1a10`/`#5a3b24` theo vân; `roughnessMap` 0,55 + 0,25·h; `normalMap` cường độ 0,35; `clearcoat 0.35`, `clearcoatRoughness 0.4`.
   - Có vệt mòn sáng hơn ở vùng làm việc.
   - `texture.anisotropy` tối đa 8 (máy bàn) hoặc 4 (điện thoại).
2. **Tấm lót soi đá**: nỉ hoặc da đen `#141416`, dựng bằng Lathe dày khoảng 1 cm, mép vát tròn. Thông số: `roughness 0.92`, `sheen 0.6`, `sheenColor #3a3f48`, normal 0,5. Mục đích là đá gần không màu luôn nằm trên nền tối (kim cương cần chênh V với nền ≥ 50).
3. **Phông nền**: `#120e0b` cộng sương nhẹ (`FogExp2`, mật độ thấp) tối dần ra xa, kết hợp vignette, để cảnh không còn "lơ lửng trong khoảng tối". Có thể đặt một mảng tường mờ, out-of-focus ấm phía sau ở bậc Cao.
4. **Vật dụng phụ** (bão hoà ≤ 30, mỗi thứ phải làm đá nổi hơn): tờ phiếu sổ ghi giấy ngà đặt ở mép, khay gỗ nhỏ đựng giấy lau. Tối đa 2 món. Bớt một món trước khi chốt.

---

## 6. UX gắn với hình ảnh

- Dụng cụ 3D bấm được: raycaster. Rê chuột thì dụng cụ nhấc lên 2–4 px trong 150 ms ease-out, có viền mảnh theo hình (shell mặt sau phóng nhẹ, màu `--lien-ket` pha trắng) và nhãn tiếng Việt; chọn thì viền dày.
- Trên màn cảm ứng: dụng cụ luôn có nhãn nhỏ. Giá nút HTML giữ cho bàn phím và trình đọc màn hình.
- Bỏ chữ A–F trên nút dụng cụ, hoặc gán đúng phím.
- Một quy ước duy nhất: chạm để chọn, chạm lần nữa (hoặc Esc của V14) để trả về. Kéo chỉ dùng cho thao tác liên tục.
- Điện thoại dọc: canvas chiếm 55–60% phía trên; bảng điều khiển dính ngay dưới canvas hoặc là bottom sheet đè lên mép sân khấu (audit A1); thanh trượt cao ≥ 44 px. Khi đang chơi đặt `touch-action: none` trên canvas.
- Dòng ghi nổi trên sân khấu kèm chip "Còn 3/6 nghi vấn" (audit A2).
- Khoảnh khắc chạm (đặt đá lên lăng kính, gạt kính phân cực, bật UV, đóng dấu): độ nảy nhỏ 100–200 ms.
- Đóng dấu: 80–120 ms rồi dừng. Kết luận sai thì hiện phiếu đối chiếu, có vết mực nhỏ và tối đi 10%.
- Cấm: confetti, nháy đỏ, rung màn hình, glow.
- `prefers-reduced-motion`: không tự xoay đá; điểm loé chỉ đổi khi người chơi kéo; grain đứng yên; camera cắt cảnh; gợn sóng đứng yên. Thao tác tự tay (xoay đá, vặn núm) giữ nguyên.
- Lần đầu dùng mỗi dụng cụ: một dòng gợi ý đặt cạnh dụng cụ, không hiện cùng lúc với lời khách. Chữ đổi theo `pointer: coarse` (dùng "véo hai ngón", không ghi "lăn chuột").

---

## 7. Bậc chất lượng

| | **Cao** (máy bàn) | **Vừa** (mặc định trên màn cảm ứng) | **Thấp** |
|---|---|---|---|
| pixelRatio | min(dpr, 2) | min(dpr, 1,5) | 1 |
| Đá giác | BVH, 3 lần nảy | BVH, 2 lần nảy (fallback MeshPhysical nếu FPS < 40) | MeshPhysical, không transmission, có env + `ior` |
| Transmission (kính, lọ) | 1,0 | `transmissionResolutionScale 0.5` | Standard `opacity` |
| MSAA composer | 4 | 2 | Không composer, MSAA của canvas |
| Bloom | Đủ, ngưỡng 1,0 | Nửa độ phân giải | Tắt (UV đọc bằng emissive) |
| Bóng | 1024 tĩnh + bóng nướng + caustic | 512 tĩnh + bóng nướng | Chỉ bóng nướng |
| Texture sinh | 512 | 256 | 256 |
| Pass hoàn thiện | Có | Có | Gradient CSS |

**Chọn bậc lúc khởi động:**
- Thấp nếu có một trong ba điều kiện: `hardwareConcurrency ≤ 4`, `deviceMemory ≤ 4`, hoặc màn cảm ứng kèm dpr ≥ 3.
- Màn cảm ứng còn lại dùng Vừa; máy bàn dùng Cao.
- Đo trong 2 giây đầu, bỏ 30 khung đầu. Nếu thời gian khung trung vị > 22 ms thì hạ pixelRatio 0,25 một bước; chạm sàn pixelRatio thì hạ bậc.
- Khoá bậc sau tối đa một lần hạ và lưu vào `localStorage` (`ban3d-bac`), không đổi qua lại liên tục.
- Thêm tuỳ chọn "Chất lượng hình: Tự động / Cao / Vừa / Tiết kiệm".

**Áp dụng cho mọi bậc:**
- Vẽ theo yêu cầu (cờ `canVe` khi đang kéo, lerp, tween, hoặc có hiệu ứng đang chạy).
- `compileAsync(canh, may)` trước khung đầu.
- Giữ dừng vẽ khi canvas khuất màn hình hoặc tab ẩn.
- Ngân sách: ≤ 60 draw call, ≤ 150k tam giác, khung ≤ 16 ms trên máy bàn và ≤ 22 ms trên Android tầm trung.
- Thêm `?debug=hieu-nang` để in `renderer.info`.

---

## 8. Thứ tự làm, theo tác động chia chi phí

| # | Việc | Tác động | Chi phí |
|---|---|---|---|
| 1 | MSAA cho composer (`samples`) + `antialias: false` | Cao: hết răng cưa giác và nhẫn | Rất thấp (vài dòng) |
| 2 | Dispersion theo B–G + bù `attenuationDistance` theo tỉ lệ | Cao, đúng ngọc học | Rất thấp (cần cột B–G có nguồn trong dữ liệu) |
| 3 | Môi trường studio tự dựng + `NeutralToneMapping` + bloom ngưỡng 1,0 + bỏ đèn `loe` tự quay | Rất cao: đá bắt đầu "lấp lánh" | Thấp |
| 4 | Vẽ theo yêu cầu + bóng tĩnh + chọn bậc lúc khởi động | Cao (pin, mượt trên điện thoại) | Thấp |
| 5 | Bóng tiếp xúc nướng sẵn + kẹp nhẫn + bao thể bật `depthTest` | Cao: hết lơ lửng, hết vẽ xuyên | Thấp |
| 6 | Điểm loé tính trên CPU theo góc xoay | Cao | Thấp đến vừa |
| 7 | Vật liệu thủ tục: gỗ, lót, crôm/thép chải, vàng, thuỷ tinh có độ dày + bo cạnh (RoundedBox, Lathe) | Cao: dụng cụ hết trông "giả" | Vừa |
| 8 | Khung nhìn qua thị kính (khúc xạ kế, lưỡng sắc), kính phân cực nhìn từ trên + bố cục điện thoại (bảng dính, chip nghi vấn) | Rất cao cho UX | Vừa |
| 9 | Raycaster chọn dụng cụ, viền khi rê chuột, đường cung khi dụng cụ đi vào | Vừa đến cao | Vừa |
| 10 | Lấy nét kính lúp theo độ sâu từng bao thể (thay `filter: blur`) | Cao: vừa thật vừa dạy kỹ năng | Vừa |
| 11 | Pass hoàn thiện (vignette, grain, dither) + sương | Vừa | Thấp |
| 12 | Shader dò tia BVH cho đá giác, có fallback | Rất cao về độ thật | Cao (thêm `three-mesh-bvh`, port GLSL, kiểm trên máy thật) |
| 13 | Shader cabochon (mắt mèo, sao, opal, ánh trăng) + chất lỏng nặng có khum, gợn, tốc độ theo tỷ trọng | Vừa (chỉ một số mẫu) | Vừa |
| 14 (để sau) | Chuyển sang pmndrs `postprocessing`, HDRI 1k CC0 tự host, N8AO cho bậc Cao | Thấp đến vừa | Vừa |

Đề xuất chia: các mục 1–6 làm một đợt ("độ sáng và độ thật nền"), 7–11 một đợt ("dụng cụ và UX"), 12–13 một đợt riêng có đo hiệu năng trên máy thật.

Mọi lựa chọn mở ở trên phải ghi vào `decision.md` (skill tu-quyet-dinh) khi bắt tay làm: Neutral hay AgX, giữ addons hay chuyển pmndrs, có BVH không, không dùng HDRI.

---

## 9. Kiểm trước khi chốt

- Chụp ruby, emerald, tanzanite, kim cương dưới Neutral và AgX, so với ảnh hiện tại.
- Chụp kiểm "rò rỉ" khi mọi dụng cụ tắt.
- Tắt hết màu (grayscale) mà vẫn còn đường giải.
- Thử Chrome với CPU throttle 4× và một máy Android tầm trung qua remote debugging; mục tiêu ≤ 22 ms mỗi khung.
- Thử dấu tiếng Việt trên mọi chữ vẽ vào canvas: `ữ ặ ễ ỹ ở Ộ Ữ`.
- Thử `prefers-reduced-motion` và đi hết một ca chỉ bằng bàn phím.
- Kiểm giấy phép lúc cài: `three-mesh-bvh` (MIT), GLSL drei (MIT, giữ dòng ghi giấy phép trong file `khuc-xa-glsl.ts`). Không có tài sản ngoài nào được nhúng.

Các file liên quan (chỉ đọc):
- F:\ngoc-gem-wiki\src\game\ban-3d.ts: camera dòng 23–35, renderer dòng 141–159, composer dòng 405–409, vòng vẽ khoảng dòng 670–744
- F:\ngoc-gem-wiki\src\game\ban-tham-dinh.ts
- F:\ngoc-gem-wiki\src\game\ban-tham-dinh.css
- F:\ngoc-gem-wiki\src\pages\phong-kiem-dinh\ca-kiem-dinh.astro
- F:\ngoc-gem-wiki\docs\phien-ban\v13.md
- F:\game-dev\my-game\design\art\art-bible.md