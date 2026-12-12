// El folio en three.js: convierte las caras de origami.js en mallas

import { app } from "../core/app.js";
import { COLORS } from "../core/config.js";
import { Origami } from "./origami.js";

export const paper = {
  origami: new Origami(),
  group: null,
  view: null,
  front: null,
  back: null,
  edges: null,
  geometry: null,
  frontCanvas: null,
  backCanvas: null,
  frontTex: null,
  backTex: null,
};

// Crea el folio en el punto de la mesa donde está el aro
export function createPaper(position, size) {
  paper.origami = size ? new Origami(size.w, size.h) : new Origami();
  paper.geometry = new THREE.BufferGeometry();
  paper.frontCanvas = makePaperCanvas(true);
  paper.backCanvas = makePaperCanvas(false);
  paper.frontTex = new THREE.CanvasTexture(paper.frontCanvas);
  paper.backTex = new THREE.CanvasTexture(paper.backCanvas);

  // Dos mallas con la misma geometría, cada una pinta una cara con su textura
  paper.front = new THREE.Mesh(
    paper.geometry,
    new THREE.MeshStandardMaterial({
      map: paper.frontTex, side: THREE.FrontSide, roughness: 0.85, flatShading: true,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    })
  );
  paper.back = new THREE.Mesh(
    paper.geometry,
    new THREE.MeshStandardMaterial({
      map: paper.backTex, side: THREE.BackSide, roughness: 0.9, flatShading: true,
      polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    })
  );

  // Bordes de cada capa
  paper.edges = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: COLORS.paperEdge })
  );

  // El papel se crea en el plano XY: lo tumbamos sobre la mesa
  paper.view = new THREE.Group();
  paper.view.add(paper.front, paper.back, paper.edges);
  paper.view.rotation.x = -Math.PI / 2;
  paper.view.position.set(0, 0.01, paper.origami.H / 2);

  paper.group = new THREE.Group();
  paper.group.add(paper.view);
  paper.group.position.copy(position);
  const cam = new THREE.Vector3().setFromMatrixPosition(app.camera.matrixWorld);
  paper.group.lookAt(cam.x, position.y, cam.z);
  app.scene.add(paper.group);
  paper.group.updateMatrixWorld(true);

  rebuildPaper();
}

// Pasa las caras de origami.js a triángulos de three.js
export function rebuildPaper() {
  const pos = [],
    uv = [];
  const o = paper.origami;
  for (const f of o.faces) {
    for (let i = 1; i < f.v.length - 1; i++) {
      for (const w of [f.v[0], f.v[i], f.v[i + 1]]) {
        pos.push(w.p[0], w.p[1], w.p[2]);
        uv.push((w.o[0] + o.HW) / o.W, w.o[1] / o.H);
      }
    }
  }
  const g = paper.geometry;
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.deleteAttribute("normal");
  g.computeVertexNormals();
  g.computeBoundingSphere();

  // bordes de las capas y de los dobleces
  paper.edges.geometry.dispose();
  paper.edges.geometry = new THREE.EdgesGeometry(g, 15);
}

// Folio blanco con textura
function makePaperCanvas(isFront) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * paper.origami.H) / paper.origami.W);
  const ctx = c.getContext("2d");
  ctx.fillStyle = isFront ? "#ffffff" : "#dcf2f7";
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = "rgba(170, 200, 215, 0.07)";
    ctx.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 2);
  }
  ctx.strokeStyle = "rgba(150, 190, 210, 0.6)";
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  return c;
}

// Los pliegues se pintan en la textura, así siguen al papel en los demás dobleces
export function drawCreases(creases) {
  const P = paper.origami;
  const toCanvas = (o, c) => [((o[0] + P.HW) / P.W) * c.width, (1 - o[1] / P.H) * c.height];
  for (const canvas of [paper.frontCanvas, paper.backCanvas]) {
    const ctx = canvas.getContext("2d");
    ctx.strokeStyle = "rgba(70, 140, 175, 0.75)";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const [a, b] of creases) {
      const p = toCanvas(a, canvas),
        q = toCanvas(b, canvas);
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(q[0], q[1]);
      ctx.stroke();
    }
  }
  paper.frontTex.needsUpdate = true;
  paper.backTex.needsUpdate = true;
}