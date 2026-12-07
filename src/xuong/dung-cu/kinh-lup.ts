// Xưởng: kính lúp 10× (ke-hoach.md X1, dung-cu.md 3.1, ux-xuong.md 5.3).
// Vùng A: thị kính tròn, đá phóng to trong cảnh 3D (src/3d/xuong/lup.ts, nạp lười); "So với…" = hai thị kính.
// Núm: lấy nét (ba lớp bao thể theo độ sâu, lớp lệch thì nhoè), xoay đá, đèn bút trường tối / trường sáng.
// Kiểu hình bao thể suy từ chữ bài (kieuBaoThe của ban.ts), hình chỉ minh hoạ; chữ bài hiện nguyên văn ở vùng C.
// Không có 3D: vùng A hiện chữ bài.
// Theo docs/3d/hinh-trong-dung-cu/kinh-lup.md Đ3: không có cửa sổ góc bật/tắt cả bộ. Bao thể khối luôn hiện (chỉ nhoè
// theo nét); phần loé theo góc là của mặt phản xạ (tơ, vết lành, nứt) trong da/bao-the.ts.
// K1: đá bài ghi nhân đôi (cờ nhanDoi từ chữ bài) thì câu kết quả nói "Cạnh sau hiện đôi" khi hình đang cho thấy hai
// ảnh tách ra (Cao: khúc xạ BVH khi đá đứng yên; Vừa: hai đường cạnh đáy, chỉ khi góc xoay đủ); bậc Thấp nói bằng chữ.
// Không in độ lệch, không suy từ số lưỡng chiết (lup.ts, thuan.ts coNhanDoiCanh).
import type { DaGame } from '../../game/kiem-dinh.ts';
import { kieuBaoThe, kim3Huong, type KieuBaoThe } from '../../game/ban.ts';
import type { DungCuXuong, KhaiDo, PhienDungCu } from '../hop-dong.ts';
import { THEO_MA } from '../hop-dong.ts';
import { baoThay, datBaiGhi } from '../khung.ts';
import { chonMot, h, napCss, thanhTruot } from '../quang-2d.ts';
import { coWebGL, datMo, gonChu, nhanDa, taoBoCuc } from '../x1.ts';
import { doNetLop, LECH_LOP } from '../../3d/da/lop-bao-the.ts';
import type { Lup3D } from '../../3d/xuong/lup.ts';
import { cauNhanDoi, dauBeMat, type DauBeMat, type TrangThaiNhanDoi } from '../../3d/xuong/thuan.ts';

const NS = 'http://www.w3.org/2000/svg';
type Truong = 'toi' | 'sang';
const TEN_LOP = ['lớp nông', 'lớp giữa', 'lớp sâu'] as const;
const TEN_BE_MAT: Record<DauBeMat, string> = { 'vet-xuoc': 'chuỗi vết xước', 'cho-det': 'chỗ dẹt', gon: 'gờ gợn như nếp nhăn' };
/** Lớp giữa nét ở 50 (bao-the.ts), hai lớp kia lệch LECH_LOP. */
const tamLop = (i: number) => 50 + LECH_LOP[i]!;
const lopNet = (z: number) => {
  let tot = -1, max = 0;
  for (let i = 0; i < 3; i++) { const n = doNetLop(z, tamLop(i)); if (n > max) { max = n; tot = i; } }
  return max >= 0.95 ? tot : -1;
};

const CSS_LUP = `
.x1-lup-luoi{position:absolute;inset:0;display:grid;gap:4px;grid-template-columns:minmax(0,1fr)}
.x1-lup-luoi[data-hai]{grid-template-rows:repeat(2,minmax(0,1fr))}
.x1-lup-luoi[data-hai][data-ngang]{grid-template-rows:minmax(0,1fr);grid-template-columns:repeat(2,minmax(0,1fr))}
.x1-lup{position:relative;min-width:0;min-height:0;overflow:hidden}
.x1-lup-mat{position:absolute;inset:0;-webkit-mask-image:radial-gradient(circle closest-side,#000 97%,transparent 100%);mask-image:radial-gradient(circle closest-side,#000 97%,transparent 100%)}
.x1-lup::after{content:'';position:absolute;left:50%;top:50%;width:min(100%,100cqh);aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle closest-side,transparent 70%,rgba(0,0,0,.28) 86%,rgba(0,0,0,.82) 97%);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.28),inset 0 0 0 4px rgba(0,0,0,.55);pointer-events:none}
.x1-lup:has(>.x1-lup-mat[data-khung-kinh])::after{background:radial-gradient(circle closest-side,transparent 78%,rgba(0,0,0,.22) 90%,transparent 100%)}
.x1-lup{container-type:size}
.x1-lup-chu{position:absolute;inset:0;overflow:auto;margin:0;padding:1rem 1.1rem;color:#e6edf0;font-size:.92rem;line-height:1.6}
.x1-lup-chu ul{margin:.3rem 0 0;padding-left:1.1rem}
`;
function napCssLup() {
  if (document.getElementById('x1-lup-css')) return;
  document.head.append(h('style', { id: 'x1-lup-css', text: CSS_LUP }));
}

type ThongTinBT = { kieu: KieuBaoThe[]; beMat: DauBeMat[]; catKhaiRo: boolean; chu: string[]; catKhai: string | null };
function thongTin(d: DaGame, baoTheGoc?: string[]): ThongTinBT {
  const kd = d.kiemDinh;
  const chu = (baoTheGoc ?? kd?.baoThe ?? []).map(gonChu).filter(Boolean);
  return {
    kieu: kieuBaoThe(kd?.baoThe ?? []),
    // Dấu bề mặt (ngọc trai): chỉ Xưởng vẽ, không vào kieuBaoThe (thuan.ts dauBeMat).
    beMat: dauBeMat(kd?.baoThe ?? []),
    catKhaiRo: !!kd?.catKhai?.lop?.includes('ro'),
    chu,
    catKhai: kd?.catKhai?.chu ? gonChu(kd.catKhai.chu) : null,
  };
}

/** Trạng thái đo (v3 PD-10): đã đo = người dùng đã lấy nét, xoay đá hay đổi đèn, trên đá có bao thể hay cát khai. */
export type TrangThaiKinhLup = { daThaoTac: boolean; coDuLieu: boolean };
export const khaiDoKinhLup: KhaiDo<TrangThaiKinhLup> = {
  trangThaiDau: { daThaoTac: false, coDuLieu: true },
  thaoTacDo: (t) => ({ ...t, daThaoTac: true }),
  daDo: (t) => t.daThaoTac && t.coDuLieu,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoKinhLup,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    napCssLup();
    let da = nc.da;
    let so = nc.so ?? null;
    let net = 50;
    let truong: Truong = 'toi';
    let goc = 0;
    let daThaoTac = false;
    let baoTheGoc: Record<string, string[]> | null = null; // chữ bao thể chưa che tên (du-lieu-bao-the-goc.json)
    const tt = THEO_MA.get('kinh-lup')!;

    // ---------- A ----------
    const bc = taoBoCuc(vung.nhin, true);
    bc.mat.hidden = true;
    const luoi = h('div', { class: 'x1-lup-luoi' });
    bc.san.append(luoi);
    const ro = new ResizeObserver(() => {
      const r = luoi.getBoundingClientRect();
      if (r.width > r.height * 1.25) luoi.dataset.ngang = ''; else delete luoi.dataset.ngang;
    });
    ro.observe(luoi);
    const chuA = h('div', { class: 'x1-lup-chu' });
    bc.mat.append(chuA);
    const goiY = h('p', { class: 'x1-goi-y', text: 'Kéo ngang để xoay đá, rê chuột để dời đèn bút' });
    bc.san.append(goiY);

    type O = { d: DaGame; o: HTMLElement; mat: HTMLElement; nhan: ReturnType<typeof nhanDa>; l3: Lup3D | null; nd: TrangThaiNhanDoi | null };
    const oDs: O[] = [];
    let mod3D: typeof import('../../3d/xuong/lup.ts') | null = null;
    let co3D = coWebGL();
    let daHuy = false;

    const daLup = (d: DaGame) => {
      const t = thongTin(d);
      // kim3Huong: tơ rutil ba hướng 0/60/120° (sapphire, hồng ngọc) như bàn thẩm định (kim3HuongCa).
      return { ...d, baoThe: t.kieu, beMat: t.beMat, catKhaiRo: t.catKhaiRo, kim3Huong: kim3Huong(d.kiemDinh?.baoThe ?? []) };
    };
    function dungO(d: DaGame): O {
      const o = h('div', { class: 'x1-lup' });
      const mat = h('div', { class: 'x1-lup-mat' });
      o.append(mat);
      luoi.append(o);
      const nhan = nhanDa(o, d);
      nhan.el.hidden = !so;
      const x: O = { d, o, mat, nhan, l3: null, nd: null };
      if (mod3D) {
        x.l3 = mod3D.dungLup3D(mat, {
          nhan: `${d.ten} nhìn qua kính lúp. Kéo ngang hoặc dùng phím mũi tên để xoay đá.`,
          khiXoay(g) {
            if (Math.abs(g - goc) < 0.5) return;
            goc = Math.round(g);
            truotGoc.dat(goc);
            for (const y of oDs) if (y !== x) y.l3?.datGoc(goc, true);
            daThaoTac = true;
            capNhat();
          },
          khiNhanDoi(t) {
            x.nd = t;
            capNhat();
            if (x === oDs[0]) xong();
          },
        });
        x.l3.datTieuCu(net);
        x.l3.datTruong(truong);
        x.l3.datGoc(goc);
        x.l3.khung.addEventListener('pointerup', xong);
        x.l3.khung.addEventListener('keyup', xong);
        void x.l3.datDa(daLup(d));
      }
      return x;
    }
    function dungLai() {
      for (const x of oDs) { x.l3?.huy(); x.o.remove(); }
      oDs.length = 0;
      const ds = so ? [da, so] : [da];
      if (so) luoi.dataset.hai = ''; else delete luoi.dataset.hai;
      ds.forEach((d) => oDs.push(dungO(d)));
    }

    // ---------- B ----------
    const truotNet = thanhTruot({
      nhan: 'Lấy nét', min: 0, max: 100, buoc: 1, gt: net,
      hien: (v) => { const l = lopNet(v); return l < 0 ? 'giữa hai lớp' : `${TEN_LOP[l]} rõ`; },
      doc: (v) => { const l = lopNet(v); return l < 0 ? `${v}, giữa hai lớp` : `${v}, ${TEN_LOP[l]} rõ`; },
      doi: (v) => { net = v; for (const x of oDs) x.l3?.datTieuCu(v); daThaoTac = true; capNhat(); },
      xong: () => xong(),
    });
    const truotGoc = thanhTruot({
      nhan: 'Xoay đá', min: 0, max: 360, buoc: 5, gt: 0,
      hien: (v) => `${Math.round(v)}°`, doc: (v) => `${Math.round(v)} độ`,
      doi: (v) => { goc = v; for (const x of oDs) x.l3?.datGoc(v, true); daThaoTac = true; capNhat(); },
      xong: () => xong(),
    });
    const chonTruong = chonMot<Truong>('Đèn bút', [
      { gt: 'toi', chu: 'Trường tối' }, { gt: 'sang', chu: 'Trường sáng' },
    ], truong, (v) => {
      truong = v;
      for (const x of oDs) x.l3?.datTruong(v);
      daThaoTac = true;
      capNhat();
      xong();
    });
    const thieu = h('p', { class: 'x1-thieu', hidden: true });
    const numNoi = h('div', { class: 'xq-num' }, truotNet.el, truotGoc.el, chonTruong.el);
    vung.num.append(h('div', { class: 'xq-num' }, thieu, numNoi));

    // ---------- C: mặt cắt đá, ba lớp, mặt phẳng nét, hướng đèn bút ----------
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 300 200');
    svg.setAttribute('role', 'img');
    const chuC = h('p', { class: 'xq-chu' });
    vung.viSao.append(h('div', { class: 'xq-visao' }, svg, chuC));
    function veC() {
      const yLop = [78, 102, 126];
      const yNet = 60 + (net / 100) * 90;
      const l = lopNet(net);
      const den = truong === 'toi'
        ? '<line x1="20" y1="100" x2="88" y2="104" stroke="#f3ecd9" stroke-width="2" marker-end="url(#x1lp-mt)"/><text x="12" y="186" fill="#c9d4d9" font-size="12">đèn bút chiếu ngang</text>'
        : '<line x1="150" y1="196" x2="150" y2="166" stroke="#f3ecd9" stroke-width="2" marker-end="url(#x1lp-mt)"/><text x="160" y="192" fill="#c9d4d9" font-size="12">đèn chiếu từ dưới</text>';
      svg.innerHTML = `
        <defs><marker id="x1lp-mt" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L8,4L0,8z" fill="#f3ecd9"/></marker></defs>
        <rect width="300" height="200" fill="${truong === 'sang' ? '#cfd3cd' : '#2b3a46'}"/>
        <ellipse cx="150" cy="22" rx="34" ry="8" fill="none" stroke="#9fb0b8"/><text x="192" y="26" fill="${truong === 'sang' ? '#13212a' : '#c9d4d9'}" font-size="12">kính lúp</text>
        <polygon points="96,64 204,64 224,82 150,160 76,82" fill="${da.mau}" fill-opacity=".55" stroke="#fff" stroke-opacity=".7"/>
        ${yLop.map((y, i) => `<g opacity="${i === l ? 1 : 0.45}"><circle cx="${128 + i * 22}" cy="${y}" r="${i === l ? 4 : 6}" fill="${truong === 'sang' ? '#13212a' : '#f3ecd9'}" ${i === l ? '' : 'filter="blur(1px)"'}/><text x="232" y="${y + 4}" fill="${truong === 'sang' ? '#13212a' : '#c9d4d9'}" font-size="12">${TEN_LOP[i]}</text></g>`).join('')}
        <line x1="70" y1="${yNet}" x2="230" y2="${yNet}" stroke="#f6f019" stroke-dasharray="5 4"/>
        <text x="12" y="${yNet + 4}" fill="${truong === 'sang' ? '#13212a' : '#f6f019'}" font-size="12">nét</text>
        ${den}`;
      chuC.textContent = truong === 'toi'
        ? 'Trường tối: đèn chiếu ngang, nền sau đá tối. Bao thể hắt ánh sáng nên hiện sáng trên nền đen.'
        : 'Trường sáng: đèn chiếu xuyên từ dưới. Bao thể chặn ánh sáng nên hiện thành bóng tối trên nền sáng.';
      chuC.textContent += ' Kính chỉ nét một lớp mỏng: vặn nét để biết bao thể nằm nông hay sâu.'
        + ' Tinh thể, bọt khí thấy ở mọi góc khi nét; tơ, vết lành, vết nứt chỉ loé khi mặt của chúng hắt đèn về mắt, nên phải xoay đá.'
        + ' Đá lưỡng chiết lớn: nhìn qua mặt bàn, cạnh giác phía sau có thể hiện đôi; xoay đá để hai đường tách ra, chập lại.';
    }
    function veBai() {
      // "Bài viết ghi gì" gập sẵn cuối bảng núm (v3 PD-2).
      const noi: HTMLElement[] = [];
      for (const d of so ? [da, so] : [da]) {
        const t = thongTin(d, baoTheGoc?.[d.slug]);
        if (!t.chu.length && !t.catKhai) continue;
        const ul = h('ul');
        for (const c of t.chu) ul.append(h('li', { text: c }));
        if (t.catKhai) ul.append(h('li', { text: `Cát khai: ${t.catKhai}` }));
        if (so) noi.push(h('p', { text: d.ten }));
        noi.push(ul);
      }
      if (noi.length) datBaiGhi(vung.num, noi);
      else vung.num.querySelector(':scope > .xg-bai-ghi')?.remove();
      // Không có 3D: vùng A hiện chữ bài.
      if (!co3D) {
        chuA.replaceChildren(h('strong', { text: 'Bao thể theo bài viết' }));
        for (const d of so ? [da, so] : [da]) {
          const t = thongTin(d, baoTheGoc?.[d.slug]);
          const ul = h('ul');
          for (const c of t.chu.length ? t.chu : ['Bài chưa ghi bao thể.']) ul.append(h('li', { text: c }));
          chuA.append(h('p', { text: d.ten, style: 'margin:.6rem 0 0' }), ul);
        }
      }
    }

    // ---------- Trạng thái ----------
    function xong() {
      const t: TrangThaiKinhLup = { daThaoTac, coDuLieu: tt.canDuLieu(da) };
      if (!khaiDoKinhLup.daDo(t)) return;
      goiY.hidden = true;
      const l = lopNet(net);
      const doi = oDs[0]?.nd?.thay ? ', cạnh sau hiện đôi' : '';
      nc.baoTrangThai(t, `${truong === 'toi' ? 'Trường tối' : 'Trường sáng'}, nét ở ${l < 0 ? 'giữa hai lớp' : TEN_LOP[l]}${doi}`);
    }
    function capNhat() {
      const coDa = tt.canDuLieu(da);
      thieu.hidden = coDa;
      if (!coDa) thieu.textContent = `Bài chưa ghi bao thể hay cát khai cho ${da.ten.toLocaleLowerCase('vi')}.`;
      datMo(numNoi, !coDa);
      veC();
      const l = lopNet(net);
      const t = thongTin(da);
      let cau: string;
      if (!coDa) cau = thieu.textContent ?? '';
      else if (!co3D) cau = 'Không dựng được cảnh 3D trên máy này: vùng nhìn hiện chữ bài.';
      else if (!t.kieu.length && !t.catKhaiRo && t.beMat.length) {
        cau = `Bề mặt theo bài viết: ${t.beMat.map((x) => TEN_BE_MAT[x]).join(', ')} (hình minh hoạ). Kéo xoay đá để xem quanh viên; các ý khác của bài ở mục "Xem trích từ bài".`;
      } else if (!t.kieu.length && !t.catKhaiRo) cau = 'Bài viết tả bao thể bằng chữ nhưng không có hình để vẽ; chữ bài ở mục "Xem trích từ bài".';
      else {
        cau = truong === 'toi' ? 'Trường tối: bao thể sáng trên nền tối.' : 'Trường sáng: bao thể thành bóng tối trên nền sáng.';
        cau += l < 0 ? ' Nét đang ở giữa hai lớp, các lớp đều nhoè.' : ` ${TEN_LOP[l].replace(/^./u, (c) => c.toLocaleUpperCase('vi'))} rõ nét, lớp khác nhoè.`;
      }
      if (coDa && co3D) {
        // K1: mỗi ô một câu; "So với…" thì ghi tên đá.
        for (const x of oDs) {
          const c = cauNhanDoi(x.nd);
          if (c) cau += ` ${so ? `${x.d.ten}: ${c}` : c.replace(/^./u, (k) => k.toLocaleUpperCase('vi'))}.`;
        }
      }
      baoThay(vung.nhin, cau);
    }

    function doiDa(d: DaGame, s?: DaGame | null) {
      const cuSo = so;
      da = d; so = s ?? null;
      if (!!cuSo !== !!so || !mod3D) dungLai();
      else {
        const ds = so ? [da, so] : [da];
        oDs.forEach((x, i) => {
          const m = ds[i]!;
          if (x.d.slug !== m.slug) { x.d = m; x.nd = null; void x.l3?.datDa(daLup(m)); }
          x.nhan.dat(m);
          x.nhan.el.hidden = !so;
        });
      }
      veBai();
      capNhat();
    }

    // 3D trước (nạp lười), chữ bài nguyên văn từ du-lieu-bao-the-goc.json khi có.
    if (co3D) {
      try {
        mod3D = await import('../../3d/xuong/lup.ts');
      } catch (e) {
        console.info('[xuong] kính lúp 3D không chạy', e);
        co3D = false;
      }
    }
    if (!co3D) { bc.khong3D(); bc.san.hidden = true; }
    if (!daHuy) dungLai();
    // nap.ts dùng import.meta.glob (Vite): nạp động để file này import được trong test node (khaiDo).
    void import('../nap.ts').then((m) => m.napBaoTheGoc()).then((bs) => {
      if (daHuy) return;
      baoTheGoc = bs.baoTheGoc;
      veBai();
    }).catch(() => { /* giữ chữ bản gọn */ });

    veBai();
    capNhat();
    return {
      doiDa,
      huy() {
        daHuy = true;
        ro.disconnect();
        for (const x of oDs) x.l3?.huy();
        bc.huy();
      },
    };
  },
};
export default dungCu;
