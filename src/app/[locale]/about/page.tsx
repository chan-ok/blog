import { notFound } from 'next/navigation';

import { MarkdownContent } from '@/entities/markdown';
import { getMarkdown, MarkdownNotFoundError } from '@/entities/markdown/util/get-markdown';
import { buildMeta, getAboutDescription } from '@/shared/util/build-meta';
import { PROFILE_ROOT } from '@/shared/util/content-source';
import { resolveContentUrl } from '@/shared/util/content-url';

import { requireLocale, type LocalePage } from '../locale';

export async function generateMetadata({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  return buildMeta(locale, `/${locale}/about`, 'About | chanho.kim', getAboutDescription(locale));
}

// 스킬 아이콘처럼 인라인 이미지는 border 없이 자연 크기로 표시
const ABOUT_IMAGE_COMPONENTS = {
  img: ({ src, alt }: { src?: string | Blob; alt?: string }) => {
    const safeSrc = typeof src === 'string' ? resolveContentUrl(src, PROFILE_ROOT) : undefined;
    return safeSrc ? (
      <img src={safeSrc} alt={alt ?? ''} className="max-w-full h-auto" loading="lazy" />
    ) : null;
  },
};

export default async function AboutPage({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  const markdown = await getMarkdown(`README.${locale}.md`, PROFILE_ROOT).catch(
    (error: unknown) => {
      if (error instanceof MarkdownNotFoundError) notFound();
      throw error;
    }
  );

  return (
    <div className="mx-auto max-w-155 pb-16">
      <MarkdownContent
        content={markdown.content}
        baseUrl={PROFILE_ROOT}
        components={ABOUT_IMAGE_COMPONENTS}
      />
    </div>
  );
}
