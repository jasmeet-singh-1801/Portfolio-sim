/**
 * Small planar N-body simulation for the browser sandbox: direct summation, G = 1, Plummer softening
 * so that a body dropped onto another does not produce infinite forces.
 */
export const SOFTENING = 0.02;

export type Integrator = "velocity-verlet" | "symplectic-euler" | "explicit-euler";

export class System {
  x: number[] = [];
  y: number[] = [];
  vx: number[] = [];
  vy: number[] = [];
  m: number[] = [];
  t = 0;
  private ax: number[] = [];
  private ay: number[] = [];

  get n() {
    return this.m.length;
  }

  add(x: number, y: number, vx: number, vy: number, m: number) {
    this.x.push(x);
    this.y.push(y);
    this.vx.push(vx);
    this.vy.push(vy);
    this.m.push(m);
    this.ax = [];  // accelerations no longer match the positions
  }

  /** Shift to the centre-of-mass frame, so the system does not drift off the screen. */
  centre() {
    const M = this.m.reduce((a, b) => a + b, 0);
    let cx = 0, cy = 0, px = 0, py = 0;
    for (let i = 0; i < this.n; i++) {
      cx += this.m[i] * this.x[i];
      cy += this.m[i] * this.y[i];
      px += this.m[i] * this.vx[i];
      py += this.m[i] * this.vy[i];
    }
    for (let i = 0; i < this.n; i++) {
      this.x[i] -= cx / M;
      this.y[i] -= cy / M;
      this.vx[i] -= px / M;
      this.vy[i] -= py / M;
    }
    this.ax = [];
  }

  private accelerations() {
    const n = this.n;
    const ax = new Array(n).fill(0);
    const ay = new Array(n).fill(0);
    const eps2 = SOFTENING * SOFTENING;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const dx = this.x[j] - this.x[i];
        const dy = this.y[j] - this.y[i];
        const r2 = dx * dx + dy * dy + eps2;
        const s = 1 / (r2 * Math.sqrt(r2));
        ax[i] += this.m[j] * s * dx;
        ay[i] += this.m[j] * s * dy;
        ax[j] -= this.m[i] * s * dx;
        ay[j] -= this.m[i] * s * dy;
      }
    }
    this.ax = ax;
    this.ay = ay;
  }

  step(dt: number, method: Integrator) {
    const n = this.n;
    if (this.ax.length !== n) this.accelerations();
    if (method === "velocity-verlet") {
      for (let i = 0; i < n; i++) {
        this.vx[i] += 0.5 * dt * this.ax[i];
        this.vy[i] += 0.5 * dt * this.ay[i];
        this.x[i] += dt * this.vx[i];
        this.y[i] += dt * this.vy[i];
      }
      this.accelerations();
      for (let i = 0; i < n; i++) {
        this.vx[i] += 0.5 * dt * this.ax[i];
        this.vy[i] += 0.5 * dt * this.ay[i];
      }
    } else if (method === "symplectic-euler") {
      for (let i = 0; i < n; i++) {
        this.vx[i] += dt * this.ax[i];
        this.vy[i] += dt * this.ay[i];
        this.x[i] += dt * this.vx[i];
        this.y[i] += dt * this.vy[i];
      }
      this.accelerations();
    } else {
      for (let i = 0; i < n; i++) {
        this.x[i] += dt * this.vx[i];
        this.y[i] += dt * this.vy[i];
        this.vx[i] += dt * this.ax[i];
        this.vy[i] += dt * this.ay[i];
      }
      this.accelerations();
    }
    this.t += dt;
  }

  /** Total energy with the same softened potential as the forces (so Verlet conserves it). */
  energy() {
    let e = 0;
    const eps2 = SOFTENING * SOFTENING;
    for (let i = 0; i < this.n; i++) {
      e += 0.5 * this.m[i] * (this.vx[i] ** 2 + this.vy[i] ** 2);
      for (let j = i + 1; j < this.n; j++) {
        e -= (this.m[i] * this.m[j]) / Math.sqrt((this.x[j] - this.x[i]) ** 2 + (this.y[j] - this.y[i]) ** 2 + eps2);
      }
    }
    return e;
  }

  /** Velocity for a circular orbit at (x, y) around the total mass at the origin, counter-clockwise. */
  circularVelocity(x: number, y: number): [number, number] {
    const M = this.m.reduce((a, b) => a + b, 0);
    const r = Math.hypot(x, y);
    const v = Math.sqrt(M / Math.max(r, SOFTENING));
    return [(-y / r) * v, (x / r) * v];
  }
}

export type Preset = { label: string; view: number; dt: number; build: (s: System) => void };

export const PRESETS: Record<string, Preset> = {
  planets: {
    label: "Star and planets",
    view: 2.6,
    dt: 0.002,
    build: (s) => {
      s.add(0, 0, 0, 0, 1);
      [0.6, 1.0, 1.5, 2.2].forEach((r, k) => {
        const phase = k * 2.1;
        const v = Math.sqrt(1 / r);
        s.add(r * Math.cos(phase), r * Math.sin(phase), -v * Math.sin(phase), v * Math.cos(phase), 1e-3);
      });
    },
  },
  eccentric: {
    label: "Eccentric orbit (e = 0.8)",
    view: 1.3,
    dt: 0.002,
    build: (s) => {
      // planet at aphelion r = 1.2 of an orbit with e = 0.8: v = sqrt(GM (1 - e) / r), perihelion at r = 0.133
      s.add(0, 0, 0, 0, 1);
      const r = 1.2;
      s.add(r, 0, 0, Math.sqrt((1 - 0.8) / r), 1e-3);
    },
  },
  figure8: {
    label: "Figure-8 (three equal masses)",
    view: 1.4,
    dt: 0.002,
    build: (s) => {
      // Chenciner & Montgomery (2000) initial data
      const [x, y] = [0.97000436, -0.24308753];
      const [vx, vy] = [-0.93240737, -0.86473146];
      s.add(x, y, -vx / 2, -vy / 2, 1);
      s.add(-x, -y, -vx / 2, -vy / 2, 1);
      s.add(0, 0, vx, vy, 1);
    },
  },
  binary: {
    label: "Binary star with a planet",
    view: 2.4,
    dt: 0.002,
    build: (s) => {
      const v = Math.sqrt(0.5 / (2 * 0.5));  // equal masses 0.5 at distance 0.5
      s.add(0.25, 0, 0, v, 0.5);
      s.add(-0.25, 0, 0, -v, 0.5);
      const r = 1.8;
      s.add(r, 0, 0, Math.sqrt(1 / r), 1e-3);
    },
  },
};
