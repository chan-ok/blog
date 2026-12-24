import { getContactEmail } from '@/shared/util/contact-email.server';

import ContactEmail from './contact-email';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="app-shell flex flex-wrap items-center justify-between gap-x-2 border-t border-rule pt-3.5 pb-5 text-xs text-ink3 min-[521px]:pt-5 min-[521px]:pb-7 min-[521px]:text-[13px]">
      <p>© {currentYear} chanho.kim</p>
      {getContactEmail() && <ContactEmail />}
    </footer>
  );
}
