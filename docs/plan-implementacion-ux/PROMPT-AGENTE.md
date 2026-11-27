# Prompt para el agente implementador

Copiar el bloque de abajo tal cual como primer mensaje al agente que va a programar.

---

Vas a implementar las mejoras UX de los 5 casos de uso en el repo `lmi-prototype`
(React 19 + React Router 7 + Zustand + Vite). **Ya existe un plan detallado. Tu trabajo es
ejecutarlo, no rediseñarlo.**

## Antes de escribir una sola línea

Lee, en este orden y enteros:

1. `docs/plan-implementacion-ux/README.md`
2. `docs/plan-implementacion-ux/00-reglas-del-repo.md`

El segundo contiene todo lo que hace fallar `npm run verify` y todo lo que ya existe en el repo y
no hay que reescribir. Saltártelo significa rehacer trabajo.

Las capturas del prototipo están en `docs/plan-implementacion-ux/capturas/` (23 archivos, el
README las indexa por pantalla). Si quieres el prototipo navegable:
`npm run dev` y abre
`http://localhost:5173/docs/design_handoff_lmi_mejoras_ux/LMI-U%20Prototipo%20Mejorado.dc.html`.

## Orden de ejecución

Los pasos `01` a `09` de `docs/plan-implementacion-ux/`, **en orden y de uno en uno**. Cada paso
es un commit (o un PR) propio. Los pasos 03–08 dependen del 02.

Al terminar **cada** paso, los tres:

```
npm run verify
npm run lint
npm run build
```

**Si alguno falla, lo arreglas antes de pasar al siguiente.** Nunca avanzas con verify en rojo.
`09-validacion-final.md` tiene una tabla que traduce cada mensaje de error a su causa.

## Reglas que te van a morder si las ignoras

1. **Cero colores literales en `src/`.** El chequeo recorre todos los `.js` y `.jsx`, incluidos
   `src/data/mercado.js` y `src/data/cv_frank.js`. Todo color sale de `var(--token)`.
   `src/theme/tokens.css` es el único archivo con hex.
2. **Todo token de color nuevo necesita su gemelo en `[data-theme="dark"]`**, o verify falla.
3. **Los tamaños y radios del diseño van inline en JSX**, no en `componentes.css`: ese archivo
   solo admite la escala declarada. Es el patrón que el repo ya usa en todas partes.
4. **Los números salen del motor** (`src/lib/mercado.js`: `calc`, `camino`, `rutaDe`, `matchDe`,
   `totalDe`). Nunca escribas a mano un porcentaje, un conteo de ofertas ni unas horas. El
   prototipo los tiene hardcodeados y **no coinciden** con el motor.
5. **No modifiques `src/lib/mercado.js` ni nada de `scripts/`.** El plan está diseñado para no
   tocarlos. Si crees que necesitas cambiarlos, para y pregunta: casi siempre significa que el
   error está en la pantalla, no en el motor.
6. **No copies el `<script>` del prototipo.** Es otro framework (`x-dc`). Recreas el diseño con
   React y los patrones del repo.
7. **No añadas estado al store sin tocar los cinco sitios** que lista `02-tokens-y-store.md` §B.3
   (`estadoInicial`, `instantanea`, `registrar`, `entrar`, `entrarDemo`).

## Conflicto conocido

`06-ruta.md` empieza con un conflicto documentado entre el prototipo y el motor: el prototipo
pinta Node.js como paso del tronco, y el motor lo excluye a propósito para quien ya sabe Java.
**Lee esa sección entera antes de empezar ese paso.** La resolución está escrita; no la improvises.

## Cuando el prototipo y el plan no coincidan

Gana el plan. El prototipo es referencia visual; el plan ya resolvió dónde contradice al repo.

## Cómo reportar cada paso

Al cerrar un paso, dime:

- Qué archivos tocaste y qué cambió en cada uno.
- La salida de `verify`, `lint` y `build`.
- **Qué criterios de aceptación del paso quedaron sin marcar y por qué.** Esto es lo más
  importante: prefiero saber que falta algo a que me digas que está todo.

## Si algo del plan está mal

Si un paso es incorrecto, imposible o se contradice con el código real, **para y dímelo**. No
improvises un rodeo ni cambies las pruebas para que pasen. El plan puede tener errores; lo que no
puede es que los tapes.

Empieza por `01-bugs-cv-b1-b2.md`.
