/**
 * 2D incompressible fluid in a box (Stam 1999, "Stable fluids"): forces, pressure projection,
 * semi-Lagrangian advection, projection again. Advection follows the flow backwards and interpolates,
 * so it is stable for any time step (at the price of numerical diffusion). The projection solves the
 * Poisson equation for the pressure with over-relaxed Gauss-Seidel (SOR) and removes the divergent part of the
 * velocity, so mass is conserved. Walls: no flow through them.
 * Optional temperature with buoyancy (Boussinesq): hot bottom wall, cold top wall (Rayleigh-Benard).
 */
export class Fluid {
  readonly size: number;
  u: Float32Array;
  v: Float32Array;
  dye: Float32Array;
  temp: Float32Array;
  private u0: Float32Array;
  private v0: Float32Array;
  private tmp: Float32Array;
  private p: Float32Array;
  private div: Float32Array;

  constructor(public n: number) {
    this.size = (n + 2) * (n + 2);
    const a = () => new Float32Array(this.size);
    this.u = a(); this.v = a(); this.dye = a(); this.temp = a();
    this.u0 = a(); this.v0 = a(); this.tmp = a(); this.p = a(); this.div = a();
  }

  ix(i: number, j: number) {
    return i + (this.n + 2) * j;
  }

  clear() {
    [this.u, this.v, this.dye, this.temp, this.p].forEach((f) => f.fill(0));
  }

  /** Linear temperature from 1 (bottom, j = 1) to 0 (top) with small noise to start convection. */
  heatProfile() {
    const n = this.n;
    for (let j = 0; j <= n + 1; j++) {
      for (let i = 0; i <= n + 1; i++) this.temp[this.ix(i, j)] = 1 - j / (n + 1) + 0.02 * (Math.random() - 0.5);
    }
  }

  /** b = 1: u changes sign at the left/right walls; b = 2: v at the bottom/top walls; b = 0: copy. */
  private boundary(b: number, x: Float32Array) {
    const n = this.n;
    const ix = (i: number, j: number) => i + (n + 2) * j;
    for (let i = 1; i <= n; i++) {
      x[ix(0, i)] = b === 1 ? -x[ix(1, i)] : x[ix(1, i)];
      x[ix(n + 1, i)] = b === 1 ? -x[ix(n, i)] : x[ix(n, i)];
      x[ix(i, 0)] = b === 2 ? -x[ix(i, 1)] : x[ix(i, 1)];
      x[ix(i, n + 1)] = b === 2 ? -x[ix(i, n)] : x[ix(i, n)];
    }
    x[ix(0, 0)] = 0.5 * (x[ix(1, 0)] + x[ix(0, 1)]);
    x[ix(0, n + 1)] = 0.5 * (x[ix(1, n + 1)] + x[ix(0, n)]);
    x[ix(n + 1, 0)] = 0.5 * (x[ix(n, 0)] + x[ix(n + 1, 1)]);
    x[ix(n + 1, n + 1)] = 0.5 * (x[ix(n, n + 1)] + x[ix(n + 1, n)]);
  }

  /** Implicit diffusion (x - a lap x = x0) by Gauss-Seidel; stable for any a. */
  private diffuse(b: number, x: Float32Array, x0: Float32Array, a: number, sweeps = 20) {
    const n = this.n;
    const w = n + 2;
    x.set(x0);
    for (let s = 0; s < sweeps; s++) {
      for (let j = 1; j <= n; j++) {
        for (let i = 1; i <= n; i++) {
          const k = i + w * j;
          x[k] = (x0[k] + a * (x[k - 1] + x[k + 1] + x[k - w] + x[k + w])) / (1 + 4 * a);
        }
      }
      this.boundary(b, x);
    }
  }

  private advect(b: number, d: Float32Array, d0: Float32Array, u: Float32Array, v: Float32Array, dt: number) {
    const n = this.n;
    const w = n + 2;
    const dt0 = dt * n;
    for (let j = 1; j <= n; j++) {
      for (let i = 1; i <= n; i++) {
        const k = i + w * j;
        const x = Math.min(n + 0.5, Math.max(0.5, i - dt0 * u[k]));
        const y = Math.min(n + 0.5, Math.max(0.5, j - dt0 * v[k]));
        const i0 = Math.floor(x);
        const j0 = Math.floor(y);
        const s1 = x - i0;
        const t1 = y - j0;
        const a = i0 + w * j0;
        d[k] = (1 - s1) * ((1 - t1) * d0[a] + t1 * d0[a + w]) + s1 * ((1 - t1) * d0[a + 1] + t1 * d0[a + 1 + w]);
      }
    }
    this.boundary(b, d);
  }

  /**
   * Remove the divergence of (u, v): solve lap p = div by successive over-relaxation, subtract grad p.
   * omega = 2 / (1 + sin(pi / (n + 1))) is the optimal factor for the Poisson equation; the pressure of
   * the previous solve is the starting guess, since the flow changes little between steps.
   */
  private project(sweeps = 40) {
    const omega = 2 / (1 + Math.sin(Math.PI / (this.n + 1)));
    const { n, u, v, p, div } = this;
    const w = n + 2;
    const h = 1 / n;
    for (let j = 1; j <= n; j++) {
      for (let i = 1; i <= n; i++) {
        const k = i + w * j;
        div[k] = -0.5 * h * (u[k + 1] - u[k - 1] + v[k + w] - v[k - w]);
      }
    }
    this.boundary(0, div);
    this.boundary(0, p);
    for (let s = 0; s < sweeps; s++) {
      for (let j = 1; j <= n; j++) {
        for (let i = 1; i <= n; i++) {
          const k = i + w * j;
          p[k] += omega * ((div[k] + p[k - 1] + p[k + 1] + p[k - w] + p[k + w]) / 4 - p[k]);
        }
      }
      this.boundary(0, p);
    }
    for (let j = 1; j <= n; j++) {
      for (let i = 1; i <= n; i++) {
        const k = i + w * j;
        u[k] -= (0.5 * (p[k + 1] - p[k - 1])) / h;
        v[k] -= (0.5 * (p[k + w] - p[k - w])) / h;
      }
    }
    this.boundary(1, u);
    this.boundary(2, v);
  }

  /** One step. buoyancy > 0 enables the temperature field with hot bottom and cold top walls. */
  step(dt: number, opts: { buoyancy: number; kappa: number; dyeFade: number }) {
    const { n, u, v } = this;
    const w = n + 2;
    if (opts.buoyancy > 0) {
      for (let k = 0; k < this.size; k++) v[k] += dt * opts.buoyancy * (this.temp[k] - 0.5);
    }
    this.project();
    this.u0.set(u);
    this.v0.set(v);
    this.advect(1, u, this.u0, this.u0, this.v0, dt);
    this.advect(2, v, this.v0, this.u0, this.v0, dt);
    this.project();

    this.tmp.set(this.dye);
    this.advect(0, this.dye, this.tmp, u, v, dt);
    for (let k = 0; k < this.size; k++) this.dye[k] *= opts.dyeFade;

    if (opts.buoyancy > 0) {
      this.tmp.set(this.temp);
      this.advect(0, this.temp, this.tmp, u, v, dt);
      this.tmp.set(this.temp);
      this.diffuse(0, this.temp, this.tmp, dt * opts.kappa * n * n, 8);
      for (let i = 0; i <= n + 1; i++) {
        this.temp[i] = 1;                    // bottom wall row j = 0
        this.temp[i + w * (n + 1)] = 0;      // top wall row
      }
    }
  }

  /** Push the fluid at grid point (i, j) with velocity (du, dv) and add dye, in a small disc. */
  stir(ci: number, cj: number, du: number, dv: number, dye: number, radius = 3) {
    const n = this.n;
    for (let j = Math.max(1, Math.floor(cj - radius)); j <= Math.min(n, Math.ceil(cj + radius)); j++) {
      for (let i = Math.max(1, Math.floor(ci - radius)); i <= Math.min(n, Math.ceil(ci + radius)); i++) {
        const r2 = (i - ci) ** 2 + (j - cj) ** 2;
        if (r2 > radius * radius) continue;
        const k = this.ix(i, j);
        const wgt = 1 - Math.sqrt(r2) / radius;
        this.u[k] += du * wgt;
        this.v[k] += dv * wgt;
        this.dye[k] = Math.min(1, this.dye[k] + dye * wgt);
      }
    }
  }

  /** Largest |div u| relative to the largest velocity gradient: a check of the projection. */
  relativeDivergence() {
    const { n, u, v } = this;
    const w = n + 2;
    let d = 0;
    let g = 1e-30;
    for (let j = 2; j < n; j++) {
      for (let i = 2; i < n; i++) {
        const k = i + w * j;
        const ux = u[k + 1] - u[k - 1];
        const vy = v[k + w] - v[k - w];
        d = Math.max(d, Math.abs(ux + vy));
        g = Math.max(g, Math.abs(ux), Math.abs(vy), Math.abs(u[k + w] - u[k - w]), Math.abs(v[k + 1] - v[k - 1]));
      }
    }
    return d / g;
  }
}
