import { headers } from 'next/headers';

import NotFoundPage from './[locale]/not-found';
import LocaleDocument from './components/locale-document';

export default async function GlobalNotFound() {
  const locale = (await headers()).get('x-blog-locale') === 'ja' ? 'ja' : 'ko';
  return (
    <LocaleDocument locale={locale}>
      <NotFoundPage />
    </LocaleDocument>
  );
}
