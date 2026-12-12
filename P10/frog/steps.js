// Pasos de la rana: el cuadrado de arriba se aplasta en un triángulo (cabeza) 
// y el resto son pliegues normales

import { waterbombFaces } from "../paper/collapse.js";

export const FROG_SIZE = { w: 0.105, h: 0.21 };

const W = FROG_SIZE.w;
const L = FROG_SIZE.h;
const hw = W / 2;
const Y0 = L - W;
const YC = L - W / 2;

// Para doblar solo el cuerpo, las solapas de la cabeza o la tira de abajo
const body = (o) => o[1] < Y0;
const frontFlaps = (o) => o[1] > YC && o[1] < YC + Math.abs(o[0]);
const lowerFlap = (o) => o[1] < Y0 / 2;

export const FROG_STEPS = [
  {
    a: [-hw, L], b: [hw, Y0], m: [hw * 0.6, L - 0.005],
    type: "valley", unfold: true,
    title: "Marca una diagonal",
    hint: "Toca la esquina que brilla: se dobla y se vuelve a abrir",
  },
  {
    a: [hw, L], b: [-hw, Y0], m: [-hw * 0.6, L - 0.005],
    type: "valley", unfold: true,
    title: "Marca la otra diagonal",
    hint: "Toca la otra esquina",
  },
  {
    a: [-hw, YC], b: [hw, YC], m: [0, L - 0.005],
    type: "mountain", unfold: true,
    title: "Marca la línea del medio",
    hint: "Toca la parte de arriba: se dobla hacia atrás y se abre",
  },
  {
    collapse: true,
    faces: collapsedFaces,
    area: isCollapseArea,
    title: "Junta los lados hacia dentro",
    hint: "Toca el cuadrado de arriba: se pliega en un triángulo",
  },
  {
    a: [0, Y0], b: [hw / 2, Y0 + hw / 2], m: [hw * 0.8, Y0 + 0.004], only: frontFlaps,
    type: "valley",
    extra: [{ a: [0, Y0], b: [-hw / 2, Y0 + hw / 2], m: [-hw * 0.8, Y0 + 0.004], only: frontFlaps, type: "valley" }],
    title: "Patas de delante",
    hint: "Toca una de las puntas de abajo del triángulo",
  },
  {
    a: [hw / 2, 0], b: [hw / 2, Y0], m: [hw * 0.75, Y0 / 2], only: body,
    type: "valley",
    extra: [{ a: [-hw / 2, 0], b: [-hw / 2, Y0], m: [-hw * 0.75, Y0 / 2], only: body, type: "valley" }],
    title: "Lados hacia el centro",
    hint: "Toca uno de los lados del cuerpo",
  },
  {
    a: [-hw, Y0 / 2], b: [hw, Y0 / 2], m: [0, Y0 / 4], only: body,
    type: "valley",
    title: "Sube la parte de abajo",
    hint: "Toca la parte de abajo del cuerpo",
  },
  {
    a: [0, Y0 / 2], b: [hw / 2, Y0], m: [hw / 8, Y0 - 0.006], only: (o) => lowerFlap(o) && o[0] > 0,
    type: "valley",
    extra: [
      { a: [0, Y0 / 2], b: [-hw / 2, Y0], m: [-hw / 8, Y0 - 0.006], only: (o) => lowerFlap(o) && o[0] < 0, type: "valley" },
    ],
    title: "Patas de atrás",
    hint: "Toca la parte que has subido: se abre hacia fuera",
  },
];

// Zona que hay que tocar al aplastar
export function isCollapseArea(x, y) {
  return y > Y0;
}

// Caras del papel después de aplastar la cabeza
export function collapsedFaces() {
  return waterbombFaces(W, Y0, true);
}

// Posición de los ojos
export const FROG_EYES = [
  [-0.012, YC - 0.014],
  [0.012, YC - 0.014],
];