# 03 · AppShell: bienvenida, «Ver guía» y «Tus primeros pasos»

Depende de: [`02-tokens-y-store.md`](02-tokens-y-store.md).

Archivos: `src/layouts/AppShell.jsx`, `src/components/Modal.jsx` (una prop nueva),
`src/components/Bienvenida.jsx` (nuevo), `src/components/PrimerosPasos.jsx` (nuevo).

Capturas: `capturas/01-bienvenida-modal.jpg`, y la barra lateral de cualquier otra captura.

---

## 1. Modal de bienvenida

### 1.1 Reutilizar `Modal.jsx`, no escribir un overlay

`src/components/Modal.jsx` usa `<dialog>` nativo. Eso da **gratis**: tecla Escape, foco atrapado,
`aria-modal`, backdrop y clic fuera para cerrar. Reimplementarlo a mano es la vía rápida a un
diálogo inaccesible — el propio archivo lo dice en su comentario de cabecera.

Problema: su cabecera está fijada (`<h2>` + botón ✕) y la bienvenida necesita una propia (Lumi +
etiqueta + h2 + párrafo sobre `--bg-elevated`). **Solución mínima:** una prop opcional.

```jsx
// Modal.jsx
export default function Modal({ abierto, onCerrar, titulo, cabecera, ancho, children }) {
  ...
  <div className="modal__caja" style={ancho ? { maxWidth: ancho } : undefined}>
    {cabecera ?? (
      <header className="modal__cabecera">
        <h2 id="modal-titulo" className="display" style={{ margin: 0, fontSize: 26 }}>{titulo}</h2>
        <button className="modal__cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
      </header>
    )}
    <div className="modal__cuerpo">{children}</div>
  </div>
}
```

Si se pasa `cabecera`, el `aria-labelledby="modal-titulo"` debe seguir apuntando a algo: darle
`id="modal-titulo"` al `<h2>` de la cabecera propia.

### 1.2 Cuándo se muestra

```jsx
// AppShell.jsx
const bienvenidaVista = useApp((s) => s.bienvenidaVista);
const [guiaAbierta, setGuiaAbierta] = useState(false);
const abierta = !bienvenidaVista || guiaAbierta;
```

- Primer inicio (`bienvenidaVista === false`) → se abre sola.
- «Ver guía» → `setGuiaAbierta(true)`, **siempre**, aunque ya la haya visto.
- Al cerrar → `cerrarBienvenida()` (pone `bienvenidaVista: true`) y `setGuiaAbierta(false)`.

Se monta en `AppShell`, **no** en una página, para que esté en las cinco secciones.

No mostrarla a docentes: `usuario.tipo === 'docente'` entra por otro flujo (`/docente`).

### 1.3 Especificación visual

Tarjeta: `width: min(760px, 100%)`, `borderRadius: 28`, `boxShadow: var(--sombra-modal)`,
entrada con `.animate-fade-up` (350 ms; el keyframe `fadeInUp` ya existe en `global.css`).

**Cabecera** — `background: var(--bg-elevated)`, `padding: '32px 36px 24px'`, flex, `gap: 22`:

| Elemento | Especificación |
|---|---|
| Mascota | `<Lumi pose="saluda" alto={130} />` |
| Etiqueta | `BIENVENIDO A LMI-U` · 13px/700 · `letterSpacing: '.06em'` · `color: var(--accent)` |
| Título | `Hola, {nombre}. Soy Lumi.` · `font-family: var(--font-display)` · 34px/700 · `letterSpacing: '-0.02em'` |
| Párrafo | `Te muestro en qué ofertas ya calzas y qué te falta para las demás. Así funciona:` · 16px · `color: var(--text-secondary)` |

`{nombre}` es el **primer nombre**: `usuario.nombre.split(' ')[0]`.

**Mini-mapa** — `padding: '24px 36px'`, `display: grid`,
`gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))'`, `gap: 12`.

Cada paso: círculo de 32px con el número + línea punteada `2px dashed var(--sobre-noche)` +
título 15px/700 + descripción 13px `var(--text-secondary)`.
El círculo del paso 1 va en `var(--accent)` / `var(--accent-fg)`; los otros tres en
`var(--bg-elevated)` / `var(--accent)`.

Copy literal de los cuatro pasos:

```js
const GUIA_PASOS = [
  ['1', 'Sube tu CV',       'Lo leo y detecto tus skills en segundos.'],
  ['2', 'Mira tus ofertas', 'Ordenadas por lo que ya cumples.'],
  ['3', 'Sigue tu ruta',    'Qué aprender para desbloquear más.'],
  ['4', 'Adapta tu CV',     'Con las palabras que usan los avisos.'],
];
```

> El handoff pide `grid de 4 columnas`. Con la barra lateral abierta y el `main` estrecho, cuatro
> columnas fijas desbordan. Usar el `auto-fit` de arriba: a ancho completo salen las cuatro, y al
> estrecharse bajan a dos filas sin romperse.

**Acciones** — `padding: '0 36px 30px'`, flex, `alignItems: 'center'`, `gap: 16`:

| Control | Clase / estilo | Acción |
|---|---|---|
| `Empezar con mi CV` | `btn btn--acento` | cerrar + `navigate('/diagnostico')` |
| `Explorar por mi cuenta` | enlace plano, `color: var(--accent)`, 14px/700 | solo cerrar |
| Nota | `marginLeft: 'auto'`, 12.5px, `color: var(--text-secondary)` | `Vuelve a verla con «Ver guía», arriba a la derecha.` |

Las dos acciones cierran la bienvenida, así que ninguna «no lleva a ninguna parte» (§8.1 de reglas).

---

## 2. Botón «Ver guía» en la cabecera

En `AppShell.jsx`, dentro del `<div className="fila">` de la derecha de `.app-shell__cabecera`
(hoy contiene `<Medidor compacto />` y `<MenuPerfil />`), **antes** del medidor:

```jsx
<button
  type="button"
  onClick={() => setGuiaAbierta(true)}
  style={{
    display: 'flex', alignItems: 'center', gap: 6,
    background: 'var(--bg-surface)', border: '1px solid var(--linea)',
    borderRadius: 'var(--radio-full)', padding: '7px 14px',
    fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer',
    transition: 'border-color var(--duration) var(--ease-out)',
  }}
  onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--accent)')}
  onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--linea)')}
>
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
  Ver guía
</button>
```

Icono feather `help-circle`, trazo 2px, como el resto de iconos del shell (§8.4 de reglas).

Ocultarlo para docentes.

---

## 3. Tarjeta «Tus primeros pasos»

### 3.1 Dónde va

En la barra lateral, **encima** del `<Medidor />`, dentro del mismo
`<div className="pila" style={{ marginTop: 'auto', gap: 10 }}>`:

```jsx
<div className="pila" style={{ marginTop: 'auto', gap: 10 }}>
  <PrimerosPasos />
  <Medidor />
</div>
```

No hace falta tarjeta colapsable ni reestructurar el scroll: ver `00-reglas-del-repo.md` §5.1.

### 3.2 Contenedor

`padding: 16`, `borderRadius: 16`, `background: var(--bg-surface)`,
`border: '1px solid var(--linea)'`, `boxShadow: 'var(--sombra-panel)'`, `gap: 10`, `flex: 'none'`.

> Ojo: la barra lateral **ya** es `--bg-surface`. Una tarjeta `--bg-surface` sobre fondo
> `--bg-surface` desaparece — es el problema que `check-tema` vigila en `componentes.css`
> («una tarjeta dentro de otra desaparece»). Aquí el borde de 1px y la sombra la separan lo
> justo, pero **verificarlo a ojo en los dos temas**. Si no se distingue en oscuro, usar
> `var(--bg-elevated)` como hace el `<Medidor />` (`AppShell.jsx:99`).

### 3.3 Contenido

**Fila de título:** `Tus primeros pasos` 14px/700 · `{n} de 5` 12px/600 `var(--text-secondary)`.

**Barra:** reutilizar la clase que ya existe:

```jsx
<div className="barra" style={{ height: 6 }}>
  <span style={{ width: `${(hechos / 5) * 100}%`, transition: 'width .4s var(--ease-out)' }} />
</div>
```

**Los 5 ítems** — cada uno un `<button>`, 13px, `padding: '6px 4px'`, `borderRadius: 8`,
hover `background: var(--bg-page)`, texto alineado a la izquierda:

```js
// id, texto, destino
const PASOS = [
  ['cuenta',  'Creaste tu cuenta',       '/chat'],
  ['cv',      'Sube tu CV',              '/diagnostico'],
  ['oferta',  'Revisa una oferta',       '/ofertas'],
  ['ruta',    'Elige tu siguiente skill','/ruta'],
  ['adaptar', 'Adapta tu CV',            '/cv'],
];
```

Punto de 20px a la izquierda:

| Estado | Punto | Texto |
|---|---|---|
| hecho | `background: var(--resalte)`, «✓» en `var(--resalte-fg)` | `color: var(--text-secondary)` + `textDecoration: 'line-through'` |
| pendiente | `background: var(--bg-surface)`, `border: '2px solid var(--sobre-noche)'` | normal |

`--sobre-noche` es el `#D6D3F5` que el handoff llama `--punto-vacio`. No crear un token nuevo.

**Se oculta al llegar a 5/5:** `if (hechos === 5) return null;`

### 3.4 Quién marca cada paso

| Paso | Lo marca | En qué archivo |
|---|---|---|
| `cuenta` | nace en `true` | `store.js` (`EXPERIENCIA_LIMPIA`) |
| `cv` | al llegar a `diag.fase === 'resultado'` | paso 04 |
| `oferta` | al seleccionar cualquier oferta | paso 05 |
| `ruta` | al abrir el drawer de cualquier skill | paso 06 |
| `adaptar` | al aplicar la primera mejora | paso 07 |

En este paso solo se construye la tarjeta y se marca `cuenta`. Los otros cuatro llaman a
`marcarPaso(id)` desde sus pantallas. Hasta que esos pasos existan, la tarjeta se queda en 1 de 5:
es lo esperado, no un fallo.

### 3.5 Etiquetas `Pro` del menú

El handoff sugiere mostrar `<EtiquetaPro />` en plan gratis **solo después** de la bienvenida, para
no recibir al usuario con cinco candados. Implementación: condicionar a `bienvenidaVista`.

```jsx
{s.pro && !esPro && bienvenidaVista && <EtiquetaPro />}
```

Cambio de una línea en `AppShell.jsx:~170`. Es opcional: si se omite, anotarlo y seguir.

---

## Criterios de aceptación

- [ ] Cuenta nueva → al entrar, la bienvenida se abre sola, centrada, con el nombre de pila correcto.
- [ ] Escape la cierra. Clic en el backdrop la cierra. El foco queda atrapado dentro mientras está abierta.
- [ ] «Empezar con mi CV» cierra y navega a `/diagnostico`.
- [ ] «Explorar por mi cuenta» cierra y deja al usuario donde estaba.
- [ ] Recargar la página **no** la vuelve a abrir.
- [ ] «Ver guía» la reabre, y al cerrarla no se vuelve a abrir sola.
- [ ] «Ver guía» tiene `:hover` con borde `--accent` y es visible en tema claro y oscuro.
- [ ] La tarjeta «Tus primeros pasos» aparece sobre el medidor, dice «1 de 5» y la barra está al 20%.
- [ ] Cada uno de los 5 ítems navega a su destino al pulsarlo.
- [ ] El ítem `Creaste tu cuenta` sale tachado, en gris, con el punto lima y ✓.
- [ ] Forzando `primerosPasos` a los 5 en `true`, la tarjeta **desaparece**.
- [ ] Con la tarjeta puesta, el medidor del plan **sigue visible** abajo y el historial scrollea.
      Probar con 10+ conversaciones en el historial y la ventana a 700px de alto.
- [ ] Nada de esto aparece con una cuenta de tipo `docente`.
- [ ] Revisado en tema claro **y** oscuro.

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
