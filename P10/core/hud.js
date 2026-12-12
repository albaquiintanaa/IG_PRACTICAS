// Cartel de instrucciones: texto en un canvas puesto en un sprite

import { app } from "./app.js";
import { HUD_COLORS } from "./config.js";

const hud = { box: null, canvas: null, tex: null, sprite: null, title: "", hint: "", progress: null, toast: null, toastUntil: 0 };

// Crea el cartel
export function initHud() {
  hud.canvas = document.createElement("canvas");
  hud.canvas.width = 1024;
  hud.canvas.height = 360;
  hud.tex = new THREE.CanvasTexture(hud.canvas);
  hud.sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: hud.tex, transparent: true, depthTest: false, depthWrite: false })
  );
  hud.sprite.renderOrder = 999; // por encima de todo
  hud.sprite.frustumCulled = false;
  app.camera.add(hud.sprite);
}

// Cambia el título, la ayuda y los puntitos de progreso
export function hudSet(title, hint, progress) {
  hud.title = title;
  hud.hint = hint;
  hud.progress = progress;
  hud.toast = null;
  draw();
}

// Aviso corto en lugar de la ayuda
export function hudToast(text, secs = 1.8) {
  hud.toast = text;
  hud.toastUntil = performance.now() + secs * 1000;
  draw();
}

// Dibuja el cartel en el canvas
function draw() {
  const ctx = hud.canvas.getContext("2d");
  const W = hud.canvas.width,
    H = hud.canvas.height;
  ctx.clearRect(0, 0, W, H);

  // fondo redondeado
  const r = 60, x = 12, y = 12, w = W - 24, h = H - 24;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = hud.toast ? HUD_COLORS.borderToast : HUD_COLORS.border;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = HUD_COLORS.title;
  ctx.font = "bold 60px sans-serif";
  ctx.fillText(hud.title, W / 2, 85);

  const hint = hud.toast || hud.hint;
  ctx.fillStyle = hud.toast ? HUD_COLORS.toast : HUD_COLORS.hint;
  ctx.font = "40px sans-serif";
  wrapText(ctx, hint, W - 120)
    .slice(0, 2)
    .forEach((l, i) => ctx.fillText(l, W / 2, 168 + i * 50));

  // puntitos de progreso
  const p = hud.progress;
  if (p) {
    const gap = 40,
      sx = W / 2 - ((p.total - 1) * gap) / 2;
    for (let i = 0; i < p.total; i++) {
      ctx.beginPath();
      ctx.arc(sx + i * gap, 300, i < p.done ? 11 : 9, 0, Math.PI * 2);
      ctx.fillStyle = i < p.done ? HUD_COLORS.dotDone : i === p.done ? HUD_COLORS.dotCurrent : HUD_COLORS.dotPending;
      ctx.fill();
    }
  }
  hud.tex.needsUpdate = true;
}

// Quita los avisos y coloca el cartel en cada frame
export function hudUpdate() {
  if (hud.toast && performance.now() > hud.toastUntil) {
    hud.toast = null;
    draw();
  }
  const renderer = app.renderer;
  const xrCams = renderer.xr.isPresenting ? renderer.xr.getCamera(app.camera).cameras : null;

  // gafas: fijo a 1 m delante
  if (xrCams && xrCams.length === 2) {
    const width = 0.55;
    const height = (width * hud.canvas.height) / hud.canvas.width;
    hud.sprite.scale.set(width, height, 1);
    hud.sprite.position.set(0, 0.40, -1);
    hud.box = { x: 0, y: 0.40, z: -1, w: width, h: height, btn: 0.07 };
    return;
  }

  // móvil: según el tamaño de la pantalla
  const cam = xrCams && xrCams.length ? xrCams[0] : app.camera;
  const e = cam.projectionMatrix.elements;
  const d = 0.35;
  const halfH = d / e[5];
  const halfW = Math.min(d / e[0], halfH * (window.innerWidth / window.innerHeight));
  const width = Math.min(halfW * 2 * 0.92, 0.24);
  const height = (width * hud.canvas.height) / hud.canvas.width;
  const btn = width * 0.16; 
  const y = halfH * 0.92 - btn - btn * 0.25 - height / 2;
  hud.sprite.scale.set(width, height, 1);
  hud.sprite.position.set(0, y, -d);
  hud.box = { x: 0, y, z: -d, w: width, h: height, btn };
}

// Posición y tamaño del cartel
export function getHudBox() {
  return hud.box;
}

// Parte el texto en líneas que quepan
function wrapText(ctx, text, maxW) {
  const words = (text || "").split(" ");
  const lines = [];
  let cur = "";
  for (const word of words) {
    const test = cur ? cur + " " + word : word;
    if (ctx.measureText(test).width > maxW && cur) {
      lines.push(cur);
      cur = word;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}