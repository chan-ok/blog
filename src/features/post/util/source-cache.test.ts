import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getPost } from './get-post';
import { getPosts } from './get-posts';

// 실제 unstable_cache처럼 키별로 성공한 결과만 저장하고, 실패한 호출은 저장하지 않는다.
const store = vi.hoisted(() => new Map<string, unknown>());
vi.mock('next/cache', () => ({
  unstable_cache:
    <Args extends unknown[], Result>(
      read: (...args: Args) => Promise<Result>,
      keyParts: string[]
    ) =>
    async (...args: Args): Promise<Result> => {
      const key = JSON.stringify([keyParts, args]);
      if (store.has(key)) return store.get(key) as Result;
      const value = await read(...args);
      store.set(key, value);
      return value;
    },
}));

const post = {
  title: 'Recovered',
  path: ['recovered'],
  tags: [],
  createdAt: '2026-09-01',
  updatedAt: null,
  published: true,
};

function respondWith(...bodies: string[]) {
  for (const body of bodies)
    vi.mocked(fetch).mockImplementationOnce(async () => new Response(body));
}

describe('remote source cache', () => {
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('fetch', vi.fn<typeof fetch>());
  });
  afterEach(() => vi.unstubAllGlobals());

  it('does not keep a malformed index, so a retry reads the fixed upstream', async () => {
    respondWith('{', JSON.stringify([post]));

    await expect(getPosts({ locale: 'ko' })).rejects.toThrow(/JSON/);
    await expect(getPosts({ locale: 'ko' })).resolves.toMatchObject({ total: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not keep an index whose paths the detail route cannot open', async () => {
    respondWith(JSON.stringify([{ ...post, path: ['x'.repeat(157)] }]), JSON.stringify([post]));

    await expect(getPosts({ locale: 'ko' })).rejects.toThrow(/detail route/);
    await expect(getPosts({ locale: 'ko' })).resolves.toMatchObject({ total: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not keep Markdown with invalid frontmatter', async () => {
    respondWith(
      '---\npublished: not-a-boolean\ntitle: Broken\n---\n# Broken',
      '---\npublished: true\ntitle: Fixed\n---\n# Fixed'
    );

    await expect(getPost('ko', ['recovered'])).rejects.toThrow(/boolean/);
    await expect(getPost('ko', ['recovered'])).resolves.toMatchObject({
      frontmatter: { title: 'Fixed' },
    });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps validated responses for the cache lifetime', async () => {
    vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify([post])));

    await getPosts({ locale: 'ko' });
    await getPosts({ locale: 'ko' });

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps a 404 so deleted posts and the .md fallback stay cheap', async () => {
    vi.mocked(fetch).mockImplementation(async () => new Response(null, { status: 404 }));

    await expect(getPost('ko', ['missing'])).rejects.toThrow(/404/);
    await expect(getPost('ko', ['missing'])).rejects.toThrow(/404/);

    // .mdx와 .md를 한 번씩만 요청하고 두 번째 조회는 캐시된 404를 쓴다.
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
