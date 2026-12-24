import type { LocaleType } from './types';

// 언어 전환 버튼(클라이언트)이 이 파일을 쓰므로 zod를 쓰는 schema.ts를 import하지 않는다.
// zod는 객체 스키마를 만들 때 Function('')을 시험 실행해 운영 CSP 위반을 남기고 번들도 키운다.
export const SUPPORTED_LOCALES = ['ko', 'ja'] as const;

// 존재하지 않는 경로로 재작성해 전역 404 화면을 서버에서 렌더링한다.
export const UNSUPPORTED_LOCALE_REWRITE = '/ko/not-found';

function decodeSegment(segment: string) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function localeFromPath(pathname: string) {
  const first = decodeSegment(pathname.split('/')[1] ?? '');
  return SUPPORTED_LOCALES.find((locale) => locale === first);
}

/**
 * 첫 세그먼트가 지원 언어가 아닌 페이지 경로(/about, /fr/about)를 기본 언어의 404로 돌릴지 판단한다.
 * 루트 레이아웃이 [locale] 동적 세그먼트라서 이 경로들은 레이아웃 자신이 notFound()를 던지고,
 * 같은 세그먼트의 not-found.tsx가 잡지 못해 스타일 없는 기본 404가 노출되기 때문이다.
 * 파일(`.` 포함)과 프레임워크 내부 경로(`_` 시작)는 건드리지 않는다.
 */
export function shouldRewriteUnsupportedLocale(pathname: string): boolean {
  const first = pathname.split('/')[1];
  if (!first || first.startsWith('_') || first.includes('.')) return false;
  return !localeFromPath(pathname);
}

/**
 * 현재 주소에서 언어 세그먼트만 바꾼 주소를 만든다. 나머지 경로의 인코딩, 쿼리, 해시는 그대로 둔다.
 * `/%6Bo/about`처럼 인코딩된 언어 세그먼트도 Next가 디코딩해 같은 언어로 렌더링하므로 같은 언어로 본다.
 * proxy가 404로 rewrite한 언어 밖 경로(/fr/about)는 바꿀 세그먼트가 없으므로 대상 언어 홈으로 보낸다.
 */
export function switchLocalePath(
  { pathname, search, hash }: { pathname: string; search: string; hash: string },
  current: LocaleType,
  target: LocaleType
): string {
  const [, first = '', ...rest] = pathname.split('/');
  if (decodeSegment(first) !== current) return `/${target}`;
  return `/${[target, ...rest].join('/')}${search}${hash}`;
}
