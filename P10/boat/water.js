// El barco en el agua: poner el agua, flotar y navegar.
// Se mueve y se gira paper.group 

import { app } from "../core/app.js";
import { paper } from "../paper/paper.js";
import { hudSet, hudToast } from "../core/hud.js";
import { sparkleBurst } from "../core/sparkles.js";
import { play, ease } from "../core/animations.js";

const AREA_RADIUS = 1.5;
const GLOW_RADIUS = 0.2;
const SPEED = 0.25;
const KEEL_HEIGHT = 0.054;
const SINK = 0.012; 

let pond = null;
const ripples = [];
let boatTarget = null;
let heading = 0; 
let wakeTimer = 0;

// Barco terminado: espera a que se ponga el agua
export function boatReady() {
  app.state = "boatReady";
  const f = new THREE.Vector3(-1, 0, 0).applyQuaternion(paper.group.quaternion);
  heading = Math.atan2(f.z, -f.x);
  sparkleBurst(paper.group.position.clone().add(new THREE.Vector3(0, 0.05, 0)), 40, { speed: 0.5, size: 0.026 });
  hudSet(
    "Barco listo",
    app.vr
      ? "Apunta al suelo o a una mesa y pulsa el gatillo para poner el agua"
      : "Apunta el aro al suelo o a una mesa y toca para poner el agua",
    null
  );
}

// Crea el agua en "pos" y el barco salta dentro
export function placePond(pos) {
  if (pond) return;
  const group = new THREE.Group();
  group.position.copy(pos);
  app.scene.add(group);

  // plano invisible para saber dónde se toca
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(AREA_RADIUS, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  group.add(water);

  // mancha de agua que acompaña al barco
  const tex = makeWaterTexture();
  tex.center.set(0.5, 0.5);
  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(GLOW_RADIUS, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })
  );
  glow.position.set(pos.x, pos.y + 0.003, pos.z);
  app.scene.add(glow);

  pond = { group, water, glow, tex, y: pos.y, idle: 0 };
  app.state = "jumping";

  // salta en arco hasta el agua
  const from = paper.group.position.clone();
  const to = pos.clone().add(new THREE.Vector3(0, SINK - KEEL_HEIGHT, 0));
  play(
    1.2,
    (k) => {
      const e = ease(k);
      paper.group.position.lerpVectors(from, to, e);
      paper.group.position.y += Math.sin(Math.PI * k) * 0.2;
    },
    () => {
      sparkleBurst(pos.clone().add(new THREE.Vector3(0, 0.02, 0)), 30, { speed: 0.5, size: 0.022 });
      addRipple(pos, 0.18);
      addRipple(pos, 0.12);
      app.state = "sailing";
      hudSet(
        "A navegar",
        app.vr
          ? "Apunta al suelo o a la mesa y pulsa el gatillo, o mueve el barco con el joystick"
          : "Toca el suelo o la mesa cerca del barco para que navegue hasta ahí",
        null
      );
    }
  );
}

// Toque: el barco navega hasta ese punto
export function tapWater() {
  const hits = app.raycaster.intersectObject(pond.water, false);
  if (!hits.length) {
    hudToast("Toca el suelo o la mesa cerca del barco");
    return;
  }
  setTarget(hits[0].point);
  addRipple(hits[0].point, 0.12);
  sparkleBurst(hits[0].point.clone(), 10, { speed: 0.2, size: 0.016 });
}

// Joystick: mueve el barco según hacia dónde miras
export function steerBoat(x, y) {
  if (app.state !== "sailing") return;
  const q = app.camera.getWorldQuaternion(new THREE.Quaternion());
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
  fwd.y = 0;
  fwd.normalize();
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const dir = right.multiplyScalar(x).addScaledVector(fwd, -y);
  setTarget(paper.group.position.clone().addScaledVector(dir, 0.15));
}

// Guarda el destino sin salirse de la zona
function setTarget(point) {
  const c = pond.group.position;
  const d = new THREE.Vector3(point.x - c.x, 0, point.z - c.z);
  const maxR = AREA_RADIUS - 0.1;
  if (d.length() > maxR) d.setLength(maxR);
  boatTarget = new THREE.Vector3(c.x + d.x, 0, c.z + d.z);
}

// Mueve el agua, las olas y el barco en cada frame
export function updateBoat(dt, t) {
  if (!pond) return;

  const g0 = paper.group.position;
  pond.glow.position.set(g0.x, pond.y + 0.003, g0.z);
  pond.tex.rotation += dt * 0.15;
  pond.glow.material.opacity = Math.min(1, pond.glow.material.opacity + dt);
  updateRipples(dt);

  // olitas cada poco tiempo
  pond.idle -= dt;
  if (pond.idle <= 0 && app.state === "sailing") {
    pond.idle = 1.3;
    addRipple(new THREE.Vector3(g0.x, pond.y, g0.z), 0.16);
  }

  if (app.state !== "sailing") return;
  const g = paper.group;

  let moving = false;
  if (boatTarget) {
    const to = new THREE.Vector3(boatTarget.x - g.position.x, 0, boatTarget.z - g.position.z);
    const dist = to.length();
    if (dist > 0.02) {
      moving = true;
      // gira poco a poco hacia el destino
      const want = Math.atan2(to.z, -to.x);
      let diff = want - heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      heading += diff * Math.min(1, dt * 3);
      // más despacio al llegar o girando
      const speed = SPEED * Math.min(1, dist / 0.1) * Math.max(0.2, Math.cos(diff));
      const fwd = new THREE.Vector3(-Math.cos(heading), 0, Math.sin(heading));
      g.position.addScaledVector(fwd, speed * dt);
    } else {
      boatTarget = null;
    }
  }

  // estela
  wakeTimer -= dt;
  if (moving && wakeTimer <= 0) {
    wakeTimer = 0.3;
    const back = new THREE.Vector3(Math.cos(heading), 0, -Math.sin(heading)).multiplyScalar(0.14);
    addRipple(g.position.clone().add(back), 0.08);
  }

  // flota y se balancea
  g.position.y = pond.y + SINK - KEEL_HEIGHT + Math.sin(t * 2.0) * 0.003;
  g.rotation.set(Math.sin(t * 1.7) * 0.04, heading, Math.sin(t * 1.3) * 0.06);
}

// Crea una ola en un punto
function addRipple(point, maxScale) {
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 64).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xbfefff, transparent: true, opacity: 0.6, depthWrite: false })
  );
  mesh.position.set(point.x, pond.y + 0.004, point.z);
  mesh.scale.setScalar(0.01);
  app.scene.add(mesh);
  ripples.push({ mesh, age: 0, life: 1.6, maxScale });
}

// Las olas crecen y desaparecen
function updateRipples(dt) {
  for (const r of ripples.slice()) {
    r.age += dt;
    const k = r.age / r.life;
    if (k >= 1) {
      app.scene.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mesh.material.dispose();
      ripples.splice(ripples.indexOf(r), 1);
      continue;
    }
    r.mesh.scale.setScalar(0.03 + r.maxScale * ease(k));
    r.mesh.material.opacity = 0.6 * (1 - k);
  }
}

// Textura del agua
function makeWaterTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");

  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, "rgba(127, 227, 240, 0.45)");
  g.addColorStop(0.6, "rgba(64, 190, 220, 0.25)");
  g.addColorStop(1, "rgba(64, 190, 220, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 14; i++) {
    const x = 60 + Math.random() * 136,
      y = 60 + Math.random() * 136,
      w = 14 + Math.random() * 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
    ctx.stroke();
  }
  // borde difuminado
  ctx.globalCompositeOperation = "destination-in";
  const fade = ctx.createRadialGradient(128, 128, 40, 128, 128, 128);
  fade.addColorStop(0, "rgba(0,0,0,1)");
  fade.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}