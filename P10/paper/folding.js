// Pasos del plegado: guías, espera a que se toque y anima el pliegue

import { app } from "../core/app.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";
import { paper, rebuildPaper, drawCreases } from "./paper.js";
import { initGuides, showGuides, showAreaGuide, clearGuides, hideHighlight, nudgeGuides } from "./guides.js";
import { PLANE_STEPS } from "../plane/steps.js";
import { makeFlyerAndRise } from "../plane/flight.js";
import { BOAT_STEPS, MORPH_STEPS } from "../boat/steps.js";
import { startMorph } from "../boat/morph.js";
import { FROG_STEPS } from "../frog/steps.js";
import { frogReady } from "../frog/jump.js";
import { BUTTERFLY_STEPS } from "../butterfly/steps.js";
import { butterflyReady } from "../butterfly/fly.js";

const STEPS = { plane: PLANE_STEPS, boat: BOAT_STEPS, frog: FROG_STEPS, butterfly: BUTTERFLY_STEPS };

let stepIndex = 0;
let folds = [];
const wingFolds = [];
let steps = PLANE_STEPS;

// Pasos totales que se ven en los puntitos del cartel
export function totalSteps() {
  return app.shape === "boat" ? BOAT_STEPS.length + MORPH_STEPS.length : STEPS[app.shape].length;
}

// Empieza a plegar la figura elegida en el menú
export function startFolding() {
  steps = STEPS[app.shape];
  initGuides(paper.view);
  startStep(0);
}

// pliegues "extra" - a la vez con un solo toque
function partsOf(step) {
  return [step, ...(step.extra || [])];
}

// Prepara el paso i y enseña sus guías
function startStep(i) {
  stepIndex = i;
  const step = steps[i];
  if (step.collapse) {
    // si no hay línea de pliegue, brilla la zona que hay que tocar
    folds = [];
    showAreaGuide(paper.origami.faces.filter((f) => step.area(centroid(f, "p")[0], centroid(f, "p")[1])));
  } else {
    folds = partsOf(step).map((part) => paper.origami.prepareFold(part));
    rebuildPaper();
    showGuides(partsOf(step).map((part, k) => ({ step: part, fold: folds[k] })));
  }
  hudSet(`${i + 1}. ${step.title}`, step.hint, { done: i, total: totalSteps() });
  app.state = "fold";
}

// Centro de una cara
function centroid(face, key) {
  let x = 0, y = 0;
  for (const v of face.v) { x += v[key][0]; y += v[key][1]; }
  return [x / face.v.length, y / face.v.length];
}

// Se llama al tocar durante el plegado
export function tryFold() {
  const hits = app.raycaster.intersectObjects([paper.front, paper.back], false);
  if (!hits.length) {
    hudToast("Toca el papel, en la zona que brilla");
    return;
  }
  const local = paper.view.worldToLocal(hits[0].point.clone());
  const step = steps[stepIndex];
  const ok = step.collapse
    ? step.area(local.x, local.y)
    : partsOf(step).some((part) => paper.origami.isMovingSide(part, local.x, local.y));
  if (!ok) {
    nudgeGuides();
    hudToast("Casi, toca la zona que brilla");
    return;
  }
  if (step.collapse) doCollapse();
  else doFold();
}

// Anima los pliegues del paso
function doFold() {
  const step = steps[stepIndex];
  const current = folds;
  app.state = "folding";
  hideHighlight();

  play(
    step.unfold ? 1.7 : 1.0,
    (k) => {
      const a = step.unfold ? (k < 0.5 ? ease(k * 2) : ease((1 - k) * 2)) : ease(k);
      current.forEach((f) => paper.origami.setAngle(f, f.angle * a));
      rebuildPaper();
    },
    () => {
      current.forEach((f) => {
        paper.origami.setAngle(f, step.unfold ? 0 : f.angle);
        drawCreases(f.creases);
        if (step.wing) wingFolds.push(f);
      });
      rebuildPaper();

      // brillitos en el centro de cada pliegue
      partsOf(step).forEach((part, k) => {
        const mid = new THREE.Vector3(
          (part.a[0] + part.b[0]) / 2,
          (part.a[1] + part.b[1]) / 2,
          current[k].zmax + 0.004
        );
        sparkleBurst(paper.view.localToWorld(mid), 12, { speed: 0.18, size: 0.016 });
      });

      nextStep();
    }
  );
}

// Colapso (rana y mariposa): cada punto va del papel plano a su sitio final
function doCollapse() {
  app.state = "folding";
  hideHighlight();
  const faces = steps[stepIndex].faces();
  const targets = faces.map((f) => f.v.map((v) => v.p.slice()));
  faces.forEach((f) => f.v.forEach((v) => (v.p = [v.o[0], v.o[1], 0])));
  paper.origami.setFaces(faces);

  play(
    1.4,
    (k) => {
      const e = ease(k);
      faces.forEach((f, i) =>
        f.v.forEach((v, j) => {
          const t = targets[i][j];
          const lift = Math.sin(Math.PI * k) * 0.025 * Math.sign(t[2]);
          v.p = [v.o[0] + (t[0] - v.o[0]) * e, v.o[1] + (t[1] - v.o[1]) * e, t[2] * e + lift];
        })
      );
      rebuildPaper();
    },
    () => {
      faces.forEach((f, i) => f.v.forEach((v, j) => (v.p = targets[i][j].slice())));
      rebuildPaper();
      sparkleBurst(paper.view.localToWorld(new THREE.Vector3(0, 0.13, 0.01)), 16, { speed: 0.2, size: 0.016 });
      nextStep();
    }
  );
}

// Siguiente paso y si era el último, sigue según la figura
function nextStep() {
  if (stepIndex + 1 < steps.length) return startStep(stepIndex + 1);
  clearGuides();
  if (app.shape === "boat") startMorph(steps.length, totalSteps());
  else if (app.shape === "frog") frogReady();
  else if (app.shape === "butterfly") butterflyReady();
  else finishPlane();
}

// Abre las alas del avión un poco más de 90 grados
function finishPlane() {
  hudSet("Abriendo las alas", "", { done: steps.length, total: steps.length });
  wingFolds.forEach((f) => paper.origami.rebase(f));
  play(
    0.9,
    (k) => {
      wingFolds.forEach((f) => paper.origami.setAngle(f, -f.sgn * Math.PI * 0.55 * ease(k)));
      rebuildPaper();
    },
    () => makeFlyerAndRise()
  );
}