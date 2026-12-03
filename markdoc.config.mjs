import { defineMarkdocConfig, nodes, component } from '@astrojs/markdoc/config';
import Markdoc from '@markdoc/markdoc';

// Ảnh trong thân bài → <figure> có chú thích, bấm để phóng to (xem src/components/AnhBai.astro).
export default defineMarkdocConfig({
  nodes: {
    image: { ...nodes.image, render: component('./src/components/AnhBai.astro') },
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
