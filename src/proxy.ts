import { NextResponse, type NextRequest } from 'next/server';

import {
  localeFromPath,
  shouldRewriteUnsupportedLocale,
  UNSUPPORTED_LOCALE_REWRITE,
} from '@/shared/locale/locale-path';

export function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const dev = process.env.NODE_ENV === 'development';
  const policy = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: https://raw.githubusercontent.com https://skillicons.dev",
    `connect-src 'self'${dev ? ' ws: wss:' : ''}`,
    ...(dev ? [] : ['upgrade-insecure-requests']),
  ].join('; ');
  // 같은 정책을 서버 렌더러와 브라우저에 전달해야 부트스트랩 스크립트가 실행된다.
  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy);
  // 전역 404는 [locale] 레이아웃 밖에서 렌더링되므로 URL로 결정한 언어를 전달한다.
  headers.set('x-blog-locale', localeFromPath(request.nextUrl.pathname) ?? 'ko');
  // 지원하지 않는 언어 경로도 언어 레이아웃 안의 404 화면과 404 상태 코드로 응답한다.
  const response =
    request.nextUrl.pathname !== '/api/contact/email' &&
    shouldRewriteUnsupportedLocale(request.nextUrl.pathname)
      ? NextResponse.rewrite(new URL(UNSUPPORTED_LOCALE_REWRITE, request.url), {
          request: { headers },
        })
      : NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|image/|icon/).*)'] };
