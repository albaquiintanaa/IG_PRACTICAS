// El avión: se levanta de la mesa, se coge, se lanza, vuela con gravedad,
// sustentación y resistencia, choca con las paredes y aterriza

import { app } from "../core/app.js";
import { UP } from "../core/config.js";
import { paper } from "../paper/paper.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";
import { checkWalls } from "./walls.js";

let flyer = null;
let flyerProxy = null;
const hover = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
const velocity = new THREE.Vector3();
const landQuat = new THREE.Quaternion();
const spinAxis = new THREE.Vector3(1, 0, 0);
let spinSpeed = 0;
let flightTime = 0;
let trailTimer = 0;
let launchCamY = 0;
let holder = null;

// Convierte el papel en avión y lo levanta recto sobre la mesa
export function makeFlyerAndRise() {
  makeFlyer();
  const fromP = flyer.position.clone();
  const fromQ = flyer.quaternion.clone();
  play(
    1.3,
    (k) => {
      const e = ease(k);
      flyer.position.lerpVectors(fromP, hover.pos, e);
      flyer.quaternion.copy(fromQ).slerp(hover.quat, e);
    },
    () => {
      app.state = "ready";
      sparkleBurst(flyer.position.clone(), 40, { speed: 0.5, size: 0.026 });
      hudSet(
        "Avión listo",
        app.vr
          ? "Gatillo en una pared: marcarla. Gatillo o botón lateral en el avión: cogerlo"
          : "Apunta el aro a una pared y toca para marcarla. Toca el avión para cogerlo",
        null
      );
    }
  );
}

// papel doblado a  orientado como un avión (+z morro, +y arriba)
function makeFlyer() {
  const bb = paper.origami.bbox();
  const c = new THREE.Vector3(
    (bb.min[0] + bb.max[0]) / 2,
    (bb.min[1] + bb.max[1]) / 2,
    (bb.min[2] + bb.max[2]) / 2
  );
  const R = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(1, 0, 0)
  );
  const M = R.clone().multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z));

  // el flyer se coloca de forma que, al principio, el papel no se mueva de sitio
  paper.view.updateMatrixWorld(true);
  const W = paper.view.matrixWorld.clone().multiply(M.clone().invert());
  flyer = new THREE.Group();
  W.decompose(flyer.position, flyer.quaternion, new THREE.Vector3());
  app.scene.add(flyer);

  paper.group.remove(paper.view);
  M.decompose(paper.view.position, paper.view.quaternion, paper.view.scale);
  flyer.add(paper.view);

  // esfera invisible un poco más grande que el avión, para que sea fácil tocarlo
  flyerProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 12),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  flyer.add(flyerProxy);

  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(paper.group.quaternion);
  f.y = 0;
  f.normalize();
  hover.pos.copy(paper.group.position).add(new THREE.Vector3(0, 0.15, 0));
  hover.quat.setFromRotationMatrix(basisFromForward(f));
}

// Orientación con +z hacia "forward" y +y hacia arriba
function basisFromForward(f) {
  const x = new THREE.Vector3().crossVectors(UP, f).normalize();
  const y = new THREE.Vector3().crossVectors(f, x).normalize();
  return new THREE.Matrix4().makeBasis(x, y, f.clone().normalize());
}

// Rayo pasa por el avión
export function touchesPlane() {
  return flyerProxy !== null && app.raycaster.intersectObject(flyerProxy, false).length > 0;
}

// Mando está cerca del avión - agarrarlo
export function isNearPlane(controller, maxDist = 0.3) {
  if (!flyer) return false;
  const p = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
  return p.distanceTo(flyer.position) < maxDist;
}

// Coger el avión: con la cámara o con un mando 
export function pickUp(who = app.camera) {
  holder = who;
  app.state = "aim";
  hudSet(
    "A volar",
    who === app.camera
      ? "Apunta con el móvil y toca para lanzarlo"
      : "Gatillo: lanzarlo hacia donde apuntas. O lánzalo con la mano y suelta el botón lateral",
    null
  );
}

// Lanzar hacia donde apunta el móvil o el mando
export function launch() {
  const q = holder.getWorldQuaternion(new THREE.Quaternion());
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  dir.y += 0.1;
  dir.normalize();
  startFlight(dir.multiplyScalar(3.0));
}

// Lanzar con el movimiento de la mano - soltar botón lateral
export function throwPlane(controller) {
  if (app.state !== "aim" || holder !== controller) return;
  const v = controller.userData.velocity.clone();
  if (v.length() < 0.8) return launch();
  v.multiplyScalar(1.3);
  if (v.length() > 5) v.setLength(5);
  if (v.length() < 1.5) v.setLength(1.5);
  startFlight(v);
}

// Empieza el vuelo con la velocidad v
function startFlight(v) {
  velocity.copy(v);
  flightTime = 0;
  launchCamY = new THREE.Vector3().setFromMatrixPosition(app.camera.matrixWorld).y;
  app.state = "flying";
  hudSet("Volando", "", null);
  sparkleBurst(flyer.position.clone(), 18, { speed: 0.4, size: 0.02 });
}

// Suelo: la superficie horizontal más baja vista o 1,3 m por debajo de donde se lanzó
function effectiveFloor() {
  if (isFinite(app.floorY) && app.floorY < launchCamY - 0.8) return app.floorY;
  return launchCamY - 1.3;
}

// Aterriza recto en el suelo, un poco inclinado hacia un lado
function land() {
  app.state = "landed";
  flyer.position.y = effectiveFloor() + 0.03;
  const f = new THREE.Vector3(0, 0, 1).applyQuaternion(flyer.quaternion);
  f.y = 0;
  if (f.lengthSq() < 1e-4) f.set(0, 0, 1);
  f.normalize();
  landQuat
    .setFromRotationMatrix(basisFromForward(f))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.2));
  sparkleBurst(flyer.position.clone(), 16, { speed: 0.3, size: 0.018 });
  hudSet(
    "Aterrizó",
    app.vr
      ? "Gatillo o botón lateral en el avión: recogerlo. Gatillo en una pared: marcarla"
      : "Toca para recogerlo, o apunta a una pared para marcarla",
    null
  );
}

// Choque: se separa un poco de la pared, rebota con poca fuerza y cae girando
function crash(hit) {
  flyer.position.copy(hit.point).addScaledVector(hit.normal, 0.03);
  velocity.reflect(hit.normal).multiplyScalar(0.3);
  hit.wall.flash = 1;
  sparkleBurst(hit.point.clone(), 24, { speed: 0.6, size: 0.024 });
  hudToast("Se chocó con la pared", 2.2);
  app.state = "falling";
  spinAxis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
  spinSpeed = 7;
}

// Se llama cada frame según el estado del avión
export function updateFlyer(dt, t) {
  if (!flyer) return;

  switch (app.state) {
    case "ready":
      return updateHover(t);
    case "aim":
      return updateAim(dt);
    case "flying":
      return updateFlying(dt);
    case "falling":
      return updateFalling(dt);
    case "landed":
      flyer.quaternion.slerp(landQuat, 1 - Math.exp(-10 * dt));
  }
}

// Flota y se balancea suavemente
function updateHover(t) {
  flyer.position.copy(hover.pos).add(new THREE.Vector3(0, Math.sin(t * 1.8) * 0.01, 0));
  flyer.quaternion
    .copy(hover.quat)
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.sin(t * 0.7) * 0.2))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.sin(t * 1.3) * 0.06));
}

// El avión en la mano: delante de la cámara (móvil) o en la punta del mando (gafas)
function updateAim(dt) {
  holder.updateMatrixWorld(true);
  const offset =
    holder === app.camera ? new THREE.Vector3(0.03, -0.08, -0.4) : new THREE.Vector3(0, 0, -0.08);
  const targetPos = holder.localToWorld(offset);
  const q = holder
    .getWorldQuaternion(new THREE.Quaternion())
    .multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.12));
  const k = 1 - Math.exp(-12 * dt);
  flyer.position.lerp(targetPos, k);
  flyer.quaternion.slerp(q, k);
}

// Vuelo: gravedad, sustentación y resistencia del aire
function updateFlying(dt) {
  flightTime += dt;
  const v = velocity;
  const speed = v.length();
  const vhat = v.clone().normalize();

  v.y -= 9.8 * dt;
  const upPerp = UP.clone().addScaledVector(vhat, -vhat.y);
  if (upPerp.lengthSq() > 1e-6) upPerp.normalize();
  const lift = Math.min(0.95 * speed * speed, 9.8 * 1.15);
  v.addScaledVector(upPerp, lift * dt);
  v.addScaledVector(vhat, -0.18 * speed * speed * dt);

  const p0 = flyer.position.clone();
  const p1 = p0.clone().addScaledVector(v, dt);
  const hit = checkWalls(p0, p1);
  if (hit) {
    crash(hit);
    return;
  }
  flyer.position.copy(p1);
  flyer.lookAt(flyer.position.clone().add(v));
  flyer.rotateZ(Math.sin(flightTime * 4) * 0.12);

  // estela de brillos
  trailTimer -= dt;
  if (trailTimer <= 0) {
    trailTimer = 0.035;
    const back = new THREE.Vector3(0, 0, -0.12).applyQuaternion(flyer.quaternion);
    sparkleBurst(flyer.position.clone().add(back), 1, { speed: 0.03, size: 0.014, life: 0.9, gravity: 0.05 });
  }

  if (flyer.position.y < effectiveFloor() + 0.03 || flightTime > 12) land();
}

// Después del choque: cae dando vueltas
function updateFalling(dt) {
  velocity.y -= 9.8 * dt;
  velocity.multiplyScalar(1 - 0.8 * dt);
  const p0 = flyer.position.clone();
  const p1 = p0.clone().addScaledVector(velocity, dt);
  const hit = checkWalls(p0, p1);
  if (hit) {
    flyer.position.copy(hit.point).addScaledVector(hit.normal, 0.03);
    velocity.reflect(hit.normal).multiplyScalar(0.3);
  } else {
    flyer.position.copy(p1);
  }
  flyer.rotateOnAxis(spinAxis, spinSpeed * dt);
  spinSpeed *= 1 - 1.5 * dt;
  if (flyer.position.y < effectiveFloor() + 0.03) land();
}