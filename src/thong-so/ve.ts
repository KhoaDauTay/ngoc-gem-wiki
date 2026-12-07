// Dựng chuỗi SVG cho Bản đồ thông số. Thuần chuỗi, không DOM: Astro gọi lúc build (khung tĩnh, chạy được khi tắt JS),
// script trình duyệt gọi lại khi đổi khung nhìn hay đổi cỡ. Trạng thái (vùng đo, lọc, làm nổi) gắn bằng class ở script.
import { boCuc, dienTich, doDamCung, thuoc, vachChia, soVn, type CoKhung, type HopDa, type KhungNhin } from './hop.ts';

export const TEN_QUANG: Record<HopDa['quang'], string> = {
  'dang-huong': 'đẳng hướng',
  'don-truc': 'đơn trục',
  'luong-truc': 'lưỡng trục',
  khac: 'chưa xếp',
};

const thoat = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Nhãn đọc màn hình và dòng chú giải của một hộp. */
export const moTaHop = (h: HopDa) =>
  `${h.ten}. Chiết suất ${h.csGoc}; tỷ trọng ${h.ttGoc}${h.doCungGoc ? `; độ cứng ${h.doCungGoc}` : ''}`;

export function coKhung(rong: number, cao: number): CoKhung {
  const hep = rong < 480;
  return { rong, cao, trai: hep ? 40 : 52, phai: hep ? 8 : 14, tren: 12, duoi: hep ? 38 : 44 };
}

/** Sắp hộp to trước (nằm dưới), hộp nhỏ sau (nằm trên, bấm được). */
export const sapVe = (ds: HopDa[], toanCanh: KhungNhin) =>
  [...ds].sort((a, b) => dienTich(b, toanCanh) - dienTich(a, toanCanh) || a.id.localeCompare(b.id));

export function veSvg(ds: HopDa[], k: KhungNhin, c: CoKhung, noi: Set<string>): string {
  const t = thuoc(k, c);
  const r = (n: number) => Math.round(n * 10) / 10;
  const out: string[] = [];
  out.push(`<defs><clipPath id="bd-cat"><rect x="${t.x0}" y="${t.y1}" width="${r(t.x1 - t.x0)}" height="${r(t.y0 - t.y1)}"/></clipPath></defs>`);
  out.push(`<rect class="bd-nen" x="${t.x0}" y="${t.y1}" width="${r(t.x1 - t.x0)}" height="${r(t.y0 - t.y1)}"/>`);

  // Lưới + nhãn trục
  const vx = vachChia(k.cs.min, k.cs.max, c.rong < 480 ? 4 : 7);
  const vy = vachChia(k.tt.min, k.tt.max, c.cao < 380 ? 5 : 7);
  out.push('<g class="bd-luoi" aria-hidden="true">');
  for (const v of vx.vach) {
    const x = r(t.x(v));
    out.push(`<line x1="${x}" x2="${x}" y1="${t.y1}" y2="${t.y0}"/><text x="${x}" y="${t.y0 + 17}" text-anchor="middle">${soVn(v, vx.chuSo)}</text>`);
  }
  for (const v of vy.vach) {
    const y = r(t.y(v));
    out.push(`<line x1="${t.x0}" x2="${t.x1}" y1="${y}" y2="${y}"/><text x="${t.x0 - 6}" y="${y + 4}" text-anchor="end">${soVn(v, vy.chuSo)}</text>`);
  }
  out.push(`<text class="bd-ten-truc" x="${r((t.x0 + t.x1) / 2)}" y="${c.cao - 4}" text-anchor="middle">Chiết suất</text>`);
  out.push(`<text class="bd-ten-truc" transform="translate(12 ${r((t.y0 + t.y1) / 2)}) rotate(-90)" text-anchor="middle">Tỷ trọng</text>`);
  out.push('</g>');

  // Hộp đá
  out.push('<g class="bd-ds" clip-path="url(#bd-cat)">');
  for (const h of ds) {
    const b = boCuc(h, k, c);
    if (!b.trongKhung) continue;
    const lop = ['bd-hop', h.caNhom ? 'ca-nhom' : '', noi.has(h.id) ? 'noi' : ''].filter(Boolean).join(' ');
    const hinh = b.hinh
      .map((g) =>
        g.diem
          ? `<circle cx="${r(g.x + g.w / 2)}" cy="${r(g.y + g.h / 2)}" r="4.5"/><circle class="bd-cham" cx="${r(g.x + g.w / 2)}" cy="${r(g.y + g.h / 2)}" r="12"/>`
          : `<rect x="${g.x}" y="${g.y}" width="${g.w}" height="${g.h}"/>`,
      )
      .join('');
    out.push(
      `<a href="/da/${h.id}/" class="${lop}" data-id="${h.id}" data-quang="${h.quang}" style="--c:${thoat(h.mau)};--dam:${doDamCung(h.doCung)}" aria-label="${thoat(moTaHop(h))}">${hinh}</a>`,
    );
  }
  out.push('</g>');

  // Nhãn của đá được làm nổi (?da=)
  out.push('<g class="bd-nhan" aria-hidden="true">');
  for (const h of ds) {
    if (!noi.has(h.id)) continue;
    const b = boCuc(h, k, c);
    if (!b.trongKhung) continue;
    const g = b.hinh[0];
    const phai = g.x + g.w + 4 < t.x1 - 60;
    const x = Math.min(Math.max(phai ? g.x + g.w + 4 : g.x - 4, t.x0 + 2), t.x1 - 2);
    const y = Math.min(Math.max(g.y + 12, t.y1 + 12), t.y0 - 4);
    out.push(`<text x="${r(x)}" y="${r(y)}" text-anchor="${phai ? 'start' : 'end'}">${thoat(h.ten)}</text>`);
  }
  out.push('</g>');

  // Dải kéo trục (phóng vào một khoảng), vùng đo, vệt quét
  out.push(`<rect class="bd-truc bd-truc-x" x="${t.x0}" y="${t.y0}" width="${r(t.x1 - t.x0)}" height="${c.duoi}"/>`);
  out.push(`<rect class="bd-truc bd-truc-y" x="0" y="${t.y1}" width="${t.x0}" height="${r(t.y0 - t.y1)}"/>`);
  out.push('<rect class="bd-vung" x="0" y="0" width="0" height="0" visibility="hidden"/>');
  out.push('<rect class="bd-quet" x="0" y="0" width="0" height="0" visibility="hidden"/>');
  return out.join('');
}
