import { compareDesc } from 'date-fns';

import { PostIndexSchema } from '@/entities/markdown/model/frontmatter.schema';
import { buildMarkdownUrl } from '@/entities/markdown/util/markdown-path';
import { getSource, POST_ROOT } from '@/shared/util/content-source';
import { resolveContentUrl } from '@/shared/util/content-url';

import type { GetPostsOptions, PaginatedPosts } from '../model/post.types';
import { isPostVisible } from './post-visibility';

export async function getPosts(props: GetPostsOptions): Promise<PaginatedPosts> {
  const { locale, page = 0, size = 10 } = props;

  const indexUrl = buildMarkdownUrl(`${locale}/index.json`, POST_ROOT);
  const response = await getSource(indexUrl);

  if (response.status !== 200) {
    throw new Error('Failed to fetch posts');
  }

  if (!response.text) {
    throw new Error('Failed to fetch posts: empty response');
  }

  const posts = PostIndexSchema.parse(JSON.parse(response.text));
  const filteredPosts = posts
    .map((post) => ({
      ...post,
      thumbnail: post.thumbnail ? resolveContentUrl(post.thumbnail, POST_ROOT) : undefined,
    }))
    .toSorted((a, b) => compareDesc(a.createdAt, b.createdAt))
    .filter((post) =>
      isPostVisible(post, {
        isProduction: process.env.NODE_ENV === 'production',
        surface: 'list',
      })
    );

  const startIndex = page * size;
  const endIndex = Math.min(startIndex + size, filteredPosts.length);
  const paginatedPosts = filteredPosts.slice(startIndex, endIndex);

  return {
    posts: paginatedPosts,
    total: filteredPosts.length,
    page,
    size,
  };
}
