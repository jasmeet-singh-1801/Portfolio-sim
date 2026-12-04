import Image from "next/image";
import Link from "next/link";

import { HeroDisk } from "@/components/Sims";
import { PROJECTS } from "@/lib/projects";

// stroke icons on a 24 px grid
const ICONS: Record<string, React.ReactNode> = {
  wave: <path d="M2 12c2.5-7 5-7 7.5 0s5 7 7.5 0 3.5-5 5-3" />,
  atom: (
    <>
      <circle cx="12" cy="12" r="1.6" />
      <ellipse cx="12" cy="12" rx="10" ry="4" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-60 12 12)" />
    </>
  ),
  grid: <path d="M4 4h16v16H4zM4 9.3h16M4 14.6h16M9.3 4v16M14.6 4v16" />,
  cpu: <path d="M7 7h10v10H7zM10 10h4v4h-4zM9.5 3v4m5-4v4m-5 10v4m5-4v4M3 9.5h4m-4 5h4m10-5h4m-4 5h4" />,
  chart: <path d="M4 20h16M7 17v-5m4 5V8m4 9v-7m4 7V5" />,
  code: <path d="m8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16" />,
  cube: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zm0 0v0m-8 4.5 8 4.5 8-4.5M12 12v9" />,
  branch: (
    <>
      <circle cx="6" cy="5" r="2" /><circle cx="6" cy="19" r="2" /><circle cx="18" cy="7" r="2" />
      <path d="M6 7v10m12-8c0 5-6 4-11.2 8.4" />
    </>
  ),
  terminal: <path d="M3 5h18v14H3zm4 5 3 2.5L7 15m5 0h5" />,
};

const SKILLS: [string, string][] = [
  ["wave", "Numerical methods"],
  ["atom", "Computational physics"],
  ["grid", "NumPy and SciPy"],
  ["cpu", "Numba, parallel loops"],
  ["chart", "Matplotlib"],
  ["code", "TypeScript, React, Next.js"],
  ["cube", "three.js and WebGL"],
  ["branch", "Git and GitHub Actions"],
  ["terminal", "Linux and LaTeX"],
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="eyebrow flex items-center gap-3">
      {children}
      <span className="h-px w-16 bg-line-strong" />
    </p>
  );
}

function Arrow() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 12h14m-6-6 6 6-6 6" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="flex flex-col gap-28">
      <section className="relative -mx-5 overflow-hidden px-5 pb-24 pt-14 md:pt-20">
        <HeroDisk />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg via-bg/75 to-transparent md:via-bg/40" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg to-transparent" />
        <div className="rise relative max-w-2xl">
          <p className="eyebrow">Computational sciences · Numerical methods · Web</p>
          <h1 className="mt-6 text-5xl leading-[1.04] sm:text-6xl md:text-7xl">
            Simulations of physical systems.
            <span className="accent-gradient mt-2 block pb-2 italic">Built from the equations up.</span>
          </h1>
          <p className="mt-7 max-w-xl text-lg text-fg-2">
            Gravity, fluids, molecules and patterns: I write the numerical methods behind them, check them against
            what is known exactly, make them fast, and show what they do. Every project below runs in your browser.
          </p>
          <div className="pointer-events-auto mt-9 flex flex-wrap gap-4">
            <Link href="#projects" className="gold-button inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium shadow-lg shadow-accent/10 transition hover:brightness-105">
              See the projects <Arrow />
            </Link>
            <Link href="#about" className="inline-flex items-center rounded-full border border-line-strong px-6 py-3 text-sm transition hover:border-fg/60">
              About me
            </Link>
          </div>
          <p className="mt-12 flex items-center gap-3 text-xs text-faint">
            <span className="flex h-7 w-4 justify-center rounded-full border border-faint pt-1.5">
              <span className="h-1.5 w-px animate-bounce bg-faint" />
            </span>
            Scroll to explore
          </p>
        </div>
      </section>

      <section id="projects" className="scroll-mt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Eyebrow>Projects</Eyebrow>
            <h2 className="mt-3 text-4xl sm:text-5xl">From equations to running code</h2>
          </div>
          <Link href="/projects/nbody/validation" className="inline-flex items-center gap-2 text-sm text-fg-2 hover:text-fg">
            How the results are checked <Arrow />
          </Link>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-2">
          {PROJECTS.map((p) => (
            <Link key={p.slug} href={`/projects/${p.slug}`}
                  className="lift group grid overflow-hidden rounded-2xl border border-line bg-surface hover:border-accent/50 sm:grid-cols-[1fr_1.05fr]">
              <div className="relative aspect-[4/3] bg-space sm:aspect-auto">
                <Image src={`/thumbs/${p.slug}.png`} alt="" fill sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                       className="object-cover transition duration-500 group-hover:scale-[1.03] light:hidden" />
                <Image src={`/thumbs/light/${p.slug}.png`} alt="" fill sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                       className="hidden object-cover transition duration-500 group-hover:scale-[1.03] light:block" />
                <span className={`absolute left-3 top-3 rounded-full border border-line-strong bg-space/85 px-2.5 py-0.5 text-xs ${p.status === "project" ? "text-ok" : "text-warn"}`}>
                  {p.status === "project" ? "Renewed project" : "Browser demo"}
                </span>
              </div>
              <div className="flex flex-col p-6">
                <span className="h-px w-8 bg-gold" />
                <h3 className="mt-4 font-serif text-2xl leading-tight">{p.title}</h3>
                <p className="mt-2 flex-1 text-sm text-muted">{p.short}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {p.tags.map((t) => <li key={t} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-2">{t}</li>)}
                </ul>
                <span className="mt-5 grid h-9 w-9 place-items-center rounded-full border border-line-strong text-fg-2 transition group-hover:border-gold group-hover:text-gold">
                  <Arrow />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid items-start gap-12 md:grid-cols-[1fr_1.25fr]">
        <div>
          <Eyebrow>Skills</Eyebrow>
          <h2 className="mt-3 text-4xl sm:text-5xl">Physics, numerics and the web</h2>
          <p className="mt-5 text-fg-2">
            Symplectic integrators, tree and mesh force methods, finite differences, projection methods, error and
            convergence analysis; written in Python, made fast with Numba, and shown in the browser with TypeScript
            and WebGL.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SKILLS.map(([icon, label]) => (
            <li key={label} className="lift group flex flex-col items-center gap-3 rounded-xl border border-line bg-surface px-3 py-5 text-center text-sm text-fg-2 hover:border-accent/50">
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-accent transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" fill="none" stroke="currentColor" strokeWidth="1.4"
                   strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {ICONS[icon]}
              </svg>
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section id="about" className="grid scroll-mt-8 items-center gap-12 rounded-3xl border border-line bg-surface p-8 md:grid-cols-[1fr_1fr] md:p-12">
        <div>
          <Eyebrow>About</Eyebrow>
          <p className="mt-5 text-lg text-fg-2">
            I am a Master&apos;s student in Computational Sciences at Freie Universität Berlin, coming from computer
            science and going deeper into physics and numerical methods.
          </p>
          <p id="contact" className="mt-5 text-fg-2">
            Code and history of the projects are on{" "}
            <a className="text-accent underline-offset-4 hover:underline" href="https://github.com/jasmeet-singh-1801">GitHub</a>.
          </p>
        </div>
        <blockquote className="border-l border-gold/60 pl-6 font-serif text-2xl italic leading-snug text-fg sm:text-3xl">
          In every project I check the numerics against exact solutions and known physics before showing results,
          and say where a method reaches its limits.
        </blockquote>
      </section>
    </div>
  );
}
