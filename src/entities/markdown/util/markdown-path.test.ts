import { describe, expect, it } from 'vitest';

import { normalizeMarkdownPath } from './markdown-path';

describe('Markdown path normalization', () => {
  it.each([
    'ko/' + '가'.repeat(57) + '.mdx',
    'ja/日本語の 記事.mdx',
    'ko/공백_있는_글.mdx',
    'ja/%E6%97%A5%E6%9C%AC%E8%AA%9E%20%E8%A8%98%E4%BA%8B.mdx',
    'ko/100%25.mdx',
  ])('accepts raw and normalized Unicode paths: %s', (path) => {
    const normalized = normalizeMarkdownPath(path);
    expect(normalizeMarkdownPath(normalized)).toBe(normalized);
  });

  it.each([
    '../x',
    '%2e%2e/x',
    'ko/../x',
    'ko/%00x',
    'ko/%7fx',
    'ko/%252e%252e/x',
    'ko/%2500x',
    'ko/%25252e%25252e/x',
    'ko/%',
    'ko/' + 'a'.repeat(161),
    'a/'.repeat(21) + 'x',
    Array(4).fill('가'.repeat(128)).join('/'),
  ])('rejects unsafe or oversized paths: %s', (path) => {
    expect(() => normalizeMarkdownPath(path)).toThrow(/Invalid Markdown path/);
  });
});

it('rejects decoded length overflow even when percent encoded', () => {
  expect(() => normalizeMarkdownPath(Array(4).fill('%E3%81%82'.repeat(128)).join('/'))).toThrow(
    /Invalid Markdown path/
  );
});
