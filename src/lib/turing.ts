/**
 * Gray-Scott reaction-diffusion on a periodic grid:
 *   du/dt = Du lap(u) - u v^2 + F (1 - u)
 *   dv/dt = Dv lap(v) + u v^2 - (F + k) v
 * v consumes u to make more v; u is fed in at rate F and v removed at rate F + k. Because v diffuses more
 * slowly than u (Dv = Du / 2), small bumps of v grow into a pattern (Turing instability).
 * Explicit Euler, dt = 1, 9-point Laplacian (weights 0.2 edges, 0.05 corners, -1 centre): stable for Du <= 1.
 */
export const DU = 1.0;
export const DV = 0.5;

export type Pattern = { label: string; F: number; k: number };

export const PATTERNS: Record<string, Pattern> = {
  spots: { label: "Dividing spots", F: 0.0367, k: 0.0649 },
  coral: { label: "Coral", F: 0.0545, k: 0.062 },
  stripes: { label: "Stripes and worms", F: 0.078, k: 0.061 },
  maze: { label: "Maze", F: 0.029, k: 0.057 },
  holes: { label: "Holes", F: 0.039, k: 0.058 },
};

export class GrayScott {
  u: Float32Array;
  v: Float32Array;
  private u2: Float32Array;
  private v2: Float32Array;

  constructor(public nx: number, public ny: number) {
    const n = nx * ny;
    this.u = new Float32Array(n);
    this.v = new Float32Array(n);
    this.u2 = new Float32Array(n);
    this.v2 = new Float32Array(n);
    this.reset();
  }

  /** u = 1 everywhere, v seeded in a few random squares. */
  reset() {
    this.u.fill(1);
    this.v.fill(0);
    for (let s = 0; s < 8; s++) {
      this.seed(Math.random() * this.nx, Math.random() * this.ny, 4 + Math.random() * 4);
    }
  }

  seed(cx: number, cy: number, r: number) {
    const { nx, ny } = this;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue;
        const x = (Math.round(cx + dx) + nx) % nx;
        const y = (Math.round(cy + dy) + ny) % ny;
        this.u[y * nx + x] = 0.5;
        this.v[y * nx + x] = 0.25 + 0.05 * Math.random();
      }
    }
  }

  step(F: number, k: number) {
    const { nx, ny, u, v, u2, v2 } = this;
    for (let y = 0; y < ny; y++) {
      const ym = ((y + ny - 1) % ny) * nx;
      const y0 = y * nx;
      const yp = ((y + 1) % ny) * nx;
      for (let x = 0; x < nx; x++) {
        const xm = (x + nx - 1) % nx;
        const xp = (x + 1) % nx;
        const i = y0 + x;
        const lu = 0.2 * (u[y0 + xm] + u[y0 + xp] + u[ym + x] + u[yp + x])
          + 0.05 * (u[ym + xm] + u[ym + xp] + u[yp + xm] + u[yp + xp]) - u[i];
        const lv = 0.2 * (v[y0 + xm] + v[y0 + xp] + v[ym + x] + v[yp + x])
          + 0.05 * (v[ym + xm] + v[ym + xp] + v[yp + xm] + v[yp + xp]) - v[i];
        const uvv = u[i] * v[i] * v[i];
        u2[i] = u[i] + DU * lu - uvv + F * (1 - u[i]);
        v2[i] = v[i] + DV * lv + uvv - (F + k) * v[i];
      }
    }
    this.u = u2;
    this.v = v2;
    this.u2 = u;
    this.v2 = v;
  }
}
