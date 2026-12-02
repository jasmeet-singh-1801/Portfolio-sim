/** Two crossed orbits around a central mass. */
export default function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" fill="none">
      <ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(35 20 20)" stroke="var(--accent)" strokeWidth="1.4" />
      <ellipse cx="20" cy="20" rx="17" ry="7" transform="rotate(-35 20 20)" stroke="var(--muted)" strokeWidth="1.4" />
      <circle cx="20" cy="20" r="3.2" fill="var(--gold)" />
      <circle cx="33.4" cy="29.4" r="1.8" fill="var(--accent)" />
    </svg>
  );
}
