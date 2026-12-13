import { notFound } from 'next/navigation';

import { MarkdownContent } from '@/entities/markdown';
import PostBody from '@/features/post/ui/post-body';
import { getPost } from '@/features/post/util/get-post';
import { buildPostMetadata } from '@/shared/util/build-meta';
import { POST_ROOT } from '@/shared/util/content-source';
import { postDate } from '@/shared/util/post-date';

import { requireLocale } from '../../locale';

type PostPageProps = { params: Promise<{ locale: string; slug: string[] }> };

async function readPost({ params }: PostPageProps) {
  const { locale: raw, slug: segments } = await params;
  const locale = requireLocale(raw);
  // Next의 본문·메타데이터 경계에서 들어오는 인코딩된 값과 유니코드 값을 통일한다.
  let slug: string[];
  try {
    slug = segments.map(decodeURIComponent);
  } catch {
    notFound();
  }
  if (
    slug.some((segment) => !segment || segment === '.' || segment === '..' || segment.includes('/'))
  )
    notFound();
  const entry = await getPost(locale, slug.map(encodeURIComponent).join('/'));
  return { locale, slug, ...entry };
}

export async function generateMetadata(props: PostPageProps) {
  const { locale, slug, frontmatter } = await readPost(props);
  return buildPostMetadata(locale, slug, frontmatter);
}

export default async function PostPage(props: PostPageProps) {
  const { frontmatter, content, path } = await readPost(props);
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
