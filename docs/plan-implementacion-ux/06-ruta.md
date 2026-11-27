# 06 · Ruta de aprendizaje · roadmap y drawer

Depende de: [`02-tokens-y-store.md`](02-tokens-y-store.md).

Archivos: `src/pages/Ruta.jsx` (reescritura), `src/data/mercado.js` (una constante editorial).

Capturas: `15`, `16`, `17`.

> **Leer la §1 entera antes de escribir código.** El prototipo y el motor del producto no dicen lo
> mismo, y copiar el prototipo mete en el producto un consejo que el propio producto considera malo.

---

## 1. ⛔ Conflicto con el prototipo: los números del roadmap son mocks

### 1.1 Qué dice cada uno

El prototipo hardcodea `BASE_PCT = 54` y un tronco fijo de tres skills:

```js
const TRONCO = [
  { k: 'Docker',             pct: 16, horas: 7  },
  { k: 'Cloud (AWS/Azure)',  pct: 10, horas: 11 },
  { k: 'Node.js',            pct: 7,  horas: 8  },
];
```

El motor real (`src/lib/mercado.js`), con las 10 skills que el escáner detecta en el CV de Frank
y las ciudades por defecto:

| | Prototipo | `rutaDe('desarrollador-backend-jr', skillsFrank, ['Lima','Arequipa'], 6)` |
|---|---|---|
| Pasos del tronco | 3 | **2** |
| Paso 1 | Docker · +16 pts · 7 h | **Docker · +125 ofertas · llega a 76% · 7 h** |
| Paso 2 | Cloud · +10 pts · 11 h | **Cloud (AWS/Azure) · +30 ofertas · llega a 80% · 11 h** |
| Paso 3 | Node.js · +7 pts · 8 h | **no existe** |
| % de partida | 54% | **58%** |

### 1.2 Por qué Node.js no está, y por qué eso es correcto

```js
// src/data/mercado.js:52
export const EXCLUYENTES = [['Java', 'Node.js']];
```

> «Pares que no se recomiendan juntos: a quien ya sabe Java no se le propone Node.js para las
> mismas ofertas (§10.2).»

Frank sabe Java. `candidatos()` filtra Node.js **a propósito**. Pintarlo como paso del tronco sería
venderle 8 horas de estudio que, según el propio motor, no le desbloquean ofertas nuevas en ese rol.

### 1.3 La decisión

**El tronco se construye con `rutaDe()`. No se hardcodea nada.**

```js
const horasSemana = perfil?.tiempoSemanal ?? 6;
const tronco = rutaDe(rol, base, ciudades, horasSemana);   // 0 a 3 pasos
const pctHoy  = calc(rol, skills, ciudades).pct;
const pctFinal = tronco.length ? tronco[tronco.length - 1].pct : pctHoy;
```

`base` son las skills con las que se entró a la pantalla, no las de ahora: `Ruta.jsx:~70` ya lo
hace con `const [base] = useState(skills)` y explica por qué en un comentario. **Conservarlo.**

### 1.4 Consecuencia de diseño: el tronco tiene 0, 1, 2 o 3 nodos

El handoff dibuja tres filas de nodos. **El layout tiene que ser una lista, no tres filas fijas.**

| `tronco.length` | Qué se dibuja |
|---|---|
| 0 | Sin nodos. Mensaje: `Ya cumples todo lo que piden los avisos de {rol}. Mira las ramas: hay roles donde ya estás a medio camino.` |
| 1–3 | Un nodo por paso, en orden, conectados por el tronco |

El hito final (`AL COMPLETAR EL TRONCO`) solo se dibuja si `tronco.length > 0`.

Las ramas laterales se reparten entre las filas disponibles: con 2 nodos de tronco, 2 ramas a la
izquierda; la tercera baja o se omite. No forzar una rama por fila.

---

## 2. Las ramas también salen del motor

El prototipo hardcodea `RAMAS` con conteos que tampoco cuadran:

| Rol | Prototipo | Motor (`calc` + `candidatos`, skills de Frank, Lima+Arequipa) |
|---|---|---|
| Desarrollador Frontend Jr | «A 1 skill: React» · 412 ofertas | **A 2 skills: React, Figma** · 39% · **532** ofertas |
| Analista QA | «A 2 skills: Pruebas funcionales, Pruebas de API» · 298 | **A 4 skills** · 0% · **313** ofertas |
| Analista de Datos Jr | «A 2 skills: Power BI, Estadística» · 356 | **A 4 skills** · 8% · **847** ofertas |

Construir las ramas así:

```js
import { ROLES_MOTOR, PERFILES, nombreRol } from '../data/mercado.js';
import { calc, candidatos, totalDe } from '../lib/mercado.js';

const ramas = ROLES_MOTOR
  .filter((r) => r !== rol)
  .map((r) => {
    const falta = candidatos(r, skills);
    return {
      id: r,
      nombre: nombreRol(r),
      falta,
      ofertas: totalDe(r, ciudades),
      pct: calc(r, skills, ciudades).pct,
      tiene: (PERFILES[r] ?? []).flatMap((p) => p.s).filter((k, i, a) => skills.includes(k) && a.indexOf(k) === i),
    };
  })
  .sort((a, b) => a.falta.length - b.falta.length)   // más cerca primero
  .slice(0, 3);
```

Copy de la distancia: `A {n} skill|skills: {falta.join(', ')}` y `{ofertas} ofertas activas`.
Si `falta.length === 0`: `Ya calzas con este rol`.

Ordenarlas por cercanía hace que la rama más alcanzable quede arriba, que es lo que el diseño
quiere comunicar.

### 2.1 «SIGUIENTE NIVEL · Backend Semi-Senior»

**No existe en el catálogo.** `ROLES_MOTOR` solo tiene los cuatro roles junior, y no hay tabla de
alcance, ni ofertas, ni sueldos para semi-senior. El «233 ofertas activas · S/ 5,500 – 7,000» del
prototipo no está respaldado por ningún dato del repo.

Dos salidas, ambas aceptables:

**(a) Omitirlo.** Cero riesgo, cero datos inventados.

**(b) Mantenerlo como contenido editorial declarado**, con una constante nueva en `mercado.js`
marcada como tal y **sin conteo de ofertas**:

```js
// Contenido editorial: el catálogo solo cubre los cuatro roles junior, así que
// esta tarjeta NO sale del motor y no declara número de ofertas activas. Es
// orientación, no un dato de mercado. Si algún día entra semi-senior al
// catálogo, esto se borra y se deriva como las demás ramas.
export const SIGUIENTE_NIVEL = {
  'desarrollador-backend-jr': {
    nombre: 'Backend Semi-Senior',
    distancia: 'Con 1–2 años de experiencia',
    sueldo: 'S/ 5,500 – 7,000',
    falta: ['Microservicios', 'Testing con JUnit', 'CI/CD', 'Mensajería (colas)'],
    texto: 'El siguiente nivel después de 1 a 2 años como junior. Lo que cambia: diseñar servicios completos, probarlos y desplegarlos solos.',
  },
};
```

**Recomendada: (b)**, porque la tarjeta da contexto real de carrera, pero **sin el número de
ofertas**, que es lo único que sería una cifra falsa en una pantalla que vende honestidad.

> Si el PO insiste en el conteo, hay que meter semi-senior en `catalogo.json` y dejar que
> `check-mercado` lo valide como a los demás. Es trabajo de datos, no de UI: fuera de este plan.

---

## 3. Cabecera y leyenda

```
eti: RUTA DE APRENDIZAJE
h1:  Tu camino a {nombreRol(rol)}, y lo que hay más allá
sub: Hoy calzas con el {pctHoy}% de las ofertas. Cada paso del tronco suma ofertas;
     las ramas son roles a los que ya estás a medio camino. Toca cualquier nodo.
```

Leyenda, 5 ítems con su muestra de color:

| Texto | Muestra |
|---|---|
| Lo tienes | cuadro `var(--resalte)` |
| Siguiente paso | cuadro `var(--accent)` |
| Aprendiendo | cuadro blanco con `2px solid var(--accent)` |
| Pendiente | cuadro blanco con `1px solid var(--borde-campo)` |
| Otro rol | línea `2px dashed var(--borde-campo)` |

---

## 4. El grid del roadmap

Captura: `capturas/15-ruta-roadmap-arriba.jpg`, `capturas/16-ruta-roadmap-abajo.jpg`.

```css
display: grid;
grid-template-columns: minmax(150px, 1fr) 28px minmax(210px, 320px) 28px minmax(150px, 1fr);
```

Columna 3 = tronco. Columnas 2 y 4 = conectores. Columnas 1 y 5 = ramas.

- Segmentos verticales del tronco: `2px × 28px`, `background: var(--accent)`, en la columna 2 o
  centrados bajo cada nodo.
- Unión de una rama: `borderTop: '2px dashed var(--borde-campo)'` en su celda conectora.

**Filas, en orden:**

1. Nodo noche `TU META · {nombreRol(rol)}` — `background: var(--bg-noche)`,
   texto `var(--blanco-fijo)`, etiqueta en `var(--sobre-noche)`.
2. `LA BASE · YA LA TIENES` con chips de las skills del core del rol
   (`PERFILES[rol]` → las `s` más frecuentes, o `CANDIDATAS[rol]` ∩ `skills`).
   ✓ en `var(--resalte)` si la tiene, ○ con borde si falta.
3..n. Un nodo por paso de `tronco`.
n+1. Hito `AL COMPLETAR EL TRONCO · Calzas con el {pctFinal}% de {nombreRol(rol)}` —
   `background: var(--resalte)`, `color: var(--resalte-fg)`.

> Con menos de 3 pasos el grid tiene menos filas. Generar las filas con `.map()` sobre `tronco`,
> nunca escribir tres bloques a mano.

### 4.1 El nodo de skill

`<button>`, `padding: '16px 18px'`, `borderRadius: 18`, `transition: transform var(--duration)`,
hover `translateY(-2px)`.

| Estado | Fondo | Borde | Etiqueta |
|---|---|---|---|
| ya la sabe | `var(--resalte)` | — | `LO TIENES` + `Ya cuenta en tu diagnóstico` |
| siguiente (primer pendiente) | `var(--accent)`, texto `var(--accent-fg)` | halo `0 0 0 6px <halo índigo>` + `var(--sombra-cta)` | `SIGUIENTE` en `var(--lima-fija)` |
| aprendiendo | `var(--bg-surface)` | `2px solid var(--accent)` | `APRENDIENDO` |
| pendiente | `var(--bg-surface)` | `1px solid var(--borde-campo)` | `{horas} H` |

> El halo `rgba(75,59,255,.18)` es un literal: **no va en el JSX**. Usar el mismo token
> `--halo-escaner` del paso 04 (o uno hermano `--halo-nodo`) declarado en `tokens.css` con su
> gemelo oscuro. Alternativa sin token: `boxShadow: '0 0 0 6px var(--bg-elevated)'`, que da el
> mismo efecto de separación usando un token existente. **Recomendada: la alternativa**, es una
> línea y no añade tokens.

Línea de ganancia, 12.5px/600:
`+{paso.gana} ofertas · llegas a {paso.pct}%` — ambos de `rutaDe()`.

Si `paso.par === true`, añadir la nota que ya usa la pantalla actual:
`Esta y la siguiente van juntas: por separado ninguna de las dos desbloquea nada.`

---

## 5. Panel lateral (drawer)

Captura: `capturas/17-ruta-drawer-skill.jpg`.

### 5.1 Mecánica

- Overlay a pantalla completa con `background: var(--bg-overlay)`, entrada `fadeInOverlay`
  (ya existe en `componentes.css:1877`).
- Panel `position: fixed`, derecha, `width: min(440px, 100vw)`, altura completa,
  `background: var(--bg-surface)`, `boxShadow: var(--sombra-modal)`, entrada `drawerSlideIn`
  (ya existe, `componentes.css:1868`), `overflow: auto`.
- Cierre: botón ✕, clic en el overlay, **y tecla Escape**.
- `role="dialog"` + `aria-modal="true"` + `aria-labelledby` apuntando a su título.
- Al abrirlo, mover el foco al panel; al cerrarlo, devolverlo al nodo que lo abrió.

> **No montar el drawer cuando la pantalla está bajo `BloqueoPro`** (plan gratis): un `fixed`
> dentro del contenedor difuminado se sale del muro. Ver `00-reglas-del-repo.md` §9.

**Abrir cualquier panel marca el paso `ruta`** de la checklist.

### 5.2 Deep link desde Ofertas

`/ruta?skill=Docker` debe abrir el panel de Docker directamente. `useSearchParams` como en
`CV.jsx:107`:

```jsx
const [params] = useSearchParams();
useEffect(() => {
  const k = params.get('skill');
  if (k) setPanel({ tipo: 'skill', k });
}, [params]);
```

Si la skill del parámetro no está en el tronco ni es conocida, no abrir nada (y no romper).

### 5.3 Contenido · skill pendiente

```
eti:    SKILL DEL TRONCO
título: {skill}            ← var(--font-display), 30px
píldora: +{gana} ofertas · +{pct - pctAnterior} puntos de match · ~{horas} h
texto:   PORQUE[skill]
```

`PORQUE` ya existe en `src/data/mercado.js:503` y **cubre las 23 skills del catálogo**,
Docker y Cloud incluidas. No duplicarlo.

**`AVISOS QUE PASAN A «POSTULA HOY»`** — las ofertas del rol donde esa skill es la **única**
obligatoria que falta:

```js
const desbloquea = ordenarOfertas(rol, skills)
  .filter((m) => m.faltan.length === 1 && m.faltan[0] === skill);
```

Cada una: `{puesto} · {empresa}`, clicable → selecciona esa oferta y navega a `/ofertas`.

**`RECURSOS · GRATIS PRIMERO`** — `recursosDe(skill)` ordenados por `precio` ascendente.
`RECURSOS` ya existe (`mercado.js:533`) y cubre las 23 skills.

Cada recurso:

- Badge del tipo (`Video` / `Curso` / `Libro` / `Proyecto`) en caja noche
  (`background: var(--bg-noche)`, `color: var(--blanco-fijo)`), **como texto, sin emojis**.
  > `Ruta.jsx:11` tiene hoy `const ICONO = { Curso: '🎓', Video: '▶', ... }`. **Borrarlo.**
  > El handoff pide badge de texto.
- Título 13.5px/700, y `{tipo} · {plataforma} · {horas} h · ★ {rating}`.
- Precio: `Gratis` en `var(--resalte)` / `var(--resalte-fg)` si `precio === 0`, si no `S/ {precio}`
  exacto (**no** usar `soles()`: redondea a S/ 50 y un curso de S/ 39 mostrado como S/ 50 es una
  cifra falsa — el comentario de `Ruta.jsx:~38` ya lo explica).
- Enlace `Abrir ↗` con `enlaceDe(r)`, `target="_blank" rel="noopener noreferrer"`, y el texto
  oculto para lectores que ya existe (`<span className="visualmente-oculto">`).
- Píldora `Recomendado` si `r.rec`.

**Acciones del panel:**

| Botón | Qué hace |
|---|---|
| `Ya lo sé` | `guardarPerfilMotor({ skills: [...skills, k] })` → recalcula match, ofertas y ruta. Luego muestra `Ahora calzas con el {pct}% de las ofertas.` + enlace `Ver mis ofertas` |
| `Lo estoy aprendiendo` | `alternarAprendiendo(k)` — solo cambia la etiqueta del nodo |

`Ya lo sé` usa el `guardarPerfilMotor` que ya existe (`store.js:231`): la skill tiene que contar en
el diagnóstico, en el match de las ofertas y en el CV, no solo aquí.

### 5.4 Contenido · skill que ya tiene

```
{PORQUE[skill]}
Aparece en {n} de los {total} avisos        ← n = ofertasDe(rol).filter(o => o.req.some(r => r.k === skill)).length
[Ver dónde lo vi en mi CV]                  → /diagnostico?fuente={skill}
[Ya no lo sé (deshacer)]                    ← solo si la marcó con "Ya lo sé"
```

`/diagnostico?fuente=X` lo lee `Diagnostico.jsx` y abre la fase `revisar` con esa caja desplegada
(`diag.fuenteAbierta`). Si no hay diagnóstico rehecho, lleva al resultado: nunca a una pantalla vacía.

### 5.5 Contenido · rama / rol

```
eti:     OTRO ROL CON TU PERFIL   (o SIGUIENTE NIVEL)
título:  {nombre}
píldora: {ofertas} ofertas activas · {sueldo}      ← omitir el conteo en SIGUIENTE_NIVEL
texto:   descripción del rol
chips:   YA TIENES (lima)  ·  TE FALTA (contorno)
acción:  Preguntar a Lumi por este rol
```

### 5.6 «Preguntar a Lumi por este rol» · no autoenviar

El chat del repo (`src/pages/Chat.jsx`) no es una simulación: llama a la API, pasa por
`registrarConsulta()` y **consume una consulta del plan gratis**. Autoenviar la pregunta gastaría
la cuota del usuario sin que él la pulse.

**Implementación:** navegar a `/chat` dejando la pregunta **escrita en el input**, sin enviar.

```jsx
navigate(`/chat?q=${encodeURIComponent(`¿Qué necesito para pasar a ${nombre}?`)}`);
```

y en `Chat.jsx`, al montar, precargar el input desde `?q=` (una sola vez, limpiando el parámetro
después para que un refresh no lo repita). **No** llamar a `enviar()`.

---

## Criterios de aceptación

- [ ] El tronco tiene **2** nodos con el CV de Frank (Docker y Cloud), **no 3**.
- [ ] En ningún sitio aparece Node.js como paso del tronco.
- [ ] Docker dice `+125 ofertas · llegas a 76%` y `7 H`; Cloud `+30 ofertas · llegas a 80%` y `11 H`
      (o lo que devuelva `rutaDe()` si cambian las skills; **lo que no vale es un número escrito a mano**).
- [ ] La cabecera dice el `pctHoy` que devuelve `calc()`, el mismo que muestra el diagnóstico.
- [ ] El hito final dice el `pct` del último paso del tronco.
- [ ] Marcando Docker con «Ya lo sé», al volver a entrar el tronco tiene **1** nodo y los
      porcentajes del diagnóstico y de las ofertas han subido.
- [ ] Con un perfil que ya sabe todo, el tronco sale vacío y aparece el mensaje de §1.4, sin hueco roto.
- [ ] Las ramas muestran los roles reales con su distancia y su conteo de `totalDe()`.
- [ ] `SIGUIENTE_NIVEL` (si se implementa) **no** declara número de ofertas activas.
- [ ] El drawer abre con clic en cualquier nodo, cierra con ✕, overlay y **Escape**.
- [ ] El foco entra al drawer al abrirlo y vuelve al nodo al cerrarlo.
- [ ] Abrir cualquier panel marca el paso `ruta` (checklist a 4 de 5).
- [ ] `/ruta?skill=Docker` abre el panel de Docker directamente.
- [ ] `/ruta?skill=Inexistente` no abre nada y no rompe la página.
- [ ] Los recursos salen ordenados con los gratis primero y los precios exactos (S/ 45, no S/ 50).
- [ ] **No hay emojis** en los badges de tipo de recurso.
- [ ] «AVISOS QUE PASAN A POSTULA HOY» de Docker lista solo las ofertas donde Docker es la única
      obligatoria que falta, y al pulsarlas se abre esa oferta en `/ofertas`.
- [ ] «Preguntar a Lumi por este rol» deja la pregunta escrita en el chat **sin enviarla** y sin
      descontar consultas.
- [ ] Con plan gratis el drawer **no** se monta y `BloqueoPro` se ve correcto.
- [ ] Revisado en tema claro y oscuro: el nodo noche y el hito lima se ven bien en los dos.

## Verificación

```powershell
npm --prefix lmi-prototype run verify
```

```powershell
npm --prefix lmi-prototype run lint
```

```powershell
npm --prefix lmi-prototype run build
```
