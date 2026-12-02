/**
 * 2D molecular dynamics of Lennard-Jones particles, units sigma = epsilon = m = k_B = 1.
 * U(r) = 4 (r^-12 - r^-6), cut off at r_c = 2.5 and shifted to 0 there. Velocity Verlet, periodic box
 * with minimum image, cell list (only neighbouring cells are searched, O(N) per step), Berendsen
 * thermostat: velocities are rescaled a little each step so that T relaxes to the target in time tau.
 */
const RC = 2.5;
const RC2 = RC * RC;
const U_SHIFT = 4 * (RC ** -12 - RC ** -6);

export class LJSystem {
  x: Float64Array;
  y: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  private fx: Float64Array;
  private fy: Float64Array;
  potential = 0;
  private cells: Int32Array;
  private next: Int32Array;
  private nc: number;

  constructor(public n: number, public box: number) {
    this.x = new Float64Array(n);
    this.y = new Float64Array(n);
    this.vx = new Float64Array(n);
    this.vy = new Float64Array(n);
    this.fx = new Float64Array(n);
    this.fy = new Float64Array(n);
    // cells must be at least r_c wide, and 3 per side so the periodic neighbours are distinct
    if (box < 3 * RC) throw new Error(`box ${box} is smaller than 3 r_c`);
    this.nc = Math.floor(box / RC);
    this.cells = new Int32Array(this.nc * this.nc);
    this.next = new Int32Array(n);
  }

  /** Hexagonal crystal (nearest-neighbour distance 2^(1/6), the potential minimum) in the middle of the box. */
  crystal(T: number) {
    const a = 2 ** (1 / 6);
    const side = Math.ceil(Math.sqrt(this.n));
    const w = side * a;
    const h = side * a * Math.sqrt(3) / 2;
    for (let k = 0; k < this.n; k++) {
      const r = Math.floor(k / side);
      const c = k % side;
      this.x[k] = (this.box - w) / 2 + (c + (r % 2) / 2) * a;
      this.y[k] = (this.box - h) / 2 + (r * a * Math.sqrt(3)) / 2;
    }
    this.thermalVelocities(T);
    this.forces();
  }

  /** Random velocities with zero total momentum, scaled to temperature T (2 degrees of freedom each). */
  thermalVelocities(T: number) {
    let px = 0, py = 0;
    for (let k = 0; k < this.n; k++) {
      this.vx[k] = Math.random() - 0.5;
      this.vy[k] = Math.random() - 0.5;
      px += this.vx[k];
      py += this.vy[k];
    }
    for (let k = 0; k < this.n; k++) {
      this.vx[k] -= px / this.n;
      this.vy[k] -= py / this.n;
    }
    const s = Math.sqrt(T / this.temperature());
    for (let k = 0; k < this.n; k++) {
      this.vx[k] *= s;
      this.vy[k] *= s;
    }
  }

  temperature() {
    let e = 0;
    for (let k = 0; k < this.n; k++) e += this.vx[k] ** 2 + this.vy[k] ** 2;
    return e / (2 * this.n);
  }

  private forces() {
    const { n, box, nc, cells, next, x, y, fx, fy } = this;
    cells.fill(-1);
    for (let k = 0; k < n; k++) {
      const cx = Math.min(nc - 1, Math.floor((x[k] / box) * nc));
      const cy = Math.min(nc - 1, Math.floor((y[k] / box) * nc));
      const c = cy * nc + cx;
      next[k] = cells[c];
      cells[c] = k;
    }
    fx.fill(0);
    fy.fill(0);
    let pot = 0;
    const half = box / 2;
    for (let cy = 0; cy < nc; cy++) {
      for (let cx = 0; cx < nc; cx++) {
        for (let i = cells[cy * nc + cx]; i >= 0; i = next[i]) {
          // each pair once: own cell (j after i) and four of the eight neighbour cells
          for (const [ox, oy] of NEIGHBOURS) {
            const c = ((cy + oy + nc) % nc) * nc + ((cx + ox + nc) % nc);
            for (let j = ox === 0 && oy === 0 ? next[i] : cells[c]; j >= 0; j = next[j]) {
              let dx = x[j] - x[i];
              let dy = y[j] - y[i];
              if (dx > half) dx -= box; else if (dx < -half) dx += box;
              if (dy > half) dy -= box; else if (dy < -half) dy += box;
              const r2 = dx * dx + dy * dy;
              if (r2 >= RC2) continue;
              const ir2 = 1 / r2;
              const ir6 = ir2 * ir2 * ir2;
              const f = 24 * ir6 * (2 * ir6 - 1) * ir2;  // |F| / r
              fx[i] -= f * dx;
              fy[i] -= f * dy;
              fx[j] += f * dx;
              fy[j] += f * dy;
              pot += 4 * ir6 * (ir6 - 1) - U_SHIFT;
            }
          }
        }
      }
    }
    this.potential = pot;
  }

  step(dt: number, targetT: number, tau = 0.5) {
    const { n, box, x, y, vx, vy, fx, fy } = this;
    for (let k = 0; k < n; k++) {
      vx[k] += 0.5 * dt * fx[k];
      vy[k] += 0.5 * dt * fy[k];
      x[k] = (((x[k] + dt * vx[k]) % box) + box) % box;
      y[k] = (((y[k] + dt * vy[k]) % box) + box) % box;
    }
    this.forces();
    for (let k = 0; k < n; k++) {
      vx[k] += 0.5 * dt * fx[k];
      vy[k] += 0.5 * dt * fy[k];
    }
    const lambda = Math.sqrt(1 + (dt / tau) * (targetT / Math.max(this.temperature(), 1e-12) - 1));
    for (let k = 0; k < n; k++) {
      vx[k] *= lambda;
      vy[k] *= lambda;
    }
  }
}

// with a cell side >= r_c, all partners are in the own cell or the 8 neighbours; these 4 + own cover each pair once
const NEIGHBOURS: [number, number][] = [[0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
