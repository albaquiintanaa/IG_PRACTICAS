# Práctica 10 - Origami AR

## [Alba Ramos Quintana](https://github.com/albaquiintanaa)

Una hoja de papel en blanco espera encima de tu mesa. Pliegue a pliegue, siguiendo las líneas, se convierte en un **avión** que sale disparado contra las paredes de la habitación, un **barco** que navega por el suelo, una **mariposa** que echa a volar o una **rana** que salta de un lado a otro.

Una aplicación de **realidad aumentada con WebXR** para doblar figuras de papel virtual sobre una mesa real y darles vida. Funciona en el **móvil** y en las gafas **Meta Quest 3 / 3S** con sus mandos.

* **Enlace a CodeSandbox:** [Abrir en CodeSandbox](https://codesandbox.io/p/sandbox/github/albaquiintanaa/IG_PRACTICAS/tree/main/P10)
* **Enlace directo a la aplicación:** [https://2n46md.csb.app/](https://2n46md.csb.app/)

---

## Contenidos

1. [Introducción y Enfoque](#introducción-y-enfoque)
2. [Menú y Cómo se Juega](#menú-y-cómo-se-juega)
3. [Figuras](#figuras)
    1. [Avión](#avión)
    2. [Barco](#barco)
    3. [Mariposa](#mariposa)
    4. [Rana](#rana)
4. [Controles](#controles)
5. [Cómo Funciona](#cómo-funciona)
6. [Arquitectura del Código](#arquitectura-del-código)
7. [Fuentes](#fuentes)
8. [Nota: Uso de IA](#nota-uso-de-ia)

---

## Introducción y Enfoque

El origami siempre me ha parecido un poco mágico: una hoja plana que, pliegue a pliegue, se convierte en un avión, un barco, una mariposa o una rana. La realidad aumentada encaja muy bien con esa idea, porque permite doblar el papel **encima de tu propia mesa** y, cuando la figura está terminada, que haga lo que haría si fuera de verdad: el avión se lanza contra las paredes de la habitación, el barco navega por el suelo, la mariposa revolotea a tu alrededor y la rana salta por la mesa.

La aplicación parte del ejemplo de realidad aumentada proporcionado (sesión WebXR `immersive-ar` con *hit-test*): el aro que aparece sobre las superficies reales es el que se usa para dejar el papel, marcar paredes o decidir a dónde salta o vuela cada figura.

---

## Menú y Cómo se Juega

<table>
<tr>
<td width="35%"><img src="./docs/inicio.gif" alt="Menú principal"></td>
<td>

El menú muestra las figuras en un **carrusel ordenado por dificultad** y debajo las instrucciones y los controles de los mandos. Al tocar una tarjeta se entra directamente en AR.

1. **Colocar:** se apunta el aro a una mesa y se toca para dejar el papel.
2. **Doblar:** en cada paso aparece una **línea discontinua** donde va el pliegue, una **flecha curva** que indica hacia dónde se dobla y la **zona que hay que tocar brillando**. Al tocarla, el papel se dobla con una animación. Si se toca fuera, la guía parpadea.
3. **Jugar:** al terminar, la figura cobra vida.

</td>
</tr>
</table>

---

## Figuras

El cartel con el paso actual y el progreso, que refleja con una serie de puntos consecutivos, sigue a la vista, y encima a la izquierda está el **botón de la casa** para volver al menú en cualquier momento. 
* Los dos son objetos 3D, así que funcionan igual en el móvil y en las gafas.

### Avión

<table>
<tr>
<td width="35%"><img src="./docs/avion.gif" alt="Avión"></td>
<td>

**Nivel fácil · Folio A4 · 8 pasos**

Es el avión clásico: se marca el centro, se doblan las esquinas y los bordes hacia el centro, se dobla por la mitad y se bajan las alas. Al terminar, las alas se abren en V y el avión se levanta y se queda flotando sobre la mesa.

* **Paredes:** se marcan apuntando el aro a una pared y tocando. En las **Quest** además se detectan **solas** si la habitación está configurada.
* **Lanzarlo:** se toca el avión para cogerlo y se vuelve a tocar para lanzarlo hacia donde apuntas. Con los mandos también se puede coger con el **botón lateral** y lanzarlo **con el movimiento de la mano** al soltarlo.
* **Vuelo:** tiene gravedad, sustentación y resistencia del aire. Si **choca con una pared**, la pared destella, el avión rebota y cae dando vueltas hasta el suelo. Después se puede recoger y volver a lanzar.

</td>
</tr>
</table>

### Barco

<table>
<tr>
<td width="35%"><img src="./docs/barco.gif" alt="Barco"></td>
<td>

**Nivel fácil · Folio A4 · 9 pasos**

El barco de papel de toda la vida: primero se dobla como un **sombrero** y después se abre, se aplasta y se tira de las esquinas hasta que sale el barco con su vela.

* **Agua:** se apunta el aro al suelo o a una mesa y se toca para poner el agua. El barco salta dentro y flota con un suave balanceo.
* **Navegar:** se toca un punto del agua y el barco navega hasta allí, dejando **ondas** a su paso. Con las gafas se mueve con el **joystick**.

</td>
</tr>
</table>

### Mariposa

<table>
<tr>
<td width="35%"><img src="./docs/mariposa.gif" alt="Mariposa"></td>
<td>

**Nivel medio · Papel cuadrado de 15 cm · 7 pasos**

Empieza con un cuadrado: se marcan las dos diagonales y la línea del medio, y el papel se aplasta en un triángulo metiendo los lados hacia dentro. Después se suben y bajan las puntas para formar las alas.

* **Tocar la mariposa:** da una vuelta volando.
* **Tocar la mesa o el suelo:** vuela hasta ese punto batiendo las alas.
* **Con mandos:** se coge con el botón lateral y, al soltarlo, vuela hasta donde está el aro.

</td>
</tr>
</table>

### Rana

<table>
<tr>
<td width="35%"><img src="./docs/rana.gif" alt="Rana"></td>
<td>

**Nivel difícil · Rectángulo de 10,5 × 21 cm · 8 pasos**

La rana saltarina: el cuadrado de arriba se aplasta en un triángulo para la cabeza y las patas de delante, y el resto del papel se dobla para el cuerpo y las patas de atrás. Al terminar le salen los ojos.

* **Tocar la rana:** salta hacia delante.
* **Tocar la mesa o el suelo:** salta hasta ese punto. Si el salto es largo, **da una voltereta**.
* **Con mandos:** se coge con el botón lateral y, al soltarlo, salta hasta donde está el aro.

</td>
</tr>
</table>

---

## Controles

| Acción | Móvil | Gafas (Meta Quest) |
| --- | --- | --- |
| Tocar (dejar el papel, doblar, lanzar…) | Tocar la pantalla | **Gatillo** |
| Coger el avión, la rana o la mariposa | Tocar la figura | **Botón lateral** (al soltarlo, sale) |
| Mover el barco | Tocar el agua | **Joystick** |
| Volver al menú | Botón de la casa | Botón de la casa o **A / B / X / Y** |

> 💡 **Nota:** En el móvil se apunta con el centro de la pantalla y en las gafas el aro sigue a la cabeza, mientras que el mando es el que selecciona.

---

## Cómo Funciona

* **El papel:** es una lista de caras (polígonos) en la que cada vértice guarda su posición actual y la original en el papel plano. Doblar consiste en **partir las caras** que cruza la línea de pliegue y **girar** las del lado que se mueve alrededor de esa línea (fórmula de Rodrigues). Las capas se separan un poquito en altura para que no se mezclen al dibujarse.

```javascript
// El eje se pone a la altura justa para que lo doblado caiga encima (valle) o debajo (monte)
const h = step.type === "valley" ? (sHi + EPS_Z + mHi) / 2 : (sLo - EPS_Z + mLo) / 2;

// Cada pliegue gira sus caras alrededor de la línea (0 = sin doblar, 180º = doblado)
setAngle(fold, ang) {
  fold.verts.forEach((v, i) => { v.p = rotateAround(fold.base[i], fold.P, fold.D, ang); });
}
```

* **Pliegues que no son un giro:** el triángulo aplastado de la rana y la mariposa y los últimos pasos del barco se hacen moviendo cada punto desde su sitio inicial hasta su sitio final.
* **Texturas:** el papel es blanco por delante y azul clarito por detrás, y cada pliegue se pinta en la textura, así que las marcas se siguen viendo al doblar después.
* **Paredes y choques:** cada pared es un rectángulo con su matriz. En cada fotograma se mira si el tramo que recorre el avión **atraviesa** alguna pared.

```javascript
// Se pasan los dos puntos del tramo al espacio de la pared: si Y cambia de signo, lo cruza
const a = p0.clone().applyMatrix4(w.inv);
const b = p1.clone().applyMatrix4(w.inv);
if (a.y > 0 === b.y > 0) continue;
const t = a.y / (a.y - b.y);
const local = a.clone().lerp(b, t);
// y el punto de cruce tiene que caer dentro del rectángulo de la pared
if (Math.abs(local.x) > w.hx || Math.abs(local.z) > w.hz) continue;
```

* **Vuelo del avión:** en cada fotograma se le aplica gravedad, una sustentación hacia arriba y una resistencia del aire, las dos proporcionales al cuadrado de la velocidad.

```javascript
v.y -= 9.8 * dt;                                        // gravedad
const lift = Math.min(0.95 * speed * speed, 9.8 * 1.15);
v.addScaledVector(upPerp, lift * dt);                   // sustentación
v.addScaledVector(vhat, -0.18 * speed * speed * dt);    // resistencia del aire
```

* **Gafas:** los mandos usan los eventos de WebXR (`selectstart`, `squeezestart`, `squeezeend`) y los botones y el joystick se leen del `gamepad` de cada mando.

---

## Arquitectura del Código

```
P10/
├── README.md
├── package.json
├── index.html
├── styles.css
├── main.js
├── core/
│   ├── app.js
│   ├── config.js
│   ├── xr.js
│   ├── controllers.js
│   ├── menu.js
│   ├── hud.js
│   ├── sparkles.js
│   └── animations.js
├── paper/
│   ├── origami.js
│   ├── paper.js
│   ├── folding.js
│   ├── guides.js
│   └── collapse.js
├── plane/
├── boat/
├── frog/
├── butterfly/
└── docs/
```

* **`main.js`:** arranque, qué hace cada acción (toque, gatillo, botón lateral, joystick) según el momento de la app y el bucle de render.
* **`core/`:** lo común: estado compartido (`app`), colores, sesión WebXR y *hit-test* (`xr`), mandos, menú y botón de la casa, cartel (`hud`), brillos y animaciones.
* **`paper/`:** el folio: matemáticas del plegado (`origami`), mallas de three.js (`paper`), pasos (`folding`), guías y el aplastado en triángulo (`collapse`).
* **Una carpeta por figura:** cada una con sus pasos (`steps.js`) y lo que hace al terminar: vuelo y paredes del avión, abrir el papel y el agua del barco, el vuelo de la mariposa y los saltos de la rana.

---

## Fuentes

* **Ejemplo proporcionado en el material de la asignatura:** [Realidad aumentada - Ejemplo avanzado](https://codesandbox.io/p/sandbox/j74rm3), del que parten la sesión AR, el *hit-test* y el aro.
* **Three.js r126:** [`ARButton`](https://github.com/mrdoob/three.js/blob/r126/examples/jsm/webxr/ARButton.js) y [`XRControllerModelFactory`](https://github.com/mrdoob/three.js/blob/r126/examples/jsm/webxr/XRControllerModelFactory.js), y los ejemplos [`webxr_vr_dragging`](https://github.com/mrdoob/three.js/blob/r126/examples/webxr_vr_dragging.html) (mandos) y [`webxr_ar_hittest`](https://github.com/mrdoob/three.js/blob/r126/examples/webxr_ar_hittest.html).
* **WebXR:**
    * [WebXR Hit Test Module](https://immersive-web.github.io/hit-test/)
    * [WebXR Plane Detection](https://immersive-web.github.io/real-world-geometry/plane-detection.html) (paredes automáticas en las Quest)
    * [WebXR Gamepads Module](https://immersive-web.github.io/webxr-gamepads-module/) (botones y joystick de los mandos)
* **Documentación Oficial Three.js:** [`QuadraticBezierCurve3`](https://threejs.org/docs/#api/en/extras/curves/QuadraticBezierCurve3) y [`TubeGeometry`](https://threejs.org/docs/#api/en/geometries/TubeGeometry) (flechas de las guías), [`EdgesGeometry`](https://threejs.org/docs/#api/en/geometries/EdgesGeometry) (bordes del papel), [`CanvasTexture`](https://threejs.org/docs/#api/en/textures/CanvasTexture) (texturas del papel, cartel y paredes).
* **Rotación alrededor de un eje:** [Fórmula de rotación de Rodrigues](https://es.wikipedia.org/wiki/F%C3%B3rmula_de_rotaci%C3%B3n_de_Rodrigues).
* **Vídeos de referencia de las figuras:**
    * Avión: [vídeo de YouTube](https://www.youtube.com/watch?v=44iMaTOd89A)
    * Barco: [vídeo de YouTube](https://www.youtube.com/watch?v=Laj6AuGri2w)
    * Mariposa: [vídeo de YouTube](https://www.youtube.com/watch?v=iLMSBbuTJko)
    * Rana: [vídeo de YouTube](https://www.youtube.com/watch?v=btcmfyfcvHE)

---

## Nota: Uso de IA

Durante el desarrollo de esta práctica, se ha empleado Inteligencia Artificial [Claude](https://claude.ai) como herramienta de asistencia técnica, **bajo revisión activa**. Todo lo generado ha sido supervisado, probado en el móvil y en las gafas, y ajustado:

1. **Geometría del plegado:** Apoyo en las matemáticas para partir el papel por la línea de pliegue, girar las capas y calcular las coordenadas de cada paso a partir de los vídeos de referencia de cada figura.
2. **Paleta de colores y CSS:** Definición de los valores de la paleta azul y turquesa que indiqué (papel, guías, brillos y paredes) y estilos del menú principal y del carrusel de figuras.
3. **Revisión del código:** Comprobación de que todo lo declarado se usa y sugerencias para modularizar el proyecto en carpetas.
4. **Documentación del README:** Organización estructural, indexación temática y presentación de la memoria de la práctica.

---