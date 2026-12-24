import type { Image, Root, Text } from 'mdast';
import { visit } from 'unist-util-visit';

/** Convert Obsidian images in each text node without replacing its siblings. */
export function remarkObsidianImage() {
  return (tree: Root) => {
    visit(tree, 'text', (node, index, parent) => {
      if (!parent || index === undefined) return;
      const matches = [...node.value.matchAll(/!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g)];
      if (matches.length === 0) return;

      const replacements: (Text | Image)[] = [];
      let offset = 0;
      for (const match of matches) {
        if (match.index > offset) {
          replacements.push({ type: 'text', value: node.value.slice(offset, match.index) });
        }
        const url = match[1].trim();
        replacements.push({
          type: 'image',
          url,
          alt: match[2]?.trim() || url.split('/').pop() || '',
        });
        offset = match.index + match[0].length;
      }
      if (offset < node.value.length) {
        replacements.push({ type: 'text', value: node.value.slice(offset) });
      }
      parent.children.splice(index, 1, ...replacements);
      return index + replacements.length;
    });
  };
}
