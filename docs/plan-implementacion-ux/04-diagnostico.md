# 04 · Mi diagnóstico (B3 + escáner + revisar + resultado)

Depende de: [`02-tokens-y-store.md`](02-tokens-y-store.md).

**La pantalla más grande del plan.** Conviene partirla en cuatro commits, uno por fase.

Archivos: `src/pages/Diagnostico.jsx` (reescritura grande), `src/data/cv_frank.js` (datos nuevos),
`src/pages/DiagnosticoResultado.jsx` (ajuste menor).

Capturas: `02`, `03`, `04`, `05`, `06`, `06b`, `07`.

---

## 0. Decisión de rutas: NO fusionar con `DiagnosticoResultado`

El handoff describe cuatro fases, la última de las cuales (`resultado`) ya es una página aparte:
`src/pages/DiagnosticoResultado.jsx`, en la ruta `/diagnostico/resultado`.

**Mantener las dos rutas.** Razones:

- `AppShell.rutaDe()` (`AppShell.jsx:~148`) manda a `/diagnostico/resultado` cuando ya hay
  diagnóstico, para que mirarlo no consuma el cupo del mes (§7.8 del plan de producto).
- `destinoTrasLogin()` (`src/lib/motor.js`) y el guard `SoloInvitados` de `App.jsx` dependen de ello.
- `Diagnostico.jsx:~137` ya redirige con `ir('/diagnostico/resultado', { replace: true })`.

Colapsarlas toca cuatro archivos sin ganancia visible para el usuario. El rediseño de la fase
`resultado` se hace **dentro de `DiagnosticoResultado.jsx`**, y `diag.fase` solo gobierna
`subir | escaneando | revisar`.

---

## 1. Stepper: 3 pasos con significado

Hoy (`Diagnostico.jsx:20`): `['1','Tu perfil'], ['2','Tu meta'], ['3','Tu diagnóstico']`.

Pasa a:

```js
const PASOS = [['1', 'Tu CV'], ['2', 'Lo que encontré'], ['3', 'Tu match']];
```

La carga deja de ser un paso propio: `subir` y `escaneando` son **ambos el paso 1**.

```js
const stepIdx = fase === 'subir' || fase === 'escaneando' ? 1 : fase === 'revisar' ? 2 : 3;
```

Grid: `repeat(auto-fit, minmax(min(100%, 160px), 1fr))`.
Conservar el `aria-current="step"` que ya tiene el componente.

### Título según la fase

```js
const TITULO = {
  subir:      `${nombre}, veamos con cuántas ofertas calzas hoy`,
  escaneando: `${nombre}, veamos con cuántas ofertas calzas hoy`,
  revisar:    'Esto es lo que encontré en tu CV',
  resultado:  `${nombre}, este es tu punto de partida`,
};
```

`nombre` = primer nombre de `usuario.nombre`.

---

## 2. Datos nuevos en `src/data/cv_frank.js`

El escáner necesita, por cada skill: la clave, la cita del CV donde aparece, y la posición
vertical relativa (0–1) dentro de la hoja. Va en `cv_frank.js` porque es **datos del CV**, no de
mercado.

```js
// Lo que el "lector de PDF" detecta en el CV de Frank, con la frase exacta
// donde lo vio y su posición vertical en la hoja (0 = arriba, 1 = abajo).
// En producción las tres cosas las da el parser; aquí van fijas porque el
// no-objetivo del plan es parsear PDF de verdad.
export const SKILLS_DETECTADAS = [
  { k: 'Spring Boot',       y: 0.17, fuente: 'Perfil: «…desarrollo de aplicaciones web utilizando Spring Boot, Angular y bases de datos relacionales».' },
  { k: 'APIs REST',         y: 0.38, fuente: 'Proyecto de cadena de suministros: «Implementé una API REST con Spring Boot, aplicando arquitectura por capas».' },
  { k: 'TypeScript',        y: 0.40, fuente: 'Proyecto de cadena de suministros: «…interfaz modular y reactiva con Angular (TypeScript)».' },
  { k: 'SQL',               y: 0.44, fuente: 'Proyecto de cadena de suministros: «Modelé e implementé el esquema relacional en MySQL».' },
  { k: 'HTML y CSS',        y: 0.51, fuente: 'Proyecto domótico: «Desplegué una interfaz usando HTML, CSS y JavaScript».' },
  { k: 'JavaScript',        y: 0.55, fuente: 'Proyecto domótico: «Desplegué una interfaz usando HTML, CSS y JavaScript».' },
  { k: 'Python',            y: 0.59, fuente: 'Proyecto domótico: «Implementé el Backend con Python y el API Cloud Speech-to-text de Google».' },
  { k: 'Java',              y: 0.73, fuente: 'Habilidades técnicas · Lenguajes: «Java, TypeScript/JavaScript, Python, SQL».' },
  { k: 'Git',               y: 0.80, fuente: 'Habilidades técnicas · Herramientas: «PostgreSQL, MySQL, Git, Docker (conceptos)».' },
  { k: 'Inglés intermedio', y: 0.92, fuente: 'Idiomas: «Inglés (Intermedio B1 – en formación activa)».' },
];

// Docker va aparte: el CV dice "Docker (conceptos)", que no es haberlo usado.
// Solo cuenta si el estudiante confirma que lo usó en un proyecto.
export const DOCKER_DUDA = {
  k: 'Docker',
  y: 0.82,
  pregunta: 'Tu CV dice «Docker (conceptos)». ¿Lo usaste en algún proyecto?',
  nota: 'Solo cuento lo que puedas defender en una entrevista.',
};

// Lo que se ofrece marcar a mano: no está en el CV, pero el estudiante puede saberlo.
export const SKILLS_SUGERIDAS = ['Node.js', 'Cloud (AWS/Azure)', 'React', 'Pruebas de API'];
```

> `Spring Boot` **no** está en `SKILLS_OFRECIDAS` y eso está bien. Ver `00-reglas-del-repo.md` §7:
> no mueve el `%` global pero sí cuenta como deseable cumplida en la oferta `b1`. No filtrarla.

Estos tres objetos son datos, no colores: no hay riesgo con `check-tema`.

---

## 3. Fase `subir` — B3: aceptar arrastrar

Captura: `capturas/03-diagnostico-subir-dropzone.jpg`.

### 3.1 El defecto B3

`Diagnostico.jsx` hoy dice «Arrastra tu CV» pero **no tiene `onDragOver` ni `onDrop`**. El texto
promete algo que el componente no hace.

### 3.2 La zona de carga

Un `<div role="button" tabIndex={0}>`, no un `<button>`: dentro va un `<input type="file">` oculto
y un control dentro de otro es HTML inválido (el mismo razonamiento que el comentario de
`RadioCard` en `Diagnostico.jsx:56`).

```jsx
<div
  role="button"
  tabIndex={0}
  onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
  onDragLeave={() => setArrastrando(false)}
  onDrop={(e) => { e.preventDefault(); setArrastrando(false); validar(e.dataTransfer.files?.[0]); }}
  onClick={() => archivoRef.current?.click()}
  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); archivoRef.current?.click(); } }}
  style={{
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
    textAlign: 'center', padding: '52px 24px', borderRadius: 24, cursor: 'pointer',
    transition: 'all var(--duration) var(--ease-out)',
    border: arrastrando ? '2px solid var(--accent)' : '2px dashed var(--borde-campo)',
    background: arrastrando ? 'var(--bg-surface)' : 'var(--bg-elevated)',
    transform: arrastrando ? 'scale(1.01)' : 'none',
  }}
>
```

`e.preventDefault()` en `onDragOver` es **obligatorio**: sin él el navegador no dispara `drop`.

`arrastrando` es estado local del componente (`useState`), no del store: no sobrevive a nada ni
le interesa a nadie más.

### 3.3 Copy

| Estado | Título (18px/700) |
|---|---|
| normal | `Suelta tu CV aquí` |
| arrastrando | `Suéltalo, ya lo leo` |

Subtítulo fijo, 14px, `var(--text-secondary)`:
`o haz clic para elegirlo · PDF, hasta 5 MB · solo lo uso para tu diagnóstico`

Círculo de 60px arriba: `background: var(--bg-surface)`, `border: 1px solid var(--linea)`,
`borderRadius: '50%'`, icono feather `upload` de 2px en `var(--accent)`.

Enlace debajo: `¿No tienes tu CV a la mano?` + botón
`Probar con el CV de ejemplo de Frank` (14px/700, `var(--accent)`).

### 3.4 Validación y errores

```js
const MAX_MB = 5;   // ya existe en Diagnostico.jsx:17

const validar = (f) => {
  if (!f) return;
  if (f.type && f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) {
    setDiag({ error: 'Por ahora solo leo PDF. Exporta tu CV como PDF y vuelve a subirlo.' });
    return;
  }
  if (f.size > MAX_MB * 1024 * 1024) {
    setDiag({ error: `Tu archivo pesa ${(f.size / 1048576).toFixed(1)} MB. Sube uno de hasta ${MAX_MB} MB.` });
    return;
  }
  iniciarEscaneo(f.name);
};
```

Caja de error: `background: var(--alerta-bg)`, `color: var(--alerta-fg)`, 14px/600,
`borderRadius: 14`, `padding: '12px 16px'`. Añadirle `role="alert"`.

> `--alerta-fg` sobre `--alerta-bg` es el par que el sistema ya usa para esto. **No** usar
> `--alerta` como color de texto: el comentario de `tokens.css:85` avisa de que da 2.82:1 sobre blanco.

### 3.5 Pendientes de producción (documentar, no implementar)

Dejar un comentario en el código con los tres casos que el handoff marca como no cubiertos:
PDF escaneado sin texto, 0–2 skills detectadas, y error de red con reintento.

---

## 4. Fase `escaneando` — el escáner en vivo

Captura: `capturas/04-diagnostico-escaneando.jpg`. Es la pantalla con más piezas móviles.

### 4.1 Honestidad: esto es una ilusión de trabajo

**Anotarlo en el código, no esconderlo.** No hay parseo real de PDF: el progreso es un temporizador
de 5 s sobre datos fijos. El propio handoff advierte que el *labor illusion* solo funciona con
trabajo real detrás.

```jsx
// OJO: no hay parseo real de PDF (no-objetivo del plan). Esto es un
// temporizador de 5 s sobre SKILLS_DETECTADAS, que son fijas. Cuando exista
// parser, `progreso` debe reflejar su avance real: una barra que miente es
// peor que no tener barra. El mínimo visible de ~5 s se mantiene.
```

### 4.2 El temporizador

```js
const iniciarEscaneo = (nombre) => {
  clearInterval(tRef.current); clearTimeout(t2Ref.current);
  setDiag({ archivo: nombre, fase: 'escaneando', progreso: 0, error: '', fuenteAbierta: null });
  const t0 = Date.now();
  tRef.current = setInterval(() => {
    const p = Math.min(1, (Date.now() - t0) / 5000);
    setDiag({ progreso: p });
    if (p >= 1) {
      clearInterval(tRef.current);
      t2Ref.current = setTimeout(() => setDiag({
        fase: 'revisar',
        detectadas: SKILLS_DETECTADAS,
        removidas: [],
        dockerResp: null,
      }), 450);
    }
  }, 50);
};

useEffect(() => () => { clearInterval(tRef.current); clearTimeout(t2Ref.current); }, []);
```

El `useEffect` de limpieza es obligatorio: sin él, navegar a otra sección a mitad del escaneo deja
un `setInterval` escribiendo en el store para siempre.

**`prefers-reduced-motion`:** si está activo, saltar directamente a `fase: 'revisar'` tras ~600 ms
sin animar la línea ni las marcas.

```js
const menosMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
```

**Al montar**, si el estado persistido trae `fase: 'escaneando'`, volver a `'subir'`:

```jsx
useEffect(() => {
  if (diag.fase === 'escaneando') setDiag({ fase: 'subir', progreso: 0 });
}, []);  // solo al montar
```

### 4.3 Layout

`display: grid`, `gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))'`,
`gap: 28`, `alignItems: 'start'`.

### 4.4 Columna izquierda · la miniatura

Contenedor: `position: relative`, `height: 440`, `background: var(--blanco-fijo)`,
`border: 1px solid var(--linea)`, `borderRadius: 16`, `boxShadow: var(--sombra-panel)`,
`padding: '22px 20px'`, `overflow: 'hidden'`, `fontSize: 6.6`, `lineHeight: 1.5`.

> Es papel, como el documento del CV: `--blanco-fijo`, no `--bg-surface`. En tema oscuro una hoja
> que se vuelve morada no se lee como una hoja. El texto dentro: `var(--text-secondary)` funciona
> en los dos temas sobre blanco… **no**: en oscuro `--text-secondary` es `#B3AEE0`, ilegible sobre
> blanco. Usar `var(--lumi-linea)`… tampoco (se invierte). **Lo correcto:** darle a la miniatura
> los mismos colores fijos que usa `cv-documento.css` (`.cv-hoja`), reutilizando esa clase o
> creando `.cv-miniatura` en `cv-documento.css`, que es el archivo exento del escaneo de tema por
> ser papel. **No** escribir el hex en el JSX.

Contenido: el texto real del CV, sacado de `CV_FRANK_RAW`, maquetado en pequeño. No inventar texto.

**Encima van tres capas**, todas `position: absolute`:

1. **Línea de escaneo** — `height: 2`, `background: var(--accent)`, `width: '100%'`,
   `top: ${progreso * 100}%`, `boxShadow: '0 0 14px 2px <halo índigo>'`.
   El halo es `rgba(75,59,255,.55)`: literal `rgba` en JSX → **rompe `check-tema`**.
   Ponerlo como clase en `cv-documento.css` (exento) o añadir un token
   `--halo-escaner` a `tokens.css` con su gemelo oscuro. **Recomendado: token.**
2. **Velo de lo leído** — `top: 0`, `height: ${progreso * 100}%`, degradado vertical de
   transparente a índigo al 10%. Mismo problema de literal: misma solución.
3. **Marcas** — por cada skill con `y <= progreso`, una píldora a la derecha, a `top: ${y*100}%`:
   11px/700, `background: var(--resalte)`, `color: var(--resalte-fg)`, `className="animate-pop"`.
   La de Docker (`y: 0.82`) sale como `Docker ?` en `var(--alerta-bg)` / `var(--alerta-fg)`,
   porque el CV dice «conceptos».

### 4.5 Columna derecha · las 4 etapas

Nombre del archivo arriba (`CV · {archivo}`, 13px, secundario), luego
`Lumi está leyendo tu CV` (`var(--font-display)`, 22px).

```js
const ETAPAS = (n) => [
  { hasta: 0.20, t: 'Leyendo tu CV · 2 páginas' },
  { hasta: 0.78, t: `Detectando skills · ${n} encontradas` },
  { hasta: 0.90, t: 'Comparando con 35 roles del mercado',
    hecho: 'Tu perfil se parece más a Desarrollador Backend Jr' },
  { hasta: 1.00, t: 'Cruzando con el mercado',
    hecho: `Cruzando con ${T} ofertas activas en ${ciudad}` },
];
```

`T` y `ciudad` **salen de `totalDe(rol, diag.ciudades)`**, no del 581 hardcodeado del prototipo.

Punto de 22px por etapa:

| Estado | Punto |
|---|---|
| hecha | `background: var(--resalte)`, «✓» en `var(--resalte-fg)` |
| activa | `background: var(--accent)` |
| pendiente | `border: 2px solid var(--borde-campo)`, transparente |

Debajo: `SKILLS ENCONTRADAS · {n}` con los chips apareciendo con `.animate-pop`
(`var(--accent)` / `var(--accent-fg)`), barra de progreso de 8px (`.barra`), y el enlace
`Cancelar y elegir otro archivo` → vuelve a `fase: 'subir'` limpiando los temporizadores.

---

## 5. Fase `revisar`

Capturas: `capturas/05-diagnostico-revisar.jpg`, `06-diagnostico-revisar-chip-fuente.jpg`,
`06b-diagnostico-donde-vi-detalle.png`.

Layout: `grid`, `repeat(auto-fit, minmax(min(100%, 340px), 1fr))`, `gap: 28`.

### 5.1 Tarjeta izquierda

Título: `Encontré {n} skills en tu CV`
Subtítulo: `Toca una para ver dónde la vi. Quita las que no reconozcas.`
Botón secundario: `Cambiar archivo` → `fase: 'subir'`.

**Chips detectadas:**

| Estado | Estilo |
|---|---|
| activa | `background: var(--accent)`, `color: var(--accent-fg)` |
| seleccionada | lo anterior + `border: 3px solid var(--resalte)` |
| quitada | `background: var(--bg-surface)`, `border: 1px dashed var(--borde-campo)`, `textDecoration: 'line-through'`, `color: var(--text-secondary)` |

Al tocar una chip se abre **debajo del grupo de chips** (no dentro del flujo que empuje la página)
la caja «DÓNDE VI {SKILL}»:

- `background: var(--bg-elevated)`, `borderRadius: 16`, `padding: 16`.
- Etiqueta `DÓNDE VI {SKILL.toUpperCase()}` 11px/800 `var(--accent)`.
- La cita de `SKILLS_DETECTADAS[i].fuente` en cursiva.
- Acción: `No lo sé usar: quitar {skill}` / `Volver a incluir {skill}`.

**Caja de Docker** (siempre visible, aparte de los chips):

```
Tu CV dice «Docker (conceptos)». ¿Lo usaste en algún proyecto?
Solo cuento lo que puedas defender en una entrevista.
[Sí, lo usé]  [Solo conceptos]
```

Solo `Sí, lo usé` (`dockerResp: 'si'`) suma `Docker` a las skills finales.

**«¿También sabes…?»**

```
¿También sabes…?
No las vi en tu CV. Márcalas solo si las has usado.
[+ Node.js] [+ Cloud (AWS/Azure)] [+ React] [+ Pruebas de API]
```

Marcadas pasan a `✓ {skill}` en `var(--accent)` / `var(--accent-fg)` y entran en `diag.extra`.

### 5.2 Tarjeta derecha

**«TU CV APUNTA A»** — caja `border: 2px solid var(--accent)`, `borderRadius: 16`:

- `Desarrollador Backend Jr` (nombre del rol, vía `nombreRol(rol)`)
- `Spring Boot, APIs REST y SQL pesan más en tus proyectos`
- píldora `Sugerido` en `var(--resalte)` / `var(--resalte-fg)`
- enlace `¿Te interesa otro rol? Míralo en tu ruta` → `navigate('/ruta')`

**«¿DÓNDE BUSCAS?»** — chips de ciudad con su conteo real:

```jsx
import { CIUDADES_DIAG } from '../data/mercado.js';
import { totalDe } from '../lib/mercado.js';
// chip: `${ciudad} · ${totalDe(rol, [ciudad])}`
```

Da `Lima · 581`, `Arequipa · 114`, `Trujillo · 78`, `Remoto · 114`: **los mismos números del
prototipo, pero calculados**. No escribirlos a mano.

**Si no hay ninguna ciudad marcada:**

- aviso: `Elige al menos una ciudad para compararte con su mercado.`
- CTA deshabilitado (`background: var(--accent-apagado)`, `color: var(--accent-apagado-fg)`)
  con el texto `Elige una ciudad para continuar`.

**CTA:** `Ver mi diagnóstico →`

### 5.3 Qué se guarda al pulsar el CTA

```js
const finales = [
  ...diag.detectadas.map((d) => d.k).filter((k) => !diag.removidas.includes(k)),
  ...(diag.dockerResp === 'si' ? ['Docker'] : []),
  ...diag.extra,
];

guardarPerfilMotor({
  modoEntrada: 'cv',
  cvParseado: diag.archivo,
  skills: Array.from(new Set(finales)),
  rolObjetivo: rol,
  ciudades: diag.ciudades,
});
guardarDiagnostico({ fecha: Date.now(), ...calc(rol, finales, diag.ciudades), rol, ciudades: diag.ciudades });
marcarPaso('cv');
setDiag({ fase: 'resultado' });
navigate('/diagnostico/resultado');
```

Respetar la forma de `diagnostico` que ya usa el repo (`{ fecha, pctHoy, nHoy, total, camino, rol, ciudades }`,
`store.js:40`) — leer `DiagnosticoResultado.jsx` antes de escribir este objeto y **no cambiar su forma**,
o se rompen el chat, las ofertas y la ruta.

`guardarDiagnostico` consume el cupo mensual en plan gratis: eso es intencionado (§7.8) y no se toca.

---

## 6. Fase `resultado` (en `DiagnosticoResultado.jsx`)

Captura: `capturas/07-diagnostico-resultado.jpg`.

Grid `auto-fit`. **Todas las cifras salen de `calc()` y `rutaDe()`.**

### 6.1 Tarjeta noche (izquierda)

`background: var(--bg-noche)`, `borderRadius: 28`, `padding: 32`, texto `var(--sobre-noche)`.

Anillo de 132px:

```jsx
background: `conic-gradient(var(--lima-fija) ${pct * 3.6}deg, var(--borde-noche) 0)`
```

con un centro de 104px en `var(--bg-noche)` y `{pct}%` en `var(--font-display)` 38px/800,
`color: var(--blanco-fijo)`.

> `--lima-fija`, `--borde-noche` y `--blanco-fijo` y no `--resalte`/`--linea`: dentro de una
> tarjeta noche el lima tiene que seguir siendo lima en los dos temas. El bloque «Lima fija» de
> `tokens.css:36` explica por qué.

Textos:

```
TU MATCH CON EL MERCADO
Calzas con {N} de {T} ofertas de {nombreRol(rol)}
en {ciudades.join(' y ')} · cumples todas sus obligatorias
```

Caja interior (`background: var(--borde-noche)`, `borderRadius: 16`):

```
Lo que más te abre puertas
{paso.skill}: +{paso.gana} ofertas en unas {paso.horas} horas
```

donde `paso = rutaDe(rol, skills, ciudades, horasSemana)[0]`. Con los datos de Frank sale
**Docker: +125 ofertas en unas 7 horas** — no el «+83» del prototipo. Es el número correcto.
Si `rutaDe()` devuelve lista vacía (ya lo sabe todo), ocultar la caja entera.

CTAs:

| Botón | Estilo | Destino |
|---|---|---|
| `Ver mis {k} ofertas para postular hoy` | `background: var(--lima-fija)`, `color: var(--sobre-lima-fija)` | `/ofertas` |
| `Ver mi ruta` | contorno `1px solid var(--sobre-noche)`, texto `var(--blanco-fijo)` | `/ruta` |

`k` = número de ofertas cargadas donde no falta ninguna obligatoria:
`ordenarOfertas(rol, skills).filter((m) => m.faltan.length === 0).length`.

### 6.2 Tarjeta derecha

```
Tu perfil para este diagnóstico
[chips ✓ de cada skill, en var(--resalte) / var(--resalte-fg)]
Leído de {archivo} · {fecha}
[Subir otra versión de mi CV]  → /diagnostico?rehacer=1
```

El enlace `?rehacer=1` ya está soportado por `Diagnostico.jsx:~110`.

---

## Criterios de aceptación

**Fase subir**
- [ ] Arrastrar un PDF sobre la zona la pone en borde sólido `--accent`, fondo `--bg-surface`,
      `scale(1.01)` y el título cambia a «Suéltalo, ya lo leo».
- [ ] Soltarlo inicia el escaneo.
- [ ] Salir con el ratón sin soltar devuelve la zona a su estado normal.
- [ ] Soltar un `.png` muestra «Por ahora solo leo PDF…» y **no** inicia el escaneo.
- [ ] Soltar un PDF de >5 MB muestra el peso real con un decimal y **no** inicia el escaneo.
- [ ] Clic en la zona abre el selector de archivos. Enter y Espacio con foco también.
- [ ] «Probar con el CV de ejemplo de Frank» funciona.

**Fase escaneando**
- [ ] Dura ~5 s y la línea baja de 0 a 100% de la miniatura.
- [ ] Las marcas van apareciendo **en orden de `y`** conforme la línea las pasa, con `lmiPop`.
- [ ] `Docker ?` aparece en coral a la altura 0.82, no en lima.
- [ ] Las 4 etapas cambian de pendiente → activa → hecha en los umbrales 20/78/90/100.
- [ ] La etapa 4 dice el total real de ofertas de las ciudades elegidas, no «581» fijo.
- [ ] «Cancelar y elegir otro archivo» vuelve a `subir` y **detiene** el temporizador.
- [ ] Navegar a otra sección a mitad del escaneo no deja temporizadores vivos
      (comprobable: no hay warnings de React ni escrituras al store después).
- [ ] Con `prefers-reduced-motion: reduce` no hay línea animada ni pops, y se llega a `revisar`.
- [ ] Recargar durante el escaneo deja la pantalla en `subir`.
- [ ] La miniatura se lee en tema claro **y** oscuro (sigue siendo papel blanco con texto oscuro).

**Fase revisar**
- [ ] Salen 10 chips.
- [ ] Tocar una la marca con borde lima de 3px y abre la caja con **su** cita, sin empujar la página.
- [ ] «No lo sé usar: quitar X» la tacha y la saca del cómputo; «Volver a incluir X» la recupera.
- [ ] La caja de Docker ofrece las dos respuestas; solo «Sí, lo usé» suma Docker.
- [ ] Las 4 sugeridas se marcan y desmarcan y entran en el cómputo.
- [ ] Los chips de ciudad muestran 581 / 114 / 78 / 114 **calculados** con `totalDe()`.
- [ ] Deseleccionar todas las ciudades deshabilita el CTA y muestra el aviso.
- [ ] El CTA guarda perfil + diagnóstico, marca el paso `cv` de la checklist y navega al resultado.

**Fase resultado**
- [ ] El anillo y el `{pct}%` coinciden con `calc(rol, skills, ciudades).pct`.
- [ ] «Calzas con N de T» usa los `N` y `T` de `calc()`.
- [ ] La caja «Lo que más te abre puertas» usa `rutaDe()[0]`: con Frank, Docker / +125 / 7 horas.
- [ ] Los dos CTA navegan.
- [ ] «Subir otra versión de mi CV» lleva a `/diagnostico?rehacer=1` y permite rehacerlo.
- [ ] La tarjeta noche se ve igual en tema claro y oscuro (lima sigue siendo lima).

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
