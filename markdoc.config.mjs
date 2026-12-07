import { defineMarkdocConfig, nodes, component } from '@astrojs/markdoc/config';
import Markdoc from '@markdoc/markdoc';

// Neo tiêu đề không dấu, một gạch nối: "Nhận biết & kiểm định" → #nhan-biet-kiem-dinh
// (thay cho #nhận-biết--kiểm-định). Vẫn qua headingSlugger của Astro để tiêu đề trùng tên có hậu tố -1, -2.
const boDau = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const chuTrong = (node) => {
  let t = '';
  for (const n of node.walk()) if (n.type === 'text' && typeof n.attributes.content === 'string') t += n.attributes.content;
  return t;
};

// Bảng thân bài: ô đầu mỗi hàng ở tbody là tên hàng → <th scope="row"> (bảng ≥ 2 cột).
const theHang = (bang) => {
  const tbody = bang.children.find((c) => Markdoc.Tag.isTag(c) && c.name === 'tbody');
  for (const tr of tbody?.children ?? []) {
    if (!Markdoc.Tag.isTag(tr) || tr.children.length < 2) continue;
    const dau = tr.children[0];
    if (Markdoc.Tag.isTag(dau) && dau.name === 'td') {
      dau.name = 'th';
      dau.attributes = { ...dau.attributes, scope: 'row' };
    }
  }
  return bang;
};

// Trang đá truyền biến doHang(nhan) → { href, aria } | null qua <Content doHang={…} />: bảng ≥ 2 cột thì ô tên hàng
// đo được có thêm nút nhỏ "Đo" sang dụng cụ Xưởng. Trang khác không truyền biến nên bảng giữ nguyên.
const chuCuaTag = (n) => (typeof n === 'string' ? n : Markdoc.Tag.isTag(n) ? n.children.map(chuCuaTag).join('') : '');
const nutDo = (bang, doHang) => {
  if (typeof doHang !== 'function') return bang;
  const thead = bang.children.find((c) => Markdoc.Tag.isTag(c) && c.name === 'thead');
  const dauBang = thead?.children.find((c) => Markdoc.Tag.isTag(c) && c.name === 'tr');
  if (!dauBang || dauBang.children.length < 2) return bang;
  const tbody = bang.children.find((c) => Markdoc.Tag.isTag(c) && c.name === 'tbody');
  for (const tr of tbody?.children ?? []) {
    const o = Markdoc.Tag.isTag(tr) ? tr.children[0] : null;
    if (!Markdoc.Tag.isTag(o) || o.name !== 'th') continue;
    const nhan = chuCuaTag(o).trim();
    const den = nhan && doHang(nhan);
    if (!den) continue;
    o.children = [...o.children, ' ', new Markdoc.Tag('a', {
      class: 'nut-do', href: den.href, 'aria-label': den.aria, 'data-pagefind-ignore': '',
    }, ['Đo'])];
  }
  return bang;
};

// Ảnh trong thân bài → <figure> có chú thích, bấm để phóng to (xem src/components/AnhBai.astro).
export default defineMarkdocConfig({
  // Khối chèn trong Keystatic (keystatic.config.ts > khoiChen) — tên thẻ phải trùng.
  tags: {
    chuThich: { render: component('./src/components/ChuThich.astro'), attributes: { loai: { type: String } } },
    theDa: { render: component('./src/components/TheDa.astro'), selfClosing: true, attributes: { da: { type: String, required: true } } },
    soSanh: { render: component('./src/components/SoSanh.astro'), selfClosing: true, attributes: { da: { type: Array } } },
    tu: { render: component('./src/components/Tu.astro'), inline: true, attributes: { muc: { type: String, required: true } } },
    thuDungCu: { render: component('./src/components/ThuDungCu.astro'), selfClosing: true, attributes: { ma: { type: String, required: true }, da: { type: String } } },
  },
  nodes: {
    heading: {
      ...nodes.heading,
      transform(node, config) {
        if (!node.attributes.id && config.ctx?.headingSlugger) {
          const neo = config.ctx.headingSlugger.slug(boDau(chuTrong(node)));
          node.attributes = { ...node.attributes, id: neo };
        }
        return nodes.heading.transform(node, config);
      },
    },
    image: { ...nodes.image, render: component('./src/components/AnhBai.astro') },
    // Bọc bảng sẵn từ server để bảng rộng không đẩy trang tràn ngang trong lúc chờ script (Base.astro).
    table: {
      ...nodes.table,
      transform(node, config) {
        const bang = nutDo(theHang(new Markdoc.Tag('table', node.transformAttributes(config), node.transformChildren(config))), config.variables?.doHang);
        return new Markdoc.Tag('div', { class: 'cuon-bang' }, [bang]);
      },
    },
    // Đoạn chỉ chứa một ảnh thì bỏ <p> bọc ngoài: <figure> không được nằm trong <p>.
    paragraph: {
      ...nodes.paragraph,
      transform(node, config) {
        const con = (node.children[0]?.children ?? []).filter(
          (c) => !(c.type === 'text' && !String(c.attributes.content ?? '').trim()) && c.type !== 'softbreak'
        );
        if (con.length === 1 && con[0].type === 'image') return con[0].transform(config);
        return new Markdoc.Tag('p', node.transformAttributes(config), node.transformChildren(config));
      },
    },
  },
});
