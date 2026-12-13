import { afterEach, describe, expect, it, vi } from 'vitest';

import { getPost } from './get-post';

describe('post detail Markdown path integration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(['가'.repeat(57), '日本語 記事', '%E6%97%A5%E6%9C%AC%E8%AA%9E%20%E8%A8%98%E4%BA%8B'])(
    'loads a Unicode path through the real Markdown fetcher: %s',
    async (_splat) => {
      const urls: string[] = [];
      vi.stubGlobal('fetch', async (url: string) => {
        urls.push(url);
        return new Response('---\npublished: true\ntitle: Unicode post\n---\n# Body');
      });
      const result = await getPost('ko', _splat);
      expect(result.frontmatter.title).toBe('Unicode post');
      expect(urls).toEqual([
        'https://raw.githubusercontent.com/chan-ok/blog-content/main/ko/' +
          encodeURIComponent(decodeURIComponent(_splat)) +
          '.mdx',
      ]);
    }
  );
});
