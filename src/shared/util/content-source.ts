import { unstable_cache } from 'next/cache';

import { fetchTextWithLimit, MAX_REMOTE_CONTENT_BYTES } from './fetch-limited';

export const POST_ROOT = 'https://raw.githubusercontent.com/chan-ok/blog-content/main';
export const PROFILE_ROOT = 'https://raw.githubusercontent.com/chan-ok/chan-ok/main';

// 원격 응답을 먼저 제한한 뒤 원문만 캐시한다. 404는 삭제 반영과 .md 대체 조회에 사용한다.
async function readSource(url: string) {
  const response = await fetchTextWithLimit(url, MAX_REMOTE_CONTENT_BYTES);
  if (response.status !== 200 && response.status !== 404) throw new Error('Failed to fetch posts');
  return response;
}

export const getSource = unstable_cache(readSource, ['blog-source-v1'], { revalidate: 300 });
