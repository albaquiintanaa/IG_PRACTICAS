// Estado compartido entre todos los módulos

export const app = {
  scene: null,
  camera: null,
  renderer: null,
  clock: new THREE.Clock(),
  raycaster: new THREE.Raycaster(),

  arButton: null,
  target: null,

  shape: "plane", // "plane", "boat", "frog" o "butterfly"
  state: "place", // momento de la app: colocar, doblar, jugar con la figura...
  
  vr: false, // mandos
  noHitTest: false,
  floorY: Infinity, 
};