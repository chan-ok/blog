import { notFound } from 'next/navigation';
import { cache } from 'react';

import { getMarkdown, MarkdownNotFoundError } from '@/entities/markdown/util/get-markdown';
import { normalizeMarkdownPath } from '@/entities/markdown/util/markdown-path';
import type { LocaleType } from '@/shared/locale/types';

import { isPostVisible } from './post-visibility';

// 메타데이터와 본문이 같은 요청에서 동일한 공개 여부를 보도록 한다.
export const getPost = cache(async (locale: LocaleType, slug: string) => {
  const rawPath = `${locale}/${slug}.mdx`;
  let path: string;
  try {
    path = normalizeMarkdownPath(rawPath);
  } catch {
    notFound();
  }
  const markdown = await getMarkdown(rawPath).catch((error: unknown) => {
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
