import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium } from 'playwright';

const baseURL = process.env.WORKER_URL ?? 'https://chanho-blog-preview.kiss-yagni-dry.workers.dev';
const production = baseURL === 'https://chanho.dev';
const expectedTag = process.env.WORKER_TAG;
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ baseURL });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', (event) =>
      console.error('CSP violation', event.violatedDirective)
    );
  });
  page.on('console', (message) => {
    if (message.text().startsWith('CSP violation')) errors.push(message.text());
  });
  const nonces = new Set();
  // 같은 시점에도 요청마다 다른 엣지에서 이전 버전이 응답할 수 있다.
  const deadline = Date.now() + 90_000;
  async function currentResponse(path, load) {
    let response = await load();
    while (expectedTag && response.headers()['x-worker-tag'] !== expectedTag) {
      if (Date.now() >= deadline)
        assert.fail(`${path} did not serve Worker version ${expectedTag}`);
      await delay(3000);
      response = await load();
    }
    return response;
  }

  const root = await currentResponse('/', () =>
    page.request.get('/', { maxRedirects: 0, timeout: 10_000 })
  );
  assert.equal(root.status(), 307);
  assert.equal(root.headers().location, '/ko');

  async function check(path, status = 200) {
    const response = await currentResponse(path, () => page.goto(path));
    assert.equal(response.status(), status, path);
    const headers = response.headers();
    if (production) {
      if (status === 200) assert.doesNotMatch(headers['x-robots-tag'] ?? '', /noindex/i);
    } else {
      assert.equal(headers['x-robots-tag'], 'noindex');
    }
    const nonce = headers['content-security-policy']?.match(/'nonce-([^']+)'/)?.[1];
    assert.ok(nonce && !nonces.has(nonce), path);
    nonces.add(nonce);
    const html = await response.text();
    assert.match(html, /<main\b/);
    for (const [script] of html.matchAll(/<script\b[^>]*>/g))
      assert.ok(script.includes(nonce), path);
    assert.equal(
      await page.locator('html').getAttribute('lang'),
      path.startsWith('/ja') ? 'ja' : 'ko'
    );
    if (status === 200) {
      if (production) {
        const robots = await page
          .locator('meta[name="robots"]')
          .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')).join(','));
        assert.doesNotMatch(robots, /noindex/i);
      }
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute('href'),
        new URL(path, 'https://chanho.dev').href
      );
    }
    console.log(status, path);
    return html;
  }

  if (production) {
    const www = await page.request.get('https://www.chanho.dev/ja/posts?from=www', {
      maxRedirects: 0,
    });
    assert.equal(www.status(), 301);
    assert.equal(www.headers().location, 'https://chanho.dev/ja/posts?from=www');
  }
  const home = await check('/ko');
  await page.locator('footer button').first().click();
  const mail = await page
    .locator('footer a[href^="mailto:"]')
    .getAttribute('href', { timeout: 12000 });
  assert.ok(mail.length > 7 && !home.includes(mail.slice(7)));
  for (const path of ['/ja', '/ko/about', '/ja/about', '/ja/posts']) await check(path);
  for (const path of ['/ko/nope', '/ja/nope', '/fr/about', '/ja/posts/missing'])
    await check(path, 404);
  await check('/ko/posts');
  const post = await page.locator('main a[href^="/ko/posts/"]').first().getAttribute('href');
  await check(post);
  assert.ok((await page.title()).includes(await page.locator('main h1').first().innerText()));
  await page.waitForLoadState('networkidle');
  const translated = new URL(page.url()).pathname.replace(/^\/ko\//, '/ja/');
  const translation = page.waitForResponse(
    (r) => r.request().method() === 'HEAD' && new URL(r.url()).pathname === translated
  );
  await page.getByRole('button', { name: /JA ·/ }).click();
  const status = (await translation).status();
  assert.ok(status === 200 || status === 404);
  await page.waitForURL(status === 404 ? '/ja/posts' : translated);
  assert.deepEqual(errors, []);
  console.log('Workers smoke checks passed');
} finally {
  await browser.close();
}
