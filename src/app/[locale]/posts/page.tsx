import { Suspense } from 'react';

import PostCardList, { PostCardListSkeleton } from '@/features/post/ui/post-card-list';
import { getPosts } from '@/features/post/util/get-posts';
import { RESOURCES } from '@/shared/locale/resources';
import { buildMeta, getPostsDescription } from '@/shared/util/build-meta';

import { requireLocale, type LocalePage } from '../locale';

export async function generateMetadata({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  return buildMeta(locale, `/${locale}/posts`, 'Posts | chanho.kim', getPostsDescription(locale));
}

export default async function PostsPage({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  const postsPromise = getPosts({ locale, size: 1000 });

  return (
    <div className="pb-16">
      <h1 className="mb-5 text-2xl font-semibold tracking-tight text-ink">
        {RESOURCES[locale].nav.posts}
      </h1>
      <Suspense fallback={<PostCardListSkeleton />}>
        <PostCardList locale={locale} postsPromise={postsPromise} />
      </Suspense>
    </div>
  );
}
