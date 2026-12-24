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

// proxy rewrite(/fr/about → /ko/not-found)는 rewrite URL의 origin이 Next가 아는 자기 origin과 같아야
// 서버 안에서 처리된다. NextRequest.url은 127.0.0.1을 localhost로 바꾸므로 hostname을 127.0.0.1로 주면
// origin이 어긋나 Next가 rewrite를 외부 프록시 요청으로 보낸다(포트까지 없으면 localhost:3000으로 가서 500).
// `next start`처럼 hostname은 localhost로 두고, 임의 포트를 먼저 연 뒤 그 포트를 앱에 넘긴다.
let handle;
const server = createServer((request, response) => handle(request, response));
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const { port } = server.address();
const app = next({ dev: false, dir: process.cwd(), hostname: 'localhost', port });
await app.prepare();
handle = app.getRequestHandler();
process.send({ port });
process.on('disconnect', () => process.exit(0));
