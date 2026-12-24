import { afterEach, describe, expect, it, vi } from 'vitest';

import PostPage, { generateMetadata } from './page';

// Next 16.5는 같은 요청에서도 경계마다 slug 형태가 다르다.
// - 페이지: 라우터가 디코딩한 값을 encodeURIComponent로 다시 인코딩한 값 (get-dynamic-param.js의 getParamValue)
// - generateMetadata: 라우터가 디코딩한 값 그대로 (resolve-metadata.js의 interpolatedParams)
// 테스트도 디코딩된 slug에서 두 경계의 props를 Next와 같은 방식으로 만든다.
function nextProps(decodedSlug: string[]) {
  return {
    page: { params: Promise.resolve({ locale: 'ko', slug: decodedSlug.map(encodeURIComponent) }) },
    metadata: { params: Promise.resolve({ locale: 'ko', slug: decodedSlug }) },
  };
}

const RAW_ROOT = 'https://raw.githubusercontent.com/chan-ok/blog-content/main/ko/';

afterEach(() => vi.unstubAllGlobals());

describe('post route params', () => {
  it.each([
    [
      ['기술', '첫_글'],
      '%EA%B8%B0%EC%88%A0/%EC%B2%AB_%EA%B8%80',
      '%EA%B8%B0%EC%88%A0/%EC%B2%AB%20%EA%B8%80',
    ],
    [['100%'], '100%25', '100%25'],
    [['part 1'], 'part%201', 'part%201'],
  ])('reads the same post for %j in page and metadata', async (slug, canonicalPath, rawPath) => {
    const read = vi.fn<typeof fetch>(
      async () => new Response('---\npublished: true\ntitle: 첫 글\n---\n# 본문')
    );
    vi.stubGlobal('fetch', read);
    const { page, metadata } = nextProps(slug);
    await PostPage(page);
    const meta = await generateMetadata(metadata);
    expect(meta.alternates?.canonical).toBe(`https://chanho.dev/ko/posts/${canonicalPath}`);
    expect(read).toHaveBeenCalled();
    for (const [url] of read.mock.calls) expect(url).toBe(`${RAW_ROOT}${rawPath}.mdx`);
  });

  it.each([[['part%201']], [['100%25']], [['%EA%B8%80']]])(
    'treats the literal percent escape in %j as missing in page and metadata',
    async (slug) => {
      const read = vi.fn<typeof fetch>();
      vi.stubGlobal('fetch', read);
      const { page, metadata } = nextProps(slug);
      await expect(PostPage(page)).rejects.toThrow(/404/);
      await expect(generateMetadata(metadata)).rejects.toThrow(/404/);
      expect(read).not.toHaveBeenCalled();
    }
  );

  it.each([[['/']], [['..']], [['.']], [['\\']], [['a/b']], [['%2e%2e']], [['ok', '..']]])(
    'rejects the unsafe decoded slug %j in page and metadata before fetching',
    async (slug) => {
      const read = vi.fn<typeof fetch>();
      vi.stubGlobal('fetch', read);
      const { page, metadata } = nextProps(slug);
      await expect(PostPage(page)).rejects.toThrow(/404/);
      await expect(generateMetadata(metadata)).rejects.toThrow(/404/);
      expect(read).not.toHaveBeenCalled();
    }
  );

  it.each(['%2F', '%2E%2E', '%252e%252e', '%5C', 'a/b', '%E0%A4%A'])(
    'rejects the unsafe page segment %s before fetching',
    async (slug) => {
      const read = vi.fn<typeof fetch>();
      vi.stubGlobal('fetch', read);
      await expect(
        PostPage({ params: Promise.resolve({ locale: 'ko', slug: [slug] }) })
      ).rejects.toThrow(/404/);
      expect(read).not.toHaveBeenCalled();
    }
  );
});
