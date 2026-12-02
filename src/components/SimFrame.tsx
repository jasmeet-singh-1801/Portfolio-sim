"use client";

import { useEffect, useState } from "react";

/**
 * Wraps a running simulation and can enlarge it to the whole window. The simulation is not remounted,
 * so it keeps running; it reads its height from the CSS variable --sim-h.
 */
export default function SimFrame({ title, children }: { title: string; children: React.ReactNode }) {
  const [full, setFull] = useState(false);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFull(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [full]);

  return (
    <div
      className={full ? "fixed inset-0 z-50 flex flex-col gap-3 overflow-auto bg-bg p-4" : "flex flex-col gap-3"}
      style={{ ["--sim-h" as string]: full ? "calc(100vh - 6rem)" : "min(32rem, 75vh)" }}
    >
      <div className="flex items-center justify-between">
        <span className={full ? "font-medium" : "sr-only"}>{title}</span>
        <button
          className="rounded-md border border-line-strong px-3 py-1.5 text-sm text-fg-2 hover:border-faint hover:text-fg"
          onClick={() => setFull((f) => !f)}
        >
          {full ? "Close (Esc)" : "Open full screen"}
        </button>
      </div>
      {children}
    </div>
  );
}
