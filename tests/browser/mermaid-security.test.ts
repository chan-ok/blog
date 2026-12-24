import { fileURLToPath } from 'node:url';

import { expect, test, type Locator, type Page } from 'playwright/test';
import { build } from 'vite';

interface MermaidSecurityModule {
  renderComponent: (code: string, locale: string) => Promise<void>;
  renderDiagram: (code: string) => Promise<{ original: string; sanitized: string }>;
  hardenMermaidSvg: (svg: string) => string;
  sanitizeMermaidSvg: (svg: string) => string;
}

const entry = fileURLToPath(new URL('./fixtures/mermaid-security-entry.ts', import.meta.url));

let browserBundle = '';

test.beforeAll(async () => {
  const result = await build({
    configFile: false,
    logLevel: 'silent',
    define: {
      'process.env.NODE_ENV': JSON.stringify('production'),
    },
    build: {
      write: false,
      minify: false,
      lib: {
        entry,
        name: 'MermaidSecurityTest',
        formats: ['iife'],
      },
    },
  });

  const outputs = Array.isArray(result) ? result : [result];
  const entryChunk = outputs
    .flatMap((output) => ('output' in output ? output.output : []))
    .find((item) => item.type === 'chunk' && item.isEntry);
  if (!entryChunk || entryChunk.type !== 'chunk') {
    throw new Error('Failed to build the Mermaid security browser fixture');
  }

  browserBundle = entryChunk.code;
});

async function installSecurityModule(page: Page) {
  await page.route('**/*', (route) => route.abort());
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ content: browserBundle });
}

function relativeLuminance(color: string) {
  const rgb = color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  expect(rgb, color).not.toBeNull();
  const [red, green, blue] = rgb!.slice(1).map((value) => {
    const channel = Number(value) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

async function expectReadableFlowchart(svg: Locator) {
  const geometry = await svg.evaluate((element) => {
    const bounds = element.getBoundingClientRect().toJSON();
    const labels = [...element.querySelectorAll('text')].filter((node) =>
      ['Start', 'End'].includes(node.textContent?.trim() ?? '')
    );
    return {
      bounds,
      labels: labels.map((node) => ({
        text: node.textContent?.trim(),
        ...node.getBoundingClientRect().toJSON(),
      })),
    };
  });
  expect(geometry.labels).toHaveLength(2);
  const start = geometry.labels.find((label) => label.text === 'Start')!;
  const end = geometry.labels.find((label) => label.text === 'End')!;
  for (const label of geometry.labels) {
    expect(label.width).toBeGreaterThan(0);
    expect(label.height).toBeGreaterThan(0);
    expect(label.left).toBeGreaterThanOrEqual(geometry.bounds.left);
    expect(label.top).toBeGreaterThanOrEqual(geometry.bounds.top);
    expect(label.right).toBeLessThanOrEqual(geometry.bounds.right);
    expect(label.bottom).toBeLessThanOrEqual(geometry.bounds.bottom);
  }
  expect(start.right).toBeLessThan(end.left);
  const colors = await svg.evaluate((element) =>
    [...element.querySelectorAll('g.node')].map((node) => ({
      text: getComputedStyle(node.querySelector('text')!).fill,
      background: getComputedStyle(node.querySelector('rect')!).fill,
    }))
  );
  expect(colors).toHaveLength(2);
  for (const color of colors) {
    const textLuminance = relativeLuminance(color.text);
    const backgroundLuminance = relativeLuminance(color.background);
    const contrast =
      (Math.max(textLuminance, backgroundLuminance) + 0.05) /
      (Math.min(textLuminance, backgroundLuminance) + 0.05);
    expect(contrast, JSON.stringify(color)).toBeGreaterThanOrEqual(4.5);
  }
}

test.describe('Mermaid SVG security boundary', () => {
  test('removes executable and externally loading SVG content', async ({ page }) => {
    await installSecurityModule(page);

    const maliciousSvg = `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="alert(1)">
        <script>alert(1)</script>
        <foreignObject><iframe src="https://attacker.example/frame"></iframe></foreignObject>
        <style>@import "https://attacker.example/style.css";</style>
        <style>@keyframes attack { from { fill: url(https://attacker.example/keyframe); } }</style>
        <a href="https://attacker.example/link"><text>unsafe</text></a>
        <image href="https://attacker.example/pixel" />
        <rect style="fill:url(https://attacker.example/pixel)" />
        <use xlink:href="https://attacker.example/symbol" />
        <image src="data:image/svg+xml,unsafe" />
        <a href="javascript:alert(1)"><text>script URI</text></a>
        <rect fill="url(https://attacker.example/fill)" filter="url(https://attacker.example/filter)" />
        <path marker-end="url(#safe)" />
        <a href="#safe"><text>safe fragment</text></a>
      </svg>
    `;

    const sanitized = await page.evaluate(
      ({ svg }) => {
        const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
          .mermaidSecurity;
        return module.sanitizeMermaidSvg(svg);
      },
      { svg: maliciousSvg }
    );

    expect(sanitized).not.toContain('<script');
    expect(sanitized).not.toContain('foreignObject');
    expect(sanitized).not.toContain('onload');
    expect(sanitized).not.toContain('attacker.example');
    expect(sanitized).not.toContain('javascript:');
    expect(sanitized).not.toContain('data:image');
    expect(sanitized).toContain('href="#safe"');
    expect(sanitized).toContain('marker-end="url(#safe)"');
  });

  test('rejects malformed SVG after parsing', async ({ page }) => {
    await installSecurityModule(page);

    const hardened = await page.evaluate(() => {
      const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
        .mermaidSecurity;
      return module.hardenMermaidSvg('<svg><g></svg>');
    });

    expect(hardened).toBe('');
  });
});

for (const directive of [
  '',
  '%%{init: {"htmlLabels":true,"flowchart":{"htmlLabels":true}}}%%\n',
  '---\nconfig:\n  htmlLabels: true\n  flowchart:\n    htmlLabels: true\n---\n',
]) {
  test(
    'preserves actual Mermaid SVG labels despite content config: ' + JSON.stringify(directive),
    async ({ page }, testInfo) => {
      await installSecurityModule(page);
      const { original, sanitized } = await page.evaluate(async (code) => {
        const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
          .mermaidSecurity;
        return module.renderDiagram(code);
      }, directive + 'flowchart LR\n A[Start] --> B[End]');
      await testInfo.attach('original-mermaid.svg', {
        body: original,
        contentType: 'image/svg+xml',
      });
      await testInfo.attach('sanitized-mermaid.svg', {
        body: sanitized,
        contentType: 'image/svg+xml',
      });
      const geometry = await page.evaluate(
        ({ originalSvg, sanitizedSvg }) => {
          const parser = new DOMParser();
          const before = parser.parseFromString(originalSvg, 'image/svg+xml');
          const after = parser.parseFromString(sanitizedSvg, 'image/svg+xml');
          return {
            originalStyles: [...before.querySelectorAll('style')].map((node) => node.textContent),
            sanitizedStyles: [...after.querySelectorAll('style')].map((node) => node.textContent),
            originalViewBox: before.documentElement.getAttribute('viewBox'),
            sanitizedViewBox: after.documentElement.getAttribute('viewBox'),
            originalTransforms: [...before.querySelectorAll('[transform]')].map((node) =>
              node.getAttribute('transform')
            ),
            sanitizedTransforms: [...after.querySelectorAll('[transform]')].map((node) =>
              node.getAttribute('transform')
            ),
          };
        },
        { originalSvg: original, sanitizedSvg: sanitized }
      );
      expect(geometry.originalStyles.length).toBeGreaterThan(0);
      expect(geometry.sanitizedStyles).toEqual(geometry.originalStyles);
      expect(geometry.originalViewBox).toBeTruthy();
      expect(geometry.sanitizedViewBox).toBe(geometry.originalViewBox);
      expect(geometry.originalTransforms.length).toBeGreaterThan(0);
      expect(geometry.sanitizedTransforms).toEqual(geometry.originalTransforms);
      await page.setContent(sanitized);
      await expect(page.locator('svg text').filter({ hasText: 'Start' })).toBeVisible();
      await expect(page.locator('svg text').filter({ hasText: 'End' })).toBeVisible();
      expect(sanitized).not.toContain('foreignObject');
      await expectReadableFlowchart(page.locator('svg'));
      const screenshotPath = testInfo.outputPath('readable-mermaid.png');
      await page.locator('svg').screenshot({ path: screenshotPath });
      await testInfo.attach('readable-mermaid', { path: screenshotPath, contentType: 'image/png' });
    }
  );
}

for (const [locale, heading, source] of [
  ['ko', '다이어그램 오류', '소스 코드 보기'],
  ['ja', '図のエラー', 'ソースコードを表示'],
]) {
  test('localizes Mermaid errors and source controls: ' + locale, async ({ page }) => {
    await installSecurityModule(page);
    await page.evaluate(async (language) => {
      const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
        .mermaidSecurity;
      await module.renderComponent('invalid diagram', language);
    }, locale);
    await expect(page.getByText(heading, { exact: true })).toBeVisible();
    await expect(page.getByText(source, { exact: true })).toBeVisible();
  });
}

test('renders a real Mermaid component with readable labels', async ({ page }) => {
  await installSecurityModule(page);
  await page.evaluate(async () => {
    const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
      .mermaidSecurity;
    await module.renderComponent('flowchart LR\n A[Start] --> B[End]', 'ko');
  });
  await expect(
    page.getByTestId('mermaid-svg').locator('text').filter({ hasText: 'Start' })
  ).toBeVisible();
  await expect(
    page.getByTestId('mermaid-svg').locator('text').filter({ hasText: 'End' })
  ).toBeVisible();
  await expectReadableFlowchart(page.getByTestId('mermaid-svg').locator('svg'));
});

for (const attribute of ['fill', 'filter']) {
  test(
    'strips escaped resource functions in SVG ' + attribute + ' before DOM insertion',
    async ({ page }) => {
      await installSecurityModule(page);
      const requests: string[] = [];
      await page.route('**/*', async (route) => {
        requests.push(route.request().url());
        await route.abort();
      });
      const sanitized = await page.evaluate((attributeName) => {
        const module = (window as unknown as { mermaidSecurity: MermaidSecurityModule })
          .mermaidSecurity;
        const escapedUrl = String.raw`u\72l(https://attacker.example/payload.svg#paint)`;
        return module.sanitizeMermaidSvg(
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><defs><linearGradient id="safe"><stop stop-color="red"/></linearGradient></defs><rect id="unsafe" width="40" height="40" ${attributeName}="${escapedUrl}"/><rect id="local" x="50" width="40" height="40" fill="url(#safe)"/></svg>`
        );
      }, attribute);
      await page.setContent(sanitized);
      await page.screenshot();
      await page.waitForLoadState('networkidle');
      expect.soft(requests).toEqual([]);
      expect(await page.locator('#unsafe').getAttribute(attribute)).toBeNull();
      await expect(page.locator('#local')).toHaveAttribute('fill', 'url(#safe)');
    }
  );
}
