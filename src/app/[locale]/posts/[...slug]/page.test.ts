import { afterEach, expect, it, vi } from 'vitest';

import PostPage, { generateMetadata } from './page';
afterEach(() => vi.unstubAllGlobals());
it.each([
  ['기술', '첫_글'],
  ['%EA%B8%B0%EC%88%A0', '%EC%B2%AB_%EA%B8%80'],
])('reads %s/%s with the same canonical and raw URL in page and metadata', async (folder, post) => {
  const read = vi.fn<typeof fetch>(
    async () => new Response('---\npublished: true\ntitle: 첫 글\n---\n# 본문')
  );
  vi.stubGlobal('fetch', read);
  const props = { params: Promise.resolve({ locale: 'ko', slug: [folder, post] }) };
  await PostPage(props);
  const meta = await generateMetadata(props);
  expect(meta.alternates?.canonical).toBe(
    'https://chanho.dev/ko/posts/%EA%B8%B0%EC%88%A0/%EC%B2%AB_%EA%B8%80'
  );
  expect(read).toHaveBeenCalledWith(
    'https://raw.githubusercontent.com/chan-ok/blog-content/main/ko/%EA%B8%B0%EC%88%A0/%EC%B2%AB%20%EA%B8%80.mdx',
    expect.any(Object)
  );
});
it.each(['%2F', '%2E%2E', '%252e%252e', '%5C', 'a/b'])(
  'rejects unsafe segment %s before the outgoing request',
  async (slug) => {
    const read = vi.fn<typeof fetch>();
    vi.stubGlobal('fetch', read);
    await expect(
      PostPage({ params: Promise.resolve({ locale: 'ko', slug: [slug] }) })
    ).rejects.toThrow(/404/);
    expect(read).not.toHaveBeenCalled();
  }
);
