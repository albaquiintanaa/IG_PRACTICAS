// Menú principal y botón de la casa dentro de la AR

import { app } from "./app.js";
import { getHudBox } from "./hud.js";

let menuButton = null;

// menú: avisos, tarjetas, carrusel y volver al salir de la AR
export function initMenu() {
  const status = document.getElementById("menu-status");

  if (!navigator.xr) {
    status.textContent = "Este navegador no tiene WebXR. Ábrelo en un móvil con AR, en las gafas o con el emulador.";
  } else {
    navigator.xr.isSessionSupported("immersive-ar").then((ok) => {
      if (!ok) status.textContent = "Este dispositivo no tiene AR. Ábrelo en un móvil con AR, en las gafas o con el emulador.";
    });
  }

  document.querySelectorAll(".shape-card").forEach((card) => {
    card.addEventListener("click", () => {
      if (card.disabled) return;
      app.shape = card.dataset.shape;
      app.arButton.click();
    });
  });

  initCarousel();

  // al salir de la AR se recarga la página
  app.renderer.xr.addEventListener("sessionend", () => location.reload());

  app.renderer.xr.addEventListener("sessionstart", () => {
    document.getElementById("menu").style.display = "none";
  });
}

// Carrusel de figuras: flechas y puntitos
function initCarousel() {
  const track = document.getElementById("car-track");
  const cards = [...track.querySelectorAll(".shape-card")];
  const dotsBox = document.getElementById("car-dots");
  const dots = cards.map((_, i) => {
    const d = document.createElement("i");
    d.addEventListener("click", () => goTo(i));
    dotsBox.appendChild(d);
    return d;
  });

  const current = () => {
    const mid = track.scrollLeft + track.clientWidth / 2;
    let best = 0;
    cards.forEach((c, i) => {
      const cMid = c.offsetLeft + c.offsetWidth / 2;
      const bMid = cards[best].offsetLeft + cards[best].offsetWidth / 2;
      if (Math.abs(cMid - mid) < Math.abs(bMid - mid)) best = i;
    });
    return best;
  };
  const goTo = (i) => {
    const c = cards[Math.max(0, Math.min(cards.length - 1, i))];
    track.scrollLeft = c.offsetLeft + c.offsetWidth / 2 - track.clientWidth / 2;
  };
  const update = () => dots.forEach((d, i) => d.classList.toggle("on", i === current()));

  document.getElementById("car-prev").addEventListener("click", () => goTo(current() - 1));
  document.getElementById("car-next").addEventListener("click", () => goTo(current() + 1));
  track.addEventListener("scroll", update);
  update();
}

// botón de la casa
export function initMenuButton() {
  const S = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = S;
  const ctx = canvas.getContext("2d");

  const g = ctx.createLinearGradient(0, 0, S, S);
  g.addColorStop(0, "#40d0c8");
  g.addColorStop(1, "#4aa3e8");
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S / 2 - 8, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(S * 0.5, S * 0.24);
  ctx.lineTo(S * 0.78, S * 0.5);
  ctx.lineTo(S * 0.22, S * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(S * 0.31, S * 0.47, S * 0.38, S * 0.3);
  ctx.fillStyle = "#4aa3e8";
  ctx.fillRect(S * 0.45, S * 0.6, S * 0.1, S * 0.17);

  // malla para poder tocarla con el rayo
  menuButton = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(canvas),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  menuButton.renderOrder = 1000;
  menuButton.frustumCulled = false;
  app.camera.add(menuButton);
}

// Toque en la casa
export function hitsMenuButton() {
  return menuButton !== null && app.raycaster.intersectObject(menuButton, false).length > 0;
}

// Vuelve al menú cerrando la AR
export function goToMenu() {
  const session = app.renderer.xr.getSession();
  if (session) session.end();
}

// casa encima del cartel, en la esquina izquierda
export function updateMenuButton() {
  if (!menuButton) return;
  const box = getHudBox();
  if (!box) return;
  const size = box.btn;
  menuButton.scale.set(size, size, 1);
  menuButton.position.set(
    box.x - box.w / 2 + size / 2 + box.w * 0.03,
    box.y + box.h / 2 + size / 2 + size * 0.2,
    box.z
  );
}