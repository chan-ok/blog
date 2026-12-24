import type { InferEnv } from 'cf/config';
import handler from 'vinext/server/fetch-handler';

import type config from '../cloudflare.config';

type WorkerEnv = InferEnv<typeof config.worker>;

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: unknown): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'POST' && request.headers.get('x-contact-request') === 'reveal') {
      const { success } = await env.CONTACT_LIMIT.limit({
        key: request.headers.get('cf-connecting-ip') ?? 'local',
      });
      if (!success) {
        return new Response(null, {
          status: 429,
          headers: { 'Cache-Control': 'private, no-store', 'Retry-After': '60' },
        });
      }
    }
    const response = await handler.fetch(request, env, ctx);
    if (!url.hostname.endsWith('.workers.dev')) return response;
    const preview = new Response(response.body, response);
    preview.headers.set('X-Robots-Tag', 'noindex');
    const { tag } = env.CF_VERSION_METADATA;
    if (tag) preview.headers.set('X-Worker-Tag', tag);
    return preview;
  },
};
