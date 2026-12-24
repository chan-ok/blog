import { expect, test } from './fixtures/site';

const article = { body: '---\npublished: true\ntitle: Example\n---\nArticle body' };

test('switches to the target list for missing and hidden translations', async ({ site, page }) => {
  site.sources({
    'ko/missing.mdx': article,
    'ko/hidden.mdx': article,
    'ja/hidden.mdx': { body: '---\npublished: false\ntitle: Hidden\n---\nPrivate' },
    'ja/index.json': { body: '[]' },
  });
  for (const slug of ['missing', 'hidden']) {
    await page.goto('/ko/posts/' + slug + '?q=1#section');
    await page.getByRole('button', { name: /JA ·/ }).click();
    await expect(page).toHaveURL('/ja/posts');
    await expect(page.locator('main')).toContainText('投稿はまだありません。');
  }
});

test('keeps the path, query and hash for a public translation', async ({ site, page }) => {
  site.sources({ 'ko/nested/100%.mdx': article, 'ja/nested/100%.mdx': article });
  const suffix = '/posts/nested/100%25?tag=a&tag=b#section';
  await page.goto('/ja' + suffix);
  await page.getByRole('button', { name: /KO ·/ }).click();
  await expect(page).toHaveURL('/ko' + suffix);
  await expect(page.locator('main')).toContainText('Article body');
});

test('unknown pages have a localized 404, title and home link without JavaScript', async ({
  browser,
  site,
}) => {
  site.sources({ 'ko/index.json': { body: '[]' }, 'ja/index.json': { body: '[]' } });
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL: site.url });
  try {
    for (const [path, lang, title] of [
      ['/ko/nope', 'ko', '페이지를 찾을 수 없습니다'],
      ['/ja/nope', 'ja', 'ページが見つかりません'],
      ['/fr/about', 'ko', '페이지를 찾을 수 없습니다'],
      ['/%6Aa/unknown', 'ja', 'ページが見つかりません'],
    ]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      const policy = response?.headers()['content-security-policy'];
      const nonce = policy?.match(/'nonce-([^']+)'/)?.[1];
      expect(nonce).toBeTruthy();
      const html = await response!.text();
      for (const script of html.match(/<script[^>]*>/g) ?? []) {
        expect(script).toContain(`nonce="${nonce}"`);
      }
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page).toHaveTitle('404 · ' + title + ' | chanho.kim');
      await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/);
      await expect(page.getByRole('alert')).toContainText(title);
      await page.locator('main a').click();
      await expect(page).toHaveURL('/' + lang);
    }
  } finally {
    await page.close();
  }
});

test('localized error pages keep their title and navigation after hydration', async ({
  site,
  page,
}) => {
  site.sources({ 'ja/index.json': { body: '[]' } });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const path of ['/ja/unknown', '/ja/posts/missing']) {
    expect((await page.goto(path))?.status()).toBe(404);
    await expect(page).toHaveTitle('404 · ページが見つかりません | chanho.kim');
    await page.locator('main a').click();
    await expect(page).toHaveURL('/ja');
  }
  expect(errors).toEqual([]);
});
