import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getMarkdown,
  type ParsedMarkdown,
  type MarkdownFrontmatter,
} from '@/entities/markdown/util/get-markdown';
import { buildPostMetadata } from '@/shared/util/build-meta';

import { getPost } from './get-post';
vi.mock('@/entities/markdown/util/get-markdown', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/entities/markdown/util/get-markdown')>()),
  getMarkdown: vi.fn<typeof getMarkdown>(),
}));
const notFoundMarker = vi.hoisted(() => Symbol('not-found'));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw notFoundMarker;
  },
}));
const loadPost = () => getPost('ko', ['visibility-test']);
function createMarkdown(frontmatter: MarkdownFrontmatter): ParsedMarkdown {
  return { frontmatter, content: '본문', source: '' };
}
afterEach(() => vi.unstubAllEnvs());
describe('post detail loader visibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it.each([
    [{ published: false, tags: [] }, 'unpublished'],
    [{ tags: [] }, 'missing-published'],
    [{ published: true, tags: ['test'] }, 'test'],
    [{ published: true, tags: ['draft'] }, 'draft'],
  ])('returns not found for a %s post in production', async (frontmatter, _description) => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.mocked(getMarkdown).mockResolvedValue(createMarkdown(frontmatter));

    await expect(loadPost()).rejects.toBe(notFoundMarker);
  });

  it('returns the existing loader payload for a public production post', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const markdown = createMarkdown({
      published: true,
      tags: ['react'],
      title: 'Public post',
    });
    vi.mocked(getMarkdown).mockResolvedValue(markdown);

    await expect(loadPost()).resolves.toMatchObject({
      frontmatter: markdown.frontmatter,
      path: 'ko/visibility-test.mdx',
    });
  });

  it('keeps development preview access for unpublished and reserved-tag posts', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    const markdown = createMarkdown({ published: false, tags: ['test'] });
    vi.mocked(getMarkdown).mockResolvedValue(markdown);

    await expect(loadPost()).resolves.toMatchObject({
      frontmatter: markdown.frontmatter,
      path: 'ko/visibility-test.mdx',
    });
  });

  it.each([
    [['..', 'outside']],
    [['..%2F..%2Foutside']],
    [['%2e%2e%2f%2e%2e%2foutside']],
    [['..\\..\\outside']],
    [['post?source=outside']],
    [['post#outside']],
    [[]],
    [['']],
  ])('rejects an unsafe post path before fetching: %j', async (slug) => {
    await expect(getPost('ko', slug)).rejects.toBe(notFoundMarker);
    expect(getMarkdown).not.toHaveBeenCalled();
  });
});

describe('post detail metadata image boundary', () => {
  it.each(['javascript:alert(1)', 'https://attacker.example/pixel.png'])(
    'falls back for %s',
    (thumbnail) => {
      const meta = buildPostMetadata('ko', ['한글', 'test'], { thumbnail });
      expect(meta.openGraph?.images).toEqual(['https://chanho.dev/image/git-profile.png']);
      expect(meta.twitter?.images).toEqual(meta.openGraph?.images);
      expect(meta.alternates?.canonical).toBe(
        'https://chanho.dev/ko/posts/%ED%95%9C%EA%B8%80/test'
      );
    }
  );
  it('resolves a thumbnail inside the content root', () => {
    const meta = buildPostMetadata('ja', ['entry'], { thumbnail: 'images/cover.png' });
    expect(meta.openGraph?.images).toEqual([
      'https://raw.githubusercontent.com/chan-ok/blog-content/main/images/cover.png',
    ]);
    expect(meta.twitter?.images).toEqual(meta.openGraph?.images);
  });
});
