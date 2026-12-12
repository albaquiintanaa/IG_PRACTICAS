// Pasos de la mariposa: papel de 15 x 15 cm que se aplasta en un
// triángulo (como la rana) y al final sus dos mitades son las alas

import { waterbombFaces } from "../paper/collapse.js";

export const BUTTERFLY_SIZE = { w: 0.15, h: 0.15 };

const S = BUTTERFLY_SIZE.w;
const hw = S / 2;
const YC = S / 2;
const YL = S / 4 - 0.012;

// Para doblar solo las solapas de delante o el triángulo de detrás
const frontFlaps = (o) => o[1] > YC && o[1] < YC + Math.abs(o[0]);
const backTriangle = (o) => o[1] > YC + Math.abs(o[0]);

export const BUTTERFLY_STEPS = [
  {
    a: [-hw, S], b: [hw, 0], m: [hw * 0.6, S - 0.005],
    type: "valley", unfold: true,
    title: "Marca una diagonal",
    hint: "Toca la esquina que brilla: se dobla y se vuelve a abrir",
  },
  {
    a: [hw, S], b: [-hw, 0], m: [-hw * 0.6, S - 0.005],
    type: "valley", unfold: true,
    title: "Marca la otra diagonal",
    hint: "Toca la otra esquina",
  },
  {
    a: [-hw, YC], b: [hw, YC], m: [0, S - 0.005],
    type: "mountain", unfold: true,
    title: "Marca la línea del medio",
    hint: "Toca la mitad de arriba: se dobla hacia atrás y se abre",
  },
  {
    collapse: true,
    faces: collapsedFaces,
    area: () => true,
    title: "Junta los lados hacia dentro",
    hint: "Toca el papel: se pliega en un triángulo",
  },
  {
    a: [0, 0], b: [hw / 2, hw / 2], m: [hw * 0.8, 0.004], only: frontFlaps,
    type: "valley",
    extra: [{ a: [0, 0], b: [-hw / 2, hw / 2], m: [-hw * 0.8, 0.004], only: frontFlaps, type: "valley" }],
    title: "Sube las puntas de delante",
    hint: "Toca una de las puntas de abajo",
  },
  {
    a: [-hw, YL], b: [hw, YL], m: [0, YC - 0.01], only: backTriangle,
    type: "mountain",
    title: "Baja la punta de detrás",
    hint: "Toca la punta de arriba: baja por detrás y sobresale",
  },
  {
    a: [-hw, 0], b: [hw, 0], m: [0, -0.01], only: backTriangle,
    type: "valley",
    title: "Dobla la puntita por encima",
    hint: "Toca la puntita de abajo: sube por delante",
  },
];

// Caras del papel después de aplastarlo en triángulo
export function collapsedFaces() {
  return waterbombFaces(S, 0, false);
}

// Alas: las dos mitades suben alrededor de la línea del centro
export const WINGS = {
  right: { a: [0, 0], b: [0, YC], m: [hw * 0.5, YC * 0.4], type: "valley" },
  left: { a: [0, 0], b: [0, YC], m: [-hw * 0.5, YC * 0.4], type: "valley" },
};