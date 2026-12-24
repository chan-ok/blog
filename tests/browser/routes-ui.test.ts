import { expect, test } from './fixtures/site';

const post = {
  title: 'Recovered post',
  path: ['recovered'],
  tags: [],
  createdAt: '2026-09-01',
  updatedAt: null,
  published: true,
};

for (const path of ['/ko/about', '/ja/about', '/ko/posts', '/ko/']) {
  test(`retries the actual request after failure at ${path}`, async ({ page, site }) => {
    const isAbout = path.includes('about');
    const key = isAbout ? `README.${path.split('/')[1]}.md` : 'ko/index.json';
    site.sources({
      [key]: { failFirst: true, body: isAbout ? '# Recovered about' : JSON.stringify([post]) },
    });
    await page.goto(path);
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    await page
      .getByRole('button', { name: path.startsWith('/ja') ? '再試行' : '다시 시도' })
      .click();
    await expect(
      path.includes('about')
        ? page.getByRole('heading', { name: 'Recovered about', exact: true })
        : page.getByRole('link', { name: /Recovered post/ })
    ).toBeVisible();
    expect(site.requests.filter((source) => source === key)).toHaveLength(2);
    await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
  });
}

test('a malformed index is not cached, so retry reads the fixed upstream', async ({
  page,
  site,
}) => {
  site.sources({ 'ko/index.json': { body: '{' } });
  await page.goto('/ko/posts');
  await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
  site.sources({ 'ko/index.json': { body: JSON.stringify([post]) } });
  await page.getByRole('button', { name: '다시 시도' }).click();
  await expect(page.getByRole('link', { name: /Recovered post/ })).toBeVisible();
  expect(site.requests.filter((source) => source === 'ko/index.json')).toHaveLength(2);
});

test('a valid empty index is an empty success', async ({ page, site }) => {
  site.sources({ 'ko/index.json': { body: '[]' } });
  await page.goto('/ko/posts');
  await expect(page.getByText('포스트가 없습니다.', { exact: false })).toBeVisible();
  await expect(page.getByRole('main').getByRole('alert')).toHaveCount(0);
});

for (const path of ['/ko/about', '/ko/posts/recovered']) {
  test(`shows real router pending UI while awaiting ${path}`, async ({ page, site }) => {
    const about = path.endsWith('/about');
    site.sources({
      'ko/index.json': { body: JSON.stringify([post]) },
      [about ? 'README.ko.md' : 'ko/recovered.mdx']: {
        delay: 1400,
        body: '---\npublished: true\n---\n# Loaded markdown',
      },
    });
    await page.goto('/ko');
    const link = about
      ? page.locator('header a[href="/ko/about"]')
      : page.getByRole('link', { name: post.title });
    await link.click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Loaded markdown', exact: true })).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  });
}

test('URL locale, navigation, query/hash and browser back stay synchronized', async ({
  page,
  site,
}) => {
  site.sources({
    'README.ko.md': { body: '# Locale content' },
    'README.ja.md': { body: '# Locale content' },
  });
  await page.goto('/ja/about?tag=a&tag=b#section');
  const trigger = page.locator('header button');
  await expect(trigger).toHaveText('KO');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
  await expect(
    page.getByRole('link', { name: 'chanho.kim - ホーム', exact: true })
  ).toHaveAttribute('href', '/ja');
  await expect(trigger).toHaveAccessibleName(/^KO.*한국어/);
  await trigger.click();
  await expect(page).toHaveURL(/\/ko\/about\?tag=a&tag=b#section$/);
  await expect(trigger).toHaveText('JA');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await page.goBack();
  await expect(trigger).toHaveText('KO');
  await expect(page.getByRole('link', { name: '紹介', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/ja\/about\?tag=a&tag=b#section$/);
});

test('an encoded locale segment keeps the path, query and hash when switching language', async ({
  page,
  site,
}) => {
  site.sources({
    'README.ko.md': { body: '# Locale content' },
    'README.ja.md': { body: '# Locale content' },
  });
  await page.goto('/%6Bo/about?tag=a&tag=b#section');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ko');
  await page.locator('header button').click();
  await expect(page).toHaveURL(/\/ja\/about\?tag=a&tag=b#section$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'ja');
});

test('320px navigation is visible, keyboard focus is painted, and OG is PNG', async ({
  page,
  site,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  site.sources({ 'README.ko.md': { body: '# Ready' } });
  await page.goto('/ko/about');
  await expect(page.getByRole('heading', { name: 'Ready', exact: true })).toBeVisible();
  for (const name of ['chanho.kim - 홈', '소개', '글 목록'])
    await expect(page.getByRole('link', { name, exact: true })).toBeVisible();
  const trigger = page.locator('header button');
  await expect(trigger).toHaveAccessibleName(/^JA.*日本語/);
  const navigation = await page.getByRole('navigation').boundingBox();
  expect(navigation?.height).toBeLessThan(85);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    if (await trigger.evaluate((e) => e === document.activeElement)) break;
  }
  expect(
    await trigger.evaluate(
      (e) =>
        e.matches(':focus-visible') &&
        (getComputedStyle(e).boxShadow !== 'none' ||
          (getComputedStyle(e).outlineStyle !== 'none' &&
            parseFloat(getComputedStyle(e).outlineWidth) > 0))
    )
  ).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const url = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(url).toBe('https://chanho.dev/image/git-profile.png');
  const response = await page.request.get(new URL(url!).pathname);
  expect(response.headers()['content-type']).toContain('image/png');
  expect((await response.body()).subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
});
