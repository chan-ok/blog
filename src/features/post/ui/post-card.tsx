import Link from 'next/link';

import type { Frontmatter } from '@/entities/markdown/model/frontmatter.schema';
import MarkdownSkeleton from '@/shared/components/ui/markdown-skeleton';
import type { LocaleType } from '@/shared/locale/types';
import { postHref } from '@/shared/util/build-meta';
import { postDate } from '@/shared/util/post-date';

interface PostCardProps extends Frontmatter {
  locale: LocaleType;
}

export default function PostCard({ title, path, createdAt, locale }: PostCardProps) {
  return (
    <li className="flex flex-col-reverse items-start gap-0.5 pt-4 pb-2 min-[521px]:flex-row min-[521px]:items-baseline min-[521px]:justify-between min-[521px]:gap-5 min-[521px]:py-3.5">
      <Link
        href={postHref(locale, path)}
        prefetch={false}
        className="focus-ring block min-h-11 max-w-full min-w-0 content-center wrap-anywhere text-[17px] leading-[1.55] font-semibold tracking-tight text-ink underline-offset-4 hover:underline min-[521px]:text-lg"
      >
        {title}
        <MarkdownSkeleton />
      </Link>
      <time
        className="shrink-0 text-xs text-ink3 tabular-nums min-[521px]:text-[13px]"
        dateTime={createdAt.toISOString()}
      >
        {postDate(createdAt, 'month')}
      </time>
    </li>
  );
}
