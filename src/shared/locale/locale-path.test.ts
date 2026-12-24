import { describe, expect, it } from 'vitest';

import { shouldRewriteUnsupportedLocale, switchLocalePath } from './locale-path';

describe('shouldRewriteUnsupportedLocale', () => {
  it.each(['/about', '/posts', '/posts/x', '/fr', '/fr/about', '/KO/about', '/%E2%80%8B'])(
    'rewrites pages outside supported locales: %s',
    (pathname) => {
      expect(shouldRewriteUnsupportedLocale(pathname)).toBe(true);
    }
  );

  it.each([
    '/',
    '/ko',
    '/ja/',
    '/ko/about',
    '/ja/posts/x',
    '/%6Bo/about',
    '/robots.txt',
    '/_next/data/x',
    '/__nextjs_original-stack-frame',
  ])('leaves locale pages, files and framework paths alone: %s', (pathname) => {
    expect(shouldRewriteUnsupportedLocale(pathname)).toBe(false);
  });
});

describe('switchLocalePath', () => {
  it.each([
    ['/ja/about', '?tag=a&tag=b', '#section', 'ja', 'ko', '/ko/about?tag=a&tag=b#section'],
    ['/%6Bo/about', '?tag=a&tag=b', '#section', 'ko', 'ja', '/ja/about?tag=a&tag=b#section'],
    ['/ko', '', '', 'ko', 'ja', '/ja'],
    ['/ko/posts/%EA%B8%80/100%25', '', '#h', 'ko', 'ja', '/ja/posts/%EA%B8%80/100%25#h'],
  ] as const)(
    'swaps only the locale segment of %s%s%s',
    (pathname, search, hash, current, target, expected) => {
      expect(switchLocalePath({ pathname, search, hash }, current, target)).toBe(expected);
    }
  );

  // proxy가 404로 rewrite한 언어 밖 경로에는 바꿀 언어 세그먼트가 없다.
  it.each(['/fr/about', '/about', '/KO/about', '/'])(
    'sends the rewritten 404 path %s to the target home',
    (pathname) => {
      expect(switchLocalePath({ pathname, search: '?q=1', hash: '#x' }, 'ko', 'ja')).toBe('/ja');
    }
  );
});
