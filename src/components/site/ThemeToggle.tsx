"use client";

/**
 * Sun / moon switch. The theme lives on <html data-theme>, set before the first paint by the script in
 * the layout; the knob's position comes from CSS, so server and client render the same markup.
 */
export default function ThemeToggle() {
  const toggle = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // private mode: the choice holds until the page is closed
    }
  };
  return (
    <button onClick={toggle} aria-label="Switch between light and dark theme" title="Light / dark"
            className="relative flex h-8 w-[4.25rem] shrink-0 items-center justify-between rounded-full border border-line-strong px-2 text-muted">
      <span className="absolute left-1 top-1 h-6 w-6 rounded-full bg-accent/30 transition-transform duration-200 light:translate-x-0 translate-x-[2.25rem]" />
      <svg viewBox="0 0 24 24" className="relative h-4 w-4 light:text-gold" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
      <svg viewBox="0 0 24 24" className="relative h-4 w-4 text-accent light:text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
      </svg>
    </button>
  );
}
