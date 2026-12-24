import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import nextConfig from '../../next.config';

const projectFile = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('deployment security configuration', () => {
  it('pins the package manager and supported Node release line', () => {
    const packageJson = JSON.parse(projectFile('package.json')) as {
      packageManager?: string;
      engines?: Record<string, string>;
    };

    expect(packageJson.packageManager).toBe('pnpm@11.18.0');
    expect(packageJson.engines?.node).toBe('>=24 <25');
    expect(projectFile('.nvmrc').trim()).toBe('24');
  });

  it('applies the app security headers to immutable Worker assets', async () => {
    const [path, ...headers] = projectFile('public/_headers').trim().split('\n');
    expect(path).toBe('/_next/static/*');
    const rules = await nextConfig.headers?.();
    const appHeaders = rules?.find((rule) => rule.source === '/:path*')?.headers;
    expect(appHeaders?.length).toBeGreaterThan(0);
    const values = headers.map((line) => line.trim());
    expect(values).toContain('Cache-Control: public, max-age=31536000, immutable');
    for (const { key, value } of appHeaders ?? []) {
      expect(values).toContain(`${key}: ${value}`);
    }
  });

  it('uses the App Router without an SPA catch-all redirect', () => {
    const redirects = existsSync(new URL('../../public/_redirects', import.meta.url))
      ? projectFile('public/_redirects')
      : '';
    expect(redirects).not.toContain('/index.html');
    expect(projectFile('package.json')).not.toContain('@tanstack/react-router');
  });
});
