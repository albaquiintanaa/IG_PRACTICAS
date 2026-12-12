// Configuración WebXR, aro y hit-test

import { ARButton } from "https://unpkg.com/three@0.126.0/examples/jsm/webxr/ARButton.js";
import { app } from "./app.js";
import { COLORS } from "./config.js";

let hitTestSource = null;
let localSpace = null;
let hitTestSourceInitialized = false;
let hitTestRequested = false;

// Escena, cámara, renderer y botón de AR
export function initConfiguration(render) {
  const container = document.createElement("div");
  document.body.appendChild(container);

  app.scene = new THREE.Scene();

  app.camera = new THREE.PerspectiveCamera(
    70,
    window.innerWidth / window.innerHeight,
    0.01,
    40
  );

  app.camera.position.set(0, 3, 3);
  app.camera.rotation.set(-0.4, 0, 0);
  app.scene.add(app.camera);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight);

  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  container.appendChild(renderer.domElement);

  const arButton = ARButton.createButton(renderer, {
    // plane-detection: paredes automáticas en las gafas
    requiredFeatures: ["hit-test"],
    optionalFeatures: ["plane-detection"],
  });
  document.body.appendChild(arButton);
  app.arButton = arButton;

  renderer.domElement.style.display = "none";

  app.renderer = renderer;
  renderer.setAnimationLoop(render);
}

// Aro que marca la superficie
export function addTargetObject() {
  const geometry = new THREE.RingBufferGeometry(0.06, 0.075, 48).rotateX(
    -Math.PI / 2
  );
  const material = new THREE.MeshBasicMaterial({ color: COLORS.turquoise });
  const target = new THREE.Mesh(geometry, material);

  target.matrixAutoUpdate = false;
  target.visible = false;
  target.userData.vertical = false;
  app.scene.add(target);
  app.target = target;
}

// Pide el hit-test una vez
async function initializeHitTestSource() {
  hitTestRequested = true;
  const session = app.renderer.xr.getSession();

  localSpace = await session.requestReferenceSpace("local");

  session.addEventListener("end", () => {
    hitTestSourceInitialized = false;
    hitTestRequested = false;
    hitTestSource = null;
  });

  try {
    const viewerSpace = await session.requestReferenceSpace("viewer");
    hitTestSource = await session.requestHitTestSource({
      space: viewerSpace,
    });

    hitTestSourceInitialized = true;
  } catch (e) {
    console.warn("Sin hit-test: el papel se colocará delante de la vista", e);
    app.noHitTest = true;
  }
}

// Espacio "local"
export function getLocalSpace() {
  return localSpace;
}

// Mueve el aro a la superficie que se mira
export function updateHitTest(frame) {
  const target = app.target;

  if (!hitTestSourceInitialized) {
    if (!hitTestRequested) initializeHitTestSource();
    return;
  }

  const hitTestResults = frame.getHitTestResults(hitTestSource);

  if (hitTestResults.length === 0) {
    target.visible = false;
    return;
  }

  const hit = hitTestResults[0];
  const pose = hit.getPose(localSpace);

  target.matrix.fromArray(pose.transform.matrix);

  // normal de la superficie: horizontal = mesa o suelo, vertical = pared
  const n = new THREE.Vector3().setFromMatrixColumn(target.matrix, 1);
  if (n.y > 0.8) app.floorY = Math.min(app.floorY, pose.transform.position.y);
  target.userData.vertical = Math.abs(n.y) < 0.45;
  target.material.color.setHex(target.userData.vertical ? COLORS.blue : COLORS.turquoise);

  // el aro solo se ve cuando se puede usar
  if (app.state === "place") target.visible = !target.userData.vertical;
  else target.visible = ["ready", "landed", "boatReady", "frogReady", "frogHeld", "bfReady", "bfHeld"].includes(app.state);
}