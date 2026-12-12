// La mariposa: abre las alas, aletea y vuela.
// Las alas son dos pliegues que se mueven sin parar

import { app } from "../core/app.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";
import { paper, rebuildPaper } from "../paper/paper.js";
import { WINGS } from "./steps.js";

let wings = [];
let flapSpeed = 2;
let heading = 0;
let flapPhase = 0;
let holder = null;

// Mariposa terminada: abre las alas
export function butterflyReady() {
  wings = [paper.origami.prepareFold(WINGS.right), paper.origami.prepareFold(WINGS.left)];
  // la cabeza es el lado +z del grupo
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(paper.group.quaternion);
  heading = Math.atan2(-f.x, -f.z);
  paper.group.rotation.order = "YXZ";
  setPose(0);

  hudSet("Abriendo las alas", "", null);
  app.state = "bfOpening";
  play(
    0.9,
    (k) => setWings(0.2 * ease(k)),
    () => {
      sparkleBurst(paper.group.position.clone().add(new THREE.Vector3(0, 0.04, 0)), 40, { speed: 0.5, size: 0.026 });
      setReadyHud();
    }
  );
}

// Lista para volar
function setReadyHud() {
  app.state = "bfReady";
  flapSpeed = 0.6;
  hudSet(
    "Mariposa lista",
    app.vr
      ? "Gatillo en la mariposa: da una vuelta. Mira a la mesa o al suelo y pulsa el gatillo: vuela hasta ahí. Botón lateral: cógela"
      : "Tócala para que dé una vuelta, o toca la mesa o el suelo para que vuele hasta ahí",
    null
  );
}

// Abre las alas (a = 0: plana)
function setWings(a) {
  for (const w of wings) paper.origami.setAngle(w, w.angle * a);
  rebuildPaper();
}

// Toque en la mariposa
export function touchesButterfly() {
  return app.raycaster.intersectObjects([paper.front, paper.back], false).length > 0;
}

// Vuela hasta un punto
export function flyTo(point) {
  if (app.state !== "bfReady" && app.state !== "bfHeld") return;
  const from = paper.group.position.clone();
  const to = point.clone();
  let dist = from.distanceTo(to);
  if (dist > 3) {
    if (app.state !== "bfHeld") {
      hudToast("Eso está muy lejos");
      return;
    }
    to.copy(from).add(to.clone().sub(from).setLength(3));
    dist = 3;
  }
  const flat = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
  const side = new THREE.Vector3(-flat.z, 0, flat.x).normalize();
  const up = 0.2 + dist * 0.3;
  // sube, hace eses y baja
  fly(1.2 + dist * 0.9, (k) =>
    from
      .clone()
      .lerp(to, ease(k))
      .add(new THREE.Vector3(0, up * Math.sin(Math.PI * k), 0))
      .addScaledVector(side, 0.05 * Math.sin(Math.PI * 4 * k) * Math.sin(Math.PI * k))
  );
}

// Da una vuelta y vuelve a su sitio
export function flyLoop() {
  if (app.state !== "bfReady") return;
  const start = paper.group.position.clone();
  const fwd = new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const r = 0.25;
  fly(3.2, (k) => {
    const a = Math.PI * 2 * k;
    return start
      .clone()
      .addScaledVector(fwd, r * Math.sin(a))
      .addScaledVector(right, r * (1 - Math.cos(a)))
      .add(new THREE.Vector3(0, 0.3 * Math.sin(Math.PI * k), 0));
  });
}

// Sigue el camino path(k) mirando hacia donde va
function fly(dur, path) {
  app.state = "bfFlying";
  flapSpeed = 4;
  hudSet("Volando", "", null);
  sparkleBurst(paper.group.position.clone(), 10, { speed: 0.25, size: 0.016 });
  let trail = 0;
  play(
    dur,
    (k) => {
      const p = path(k);
      const ahead = path(Math.min(k + 0.02, 1));
      const d = new THREE.Vector3(ahead.x - p.x, 0, ahead.z - p.z);
      if (d.lengthSq() > 1e-8) heading = Math.atan2(-d.x, -d.z);
      paper.group.position.copy(p);
      setPose(0.25 * Math.sin(Math.PI * k));
      trail += 1;
      if (trail % 4 === 0) sparkleBurst(p.clone(), 1, { speed: 0.03, size: 0.012, life: 0.8, gravity: 0.05 });
    },
    () => {
      setPose(0);
      sparkleBurst(paper.group.position.clone(), 12, { speed: 0.25, size: 0.016 });
      setReadyHud();
    }
  );
}

// Aleteo: despacio sentada, rápido volando
export function updateButterfly(dt) {
  if (app.state !== "bfReady" && app.state !== "bfFlying" && app.state !== "bfHeld") return;
  if (app.state === "bfHeld") followHolder(dt);
  flapPhase += dt * flapSpeed * Math.PI * 2;
  const amp = app.state === "bfReady" ? 0.06 : 0.22;
  setWings(0.22 + amp * Math.sin(flapPhase));
}

// Cercanía mando/mariposa
export function isNearButterfly(controller, maxDist = 0.25) {
  const p = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
  return p.distanceTo(paper.group.position) < maxDist;
}

// Botón lateral: la coge con la mano
export function grabButterfly(controller) {
  holder = controller;
  app.state = "bfHeld";
  flapSpeed = 4;
  hudSet("Mariposa en la mano", "Mira a donde quieras que vuele y suelta el botón lateral", null);
}

// Al soltar el botón lateral, vuela hasta "point"
export function releaseButterfly(controller, point) {
  if (app.state !== "bfHeld" || holder !== controller) return;
  holder = null;
  flyTo(point);
}

// Sigue al mando mientras está en la mano
function followHolder(dt) {
  holder.updateMatrixWorld(true);
  const target = holder.localToWorld(new THREE.Vector3(0, 0, -0.08));
  paper.group.position.lerp(target, 1 - Math.exp(-14 * dt));
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(holder.getWorldQuaternion(new THREE.Quaternion()));
  if (f.x * f.x + f.z * f.z > 1e-6) heading = Math.atan2(-f.x, -f.z);
  setPose(0);
}

// Orienta la mariposa (cabeza es +z)
function setPose(lean) {
  paper.group.rotation.set(lean, heading + Math.PI, 0);
}