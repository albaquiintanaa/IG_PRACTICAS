// Animaciones por tiempo: play() llama a onUpdate con k de 0 a 1
// durante "dur" segundos y al final llama a onDone

const anims = [];

// Empieza una animación
export function play(dur, onUpdate, onDone) {
  anims.push({ t: 0, dur, onUpdate, onDone });
}

// Empieza y termina suave 
export function ease(k) {
  return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
}

// Avanza las animaciones en cada frame
export function updateAnims(dt) {
  for (const a of anims.slice()) {
    a.t += dt;
    const k = Math.min(a.t / a.dur, 1);
    a.onUpdate(k);
    if (k >= 1) {
      anims.splice(anims.indexOf(a), 1);
      if (a.onDone) a.onDone();
    }
  }
}