import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium } from 'playwright';

const local = process.argv.includes('--local') || !process.env.WORKER_URL;
if (!local) assert.equal(process.env.WORKER_URL, 'https://chanho.dev');
const server = local
  ? await (await import('vite')).preview({ preview: { host: '127.0.0.1' } })
  : null;
const baseURL = local ? server.resolvedUrls.local[0] : process.env.WORKER_URL;
const expectedTag = local ? undefined : process.env.WORKER_TAG;

function assertNoChallenge(response) {
  const headers = response.headers();
  if (headers['cf-mitigated'] === 'challenge') {
    throw new Error(`Cloudflare challenged ${response.url()} (Ray ID ${headers['cf-ray']})`);
  }
}

let browser;
try {
  browser = await chromium.launch({ headless: !process.argv.includes('--headed') });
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
  async function navigate(path, redirect) {
    for (;;) {
      const response = await page.goto(path);
      assert.ok(response, path);
      assertNoChallenge(response);

      const workerResponses = [response];
      if (redirect) {
        // Chromium이 이동을 마친 뒤 첫 응답의 상태와 Location도 확인한다.
        const request = response.request().redirectedFrom();
        assert.ok(request, `Missing redirect from ${path}`);
        assert.equal(request.url(), new URL(path, baseURL).href);
        const first = await request.response();
        assert.equal(first.status(), redirect.status, path);
        assert.equal(first.headers().location, redirect.location, path);
        assert.equal(response.url(), new URL(redirect.location, baseURL).href);
        // Worker는 www의 301을 버전 헤더 추가 전에 반환한다.
        if (path === '/') workerResponses.push(first);
      }

      if (
        !expectedTag ||
        workerResponses.every((r) => r.headers()['x-worker-tag'] === expectedTag)
      ) {
        if (redirect) console.log(redirect.status, path, '→', redirect.location);
        return response;
      }
      if (Date.now() >= deadline)
        assert.fail(`${path} did not serve Worker version ${expectedTag}`);
      await delay(3000);
    }
  }

  async function check(path, status = 200, redirect) {
    const response = await navigate(redirect?.from ?? path, redirect);
    assert.equal(response.status(), status, path);
    const headers = response.headers();
    if (status === 200) assert.doesNotMatch(headers['x-robots-tag'] ?? '', /noindex/i);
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
      const robots = await page
        .locator('meta[name="robots"]')
        .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')).join(','));
      assert.doesNotMatch(robots, /noindex/i);
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute('href'),
        new URL(path, 'https://chanho.dev').href
      );
    }
    await page.locator('main').first().waitFor({ state: 'visible' });
    console.log(status, path);
    return html;
  }

  const home = await check('/ko', 200, { from: '/', status: 307, location: '/ko' });
  await page.waitForLoadState('networkidle');
  const [contact] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/contact/email'
    ),
    page.locator('footer button').first().click(),
  ]);
  assertNoChallenge(contact);
  assert.equal(contact.status(), 200, '/api/contact/email');
  const mail = await page
    .locator('footer a[href^="mailto:"]')
    .getAttribute('href', { timeout: 12000 });
  assert.ok(mail.length > 7 && !home.includes(mail.slice(7)));
  for (const path of ['/ja', '/ko/about', '/ja/about']) await check(path);
  if (local) {
    await check('/ja/posts');
  } else {
    await check('/ja/posts', 200, {
      from: 'https://www.chanho.dev/ja/posts?from=www',
      status: 301,
      location: 'https://chanho.dev/ja/posts?from=www',
    });
  }
  for (const path of ['/ko/nope', '/ja/nope', '/fr/about', '/ja/posts/missing'])
    await check(path, 404);
  await check('/ko/posts');
  const post = await page.locator('main a[href^="/ko/posts/"]').first().getAttribute('href');
  await check(post);
  assert.ok((await page.title()).includes(await page.locator('main h1').first().innerText()));
  await page.waitForLoadState('networkidle');
  const translated = new URL(page.url()).pathname.replace(/^\/ko\//, '/ja/');
  const [translation] = await Promise.all([
    page.waitForResponse(
      (r) => r.request().method() === 'HEAD' && new URL(r.url()).pathname === translated
    ),
    page.getByRole('button', { name: /JA ·/ }).click(),
  ]);
  assertNoChallenge(translation);
  const status = translation.status();
  assert.ok(status === 200 || status === 404);
  await page.waitForURL(status === 404 ? '/ja/posts' : translated);
  assert.deepEqual(errors, []);
  console.log('Workers smoke checks passed');
} finally {
  await browser?.close();
  await server?.close();
}
