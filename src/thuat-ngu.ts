import { getCollection } from 'astro:content';

// "Gặp trong bài" ở trang /thuat-ngu/: các trang có gắn {% tu muc="…" %} cho một thuật ngữ,
// tính lúc build từ thân bài thô (Markdoc) của chủ đề, đá, nhóm, mỏ. Chủ đề xếp trước đá.
export type BaiGap = { ten: string; href: string };

const THE_TU = /\{%\s*tu\s+muc="([^"]+)"/g;

export async function layGapTrongBai(): Promise<Map<string, BaiGap[]>> {
  const nguon = [
    { ds: await getCollection('chuDe'), goc: '/chu-de/' },
    { ds: await getCollection('da'), goc: '/da/' },
    { ds: await getCollection('nhom'), goc: '/nhom/' },
    { ds: await getCollection('mo'), goc: '/mo/' },
  ];
  const ket = new Map<string, BaiGap[]>();
  for (const { ds, goc } of nguon) {
    const theoTen = [...ds].sort((a, b) => a.data.ten.localeCompare(b.data.ten, 'vi'));
    for (const e of theoTen) {
      const muc = new Set([...(e.body ?? '').matchAll(THE_TU)].map((m) => m[1]));
      for (const m of muc) {
        if (!ket.has(m)) ket.set(m, []);
        ket.get(m)!.push({ ten: e.data.ten, href: `${goc}${e.id}/` });
      }
    }
  }
  return ket;
}
