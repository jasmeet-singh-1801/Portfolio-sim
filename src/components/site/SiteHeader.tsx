"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import Logo from "@/components/site/Logo";
import ThemeToggle from "@/components/site/ThemeToggle";
import { NAV } from "@/lib/nav";


export default function SiteHeader() {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : !href.startsWith("/#") && path.startsWith(href));
  return (
    <header className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 py-6">
      <Link href="/" className="flex items-center gap-3">
        <Logo />
        <span className="h-6 w-px bg-line-strong" />
        <span className="font-serif text-xl tracking-tight">Jasmeet Singh</span>
      </Link>
      <nav className="order-3 flex w-full flex-wrap gap-x-7 gap-y-1 text-sm md:order-none md:w-auto">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href}
                className={`group relative py-1 transition-colors ${active(n.href) ? "text-fg" : "text-muted hover:text-fg"}`}>
            {n.label}
            <span className={`absolute inset-x-0 -bottom-px h-px origin-center bg-gold transition-transform duration-300 ${active(n.href) ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"}`} />
          </Link>
        ))}
      </nav>
      <ThemeToggle />
    </header>
  );
}
