// Chất lỏng nặng (P3, V15): khay nhựa đen, dãy lọ thuỷ tinh Lathe có thành và đáy dày, chất lỏng màu theo tỷ trọng
// (nhẹ gần không màu như bromoform, nặng vàng nâu như methylene iodide), nhãn giấy số tỷ trọng dán quanh cổ lọ
// (depthTest, chỉ hiện ở 'dang-dung', đặt trên mức chất lỏng nên không che đá đang nổi/lơ lửng/chìm).
//
// Vì sao không dùng transmission cho lọ: đá cũng là vật transmission, mà lượt transmission của three chỉ chụp vật đục,
// nên đá nằm trong lọ transmission sẽ biến mất. Lọ và chất lỏng là vật trong suốt (transparent) vẽ sau đá.
//
// Draw call (mọi lọ gộp chung): khay 1, thuỷ tinh 1, chất lỏng 1 (màu theo đỉnh), nhãn n (≤ 5, chỉ khi dùng) = ≤ 8.
// Hoạt cảnh thả (tha): đá đi từ chỗ chờ tới trên miệng lọ (≤ 180 ms), rơi chạm mặt chất lỏng (120 ms, gọi khiCham),
// rồi theo kết quả: chìm (tăng tốc xuống đáy), nổi (ngụp nhẹ rồi trồi lên, dập dềnh tắt dần), lơ lửng (chìm tới giữa,
// nảy nhẹ). Hướng chìm/nổi rõ trong 0,3 s sau khi chạm. Thời lượng 0,5–1,4 s theo độ chênh tỷ trọng (o.chenh).
// Ba vị trí cuối khác nhau theo chiều cao (đọc được cả trên ảnh xám). Giảm chuyển động: đặt thẳng vị trí cuối.
// Gọi tha khi cú thả trước còn chạy: cú trước kết thúc ngay ở vị trí cuối (promise trả true) rồi mới thả cú mới.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LOP, type DungCu3D, type KetQuaNoi, type NguCanh, type VatLieuChung } from '../../hop-dong';
import { veChu } from '../../nen/chu-canvas';
import { dat, gop, goiDungCu, laNhan, luoi, taoVatLieuRieng } from './chung';

/** Chiều cao miệng lọ (mốc V14: hoạt cảnh từ chối đưa nhẫn tới đây). */
export const COC_CAO = 1.4;
/** Khoảng cách tâm hai lọ. */
export const KHOANG_COC = 1.15;
const R_NGOAI = 0.4;
const R_TRONG = 0.36;
const KHAY_CAO = 0.06;
const DAY_TRONG = KHAY_CAO + 0.08; // mặt trong của đáy lọ
/** Mặt thoáng chất lỏng (cục bộ). Thấp hơn nhãn cổ lọ. */
export const MAT_THOANG = 0.95;
const TI_LE_DA = 0.26;

export type TuyChonTha = {
  /** Đáy khối đá (toạ độ trong khối, trước tỉ lệ). */
  dayVat: number;
  /** Đích của đá, cập nhật khi tới chỗ. */
  daDich: THREE.Vector3;
  /** Cảnh đã dừng (mất context, đã huỷ): không thả. */
  daDung: boolean;
  /** |tỷ trọng đá − tỷ trọng chất lỏng| nếu biết; quyết định thời lượng. Không có: 0,35. */
  chenh?: number;
};

export type ChatLong3D = DungCu3D & {
  dungCoc(nhan: string[]): void;
  /**
   * Thả đá vào lọ i. khiCham gọi đúng một lần khi đá chạm mặt chất lỏng (giảm chuyển động: gọi ngay).
   * Promise trả true khi đá đã tới chỗ (kể cả khi bị cú thả sau làm xong sớm); false khi cú thả bị huỷ (huyTha).
   */
  tha(i: number, ket: KetQuaNoi, da: THREE.Object3D, khiCham?: () => void, o?: TuyChonTha): Promise<boolean>;
  /** Huỷ cú thả đang chạy (promise trả false), đá đứng tại chỗ. */
  huyTha(): void;
  /** Kết thúc ngay cú thả đang chạy ở vị trí cuối (promise trả true). B-10: bấm lọ khác để bỏ qua hoạt cảnh. */
  xongNgay(): void;
  dangTha(): boolean;
  /** Toạ độ x cục bộ của lọ i. */
  xCoc(i: number): number | undefined;
  /** Tâm mặt thoáng của lọ i (toạ độ thế giới) ghi vào ra; dùng cho gợn nước, bọt (P10). */
  matCoc(i: number, ra: THREE.Vector3): THREE.Vector3;
  /** Bán kính trong của lọ (cục bộ, nhân tỉ lệ nhóm khi cần). */
  banKinhTrong: number;
};

/** Màu chất lỏng theo tỷ trọng ghi trên nhãn: ≤ 2,7 gần không màu, ≥ 4 vàng nâu đậm. */
function mauLong(nhan: string, c: THREE.Color) {
  const sg = Number.parseFloat(nhan.replace(',', '.'));
  const k = Number.isFinite(sg) ? Math.min(1, Math.max(0, (sg - 2.6) / 1.6)) : 0.5;
  return c.setHSL(0.1 - k * 0.03, 0.15 + k * 0.6, 0.86 - k * 0.42);
}

/** Lọ: thành dày, đáy dày, miệng bo (Lathe). */
function hinhLo(): THREE.BufferGeometry {
  const P = (x: number, y: number) => new THREE.Vector2(x, y);
  const day = KHAY_CAO;
  return new THREE.LatheGeometry([
    P(0, day + 0.002), P(R_NGOAI - 0.03, day), P(R_NGOAI, day + 0.03), P(R_NGOAI, COC_CAO - 0.02),
    P(R_NGOAI - 0.01, COC_CAO), P(R_TRONG + 0.01, COC_CAO), P(R_TRONG, COC_CAO - 0.02),
    P(R_TRONG, DAY_TRONG + 0.02), P(R_TRONG - 0.02, DAY_TRONG), P(0, DAY_TRONG),
  ], 40);
}

const eIn = (p: number) => p * p;
const eOut = (p: number) => 1 - (1 - p) * (1 - p);
const kep = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export function dungChatLong(nc: NguCanh, vl: VatLieuChung): ChatLong3D {
  const r = taoVatLieuRieng(vl);
  const g = new THREE.Group();
  const nhanSo: THREE.Object3D[] = [];
  let viTriCoc: number[] = [];

  const vlKhay = r.nhuaDen;
  const vlThuy = new THREE.MeshPhysicalMaterial({
    color: '#eef7fb', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.03,
    envMapIntensity: 1.8, side: THREE.DoubleSide, depthWrite: false,
  });
  const vlLong = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false,
  });
  const vlNhan: THREE.MeshStandardMaterial[] = [];

  const mauTam = new THREE.Color();
  let khay: THREE.Mesh | null = null, thuy: THREE.Mesh | null = null, long: THREE.Mesh | null = null;

  function donCoc() {
    for (const m of [khay, thuy, long]) if (m) { g.remove(m); m.geometry.dispose(); }
    for (const o of nhanSo) { g.remove(o); (o as THREE.Mesh).geometry.dispose(); }
    for (const m of vlNhan) { m.map?.dispose(); m.dispose(); }
    vlNhan.length = 0;
    nhanSo.length = 0;
    khay = thuy = long = null;
  }

  function dungCoc(ds: string[]) {
    donCoc();
    const n = ds.length;
    viTriCoc = ds.map((_, i) => (i - (n - 1) / 2) * KHOANG_COC);
    const rong = Math.max(1, n) * KHOANG_COC + 0.2;
    khay = luoi(gop([
      dat(new RoundedBoxGeometry(rong, KHAY_CAO, 1.05, 2, 0.025), [0, KHAY_CAO / 2, 0]),
    ]), vlKhay, 'khay');
    khay.castShadow = khay.receiveShadow = true;
    khay.userData.bongGoc = true;
    const dsLo: THREE.BufferGeometry[] = [];
    const dsLong: THREE.BufferGeometry[] = [];
    ds.forEach((chu, i) => {
      const x = viTriCoc[i];
      dsLo.push(dat(hinhLo(), [x, 0, 0]));
      const cao = MAT_THOANG - DAY_TRONG;
      const l = new THREE.CylinderGeometry(R_TRONG - 0.006, R_TRONG - 0.02, cao, 32);
      l.translate(x, DAY_TRONG + cao / 2, 0);
      mauLong(chu, mauTam);
      const so = l.attributes.position.count;
      const mau = new Float32Array(so * 3);
      for (let k = 0; k < so; k++) { mau[k * 3] = mauTam.r; mau[k * 3 + 1] = mauTam.g; mau[k * 3 + 2] = mauTam.b; }
      // gop chỉ giữ position/normal/uv: ghép màu sau khi gộp.
      l.userData.mau = mau;
      dsLong.push(l);
      // Nhãn giấy quanh cổ lọ, cung 70° hướng về máy quay (+z), không treo lơ lửng.
      const tex = veChu(chu, { font: 'be-vietnam', co: 54, mau: '#2a1d12', nen: 'rgba(244,236,220,1)', rong: 256 });
      const vlN = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, alphaTest: 0.5 });
      vlNhan.push(vlN);
      const cung = new THREE.CylinderGeometry(R_NGOAI + 0.004, R_NGOAI + 0.004, 0.14, 16, 1, true, -0.61, 1.22);
      const nh = laNhan(new THREE.Mesh(cung, vlN));
      nh.position.set(x, 1.28, 0); // sát miệng lọ (1,4): chừa khoảng hở rõ trên đỉnh đá đang nổi
      nh.name = `nhan-${i}`;
      nhanSo.push(nh);
    });
    // Màu theo đỉnh cho chất lỏng gộp.
    const mauGop = dsLong.flatMap((l) => Array.from(l.userData.mau as Float32Array));
    const hinhLong = gop(dsLong);
    hinhLong.setAttribute('color', new THREE.Float32BufferAttribute(mauGop, 3));
    thuy = luoi(gop(dsLo), vlThuy, 'thuyTinh');
    long = luoi(hinhLong, vlLong, 'chatLong');
    // Chất lỏng vẽ trước thành lọ; cả hai sau nắp độ sâu của mẫu (LOP.KINH), nên đá trong lọ bị chất lỏng và
    // thành trước phủ lên, còn thành sau bị mặt đá che: giống nhau ở mọi bậc (BVH, đá đục, transmissive).
    long.renderOrder = LOP.KINH;
    thuy.renderOrder = LOP.KINH + 0.1;
    g.add(khay, long, thuy, ...nhanSo);
    goi.tinhHop();
    goi.apLai();
  }

  // ---- Hoạt cảnh thả ----
  type Tha = { raf: number; xong(daXong: boolean): void; ketThuc(): void };
  let tha: Tha | null = null;

  function huyTha() {
    if (!tha) return;
    cancelAnimationFrame(tha.raf);
    const x = tha.xong;
    tha = null;
    nc.giuVe('tha-chat-long', false);
    nc.yeuCauVe();
    x(false);
  }
  function xongNgay() {
    tha?.ketThuc();
  }

  const goi = goiDungCu(nc, 'chat-long', g, { nhan: nhanSo, huy() { huyTha(); donCoc(); vlThuy.dispose(); vlLong.dispose(); vlKhay.dispose(); } });

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();

  return {
    ...goi,
    dungCoc,
    huyTha,
    xongNgay,
    dangTha: () => tha !== null,
    xCoc: (i) => viTriCoc[i],
    banKinhTrong: R_TRONG,
    matCoc(i, ra) {
      g.updateMatrixWorld(true);
      return g.localToWorld(ra.set(viTriCoc[i] ?? 0, MAT_THOANG, 0));
    },
    tha(i, ket, nhomDa, khiCham, o = { dayVat: 0.86, daDich: new THREE.Vector3(), daDung: false }) {
      xongNgay(); // B-10: cú trước (nếu có) về ngay vị trí cuối
      g.updateMatrixWorld(true);
      const xLoc = viTriCoc[i] ?? 0;
      const ti = g.getWorldScale(vC).y;
      const dayDa = o.dayVat * TI_LE_DA / Math.max(ti, 1e-6); // đáy đá dưới tâm, quy về toạ độ cục bộ của nhóm
      const yMat = MAT_THOANG + dayDa * 0.15; // tâm đá lúc vừa chạm mặt
      const yDay = DAY_TRONG + dayDa + 0.01;
      const yCuoi = ket === 'noi' ? MAT_THOANG - dayDa * 0.35 : ket === 'chim' ? yDay : (yDay + MAT_THOANG) / 2;
      const yTren = COC_CAO + dayDa + 0.12;
      const cuoi = g.localToWorld(new THREE.Vector3(xLoc, yCuoi, 0));
      const tren = g.localToWorld(vA.set(xLoc, yTren, 0)).clone();
      const yMatW = g.localToWorld(vB.set(xLoc, yMat, 0)).y;
      let daCham = false;
      const cham = () => { if (!daCham) { daCham = true; khiCham?.(); } };
      nc.yeuCauVe();
      nc.yeuCauBong();
      if (o.daDung) return Promise.resolve(false);
      const datCuoi = () => {
        nhomDa.position.copy(cuoi);
        nhomDa.scale.setScalar(TI_LE_DA);
        o.daDich.copy(cuoi);
      };
      if (nc.giam.matches) {
        datCuoi();
        cham();
        return Promise.resolve(true);
      }
      // Thời lượng phần trong chất lỏng: chênh lớn thì nhanh (0,5 s), chênh nhỏ thì chậm (1,4 s); lơ lửng luôn 1,4 s.
      const chenh = o.chenh ?? 0.35;
      const T = ket === 'lo-lung' ? 1.4 : kep(1.4 - chenh * 1.5, 0.5, 1.4);
      const T0 = 0.18, T1 = 0.12;
      const dau = nhomDa.position.clone();
      const s0 = nhomDa.scale.x;
      const bd = performance.now();
      nc.giuVe('tha-chat-long', true);
      return new Promise<boolean>((xong) => {
        const ketThuc = () => {
          if (!tha) return;
          cancelAnimationFrame(tha.raf);
          tha = null;
          datCuoi();
          cham();
          nc.giuVe('tha-chat-long', false);
          nc.yeuCauVe();
          nc.yeuCauBong();
          xong(true);
        };
        const buoc = (tg: number) => {
          if (!tha) return;
          const t = (tg - bd) / 1000;
          if (t < T0) {
            // Từ chỗ chờ tới trên miệng lọ, thu nhỏ về tỉ lệ trong lọ.
            const p = eOut(t / T0);
            nhomDa.position.lerpVectors(dau, tren, p);
            nhomDa.scale.setScalar(s0 + (TI_LE_DA - s0) * p);
          } else if (t < T0 + T1) {
            // Rơi thẳng xuống, tăng tốc, tới mặt chất lỏng.
            const p = eIn((t - T0) / T1);
            nhomDa.scale.setScalar(TI_LE_DA);
            nhomDa.position.set(tren.x, tren.y + (yMatW - tren.y) * p, tren.z);
          } else {
            cham();
            const u = t - T0 - T1;
            const p = Math.min(1, u / T);
            let yL: number;
            if (ket === 'chim') {
              // Đà rơi giữ lại, chậm dần khi tới đáy (dạng ease-out, rõ hướng xuống ngay).
              yL = yMat + (yCuoi - yMat) * (1 - (1 - p) ** 2.2);
            } else if (ket === 'noi') {
              // Ngụp xuống theo đà rồi trồi lên (đổi hướng trước 0,3 s), dập dềnh tắt dần.
              const sau = 0.16;
              const w = (2 * Math.PI) / 0.5;
              const tat = Math.exp(-4.2 * u);
              yL = yCuoi + (yMat - yCuoi) * tat * Math.cos(w * u) - sau * tat * Math.sin(w * u);
              if (p >= 1) yL = yCuoi;
            } else {
              // Chìm tới giữa, nảy nhẹ quanh vị trí cân bằng.
              const bien = yMat - yCuoi;
              yL = yCuoi + bien * Math.exp(-3.2 * u) * Math.cos((2 * Math.PI * u) / 0.9);
              if (p >= 1) yL = yCuoi;
            }
            nhomDa.position.copy(g.localToWorld(vB.set(xLoc, yL, 0)));
            if (p >= 1) { ketThuc(); return; }
          }
          nc.yeuCauVe();
          tha!.raf = requestAnimationFrame(buoc);
        };
        tha = { raf: requestAnimationFrame(buoc), xong, ketThuc };
      });
    },
  };
}
