import { beforeEach, expect, it, vi } from 'vitest';

import worker from './worker';

const handle = vi.hoisted(() => vi.fn<() => Promise<Response>>());
vi.mock('vinext/server/fetch-handler', () => ({ default: { fetch: handle } }));

type WorkerEnv = Parameters<typeof worker.fetch>[1];
const limit = vi.fn<WorkerEnv['CONTACT_LIMIT']['limit']>();
const env = {
  CF_VERSION_METADATA: { tag: 'release-test', id: 'test', timestamp: '2026-12-24T00:00:00Z' },
  CONTACT_LIMIT: { limit },
} as WorkerEnv;

beforeEach(() => {
  vi.resetAllMocks();
  handle.mockImplementation(async () => new Response('blog'));
});

it('redirects www to the fixed HTTPS origin without losing the path or query', async () => {
  const path = '/ja/posts/%EA%B8%80?x=1&x=2';
  const response = await worker.fetch(new Request('https://www.chanho.dev' + path), env, {});
  expect(response.status).toBe(301);
  expect(response.headers.get('location')).toBe('https://chanho.dev' + path);
  expect(handle).not.toHaveBeenCalled();
});

it.each([
  ['chanho.dev', null],
  ['chanho-blog-preview.example.workers.dev', 'noindex'],
  ['pr-42-chanho-blog-preview.example.workers.dev', 'noindex'],
  ['chanho-blog-production.example.workers.dev', 'noindex'],
])('sets the indexing policy and version header on %s', async (host, robots) => {
  const response = await worker.fetch(new Request('https://' + host + '/ko'), env, {});
  expect(response.headers.get('x-robots-tag')).toBe(robots);
  expect(response.headers.get('x-worker-tag')).toBe('release-test');
  expect(await response.text()).toBe('blog');
});

it('preserves noindex on the production contact endpoint', async () => {
  handle.mockResolvedValueOnce(new Response(null, { headers: { 'X-Robots-Tag': 'noindex' } }));
  const response = await worker.fetch(new Request('https://chanho.dev/api/contact/email'), env, {});
  expect(response.headers.get('x-robots-tag')).toBe('noindex');
});

it('limits contact lookups before reaching the application', async () => {
  limit.mockResolvedValueOnce({ success: false });
  const request = new Request('https://chanho.dev/api/contact/email', {
    method: 'POST',
    headers: { 'x-contact-request': 'reveal', 'cf-connecting-ip': '192.0.2.1' },
  });
  const response = await worker.fetch(request, env, {});
  expect(limit).toHaveBeenCalledWith({ key: '192.0.2.1' });
  expect(response.status).toBe(429);
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(handle).not.toHaveBeenCalled();
});
