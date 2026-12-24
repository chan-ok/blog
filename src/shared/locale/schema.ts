import { z } from 'zod';

import { SUPPORTED_LOCALES } from './locale-path';

export const LocaleSchema = z.enum(SUPPORTED_LOCALES);

const TranslationStringSchema = z.string().trim().min(1);

export const TranslationResourceSchema = z
  .object({
    nav: z
      .object({
        home: TranslationStringSchema,
        about: TranslationStringSchema,
        posts: TranslationStringSchema,
        primaryLabel: TranslationStringSchema,
        changeLanguage: TranslationStringSchema,
      })
      .strict(),
    about: z
      .object({
        greeting: TranslationStringSchema,
        introduction: TranslationStringSchema,
        profileAlt: TranslationStringSchema,
        loading: TranslationStringSchema,
      })
      .strict(),
    post: z
      .object({
        recentPosts: TranslationStringSchema,
        noPosts: TranslationStringSchema,
        readMore: TranslationStringSchema,
        loading: TranslationStringSchema,
        tableOfContents: TranslationStringSchema,
      })
      .strict(),
    markdown: z
      .object({
        imageUnavailable: TranslationStringSchema,
        tableRegion: TranslationStringSchema,
      })
      .strict(),
    mermaid: z
      .object({
        loading: TranslationStringSchema,
        errorTitle: TranslationStringSchema,
        errorDescription: TranslationStringSchema,
        showSource: TranslationStringSchema,
      })
      .strict(),
    contact: z
      .object({
        reveal: TranslationStringSchema,
        loading: TranslationStringSchema,
        copy: TranslationStringSchema,
        copied: TranslationStringSchema,
        failed: TranslationStringSchema,
        limited: TranslationStringSchema,
        copyFailed: TranslationStringSchema,
      })
      .strict(),
    error: z
      .object({
        notFound: TranslationStringSchema,
        notFoundDesc: TranslationStringSchema,
        forbidden: TranslationStringSchema,
        forbiddenDesc: TranslationStringSchema,
        serverError: TranslationStringSchema,
        serverErrorDesc: TranslationStringSchema,
        goHome: TranslationStringSchema,
        retry: TranslationStringSchema,
      })
      .strict(),
  })
  .strict();

/**
 * locale 문자열을 안전하게 LocaleType으로 변환
 * @param locale - 변환할 locale 문자열
 * @returns "ja" | "ko" (검증 실패 시 기본값 'ko' 반환)
 */
export function parseLocale(locale: unknown) {
  const result = LocaleSchema.safeParse(locale);
  return result.success ? result.data : 'ko';
}
