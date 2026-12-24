import { notFound } from 'next/navigation';
import { cache } from 'react';

import { getMarkdown, MarkdownNotFoundError } from '@/entities/markdown/util/get-markdown';
import { postMarkdownPath } from '@/entities/markdown/util/markdown-path';
import type { LocaleType } from '@/shared/locale/types';

import { isPostVisible } from './post-visibility';

/** 디코딩된 slug로 포스트를 읽는다. 상세 라우트가 열 수 없는 경로는 요청 전에 404로 끝낸다. */
export async function getPost(locale: LocaleType, slug: readonly string[]) {
  let path: string;
  try {
    path = postMarkdownPath(locale, slug);
  } catch {
    notFound();
  }
  return loadPost(path);
}

// 메타데이터와 본문이 같은 요청에서 동일한 원문과 공개 여부를 보도록 정규화된 경로 문자열로 메모한다.
const loadPost = cache(async (path: string) => {
  const markdown = await getMarkdown(path).catch((error: unknown) => {
    if (error instanceof MarkdownNotFoundError) notFound();
    throw error;
  });
  if (
    !isPostVisible(markdown.frontmatter, {
      isProduction: process.env.NODE_ENV === 'production',
      surface: 'detail',
    })
  )
    notFound();
  return { frontmatter: markdown.frontmatter, content: markdown.content, path };
});
