// Toques del móvil y mandos de las gafas 

import { XRControllerModelFactory } from "https://unpkg.com/three@0.126.0/examples/jsm/webxr/XRControllerModelFactory.js";
import { app } from "./app.js";
import { COLORS } from "./config.js";

const controllers = [];
const pending = [];
const buttonsBefore = new Map();

// Crea los dos mandos con su rayo, sus eventos y su modelo 3D
export function initControllers() {
  const factory = new XRControllerModelFactory();

  for (let i = 0; i < 2; i++) {
    const controller = app.renderer.xr.getController(i);
    controller.userData.prevPos = new THREE.Vector3();
    controller.userData.velocity = new THREE.Vector3();
    controller.userData.tracked = false;

    controller.addEventListener("selectstart", () => pending.push({ type: "select", controller }));
    controller.addEventListener("squeezestart", () => pending.push({ type: "squeezestart", controller }));
    controller.addEventListener("squeezeend", () => pending.push({ type: "squeezeend", controller }));

    // solo los mandos llevan línea, el dedo del móvil no
    controller.addEventListener("connected", (e) => {
      controller.userData.tracked = e.data.targetRayMode === "tracked-pointer";
      if (controller.userData.tracked) {
        app.vr = true;
        if (!controller.userData.line) {
          const geometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, -3),
          ]);
          const line = new THREE.Line(
            geometry,
            new THREE.LineBasicMaterial({ color: COLORS.turquoise, transparent: true, opacity: 0.7 })
          );
          controller.add(line);
          controller.userData.line = line;
        }
      }
    });
    controller.addEventListener("disconnected", () => {
      if (controller.userData.line) {
        controller.remove(controller.userData.line);
        controller.userData.line = null;
      }
    });
    app.scene.add(controller);
    controllers.push(controller);

    // modelo 3D del mando
    const grip = app.renderer.xr.getControllerGrip(i);
    grip.add(factory.createControllerModel(grip));
    app.scene.add(grip);
  }
}

// rayo en la posición y dirección del mando 
function setRayFrom(controller) {
  const tempMatrix = new THREE.Matrix4();
  controller.updateMatrixWorld(true);
  tempMatrix.identity().extractRotation(controller.matrixWorld);
  app.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
  app.raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
}

// toques, botones y joystick en cada frame
export function processInput(handlers, dt) {
  for (const c of controllers) {
    c.updateMatrixWorld(true);
    const pos = new THREE.Vector3().setFromMatrixPosition(c.matrixWorld);
    if (dt > 0) {
      const v = pos.clone().sub(c.userData.prevPos).divideScalar(dt);
      c.userData.velocity.lerp(v, 0.5);
    }
    c.userData.prevPos.copy(pos);
  }

  while (pending.length) {
    const { type, controller } = pending.shift();
    setRayFrom(controller);
    const who = controller.userData.tracked ? controller : null;
    if (type === "select") handlers.select(who);
    else if (type === "squeezestart" && who) handlers.squeezeStart(who);
    else if (type === "squeezeend" && who) handlers.squeezeEnd(who);
  }

  const session = app.renderer.xr.getSession();
  if (!session) return;
  for (const source of session.inputSources) {
    const gp = source.gamepad;
    if (!gp) continue;

    // A/B o X/Y: menú
    const before = buttonsBefore.get(source) || [];
    const now = gp.buttons.map((b) => b.pressed);
    if ((now[4] && !before[4]) || (now[5] && !before[5])) handlers.menu();
    buttonsBefore.set(source, now);

    // joystick 
    const x = gp.axes[2] || 0;
    const y = gp.axes[3] || 0;
    if (Math.abs(x) > 0.15 || Math.abs(y) > 0.15) handlers.stick(x, y);
  }
}