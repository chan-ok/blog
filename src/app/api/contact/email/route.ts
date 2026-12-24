import { getContactEmail } from '@/shared/util/contact-email.server';

const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };

export function POST(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  if ((site && site !== 'same-origin') || request.headers.get('x-contact-request') !== 'reveal') {
    return new Response(null, { status: 403, headers });
  }
  const email = getContactEmail();
  if (!email) return new Response(null, { status: 503, headers });
  return Response.json({ email }, { headers });
}
