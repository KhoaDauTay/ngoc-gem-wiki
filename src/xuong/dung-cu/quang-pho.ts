// Xưởng: kính quang phổ cầm tay (ke-hoach.md X3, docs/game/v16-dac-ta.md C1, dung-cu.md 3.9).
// Dải 400–700 nm (tới 720 khi bài ghi vạch quá 700). Chỉ vẽ vạch mà bài ghi cho đá đó (DaGame.quangPho, đọc bằng doc-quang.ts);
// vạch bài ghi kèm "có thể" chỉ vẽ khi người dùng bật; đá chưa có dữ liệu thì thị kính tối và ghi "Bài chưa ghi quang phổ".
// Mở ở trạng thái đo được (v3 PD-1): đèn 45°, khe vừa, nền nhung. Nền phản quang nằm trong "Thử làm sai".
// Cách chiếu theo bài Kiểm định 5: đèn 45° vào phần đáy, kính 45° phía đối diện, nền nhung đen.
// Độ sáng theo góc đèn và khe, độ nhoè theo khe là quy ước trình bày (doc-quang.ts), không phải số đo.
import type { DungCuXuong, PhienDungCu } from '../hop-dong.ts';
import type { DaGame } from '../../game/kiem-dinh.ts';
import { baoThay, chuGiai, datBaiGhi } from '../khung.ts';
import {
  doNhoeKhe, doSangGoc, doSangKhe, GOC_DEN_QP, KHE_DAU_QP, khaiDoQuangPho, moTaPho, netVe, phoCuaDa, phoRo, tenKhe, tomPho,
  type PhoBai, type TrangThaiQuangPho,
} from '../doc-quang.ts';
import { chonMot, congTac, h, mauSong, napCss, phong, taoCanvas, thanhTruot } from '../quang-2d.ts';
import { napCss as napCssXd } from '../can-do-2d.ts';

type LoaiKinh = 'lang-kinh' | 'cach-tu';
type Nen = 'nhung' | 'phan-quang';
const GOC_BAI = GOC_DEN_QP; // góc chiếu và góc kính, theo bài Kiểm định 5
const doSang = (goc: number, khe: number) => doSangGoc(goc) * doSangKhe(khe);
const doNhoe = doNhoeKhe;

function truc(loai: LoaiKinh, max: number) {
  // Lăng kính: vùng lam trải rộng, vùng đỏ dồn lại (bài Kiểm định 5); cách tử: trải đều.
  const a = 1 / 400 ** 2, b = 1 / max ** 2;
  return {
    x: (nm: number) => (loai === 'cach-tu' ? (nm - 400) / (max - 400) : (a - 1 / nm ** 2) / (a - b)),
    nm: (x: number) => (loai === 'cach-tu' ? 400 + x * (max - 400) : 1 / Math.sqrt(a - x * (a - b))),
  };
}

type TrangThai = { pho: PhoBai | null; mo: boolean };

const dungCu: DungCuXuong = {
  khaiDo: khaiDoQuangPho,
  async gan(vung, nc): Promise<PhienDungCu> {
    napCss();
    napCssXd();
    let da = nc.da;
    let so = nc.so ?? null;
    let cacPho = phoCuaDa(da);
    let chon = 0;
    let goc = khaiDoQuangPho.trangThaiDau.goc;
    let khe = KHE_DAU_QP;
    let kinh: LoaiKinh = 'lang-kinh';
    let nen: Nen = 'nhung';
    let coRao = false;
    let daChinh = false; // người dùng đã chạm núm chưa (khaiDo: chỉ ghi Lịch sử sau khi đã đo)
    let cauCu = '';

    // ---------- A ----------
    const khung = h('div', {
      class: 'xq-khung', tabindex: 0, role: 'group',
      'aria-label': 'Thị kính quang phổ. Mũi tên trái phải mở rộng hay khép khe sáng, lên xuống chỉnh góc đèn.',
    });
    vung.nhin.append(khung);
    const cvA = taoCanvas(khung, veA);

    // ---------- B ----------
    const truGoc = thanhTruot({
      nhan: 'Góc đèn', min: 10, max: 80, buoc: 1, gt: goc, hien: (v) => `${v}°`, doc: (v) => `${v} độ`,
      doi: (v) => { goc = v; daChinh = true; capNhat(); },
    });
    const truKhe = thanhTruot({
      nhan: 'Khe sáng', min: 0, max: 100, buoc: 1, gt: khe,
      hien: (v) => tenKhe(v), doc: (v) => `khe ${tenKhe(v)}, ${v} trên 100`,
      doi: (v) => { khe = v; daChinh = true; capNhat(); },
    });
    const chonKinh = chonMot<LoaiKinh>('Loại kính', [
      { gt: 'lang-kinh', chu: 'Lăng kính, có thang' },
      { gt: 'cach-tu', chu: 'Cách tử, không thang' },
    ], kinh, (v) => { kinh = v; daChinh = true; capNhat(); });
    const nutNen = congTac('Đặt đá trên nền phản quang', false, (v) => { nen = v ? 'phan-quang' : 'nhung'; daChinh = true; capNhat(); });
    const vungPho = h('div', { class: 'xq-truot' });
    const vungChu = h('div', { class: 'xq-truot' });
    const nutRao = congTac('Hiện cả vạch bài ghi "có thể"', coRao, (v) => { coRao = v; daChinh = true; capNhat(); });
    const hangRao = h('div', { class: 'xq-truot' }, nutRao.el,
      h('p', { class: 'xq-chu', text: 'Vạch bài ghi kèm "có thể", "đôi khi", "thường": có viên thấy, có viên không.' }));
    const goiY = h('p', { class: 'xq-chu', text: 'Bắt đầu ở đây: tìm vạch tối trên dải màu, rồi mở rộng hay khép khe sáng để so.' });
    const sai = h('fieldset', { class: 'xd-nhom' }, h('legend', { text: 'Thử làm sai' }),
      h('div', { class: 'xq-num' }, h('div', { class: 'xq-hang' }, nutNen.el),
        h('p', { class: 'xq-chu', text: 'Nền sáng hắt ánh trắng vào kính, phổ nhoà đi.' })));
    const tuKho = h('p', { class: 'xq-chu' }, 'Từ khó: ', chuGiai('quang phổ hấp thụ', 'quang-pho-hap-thu'), '.');
    const numQP = h('div', { class: 'xq-num' }, goiY, truKhe.el, truGoc.el, chonKinh.el, vungPho, vungChu, hangRao, sai, tuKho);
    vung.num.append(numQP);

    // ---------- C ----------
    const visao = h('div', { class: 'xq-visao' });
    vung.viSao.append(visao);
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 320 200');
    svg.setAttribute('role', 'img');
    visao.append(svg, h('p', { class: 'xq-chu', text: 'Đá úp mặt bàn trên nền. Đèn chiếu vào phần đáy, ánh sáng đi quãng dài trong đá rồi tới kính ở phía đối diện.' }));

    function phoDangXem(): PhoBai | null {
      return cacPho[chon] ?? cacPho[0] ?? null;
    }

    function veChonPho() {
      vungPho.replaceChildren();
      if (cacPho.length > 1) {
        const c = chonMot<string>(`Mẫu theo bài (${da.ten})`, cacPho.map((p, i) => ({
          gt: String(i), chu: p.nhan ? p.nhan.charAt(0).toLocaleUpperCase('vi') + p.nhan.slice(1) : 'Chung',
        })), String(chon), (v) => { chon = Number(v); capNhat(); });
        vungPho.append(c.el);
      }
    }
    function veChuBai() {
      vungChu.replaceChildren();
      const p = phoDangXem();
      const ghiChu = p ? [p.chu, p.khongChanDoan ? 'Theo bài, phổ này không đủ để nhận ra đá.' : ''].filter(Boolean) : [];
      if (ghiChu.length) datBaiGhi(numQP, ghiChu);
      else numQP.querySelector(':scope > .xg-bai-ghi')?.remove();
      if (!p) vungChu.append(h('p', { class: 'xq-chu', text: `Bài chưa ghi quang phổ cho ${da.ten.toLocaleLowerCase('vi')}.` }));
    }
    function veNutRao() {
      const p = phoDangXem();
      hangRao.hidden = !p?.vach.some((v) => v.rao);
    }

    function trangThai(): TrangThai & { cau: string } {
      const p = phoDangXem();
      const sang = doSang(goc, khe);
      const nhoe = doNhoe(khe);
      if (!p) return { pho: null, mo: true, cau: 'Bài chưa ghi quang phổ cho đá này.' };
      if (sang < 0.4) return { pho: p, mo: false, cau: 'Phổ tối, khó thấy màu.' };
      const truocNen = nen === 'phan-quang' ? 'Nền phản quang làm phổ nhoà, dễ thấy vạch giả. ' : '';
      const ve = netVe(p, coRao);
      if (!ve.length) {
        const vi = p.kieu === 'khong' ? 'Dải liền, không có vạch tối: bài ghi không có phổ đặc trưng.'
          : p.kieu === 'rao' ? 'Bài chỉ ghi vạch kèm "có thể", đang ẩn.'
          : 'Bài chỉ tả bằng chữ, chưa ghi số nm: không vẽ vạch.';
        return { pho: p, mo: false, cau: truocNen + vi };
      }
      if (nhoe > 2.6) return { pho: p, mo: false, cau: `${truocNen}Phổ sáng nhưng vạch nhoè.` };
      if (kinh === 'cach-tu') {
        return { pho: p, mo: false, cau: `${truocNen}Thấy vạch tối, nhưng kính này không có thang nên không đọc được số nm.` };
      }
      // Chưa chỉnh núm nào: chỉ nói có vạch, không đọc số nm hộ (người dùng tự dò trên thang).
      if (!daChinh) return { pho: p, mo: false, cau: `${truocNen}Có vạch tối trên dải màu. Đọc vị trí của chúng trên thang nm bên dưới.` };
      return { pho: p, mo: false, cau: truocNen + moTaPho(p, coRao) + (coRao && p.vach.some((v) => v.rao) ? ' Có cả vạch bài ghi "có thể".' : '') };
    }

    function capNhat() {
      cvA.ve();
      veC();
      const t = trangThai();
      if (t.cau !== cauCu) { cauCu = t.cau; baoThay(vung.nhin, t.cau); }
      baoDo();
    }

    /** Báo khung trạng thái và câu Lịch sử; khung chỉ ghi khi khaiDoQuangPho.daDo đúng (v3 PD-10). */
    function baoDo() {
      const p = phoDangXem();
      const tt: TrangThaiQuangPho = { coDuLieu: !!p, goc, khe, daChinh };
      let chu: string | null = null;
      if (p && phoRo(goc, khe)) {
        const tom = kinh === 'cach-tu' && netVe(p, coRao).length
          ? 'thấy vạch, kính cách tử không đọc được số'
          : tomPho(p, coRao);
        chu = `${p.nhan ? `${p.nhan}: ` : ''}${tom}${nen === 'phan-quang' ? ' (nền phản quang)' : ''}`;
      }
      nc.baoTrangThai(tt, chu);
    }

    function veA(ctx: CanvasRenderingContext2D, w: number, hh: number) {
      ctx.fillStyle = '#10171c';
      ctx.fillRect(0, 0, w, hh);
      const ds: { ten: string; pho: PhoBai | null }[] = [{ ten: da.ten, pho: phoDangXem() }];
      if (so) ds.push({ ten: so.ten, pho: phoCuaDa(so)[0] ?? null });
      const le = 16;
      const max = Math.max(700, ...ds.flatMap((d) => d.pho?.vach.map((v) => v.den) ?? []).filter((x) => x <= 720).map((x) => (x > 700 ? 720 : 700)));
      const tr = truc(kinh, max);
      const cao = Math.min(110, (hh - 90) / ds.length - 46);
      const tong = ds.length * (cao + 64);
      let y = Math.max(20, (hh - tong) / 2);
      ds.forEach((d, i) => {
        ctx.font = phong(14, 500);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#e8eef1';
        if (ds.length > 1) ctx.fillText(d.ten, le, y);
        veDai(ctx, le, y + 8, w - le * 2, cao, d.pho, tr, max, i === 0);
        y += cao + 64;
      });
      if (!ds[0].pho) {
        ctx.fillStyle = '#d9e2e6';
        ctx.font = phong(15, 400);
        ctx.textAlign = 'center';
        ctx.fillText('Bài chưa ghi quang phổ cho đá này.', w / 2, hh - 24);
      }
    }

    function veDai(
      ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, cao: number,
      p: PhoBai | null, tr: ReturnType<typeof truc>, max: number, chinh: boolean,
    ) {
      const sang = p ? doSang(goc, khe) : 0.08;
      const nhoe = doNhoe(khe);
      const phanQuang = nen === 'phan-quang';
      const W = Math.max(1, Math.round(w));
      // Hấp thụ theo cột điểm ảnh.
      const hap = new Float32Array(W);
      const cot = (nm: number) => tr.x(nm) * W;
      for (const v of p ? netVe(p, coRao) : []) {
        if (v.kieu === 'vung') {
          const a = cot(400), b = cot(v.mo ?? v.den), c = cot(v.den);
          for (let i = Math.max(0, Math.floor(a)); i < Math.min(W, Math.ceil(c)); i++) {
            const k = i <= b ? 1 : 1 - (i - b) / Math.max(1, c - b);
            hap[i] = Math.max(hap[i], k * v.manh * (v.rao ? 0.6 : 1));
          }
        } else {
          // Vạch hẹp ~2px, dải ~ rộng hơn (kiểu nét, không phải độ rộng đo được).
          const a = cot(v.tu), b = cot(v.den);
          // Màn hẹp (điện thoại): vạch hẹp dày hơn chút cho khỏi chìm.
          const nua = v.kieu === 'vach' ? (W < 520 ? 1.7 : 1.1) : Math.max(4, W * 0.012);
          for (let i = Math.max(0, Math.floor(a - nua * 2)); i < Math.min(W, Math.ceil(b + nua * 2)); i++) {
            const d = i < a ? a - i : i > b ? i - b : 0;
            const k = Math.exp(-((d / nua) ** 2));
            hap[i] = Math.max(hap[i], k * v.manh * (v.rao ? 0.6 : 1));
          }
        }
      }
      // Làm nhoè theo khe sáng.
      const sig = nhoe;
      const r = Math.ceil(sig * 2.5);
      const nhan: number[] = [];
      let tongK = 0;
      for (let k = -r; k <= r; k++) { const g = Math.exp(-(k * k) / (2 * sig * sig)); nhan.push(g); tongK += g; }
      const mo = new Float32Array(W);
      for (let i = 0; i < W; i++) {
        let s = 0;
        for (let k = -r; k <= r; k++) s += hap[Math.min(W - 1, Math.max(0, i + k))] * nhan[k + r];
        mo[i] = s / tongK;
      }
      const sau = phanQuang ? 0.42 : 0.94;
      const mu = phanQuang ? 0.22 : 0;
      for (let i = 0; i < W; i++) {
        const nm = tr.nm((i + 0.5) / W);
        const [R, G, B] = mauSong(nm);
        const f = sang * (1 - mo[i] * sau);
        const c = (v: number) => Math.round(Math.min(255, v * f + 255 * mu * sang));
        ctx.fillStyle = `rgb(${c(R)},${c(G)},${c(B)})`;
        ctx.fillRect(x0 + i, y0, 1.02, cao);
      }
      // Viền thị kính
      ctx.strokeStyle = chinh ? 'rgba(255,255,255,.45)' : 'rgba(255,255,255,.3)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x0 - 0.5, y0 - 0.5, W + 1, cao + 1);
      // Thang nm: chỉ kính lăng kính có thang (bài Kiểm định 5).
      ctx.font = phong(12, 400);
      ctx.textAlign = 'center';
      if (kinh === 'lang-kinh') {
        ctx.strokeStyle = 'rgba(255,255,255,.6)';
        ctx.fillStyle = '#cfd9dd';
        for (let nm = 400; nm <= max; nm += 10) {
          const x = x0 + tr.x(nm) * W;
          ctx.beginPath();
          ctx.moveTo(x, y0 + cao + 2);
          ctx.lineTo(x, y0 + cao + (nm % 50 === 0 ? 10 : 5));
          ctx.stroke();
        }
        // Thang lăng kính dồn ở vùng đỏ: đi từ cuối dải về đầu, bỏ nhãn chen nhau.
        let nhanCuoi = 1e9;
        for (let nm = Math.floor(max / 50) * 50; nm >= 400; nm -= 50) {
          const x = x0 + tr.x(nm) * W;
          if (nhanCuoi - x < 34) continue;
          ctx.fillText(String(nm), x, y0 + cao + 24);
          nhanCuoi = x;
        }
        ctx.textAlign = 'right';
        ctx.fillText('nm', x0 + W, y0 + cao + 40);
      } else {
        ctx.fillStyle = '#9fb0b7';
        ctx.textAlign = 'left';
        ctx.fillText('Kính cách tử: không có thang', x0, y0 + cao + 20);
      }
      const bang = !p || netVe(p, coRao).length || p.kieu === 'khong' ? ''
        : p.kieu === 'rao' ? 'Chỉ có vạch bài ghi "có thể" (đang ẩn)' : 'Bài chỉ tả bằng chữ, chưa ghi số nm';
      if (bang && sang >= 0.4) {
        ctx.fillStyle = 'rgba(16,23,28,.7)';
        ctx.fillRect(x0, y0 + cao / 2 - 14, W, 28);
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.font = phong(13, 400);
        ctx.fillText(bang, x0 + W / 2, y0 + cao / 2 + 4);
      }
    }

    function veC() {
      // Mặt cắt: nền, đá úp, đèn bên trái theo góc người dùng đặt, kính 45° bên phải.
      const NEN_Y = 160, CX = 160;
      const a = (goc * Math.PI) / 180;
      const trung = Math.abs(goc - GOC_BAI) <= 6;
      const den = { x: CX - Math.sin(a) * 120, y: 100 - Math.cos(a) * 80 };
      const vao = { x: CX - 22, y: 112 };
      const ra = { x: CX + 22, y: 112 };
      const huong = { x: Math.sin(a), y: -Math.cos(a) * 0.67 };
      const kinhX = CX + Math.sin(Math.PI / 4) * 120, kinhY = 100 - Math.cos(Math.PI / 4) * 80;
      const dai = trung ? Math.hypot(kinhX - ra.x, kinhY - ra.y) - 12 : 95;
      const cuoi = trung ? { x: kinhX - 8, y: kinhY + 8 } : { x: ra.x + huong.x * dai, y: ra.y + huong.y * dai };
      const mauDa = da.mau;
      const chan = !trung;
      const nenMau = nen === 'nhung' ? '#0b0f12' : '#d7dde0';
      const len = Math.hypot(cuoi.x - ra.x, cuoi.y - ra.y) || 1;
      const px = (-(cuoi.y - ra.y) / len) * 7, py = ((cuoi.x - ra.x) / len) * 7;
      svg.innerHTML = `
        <title>Đèn chiếu ${goc} độ vào phần đáy; ${trung ? 'ánh sáng tới kính' : 'ánh sáng không tới kính'}</title>
        <rect x="0" y="${NEN_Y}" width="320" height="40" fill="${nenMau}"/>
        <text x="8" y="${NEN_Y + 26}" fill="${nen === 'nhung' ? '#c9d4d9' : '#13212a'}" font-size="12">${nen === 'nhung' ? 'nhung đen' : 'nền phản quang'}</text>
        <polygon points="${CX - 46},${NEN_Y} ${CX + 46},${NEN_Y} ${CX + 56},${NEN_Y - 14} ${CX},${NEN_Y - 72} ${CX - 56},${NEN_Y - 14}"
          fill="${mauDa}" fill-opacity=".55" stroke="rgba(255,255,255,.8)" stroke-width="1.2"/>
        <text x="${CX}" y="${NEN_Y + 26}" fill="#c9d4d9" font-size="12" text-anchor="middle">mặt bàn úp xuống</text>
        <line x1="${den.x}" y1="${den.y}" x2="${vao.x}" y2="${vao.y}" stroke="#f3ecd8" stroke-width="2"/>
        <polyline points="${vao.x},${vao.y} ${CX},${NEN_Y - 6} ${ra.x},${ra.y}" fill="none" stroke="#f3ecd8" stroke-width="1.6" stroke-dasharray="4 3"/>
        <line x1="${ra.x}" y1="${ra.y}" x2="${cuoi.x}" y2="${cuoi.y}" stroke="${chan ? '#8a969c' : '#f3ecd8'}" stroke-width="2"/>
        ${chan ? `<line x1="${cuoi.x - px}" y1="${cuoi.y - py}" x2="${cuoi.x + px}" y2="${cuoi.y + py}" stroke="#8a969c" stroke-width="2"/>` : ''}
        <g transform="translate(${den.x} ${den.y}) rotate(${goc + 90})">
          <rect x="-16" y="-9" width="32" height="18" rx="4" fill="#f6f019" stroke="#13212a"/>
        </g>
        <text x="${Math.max(10, den.x - 14)}" y="${den.y - 16}" fill="#f6f019" font-size="13">đèn ${goc}°</text>
        <g transform="translate(${kinhX} ${kinhY}) rotate(-45)">
          <rect x="-8" y="-24" width="16" height="48" rx="3" fill="#52646b" stroke="#e4ebee"/>
        </g>
        <text x="${kinhX - 4}" y="${kinhY - 30}" fill="#e4ebee" font-size="13" text-anchor="middle">kính ${GOC_BAI}°</text>`;
    }

    // ---------- Bàn phím trên vùng nhìn ----------
    const phim = (e: KeyboardEvent) => {
      const lon = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        khe = Math.max(0, Math.min(100, khe + (e.key === 'ArrowRight' ? lon : -lon)));
        truKhe.dat(khe);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        goc = Math.max(10, Math.min(80, goc + (e.key === 'ArrowUp' ? lon : -lon)));
        truGoc.dat(goc);
      } else if (e.key === 'Enter') {
        daChinh = true;
        baoDo();
        return;
      } else return;
      e.preventDefault();
      daChinh = true;
      capNhat();
    };
    khung.addEventListener('keydown', phim);

    function datDa(d: DaGame, s: DaGame | null) {
      da = d;
      so = s;
      cacPho = phoCuaDa(da);
      chon = 0;
      veChonPho();
      veChuBai();
      veNutRao();
      capNhat();
    }
    datDa(da, so);
    // Đổi lựa chọn hàng bài thì cập nhật chữ bài.
    vungPho.addEventListener('change', () => { veChuBai(); veNutRao(); });

    return {
      huy() {
        khung.removeEventListener('keydown', phim);
        cvA.huy();
        khung.remove();
        visao.remove();
        vung.num.replaceChildren();
      },
      doiDa(d, s) { datDa(d, s ?? null); },
    };
  },
};

export default dungCu;
