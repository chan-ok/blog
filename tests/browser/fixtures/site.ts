import { fork } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, symlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

import { test as base } from 'playwright/test';

type Source = { body?: string; status?: number; delay?: number; failFirst?: boolean };
type Site = { sources: (entries: Record<string, Source>) => void; requests: string[]; url: string };

// 각 테스트는 같은 빌드의 독립 복사본을 사용한다. 실제 .next 캐시에 가짜 글이 들어가지 않는다.
export const test = base.extend<{ site: Site }>({
  site: async ({ browserName }, provide, testInfo) => {
    const dir = testInfo.outputPath('site-' + browserName);
    mkdirSync(dir, { recursive: true });
    const sources = (entries: Record<string, Source>) =>
      writeFileSync(join(dir, 'sources.json'), JSON.stringify(entries));
    sources({});
    for (const name of ['public', 'node_modules'])
      symlinkSync(resolve(name), join(dir, name), 'dir');
    for (const name of ['next.config.ts', 'package.json', 'tsconfig.json'])
      cpSync(name, join(dir, name));
    cpSync('.next', join(dir, '.next'), {
      recursive: true,
      filter: (src) => !/^\.next[/\\](cache|dev|diagnostics|trace)([/\\]|$)/.test(src),
    });
    const child = fork(new URL('./next-server.mjs', import.meta.url), [], {
      cwd: dir,
      execArgv: [],
      env: {
        ...process.env,
        CONTACT_EMAIL: 'fixture-contact@example.org',
        NODE_ENV: 'production',
        NEXT_TELEMETRY_DISABLED: '1',
      },
    });
    const requests: string[] = [];
    try {
      const serverPort = await new Promise<number>((accept, reject) => {
        child.once('exit', (code) => reject(new Error(`Next fixture stopped: ${code}`)));
        child.on('message', ({ source, port }: { source?: string; port?: number }) => {
          if (source) requests.push(source);
          if (port) accept(port);
        });
      });
      await provide({ sources, requests, url: `http://127.0.0.1:${serverPort}` });
    } finally {
      if (child.exitCode === null && !child.signalCode) {
        const exited = once(child, 'exit');
        child.kill();
        await exited;
      }
    }
  },
  baseURL: async ({ site }, provide) => provide(site.url),
});
export { expect } from 'playwright/test';
