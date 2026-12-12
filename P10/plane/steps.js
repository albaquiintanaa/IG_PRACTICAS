// Pasos del avión de papel. Cada paso es un pliegue con su línea (a, b), 
// un punto del trozo que se mueve (m) y si es valle o monte

import { PAPER_H, HW } from "../paper/origami.js";

const KEEL = 0.4 * HW;
const TAN_22_5 = Math.tan(Math.PI / 8);
const Y_EDGE = PAPER_H - HW / TAN_22_5;

export const PLANE_STEPS = [
  {
    a: [0, 0], b: [0, PAPER_H], m: [HW * 0.5, PAPER_H * 0.5],
    type: "valley", unfold: true,
    title: "Marca el centro",
    hint: "Toca la mitad que brilla: se dobla y se vuelve a abrir",
  },
  {
    a: [0, PAPER_H], b: [-HW, PAPER_H - HW], m: [-HW * 0.78, PAPER_H - HW * 0.18],
    type: "valley",
    title: "Esquina izquierda al centro",
    hint: "Toca la esquina que brilla",
  },
  {
    a: [0, PAPER_H], b: [HW, PAPER_H - HW], m: [HW * 0.78, PAPER_H - HW * 0.18],
    type: "valley",
    title: "Ahora la esquina derecha",
    hint: "Toca la esquina que brilla",
  },
  {
    a: [0, PAPER_H], b: [-HW, Y_EDGE], m: [-0.09, PAPER_H * 0.45],
    type: "valley",
    title: "Borde izquierdo al centro",
    hint: "Toca el lado izquierdo",
  },
  {
    a: [0, PAPER_H], b: [HW, Y_EDGE], m: [0.09, PAPER_H * 0.45],
    type: "valley",
    title: "Borde derecho al centro",
    hint: "Toca el lado derecho",
  },
  {
    a: [0, 0], b: [0, PAPER_H], m: [-HW * 0.5, PAPER_H * 0.3],
    type: "mountain",
    title: "Dobla por la mitad hacia atrás",
    hint: "Toca la mitad izquierda",
  },

  {
    a: [0, PAPER_H], b: [KEEL, 0], m: [0.07, 0.06], half: 1,
    type: "valley", wing: true,
    title: "Baja el ala de delante",
    hint: "Toca el ala que brilla",
  },
  {
    a: [0, PAPER_H], b: [KEEL, 0], m: [0.07, 0.06], half: -1,
    type: "mountain", wing: true,
    title: "¡La última! El ala de atrás",
    hint: "Toca otra vez el ala",
  },
];