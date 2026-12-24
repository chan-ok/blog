import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

import { chromium, errors as playwrightErrors } from 'playwright';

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
  console.log('Launching Chromium', expectedTag ?? baseURL);
  browser = await chromium.launch({
    headless: !process.argv.includes('--headed'),
    timeout: 45_000,
  });
  const page = await browser.newPage({ baseURL });
  page.setDefaultTimeout(20_000);
  page.setDefaultNavigationTimeout(45_000);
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
    console.log('GET', path);
    for (;;) {
      // 이미지나 외부 스크립트의 로드가 끝나기 전에 문서 응답부터 검사한다.
      const response = await page.goto(path, { waitUntil: 'commit' });
      assert.ok(response, path);
      assertNoChallenge(response);
      console.log(response.status(), response.url());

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
    await page.waitForLoadState('domcontentloaded');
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
    return html;
  }

  async function clickForResponse(button, method, path) {
    // 서버에서 렌더링한 버튼에 이벤트가 연결될 시간을 준다. 분석 요청이
    // 계속돼도 아래의 실제 클릭과 응답 검증은 반드시 실행한다.
    try {
      await page.waitForLoadState('networkidle', { timeout: 4_000 });
    } catch (error) {
      if (!(error instanceof playwrightErrors.TimeoutError)) throw error;
    }
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === method && new URL(r.url()).pathname === path
      ),
      button.click(),
    ]);
    assertNoChallenge(response);
    console.log(response.status(), method, path);
    return response;
  }

  const home = await check('/ko', 200, { from: '/', status: 307, location: '/ko' });
  const contact = await clickForResponse(
    page.locator('footer button').first(),
    'POST',
    '/api/contact/email'
  );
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
  const translated = new URL(page.url()).pathname.replace(/^\/ko\//, '/ja/');
  const [translation, landing] = await Promise.all([
    clickForResponse(page.getByRole('button', { name: /JA ·/ }), 'HEAD', translated),
    page.waitForResponse(
      (r) => r.request().isNavigationRequest() && r.frame() === page.mainFrame()
    ),
  ]);
  const status = translation.status();
  assert.ok(status === 200 || status === 404);
  assertNoChallenge(landing);
  assert.equal(landing.status(), 200, landing.url());
  if (expectedTag) assert.equal(landing.headers()['x-worker-tag'], expectedTag);
  await page.waitForURL(status === 404 ? '/ja/posts' : translated, {
    waitUntil: 'domcontentloaded',
  });
  assert.equal(await page.locator('html').getAttribute('lang'), 'ja');
  assert.deepEqual(errors, []);
  console.log('Workers smoke checks passed');
} finally {
  await browser?.close();
  await server?.close();
}
