// Xưởng: đèn UV sóng dài / sóng ngắn (ke-hoach.md X1, dung-cu.md 3.8). Hộp tối: tắt đèn phòng, bật sóng dài hay
// sóng ngắn trên cùng viên đá, tắt UV để xem lân quang (chỉ khi bài ghi). Đá "So với…" đặt cạnh, cùng chịu một đèn.
// Phát quang lấy từ phatQuangUv của ban.ts (cùng quy tắc bàn thẩm định: chỉ sáng khi bài ghi sóng đó phát quang).
// Bài viết ghi "tuỳ mẫu" (lop null) thì không vẽ sáng. Cường độ theo chữ bài là quy ước trình bày;
// phòng sáng làm phát quang mờ đi cũng là minh hoạ. Không chấm: bảng "Đã soi" do người dùng tự điền khi bật từng sóng.
// Mở ở trạng thái đo được (v3 PD-1): hộp tối, đèn UV chưa bật. Bật đèn phòng nằm trong "Thử làm sai".
// 2D trước (SVG); sân khấu 3D (src/3d/ban/dung-cu/den-uv.ts + hieu-ung phát quang) tải lười và thay khi sẵn.
import type { DungCuXuong, NguCanhXuong, PhienDungCu, VungXuong } from '../hop-dong.ts';
import { lopTheoSong, type DaGame, type SongUV } from '../../game/kiem-dinh.ts';
import { phatQuangUv, tenMauPhatQuang, type CaBan, type PhatQuangUv } from '../../game/ban.ts';
import { baoThay, chuGiai, datBaiGhi } from '../khung.ts';
import { khaiDoUv, type TrangThaiUv } from '../doc-quang.ts';
import { chonMot, congTac, napCss, tao, thoat, vienDa } from '../can-do-2d.ts';
import { boChe, giamCD, hoaDau, moSanKhau, nhanMinhHoa, taoDaPhu, taoKhung, type DaPhu } from '../ba-chieu-x1.ts';
import type { SanKhau } from '../../3d/xuong/san-khau.ts';
import type { DenUv3D } from '../../3d/ban/dung-cu/den-uv.ts';
import type { HieuUng } from '../../3d/hieu-ung/index.ts';

type CheDo = 'tat' | SongUV;
type KetSong = {
  /** phat = bài ghi phát quang; tro = bài ghi trơ; tuy-mau = bài ghi tuỳ mẫu (không vẽ); chua-ghi = bài không ghi sóng này. */
  loai: 'phat' | 'tro' | 'tuy-mau' | 'chua-ghi';
  pq: PhatQuangUv | null;
  /** Có mẫu trơ (bài ghi "đến trơ"). */
  coTro: boolean;
  chu: string;
};

const TEN_SONG: Record<SongUV, string> = { dai: 'sóng dài', ngan: 'sóng ngắn' };
/** Phòng sáng: phát quang khó thấy (minh hoạ lý do dùng hộp tối). */
const HE_SO_PHONG_SANG = 0.35;

function docSong(d: DaGame, song: SongUV): KetSong {
  const lt = lopTheoSong(d, song);
  const chung = d.kiemDinh?.phatQuang;
  if (!lt) {
    return { loai: 'chua-ghi', pq: null, coTro: false, chu: chung?.chu ? boChe(chung.chu) : '' };
  }
  const lop = lt.lop;
  const chu = boChe(lt.chu ?? '');
  if (lop?.includes('phat-quang')) {
    // Ca giả tối thiểu: phatQuangUv chỉ đọc dapAn.kiemDinh và quanSat của sóng.
    const ca = { dapAn: d, quanSat: { phatQuangDai: 'phat-quang', phatQuangNgan: 'phat-quang' } } as unknown as CaBan;
    return { loai: 'phat', pq: phatQuangUv(ca, song), coTro: lop.includes('tro'), chu };
  }
  if (lop?.length === 1 && lop[0] === 'tro') return { loai: 'tro', pq: null, coTro: true, chu };
  return { loai: 'tuy-mau', pq: null, coTro: false, chu };
}

/** Chữ ngắn cho bảng "Đã soi" và Lịch sử. */
function tomSong(k: KetSong): string {
  if (k.loai === 'phat') {
    const mau = tenMauPhatQuang(k.chu) ?? 'sáng';
    return `${mau}${k.pq?.mucChu ? `, ${k.pq.mucChu}` : ''}${k.coTro ? ' (có mẫu trơ)' : ''}`;
  }
  if (k.loai === 'tro') return 'trơ';
  if (k.loai === 'tuy-mau') return 'tuỳ mẫu';
  return 'chưa có dữ liệu';
}

const CSS = `
.uv-bang{border-collapse:collapse;width:100%;font-size:.9rem;font-variant-numeric:tabular-nums}
.uv-bang th,.uv-bang td{text-align:left;padding:.35rem .4rem;border-top:1px solid var(--ke);vertical-align:top;line-height:1.45}
.uv-bang thead th{border-top:0;color:var(--phu);font-weight:400}
.uv-bang td i{display:inline-block;width:.8em;height:.8em;border-radius:50%;margin-right:.35em;vertical-align:-.05em}
.uv-bang td.uv-trong{color:var(--phu)}
`;

const dungCu: DungCuXuong = {
  khaiDo: khaiDoUv,
  async gan(vung: VungXuong, nc: NguCanhXuong): Promise<PhienDungCu> {
    napCss();
    if (!document.getElementById('uv-css')) document.head.append(tao('style', { id: 'uv-css', text: CSS }));
    let da = nc.da;
    let so = nc.so ?? null;
    let cheDo: CheDo = 'tat';
    let phongSang = !khaiDoUv.trangThaiDau.phongToi;
    let cauCu = '';
    let daHuy = false;
    /** slug → sóng đã soi (người dùng đã bật sóng đó khi đá đang đặt). */
    const daSoi = new Map<string, Set<SongUV>>();
    /** Lần tắt UV gần nhất (ms) và sóng trước đó: cho hình 2D lân quang. */
    let tatLuc = 0;
    let songTruoc: SongUV | null = null;
    let henLq = 0;

    // ---------- A ----------
    const kh = taoKhung(vung.nhin, 'Đá dưới đèn UV.');
    kh.phu.append(nhanMinhHoa('Độ sáng phát quang: minh hoạ'));

    // ---------- B ----------
    const chonDen = chonMot<CheDo>('uv-den', 'Đèn UV', [
      { gt: 'tat', chu: 'Tắt' }, { gt: 'dai', chu: 'Sóng dài' }, { gt: 'ngan', chu: 'Sóng ngắn' },
    ], cheDo, (v) => datCheDo(v));
    const nutPhong = congTac('Bật đèn phòng', (b) => { phongSang = b; apDen(); capNhat(); });
    nutPhong.dat(phongSang);
    const bang = tao('table', { class: 'uv-bang' });
    const sai = tao('fieldset', { class: 'xd-nhom' }, tao('legend', { text: 'Thử làm sai' }),
      tao('div', { class: 'x1-num' }, tao('div', { class: 'xd-hang' }, nutPhong.el),
        tao('p', { class: 'x1-chu', text: 'Phòng sáng thì ánh phát quang yếu bị lấn.' })));
    const num = tao('div', { class: 'x1-num' },
      tao('p', { class: 'x1-chu', text: 'Bắt đầu ở đây: bật Sóng dài, rồi Sóng ngắn, xem đá có sáng lên không.' }),
      chonDen.el,
      tao('section', { 'aria-label': 'Đã soi' }, tao('h3', { text: 'Đã soi' }), bang),
      tao('p', { class: 'x1-canh-bao', text: 'UV sóng ngắn hại mắt và da. Không nhìn thẳng vào đèn.' }),
      sai,
      tao('p', { class: 'x1-chu' }, 'Từ khó: ', chuGiai('phát quang', 'phat-quang'), ', ', chuGiai('lân quang', 'lan-quang'), ', ',
        chuGiai('sóng dài', 'uv-song-dai'), ', ', chuGiai('sóng ngắn', 'uv-song-ngan'), ', ', chuGiai('trơ', 'tro-uv'), '.'),
    );
    vung.num.append(num);

    // ---------- C ----------
    const svgVs = tao('div');
    const chuVs = tao('p', { class: 'x1-chu' });
    vung.viSao.append(tao('div', { class: 'x1-visao' }, svgVs, chuVs));

    const cacDa = () => [da, ...(so ? [so] : [])];

    function noi(c: string) {
      if (c === cauCu) return;
      cauCu = c;
      baoThay(vung.nhin, c);
    }

    function datCheDo(v: CheDo) {
      if (cheDo !== 'tat' && v === 'tat') {
        tatLuc = performance.now();
        songTruoc = cheDo;
        const tau = Math.max(0, ...cacDa().map((d) => docSong(d, songTruoc!).pq?.lanQuang?.tau ?? 0));
        clearTimeout(henLq);
        if (tau > 0) henLq = window.setTimeout(() => { if (!daHuy) capNhat(); }, tau * 3000 + 50);
      }
      cheDo = v;
      if (v !== 'tat') {
        let moi = false;
        for (const d of cacDa()) {
          const s = daSoi.get(d.slug) ?? new Set<SongUV>();
          if (!s.has(v)) { s.add(v); moi = true; }
          daSoi.set(d.slug, s);
        }
      }
      apDen();
      capNhat();
    }

    /** Báo khung trạng thái và câu Lịch sử; khung chỉ ghi khi khaiDoUv.daDo đúng (v3 PD-10). */
    function baoDo() {
      const s = daSoi.get(da.slug);
      const coDuLieu = docSong(da, 'dai').loai !== 'chua-ghi' || docSong(da, 'ngan').loai !== 'chua-ghi';
      const tt: TrangThaiUv = { coDuLieu, phongToi: !phongSang, song: cheDo };
      const phan = s?.size
        ? (['dai', 'ngan'] as SongUV[]).filter((x) => s.has(x)).map((x) => `${hoaDau(TEN_SONG[x])}: ${tomSong(docSong(da, x))}`)
        : [];
      nc.baoTrangThai(tt, phan.length ? `${phan.join('; ')}${phongSang ? ' (phòng sáng)' : ''}` : null);
    }

    function capNhat() {
      // Câu "Bạn đang thấy"
      if (cheDo === 'tat') {
        const lq = songTruoc && cacDa().some((d) => docSong(d, songTruoc!).pq?.lanQuang);
        noi(lq && performance.now() - tatLuc < 3000 ? 'Đèn UV tắt. Đá còn sáng mờ rồi tắt dần.' : phongSang ? 'Đèn UV tắt, đèn phòng bật.' : 'Hộp tối, đèn UV tắt.');
      } else {
        const phan = cacDa().map((d) => {
          const k = docSong(d, cheDo as SongUV);
          const ten = d.ten;
          if (k.loai === 'phat') return `${ten} phát quang ${tenMauPhatQuang(k.chu) ?? ''}`.trim();
          if (k.loai === 'tro') return `${ten} không sáng`;
          if (k.loai === 'tuy-mau') return `${ten}: bài ghi tuỳ mẫu`;
          return `${ten}: bài chưa ghi ${TEN_SONG[cheDo as SongUV]}`;
        });
        noi(`${hoaDau(TEN_SONG[cheDo])}${phongSang ? ', phòng sáng' : ''}. ${phan.join('; ')}.`);
      }
      veBang();
      veCau();
      if (!san) ve2D();
      veVs();
      baoDo();
    }

    function veBang() {
      const o = (d: DaGame, s: SongUV) => {
        if (!daSoi.get(d.slug)?.has(s)) return '<td class="uv-trong">chưa soi</td>';
        const k = docSong(d, s);
        const cham = k.pq ? `<i style="background:${k.pq.mau}"></i>` : '';
        return `<td>${cham}${thoat(hoaDau(tomSong(k)))}</td>`;
      };
      bang.innerHTML = `<thead><tr><th scope="col">Đá</th><th scope="col">Sóng dài</th><th scope="col">Sóng ngắn</th></tr></thead>
        <tbody>${cacDa().map((d) => `<tr><th scope="row">${thoat(d.ten)}</th>${o(d, 'dai')}${o(d, 'ngan')}</tr>`).join('')}</tbody>`;
    }

    /** Câu bài cho sóng đã soi, gập trong "Bài viết ghi gì" (v3 PD-2): người dùng nhìn đá trước, muốn thì mở đọc. */
    function veCau() {
      const ds: string[] = [];
      for (const d of cacDa()) {
        const s = daSoi.get(d.slug);
        if (!s) continue;
        const cau = new Set((['dai', 'ngan'] as SongUV[]).filter((x) => s.has(x)).map((x) => docSong(d, x).chu).filter(Boolean));
        for (const c of cau) ds.push(so ? `${d.ten}: “${c}”` : `“${c}”`);
      }
      if (ds.length) datBaiGhi(num, ds);
      else num.querySelector(':scope > .xg-bai-ghi')?.remove();
    }

    function mucSang(k: KetSong) {
      return k.pq ? k.pq.cuong * (phongSang ? HE_SO_PHONG_SANG : 1) : 0;
    }

    /** Hình 2D: đèn trên, đá dưới; nền tối khi tắt đèn phòng; quầng màu bài ghi khi phát quang. */
    function ve2D() {
      const ds = cacDa();
      const nen = phongSang ? '#2b3a46' : '#05080b';
      const mauDen = cheDo === 'dai' ? '#9a6bff' : cheDo === 'ngan' ? '#6fb0ff' : '#3a3d43';
      const da2 = ds.map((d, i) => {
        const x = ds.length === 1 ? 160 : i === 0 ? 105 : 215;
        let quang = '';
        let lq = 0;
        let mau = '';
        if (cheDo !== 'tat') {
          const k = docSong(d, cheDo);
          lq = mucSang(k);
          mau = k.pq?.mau ?? '';
        } else if (songTruoc && tatLuc && !giamCD()) {
          const k = docSong(d, songTruoc);
          if (k.pq?.lanQuang && performance.now() - tatLuc < k.pq.lanQuang.tau * 3000) { lq = 0.5 * (phongSang ? HE_SO_PHONG_SANG : 1); mau = k.pq.lanQuang.mau; }
        }
        if (lq > 0 && mau) quang = `<circle cx="${x}" cy="215" r="${(34 + lq * 24).toFixed(0)}" fill="${mau}" opacity="${(0.25 + lq * 0.5).toFixed(2)}" filter="url(#uv-mo)"/>`;
        const toi = !phongSang && lq === 0;
        return `${quang}${vienDa(x, 215, 66, toi ? '#1a2128' : lq > 0 ? mau : d.mau)}
          <text x="${x}" y="300" fill="#c9d4d9" font-size="12" text-anchor="middle">${thoat(d.ten)}</text>`;
      }).join('');
      const non = cheDo !== 'tat' ? `<polygon points="110,92 210,92 260,250 60,250" fill="${mauDen}" opacity="${phongSang ? 0.08 : 0.16}"/>` : '';
      kh.san.innerHTML = `<svg viewBox="0 0 320 320" aria-hidden="true"><defs><filter id="uv-mo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter></defs>
        <rect width="320" height="320" fill="${nen}"/>${non}
        <rect x="100" y="66" width="120" height="26" rx="8" fill="#3a3d43"/>
        <rect x="108" y="88" width="104" height="6" rx="2" fill="${mauDen}"/>
        ${da2}</svg>`;
    }

    function veVs() {
      const W = 320;
      const x = (nm: number) => 20 + ((nm - 220) / (420 - 220)) * (W - 40);
      const vach = (nm: number, ten: string, bat: boolean) =>
        `<line x1="${x(nm)}" y1="24" x2="${x(nm)}" y2="58" stroke="${bat ? '#0e6b5b' : '#8a9aa3'}" stroke-width="${bat ? 3 : 1.5}"/>
         <text x="${x(nm)}" y="74" font-size="11" text-anchor="middle" fill="#13212a">${ten}</text>`;
      svgVs.innerHTML = `<svg viewBox="0 0 ${W} 110" role="img" aria-label="Vị trí hai bước sóng UV so với ánh sáng nhìn thấy">
        <rect x="${x(400)}" y="30" width="${W - 20 - x(400)}" height="22" fill="url(#uv-nhin)"/>
        <defs><linearGradient id="uv-nhin"><stop offset="0" stop-color="#7b3fe4"/><stop offset="1" stop-color="#3f6fe4"/></linearGradient></defs>
        <line x1="20" y1="52" x2="${W - 20}" y2="52" stroke="#13212a"/>
        ${vach(254, 'sóng ngắn ~254 nm', cheDo === 'ngan')}${vach(366, 'sóng dài ~366 nm', cheDo === 'dai')}
        <text x="${W - 22}" y="96" font-size="11" text-anchor="end" fill="#52646b">ánh sáng nhìn thấy</text>
      </svg>`;
      chuVs.textContent = 'Mắt không thấy tia UV. Một số đá hấp thụ tia này rồi phát ra ánh sáng nhìn thấy, gọi là phát quang. Cùng một đá có thể phản ứng khác nhau dưới hai sóng. Phòng sáng thì ánh phát quang yếu bị lấn, nên phải xem trong hộp tối.';
    }

    // ---------- 3D ----------
    let san: SanKhau | null = null;
    let den: DenUv3D | null = null;
    let hu: HieuUng | null = null;
    let phu: DaPhu | null = null;
    let luot3 = 0;
    let goc: { den: [import('three').Light, number][]; mt: number; nen: number } | null = null;
    const XD = 0.6;
    const xDa = (i: number) => (so ? (i === 0 ? -XD : XD) : 0);
    const tiLe = () => (so ? 0.5 : 0.62);

    async function moSan() {
      const s = await moSanKhau(kh.san, {
        keo: 'quy-dao', nhan: 'Đá dưới đèn UV. Kéo để xoay quanh, phím mũi tên khi đang chọn.',
        quyDao: { ngang: 0.3, cao: 0.3 },
      }, () => daHuy);
      if (!s) return;
      try {
        const [mDen, mHu] = await Promise.all([import('../../3d/ban/dung-cu/den-uv.ts'), import('../../3d/hieu-ung/index.ts')]);
        if (daHuy) { s.huy(); return; }
        den = mDen.dungDenUv(s.nguCanh, s.vatLieu);
        s.datDungCu(den, { trangThai: 'dang-dung', viTri: [0, 1.55, 0.05] });
        const h = mHu.taoHieuUng(s.canh, { giam: giamCD(), bac: s.bac() });
        hu = h;
        s.them({ capNhat: (dt) => h.capNhat(dt), doiBac: (b) => h.datTuyChon?.({ bac: b }), huy: () => h.huy() });
      } catch (e) {
        console.info('[xuong] không tải được đèn UV 3D', e);
        s.huy();
        return;
      }
      san = s;
      kh.san.querySelector('svg')?.remove();
      await dung3D();
    }

    async function dung3D() {
      if (!san) return;
      const s = san;
      const lan = ++luot3;
      phu?.huy();
      phu = null;
      const [tren, p] = await Promise.all([
        s.datDa(da, { tiLe: tiLe(), nhuomNen: !so }),
        so ? taoDaPhu(s, so, { tiLe: tiLe() }) : Promise.resolve(null),
      ]);
      if (lan !== luot3 || daHuy) { p?.huy(); return; }
      phu = p;
      if (tren) tren.nhom.position.x = xDa(0);
      if (phu) phu.nhom.position.x = xDa(1);
      s.vuaKhung(null, 1.2, true);
      if (phu) {
        const T = await import('three');
        const hop = new T.Box3().setFromObject(den!.nhom).expandByObject(phu.nhom);
        if (tren) hop.expandByObject(tren.nhom);
        s.vuaKhung(hop, 1.15, true);
      }
      apDen();
    }

    /** Đèn phòng (đèn, môi trường, nền của sân khấu) và phát quang của từng đá. */
    function apDen() {
      if (!san || !den || !hu) return;
      const s = san;
      if (!goc) {
        const ds: [import('three').Light, number][] = [];
        s.canh.traverse((o) => { const l = o as import('three').Light; if (l.isLight) ds.push([l, l.intensity]); });
        goc = { den: ds, mt: s.canh.environmentIntensity, nen: s.canh.backgroundIntensity };
      }
      const k = phongSang ? 1 : 0.06;
      for (const [l, i] of goc.den) l.intensity = i * k;
      s.canh.environmentIntensity = goc.mt * (phongSang ? 1 : 0.08);
      s.canh.backgroundIntensity = goc.nen * (phongSang ? 1 : 0.2);
      const bat = cheDo !== 'tat';
      den.datUv(bat, bat ? cheDo as SongUV : (songTruoc ?? 'dai'));
      s.hauKy.datUv(bat && !phongSang);
      const vat: [DaGame, import('three').Object3D | undefined, import('../../3d/da/vat-lieu-da').VatLieuDaV14 | undefined][] = [
        [da, s.da()?.nhom, s.da()?.vatLieu],
        ...(so && phu ? [[so, phu.nhom, phu.vatLieu] as [DaGame, import('three').Object3D, import('../../3d/da/vat-lieu-da').VatLieuDaV14]] : []),
      ];
      for (const [d, nhom, vl] of vat) {
        if (!nhom) continue;
        const ks = bat ? docSong(d, cheDo as SongUV) : songTruoc ? docSong(d, songTruoc) : null;
        const pq = ks?.pq ? { mau: ks.pq.mau, cuong: mucSang(ks), lanQuang: ks.pq.lanQuang } : null;
        hu.phatQuangUv(nhom, pq, bat);
        vl?.datCheDo(bat ? 'uv' : 'thuong', { mauUv: bat && pq ? pq.mau : null });
      }
      s.ve();
    }

    // ---------- Khởi động ----------
    capNhat();
    void moSan();

    return {
      doiDa(d, sNew) {
        const doi = d.slug !== da.slug || (sNew?.slug ?? null) !== (so?.slug ?? null);
        da = d;
        so = sNew ?? null;
        if (cheDo !== 'tat') {
          for (const x of cacDa()) {
            const st = daSoi.get(x.slug) ?? new Set<SongUV>();
            st.add(cheDo);
            daSoi.set(x.slug, st);
          }
        }
        if (doi) void dung3D();
        capNhat();
      },
      huy() {
        daHuy = true;
        clearTimeout(henLq);
        luot3++;
        phu?.huy();
        phu = null;
        san?.huy();
        san = null;
        den = null;
        hu = null;
        kh.goc.remove();
        num.remove();
        vung.viSao.replaceChildren();
      },
    };
  },
};

export default dungCu;
