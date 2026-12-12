// Lógica del plegado. El papel es una lista de caras y cada vértice guarda 
// su posición actual (p) y la original en el papel plano (o)

export const PAPER_W = 0.21;
export const PAPER_H = 0.297;
export const HW = PAPER_W / 2;

const EPS = 1e-7;
const EPS_Z = 0.0007;

// Crear, copiar e interpolar vértices
const vert = (x, y) => ({ p: [x, y, 0], o: [x, y] });
const cloneV = (v) => ({ p: v.p.slice(), o: v.o.slice() });
const lerpV = (A, B, t) => ({
  p: A.p.map((c, i) => c + (B.p[i] - c) * t),
  o: A.o.map((c, i) => c + (B.o[i] - c) * t),
});

// Centro de una cara
function centroid(face, key) {
  const c = [0, 0];
  for (const v of face.v) { c[0] += v[key][0]; c[1] += v[key][1]; }
  return [c[0] / face.v.length, c[1] / face.v.length];
}

// Área de una cara
function area2D(face) {
  let s = 0;
  const n = face.v.length;
  for (let i = 0; i < n; i++) {
    const a = face.v[i].p, b = face.v[(i + 1) % n].p;
    s += a[0] * b[1] - b[0] * a[1];
  }
  return Math.abs(s) / 2;
}

// Rotación de un punto alrededor de un eje
export function rotateAround(p, P, D, ang) {
  const v = [p[0] - P[0], p[1] - P[1], p[2] - P[2]];
  const c = Math.cos(ang), s = Math.sin(ang);
  const dot = D[0] * v[0] + D[1] * v[1] + D[2] * v[2];
  const cr = [
    D[1] * v[2] - D[2] * v[1],
    D[2] * v[0] - D[0] * v[2],
    D[0] * v[1] - D[1] * v[0],
  ];
  return [0, 1, 2].map(
    (i) => P[i] + v[i] * c + cr[i] * s + D[i] * dot * (1 - c)
  );
}

export class Origami {
  // Por defecto un A4 (menos la rana)
  constructor(w = PAPER_W, h = PAPER_H) {
    this.W = w;
    this.H = h;
    this.HW = w / 2;
    this.reset();
  }

  // Papel sin doblar
  reset() {
    const hw = this.HW;
    this.faces = [{ v: [vert(-hw, 0), vert(hw, 0), vert(hw, this.H), vert(-hw, this.H)] }];
  }

  // Cambia todas las caras de golpe (colapso)
  setFaces(faces) {
    this.faces = faces;
  }

  // Lado de la línea de un punto 2D
  static sideFn(step) {
    let dx = step.b[0] - step.a[0], dy = step.b[1] - step.a[1];
    const L = Math.hypot(dx, dy); dx /= L; dy /= L;
    return { dx, dy, sd: (x, y) => dx * (y - step.a[1]) - dy * (x - step.a[0]) };
  }

  // Punto (x, y) cae en el trozo que se dobla
  isMovingSide(step, x, y) {
    const { sd } = Origami.sideFn(step);
    return sd(x, y) * sd(step.m[0], step.m[1]) > 0;
  }

  // Parte todas las caras que cruza la línea
  split(sd) {
    const out = [];
    for (const f of this.faces) {
      const s = f.v.map((v) => sd(v.p[0], v.p[1]));
      const pos = s.some((x) => x > EPS), neg = s.some((x) => x < -EPS);
      if (!(pos && neg)) { out.push(f); continue; }
      const A = [], B = [];
      const n = f.v.length;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, sc = s[i], sn = s[j];
        if (sc >= -EPS) A.push(cloneV(f.v[i]));
        if (sc <= EPS) B.push(cloneV(f.v[i]));
        if ((sc > EPS && sn < -EPS) || (sc < -EPS && sn > EPS)) {
          const iv = lerpV(f.v[i], f.v[j], sc / (sc - sn));
          A.push(iv); B.push(cloneV(iv));
        }
      }
      for (const poly of [A, B]) {
        const face = { v: poly };
        if (poly.length >= 3 && area2D(face) > 1e-10) out.push(face);
      }
    }
    this.faces = out;
  }

  // Prepara un pliegue: parte, elige caras, calcula eje y ángulo
  prepareFold(step) {
    const { dx, dy, sd } = Origami.sideFn(step);
    this.split(sd);

    const sm = Math.sign(sd(step.m[0], step.m[1]));
    const moving = this.faces.filter((f) => {
      const c = centroid(f, "p");
      if (sd(c[0], c[1]) * sm <= 0) return false;
      if (step.half && Math.sign(centroid(f, "o")[0]) !== step.half) return false;
      if (step.only && !step.only(centroid(f, "o"))) return false;
      return true;
    });

    // Alturas de las capas que se quedan quietas y de las que se mueven
    const zr = (faces) => {
      let lo = Infinity, hi = -Infinity;
      for (const f of faces) for (const v of f.v) { lo = Math.min(lo, v.p[2]); hi = Math.max(hi, v.p[2]); }
      return [lo, hi];
    };
    const movingSet = new Set(moving);
    const [zmin, zmax] = zr(this.faces);
    const [sLo, sHi] = zr(this.faces.filter((f) => !movingSet.has(f)));
    const [mLo, mHi] = zr(moving);
    const h = step.type === "valley" ? (sHi + EPS_Z + mHi) / 2 : (sLo - EPS_Z + mLo) / 2;

    // Vector perpendicular desde la línea hasta el punto m
    const t = (step.m[0] - step.a[0]) * dx + (step.m[1] - step.a[1]) * dy;
    const proj = [step.a[0] + dx * t, step.a[1] + dy * t];
    const mperp = [step.m[0] - proj[0], step.m[1] - proj[1]];
    const dz = dx * mperp[1] - dy * mperp[0];
    const sgn = (step.type === "valley" ? 1 : -1) * Math.sign(dz);

    // Pliegues en coordenadas originales, para pintarlos en la textura
    const creases = [];
    for (const f of moving) {
      const n = f.v.length;
      for (let i = 0; i < n; i++) {
        const A = f.v[i], B = f.v[(i + 1) % n];
        if (Math.abs(sd(A.p[0], A.p[1])) < 1e-6 && Math.abs(sd(B.p[0], B.p[1])) < 1e-6)
          creases.push([A.o.slice(), B.o.slice()]);
      }
    }

    const verts = moving.flatMap((f) => f.v);
    return {
      step, moving, verts, creases, sgn, proj, mperp, zmin, zmax,
      base: verts.map((v) => v.p.slice()),
      P: [step.a[0], step.a[1], h],
      D: [dx, dy, 0],
      angle: sgn * Math.PI,
    };
  }

  // Pone las caras de un pliegue a un ángulo concreto (0 = sin doblar)
  setAngle(fold, ang) {
    fold.verts.forEach((v, i) => { v.p = rotateAround(fold.base[i], fold.P, fold.D, ang); });
  }

  // Vuelve a tomar la posición actual como base
  rebase(fold) { fold.base = fold.verts.map((v) => v.p.slice()); }

  // Caja que ocupa el papel
  bbox() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const f of this.faces) for (const v of f.v) for (let i = 0; i < 3; i++) {
      mn[i] = Math.min(mn[i], v.p[i]); mx[i] = Math.max(mx[i], v.p[i]);
    }
    return { min: mn, max: mx };
  }
}