// Paredes y choques. 
// Opción A: se marcan con el aro (hit-test).
// Opción B: en las Quest se detectan solas con "plane-detection" de WebXR

import { app } from "../core/app.js";
import { MAX_WALLS, WALL_HALF } from "../core/config.js";
import { hudToast } from "../core/hud.js";
import { sparkleBurst, sparklePath } from "../core/sparkles.js";

let walls = [];
const textures = {};
const detectedPlanes = new Map();

// Opción A: marca una pared donde está el aro
export function addWallFromTarget() {
  const manual = walls.filter((w) => !w.auto).length;
  if (manual >= MAX_WALLS) {
    hudToast("Ya hay muchas paredes marcadas");
    return;
  }
  const matrix = app.target.matrix.clone();
  addWall(matrix, WALL_HALF, WALL_HALF, false);
  sparkleBurst(new THREE.Vector3().setFromMatrixPosition(matrix), 20, { speed: 0.35, size: 0.02 });
  hudToast(`Pared marcada (${manual + 1})`);
}

// Crea una pared en el plano XZ de "matrix"
function addWall(matrix, hx, hz, auto) {
  const key = auto ? "auto" : "manual";
  if (!textures[key]) textures[key] = makeWallTexture(auto ? "74, 163, 232" : "64, 208, 200");

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(hx * 2, hz * 2).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: textures[key],
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(matrix);
  app.scene.add(mesh);

  const wall = {
    mesh,
    matrix: matrix.clone(),
    inv: matrix.clone().invert(),
    hx,
    hz,
    auto,
    base: auto ? 0.2 : 0.4, 
    born: app.clock.elapsedTime,
    flash: 0,
  };
  walls.push(wall);
  return wall;
}

// Mueve una pared detectada
function setWallMatrix(wall, matrix) {
  wall.matrix.copy(matrix);
  wall.inv.copy(matrix).invert();
  wall.mesh.matrix.copy(matrix);
}

// Quita una pared de la escena
function removeWall(wall) {
  app.scene.remove(wall.mesh);
  wall.mesh.geometry.dispose();
  wall.mesh.material.dispose();
  walls = walls.filter((w) => w !== wall);
}

// Opción B: planos detectados por las gafas 
export function updateDetectedPlanes(frame, space) {
  if (!space || !frame.detectedPlanes) return; 
  const camY = new THREE.Vector3().setFromMatrixPosition(app.camera.matrixWorld).y;

  frame.detectedPlanes.forEach((plane) => {
    const pose = frame.getPose(plane.planeSpace, space);
    if (!pose) return;
    const m = new THREE.Matrix4().fromArray(pose.transform.matrix);

    // horizontal y bastante por debajo de la cabeza: suelo
    if (plane.orientation === "horizontal") {
      const y = pose.transform.position.y;
      if (y < camY - 0.3) app.floorY = Math.min(app.floorY, y);
      return;
    }

    // pared: solo se rehace si el plano ha cambiado
    let rec = detectedPlanes.get(plane);
    if (!rec || rec.t !== plane.lastChangedTime) {
      if (rec) removeWall(rec.wall);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const p of plane.polygon) {
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
      const offset = new THREE.Matrix4().makeTranslation((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const hx = Math.max((x1 - x0) / 2, 0.05);
      const hz = Math.max((z1 - z0) / 2, 0.05);
      rec = { t: plane.lastChangedTime, offset, wall: addWall(m.clone().multiply(offset), hx, hz, true) };
      detectedPlanes.set(plane, rec);
    } else {
      setWallMatrix(rec.wall, m.multiply(rec.offset));
    }
  });
}

// Choque del tramo p0 -> p1
export function checkWalls(p0, p1) {
  let best = null;
  for (const w of walls) {
    const a = p0.clone().applyMatrix4(w.inv);
    const b = p1.clone().applyMatrix4(w.inv);
    if (a.y > 0 === b.y > 0) continue;
    const t = a.y / (a.y - b.y);
    const local = a.clone().lerp(b, t);
    if (Math.abs(local.x) > w.hx || Math.abs(local.z) > w.hz) continue;
    if (!best || t < best.t) {
      const normal = new THREE.Vector3().setFromMatrixColumn(w.matrix, 1).normalize();
      if (a.y < 0) normal.negate(); // normal hacia el lado de donde viene el avión
      best = { t, wall: w, point: p0.clone().lerp(p1, t), normal };
    }
  }
  return best;
}

// Las paredes aparecen poco a poco y destellan al chocar
export function updateWalls(dt) {
  for (const w of walls) {
    const appear = Math.min((app.clock.elapsedTime - w.born) / 0.6, 1);
    w.flash = Math.max(0, w.flash - dt * 1.8);
    w.mesh.material.opacity = w.base * appear + w.flash * 0.5;
  }
}

// Textura de la pared
function makeWallTexture(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  ctx.fillStyle = `rgba(${rgb}, 0.55)`;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  for (let y = 16; y < 256; y += 32)
    for (let x = (y / 32) % 2 ? 32 : 16; x < 256; x += 32) {
      sparklePath(ctx, x, y, 5);
      ctx.fill();
    }
  ctx.globalCompositeOperation = "destination-in";
  const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}