import { hasAsciiControlCharacter } from '@/shared/util/text-security';

// Length limits apply to decoded UTF-16 characters, independent of URL encoding.
const MAX_MARKDOWN_PATH_LENGTH = 512;
// One UTF-16 code unit needs at most 9 percent-encoded ASCII characters.
const MAX_ENCODED_MARKDOWN_PATH_LENGTH = MAX_MARKDOWN_PATH_LENGTH * 9;
const MAX_MARKDOWN_PATH_SEGMENTS = 20;
const MAX_MARKDOWN_SEGMENT_LENGTH = 160;

function decodePathOnce(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    throw new Error('Invalid Markdown path: malformed percent encoding');
  }
}

function assertSafePathSegment(segment: string): void {
  if (
    segment.length === 0 ||
    segment.length > MAX_MARKDOWN_SEGMENT_LENGTH ||
    segment === '.' ||
    segment === '..' ||
    /[\\?#]/u.test(segment) ||
    /%[0-9a-f]{2}/iu.test(segment) ||
    hasAsciiControlCharacter(segment)
  ) {
    throw new Error('Invalid Markdown path segment');
  }
}

export function normalizeMarkdownPath(path: string): string {
  if (
    typeof path !== 'string' ||
    path.length === 0 ||
    path.length > MAX_ENCODED_MARKDOWN_PATH_LENGTH
  ) {
    throw new Error('Invalid Markdown path');
  }

  const decodedPath = decodePathOnce(path);
  if (
    decodedPath.length > MAX_MARKDOWN_PATH_LENGTH ||
    decodedPath.startsWith('/') ||
    decodedPath.endsWith('/')
  ) {
    throw new Error('Invalid Markdown path');
  }

  const segments = decodedPath.split('/');
  if (segments.length === 0 || segments.length > MAX_MARKDOWN_PATH_SEGMENTS) {
    throw new Error('Invalid Markdown path');
  }

  segments.forEach(assertSafePathSegment);

  const fileNameIndex = segments.length - 1;
  const normalizedSegments = segments.map((segment, index) =>
    index === fileNameIndex ? segment.replaceAll('_', ' ') : segment
  );

  return normalizedSegments.map((segment) => encodeURIComponent(segment)).join('/');
}

/**
 * 포스트 상세 라우트가 읽는 원문 경로(`{locale}/{slug}.mdx`)를 만든다.
 * 목록 검증도 이 함수를 써서, 목록에 보이는 글은 상세에서 같은 길이·단계 제한을 통과하게 한다.
 */
export function postMarkdownPath(locale: string, slug: readonly string[]): string {
  // 빈 세그먼트 하나뿐이면 `{locale}/.mdx` 같은 숨김 파일 경로가 되므로 미리 거부한다.
  if (slug.length === 0 || slug.some((segment) => segment.length === 0)) {
    throw new Error('Invalid Markdown path');
  }
  let encodedSlug: string;
  try {
    encodedSlug = slug.map((segment) => encodeURIComponent(segment)).join('/');
  } catch {
    // 짝이 없는 서로게이트처럼 URL로 표현할 수 없는 값
    throw new Error('Invalid Markdown path');
  }
  return normalizeMarkdownPath(`${locale}/${encodedSlug}.mdx`);
}

export function buildMarkdownUrl(path: string, baseUrl: string): string {
  let base: URL;
  try {
    base = new URL(baseUrl);
  } catch {
    throw new Error('Invalid Markdown base URL');
  }

  if (
    base.protocol !== 'https:' ||
    base.username !== '' ||
    base.password !== '' ||
    base.search !== '' ||
    base.hash !== ''
  ) {
    throw new Error('Invalid Markdown base URL');
  }

  const baseWithSlash = new URL(base.href.endsWith('/') ? base.href : `${base.href}/`);
  const target = new URL(normalizeMarkdownPath(path), baseWithSlash);

  if (
    target.origin !== baseWithSlash.origin ||
    !target.pathname.startsWith(baseWithSlash.pathname)
  ) {
    throw new Error('Invalid Markdown path');
  }

  return target.href;
}
