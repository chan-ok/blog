import { unstable_cache } from 'next/cache';

import { fetchTextWithLimit, MAX_REMOTE_CONTENT_BYTES } from './fetch-limited';

export const POST_ROOT = 'https://raw.githubusercontent.com/chan-ok/blog-content/main';
export const PROFILE_ROOT = 'https://raw.githubusercontent.com/chan-ok/chan-ok/main';

const SOURCE_REVALIDATE_SECONDS = 300;

async function readSource(url: string) {
  const response = await fetchTextWithLimit(url, MAX_REMOTE_CONTENT_BYTES);
  if (response.status !== 200 && response.status !== 404) throw new Error('Failed to fetch posts');
  return response;
}

/**
 * 원격 원문을 URL별로 캐시하는 읽기 함수를 만든다. 응답 크기는 캐시 전에 제한한다.
 * 200 응답은 `validate`가 통과한 경우에만 저장한다. 검증 실패는 throw로 끝나 캐시에 남지 않으므로,
 * 원격 파일을 고친 뒤 다시 시도하면 바로 새 원문을 읽는다. 404는 삭제 반영과 .md 대체 조회에 쓰므로 저장한다.
 */
export function createSourceReader(cacheKey: string, validate: (text: string) => unknown) {
  return unstable_cache(
    async (url: string) => {
      const response = await readSource(url);
      if (response.status === 200) validate(response.text);
      return response;
    },
    [cacheKey],
    { revalidate: SOURCE_REVALIDATE_SECONDS }
  );
}
