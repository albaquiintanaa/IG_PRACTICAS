import { app } from "./core/app.js";
import { initConfiguration, addTargetObject, updateHitTest, getLocalSpace } from "./core/xr.js";
import { initControllers, processInput } from "./core/controllers.js";
import { initMenu, initMenuButton, hitsMenuButton, goToMenu, updateMenuButton } from "./core/menu.js";
import { createPaper } from "./paper/paper.js";
import { startFolding, tryFold } from "./paper/folding.js";
import { updateFlyer, touchesPlane, isNearPlane, pickUp, launch, throwPlane } from "./plane/flight.js";
import { addWallFromTarget, updateWalls, updateDetectedPlanes } from "./plane/walls.js";
import { placePond, tapWater, steerBoat, updateBoat } from "./boat/water.js";
import { tapMorph, updateMorph } from "./boat/morph.js";
import { FROG_SIZE } from "./frog/steps.js";
import { BUTTERFLY_SIZE } from "./butterfly/steps.js";
import {
  touchesButterfly,
  flyTo,
  flyLoop,
  updateButterfly,
  isNearButterfly,
  grabButterfly,
  releaseButterfly,
} from "./butterfly/fly.js";
import { touchesFrog, jumpForward, jumpTo, isNearFrog, grabFrog, releaseFrog, updateFrog } from "./frog/jump.js";
import { initHud, hudSet, hudToast, hudUpdate } from "./core/hud.js";
import { initSparkles, sparkleBurst, updateSparkles } from "./core/sparkles.js";
import { updateAnims } from "./core/animations.js";
import { updateGuides } from "./paper/guides.js";

initConfiguration(render);
initScene();
addTargetObject();
initControllers();
initMenu();

// Luces, brillos, cartel y botón de la casa
function initScene() {
  const light = new THREE.HemisphereLight(
    0xffffff,
    0xbfe8ff,
    1
  );
  light.position.set(0.5, 1, 0.25);
  app.scene.add(light);

  const sun = new THREE.DirectionalLight(0xffffff, 0.5);
  sun.position.set(0.4, 1, 0.6);
  app.scene.add(sun);

  initSparkles();
  initHud();
  initMenuButton();
  hudSet("Origami AR", "Apunta a una mesa y toca (o pulsa el gatillo) para dejar el papel", null);
}

// Toque en el móvil o gatillo del mando
function onSelect(controller) {
  if (hitsMenuButton()) {
    goToMenu();
    return;
  }

  const onWall = app.target.visible && app.target.userData.vertical;
  const onFloor = app.target.visible && !app.target.userData.vertical;

  switch (app.state) {
    case "place":
      if (onFloor) placePaper(targetPosition());
      else if (app.noHitTest) placePaper(pointInFront(0.45, 0.35));
      else hudToast("Todavía no veo la mesa, mueve el móvil despacio");
      break;

    case "fold":
      tryFold();
      break;

    case "morph":
      tapMorph();
      break;

    case "ready":
    case "landed":
      // si apuntas al avión, lo coges; si el aro está en una pared, la marcas
      if (!touchesPlane() && onWall) addWallFromTarget();
      else pickUp(controller || app.camera);
      break;

    case "aim":
      launch();
      break;

    case "boatReady":
      if (onFloor) placePond(targetPosition());
      else if (app.noHitTest) placePond(pointInFront(0.8, 0.6));
      else hudToast("Apunta el aro al suelo o a una mesa");
      break;

    case "sailing":
      tapWater();
      break;

    case "frogReady":
      // tocar la rana: salta hacia delante; tocar la mesa o el suelo: salta hasta ahí
      if (touchesFrog()) jumpForward();
      else if (onFloor) jumpTo(targetPosition());
      else jumpForward();
      break;

    case "bfReady":
      // tocar la mariposa: da una vuelta; tocar la mesa o el suelo: vuela hasta ahí
      if (touchesButterfly()) flyLoop();
      else if (onFloor) flyTo(targetPosition());
      else flyLoop();
      break;
  }
}

// Botón lateral apretado: coge el avión, la rana o la mariposa si la mano está cerca o la apunta
function onSqueezeStart(controller) {
  if ((app.state === "ready" || app.state === "landed") && (isNearPlane(controller) || touchesPlane())) {
    pickUp(controller);
  } else if (app.state === "frogReady" && (isNearFrog(controller) || touchesFrog())) {
    grabFrog(controller);
  } else if (app.state === "bfReady" && (isNearButterfly(controller) || touchesButterfly())) {
    grabButterfly(controller);
  }
}

// Botón lateral soltado: el avión sale con la mano; la rana y la mariposa van hasta el aro
function onSqueezeEnd(controller) {
  throwPlane(controller);
  releaseFrog(controller, landingPoint(controller));
  releaseButterfly(controller, landingPoint(controller));
}

// Dónde aterrizar al soltar: el aro si está en la mesa o el suelo; si no, el suelo bajo la mano
function landingPoint(controller) {
  if (app.target.visible && !app.target.userData.vertical) return targetPosition();
  const p = new THREE.Vector3().setFromMatrixPosition(controller.matrixWorld);
  const camY = new THREE.Vector3().setFromMatrixPosition(app.camera.matrixWorld).y;
  p.y = isFinite(app.floorY) && app.floorY < camY - 0.8 ? app.floorY : camY - 1.3;
  return p;
}

// Joystick: mover el barco
function onStick(x, y) {
  steerBoat(x, y);
}

// Deja el papel en la mesa y empieza a plegar
function placePaper(position) {
  const sizes = { frog: FROG_SIZE, butterfly: BUTTERFLY_SIZE };
  createPaper(position, sizes[app.shape]);
  app.floorY = Math.min(app.floorY, position.y);
  app.target.visible = false;
  sparkleBurst(position.clone().add(new THREE.Vector3(0, 0.03, 0)), 26, { speed: 0.35, size: 0.022 });
  startFolding();
}

// Punto donde está el aro
function targetPosition() {
  return new THREE.Vector3().setFromMatrixPosition(app.target.matrix);
}

// Sin hit-test: un punto delante de la vista y por debajo de ella
function pointInFront(dist, down) {
  const cam = new THREE.Vector3().setFromMatrixPosition(app.camera.matrixWorld);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(app.camera.getWorldQuaternion(new THREE.Quaternion()));
  fwd.y = 0;
  fwd.normalize();
  return cam.addScaledVector(fwd, dist).add(new THREE.Vector3(0, -down, 0));
}

// Bucle principal: lee la entrada y actualiza todo cada frame
function render(timestamp, frame) {
  const dt = Math.min(app.clock.getDelta(), 0.05);
  const t = app.clock.elapsedTime;

  if (frame) {
    updateHitTest(frame);
    updateDetectedPlanes(frame, getLocalSpace());
    processInput(
      {
        select: onSelect,
        squeezeStart: onSqueezeStart,
        squeezeEnd: onSqueezeEnd,
        menu: goToMenu,
        stick: onStick,
      },
      dt
    );

    updateAnims(dt);
    updateFlyer(dt, t);
    updateBoat(dt, t);
    updateMorph(t, dt);
    updateButterfly(dt);
    updateFrog(dt);
    updateWalls(dt);
    updateGuides(t, dt);
    updateSparkles(dt);
    hudUpdate();
    updateMenuButton();

    app.renderer.render(app.scene, app.camera);
  }
}