import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';

import { proxy } from './proxy';

describe('HTML content security policy', () => {
  it('creates a fresh nonce for each render and gives the renderer the same CSP', () => {
    const values = ['/ko', '/ja/about'].map((path) => {
      const response = proxy(new NextRequest(`https://chanho.dev${path}`));
      const csp = response.headers.get('content-security-policy') ?? '';
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("frame-ancestors 'none'");
      expect(csp).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/u);
      expect(response.headers.get('x-middleware-request-content-security-policy')).toBe(csp);
      const nonce = csp.match(/'nonce-([^']+)'/u)?.[1];
      expect(nonce).toBeTruthy();
      return nonce;
    });
    expect(values[0]).not.toEqual(values[1]);
  });
});
