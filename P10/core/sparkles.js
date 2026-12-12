// Brillos: sprites con estrellitas

import { app } from "./app.js";
import { SPARKLE_COLORS } from "./config.js";

const pool = [];
let next = 0;

// Dibuja una estrellita de 4 puntas
export function sparklePath(ctx, x, y, r) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.closePath();
}

// 120 brillos una vez y se reutilizan
export function initSparkles() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.35, "rgba(255,255,255,0.25)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#ffffff";
  sparklePath(ctx, 32, 32, 26);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);

  for (let i = 0; i < 120; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    s.visible = false;
    s.userData = { vel: new THREE.Vector3(), age: 0, life: 1, size: 0.02, g: 0.3 };
    app.scene.add(s);
    pool.push(s);
  }
}

// Lanza "count" brillos desde un punto
export function sparkleBurst(pos, count, { speed = 0.3, size = 0.02, life = 1.1, gravity = 0.35 } = {}) {
  for (let i = 0; i < count; i++) {
    const s = pool[next];
    next = (next + 1) % pool.length;
    const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize();
    s.position.copy(pos);
    s.userData.age = 0;
    s.userData.life = life * (0.7 + Math.random() * 0.6);
    s.userData.size = size * (0.6 + Math.random() * 0.8);
    s.userData.g = gravity;
    s.userData.vel.copy(d).multiplyScalar(speed * (0.4 + Math.random() * 0.8));
    s.material.color.setHex(SPARKLE_COLORS[(Math.random() * SPARKLE_COLORS.length) | 0]);
    s.material.rotation = Math.random() * Math.PI;
    s.visible = true;
  }
}

// Mueve, gira y apaga los brillos en cada frame
export function updateSparkles(dt) {
  for (const s of pool) {
    if (!s.visible) continue;
    const u = s.userData;
    u.age += dt;
    if (u.age >= u.life) {
      s.visible = false;
      continue;
    }
    u.vel.y -= u.g * dt;
    u.vel.multiplyScalar(1 - 2 * dt);
    s.position.addScaledVector(u.vel, dt);
    const k = u.age / u.life;
    s.material.opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85;
    s.material.rotation += dt * 2;
    const sc = u.size * (1 + 0.25 * Math.sin(u.age * 12));
    s.scale.set(sc, sc, 1);
  }
}