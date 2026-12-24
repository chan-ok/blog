import { afterEach, describe, expect, it, vi } from 'vitest';

import { getPost } from './get-post';

describe('post detail Markdown path integration', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [['가'.repeat(57)], 'ko/' + encodeURIComponent('가'.repeat(57))],
    [['日本語 記事'], 'ko/%E6%97%A5%E6%9C%AC%E8%AA%9E%20%E8%A8%98%E4%BA%8B'],
    [
      ['폴더_이름', '日本語_記事'],
      'ko/%ED%8F%B4%EB%8D%94_%EC%9D%B4%EB%A6%84/%E6%97%A5%E6%9C%AC%E8%AA%9E%20%E8%A8%98%E4%BA%8B',
    ],
    [['100%'], 'ko/100%25'],
  ])('loads the decoded slug %j through the real Markdown fetcher', async (slug, path) => {
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      urls.push(url);
      return new Response('---\npublished: true\ntitle: Unicode post\n---\n# Body');
    });
    const result = await getPost('ko', slug);
    expect(result.frontmatter.title).toBe('Unicode post');
    expect(urls).toEqual([
      `https://raw.githubusercontent.com/chan-ok/blog-content/main/${path}.mdx`,
    ]);
  });
});
