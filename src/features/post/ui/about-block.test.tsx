import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { LocaleProvider } from '@/shared/locale/provider';

import AboutBlock from './about-block';

function renderAboutBlock(locale: 'ko' | 'ja' = 'ko') {
  return renderToStaticMarkup(
    <LocaleProvider locale={locale}>
      <AboutBlock />
    </LocaleProvider>
  );
}

describe('AboutBlock', () => {
  it('reserves the profile image footprint while its skeleton is visible', () => {
    const markup = renderAboutBlock();

    expect(markup).toMatch(/class="[^"]*aspect-square[^"]*"/);
    expect(markup).toContain('width="591"');
    expect(markup).toContain('height="591"');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toMatch(/class="[^"]*animate-pulse[^"]*"/);
  });

  it('makes the portrait the only link in the introduction and sends it to the profile', () => {
    const markup = renderAboutBlock();

    expect(markup.match(/<a /g)).toHaveLength(1);
    expect(markup).toMatch(/<a [^>]*href="\/ko\/about"[^>]*>.*<img [^>]*alt="[^"]+"[^>]*\/><\/a>/);
  });
  it('renders independent Korean and Japanese profiles before hydration', () => {
    expect(renderAboutBlock('ja')).toContain('キム・チャンホ');
    expect(renderAboutBlock('ko')).toContain('김찬호');
    expect(renderAboutBlock('ja')).toContain('/ja/about');
  });
});
