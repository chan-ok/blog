import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import cloudflareConfig from '../../cloudflare.config';
import nextConfig from '../../next.config';

const projectFile = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('deployment security configuration', () => {
  it('keeps pull requests in CI and deploys only pushes to main', () => {
    const workflow = parse(projectFile('.github/workflows/cloudflare-workers.yml'));
    expect(workflow.on).toEqual({ pull_request: null, push: { branches: ['main'] } });
    expect(workflow.jobs.verify.environment).toBeUndefined();
    expect(JSON.stringify(workflow.jobs.verify)).not.toContain('secrets.');
    expect(workflow.jobs.deploy.if.trim()).toBe(
      "github.event_name == 'push' && github.repository == 'chan-ok/blog' && github.ref == 'refs/heads/main'"
    );
    expect(workflow.jobs.deploy.environment.name).toBe('cloudflare-production');
  });

  it('disables public workers.dev and version URLs on the only Worker', () => {
    expect(cloudflareConfig.worker).toMatchObject({
      name: 'chanho-blog-production',
      workersDev: false,
      previewUrls: false,
    });
  });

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
