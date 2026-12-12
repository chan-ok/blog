import PostCard from '@/features/post/ui/post-card';
import { RESOURCES } from '@/shared/locale/resources';
import type { LocaleType } from '@/shared/locale/types';

import type { PaginatedPosts } from '../model/post.types';

interface PostCardListProps {
  locale: LocaleType;
  postsPromise: Promise<PaginatedPosts>;
}

export default async function PostCardList({ locale, postsPromise }: PostCardListProps) {
  const { posts } = await postsPromise;

  if (posts.length === 0) {
    return (
      <p className="border-t border-rule py-6 text-sm text-ink3">
        {RESOURCES[locale].post.noPosts}
      </p>
    );
  }

  return (
    <ul className="divide-y divide-rule border-y border-rule">
      {posts.map((post) => (
        <PostCard key={post.path.join('/')} locale={locale} {...post} />
      ))}
    </ul>
  );
}

export function PostCardListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <ul className="divide-y divide-rule border-y border-rule" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <li
          key={i}
          className="flex animate-pulse flex-col-reverse gap-3 py-5 min-[521px]:flex-row min-[521px]:items-center min-[521px]:justify-between min-[521px]:py-6.5"
        >
          <div className="h-5 w-2/3 max-w-md rounded bg-bg2" />
          <div className="h-3 w-12 rounded bg-bg2" />
        </li>
      ))}
    </ul>
  );
}
