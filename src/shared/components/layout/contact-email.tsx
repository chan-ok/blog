'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const action =
  'focus-ring inline-flex min-h-11 cursor-pointer items-center underline-offset-4 hover:text-ink hover:underline disabled:cursor-wait';

export default function ContactEmail() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [state, setState] = useState<
    'idle' | 'loading' | 'failed' | 'limited' | 'copied' | 'copyFailed'
  >('idle');

  async function reveal() {
    setState('loading');
    try {
      const response = await fetch('/api/contact/email', {
        method: 'POST',
        headers: { 'X-Contact-Request': 'reveal' },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        setState(response.status === 429 ? 'limited' : 'failed');
        return;
      }
      const data: unknown = await response.json();
      if (
        !data ||
        typeof data !== 'object' ||
        !('email' in data) ||
        typeof data.email !== 'string' ||
        !data.email
      ) {
        setState('failed');
        return;
      }
      setEmail(data.email);
      setState('idle');
    } catch {
      setState('failed');
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setState('copied');
    } catch {
      setState('copyFailed');
    }
  }

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-x-3" aria-live="polite">
      {email ? (
        <>
          <a className={action + ' min-w-0 break-all'} href={`mailto:${email}`}>
            {email}
          </a>
          <button type="button" className={action} onClick={copy}>
            {state === 'copied' ? t('contact.copied') : t('contact.copy')}
          </button>
          {state === 'copyFailed' && <span>{t('contact.copyFailed')}</span>}
        </>
      ) : (
        <>
          {state === 'limited' && <span>{t('contact.limited')}</span>}
          {state === 'failed' && <span>{t('contact.failed')}</span>}
          <button type="button" className={action} disabled={state === 'loading'} onClick={reveal}>
            {state === 'loading'
              ? t('contact.loading')
              : state === 'idle'
                ? t('contact.reveal')
                : t('error.retry')}
          </button>
        </>
      )}
    </div>
  );
}
