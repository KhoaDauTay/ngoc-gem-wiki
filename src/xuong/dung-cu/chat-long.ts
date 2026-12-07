// Xưởng: chất lỏng nặng (ke-hoach.md X1, dung-cu.md 3.6). Chọn lọ, thả đá chính và đá "So với…" cùng lúc, mỗi đá một
// lọ cùng chất lỏng, cạnh nhau. Danh sách lọ đọc từ dungCu.chatLong (dữ liệu game), khoảng tỷ trọng từ thongSo.tyTrong.
// Nổi / lơ lửng / chìm theo noiChim của ban.ts (cùng dung sai với bàn thẩm định). Khoảng bài ghi vắt qua mức lọ thì
// vẽ theo một số chọn trong chuỗi bài (tyTrongDaiDien) và ghi "tuỳ mẫu". Tốc độ chìm, màu chất lỏng là minh hoạ.
// 2D trước (sơ đồ lọ SVG); sân khấu 3D (src/3d/ban/dung-cu/chat-long.ts, mỗi đá một bản) tải lười và thay khi sẵn.
// K3 (co-che-moi.md mục 7): ?mo=<slug> mở chế độ lô: cả lô đá của một mỏ (lo-mo.ts, trang dựng sẵn lúc build từ
// trường `mo` của bài đá) thả cùng một lọ, tên từng đá hiện rõ, không chấm, không khay. Lô chỉ vẽ bằng sơ đồ 2D (lọ 3D
// của bàn thả một viên mỗi lần); lô không ghi Lịch sử (Lịch sử theo đá chính). Bỏ lô thì về hai đá như cũ.
import type { DungCuXuong, KhaiDo, NguCanhXuong, PhienDungCu, VungXuong } from '../hop-dong.ts';
import type { ChatLong, DaGame } from '../../game/kiem-dinh.ts';
import { noiChim, TEN_NOI, type KetQuaNoi } from '../../game/ban.ts';
import { baoThay, soDocTuCacLo } from '../khung.ts';
import { doiMau } from '../gia-dinh.ts';
import { chonMot, napCss, nut, soViet, tao, thoat, tyTrongDaiDien, vienDa } from '../can-do-2d.ts';
import { giamCD, moSanKhau, nhanMinhHoa, taoDaPhu, taoKhung, type DaPhu } from '../ba-chieu-x1.ts';
import type { SanKhau } from '../../3d/xuong/san-khau.ts';
import type { ChatLong3D } from '../../3d/ban/dung-cu/chat-long.ts';
import { chonLo, LO_TOI_THIEU, type LoMo } from '../lo-mo.ts';

/** Lô của mỏ trong ?mo=, từ dữ liệu trang [ma].astro (loMo, dựng lúc build). Không có thì null. */
function docLo(): LoMo | null {
  try {
    const nd = JSON.parse(document.getElementById('xg-du-lieu')?.textContent ?? '{}') as { loMo?: LoMo[] };
    return chonLo(new URLSearchParams(location.search), nd.loMo);
  } catch {
    return null;
  }
}

/** Ghi / bỏ ?mo= mà không thêm mục lịch sử trình duyệt. */
function ghiMo(mo: string | null) {
  const u = new URL(location.href);
  if (mo) u.searchParams.set('mo', mo); else u.searchParams.delete('mo');
  history.replaceState(history.state, '', u.pathname + u.search + u.hash);
}

type Ket = { ket: KetQuaNoi; tuyMau: boolean; chenh: number; tt: number } | null;

const so2 = (x: number) => soViet(x, 2);
const thuong = (s: string) => s.toLocaleLowerCase('vi');

/** Kết quả của đá trong lọ. null = bài không ghi tỷ trọng. */
function ketQua(d: DaGame, cl: ChatLong, dungSai: number): Ket {
  const t = d.thongSo.tyTrong;
  if (!t) return null;
  const a = noiChim(t.min, cl.tyTrong, dungSai);
  const b = noiChim(t.max, cl.tyTrong, dungSai);
  const dd = tyTrongDaiDien(d) ?? (t.min + t.max) / 2;
  if (a === b) return { ket: a, tuyMau: false, chenh: Math.abs(dd - cl.tyTrong), tt: dd };
  return { ket: noiChim(dd, cl.tyTrong, dungSai), tuyMau: true, chenh: Math.abs(dd - cl.tyTrong), tt: dd };
}

const CSS = `
.cl-ket{position:absolute;left:.6rem;right:.6rem;bottom:.6rem;margin:0;display:flex;flex-wrap:wrap;gap:.35rem .6rem;justify-content:center;pointer-events:none}
.cl-ket span{background:rgba(13,22,28,.75);color:#e6edf0;border-radius:6px;padding:.25rem .55rem;font-size:.85rem;line-height:1.4}
.cl-ket span b{font-weight:500;color:#fff}
.cl-lo{display:grid;gap:0}
`;

/** Trạng thái đo (v3 PD-10): đã đo = đá đã thả xong và có kết quả nổi / chìm. */
export type TrangThaiChatLong = { daTha: boolean; coKetQua: boolean };
export const khaiDoChatLong: KhaiDo<TrangThaiChatLong> = {
  trangThaiDau: { daTha: false, coKetQua: false },
  thaoTacDo: (t) => ({ ...t, daTha: true, coKetQua: true }),
  daDo: (t) => t.daTha && t.coKetQua,
};

const dungCu: DungCuXuong = {
  khaiDo: khaiDoChatLong,
  async gan(vung: VungXuong, nc: NguCanhXuong): Promise<PhienDungCu> {
    napCss();
    if (!document.getElementById('cl-css')) document.head.append(tao('style', { id: 'cl-css', text: CSS }));
    const dsLo = nc.duLieu.dungCu.chatLong.danhSach;
    const dungSai = nc.duLieu.dungCu.chatLong.dungSai;
    let da = nc.da;
    let so = nc.so ?? null;
    let loI = Math.max(0, dsLo.findIndex((c) => Math.abs(c.tyTrong - 3.33) < 0.05));
    let daTha = false;
    let dangTha = false;
    let daHuy = false;
    let cauCu = '';
    /** 2.9: các lần thả đá chính (lọ, kết quả) để suy ra số người dùng đọc được; xoá khi đổi đá chính. */
    let lanTha: { tyTrong: number; ket: KetQuaNoi }[] = [];
    const baoSo = () => nc.baoSoDoc?.(soDocTuCacLo(lanTha));
    // K3: lô của mỏ (chỉ đá có trong dữ liệu Xưởng); đủ đá thì mở sẵn chế độ lô.
    const loMo = docLo();
    const daLo = (loMo?.da ?? []).map((sl) => nc.duLieu.theoSlug.get(sl)).filter((d): d is DaGame => !!d && !!d.thongSo.tyTrong);
    let cheDoLo = !!loMo && daLo.length >= LO_TOI_THIEU;

    // ---------- A ----------
    const kh = taoKhung(vung.nhin, 'Lọ chất lỏng nặng và đá.');
    const ketEl = tao('p', { class: 'cl-ket', 'aria-hidden': 'true' });
    kh.phu.append(nhanMinhHoa('Màu chất lỏng, tốc độ chìm: minh hoạ'), ketEl);

    // ---------- B ----------
    const chonLo = chonMot<string>('cl-lo', 'Lọ chất lỏng', dsLo.map((c, i) => ({ gt: String(i), chu: `${c.ten} ${so2(c.tyTrong)}` })),
      String(loI), (v) => { loI = Number(v); void datLai(); });
    chonLo.el.classList.add('cl-lo');
    const chonCheDo = loMo && cheDoLo
      ? chonMot<'lo' | 'da'>('cl-che-do', 'Thả vào lọ', [
        { gt: 'lo', chu: `Cả lô mỏ ${loMo.ten} (${daLo.length} đá)` }, { gt: 'da', chu: 'Đá đang chọn' },
      ], 'lo', (v) => void doiCheDo(v === 'lo'))
      : null;
    const nutTha = nut('Thả đá', () => void tha(), 'xd-chinh');
    const nutVot = nut('Vớt đá ra', () => void datLai());
    const dsGhi = tao('ol', { class: 'x1-ghi', 'aria-label': 'Các lần thả' });
    // Mục "Đã thả" chỉ hiện từ lần thả đầu tiên (tiêu đề trống trước đó nói ngược dòng "chưa thả").
    const mucGhi = tao('section', { 'aria-label': 'Các lần thả' }, tao('h3', { text: 'Đã thả' }), dsGhi);
    mucGhi.hidden = true;
    const num = tao('div', { class: 'x1-num' },
      ...(chonCheDo ? [chonCheDo.el] : []),
      chonLo.el,
      tao('div', { class: 'xd-hang' }, nutTha, nutVot),
      mucGhi,
      tao('p', { class: 'x1-canh-bao', text: 'Phần lớn chất lỏng nặng là dung môi độc, dễ cháy. Dung dịch Clerici chỉ dùng trong phòng lab đủ trang bị.' }),
    );
    vung.num.append(num);

    // ---------- C ----------
    const svgVs = tao('div');
    const chuVs = tao('p', { class: 'x1-chu' });
    vung.viSao.append(tao('div', { class: 'x1-visao' }, tao('h3', { text: 'Thanh tỷ trọng' }), svgVs, chuVs));

    const cacDa = () => (cheDoLo ? daLo : [da, ...(so ? [so] : [])]);
    const lo = () => dsLo[loI]!;

    function noi(c: string) {
      if (c === cauCu) return;
      cauCu = c;
      baoThay(vung.nhin, c);
    }

    function capNhat() {
      const cl = lo();
      const ks = cacDa().map((d) => [d, ketQua(d, cl, dungSai)] as const);
      const coSo = ks.some(([, k]) => k);
      nutTha.disabled = !coSo || dangTha;
      nutTha.textContent = cheDoLo ? `Thả cả lô (${daLo.length} đá)` : so ? 'Thả hai đá' : 'Thả đá';
      nutVot.disabled = !daTha || dangTha;
      if (daTha && !dangTha) {
        ketEl.innerHTML = ks.map(([d, k]) => `<span>${thoat(d.ten)}: <b>${k ? TEN_NOI[k.ket] : 'bài chưa ghi tỷ trọng'}</b>${k?.tuyMau ? ' (tuỳ mẫu)' : ''}</span>`).join('');
        noi((cheDoLo && loMo ? `Lô mỏ ${loMo.ten}, lọ ${so2(cl.tyTrong)}: ` : '')
          + ks.map(([d, k]) => `${d.ten} ${k ? TEN_NOI[k.ket] : 'chưa có dữ liệu'}${k?.tuyMau ? ', tuỳ mẫu' : ''}`).join('; ')
          + (cheDoLo ? '.' : ` trong lọ ${so2(cl.tyTrong)}.`));
      } else {
        ketEl.innerHTML = '';
        const thieu = ks.filter(([, k]) => !k).map(([d]) => d.ten);
        noi(thieu.length ? `Bài chưa ghi tỷ trọng cho ${thieu.join(', ')}.`
          : cheDoLo && loMo ? `${daLo.length} đá của mỏ ${loMo.ten} đặt cạnh lọ ${so2(cl.tyTrong)}, chưa thả.`
            : `Đá đặt cạnh lọ ${so2(cl.tyTrong)}, chưa thả.`);
      }
      if (!san) ve2D(ks);
      veVs();
    }

    /**
     * K3: lô trong một lọ rộng. Mỗi đá một cột: chưa thả thì xếp hàng trên miệng lọ, thả rồi thì ở mặt / giữa / đáy;
     * tên đá dưới đáy lọ, so le hai hàng cho khỏi chồng chữ.
     */
    function ve2DLo(ks: (readonly [DaGame, Ket])[]) {
      const n = ks.length, W = 320, H = 340;
      const cl = lo();
      const x0 = 30, x1 = 290, y0 = 86, y1 = 270;
      const buoc = (x1 - x0 - 40) / Math.max(1, n - 1);
      const da2 = ks.map(([d, k], i) => {
        const x = n === 1 ? W / 2 : x0 + 20 + i * buoc;
        let y = y0 - 42;
        if (daTha && k) y = k.ket === 'noi' ? y0 + 18 : k.ket === 'lo-lung' ? (y0 + y1) / 2 + 8 : y1 - 12;
        const yTen = y1 + 26 + (i % 2) * 16;
        return `${vienDa(x, y, 26, d.mau)}
          <line x1="${x.toFixed(1)}" y1="${y1 + 6}" x2="${x.toFixed(1)}" y2="${yTen - 11}" stroke="rgba(201,212,217,.35)"/>
          <text x="${x.toFixed(1)}" y="${yTen}" fill="#e6edf0" font-size="12" text-anchor="middle">${thoat(d.ten)}</text>`;
      }).join('');
      kh.san.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <rect x="${x0}" y="${y0 - 20}" width="${x1 - x0}" height="${y1 - y0 + 26}" rx="12" fill="none" stroke="rgba(230,240,245,.6)" stroke-width="2"/>
        <rect x="${x0 + 4}" y="${y0}" width="${x1 - x0 - 8}" height="${y1 - y0 + 2}" rx="8" fill="rgba(241,238,230,.18)"/>
        <text x="${W / 2}" y="${y0 - 28 - 34}" fill="#e6edf0" font-size="13" text-anchor="middle">${so2(cl.tyTrong)}</text>
        ${da2}</svg>`;
    }

    /** Hình 2D: mỗi đá một lọ; đá ở cạnh lọ khi chưa thả, ở mặt / giữa / đáy sau khi thả. */
    function ve2D(ks: (readonly [DaGame, Ket])[]) {
      if (cheDoLo) { ve2DLo(ks); return; }
      const n = ks.length, W = 320, H = 320;
      const cl = lo();
      const parts = ks.map(([d, k], i) => {
        const cx = n === 1 ? W / 2 : W / 2 + (i === 0 ? -70 : 70);
        const y0 = 70, y1 = 270;
        let y = y1 + 22, x = cx + 58;
        if (daTha && k) { x = cx; y = k.ket === 'noi' ? y0 + 22 : k.ket === 'lo-lung' ? (y0 + y1) / 2 + 20 : y1 - 12; }
        return `<rect x="${cx - 42}" y="${y0 - 20}" width="84" height="${y1 - y0 + 26}" rx="10" fill="none" stroke="rgba(230,240,245,.6)" stroke-width="2"/>
          <rect x="${cx - 38}" y="${y0}" width="76" height="${y1 - y0 + 2}" rx="6" fill="rgba(241,238,230,.18)"/>
          <text x="${cx}" y="${y0 - 28}" fill="#e6edf0" font-size="13" text-anchor="middle">${so2(cl.tyTrong)}</text>
          ${vienDa(x, y, 30, d.mau)}
          <text x="${cx}" y="${H - 6}" fill="#c9d4d9" font-size="12" text-anchor="middle">${thoat(d.ten)}</text>`;
      }).join('');
      kh.san.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${parts}</svg>`;
    }

    /** Thanh tỷ trọng: vạch các lọ, khoảng bài ghi của từng đá; lọ đang chọn tô đậm. */
    function veVs() {
      const ds = cacDa().filter((d) => d.thongSo.tyTrong);
      const vals = [...dsLo.map((c) => c.tyTrong), ...ds.flatMap((d) => [d.thongSo.tyTrong!.min, d.thongSo.tyTrong!.max])];
      const lo0 = Math.floor((Math.min(...vals) - 0.1) * 10) / 10, hi0 = Math.ceil((Math.max(...vals) + 0.1) * 10) / 10;
      const W = 320, L = 16, R = W - 16;
      const x = (v: number) => L + ((v - lo0) / (hi0 - lo0)) * (R - L);
      const vach = dsLo.map((c, i) => {
        const chon = i === loI;
        return `<line x1="${x(c.tyTrong).toFixed(1)}" y1="22" x2="${x(c.tyTrong).toFixed(1)}" y2="${48 + ds.length * 22}" stroke="${chon ? '#0e6b5b' : '#c5cfcb'}" stroke-width="${chon ? 2 : 1}"/>
          <text x="${x(c.tyTrong).toFixed(1)}" y="16" font-size="11" text-anchor="middle" fill="${chon ? '#0e6b5b' : '#52646b'}">${so2(c.tyTrong)}</text>`;
      }).join('');
      const thanh = ds.map((d, i) => {
        const t = d.thongSo.tyTrong!;
        const y = 44 + i * 22;
        const a = x(t.min), b = Math.max(x(t.max), a + 4);
        return `<rect x="${(a - 2).toFixed(1)}" y="${y - 6}" width="${(b - a + 4).toFixed(1)}" height="12" rx="6" fill="${thoat(d.mau)}" stroke="#13212a" stroke-width=".8" ${i && !cheDoLo ? 'stroke-dasharray="3 2"' : ''}/>
          <text x="${Math.min(b + 6, R - 2).toFixed(1)}" y="${y + 4}" font-size="11" fill="#13212a" text-anchor="${b + 60 > R ? 'end' : 'start'}">${thoat(d.ten)} ${thoat(t.goc)}</text>`;
      }).join('');
      const h = 60 + ds.length * 22;
      svgVs.innerHTML = `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="Thanh tỷ trọng: các lọ và khoảng tỷ trọng của đá">
        <line x1="${L}" y1="30" x2="${R}" y2="30" stroke="#13212a"/>${vach}${thanh}</svg>`;
      chuVs.textContent = 'Đá nằm bên trái vạch lọ thì nổi, bên phải thì chìm, trùng vạch thì lơ lửng. Chênh càng nhiều, đá chìm hay nổi càng nhanh.';
    }

    // ---------- 3D ----------
    let san: SanKhau | null = null;
    let THREE: typeof import('three') | null = null;
    let lo3: ChatLong3D[] = [];
    let phu: DaPhu | null = null;
    let dungLo: typeof import('../../3d/ban/dung-cu/chat-long.ts').dungChatLong | null = null;
    let luot3 = 0;
    const X_LO = 0.62;
    const xLo = (i: number) => (so ? (i === 0 ? -X_LO : X_LO) : 0);

    async function moSan() {
      const s = await moSanKhau(kh.san, {
        keo: 'quy-dao', nhan: 'Lọ chất lỏng nặng. Kéo để xoay quanh, phím mũi tên khi đang chọn.',
        quyDao: { ngang: 0.25, cao: 0.28 },
      }, () => daHuy);
      if (!s) return;
      try {
        const [t3, m] = await Promise.all([import('three'), import('../../3d/ban/dung-cu/chat-long.ts')]);
        if (daHuy) { s.huy(); return; }
        THREE = t3;
        dungLo = m.dungChatLong;
      } catch (e) {
        console.info('[xuong] không tải được mô hình chất lỏng nặng', e);
        s.huy();
        return;
      }
      san = s;
      kh.san.querySelector('svg')?.remove();
      await dung3D();
    }

    /** Dựng lại lọ và đá theo đá hiện tại (gọi khi mở sân khấu và khi đổi đá). */
    async function dung3D() {
      if (!san || !THREE || !dungLo) return;
      const lan = ++luot3;
      const s = san;
      for (const l of lo3) l.xongNgay();
      // Lọ: bản thứ nhất là dụng cụ chính của sân khấu, bản thứ hai (khi có đá so) do file này giữ.
      while (lo3.length > 1) {
        const l = lo3.pop()!;
        l.nhom.removeFromParent();
        goPhu?.();
        goPhu = null;
        l.huy();
      }
      if (!lo3[0]) {
        lo3[0] = dungLo(s.nguCanh, s.vatLieu);
        s.datDungCu(lo3[0], { trangThai: 'dang-dung' });
      }
      if (so) {
        const l2 = dungLo(s.nguCanh, s.vatLieu);
        l2.datTrangThai('dang-dung');
        s.canh.add(l2.nhom);
        goPhu = s.them(l2);
        lo3[1] = l2;
      }
      lo3.forEach((l, i) => l.nhom.position.set(xLo(i), 0, 0));
      dungCoc();
      phu?.huy();
      phu = null;
      const [tren, p] = await Promise.all([
        s.datDa(da, { tiLe: 0.26, bong: false, viTri: [xLo(0) + 0.5, 0.3, 0.55] }),
        so ? taoDaPhu(s, so, { tiLe: 0.26, viTri: [xLo(1) + 0.5, 0.3, 0.55] }) : Promise.resolve(null),
      ]);
      if (lan !== luot3 || daHuy) { if (p && p !== phu) p.huy(); return; }
      phu = p;
      choDaCho();
      const hop = new THREE.Box3();
      for (const l of lo3) hop.expandByObject(l.nhom);
      s.vuaKhung(hop, 1.15, true);
      void tren;
    }
    let goPhu: (() => void) | null = null;

    function dungCoc() {
      const cl = lo();
      for (const l of lo3) l.dungCoc([so2(cl.tyTrong)], [cl.chietSuat ?? null]);
      san?.ve();
    }

    /** Đá về chỗ chờ: trước lọ, bên phải, đáy chạm sàn. */
    function choDaCho() {
      const ds: { nhom: import('three').Group; nuaCao: number }[] = [];
      const t = san?.da();
      if (t) ds.push({ nhom: t.nhom, nuaCao: t.nuaCao });
      if (phu) ds.push({ nhom: phu.nhom, nuaCao: phu.nuaCao });
      ds.forEach((d, i) => {
        d.nhom.position.set(xLo(i) + 0.48, d.nuaCao * 0.26, 0.62);
        d.nhom.scale.setScalar(0.26);
        d.nhom.rotation.set(0, 0, 0);
      });
      san?.ve();
    }

    /** K3: bỏ sân khấu 3D (vào chế độ lô: lọ 3D thả một viên mỗi lần, lô vẽ bằng sơ đồ 2D). */
    function tat3D() {
      luot3++;
      for (const l of lo3) l.xongNgay();
      phu?.huy();
      phu = null;
      goPhu?.();
      goPhu = null;
      if (lo3[1]) { lo3[1].nhom.removeFromParent(); lo3[1].huy(); }
      lo3 = [];
      san?.huy();
      san = null;
    }

    /** K3: đổi giữa lô của mỏ và đá đang chọn. Kết quả đang hiện bỏ (đá về cạnh lọ). */
    async function doiCheDo(laLo: boolean) {
      if (laLo === cheDoLo) return;
      cheDoLo = laLo;
      ghiMo(laLo && loMo ? loMo.slug : null);
      dangTha = false;
      daTha = false;
      if (laLo) { tat3D(); capNhat(); return; }
      capNhat();
      if (!san) await moSan();
    }

    // ---------- Thao tác ----------
    async function tha() {
      if (dangTha) return;
      const cl = lo();
      dangTha = true;
      daTha = false;
      capNhat();
      const ks = cacDa().map((d) => ketQua(d, cl, dungSai));
      if (san && THREE && lo3.length) {
        for (const l of lo3) l.xongNgay();
        choDaCho();
        const vat = [san.da(), phu];
        const hua = ks.map((k, i) => {
          const v = vat[i];
          const l = lo3[i];
          if (!k || !v || !l) return Promise.resolve(true);
          return l.tha(0, k.ket, v.nhom, undefined, {
            dayVat: v.nuaCao, daDich: new THREE!.Vector3(), daDung: false, chenh: k.chenh, tyTrongLong: cl.tyTrong,
          });
        });
        await Promise.all(hua);
      } else if (!giamCD()) {
        await new Promise((r) => setTimeout(r, 250));
      }
      if (daHuy) return;
      dangTha = false;
      daTha = true;
      capNhat();
      const tom = cacDa().map((d, i) => {
        const k = ks[i];
        return k ? `${i ? thuong(d.ten) : d.ten} ${TEN_NOI[k.ket]}${k.tuyMau ? ' (tuỳ mẫu)' : ''}` : null;
      }).filter(Boolean).join(', ');
      dsGhi.append(tao('li', { text: `${cheDoLo && loMo ? `Lô mỏ ${loMo.ten}, ` : ''}${cl.ten} ${so2(cl.tyTrong)}: ${tom}` }));
      mucGhi.hidden = false;
      // K3: lô không ghi Lịch sử, không báo số đọc (cả hai theo đá chính).
      if (cheDoLo) return;
      if (ks[0]) { lanTha.push({ tyTrong: cl.tyTrong, ket: ks[0].ket }); baoSo(); }
      nc.baoTrangThai({ daTha: true, coKetQua: !!ks[0] } satisfies TrangThaiChatLong,
        ks[0] ? `${cl.ten} ${so2(cl.tyTrong)}: ${TEN_NOI[ks[0].ket]}${ks[0].tuyMau ? ' (tuỳ mẫu)' : ''}` : null);
    }

    async function datLai() {
      for (const l of lo3) l.xongNgay();
      dangTha = false;
      daTha = false;
      dungCoc();
      choDaCho();
      capNhat();
    }

    // ---------- Khởi động ----------
    capNhat();
    if (!cheDoLo) void moSan();

    return {
      doiDa(d, s) {
        const doi = d.slug !== da.slug || (s?.slug ?? null) !== (so?.slug ?? null);
        // Mẫu giả định đổi tỷ trọng: cùng viên 3D (không dựng lại) nhưng là mẫu mới (bỏ các lần thả cũ).
        const doiDaChinh = doiMau(da, d);
        da = d;
        so = s ?? null;
        daTha = false;
        dangTha = false;
        if (cheDoLo && doi) {
          // Chọn đá khác ở ô chọn: người dùng muốn xem đá đó, rời lô.
          chonCheDo?.dat('da');
          void doiCheDo(false);
        }
        if (doi) void dung3D();
        if (doiDaChinh) { lanTha = []; baoSo(); }
        capNhat();
      },
      huy() {
        daHuy = true;
        luot3++;
        phu?.huy();
        phu = null;
        goPhu?.();
        if (lo3[1]) { lo3[1].nhom.removeFromParent(); lo3[1].huy(); }
        lo3 = [];
        san?.huy();
        san = null;
        kh.goc.remove();
        num.remove();
        vung.viSao.replaceChildren();
      },
    };
  },
};

export default dungCu;
