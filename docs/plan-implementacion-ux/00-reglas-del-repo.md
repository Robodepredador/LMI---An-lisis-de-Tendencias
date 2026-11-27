# 00 · Reglas del repo

**Leer entero antes de escribir la primera línea.** Casi todo lo que puede hacer fallar
`npm run verify` está aquí, y todo lo que no hay que reescribir porque ya existe, también.

---

## 1. Colores: `tokens.css` es el único archivo con literales

`scripts/check-tema.mjs` hace tres barridos. Los tres bloquean el commit.

### 1.1 Pureza del JSX — y de **todo** `src/**/*.js`

```js
// check-tema.mjs, "Pureza del JSX"
// recorre src/ recursivamente, archivos que matcheen /\.jsx?$/
const hex = [...src.matchAll(/['"`]#[0-9a-fA-F]{3,8}['"`]|['"`]rgba?\([^)]*\)['"`]|['"`]oklch\([^)]*\)['"`]/g)]
```

No es solo JSX: **`src/data/mercado.js` y `src/data/cv_frank.js` también entran**. Únicas
exenciones: `src/mascota/**` y `src/data/tenant.js`.

> ⚠ **Trampa nº 1 del prototipo.** El prototipo guarda `logo: '#126E6B'` dentro de cada oferta.
> Copiarlo rompe verify. Ver `05-ofertas.md` §3.

### 1.2 Pureza de `componentes.css`

Cero hex y cero `rgba()` fuera de comentarios y de `@media print`. Todo `var(--token)`.

### 1.3 Paridad claro/oscuro

```js
assert.deepEqual(coloresDe(':root'), coloresDe('[data-theme="dark"]'))
```

**Cada token de color nuevo necesita su gemelo en `[data-theme="dark"]`**, con el mismo nombre.
Si se declara `--cv-pendiente` solo en `:root`, verify falla. Los valores oscuros concretos
están resueltos en `02-tokens-y-store.md`.

Los tokens que **no** son color (`--radio-*`, `--tipo-*`, `--font-*`, `--ease-out`, `--duration`,
`--nav-h`) viven solo en `:root` y no necesitan gemelo: el chequeo filtra por
`/^(#[0-9a-fA-F]{3,6}|rgba?\()/`.

---

## 2. Escalas: por qué este diseño va **inline en JSX**, no en CSS

`check-tema.mjs` restringe `src/theme/componentes.css`:

```js
const ESCALA_RADIOS = ['8px', '14px', '16px', '20px', '24px', '28px', '999px', '50%', '0'];
const ESCALA_TIPO   = [12, 13, 15, 17, 20, 24, 34, 46, 64];  // px
```

El diseño del handoff usa tamaños **11, 12.5, 13.5, 14.5, 15.5, 18, 22, 28, 30, 38, 40** y radios
**10, 12, 18**, ninguno de los cuales está permitido en `componentes.css`.

**Regla:** todo tamaño o radio fuera de esas escalas va **inline en el JSX**
(`style={{ fontSize: 13.5, borderRadius: 18 }}`). Es el patrón que el repo ya usa en todas partes
(ver `src/pages/CV.jsx`, `src/pages/Ofertas.jsx`, `src/layouts/AppShell.jsx`).

**No** "limpiar" esos estilos moviéndolos a `componentes.css` después: tumba verify.
**No** inventar tokens `--radio-10` para esquivar el chequeo: ensucia el sistema por un caso único.

A `componentes.css` solo van clases genuinamente reutilizadas (3+ usos) y con valores de la escala.

---

## 3. El store: `estadoInicial` e `instantanea` son obligatorios

`src/store.js` tiene tres sitios que hay que tocar juntos cada vez que se añade estado persistente:

```js
const estadoInicial = { ... };          // ~línea 30  · lo que salir() restaura
const instantanea = (s) => ({ ... });   // ~línea 73  · lo que se guarda POR CUENTA
// y el reducer dentro de create(persist(...))
```

- Si un campo **no** está en `estadoInicial`, `salir()` no lo limpia y queda colgado entre sesiones.
- Si un campo **no** está en `instantanea`, no viaja con la cuenta: al cambiar de cuenta demo, la
  checklist de un usuario aparece en la de otro.

`scripts/check-store.mjs` prueba registro, login, `salir()`, cambio de cuenta demo y persistencia,
así que equivocarse aquí **falla ruidoso**. Es la red de seguridad: dejarla trabajar.

No hace falta bumpear `version` del `persist` (hoy `3`): campos nuevos opcionales se resuelven
solos porque el spread de `estadoInicial` cubre los `undefined`.

---

## 4. Lo que YA existe y no hay que reescribir

| Necesidad | Ya existe en el repo |
|---|---|
| Modal accesible | `src/components/Modal.jsx` — usa `<dialog>` nativo: Escape, foco atrapado y backdrop **gratis** |
| Animación `lmiFade` del prototipo | `.animate-fade-up` / `@keyframes fadeInUp` en `src/theme/global.css` |
| Animación de entrada simple | `.animate-fade` / `@keyframes fadeIn` (`global.css`) |
| Entrada de drawer y overlay | `@keyframes drawerSlideIn`, `fadeInOverlay` (`componentes.css` ~1868) y `slideInRight`, `overlayIn` (`global.css`) |
| Barra de progreso | `.barra` + `.barra > span` (`componentes.css:280`) |
| Chips | `.chip`, `.chip--opcion`, `.chip--on` (`componentes.css:167`) |
| Píldoras de dato | `.insignia` (`componentes.css:588`) |
| Botones | `.btn--acento`, `.btn--linea`, `.btn--resalte`, `.btn--bloque`, `.btn--grande` |
| Cabecera de sección | `<Cabecera eti titulo>` (`src/components/mercado.jsx:12`) |
| Barra de match | `<BarraMatch pct alto>` (`src/components/mercado.jsx:45`) |
| Mascota | `<Lumi pose="saluda\|piensa\|celebra\|alerta" alto={n} />` y `<LumiLogo alto={n} />` (`src/mascota/Lumi.jsx`) |
| Reducir movimiento | bloques `@media (prefers-reduced-motion: ...)` en `global.css:10` y `componentes.css:549` |

**Falta y hay que escribirlo:** `lmiPop` (keyframe), clase `.toast`, clase/componente de drawer
lateral reutilizable.

> `src/components/CatalogoLumiDrawer.jsx` **no** es un drawer reutilizable: es un widget de demo
> detrás del query param `?catalogo-lumi`. No usarlo como base.

---

## 5. Diferencias de medidas entre el prototipo y el shell real

El prototipo dibuja un shell que no es el del repo. **Manda el repo**: cambiar el shell afecta a
toda la app y el handoff no lo pidió.

| | Prototipo | Repo (`componentes.css`) |
|---|---|---|
| Ancho barra lateral | 300px | **260px** (`.app-shell__lado`) |
| Alto cabecera | 76px fijo | `padding: 12px clamp(16px, 3vw, 32px)` (`.app-shell__cabecera`) |
| Padding lateral cabecera | 28px | `clamp(16px, 3vw, 32px)` |

Adaptar los anchos de columna del diseño a 260px de barra lateral. Los `minmax()` y `flex-wrap`
del handoff ya absorben la diferencia.

### 5.1 El desbordamiento de la barra lateral ya está resuelto

El handoff marca con ⚠ que la tarjeta nueva puede cortar el medidor del plan. **No hace falta
tarjeta colapsable.** El shell ya lo maneja:

```css
.app-shell      { display: flex; height: 100dvh; min-height: 0; }
.app-shell__lado{ display: flex; flex-direction: column; min-height: 0; }
```

y en `AppShell.jsx` el bloque del historial ya es `style={{ minHeight: 0, overflow: 'auto' }}`
mientras el `<Medidor />` va con `marginTop: 'auto'`. Insertar la tarjeta como hermano con
`flex: none` solo le quita alto al scroll del historial. Nada más que hacer.

---

## 6. Los números salen del motor, nunca del prototipo

`src/lib/mercado.js` es el único sitio que calcula match, porcentajes, ruta y ganancias. Su
cabecera explica por qué el orden de las operaciones importa, y `scripts/check-mercado.mjs`
verifica **6240 combinaciones** de skills y ciudades para que `pct === round(N/T·100)` siempre.

El prototipo hardcodea `BASE_PCT = 54`, ganancias `Docker +16 / Cloud +10 / Node.js +7` y
"Calzas con 314 de 581". **Son mocks y no coinciden con el motor.** Con las mismas 10 skills
detectadas, el motor real da:

| | Prototipo | Motor real |
|---|---|---|
| % calzas (solo Lima) | 54% | **57%** (N=334, T=581) |
| % calzas (Lima+Arequipa, defecto) | — | **58%** (N=400, T=695) |
| Pasos del tronco | 3 (Docker, Cloud, Node.js) | **2** (Docker, Cloud) |
| Ganancia de Docker | +83 ofertas | **+125 ofertas** → 76% |
| Horas de Docker / Cloud | 7 / 11 | **7 / 11** ✓ coinciden |
| Chips de ciudad (581/114/78/114) | — | ✓ coinciden, son datos reales |

**Node.js no aparece en el tronco real a propósito**: `EXCLUYENTES = [['Java','Node.js']]` lo filtra
porque Frank ya sabe Java ("a quien ya sabe Java no se le recomienda Node.js para las mismas
ofertas", `src/data/mercado.js:52`). Pintarlo como paso del tronco sería dar un consejo que el
propio producto considera malo.

**Consecuencia para el layout:** el tronco de la Ruta debe soportar **1 a 3 nodos**, no exactamente 3.
Ver `06-ruta.md` §1.

Funciones del motor que hay que usar:

```js
import { calc, camino, rutaDe, matchDe, tonoMatch, estadoRequisito,
         ordenarOfertas, ofertaPorId, recursosDe, recomendadosDe,
         enlaceDe, totalDe, soles } from '../lib/mercado.js';
import { useMotor } from '../lib/motor.js';   // perfil, diagnostico, rol, skills, ciudades, esPro, listo
```

---

## 7. Vocabulario de skills

`SKILLS_OFRECIDAS` (`src/data/mercado.js:58`) es lo que el producto ofrece marcar. **No incluye
`Spring Boot`.**

Las skills detectadas del CV pueden caer fuera de esa lista (`Spring Boot`, `Inglés intermedio`,
`TypeScript`…). Eso es correcto y no rompe nada:

- `calc()` solo mira las que aparecen en `PERFILES`, así que una skill desconocida **no mueve el %**.
- `matchDe()` compara contra `oferta.req[].k`, así que `Spring Boot` **sí** cuenta como deseable
  cumplida en la oferta `b1`.

No "sanear" la lista de detectadas contra `SKILLS_OFRECIDAS`: se perdería información real del CV.

---

## 8. Reglas de producto que el código debe respetar

1. **«Ningún botón puede no llevar a ninguna parte»** (spec `docs/superpowers/specs/2026-10-23-motor-decision-design.md` §1).
   Todo botón nuevo navega, abre algo o cambia estado visible.
2. **«El CV no puede inventar experiencia».** Es el anti-objetivo que B1 viola. Ver `01-bugs-cv-b1-b2.md`.
3. **Mascota:** siempre `<Lumi />` del repo. Nunca copiar el SVG del prototipo.
4. **Iconos:** SVG inline, trazo de 2px, estilo feather, como los que ya hay en `AppShell.jsx`
   (`stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"`).

---

## 9. Las puertas: `SinDiagnostico` y `BloqueoPro`

El prototipo muestra siempre un usuario **Pro y con diagnóstico hecho**. El repo tiene dos puertas
delante de Ofertas, Ruta y CV:

```jsx
if (!listo) return <SinDiagnostico que="La lista de ofertas" />;   // sin diagnóstico
...
{esPro ? contenido : <BloqueoPro ...>{contenido}</BloqueoPro>}     // plan gratis
```

- `SinDiagnostico` **sí** se rediseña (pantalla 7 del handoff). Ver `08-puertas-y-estados-vacios.md`.
- `BloqueoPro` **no** se rediseña: se conserva tal cual envolviendo el contenido nuevo.

> ⚠ **Trampa nº 2.** `BloqueoPro` difumina y superpone a sus hijos. Dentro de él, un
> `position: sticky` o un drawer `position: fixed` se comportan mal. **Mitigación:** cuando la
> pantalla está bajo `BloqueoPro`, desactivar `sticky` y no montar el drawer. Es una condición
> sobre `esPro` que ya está disponible desde `useMotor()`.

---

## 10. Comandos de verificación

```powershell
npm --prefix lmi-prototype run verify
```

```powershell
npm --prefix lmi-prototype run lint
```

```powershell
npm --prefix lmi-prototype run build
```

`verify` encadena: `build-catalogo` → `check-tema` → `check-datos` → `check-graficos` →
`check-respaldo` → `check-mercado` → `check-store`. Línea base: **los tres pasan hoy**, antes de
tocar nada. Si uno falla al empezar, el entorno está mal, no el plan.

Chequeo individual más rápido mientras se itera sobre estilos:

```powershell
npm --prefix lmi-prototype run check:tema
```
