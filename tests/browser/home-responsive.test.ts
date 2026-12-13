import type { Locator } from 'playwright/test';

import { expect, test } from './fixtures/site';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface LayoutSnapshot {
  imageFrame: Box;
  introCopy: Box;
  firstPost: Box;
}

const viewports = [
  { width: 320, expectedImageWidth: 62 },
  { width: 375, expectedImageWidth: 71 },
  { width: 390, expectedImageWidth: 74 },
  { width: 768, expectedImageWidth: 108 },
  { width: 1023, expectedImageWidth: 108 },
  { width: 1440, expectedImageWidth: 108 },
];

const post = {
  title: '검색 화면을 만들며 배운 것',
  path: ['blog', 'search'],
  tags: [],
  createdAt: '2026-02-10T00:00:00Z',
  updatedAt: null,
  published: true,
};

async function getVisibleBox(locator: Locator, message: string): Promise<Box> {
  const box = await locator.boundingBox();
  expect(box, message).not.toBeNull();
  return box as Box;
}

test.describe('responsive home introduction', () => {
  for (const { width, expectedImageWidth } of viewports) {
    test(`keeps a compact two-column intro without layout shift at ${width}px`, async ({
      page,
      site,
    }) => {
      await page.setViewportSize({ width, height: 720 });
      site.sources({ 'ko/index.json': { body: JSON.stringify([post]) } });
      const errors: string[] = [];

      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      page.on('pageerror', (error) => errors.push(error.message));

      let releaseImage!: () => void;
      const imageGate = new Promise<void>((resolve) => {
        releaseImage = resolve;
      });

      await page.route('**/_next/image?**', async (route) => {
        await imageGate;
        await route.continue();
      });

      const imageRequested = page.waitForRequest(
        (request) => new URL(request.url()).searchParams.get('url') === '/image/git-profile.png'
      );
      await page.goto('/ko/', { waitUntil: 'domcontentloaded' });
      await imageRequested;

      const image = page.locator('main img');
      await image.waitFor({ state: 'attached' });

      const imageFrame = image.locator('..');
      const introCopy = page.locator('main h1');
      const skeleton = imageFrame.locator('[aria-hidden="true"].animate-pulse');
      const firstPost = page.locator('main li a').first();
      await expect(skeleton).toBeVisible();
      await expect(firstPost).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const readLayout = async (): Promise<LayoutSnapshot> => ({
        imageFrame: await getVisibleBox(imageFrame, `${width}px image frame`),
        introCopy: await getVisibleBox(introCopy, `${width}px introduction copy`),
        firstPost: await getVisibleBox(firstPost, `${width}px first post`),
      });

      const before = await readLayout();
      releaseImage();
      await image.evaluate((element: HTMLImageElement) => element.decode());
      await expect(skeleton).toHaveCount(0);
      const after = await readLayout();

      expect(before.imageFrame.width).toBeCloseTo(expectedImageWidth, 0);
      expect(before.imageFrame.height).toBeCloseTo(expectedImageWidth, 0);
      expect(before.imageFrame.x + before.imageFrame.width).toBeLessThan(before.introCopy.x);
      expect(before.firstPost.y).toBeGreaterThan(before.imageFrame.y + before.imageFrame.height);
      expect(Math.abs(after.firstPost.y - before.firstPost.y)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(after.imageFrame.height - before.imageFrame.height)).toBeLessThanOrEqual(0.5);
      await expect(firstPost).toBeInViewport({ ratio: 1 });
      await expect(firstPost).toHaveAccessibleName(post.title);
      await expect(firstPost).toHaveAttribute('href', '/ko/posts/blog/search');
      await expect(imageFrame).toHaveAttribute('href', '/ko/about');
      await expect(introCopy).toContainText('김찬호');
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
      expect(errors).toEqual([]);
    });
  }
});

test('the home and archive share unnumbered, dated rows that wrap long titles', async ({
  page,
  site,
}) => {
  const longTitle = 'TypeScript'.repeat(12);
  site.sources({ 'ko/index.json': { body: JSON.stringify([{ ...post, title: longTitle }]) } });
  await page.goto('/ko/');
  for (const path of ['/ko', '/ko/posts']) {
    if (path === '/ko/posts') {
      await page.getByRole('link', { name: '전체 보기' }).click();
      await expect(page).toHaveURL(/\/ko\/posts\/?$/);
    }
    const row = page.locator('main li');
    const link = row.getByRole('link');
    await expect(link).toHaveAccessibleName(longTitle);
    await expect(row.locator('time')).toHaveAttribute('datetime', '2026-02-10T00:00:00.000Z');
    await expect(row).toHaveText(`${longTitle}2026.02`);
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const titleBox = await getVisibleBox(link, 'post title');
      const dateBox = await getVisibleBox(row.locator('time'), 'date');
      if (width === 320) {
        expect(dateBox.y + dateBox.height).toBeLessThanOrEqual(titleBox.y);
      } else {
        expect(titleBox.x + titleBox.width).toBeLessThan(dateBox.x);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true
      );
    }
  }
});

test('the Japanese name stays on one line above the empty index on a small phone', async ({
  page,
  site,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  site.sources({ 'ja/index.json': { body: '[]' } });
  await page.goto('/ja/');
  await expect(page.getByText('投稿はまだありません。')).toBeVisible();
  const lines = await page.locator('main h1').evaluate((heading) => {
    const name = 'キム・チャンホ';
    const start = heading.textContent.indexOf(name);
    const range = document.createRange();
    range.setStart(heading.firstChild!, start);
    range.setEnd(heading.firstChild!, start + name.length);
    return range.getClientRects().length;
  });
  expect(lines).toBe(1);
  await expect(page.locator('main a:has(img)')).toHaveAttribute('href', '/ja/about');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
