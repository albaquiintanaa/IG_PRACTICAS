// Guías de cada pliegue: línea discontinua, flecha curva con un puntito que la
// recorre y la zona que hay que tocar brillando. Dentro de paper.view

import { COLORS } from "../core/config.js";

const guide = { group: null, items: [], nudgeT: 0 };

// Grupo de las guías
export function initGuides(parent) {
  guide.group = new THREE.Group();
  parent.add(guide.group);
}

// Borra las guías del paso anterior
export function clearGuides() {
  if (!guide.group) return;
  guide.group.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  while (guide.group.children.length) guide.group.remove(guide.group.children[0]);
  guide.items = [];
}

// Solo la zona que brilla, para pasos sin línea de pliegue - colapso
export function showAreaGuide(faces) {
  clearGuides();
  const pos = [];
  for (const f of faces) {
    for (let i = 1; i < f.v.length - 1; i++)
      for (const w of [f.v[0], f.v[i], f.v[i + 1]]) pos.push(w.p[0], w.p[1], w.p[2] + 0.001);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  const highlight = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: COLORS.glow, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide })
  );
  highlight.renderOrder = 10;
  guide.group.add(highlight);
  guide.items.push({ highlight });
}

// Guías de todos los pliegues del paso
export function showGuides(parts) {
  clearGuides();
  for (const { step, fold } of parts) guide.items.push(makeGuide(step, fold));
}

// Guía de un pliegue
function makeGuide(step, fold) {
  const valley = step.type === "valley";
  const zTop = fold.zmax + 0.0015;
  const item = {};

  // línea de pliegue discontinua
  const lineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(step.a[0], step.a[1], zTop),
    new THREE.Vector3(step.b[0], step.b[1], zTop),
  ]);
  item.line = new THREE.Line(
    lineGeo,
    new THREE.LineDashedMaterial({ color: COLORS.deepBlue, dashSize: 0.008, gapSize: 0.006, transparent: true })
  );
  item.line.computeLineDistances();
  guide.group.add(item.line);

  // flecha curva: del trozo que se mueve a donde va a caer
  const lift = Math.hypot(fold.mperp[0], fold.mperp[1]) * 1.1;
  const S = new THREE.Vector3(step.m[0], step.m[1], zTop + 0.002);
  const E = new THREE.Vector3(fold.proj[0] - fold.mperp[0], fold.proj[1] - fold.mperp[1], zTop + 0.002);
  const C = new THREE.Vector3(fold.proj[0], fold.proj[1], valley ? fold.zmax + lift : fold.zmin - lift);
  item.curve = new THREE.QuadraticBezierCurve3(S, C, E);
  // pliegue hacia atrás: flecha azul y visible a través del papel
  const arrowMat = new THREE.MeshBasicMaterial({
    color: valley ? COLORS.turquoise : COLORS.blue,
    transparent: true,
    opacity: valley ? 0.95 : 0.75,
    depthTest: valley,
  });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(item.curve, 40, 0.0016, 6, false), arrowMat);
  item.head = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.016, 12), arrowMat);
  item.head.position.copy(E);
  item.head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), item.curve.getTangent(1).normalize());
  item.dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.004, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: valley })
  );
  tube.renderOrder = 11;
  item.head.renderOrder = 11;
  item.dot.renderOrder = 11;
  guide.group.add(tube, item.head, item.dot);

  // zona que hay que tocar brilla
  const pos = [];
  for (const f of fold.moving) {
    for (let i = 1; i < f.v.length - 1; i++)
      for (const w of [f.v[0], f.v[i], f.v[i + 1]]) pos.push(w.p[0], w.p[1], w.p[2]);
  }
  const hGeo = new THREE.BufferGeometry();
  hGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  item.highlight = new THREE.Mesh(
    hGeo,
    new THREE.MeshBasicMaterial({ color: COLORS.glow, transparent: true, opacity: 0.35, depthTest: false, side: THREE.DoubleSide })
  );
  item.highlight.renderOrder = 10;
  guide.group.add(item.highlight);

  return item;
}

// Se esconde la zona brillante mientras se dobla
export function hideHighlight() {
  for (const item of guide.items) item.highlight.visible = false;
}

// Parpadeo cuando se toca fuera 
export function nudgeGuides() {
  guide.nudgeT = 0.6;
}

// Animación de las guías: brillo, puntito y flecha
export function updateGuides(t, dt) {
  guide.nudgeT = Math.max(0, guide.nudgeT - dt);
  for (const item of guide.items) {
    item.highlight.material.opacity = 0.2 + 0.22 * (0.5 + 0.5 * Math.sin(t * 4)) + guide.nudgeT * 0.6;
    if (!item.curve) continue;
    item.dot.position.copy(item.curve.getPoint((t * 0.55) % 1));
    item.line.material.opacity = 0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3));
    const s = 1 + 0.15 * Math.sin(t * 5);
    item.head.scale.set(s, s, s);
  }
}