import type { Root } from 'hast';
import { visit } from 'unist-util-visit';

/** Only a standalone image becomes a block; mixed paragraphs retain inline images. */
export function rehypeUnwrapImages() {
  return (tree: Root) => {
    visit(tree, 'element', (node, index, parent) => {
      const image = node.children[0];
      if (
        node.tagName === 'p' &&
        node.children.length === 1 &&
        image?.type === 'element' &&
        image.tagName === 'img' &&
        parent &&
        index !== undefined
      ) {
        image.properties['data-block'] = true;
        parent.children[index] = image;
      }
    });
  };
}
