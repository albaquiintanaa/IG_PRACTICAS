// La rana: ojos y saltos. Salta moviendo paper.group por una
// parábola y, si el salto es largo, da una voltereta

import { app } from "../core/app.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";
import { paper } from "../paper/paper.js";
import { FROG_EYES } from "./steps.js";

let heading = 0;
let holder = null;

// Rana terminada: ojos y lista para saltar
export function frogReady() {
  addEyes();
  // primero gira en Y (hacia dónde mira) y luego en X (voltereta)
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(paper.group.quaternion);
  heading = Math.atan2(-f.x, -f.z);
  paper.group.rotation.order = "YXZ";
  paper.group.rotation.set(0, heading, 0);

  sparkleBurst(paper.group.position.clone().add(new THREE.Vector3(0, 0.04, 0)), 40, { speed: 0.5, size: 0.026 });
  setReadyHud();
}

// Lista para saltar
function setReadyHud() {
  app.state = "frogReady";
  hudSet(
    "Rana lista",
    app.vr
      ? "Gatillo en la rana: salta. Mira a la mesa o al suelo y pulsa el gatillo: salta hasta ahí. Botón lateral: cógela"
      : "Toca la rana para que salte, o apunta el aro a la mesa o al suelo y toca",
    null
  );
}

// Pone los dos ojos en la cabeza
function addEyes() {
  const bb = paper.origami.bbox();
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const pupil = new THREE.MeshBasicMaterial({ color: 0x1f4f6b });
  for (const [x, y] of FROG_EYES) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.008, 16, 16), white);
    eye.position.set(x, y, bb.max[2] + 0.006);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0038, 12, 12), pupil);
    dot.position.set(0, 0.002, 0.0055);
    eye.add(dot);
    paper.view.add(eye);
  }
}

// Toque en la rana
export function touchesFrog() {
  return app.raycaster.intersectObjects([paper.front, paper.back], true).length > 0;
}

// Salta hacia delante
export function jumpForward() {
  const dist = 0.25 + Math.random() * 0.2;
  const fwd = new THREE.Vector3(-Math.sin(heading), 0, -Math.cos(heading));
  jumpTo(paper.group.position.clone().addScaledVector(fwd, dist));
}

// Salta hasta un punto
export function jumpTo(point) {
  if (app.state !== "frogReady" && app.state !== "frogHeld") return;
  const g = paper.group;
  const from = g.position.clone();
  const to = point.clone();
  const flat = new THREE.Vector3(to.x - from.x, 0, to.z - from.z);
  let dist = flat.length();
  if (dist > 2.5) {
    if (app.state !== "frogHeld") {
      hudToast("Eso está muy lejos para una rana");
      return;
    }
    flat.setLength(2.5);
    to.set(from.x + flat.x, to.y, from.z + flat.z);
    dist = 2.5;
  }

  app.state = "jumping";
  const fromHeading = heading;
  let toHeading = dist > 0.01 ? Math.atan2(-flat.x, -flat.z) : heading;
  while (toHeading - fromHeading > Math.PI) toHeading -= Math.PI * 2;
  while (toHeading - fromHeading < -Math.PI) toHeading += Math.PI * 2;

  const height = 0.08 + dist * 0.35 + Math.max(0, to.y - from.y);
  const flip = dist > 0.3; // voltereta en saltos largos
  const dur = 0.55 + dist * 0.35;

  // se agacha y gira
  play(
    0.25,
    (k) => {
      heading = fromHeading + (toHeading - fromHeading) * ease(k);
      g.rotation.set(0, heading, 0);
      g.scale.set(1, 1 - 0.25 * Math.sin(Math.PI * k), 1);
    },
    () => {
      sparkleBurst(from.clone().add(new THREE.Vector3(0, 0.01, 0)), 8, { speed: 0.2, size: 0.014 });
      // salta en parábola
      play(
        dur,
        (k) => {
          g.position.lerpVectors(from, to, k);
          g.position.y += 4 * height * k * (1 - k);
          g.rotation.set(flip ? -Math.PI * 2 * ease(k) : -0.4 * Math.sin(Math.PI * k), heading, 0);
          g.scale.set(1, 1, 1 + 0.15 * Math.sin(Math.PI * k));
        },
        () => {
          g.position.copy(to);
          g.rotation.set(0, heading, 0);
          g.scale.set(1, 1, 1);
          sparkleBurst(to.clone().add(new THREE.Vector3(0, 0.01, 0)), 14, { speed: 0.3, size: 0.016 });
          setReadyHud();
        }
      );
    }
  );
}

// Mando cerca de la rana
export function isNearFrog(controller, maxDist = 0.25) {
  const p = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
  return p.distanceTo(paper.group.position) < maxDist;
}

// Botón lateral: la coge con la mano
export function grabFrog(controller) {
  holder = controller;
  app.state = "frogHeld";
  hudSet("Rana en la mano", "Mira a donde quieras que salte y suelta el botón lateral", null);
}

// Al soltar el botón lateral, salta hasta "point"
export function releaseFrog(controller, point) {
  if (app.state !== "frogHeld" || holder !== controller) return;
  holder = null;
  jumpTo(point);
}

// Sigue al mando mientras está en la mano
export function updateFrog(dt) {
  if (app.state !== "frogHeld" || !holder) return;
  holder.updateMatrixWorld(true);
  const target = holder.localToWorld(new THREE.Vector3(0, 0, -0.08));
  paper.group.position.lerp(target, 1 - Math.exp(-14 * dt));
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(holder.getWorldQuaternion(new THREE.Quaternion()));
  if (f.x * f.x + f.z * f.z > 1e-6) heading = Math.atan2(-f.x, -f.z);
  paper.group.rotation.set(0, heading, 0);
}