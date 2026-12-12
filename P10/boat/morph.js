// Pasos finales del barco: el papel de paper/origami.js se cambia por
// polígonos que se transforman (morph), porque abrir y aplastar no son giros

import { app } from "../core/app.js";
import { COLORS } from "../core/config.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";
import { paper } from "../paper/paper.js";
import { PAPER_H } from "../paper/origami.js";
import { MORPH_STAGES, MORPH_STEPS, HAT_BASE_Y } from "./steps.js";
import { boatReady } from "./water.js";

// Copias de la figura (reflejo en x, reflejo en z)
const COPIES = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
];

// Triángulos en abanico desde el punto 5 (centro)
const FAN = [
  [5, 0, 1],
  [5, 1, 2],
  [5, 2, 3],
  [5, 3, 4],
];

// Bordes de fuera
const OUTLINE = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
];

const FRONT_COLOR = new THREE.Color(0xffffff);
const BACK_COLOR = new THREE.Color(0xdcf2f7);

let morph = null;
let index = 0;
let offset = 0;
let total = 0;

// Esconde el papel y pone el sombrero del morph en su sitio
export function startMorph(doneSteps, totalSteps) {
  offset = doneSteps;
  total = totalSteps;

  paper.front.visible = false;
  paper.back.visible = false;
  paper.edges.visible = false;

  const group = new THREE.Group();
  group.position.set(0, HAT_BASE_Y, 0.003);
  paper.view.add(group);

  const mesh = new THREE.Mesh(
    new THREE.BufferGeometry(),
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.85,
      flatShading: true,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    })
  );
  const edges = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: COLORS.paperEdge })
  );

  // Capa que brilla cuando hay que tocar
  const glow = new THREE.Mesh(
    mesh.geometry,
    new THREE.MeshBasicMaterial({
      color: COLORS.glow,
      transparent: true,
      opacity: 0.35,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  glow.renderOrder = 10;
  group.add(mesh, edges, glow);

  morph = { group, mesh, edges, glow, nudge: 0, points: MORPH_STAGES.hat.map((p) => p.slice()) };
  buildMorph();
  startMorphStep(0);
}

// Crea los triángulos y bordes de las 4 copias
function buildMorph() {
  const pos = [],
    col = [],
    lines = [];
  for (const [sx, sz] of COPIES) {
    const P = morph.points.map(([x, y, z]) => [x * sx, y, z * sz]);
    const color = sz > 0 ? FRONT_COLOR : BACK_COLOR;
    for (const [a, b, c] of FAN) {
      // con un solo reflejo se invierte el orden
      const tri = sx * sz > 0 ? [a, b, c] : [a, c, b];
      for (const i of tri) {
        pos.push(...P[i]);
        col.push(color.r, color.g, color.b);
      }
    }
    for (const [a, b] of OUTLINE) lines.push(...P[a], ...P[b]);
  }
  const g = morph.mesh.geometry;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.deleteAttribute("normal");
  g.computeVertexNormals();
  g.computeBoundingSphere();
  morph.edges.geometry.dispose();
  morph.edges.geometry = new THREE.BufferGeometry();
  morph.edges.geometry.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
}

// Empieza un paso y actualiza el cartel
function startMorphStep(i) {
  index = i;
  const step = MORPH_STEPS[i];
  hudSet(`${offset + i + 1}. ${step.title}`, step.hint, { done: offset + i, total });
  app.state = "morph";
}

// Toque: si da en el papel, hace el paso
export function tapMorph() {
  if (app.raycaster.intersectObject(morph.mesh, false).length === 0) {
    morph.nudge = 0.6;
    hudToast("Toca el papel que brilla");
    return;
  }
  doMorphStep();
}

// Anima el paso de una forma a la siguiente
function doMorphStep() {
  const step = MORPH_STEPS[index];
  const from = morph.points.map((p) => p.slice());
  const to = MORPH_STAGES[step.to];
  app.state = "morphing";

  // los puntos que más se mueven se separan más
  const moves = from.map((p, i) => Math.hypot(to[i][0] - p[0], to[i][1] - p[1]));
  const maxMove = Math.max(...moves, 1e-6);

  const g = morph.group;
  if (step.to === "boat" && !morph.sail) morph.sail = makeSail(g);
  const fromPos = g.position.clone();
  const fromRot = g.rotation.x;

  play(
    1.4,
    (k) => {
      const e = ease(k);
      const lift = Math.sin(Math.PI * k) * step.bulge;
      morph.points = from.map((p, i) => [
        p[0] + (to[i][0] - p[0]) * e,
        p[1] + (to[i][1] - p[1]) * e,
        p[2] + (to[i][2] - p[2]) * e + lift * (moves[i] / maxMove),
      ]);
      if (morph.sail) morph.sail.scale.set(1, Math.max(0.001, e), 1); // la vela crece
      // primer paso: se pone de pie
      if (step.stand) {
        g.rotation.x = fromRot + (Math.PI / 2 - fromRot) * e;
        g.position.y = fromPos.y + (PAPER_H / 2 - fromPos.y) * e;
        g.position.z = fromPos.z + (0.004 - fromPos.z) * e;
      }
      buildMorph();
    },
    () => {
      morph.points = to.map((p) => p.slice());
      buildMorph();
      sparkleBurst(g.localToWorld(new THREE.Vector3(0, 0.09, 0)), 14, { speed: 0.2, size: 0.016 });
      if (index + 1 < MORPH_STEPS.length) startMorphStep(index + 1);
      else boatReady();
    }
  );
}

// Crea la vela: triángulo en el centro, con la base dentro del casco
function makeSail(group) {
  const shape = new THREE.Shape();
  shape.moveTo(-0.04, 0);
  shape.lineTo(0.04, 0);
  shape.lineTo(0, 0.095);
  shape.closePath();
  const sail = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape),
    new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide, roughness: 0.85, flatShading: true })
  );
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry),
    new THREE.LineBasicMaterial({ color: COLORS.paperEdge })
  );
  sail.add(mesh, edges);
  sail.position.set(0, 0.07, 0);
  sail.scale.set(1, 0.001, 1);
  group.add(sail);
  return sail;
}

// Parpadeo del papel mientras espera el toque
export function updateMorph(t, dt = 0.016) {
  if (!morph) return;
  morph.nudge = Math.max(0, morph.nudge - dt);
  const waiting = app.state === "morph";
  morph.glow.visible = waiting;
  if (waiting) {
    morph.glow.material.opacity = 0.2 + 0.22 * (0.5 + 0.5 * Math.sin(t * 4)) + morph.nudge * 0.6;
  }
}