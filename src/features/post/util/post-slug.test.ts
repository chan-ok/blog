import { describe, expect, it } from 'vitest';

import { decodePostSlug, encodeSlugSegments } from './post-slug';

describe('decodePostSlug', () => {
  it.each([
    [['100%25'], ['100%']],
    [['%EA%B8%80'], ['글']],
    [['글'], ['글']],
    [
      ['series', 'part%201'],
      ['series', 'part 1'],
    ],
    [['part%25201'], ['part%201']],
  ])('decodes the encoded page segments %j exactly once', (input, expected) => {
    expect(decodePostSlug(input)).toEqual(expected);
  });

  it.each([[[]], [['']], [['..']], [['%2e%2e']], [['.']], [['a%2Fb']], [['ok', '..']], [['100%']]])(
    'rejects traversal, empty or malformed segments: %j',
    (input) => {
      expect(decodePostSlug(input)).toBeNull();
    }
  );
});

describe('encodeSlugSegments', () => {
  it.each([[['100%']], [['part 1']], [['part%201']], [['기술', '첫_글']]])(
    'turns decoded metadata segments %j back into the page form',
    (slug) => {
      const encoded = encodeSlugSegments(slug);
      expect(encoded).toEqual(slug.map(encodeURIComponent));
      expect(decodePostSlug(encoded!)).toEqual(slug);
    }
  );

  it('rejects a lone surrogate that cannot be encoded', () => {
    expect(encodeSlugSegments(['\uD800'])).toBeNull();
  });
});
