// Xưởng: kính hiển vi (ke-hoach.md X4, dung-cu.md 3.2). Nơi "soi bao thể": không hỏi đáp, người dùng tự đổi đèn,
// lấy nét theo lớp sâu, ngâm đá, rồi đối chiếu với chữ bài và ảnh trong bài (link).
// 3D: sân khấu Xưởng (src/3d/xuong/san-khau.ts) + lớp bao thể theo độ sâu (src/3d/da/bao-the.ts, lop-bao-the.ts),
// mọi thứ three.js import động trong gan(). Hình bao thể suy từ chữ bài (kieuBaoThe của ban.ts), chỉ minh hoạ.
// Kiểu đèn và việc ngâm đá theo bảng chiếu sáng của bài Kiểm định 1 và mục "Soi bao thể thế nào" của Kiểm định 6.
// Không in số đo nào ngoài độ phóng 10×–90× bài ghi; chất lỏng ngâm không ghi chiết suất (bài chưa có nguồn).
// K2 (co-che-moi.md mục 7): chiếu ngang có hướng đèn riêng (HUONG_XIEN, đèn rọi từ bên phải ngang tầm đá) đưa vào
// bao thể bằng datHuongDen: vệt sáng trên kim, tơ và chỗ loé của vết lành, loé màu, vết nứt đổi theo đèn một bên.
// Bọt khí không có vệt phản xạ theo đèn, nên bao-the.ts thêm datLoeBotTheoDen (mặc định 0, bàn không gọi): mép bọt
// phía đèn loé lên. Trường tối, trường sáng trả về hướng mặc định (null) và tắt loé bọt: hình hai kiểu đèn đó không đổi.
import type { DungCuXuong, KhaiDo, PhienDungCu } from '../hop-dong.ts';
import type { BienThe, DaGame } from '../../game/kiem-dinh.ts';
import { kieuBaoThe, type KieuBaoThe } from '../../game/ban.ts';
import { lopNet } from '../../3d/da/lop-bao-the.ts';
import { baoThay, datBaiGhi } from '../khung.ts';
import { chonMot, congTac, h, napCss, thanhTruot } from '../quang-2d.ts';

type Den = 'toi' | 'sang' | 'xien';
type Mau = { id: string; ten: string; kieu: KieuBaoThe[]; chu: string[]; loai: 'tu-nhien' | 'tong-hop' | 'xu-ly' };

const TEN_DEN: Record<Den, string> = { toi: 'trường tối', sang: 'trường sáng', xien: 'chiếu ngang' };
/** Câu "thấy rõ gì" theo bảng chiếu sáng của bài Kiểm định 1 (diễn lại ý, không chép). */
const Y_DEN: Record<Den, string> = {
  toi: 'Trường tối: đèn chiếu từ bên dưới quanh viền, nền đen. Bao thể bắt sáng nên hiện sáng trên nền tối. Kiểu soi dùng nhiều nhất.',
  sang: 'Trường sáng: đèn chiếu thẳng từ dưới lên xuyên qua đá. Bao thể chặn ánh sáng nên hiện tối; vân tăng trưởng cong dễ thấy hơn.',
  xien: 'Chiếu ngang: đèn bút hay sợi quang rọi từ một bên. Bọt khí và bao thể nhỏ loé lên ở phía đèn.',
};
const TEN_LOP = ['lớp nông', 'lớp giữa', 'lớp sâu'] as const;
const TEN_KIEU: Record<KieuBaoThe, string> = {
  kim: 'kim, tơ', 'kim-uon': 'kim uốn lượn', bot: 'bọt khí', 'tinh-the': 'tinh thể', 'van-tay': 'vân tay',
  'van-cong': 'vân cong', 'vet-nut': 'vết nứt', 'loe-mau': 'loé màu', 'mau-tu': 'màu tụ', 'dom-den': 'đốm đen',
  'lop-ghep': 'mặt ghép', luoi: 'lưới ô', 'tan-du': 'tàn dư trợ dung',
  'dai-mau-thang': 'dải màu thẳng', 'la-sen': 'lá sen', 'ba-pha': 'ba pha', 'hai-pha': 'hai pha', ong: 'ống tăng trưởng',
  'tinh-the-am': 'tinh thể âm', 'vanh-sao-tho': 'vành sao Thổ',
};
const BAI_BAO_THE = [
  { ten: 'Bao thể theo loại đá và theo mỏ', href: '/chu-de/bao-the-theo-da-va-theo-mo/' },
  { ten: 'Bao thể đá tự nhiên và đá tổng hợp', href: '/chu-de/bao-the-tu-nhien-va-tong-hop/' },
  { ten: 'Bao thể: dấu hiệu xử lý', href: '/chu-de/bao-the-dau-hieu-xu-ly/' },
];

/**
 * Hướng tới đèn của chiếu ngang trong hệ máy quay (x phải, y lên, máy nhìn −z): đèn bút rọi từ bên phải, gần ngang
 * tầm đá (khác HUONG_DEN_BUT.toi, đèn trường tối chếch từ dưới sau đá). Cùng phía với vệt sáng CSS .xh-den. Quy ước
 * trình bày.
 */
export const HUONG_XIEN: readonly [number, number, number] = [0.95, 0.12, 0.29];

const AN_TEN = /\(ẩn tên\)/u;
const NET_DAU = 22;
const PHONG_DAU = 10;
/** Cự ly máy quay theo độ phóng (quy ước trình bày: 10× thấy cả viên, 90× chỉ một vùng nhỏ). */
const cachTheoPhong = (x: number) => 6.5 * (10 / x) ** 0.75;
const phongTheoCach = (c: number) => 10 * (6.5 / c) ** (1 / 0.75);
const giamChuyenDong = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const hoa = (s: string) => s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);

/** Mẫu soi được của một đá: tự nhiên (bao thể bài ghi) và các biến thể có dấu hiệu dưới kính phóng đại. */
function cacMau(d: DaGame, baoTheGoc: string[] | null): Mau[] {
  const kd = d.kiemDinh;
  const chuTN = (baoTheGoc?.length ? baoTheGoc : kd?.baoThe) ?? [];
  const kieuTN = kieuBaoThe(d.kiemDinh?.baoThe ?? []);
  const ds: Mau[] = [{ id: 'tu-nhien', ten: 'Tự nhiên', kieu: kieuTN, chu: chuTN, loai: 'tu-nhien' }];
  const bt: BienThe[] = d.nguonGoc?.bienThe ?? [];
  for (const b of bt) {
    if (b.loai !== 'tong-hop' && b.loai !== 'xu-ly') continue;
    const dh = b.dauHieu.filter((x) => x.dungCu === 'kinhLup');
    if (!dh.length) continue;
    const vet = kieuBaoThe(dh.map((x) => x.chu), true);
    if (!vet.length) continue;
    const kieu = b.loai === 'tong-hop' ? vet : [...new Set([...kieuTN, ...vet])];
    ds.push({ id: b.id, ten: b.ten, kieu, chu: dh.map((x) => x.chuGoc || x.chu), loai: b.loai });
  }
  return ds;
}

const CSS = `
.xh-goc{position:absolute;inset:0;overflow:hidden;border-radius:10px}
.xh-thi-kinh{position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle closest-side at 50% 50%,transparent 0 90%,rgba(6,10,14,.82) 95%,#060a0e 100%)}
.xh-nhung{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle closest-side at 50% 55%,rgba(150,190,205,.16),rgba(120,165,185,.08) 80%,transparent 92%)}
.xh-goc[data-nhung] .xh-nhung{opacity:1}
.xh-den{position:absolute;inset:0;pointer-events:none;opacity:0}
.xh-goc[data-den=xien] .xh-den{opacity:1;background:radial-gradient(ellipse 55% 30% at 100% 52%,rgba(255,244,214,.20),transparent 70%)}
.xh-goc[data-den=toi] .xh-den{opacity:1;background:radial-gradient(circle closest-side at 50% 50%,transparent 70%,rgba(220,232,240,.10) 86%,transparent 92%)}
.xh-nhan{position:absolute;left:.75rem;top:.6rem;margin:0;font-size:.85rem;line-height:1.4;color:#d9e2e6;pointer-events:none}
.xh-goi-y{position:absolute;left:.75rem;right:.75rem;bottom:.6rem;margin:0;font-size:.85rem;line-height:1.4;color:#d9e2e6;pointer-events:none}
.xh-loi{position:absolute;inset:0;display:grid;place-items:center;padding:1.5rem;text-align:center;line-height:1.6;color:#d9e2e6}
.xh-lop-hang{display:flex;align-items:center;gap:.5rem;margin:.1rem 0 0;font-size:.85rem;color:var(--phu,#52646b)}
.xh-lop{flex:1;display:flex;gap:.3rem;margin:0;padding:0;list-style:none}
.xh-lop li{flex:1;text-align:center;padding:.1rem;border-radius:2px;background:var(--nen,#f2f4f1);transition:background-color .2s}
.xh-lop li[data-net]{background:var(--muc,#13212a);color:#fff;border-color:var(--muc,#13212a)}
@media (prefers-reduced-motion:reduce){.xh-lop li{transition:none}}
.xh-ds{margin:0;padding-left:1.1rem;display:grid;gap:.35rem;font-size:.92rem;line-height:1.6}
.xh-kieu{display:flex;flex-wrap:wrap;gap:.3rem;margin:0;padding:0;list-style:none}
.xh-kieu li{font-size:.85rem;padding:.15rem .55rem;border-radius:12px;background:var(--nen,#f2f4f1);border:1px solid var(--ke,#c5cfcb)}
.xh-visao h3{margin:.4rem 0 .1rem;font:500 1rem/1.4 var(--serif,serif)}
.xh-visao a{color:var(--lien-ket,#0e6b5b);text-decoration:none}
`;
function napCssRieng() {
  if (document.getElementById('xh-css')) return;
  document.head.append(h('style', { id: 'xh-css', text: CSS }));
}

/** Trạng thái đo (v3 PD-10): đã đo = người dùng đã chỉnh núm và đang có một lớp bao thể nét trên đá có hình. */
export type TrangThaiHienVi = { daChinhTay: boolean; coLopNet: boolean; coHinh: boolean };
export const khaiDoHienVi: KhaiDo<TrangThaiHienVi> = {
  // Mở ở nét lệch (NET_DAU): vặn núm lấy nét là thao tác đo.
  trangThaiDau: { daChinhTay: false, coLopNet: false, coHinh: true },
  thaoTacDo: (t) => ({ ...t, daChinhTay: true, coLopNet: true }),
  daDo: (t) => t.daChinhTay && t.coLopNet && t.coHinh,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoHienVi,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    napCssRieng();
    let daChinh = nc.da;
    let daSo = nc.so ?? null;
    let dangSoi: 'da' | 'so' = 'da';
    const daHien = () => (dangSoi === 'so' && daSo ? daSo : daChinh);
    let den: Den = 'toi';
    let nhung = false;
    let net = NET_DAU;
    let phong = PHONG_DAU;
    let mau: Mau[] = [];
    let mauChon = 'tu-nhien';
    // ?mau=<id biến thể> (Bàn nuôi tinh thể) hoặc tong-hop|xu-ly: mở sẵn mẫu đó, chỉ lần đầu.
    let muonLoai = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('mau');
    let daChinhTay = false;
    let daHuy = false;
    let cauThay = '';
    let goc: Record<string, string[]> | null = null; // bao thể chưa che tên (du-lieu-bao-the-goc.json), tải khi cần

    // ---------- A ----------
    const khungA = h('div', { class: 'xh-goc', 'data-den': den });
    const lopNhung = h('div', { class: 'xh-nhung', 'aria-hidden': 'true' });
    const lopDen = h('div', { class: 'xh-den', 'aria-hidden': 'true' });
    const thiKinh = h('div', { class: 'xh-thi-kinh', 'aria-hidden': 'true' });
    const nhanA = h('p', { class: 'xh-nhan', 'aria-hidden': 'true' });
    const goiY = h('p', { class: 'xh-goi-y', text: 'Kéo ngang để xoay đá trên kẹp.' });
    vung.nhin.append(khungA);

    // ---------- B ----------
    const vungSoi = h('div', {});
    /** Nhóm "Đang soi" (chỉ khi có đá "So với…"): đổi viên trên kẹp, giữ đèn và núm. */
    function veSoi() {
      vungSoi.hidden = !daSo; // fieldset .xq-chon có display:flex nên ẩn ở vỏ ngoài
      if (!daSo) { vungSoi.replaceChildren(); return; }
      const c = chonMot<'da' | 'so'>('Đang soi', [{ gt: 'da', chu: daChinh.ten }, { gt: 'so', chu: daSo.ten }], dangSoi, (v) => {
        dangSoi = v;
        daChinhTay = true;
        void doiMau(true);
      });
      vungSoi.replaceChildren(c.el);
    }
    veSoi();
    const chonDen = chonMot<Den>('Kiểu đèn', [
      { gt: 'toi', chu: 'Trường tối' }, { gt: 'sang', chu: 'Trường sáng' }, { gt: 'xien', chu: 'Chiếu ngang' },
    ], den, (v) => { den = v; daChinhTay = true; apDen(); capNhat(); });
    const nutNhung = congTac('Ngâm đá trong chất lỏng', nhung, (v) => { nhung = v; daChinhTay = true; apDen(); capNhat(); });
    // Dải chỉ báo (không bấm được): lớp nào đang nét thì tô đậm. Nhãn "Lớp nét" để khỏi nhầm là nút.
    const lopEl = h('div', { class: 'xh-lop-hang', 'aria-hidden': 'true' }, h('span', { text: 'Lớp nét' }),
      h('ol', { class: 'xh-lop' }, ...TEN_LOP.map((t) => h('li', { text: hoa(t.replace('lớp ', '')) }))));
    const trNet = thanhTruot({
      nhan: 'Lấy nét', min: 0, max: 100, buoc: 1, gt: net,
      hien: (v) => { const i = lopNet(v, 50); return i == null ? 'chưa nét lớp nào' : `nét ở ${TEN_LOP[i]}`; },
      doi: (v) => { net = v; daChinhTay = true; apNet(); capNhat(); },
    });
    const trPhong = thanhTruot({
      nhan: 'Độ phóng', min: 10, max: 90, buoc: 5, gt: phong,
      hien: (v) => `${Math.round(v)}×`, doc: (v) => `${Math.round(v)} lần`,
      doi: (v) => { phong = v; daChinhTay = true; apPhong(false); capNhat(); },
    });
    const vungMau = h('div', {});
    vung.num.append(h('div', { class: 'xq-num' },
      vungSoi, vungMau, chonDen.el,
      h('div', { class: 'xq-hang' }, nutNhung.el, h('span', { class: 'xq-chu', text: 'Bớt loá mặt đá, nhìn vào trong rõ hơn.' })),
      h('div', {}, trNet.el, lopEl), trPhong.el,
    ));

    // ---------- C ----------
    const yDen = h('p', { class: 'xq-chu' });
    const yNhung = h('p', { class: 'xq-chu' });
    const tieuDeBai = h('p', { class: 'xq-chu' });
    const dsChu = h('ul', { class: 'xh-ds' });
    const dsKieu = h('ul', { class: 'xh-kieu', 'aria-label': 'Hình đang vẽ' });
    const linkDa = h('a', {});
    vung.viSao.append(h('div', { class: 'xq-visao xh-visao' },
      yDen, yNhung,
      h('p', { class: 'xq-chu', text: 'Bao thể nằm ở nhiều độ sâu. Mỗi vị trí núm lấy nét chỉ làm rõ một lớp; vặn qua lại để thấy lớp nông, giữa, sâu.' }),
      h('p', { class: 'xq-chu' }, 'Ảnh bao thể thật: ', linkDa, '.'),
      h('h3', { text: 'Đọc thêm' }),
      h('ul', { class: 'xh-ds' }, ...BAI_BAO_THE.map((b) => h('li', {}, h('a', { href: b.href, text: b.ten })))),
    ));

    // ---------- 3D (tải lười) ----------
    type SK = import('../../3d/xuong/san-khau.ts').SanKhau;
    type BT = import('../../3d/da/bao-the.ts').BaoTheV14;
    let san: SK | null = null;
    let bt: BT | null = null;
    let goBt: (() => void) | null = null;
    let nhomBt: import('three').Group | null = null;
    let mtGoc = 1;
    let nenGoc: unknown = null;
    let lib: {
      taoSanKhau: typeof import('../../3d/xuong/san-khau.ts').taoSanKhau;
      taoBaoThe: typeof import('../../3d/da/bao-the.ts').taoBaoThe;
      hatGiong: typeof import('../../3d/hop-dong.ts').hatGiong;
      THREE: typeof import('three');
    } | null = null;
    let luotDa = 0;

    try {
      const [sk, b, hd, THREE] = await Promise.all([
        import('../../3d/xuong/san-khau.ts'), import('../../3d/da/bao-the.ts'), import('../../3d/hop-dong.ts'), import('three'),
      ]);
      if (daHuy) return { huy() {} };
      lib = { taoSanKhau: sk.taoSanKhau, taoBaoThe: b.taoBaoThe, hatGiong: hd.hatGiong, THREE };
      san = sk.taoSanKhau(khungA, {
        keo: 'da', san: false,
        nhan: 'Đá dưới kính hiển vi. Kéo ngang hoặc phím mũi tên để xoay đá.',
        quyDao: { nhin: [0, 0.55, 0], ngang: 0, cao: 1.22, cach: cachTheoPhong(phong) },
        gioiHan: { caoMin: 1.22, caoMax: 1.22, cachMin: cachTheoPhong(90) * 0.95, cachMax: cachTheoPhong(10) * 1.05 },
      });
      mtGoc = san.canh.environmentIntensity;
      nenGoc = san.canh.background;
      san.on('quy-dao', (q) => {
        // Ctrl + cuộn / chụm hai ngón trên sân khấu cũng đổi độ phóng: giữ thanh trượt khớp.
        const p = Math.min(90, Math.max(10, phongTheoCach(q.cach)));
        if (Math.abs(p - phong) > 0.5) { phong = p; trPhong.dat(Math.round(p / 5) * 5, p); daChinhTay = true; capNhat(); }
      });
      khungA.append(lopNhung, lopDen, thiKinh, nhanA, goiY);
    } catch (e) {
      console.info('[xuong hien-vi] không dựng được 3D', e);
      san = null;
      khungA.append(h('p', { class: 'xh-loi', text: 'Máy này chưa chạy được hình 3D. Chữ bài về bao thể vẫn ở mục "Vì sao".' }));
    }

    function apDen() {
      khungA.dataset.den = den;
      if (nhung) khungA.dataset.nhung = ''; else delete khungA.dataset.nhung;
      yDen.textContent = Y_DEN[den];
      yNhung.textContent = nhung
        ? 'Đang ngâm: chất lỏng làm giảm phản xạ trên mặt đá, nên nhìn vào bên trong dễ hơn.'
        : 'Thử ngâm đá: chất lỏng làm giảm phản xạ trên mặt đá.';
      if (!san || !lib) return;
      const T = lib.THREE;
      san.canh.background = den === 'sang' ? new T.Color('#e8e6de') : (nenGoc as typeof san.canh.background);
      const heDen = den === 'sang' ? 0.7 : den === 'toi' ? 0.55 : 0.8;
      san.canh.environmentIntensity = mtGoc * heDen * (nhung ? 0.3 : 1);
      const v = san.da()?.vatLieu.vatLieu;
      if (v) v.specularIntensity = nhung ? 0.2 : 1;
      if (bt) {
        bt.datTruong(den === 'sang' ? 'sang' : 'toi');
        bt.datHuongDen?.(den === 'xien' ? HUONG_XIEN : null);
        bt.datLoeBotTheoDen?.(den === 'xien' ? 1 : 0);
        bt.datHien(den === 'toi' ? (nhung ? 0.9 : 0.75) : den === 'xien' ? 1 : nhung ? 0.95 : 0.8);
      }
      san.ve();
    }
    function apNet() {
      const i = lopNet(net, 50);
      lopEl.querySelectorAll<HTMLElement>('li').forEach((li, k) => { if (k === i) li.dataset.net = ''; else delete li.dataset.net; });
      bt?.datTieuCu(net);
      san?.ve();
    }
    function apPhong(tucThi: boolean) {
      san?.datQuyDao({ cach: cachTheoPhong(phong) }, tucThi || giamChuyenDong());
    }

    function veVungMau() {
      vungMau.replaceChildren();
      if (mau.length < 2) return;
      const c = chonMot<string>('Mẫu', mau.map((m) => ({ gt: m.id, chu: m.ten })), mauChon, (v) => {
        mauChon = v;
        daChinhTay = true;
        void dungBaoThe();
        veChu();
        capNhat();
      });
      vungMau.append(c.el);
    }

    function veChu() {
      const d = daHien();
      const m = mau.find((x) => x.id === mauChon) ?? mau[0];
      tieuDeBai.textContent = m && m.loai !== 'tu-nhien' ? `Dấu hiệu của ${m.ten}:` : `Bao thể của ${d.ten}:`;
      const chu = m?.chu ?? [];
      dsChu.replaceChildren(...(chu.length ? chu : ['Bài chưa ghi bao thể cho đá này.']).map((s) => h('li', { text: s })));
      const k = m?.kieu ?? [];
      dsKieu.replaceChildren(...(k.length ? k.map((x) => h('li', { text: TEN_KIEU[x] })) : [h('li', { text: 'chưa vẽ được từ chữ bài' })]));
      datBaiGhi(vung.num, [tieuDeBai, dsChu,
        h('p', { class: 'xq-minh-hoa', text: 'Hình đang vẽ (minh hoạ dựng từ chữ bài, không phải ảnh thật):' }), dsKieu]);
      linkDa.href = `/da/${d.slug}/`;
      linkDa.textContent = `bài ${d.ten}`;
      nhanA.textContent = m && m.loai !== 'tu-nhien' ? m.ten : d.ten;
    }

    /** Dựng lại lớp bao thể theo mẫu đang chọn. */
    async function dungBaoThe() {
      if (!san || !lib) return;
      goBt?.(); goBt = null;
      bt?.huy(); bt = null;
      const tren = san.da();
      if (!tren) return;
      const m = mau.find((x) => x.id === mauChon) ?? mau[0];
      const ts = tren.ts;
      if (!nhomBt || nhomBt.parent !== tren.xoay) {
        nhomBt = new lib.THREE.Group();
        nhomBt.position.copy(tren.mesh.position); // toạ độ khối như mesh (bao-the.ts tính theo khoi.dinh)
        tren.xoay.add(nhomBt);
      }
      const seed = [...`${tren.slug}:${m?.id ?? ''}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
      bt = lib.taoBaoThe(san.nguCanh, m?.kieu ?? [], ts.catKhaiRo ?? false, tren.khoi, lib.hatGiong(seed), ts.mau, {
        ri: ts.ior, luongChiet: ts.luongChiet, nhanDoi: ts.nhanDoi,
      });
      nhomBt.add(bt.nhom);
      goBt = san.them(bt);
      bt.datTieuCu(net);
      apDen();
      try { await bt.chuanBi(); } catch { /* vẽ thẳng */ }
      san.ve();
    }

    async function doiMau(doiDaTren: boolean) {
      const d = daHien();
      mau = cacMau(d, goc?.[d.slug] ?? null);
      if (muonLoai) {
        const m = mau.find((x) => x.id === muonLoai) ?? mau.find((x) => x.loai === muonLoai);
        if (m) mauChon = m.id;
        muonLoai = null;
      }
      if (!mau.some((m) => m.id === mauChon)) mauChon = 'tu-nhien';
      veVungMau();
      veChu();
      capNhat();
      // Chữ bản gọn đã che tên đá: tải du-lieu-bao-the-goc.json một lần để hiện nguyên văn.
      const canGoc = !goc && mau.some((m) => m.chu.some((s) => AN_TEN.test(s)));
      if (canGoc) {
        // nap.ts dùng import.meta.glob (Vite): nạp động để file này import được trong test node (khaiDo).
        import('../nap.ts').then((m) => m.napBaoTheGoc()).then((bs) => {
          if (daHuy) return;
          goc = bs.baoTheGoc;
          const dd = daHien();
          mau = cacMau(dd, goc[dd.slug] ?? null);
          veVungMau();
          veChu();
        }).catch(() => { /* giữ chữ đã che */ });
      }
      if (!san || !doiDaTren) return;
      const lan = ++luotDa;
      goBt?.(); goBt = null;
      bt?.huy(); bt = null;
      nhomBt = null;
      const tren = await san.datDa(d, { bong: false });
      if (lan !== luotDa || daHuy || !tren) return;
      san.datQuyDao({ nhin: [0, tren.nhom.position.y, 0] }, true);
      apPhong(true);
      await dungBaoThe();
    }

    function capNhat() {
      const d = daHien();
      const m = mau.find((x) => x.id === mauChon) ?? mau[0];
      const i = lopNet(net, 50);
      const coHinh = !!m?.kieu.length;
      const cau = !coHinh
        ? `${d.ten}: chưa vẽ được bao thể từ chữ bài.`
        : i == null
          ? `${hoa(TEN_DEN[den])}${nhung ? ', đá ngâm' : ''}: bao thể còn nhoè, vặn núm lấy nét.`
          : `${hoa(TEN_DEN[den])}${nhung ? ', đá ngâm' : ''}: ${TEN_LOP[i]} nét. Bao thể ${den === 'sang' ? 'hiện tối trên nền sáng' : 'hiện sáng trên nền tối'}.`;
      if (cau !== cauThay) { cauThay = cau; baoThay(vung.nhin, cau); }
      // Lịch sử: khung ghi khi daDo đúng, gom các lần báo liền nhau và chỉ ghi khi câu đổi.
      const t: TrangThaiHienVi = { daChinhTay, coLopNet: i != null, coHinh };
      const tom = khaiDoHienVi.daDo(t) && m
        ? `${m.loai !== 'tu-nhien' ? m.ten : d.ten}, ${Math.round(phong)}×, ${TEN_DEN[den]}${nhung ? ', ngâm' : ''}: ${m.kieu.slice(0, 3).map((k) => TEN_KIEU[k]).join('; ')}`
        : null;
      nc.baoTrangThai(t, tom);
    }

    apDen();
    apNet();
    await doiMau(true);

    return {
      doiDa(d, so) {
        const doiChinh = d.slug !== daChinh.slug;
        const truoc = daHien().slug;
        daChinh = d;
        daSo = so ?? null;
        if (!daSo) dangSoi = 'da';
        veSoi();
        const doiTren = daHien().slug !== truoc;
        if (doiChinh) mauChon = 'tu-nhien';
        void doiMau(doiTren);
      },
      huy() {
        daHuy = true;
        luotDa++;
        goBt = null; bt = null; // san.huy() huỷ mọi phần đã them()
        san?.huy();
        san = null;
      },
    };
  },
};

export default dungCu;
