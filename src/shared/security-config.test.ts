import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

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

  it('publishes Next output without the SPA catch-all redirect', () => {
    const config = projectFile('netlify.toml');
    expect(config).toContain('publish = ".next"');
    expect(config).not.toContain('/index.html');
    expect(projectFile('package.json')).not.toContain('@tanstack/react-router');
  });
});
