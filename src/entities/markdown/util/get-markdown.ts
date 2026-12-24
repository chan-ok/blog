import { createSourceReader, POST_ROOT } from '@/shared/util/content-source';

import { FrontmatterSchema, type Frontmatter } from '../model/frontmatter.schema';
import { buildMarkdownUrl } from './markdown-path';
import { parseMarkdownSource } from './parse-markdown';

// partial(): about 페이지(README)처럼 frontmatter 일부 필드가 없는 파일도 지원
export type MarkdownFrontmatter = Partial<Frontmatter>;

export interface ParsedMarkdown {
  frontmatter: MarkdownFrontmatter;
  content: string;
  source: string;
}

export class MarkdownNotFoundError extends Error {
  override name = 'MarkdownNotFoundError';
}

function parseMarkdown(source: string): ParsedMarkdown {
  const { content, data } = parseMarkdownSource(source);
  return {
    content,
    // partial(): 필수 필드가 없는 파일(README 등)에서도 오류 없이 파싱
    frontmatter: FrontmatterSchema.partial().parse(data),
    source,
  };
}

// 파싱과 frontmatter 검증을 통과한 원문만 캐시한다.
const readMarkdownSource = createSourceReader('markdown-source-v2', parseMarkdown);

export async function getMarkdown(path: string, baseUrl = POST_ROOT): Promise<ParsedMarkdown> {
  const markdownUrl = buildMarkdownUrl(path, baseUrl);

  let response = await readMarkdownSource(markdownUrl);

  // .mdx 요청 실패 시 .md 확장자로 재시도
  if (response.status === 404 && markdownUrl.endsWith('.mdx')) {
    response = await readMarkdownSource(markdownUrl.replace(/\.mdx$/, '.md'));
  }

  if (response.status === 404) throw new MarkdownNotFoundError();
  if (response.status !== 200) {
    throw new Error('Failed to fetch posts');
  }

  return parseMarkdown(response.text);
}
