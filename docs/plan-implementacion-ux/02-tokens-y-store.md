# 02 · Tokens y store

Base de los pasos 03 a 08. **Sin este paso ninguno de los siguientes compila.** No cambia nada
visible: al terminarlo la app se ve exactamente igual que antes. Eso es lo correcto.

Archivos: `src/theme/tokens.css` y `src/store.js`.

---

## Parte A · Tokens nuevos

### A.1 La decisión de fondo: cuáles son "papel" y cuál es "interfaz"

`src/theme/cv-documento.css` es una hoja **de papel simulado**: fondo `#ffffff` fijo, texto
`#111827` fijo, su propia pila tipográfica del sistema y un `@media print`. Es
theme-independent **a propósito** — un papel no tiene tema claro ni oscuro. Ese archivo no lo
escanea `check-tema` (solo mira `componentes.css`), por eso hoy tiene literales.

De los seis colores que pide el handoff, **cuatro son papel y uno es interfaz**:

| Token | Qué pinta | ¿Papel? |
|---|---|---|
| `--cv-pendiente` | bloque del documento con mejora lista | papel |
| `--cv-confirmar` | bloque del documento pendiente de confirmar | papel |
| `--cv-aplicada` | bloque del documento ya aplicado | papel |
| `--cv-keyword` | resalte de keyword dentro del documento | papel |
| `--match-ok-bg` | caja «Cómo calzas» al 100%, en Ofertas | **interfaz** |
| `--punto-vacio` | punto pendiente de la checklist | **ya existe** como `--sobre-noche` (#D6D3F5) |

Los de papel llevan **el mismo valor en claro y en oscuro**, igual que el trío
`--lima-fija` / `--sobre-lima-fija` / `--blanco-fijo` que ya existe por la misma razón
(`tokens.css:36-45`). Así se cumple la paridad que exige `check-tema` **y** el documento sigue
legible en tema oscuro.

`--punto-vacio` **no se añade**: ya existe. Usar `var(--sobre-noche)`.

### A.2 Qué escribir en `tokens.css`

En `:root`, después del bloque «Lima fija»:

```css
  /* ── Papel del CV ──
     El documento de "Adaptar mi CV" simula una hoja impresa: fondo blanco fijo
     y texto oscuro fijo en los dos temas (ver cv-documento.css). Sus resaltes
     tienen que valer lo mismo en claro y en oscuro por el mismo motivo que
     --lima-fija: son el color del papel, no el del tema. Un literal en JSX
     rompería check-tema, así que viven aquí. */
  --cv-pendiente: #EFE9FF;   /* mejora lista · texto papel 15.01:1 */
  --cv-confirmar: #FFF1EC;   /* pendiente de confirmar · 16.09:1 */
  --cv-aplicada:  #EAF7E0;   /* aplicada · 15.95:1 */
  --cv-keyword:   #DDF3C8;   /* keyword resaltada · --resalte-fg 10.23:1 */

  /* Caja "Cómo calzas" cuando el match es 100%. Esta SÍ es interfaz: va sobre
     --bg-surface, así que cambia con el tema. */
  --match-ok-bg:  #F1FADF;
```

En `[data-theme="dark"]`, en la misma posición relativa:

```css
  /* Mismos valores que en claro: ver el bloque "Papel del CV" de :root. */
  --cv-pendiente: #EFE9FF;
  --cv-confirmar: #FFF1EC;
  --cv-aplicada:  #EAF7E0;
  --cv-keyword:   #DDF3C8;

  --match-ok-bg:  #27340F;   /* --text-primary 12.06:1 · --dato-4 10.23:1 */
```

### A.3 Contrastes ya verificados

No hay que recalcularlos, pero sí respetar la última fila:

| Par | Ratio | Veredicto |
|---|---|---|
| texto papel `#111827` sobre `--cv-pendiente` | 15.01:1 | ✓ |
| texto papel `#111827` sobre `--cv-confirmar` | 16.09:1 | ✓ |
| texto papel `#111827` sobre `--cv-aplicada` | 15.95:1 | ✓ |
| `--resalte-fg` sobre `--cv-keyword` | 10.23:1 | ✓ |
| `--text-primary` sobre `--match-ok-bg` (claro) | 16.17:1 | ✓ |
| `--text-primary` sobre `--match-ok-bg` (oscuro) | 12.06:1 | ✓ |
| `--dato-4` sobre `--bg-surface` (tarjeta de lista) | 4.80:1 | ✓ |
| `--alerta-fg` sobre `--bg-surface` | 5.97:1 | ✓ |
| **`--dato-4` sobre `--match-ok-bg` (claro)** | **4.45:1** | ✗ **no usar** |

> ⚠ Dentro de la caja `--match-ok-bg` **no** usar `--dato-4` para texto: se queda en 4.45:1.
> Usar `--resalte-fg` (11.24:1). `--dato-4` sí vale sobre `--bg-surface` en las tarjetas de lista.

### A.4 Animación nueva

`lmiPop` no existe. Añadirla a `src/theme/global.css`, junto a `fadeInUp` y `scaleIn`:

```css
@keyframes lmiPop {
  0%   { transform: scale(.6);  opacity: 0; }
  70%  { transform: scale(1.08); }
  100% { transform: scale(1);   opacity: 1; }
}
.animate-pop { animation: lmiPop 350ms var(--ease-out) both; }
```

Y detenerla con el resto en el bloque de reducir movimiento que ya existe en `global.css:10`.
`check-datos.mjs` exige que las clases animadas de la mascota se paren ahí; esta no la cubre, pero
la regla de accesibilidad es la misma y el escáner la necesita (paso 04).

### A.5 Verificación de la parte A

```powershell
npm --prefix lmi-prototype run check:tema
```

Debe imprimir `check-tema: OK`. Si dice *"cada token de color claro necesita su contraparte oscura"*,
falta declarar alguno de los cinco en `[data-theme="dark"]`.

---

## Parte B · Estado nuevo en `store.js`

### B.1 Agrupar, no dispersar

El handoff lista ~20 campos sueltos. Meterlos planos en el store obliga a repetirlos en **cinco**
sitios (ver B.3) y hace `instantanea` inmanejable. Se agrupan en cuatro objetos:

```js
bienvenidaVista   // boolean suelto
primerosPasos     // objeto
diag              // objeto · estado del diagnóstico
ofertasUI         // objeto · estado de la pantalla de ofertas
cvUI              // objeto · estado del adaptador de CV
aprendiendo       // array suelto (lo usa solo la Ruta)
```

Así cada sitio toca 6 claves, no 20, y un campo nuevo dentro de un grupo no obliga a tocar nada más.

### B.2 El contrato exacto

Añadir a `estadoInicial` (`src/store.js:22`), **después** de `pagoReciente`:

```js
  // ── Bienvenida y primeros pasos (§1 y §0 del handoff) ──
  // `cuenta` nace en true: tener sesión abierta ya es haber creado la cuenta.
  bienvenidaVista: false,
  primerosPasos: { cuenta: true, cv: false, oferta: false, ruta: false, adaptar: false },

  // ── Diagnóstico con escáner (§2) ──
  // `progreso` es de la sesión, no del usuario: un refresh a mitad del escaneo
  // debe volver a `subir`, no reanudar una barra falsa.
  diag: {
    fase: 'subir',          // 'subir' | 'escaneando' | 'revisar' | 'resultado'
    archivo: '',
    progreso: 0,            // 0..1
    error: '',
    detectadas: [],         // [{ k, fuente, y }]
    removidas: [],          // [k]
    dockerResp: null,       // null | 'si' | 'no'
    extra: [],              // [k] marcadas en "¿También sabes…?"
    ciudades: CIUDADES_DEFECTO,
    fuenteAbierta: null,    // k del chip con la caja "DÓNDE VI …" abierta
  },

  // ── Ofertas (§3) ──
  ofertasUI: {
    guardadas: [],          // [idOferta]
    postuladas: [],         // [idOferta]
    seleccionada: null,     // idOferta
    tab: 'rec',             // 'rec' | 'guard' | 'post'
    modalidad: 'Todas',     // 'Todas' | 'Remoto' | 'Híbrido' | 'Presencial'
    orden: 'match',         // 'match' | 'fecha'
    preguntaPostulacion: null,  // idOferta con la banda "¿Pudiste postular?" abierta
  },

  // ── Ruta (§4) ──
  aprendiendo: [],          // [skill] marcadas "Lo estoy aprendiendo"

  // ── Adaptar mi CV (§5) ──
  cvUI: {
    aplicadas: [],          // [idMejora]
    confirmadas: [],        // [idMejora]
    descartadas: [],        // [idMejora] "No aplica a mí"
    seleccionada: null,     // idMejora abierta en el panel
    vista: 'mejoras',       // 'mejoras' | 'original'
  },
```

`CIUDADES_DEFECTO` hay que importarlo:

```js
import { CIUDADES_DEFECTO } from './data/mercado.js';
```

> **`diag.progreso` y `diag.fuenteAbierta` no deberían persistir.** Son de la sesión. El `partialize`
> actual solo excluye `paywall`. Opciones: (a) excluirlos también en `partialize`, o (b) —más
> simple— dejar `progreso` en el estado pero que `Diagnostico.jsx` lo reinicie a `0` y vuelva a
> `fase: 'subir'` al montar si lo encuentra en `'escaneando'`. **Elegir (b)**: es una línea en un
> `useEffect` y no complica el `partialize`, que `check-store` ya prueba.

### B.3 Los cinco sitios que hay que tocar

Esto es lo que más se olvida. `check-store.mjs` lo detecta, pero mejor hacerlo bien a la primera.

| # | Sitio | Línea aprox. | Qué hacer |
|---|---|---|---|
| 1 | `estadoInicial` | `store.js:22` | declarar las 6 claves (B.2) |
| 2 | `instantanea(s)` | `store.js:62` | añadir las 6 claves al objeto que devuelve |
| 3 | `registrar()` → `const limpio` | `store.js:110` | añadir las 6 con sus valores iniciales |
| 4 | `entrar()` → `set({...})` | `store.js:137` | leer de `cuenta.X ?? <inicial>` |
| 5 | `entrarDemo()` → `estadoCargar` | `store.js:177` | leer de `g?.X ?? <inicial>` |

Opcional pero recomendado: `resetearIntentos()` (`store.js:354`) es el botón de «volver a
empezar» para pruebas; añadir ahí `bienvenidaVista: false` y `primerosPasos` reseteado hace que
sirva también para re-probar el onboarding.

Para no repetir el literal cinco veces, extraer una constante arriba del archivo:

```js
// Lo que una cuenta nueva (o recién reseteada) tiene de la capa de experiencia.
const EXPERIENCIA_LIMPIA = () => ({
  bienvenidaVista: false,
  primerosPasos: { cuenta: true, cv: false, oferta: false, ruta: false, adaptar: false },
  diag: { fase: 'subir', archivo: '', progreso: 0, error: '', detectadas: [], removidas: [],
          dockerResp: null, extra: [], ciudades: CIUDADES_DEFECTO, fuenteAbierta: null },
  ofertasUI: { guardadas: [], postuladas: [], seleccionada: null, tab: 'rec',
               modalidad: 'Todas', orden: 'match', preguntaPostulacion: null },
  aprendiendo: [],
  cvUI: { aplicadas: [], confirmadas: [], descartadas: [], seleccionada: null, vista: 'mejoras' },
});
```

Es una **función** y no un objeto literal a propósito: si fuera un objeto, los arrays serían la
misma referencia para todas las cuentas y mutar la de una mutaría la de todas.

Y entonces `estadoInicial = { ...loQueYaHabia, ...EXPERIENCIA_LIMPIA() }`.

### B.4 Las acciones

Tres setters genéricos de grupo más las acciones que sí tienen lógica. Nada más.

```js
// ── Capa de experiencia (handoff de mejoras UX) ─────────────────
setDiag:     (p) => set((s) => ({ diag:     { ...s.diag,     ...p } })),
setOfertasUI:(p) => set((s) => ({ ofertasUI:{ ...s.ofertasUI,...p } })),
setCvUI:     (p) => set((s) => ({ cvUI:     { ...s.cvUI,     ...p } })),

abrirBienvenida: () => set({ bienvenidaVista: false }),
cerrarBienvenida: () => set({ bienvenidaVista: true }),

// Marcar un paso es idempotente: nunca se desmarca solo.
marcarPaso: (id) => set((s) =>
  s.primerosPasos[id] ? {} : { primerosPasos: { ...s.primerosPasos, [id]: true } }),

alternarGuardada: (id) => set((s) => ({
  ofertasUI: { ...s.ofertasUI,
    guardadas: s.ofertasUI.guardadas.includes(id)
      ? s.ofertasUI.guardadas.filter((x) => x !== id)
      : [...s.ofertasUI.guardadas, id] },
})),

alternarAprendiendo: (skill) => set((s) => ({
  aprendiendo: s.aprendiendo.includes(skill)
    ? s.aprendiendo.filter((x) => x !== skill)
    : [...s.aprendiendo, skill],
})),
```

Notas sobre nombres:

- `abrirBienvenida` pone `bienvenidaVista: false` porque la bandera significa «ya la vio». El
  handoff la llama así; mantener el nombre pero dejar el comentario, o se lee al revés.
- `marcarPaso` devuelve `{}` si el paso ya estaba hecho: evita un render por cada visita repetida.

### B.5 Lo que NO hay que hacer

- **No** persistir las acciones: el `partialize` ya filtra `typeof v !== 'function'`.
- **No** bumpear `version` del `persist`. Campos nuevos opcionales los resuelve el spread de
  `estadoInicial`. Bumpear obliga a escribir una `migrate` que no hace falta.
- **No** meter `skills` del perfil aquí. «Ya lo sé» de la Ruta sigue usando el
  `guardarPerfilMotor({ skills })` que ya existe (`store.js:231`), porque esa skill tiene que
  contar en el diagnóstico, en el match de las ofertas y en el CV.
- **No** duplicar `perfil` ni `diagnostico`. Se conservan tal cual.

---

## Criterios de aceptación

- [ ] `npm run check:tema` imprime `check-tema: OK`.
- [ ] Los cinco tokens nuevos existen en `:root` **y** en `[data-theme="dark"]`.
- [ ] `--punto-vacio` **no** se ha añadido (se usa `--sobre-noche`).
- [ ] `lmiPop` / `.animate-pop` existen en `global.css` y se detienen con `prefers-reduced-motion`.
- [ ] `npm run check` (= `check-store`) pasa.
- [ ] Registrar una cuenta, marcar pasos, `salir()`, volver a entrar → los pasos **siguen marcados**.
- [ ] `entrarDemo('valeria')` → marcar pasos → `entrarDemo('martin')` → la checklist de Martín está
      **vacía**, no hereda la de Valeria. Volver a Valeria → la suya sigue ahí.
- [ ] Recargar la página a mitad de un `diag.fase === 'escaneando'` deja la pantalla en `'subir'`,
      no en una barra congelada.
- [ ] La app se ve **idéntica** a antes de este paso. Si algo cambió visualmente, se coló trabajo
      de otro paso.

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
