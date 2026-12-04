import { defineMarkdocConfig, nodes, component } from '@astrojs/markdoc/config';
import Markdoc from '@markdoc/markdoc';

// Ảnh trong thân bài → <figure> có chú thích, bấm để phóng to (xem src/components/AnhBai.astro).
export default defineMarkdocConfig({
  // Khối chèn trong Keystatic (keystatic.config.ts > khoiChen) — tên thẻ phải trùng.
  tags: {
    chuThich: { render: component('./src/components/ChuThich.astro'), attributes: { loai: { type: String } } },
    theDa: { render: component('./src/components/TheDa.astro'), selfClosing: true, attributes: { da: { type: String, required: true } } },
    soSanh: { render: component('./src/components/SoSanh.astro'), selfClosing: true, attributes: { da: { type: Array } } },
    tu: { render: component('./src/components/Tu.astro'), inline: true, attributes: { muc: { type: String, required: true } } },
  },
  nodes: {
    image: { ...nodes.image, render: component('./src/components/AnhBai.astro') },
    // Bọc bảng sẵn từ server để bảng rộng không đẩy trang tràn ngang trong lúc chờ script (Base.astro).
    table: {
      ...nodes.table,
      transform(node, config) {
        const bang = new Markdoc.Tag('table', node.transformAttributes(config), node.transformChildren(config));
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
