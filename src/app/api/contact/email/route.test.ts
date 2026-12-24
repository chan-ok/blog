import { afterEach, expect, it, vi } from 'vitest';

import { POST } from './route';

afterEach(() => vi.unstubAllEnvs());

function request(site = 'same-origin', action = 'reveal') {
  return new Request('https://example.org/api/contact/email', {
    method: 'POST',
    headers: { 'sec-fetch-site': site, 'x-contact-request': action },
  });
}

it.each([
  undefined,
  '',
  'invalid',
  'bad@example.org?subject=x',
  'bad@example.org\nBcc:hello@example.org',
])('does not return a missing or invalid address (%s)', (email) => {
  vi.stubEnv('CONTACT_EMAIL', email);
  const r = POST(request());
  expect(r.status).toBe(503);
  expect(r.headers.get('cache-control')).toContain('no-store');
  expect(r.body).toBeNull();
});

it('rejects cross-site and ordinary form posts', () => {
  vi.stubEnv('CONTACT_EMAIL', 'test@example.org');
  for (const r of [POST(request('cross-site')), POST(request('same-origin', ''))]) {
    expect(r.status).toBe(403);
    expect(r.body).toBeNull();
  }
});
