export default function Footer() {
  const currentYear = new Date().getFullYear();
  return (
    <footer className="app-shell flex flex-wrap items-center justify-between gap-x-2 border-t border-rule pt-3.5 pb-5 text-xs text-ink3 min-[521px]:pt-5 min-[521px]:pb-7 min-[521px]:text-[13px]">
      <p>© {currentYear} chanho.kim</p>
      <a
        href="mailto:kiss.yagni.dry@gmail.com"
        className="focus-ring inline-flex min-h-11 items-center underline-offset-4 hover:text-ink hover:underline"
      >
        kiss.yagni.dry@gmail.com
      </a>
    </footer>
  );
}
