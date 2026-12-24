import { expect, test } from './fixtures/site';

const address = 'fixture-contact@example.org';
const endpoint = '/api/contact/email';

test('only reveals the address on demand, supports copying and keeps the footer usable on mobile', async ({
  site,
  page,
  request,
  context,
}) => {
  site.sources({ 'ko/index.json': { body: '[]' } });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 320, height: 720 });
  const calls: string[] = [];
  page.on('request', (r) => {
    if (new URL(r.url()).pathname === endpoint) calls.push(r.method());
  });
  const html = await page.goto('/ko');
  expect(await html!.text()).not.toContain(address);
  expect(await (await request.get('/ko', { headers: { RSC: '1' } })).text()).not.toContain(address);
  const footer = page.locator('footer');
  await expect(footer.locator('a')).toHaveCount(0);
  expect(calls).toEqual([]);
  const response = page.waitForResponse((r) => new URL(r.url()).pathname === endpoint);
  await footer.getByRole('button', { name: '이메일 주소 보기' }).click();
  expect((await response).headers()['cache-control']).toContain('no-store');
  await expect(footer.getByRole('link')).toHaveAttribute('href', 'mailto:' + address);
  await footer.getByRole('button', { name: '복사' }).click();
  await expect(footer).toContainText('복사 완료');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(address);
  expect(calls).toEqual(['POST']);
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});

test('shows Japanese retry text after a rate limit and retries on click', async ({
  page,
  site,
}) => {
  site.sources({ 'ja/index.json': { body: '[]' } });
  await page.route(endpoint, (route) => route.fulfill({ status: 429 }), { times: 1 });
  await page.goto('/ja');
  await page.getByRole('button', { name: 'メールアドレスを表示' }).click({ timeout: 4000 });
  await expect(page.locator('footer')).toContainText('しばらく');
  await page.getByRole('button', { name: '再試行' }).click();
  await expect(page.locator('footer a')).toHaveText(address);
});
