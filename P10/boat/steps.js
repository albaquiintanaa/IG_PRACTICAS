// Pasos del barco: del 1 al 5 son pliegues normales (paper/origami.js)
// y del 6 al 9 se hacen con el morph (boat/morph.js)

import { PAPER_H, HW } from "../paper/origami.js";

const H2 = PAPER_H / 2; // folio doblado por la mitad
const YB = H2 - HW;

const front = (o) => o[1] > H2;
const back = (o) => o[1] < H2;

export const BOAT_STEPS = [
  {
    a: [-HW, H2], b: [HW, H2], m: [0, PAPER_H * 0.75],
    type: "valley",
    title: "Dobla por la mitad",
    hint: "Toca la mitad de arriba: baja hacia ti",
  },
  {
    a: [0, 0], b: [0, H2], m: [HW * 0.5, H2 * 0.5],
    type: "valley", unfold: true,
    title: "Marca el centro",
    hint: "Toca la mitad que brilla: se dobla y se vuelve a abrir",
  },
  {
    a: [0, H2], b: [-HW, YB], m: [-HW * 0.8, H2 - 0.01],
    type: "valley",
    extra: [{ a: [0, H2], b: [HW, YB], m: [HW * 0.8, H2 - 0.01], type: "valley" }],
    title: "Esquinas hacia el centro",
    hint: "Toca una de las esquinas de arriba",
  },
  {
    a: [-HW, YB], b: [HW, YB], m: [0, YB * 0.5], only: front,
    type: "valley",
    extra: [{ a: [-HW, YB], b: [HW, YB], m: [0, YB * 0.5], only: back, type: "mountain" }],
    title: "Sube las tiras de abajo",
    hint: "Toca la tira de abajo: suben la de delante y la de detrás",
  },
  {
    a: [0, H2], b: [-HW, YB], m: [-0.1, 0.06], only: front,
    type: "mountain",
    extra: [
      { a: [0, H2], b: [HW, YB], m: [0.1, 0.06], only: front, type: "mountain" },
      { a: [0, H2], b: [-HW, YB], m: [-0.1, 0.06], only: back, type: "valley" },
      { a: [0, H2], b: [HW, YB], m: [0.1, 0.06], only: back, type: "valley" },
    ],
    title: "Dobla las puntas",
    hint: "Toca una de las puntas que sobresalen",
  },
];

export const HAT_BASE_Y = YB;

// Formas del morph
const e = 0.002; 

export const MORPH_STAGES = {
  hat: [[0, 0, e], [-0.0525, 0, e], [-0.105, 0, e], [-0.0525, 0.0525, e], [0, 0.105, e], [0, 0.0525, e]],
  diamond: [[0, 0, e], [-0.0375, 0.0375, e], [-0.075, 0.075, e], [-0.0375, 0.1125, e], [0, 0.15, e], [0, 0.075, e]],
  triangle: [[0, 0.15, 3 * e], [-0.0375, 0.1125, 3 * e], [-0.075, 0.075, e], [-0.0375, 0.1125, e], [0, 0.15, e], [0, 0.075, e]],
  diamond2: [[0, 0.0375, e], [-0.0375, 0.075, e], [-0.075, 0.1125, e], [-0.0375, 0.15, e], [0, 0.1875, e], [0, 0.1125, e]],
  boat: [[0, 0.04, 0.004], [-0.06, 0.04, 0.003], [-0.11, 0.1, 0.0015], [-0.035, 0.1, 0.03], [0, 0.1, 0.03], [0, 0.07, 0.02]],
};

// Pasos del morph
export const MORPH_STEPS = [
  {
    from: "hat", to: "diamond", stand: true, bulge: 0.05,
    title: "Abre por la mitad",
    hint: "Toca el papel: se abre hacia fuera y se aplasta",
  },
  {
    from: "diamond", to: "triangle", bulge: 0.04,
    title: "Dobla la punta hacia arriba",
    hint: "Toca el papel: la punta de abajo sube, delante y detrás",
  },
  {
    from: "triangle", to: "diamond2", bulge: 0.05,
    title: "Ábrelo otra vez",
    hint: "Toca el papel: se abre igual que antes",
  },
  {
    from: "diamond2", to: "boat", bulge: 0.03,
    title: "Tira de las esquinas",
    hint: "Toca el papel: las puntas de arriba se abren hacia fuera",
  },
];