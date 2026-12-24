import Link from 'next/link';
import { Suspense } from 'react';

import AboutBlock from '@/features/post/ui/about-block';
import PostCardList, { PostCardListSkeleton } from '@/features/post/ui/post-card-list';
import { getPosts } from '@/features/post/util/get-posts';
import { RESOURCES } from '@/shared/locale/resources';
import { buildMeta, getHomeDescription } from '@/shared/util/build-meta';

import { requireLocale, type LocalePage } from './locale';

const PREVIEW_POST_COUNT = 4;

export async function generateMetadata({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  return buildMeta(locale, `/${locale}`, 'chanho.kim', getHomeDescription(locale));
}

export default async function HomePage({ params }: LocalePage) {
  const locale = requireLocale((await params).locale);
  const labels = RESOURCES[locale].post;
  const postsPromise = getPosts({ locale, size: PREVIEW_POST_COUNT });

  return (
    <div className="pb-14">
      <AboutBlock />
      <section>
        <div className="mb-2.5 flex items-center justify-between gap-4">
          <h2 className="text-[17px] font-semibold tracking-tight min-[521px]:text-xl">
            {labels.recentPosts}
          </h2>
          <Link
            href={`/${locale}/posts`}
            prefetch={false}
            className="focus-ring inline-flex min-h-11 items-center text-sm text-ink3 underline underline-offset-4 hover:text-ink"
          >
            {labels.readMore}
          </Link>
        </div>
        <Suspense fallback={<PostCardListSkeleton count={PREVIEW_POST_COUNT} />}>
          <PostCardList locale={locale} postsPromise={postsPromise} />
        </Suspense>
      </section>
    </div>
  );
}
