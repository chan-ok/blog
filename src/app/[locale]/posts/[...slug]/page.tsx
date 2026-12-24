import { notFound } from 'next/navigation';

import { MarkdownContent } from '@/entities/markdown';
import PostBody from '@/features/post/ui/post-body';
import { getPost } from '@/features/post/util/get-post';
import { decodePostSlug, encodeSlugSegments } from '@/features/post/util/post-slug';
import { buildPostMetadata } from '@/shared/util/build-meta';
import { POST_ROOT } from '@/shared/util/content-source';
import { postDate } from '@/shared/util/post-date';

import { requireLocale } from '../../locale';

type PostPageProps = { params: Promise<{ locale: string; slug: string[] }> };

// 두 경계 모두 페이지가 받는 인코딩 형태의 세그먼트로 호출한다. 자세한 이유는 post-slug.ts에 있다.
async function readPost(rawLocale: string, encodedSlug: readonly string[] | null) {
  const locale = requireLocale(rawLocale);
  const slug = encodedSlug && decodePostSlug(encodedSlug);
  if (!slug) notFound();
  return { locale, slug, ...(await getPost(locale, slug)) };
}

export async function generateMetadata({ params }: PostPageProps) {
  const { locale, slug } = await params;
  // Next.js는 메타데이터에만 디코딩된 slug를 전달하고 vinext는 양쪽 모두 인코딩된 값을 전달한다.
  const post = await readPost(
    locale,
    process.env.BLOG_RUNTIME === 'workers' ? slug : encodeSlugSegments(slug)
  );
  return buildPostMetadata(post.locale, post.slug, post.frontmatter);
}

export default async function PostPage({ params }: PostPageProps) {
  const { locale, slug } = await params;
  const { frontmatter, content, path } = await readPost(locale, slug);
  return (
    <div className="mx-auto max-w-155 pb-16">
      <div>
        {/* 메타 헤더: 제목, 날짜 */}
        {frontmatter.title && (
          <div className="mb-8 border-b-2 border-ink pb-6">
            <h1 className="mb-4 text-[32px] font-bold leading-tight text-ink">
              {frontmatter.title}
            </h1>
            {frontmatter.createdAt && (
              <div className="mb-4 flex items-center gap-3 text-[11px] tracking-[1px] text-ink3 tabular-nums">
                <span>{postDate(frontmatter.createdAt, 'day')}</span>
              </div>
            )}
          </div>
        )}
        <PostBody key={path}>
          <MarkdownContent content={content} baseUrl={POST_ROOT} />
        </PostBody>
      </div>
    </div>
  );
}
