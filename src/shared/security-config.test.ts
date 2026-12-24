import { existsSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';

import cloudflareConfig from '../../cloudflare.config';
import nextConfig from '../../next.config';

const projectFile = (path: string) =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

describe('deployment security configuration', () => {
  const workflow = parse(projectFile('.github/workflows/cloudflare-workers.yml'));

  it('keeps pull requests in CI and deploys only pushes to main', () => {
    expect(workflow.on).toEqual({
      pull_request: null,
      push: { branches: ['main'] },
      workflow_dispatch: {
        inputs: { worker_tag: { type: 'string', required: true, description: expect.any(String) } },
      },
    });
    expect(workflow.jobs.verify.if).toBe("github.event_name != 'workflow_dispatch'");
    expect(workflow.jobs.verify.environment).toBeUndefined();
    expect(JSON.stringify(workflow.jobs.verify)).not.toContain('secrets.');
    expect(workflow.jobs.deploy.if.trim()).toBe(
      "github.event_name == 'push' && github.repository == 'chan-ok/blog' && github.ref == 'refs/heads/main'"
    );
    expect(workflow.jobs.deploy.environment.name).toBe('cloudflare-production');
  });

  it('rechecks production without deployment credentials or ignored browser failures', () => {
    const { browser, deploy } = workflow.jobs;
    expect(workflow.permissions).toEqual({ contents: 'read' });
    expect(browser.needs).toBe('deploy');
    expect(browser.if).toContain(
      "github.event_name == 'workflow_dispatch' || needs.deploy.result == 'success'"
    );
    expect(browser.environment).toBeUndefined();
    expect(JSON.stringify(browser)).not.toContain('secrets.');
    expect(deploy.outputs.worker_tag).toBe('${{ steps.release.outputs.worker_tag }}');
    expect(browser.env.WORKER_URL).toBe('https://chanho.dev');
    expect(browser.env.WORKER_TAG).toBe(
      '${{ inputs.worker_tag || needs.deploy.outputs.worker_tag }}'
    );
    expect(browser['continue-on-error']).toBeUndefined();
    expect(browser.steps.at(-1)).toEqual({
      name: expect.any(String),
      'timeout-minutes': 4,
      run: 'node tests/workers-smoke.mjs --headed',
    });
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
