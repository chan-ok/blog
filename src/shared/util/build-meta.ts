import type { Metadata } from 'next';

import type { LocaleType } from '@/shared/locale/types';

import { POST_ROOT } from './content-source';
import { resolveContentUrl } from './content-url';

const SITE_URL = 'https://chanho.dev';
const SITE_NAME = 'chanho.kim';

interface ArticleInfo {
  title?: string;
  tags?: string[];
  createdAt?: Date;
  summary?: string;
  thumbnail?: string;
}

export function buildMeta(
  locale: LocaleType,
  path: string,
  title: string,
  description: string,
  article?: ArticleInfo
): Metadata {
  const url = SITE_URL + path;
  const images = [
    (article?.thumbnail && resolveContentUrl(article.thumbnail, POST_ROOT)) ||
      `${SITE_URL}/image/git-profile.png`,
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: locale === 'ja' ? 'ja_JP' : 'ko_KR',
      images,
      ...(article
        ? {
            type: 'article' as const,
            publishedTime: article.createdAt?.toISOString(),
            tags: article.tags,
          }
        : { type: 'website' as const }),
    },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export function postHref(locale: LocaleType, slug: string[]) {
  return `/${locale}/posts/${slug.map(encodeURIComponent).join('/')}`;
}

export function buildPostMetadata(locale: LocaleType, slug: string[], article: ArticleInfo) {
  const title = article.title ? `${article.title} | ${SITE_NAME}` : SITE_NAME;
  const description =
    article.summary ??
    (article.tags?.length ? `${article.tags.join(', ')} - ${SITE_NAME}` : SITE_NAME);
  return buildMeta(locale, postHref(locale, slug), title, description, article);
}

/**
 * 홈 페이지 메타 설명 (로케일별)
 */
export function getHomeDescription(locale: string): string {
  const descriptions: Record<string, string> = {
    ko: '개발, 기술, 일상에 대한 생각을 기록하는 블로그입니다.',
    ja: '開発、技術、日常についての考えを記録するブログです。',
  };
  return descriptions[locale] ?? descriptions['ko']!;
}

/**
 * 소개 페이지 메타 설명 (로케일별)
 */
export function getAboutDescription(locale: string): string {
  const descriptions: Record<string, string> = {
    ko: 'chanho.kim 블로그 운영자 소개 페이지입니다.',
    ja: 'chanho.kim のブログ運営者の紹介ページです。',
  };
  return descriptions[locale] ?? descriptions['ko']!;
}

/**
 * 포스트 목록 페이지 메타 설명 (로케일별)
 */
export function getPostsDescription(locale: string): string {
  const descriptions: Record<string, string> = {
    ko: '개발, 기술, 일상에 관한 포스트 목록입니다.',
    ja: '開発、技術、日常に関する投稿一覧です。',
  };
  return descriptions[locale] ?? descriptions['ko']!;
}
