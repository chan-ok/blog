import { test, expect } from './fixtures/site';

test('renders initial HTML and fresh CSP nonces without client-side GitHub calls', async ({
  site,
  request,
  page,
}) => {
  site.sources({ 'ko/index.json': { body: '[]' } });
  const root = await request.get('/', { maxRedirects: 0 });
  expect(root.status()).toBe(307);
  expect(root.headers().location).toBe('/ko');
  const nonces = [];
  for (let i = 0; i < 2; i++) {
    const response = await request.get('/ko');
    expect(response.status()).toBe(200);
    const policy = response.headers()['content-security-policy'];
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    nonces.push(nonce);
    const html = await response.text();
    expect(html).toContain('안녕하세요. 김찬호입니다.');
    expect(html).toContain('포스트가 없습니다.');
    expect(html).toContain('https://chanho.dev/ko');
    for (const script of html.match(/<script[^>]*>/g) ?? [])
      expect(script).toContain(`nonce="${nonce}"`);
    expect(response.headers()['cache-control']).toContain('no-store');
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
    expect(response.headers()['x-frame-options']).toBe('DENY');
  }
  expect(nonces[0]).not.toBe(nonces[1]);
  expect(site.requests).toEqual(['ko/index.json']);
  const failures: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('raw.githubusercontent.com')) failures.push(r.url());
  });
  page.on('pageerror', (e) => failures.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text());
  });
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) => console.error(e.violatedDirective))
  );
  await page.goto('/ko');
  await expect(page.locator('main img')).toBeVisible();
  await expect(page.locator('main .animate-pulse')).toHaveCount(0);
  expect(failures).toEqual([]);
});

test('drafts, tests, missing data and unknown URLs return 404 with no content in HTML or RSC', async ({
  site,
  request,
}) => {
  const entries = [
    { name: 'reserved', pub: 'true', tag: 'draft' },
    { name: 'check', pub: 'true', tag: 'test' },
    { name: 'secret', pub: 'false', tag: 'blog' },
    { name: 'unset', pub: '', tag: 'blog' },
  ];
  site.sources(
    Object.fromEntries(
      entries.map(({ name, pub, tag }) => [
        `ko/${name}.mdx`,
        {
          body: `---\ntitle: Hidden-Title\n${pub ? `published: ${pub}` : ''}\ntags: [${tag}]\n---\nForbidden-Body`,
        },
      ])
    )
  );
  for (const path of [
    ...entries.map(({ name }) => `/ko/posts/${name}`),
    '/ko/posts/missing',
    '/ko/unknown',
    '/fr/about',
  ]) {
    const html = await request.get(path);
    expect(html.status(), path).toBe(404);
    expect(await html.text()).not.toMatch(/Forbidden-Body|Hidden-Title/);
    const payload = await request.get(path, { headers: { RSC: '1' } });
    expect(payload.headers()['content-type']).toContain('text/x-component');
    expect(await payload.text()).not.toMatch(/Forbidden-Body|Hidden-Title/);
  }
});

test('public nested Unicode Markdown works before hydration and preserves the original URL', async ({
  site,
  request,
  page,
  context,
}) => {
  const path = '/ko/posts/폴더_이름/日本語_기록';
  const body =
    '---\npublished: true\ntitle: 테스트 글\nsummary: 설명입니다\n---\n# 첫 섹션\n\n기록입니다.\n\n```js\nconst x = 42;\n```\n\n```mermaid\nflowchart LR\n A[Start] --> B[End]\n```';
  site.sources({ 'ko/폴더_이름/日本語 기록.md': { body } });
  const response = await request.get(path);
  expect(response.status()).toBe(200);
  const html = (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
  expect(html).toContain('기록입니다.');
  expect(html).toContain('테스트 글 | chanho.kim');
  expect(html).toContain('설명입니다');
  expect(html).toContain('https://chanho.dev' + encodeURI(path));
  expect(site.requests).toEqual(['ko/폴더_이름/日本語 기록.mdx', 'ko/폴더_이름/日本語 기록.md']);
  const failures: string[] = [];
  page.on('pageerror', (err) => failures.push(err.message));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      console.error('CSP', e.violatedDirective)
    )
  );
  page.on('console', (msg) => {
    if (msg.type() === 'error') failures.push(msg.text());
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto(path);
  await expect(page.locator('main aside')).toContainText('첫 섹션');
  await expect(page.locator('pre .hljs-keyword')).toContainText('const');
  await page.getByRole('button', { name: 'Copy code' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('const x = 42;');
  await expect(page.getByTestId('mermaid-svg').locator('svg')).toBeVisible({ timeout: 10000 });
  expect(failures).toEqual([]);
});

test('locale, profile headings and private filters survive concurrent server renders', async ({
  site,
  request,
}) => {
  const data = ['public', 'test', 'draft'].map((tag) => ({
    path: [tag],
    title: `entry-${tag}`,
    tags: [tag],
    published: true,
    createdAt: '2026-01-01',
  }));
  const body = JSON.stringify(data);
  site.sources({
    'ko/index.json': { body },
    'ja/index.json': { body },
    'README.ko.md': { body: '## Tech Stack\n\n### Now\n\n### Previously\n\n### Exploring' },
  });
  for (const suffix of ['', '/posts']) {
    const [ko, ja] = await Promise.all(
      ['ko', 'ja'].map(async (locale) => (await request.get('/' + locale + suffix)).text())
    );
    expect(ko).toContain('lang="ko"');
    expect(ja).toContain('lang="ja"');
    for (const doc of [ko, ja]) {
      expect(doc).toContain('entry-public');
      expect(doc).not.toMatch(/entry-(draft|test)/);
    }
    if (!suffix) {
      expect(ko).toContain('김찬호');
      expect(ja).toContain('キム・チャンホ');
    }
  }
  const profile = await request.get('/ko/about');
  expect(await profile.text()).toMatch(
    /<h3[^>]+id="now"[\s\S]+id="previously"[\s\S]+id="exploring"/
  );
});

test('page and metadata resolve literal-percent and encoded slugs to the same post', async ({
  site,
  request,
}) => {
  site.sources({
    'ko/100%.mdx': { body: '---\npublished: true\ntitle: Percent-Title\n---\nPercent-Body' },
    'ko/part 1.mdx': { body: '---\npublished: true\ntitle: Space-Title\n---\nSpace-Body' },
  });
  for (const [path, name] of [
    ['/ko/posts/100%25', 'Percent'],
    ['/ko/posts/part%201', 'Space'],
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    expect(html).toContain(`${name}-Body`);
    expect(html).toContain(`${name}-Title | chanho.kim`);
    expect(html).toContain(`https://chanho.dev${path}`);
  }
  // 리터럴 `%XX`가 남는 slug는 다른 글로 바꿔 읽지 않고 본문과 메타데이터 모두 404다.
  const before = site.requests.length;
  for (const path of ['/ko/posts/100%2525', '/ko/posts/part%25201']) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text()).not.toMatch(/(Percent|Space)-(Title|Body)/);
  }
  expect(site.requests.slice(before)).toEqual([]);
});
