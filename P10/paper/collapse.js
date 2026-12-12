// Un cuadrado se aplasta en un triángulo (lo usan la rana y la mariposa). 
// No es un solo giro, así que se da el sitio original (o) y final (p) de cada trozo

const E = 0.0007;

// Caras del cuadrado ya aplastado
export function waterbombFaces(w, y0, body) {
  const hw = w / 2;
  const L = y0 + w;
  const YC = y0 + hw;
  const BL = [-hw, y0], BR = [hw, y0];
  const TL = [-hw, L], TR = [hw, L];
  const C = [0, YC], ML = [-hw, YC], MR = [hw, YC], B0 = [0, y0];

  // cara a partir de pares [original, final, z]
  const face = (pairs) => ccw({ v: pairs.map(([o, p, z]) => ({ o: o.slice(), p: [p[0], p[1], z] })) });
  const flipY = (q) => [q[0], 2 * YC - q[1]];

  const faces = [
    face([[BL, BL, 0], [BR, BR, 0], [C, C, 0]]),
    face([[TL, flipY(TL), -E], [TR, flipY(TR), -E], [C, C, -E]]),
    face([[BL, BL, E], [C, C, E], [ML, B0, E]]),
    face([[TL, BL, 2 * E], [ML, B0, 2 * E], [C, C, 2 * E]]),
    face([[BR, BR, E], [MR, B0, E], [C, C, E]]),
    face([[TR, BR, 2 * E], [C, C, 2 * E], [MR, B0, 2 * E]]),
  ];
  if (body) faces.unshift(face([[[-hw, 0], [-hw, 0], 0], [[hw, 0], [hw, 0], 0], [BR, BR, 0], [BL, BL, 0]]));
  return faces;
}

// Todas las caras del papel original van en sentido antihorario
function ccw(f) {
  let s = 0;
  const n = f.v.length;
  for (let i = 0; i < n; i++) {
    const a = f.v[i].o, b = f.v[(i + 1) % n].o;
    s += a[0] * b[1] - b[0] * a[1];
  }
  if (s < 0) f.v.reverse();
  return f;
}