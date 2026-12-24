import Markdown, { type Components } from 'react-markdown';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeHighlight from 'rehype-highlight';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';

import { createMarkdownComponents } from './util/create-markdown-components';
import { rehypeUnwrapImages } from './util/rehype-unwrap-images';
import { remarkObsidianImage } from './util/remark-obsidian-image';

interface MarkdownContentProps {
  content: string;
  baseUrl?: string;
  components?: Components;
}

export function MarkdownContent({
  content,
  baseUrl,
  components: customComponents,
}: MarkdownContentProps) {
  const components = createMarkdownComponents(customComponents, baseUrl);

  return (
    <Markdown
      skipHtml
      remarkPlugins={[remarkObsidianImage, remarkGfm]}
      rehypePlugins={[
        rehypeHighlight,
        rehypeSlug,
        [
          rehypeAutolinkHeadings,
          {
            behavior: 'prepend',
            properties: {
              className: ['anchor'],
              ariaHidden: 'true',
              tabIndex: -1,
            },
            content: {
              type: 'element',
              tagName: 'span',
              properties: { className: ['anchor-icon'] },
              children: [{ type: 'text', value: '#' }],
            },
          },
        ],
        rehypeUnwrapImages,
      ]}
      components={components}
    >
      {content}
    </Markdown>
  );
}

export type { MarkdownFrontmatter, ParsedMarkdown } from './util/get-markdown';
