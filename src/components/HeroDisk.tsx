"use client";

import { useEffect, useRef } from "react";

const PARTICLES = 900;
// planets on tilted orbits: semi-major axis (disk radii), tilt of the orbit plane, rotation in the sky, colour
const PLANETS = [
  { a: 0.42, tilt: 0.38, rot: -0.35, color: [245, 165, 36] },
  { a: 0.66, tilt: 0.5, rot: 0.3, color: [122, 162, 255] },
  { a: 0.9, tilt: 0.3, rot: -0.15, color: [245, 165, 36] },
  { a: 1.08, tilt: 0.42, rot: 0.45, color: [94, 234, 255] },
];

/**
 * Decorative hero: test particles on circular Kepler orbits around a central mass, angular speed
 * proportional to r^(-3/2), so inner particles overtake outer ones and the spiral arms wind up; four planets
 * on tilted orbits with the same law. Colours follow the theme.
 */
export default function HeroDisk() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const r = new Float32Array(PARTICLES);
    const phi = new Float32Array(PARTICLES);
    for (let k = 0; k < PARTICLES; k++) {
      r[k] = 0.12 + 0.88 * Math.sqrt(Math.random());
      phi[k] = (k % 2) * Math.PI + 2.5 * Math.log(r[k]) + 1.6 * (Math.random() - 0.5);
    }
    const angle = PLANETS.map((_, i) => i * 1.7);
    let light = document.documentElement.dataset.theme === "light";
    const observer = new MutationObserver(() => {
      light = document.documentElement.dataset.theme === "light";
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const glow = (x: number, y: number, size: number, [R, G, B]: number[]) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, size * 4);
      g.addColorStop(0, `rgba(${R},${G},${B},${light ? 0.55 : 0.9})`);
      g.addColorStop(1, `rgba(${R},${G},${B},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - size * 4, y - size * 4, size * 8, size * 8);
      ctx.fillStyle = light ? `rgb(${R * 0.8},${G * 0.8},${B * 0.8})` : "#fff8ec";
      ctx.beginPath();
      ctx.arc(x, y, size * 0.7, 0, 2 * Math.PI);
      ctx.fill();
    };

    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = reduce ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      const rect = c.getBoundingClientRect();
      const dpr = devicePixelRatio;
      const w = Math.round(rect.width * dpr);
      const h = Math.round(rect.height * dpr);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const wide = w > 900 * dpr;
      const cx = (wide ? 0.72 : 0.5) * w;
      const cy = 0.48 * h;
      const R = wide ? 0.25 * w : 0.42 * Math.max(w, h);

      // transparent canvas, redrawn each frame: no fading trails that would leave a visible edge
      ctx.clearRect(0, 0, w, h);

      for (let k = 0; k < PARTICLES; k++) {
        phi[k] += 0.22 * dt * r[k] ** -1.5;
        const x = cx + R * r[k] * Math.cos(phi[k]);
        const y = cy + 0.45 * R * r[k] * Math.sin(phi[k]);
        const hue = 215 + 55 * r[k];
        ctx.fillStyle = light ? `hsla(${hue}, 65%, ${38 + 14 * r[k]}%, 0.75)` : `hsla(${hue}, 85%, ${78 - 22 * r[k]}%, 0.9)`;
        ctx.fillRect(x, y, 1.7 * dpr, 1.7 * dpr);
      }

      PLANETS.forEach((p, i) => {
        angle[i] += 0.22 * dt * p.a ** -1.5;
        const a = R * p.a;
        const b = a * p.tilt;
        const cos = Math.cos(p.rot);
        const sin = Math.sin(p.rot);
        ctx.strokeStyle = light ? "rgba(79, 70, 229, 0.16)" : `rgba(${p.color.join(",")}, 0.22)`;
        ctx.lineWidth = dpr;
        ctx.beginPath();
        ctx.ellipse(cx, cy, a, b, p.rot, 0, 2 * Math.PI);
        ctx.stroke();
        const ex = a * Math.cos(angle[i]);
        const ey = b * Math.sin(angle[i]);
        glow(cx + ex * cos - ey * sin, cy + ex * sin + ey * cos, 3.2 * dpr, p.color);
      });
      glow(cx, cy, 6 * dpr, [255, 200, 120]);

      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      observer.disconnect();
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />;
}
