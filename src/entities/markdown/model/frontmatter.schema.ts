import { z } from 'zod';

import { LocaleSchema } from '@/shared/locale/schema';
import { hasAsciiControlCharacter } from '@/shared/util/text-security';

import { postMarkdownPath } from '../util/markdown-path';

const SafePathSegmentSchema = z
  .string()
  .min(1)
  .max(160)
  .refine(
    (segment) =>
      segment !== '.' &&
      segment !== '..' &&
      !/[\\/?#]/u.test(segment) &&
      !hasAsciiControlCharacter(segment),
    'Invalid post path segment'
  );

const TagSchema = z.string().min(1).max(64);
/**
 * Frontmatter 런타임 스키마
 *
 * Example:
 * ```json
 * {
 *   title: 'AI와 함께 개발을 시도한 경험',
 *   path: [ 'ai-doodle', 'AI와-함께-개발을-시도한-경험' ],
 *   tags: [ '회고', 'AI' ],
 *   createdAt: 2025-12-12T08:12:00.000Z,
 *   updatedAt: null,
 *   published: false
 * }
 * ```
 */
export const FrontmatterSchema = z.object({
  title: z.string().min(1).max(300),
  path: z.array(SafePathSegmentSchema).min(1).max(20),
  tags: z.array(TagSchema).max(50).default([]),
  // z.coerce.date(): Date 객체(YAML) 또는 문자열(JSON) 모두 처리
  createdAt: z.coerce.date(),
  // updatedAt: null은 "미업데이트" 의미이므로 nullable 허용
  updatedAt: z.coerce.date().nullish(),
  published: z.boolean().default(false),
  thumbnail: z.string().min(1).max(2_048).optional(),
  summary: z.string().max(2_000).optional(),
  // series: 관련 포스트를 하나의 시리즈로 묶기 위한 식별자
  series: z.string().min(1).max(160).optional(),
});
export type Frontmatter = z.infer<typeof FrontmatterSchema>;

// 상세 라우트는 `{locale}/{path}.mdx` 전체에 길이·단계·인코딩 제한을 적용한다.
// 목록도 같은 함수로 검사해 목록에 보이는 글이 상세에서 404가 되지 않게 한다.
// 목록은 언어별이지만 지원 언어 코드의 길이가 같아, 모든 언어로 검사해도 기준이 달라지지 않는다.
function isDetailRoutePath(path: readonly string[]) {
  return LocaleSchema.options.every((locale) => {
    try {
      postMarkdownPath(locale, path);
      return true;
    } catch {
      return false;
    }
  });
}

export const PostIndexSchema = z
  .array(
    FrontmatterSchema.refine((post) => isDetailRoutePath(post.path), {
      message: 'Post path cannot be opened by the detail route',
      path: ['path'],
    })
  )
  .max(1_000);
