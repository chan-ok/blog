import type { Frontmatter as PostInfo } from '@/entities/markdown/model/frontmatter.schema';
import type { LocaleType } from '@/shared/locale/types';

export interface GetPostsOptions {
  locale: LocaleType;
  page?: number;
  size?: number;
}

export interface PaginatedPosts {
  posts: PostInfo[];
  total: number;
  page: number;
  size: number;
}
