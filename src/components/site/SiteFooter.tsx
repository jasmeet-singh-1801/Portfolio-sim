import Link from "next/link";

import Logo from "@/components/site/Logo";
import { NAV } from "@/lib/nav";

export default function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-10 gap-y-4 px-5 py-8 text-sm">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="h-7 w-7" />
          <span className="font-serif text-lg">Jasmeet Singh</span>
        </Link>
        <nav className="flex flex-wrap gap-x-6 gap-y-1 text-muted">
          {NAV.map((n) => <Link key={n.href} href={n.href} className="hover:text-fg">{n.label}</Link>)}
        </nav>
        <div className="ml-auto flex items-center gap-5 text-faint">
          <a href="https://github.com/jasmeet-singh-1801" aria-label="GitHub" className="text-muted hover:text-fg">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.56-.29-5.25-1.28-5.25-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.4-5.27 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
          </a>
          <span className="text-xs">Berlin</span>
        </div>
        <p className="w-full text-xs text-faint">The N-body runs were computed with the Python code on GitHub; the other simulations run in your browser.</p>
      </div>
    </footer>
  );
}
