import { renderToStaticMarkup } from 'react-dom/server';
import { I18nextProvider } from 'react-i18next';
import { beforeEach, describe, expect, it } from 'vitest';

import { createLocaleInstance } from '@/shared/locale/config';

import { MarkdownContent } from './index';

describe('MarkdownContent security boundaries', () => {
  beforeEach(() => {
    Reflect.deleteProperty(globalThis, '__markdownExecuted');
  });

  it('renders remote content without executing MDX expressions or raw HTML', () => {
    const html = renderToStaticMarkup(
      <MarkdownContent
        content={`{globalThis.__markdownExecuted = true}

<script>globalThis.__markdownExecuted = true</script>

[unsafe](javascript:globalThis.__markdownExecuted=true)
`}
      />
    );

    expect(Reflect.has(globalThis, '__markdownExecuted')).toBe(false);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
    expect(html).toContain('globalThis.__markdownExecuted');
  });
});

const render = (content: string) =>
  renderToStaticMarkup(
    <MarkdownContent
      content={content}
      baseUrl="https://raw.githubusercontent.com/chan-ok/blog-content/main"
    />
  );

describe('MarkdownContent preserves document structure', () => {
  it('preserves siblings after an Obsidian image', () => {
    const html = render('![[images/one.png]] **IMPORTANT** tail');
    expect(html).toContain('<strong>IMPORTANT</strong> tail');
    expect(html).toContain('/images/one.png');
  });

  it('converts Obsidian images in later text nodes and nested links', () => {
    const html = render(
      'prefix **bold** ![[images/two.png]] and [![[images/three.png]]](https://example.com)'
    );
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('/images/two.png');
    expect(html).toContain('/images/three.png');
    expect(html).not.toContain('![[');
  });

  it('preserves callout emphasis, links, code and later paragraphs', () => {
    const html = render(
      '> [!INFO] Title\n> before **IMPORTANT** after [link](https://example.com) and `code`\n>\n> Later paragraph'
    );
    expect(html).toContain('role="note"');
    expect(html).toContain('Title');
    expect(html).toContain('before <strong>IMPORTANT</strong> after');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('>code</code>');
    expect(html).toContain('Later paragraph');
    expect(html).not.toContain('[!INFO]');
  });

  it('keeps untitled callout body in its paragraph', () => {
    const html = render('> [!INFO]\n> This is body');
    expect(html).toContain('>INFO</p>');
    expect(html).toMatch(/<p[^>]*>This is body<\/p>/);
  });

  it('preserves formatted callout titles separately from body', () => {
    const html = render('> [!WARNING] A **formatted** title\n> body **kept**');
    expect(html).toContain('A <strong>formatted</strong> title');
    expect(html).toMatch(/<p[^>]*>body <strong>kept<\/strong><\/p>/);
  });

  it('splits the callout first line even inside emphasis', () => {
    const html = render('> [!INFO] **Title\n> body** tail');
    expect(html).toContain('<strong>Title</strong></p>');
    expect(html).toMatch(/<p[^>]*><strong>body<\/strong> tail<\/p>/);
  });

  it('preserves ordered-list starting numbers', () => {
    expect(render('5. fifth\n6. sixth')).toMatch(/<ol[^>]*start="5"/);
  });

  it('keeps mixed paragraph images inline and standalone images as figures', () => {
    const mixed = render('before ![alt](images/one.png) after');
    expect(mixed).toMatch(/<p[^>]*>before <img[^>]*alt="alt"[^>]*\/> after<\/p>/);
    expect(mixed).not.toContain('<figure');
    const standalone = render('![caption](images/one.png)');
    expect(standalone).toContain('<figure');
    expect(standalone).toContain('<figcaption');
    expect(standalone).not.toMatch(/<p[^>]*><figure/);
  });
});

it.each([
  ['ko', '다이어그램을 불러오는 중'],
  ['ja', '図を読み込み中'],
] as const)('localizes Mermaid loading in %s', (locale, loading) => {
  const i18next = createLocaleInstance(locale);
  const html = renderToStaticMarkup(
    <I18nextProvider i18n={i18next}>
      <MarkdownContent content={'~~~mermaid\nflowchart LR\n A --> B\n~~~'} />
    </I18nextProvider>
  );
  expect(html).toContain(loading);
});

it.each([
  ['> [!INFO]  \n> This is body', 'INFO'],
  ['> [!INFO] Title  \n> This is body', 'Title'],
])('uses a hard break as the callout title boundary: %s', (content, title) => {
  const html = render(content);
  expect(html).toContain('>' + title + '</p>');
  expect(html).toMatch(/<p[^>]*>\s*This is body<\/p>/);
  expect(html).not.toContain('<br');
});
