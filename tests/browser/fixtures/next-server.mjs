import { once } from 'node:events';
// 테스트 프로세스에서만 GitHub 요청을 대체한다. 운영 앱에는 테스트 URL이나 제어 경로를 넣지 않는다.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { setTimeout as delay } from 'node:timers/promises';

import next from 'next';

const upstream = globalThis.fetch;
const requests = new Map();
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin !== 'https://raw.githubusercontent.com') return upstream(input, init);
  const path = decodeURIComponent(url.pathname).replace(
    /^\/chan-ok\/(blog-content|chan-ok)\/main\//,
    ''
  );
  const sources = JSON.parse(readFileSync('sources.json', 'utf8'));
  const count = requests.get(path) ?? 0;
  requests.set(path, count + 1);
  process.send({ source: path });
  const response = Object.hasOwn(sources, path) ? sources[path] : { status: 404 };
  if (count === 0 && response.failFirst) return new Response(null, { status: 503 });
  if (response.delay) await delay(response.delay, undefined, { signal: init?.signal });
  return new Response(response.body ?? '', { status: response.status ?? 200 });
};

const app = next({ dev: false, dir: process.cwd(), hostname: '127.0.0.1' });
await app.prepare();
const server = createServer(app.getRequestHandler());
server.listen(0, '127.0.0.1');
await once(server, 'listening');
process.send({ port: server.address().port });
process.on('disconnect', () => process.exit(0));
