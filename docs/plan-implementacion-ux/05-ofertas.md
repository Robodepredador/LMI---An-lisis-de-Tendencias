# 05 · Ofertas para mí · vista dividida

Depende de: [`02-tokens-y-store.md`](02-tokens-y-store.md).

Archivos: `src/pages/Ofertas.jsx` (reescritura), `src/pages/OfertaDetalle.jsx` (pasa a redirección),
`src/App.jsx` (ruta), `src/data/mercado.js` (campos nuevos).

Capturas: `08`, `09`, `10`, `11`, `12`, `13`, `14`.

---

## 1. Fusión de las dos páginas, conservando el deep link

Hoy son dos páginas: `/ofertas` (lista) y `/ofertas/:ofertaId` (detalle). Pasan a ser **una vista
dividida** en `/ofertas`, pero `/ofertas/:ofertaId` **sigue existiendo** como enlace profundo.

`OfertaDetalle.jsx` se queda como un componente de 10 líneas que selecciona y redirige:

```jsx
// src/pages/OfertaDetalle.jsx
// La vista dividida vive en Ofertas.jsx. Esta ruta sobrevive como enlace
// profundo: selecciona la oferta y manda a la vista dividida.
import { useEffect } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useApp } from '../store.js';
import { ofertaPorId } from '../lib/mercado.js';

export default function OfertaDetalle() {
  const { ofertaId } = useParams();
  const setOfertasUI = useApp((s) => s.setOfertasUI);
  const existe = Boolean(ofertaPorId(ofertaId));
  useEffect(() => { if (existe) setOfertasUI({ seleccionada: ofertaId, tab: 'rec' }); },
            [ofertaId, existe, setOfertasUI]);
  return <Navigate to="/ofertas" replace />;
}
```

`App.jsx` no cambia: las dos rutas siguen declaradas.

---

## 2. Cabecera y barra

Captura: `capturas/08-ofertas-split-nota-honestidad.jpg`.

```
eti:   OFERTAS PARA MÍ · {nombreRol(rol).toUpperCase()}
h1:    {k} ofertas para postular hoy
sub:   y {m} a una o dos skills de distancia. Ordenadas por cuánto cumples de lo obligatorio.  ¿De dónde salen?
```

- `k` = ofertas cargadas con `faltan.length === 0` (y no postuladas).
- `m` = el resto de las cargadas.
- `¿De dónde salen?` es un botón que **despliega** la nota de honestidad. Hoy esa nota está
  siempre visible encima de la lista (`Ofertas.jsx:~103`, dentro de `<div className="nota">`).
  **Conservar su texto exacto**, incluidas las dos variantes de `mercado.N === 0`: explican por
  qué el número grande del diagnóstico y el número de avisos cargados no coinciden, y quitarlo
  sería quitar la honestidad, no el desorden.

**Barra de controles**, en una fila con `flexWrap`:

| Grupo | Contenido |
|---|---|
| Pestañas | `Recomendadas {n}` · `Guardadas {n}` · `Postuladas {n}` — activa: `fontWeight: 700` + `borderBottom: '3px solid var(--accent)'`; inactivas `borderBottom: '3px solid transparent'` |
| Modalidad | `Todas` · `Remoto` · `Híbrido` · `Presencial` — activo `background: var(--text-primary)`, `color: var(--bg-surface)` |
| Orden | `Orden: mejor match \| más recientes` |

El orden mapea al motor que ya existe: `mejor match` → `ordenarOfertas(rol, skills, 'brecha')`,
`más recientes` → `'fecha'`. **No reimplementar el orden**: `check-mercado` ya lo verifica.

Filtrado, en este orden:

```js
let lista = ordenarOfertas(rol, skills, ofertasUI.orden === 'fecha' ? 'fecha' : 'brecha');
if (ofertasUI.tab === 'guard')      lista = lista.filter((m) => ofertasUI.guardadas.includes(m.oferta.id));
else if (ofertasUI.tab === 'post')  lista = lista.filter((m) => ofertasUI.postuladas.includes(m.oferta.id));
else                                lista = lista.filter((m) => !ofertasUI.postuladas.includes(m.oferta.id));
if (ofertasUI.modalidad !== 'Todas') lista = lista.filter((m) => m.oferta.modalidad === ofertasUI.modalidad);
```

El contador de la pestaña `Recomendadas` es el de **antes** del filtro de modalidad (si no, cambia
al filtrar y desconcierta).

---

## 3. Campos nuevos en `OFERTAS` · y la trampa del color

### 3.1 El problema

El prototipo guarda `logo: '#126E6B'` en cada oferta. `src/data/mercado.js` **sí** lo escanea
`check-tema` (ver `00-reglas-del-repo.md` §1.1): un hex ahí rompe `npm run verify`.

### 3.2 La solución

Guardar el **nombre del token**, no el color, y componerlo al pintar:

```jsx
<span style={{ color: `var(--${oferta.logo})` }}>
```

Y el chip del logo usa `background: var(--bg-elevated)` con la inicial en el color de la empresa.
Así funciona en los dos temas sin inventar tokens nuevos.

> Se descartó pintar el fondo del chip con el token y la inicial en blanco: en tema oscuro
> `--dato-2`, `--dato-4` y `--dato-5` se vuelven claros y la inicial blanca desaparece.

### 3.3 El mapeo (los 8 avisos de Backend Jr)

Todos coinciden **exactamente** con el valor claro del prototipo y todos tienen gemelo oscuro.

| id | Empresa | `logo` | Claro | Contraste sobre `--bg-elevated` (claro / oscuro) |
|---|---|---|---|---|
| `b1` | Logística Pacífico | `dato-5` | #126E6B | 5.47 / 8.97 |
| `b2` | Banco del Altiplano | `dato-1` | #4B3BFF | 5.63 / 4.77 |
| `b3` | Fintech Andina | `dato-3` | #A8521F | 4.87 / 7.57 |
| `b4` | Kallpa Digital | `dato-4` | #5A7D0C | 4.33 / 11.70 ※ |
| `b5` | Grupo Retail Sur | `text-primary` | #17153A | 15.73 / 13.79 |
| `b6` | Inti Cloud | `dato-2` | #5F5A86 | 5.76 / 7.25 |
| `b7` | Seguros Costa | `alerta-fg` | #B23A1E | 5.39 / 8.93 |
| `b8` | Yanapay | `accent-hover` | #3326D9 | 7.83 / 12.57 |

※ `dato-4` en claro da 4.33:1. La inicial es **20px/800**, así que entra en AA Large (umbral 3:1).
Es legítimo; no cambiarlo a un token peor por llegar a 4.5.

`--bg-noche` se descartó para `b5`: en tema oscuro vale lo mismo que `--bg-elevated` (1:1).

### 3.4 Los textos

Añadir a cada uno de los 8 avisos de `desarrollador-backend-jr` en `src/data/mercado.js`:

```js
b1: {
  logo: 'dato-5',
  intro: 'Buscamos un programador Java junior para el equipo que mantiene el sistema de despacho y rutas de la flota. Trabajarás con dos desarrolladores senior que revisan cada cambio.',
  sobre: 'Operador logístico del sur del país con flota propia y 14 centros de distribución.',
  beneficios: ['Planilla completa desde el primer mes', 'Capacitación en Java y Spring', 'Movilidad en turnos de noche'],
},
b2: {
  logo: 'dato-1',
  intro: 'Practicante para el equipo de desarrollo de módulos internos del banco. Ideal para estudiantes de los últimos ciclos que quieran entrar a banca.',
  sobre: 'Banco regional con 60 agencias en el sur andino y un área de TI de 120 personas.',
  beneficios: ['Horario de 6 horas compatible con clases', 'Convenio de prácticas preprofesionales', 'Opción de contratación al egresar'],
},
b3: {
  logo: 'dato-3',
  intro: 'Desarrollador backend junior para el core de pagos. Vas a construir microservicios que procesan miles de transacciones al día.',
  sobre: 'Plataforma de pagos para pymes con más de 40 000 comercios afiliados.',
  beneficios: ['Híbrido: 2 días en oficina', 'Seguro EPS', 'Presupuesto anual de formación'],
},
b4: {
  logo: 'dato-4',
  intro: 'Desarrollador backend junior para construir servicios en Python para clientes de retail. Equipo remoto con mentoría semanal.',
  sobre: 'Consultora de software que construye productos para cadenas de retail en Perú y Chile.',
  beneficios: ['100% remoto', 'Mentoría semanal con un senior', 'Bono por proyecto'],
},
b5: {
  logo: 'text-primary',
  intro: 'Desarrollador backend junior para los servicios de inventario y e-commerce del grupo. Despliegas en el clúster de la empresa desde el primer mes.',
  sobre: 'Grupo de tiendas por departamento y e-commerce con presencia en 9 regiones.',
  beneficios: ['Descuentos en tiendas del grupo', 'Seguro EPS', 'Línea de carrera a semi-senior en 18 meses'],
},
b6: {
  logo: 'dato-2',
  intro: 'Desarrollador Node.js junior para las integraciones con pasarelas de pago. Equipo distribuido en cuatro países.',
  sobre: 'Startup de infraestructura que ofrece pagos y facturación como servicio.',
  beneficios: ['Remoto con equipo en 4 países', 'Stock options', 'Laptop a elección'],
},
b7: {
  logo: 'alerta-fg',
  intro: 'Desarrollador junior para mantener los procesos de pólizas y conectar el sistema con las clínicas afiliadas.',
  sobre: 'Aseguradora con 30 años en el mercado peruano.',
  beneficios: ['Planilla y gratificaciones', 'Seguro de salud familiar', 'Horario flexible'],
},
b8: {
  logo: 'accent-hover',
  intro: 'Backend junior para los servicios de la billetera que usan los comercios afiliados. Operas en AWS lo que escribes.',
  sobre: 'Billetera digital con 2 millones de usuarios en Perú.',
  beneficios: ['Remoto', 'Bono semestral', 'Presupuesto para certificaciones AWS'],
},
```

### 3.5 Los otros 24 avisos

`OFERTAS` tiene **32 avisos: 8 por cada uno de los 4 roles**. Frontend, QA y Datos **no** tienen
estos campos y escribirles ficha de empresa es redacción, no programación.

**Renderizar las secciones condicionalmente:**

```jsx
{oferta.intro && <Seccion titulo="Acerca del empleo">{oferta.intro}</Seccion>}
{oferta.beneficios?.length > 0 && <Beneficios items={oferta.beneficios} />}
{oferta.sobre && <SobreEmpresa texto={oferta.sobre} empresa={oferta.empresa} />}
```

El logo cae a `var(--dato-2)` si falta `oferta.logo`. «Responsabilidades» se deriva siempre de
`oferta.req` y no necesita campo nuevo.

Dejarlo anotado en `mercado.js`:

```js
// `intro`, `sobre`, `beneficios` y `logo` solo están cargados en los 8 avisos
// de Backend Jr: son el rol de la demo. El detalle oculta la sección que falte.
```

`check-mercado.mjs` no exige los campos nuevos, así que esto no rompe nada.

---

## 4. Layout de la vista dividida

```jsx
<div className="fila" style={{ gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
  <div style={{ flex: '1 1 300px', maxWidth: 440 }}>{/* lista */}</div>
  <div style={{ flex: '2 1 380px', position: pegajoso ? 'sticky' : 'static', top: 96 }}>
    {/* detalle */}
  </div>
</div>
```

> `pegajoso` debe ser `false` cuando la pantalla está dentro de `BloqueoPro` (plan gratis):
> `sticky` dentro del contenedor difuminado del paywall se comporta mal.
> Ver `00-reglas-del-repo.md` §9. `const pegajoso = esPro;`

Con la barra lateral abierta y poco ancho, el `flex-wrap` baja el detalle debajo de la lista.
Comprobarlo a ~900px de ventana.

---

## 5. Tarjeta de la lista

Captura: `capturas/09-ofertas-split-match-100.jpg`.

`padding: 16`, `borderRadius: 20`, `border: '2px solid transparent'`, `background: var(--bg-surface)`.

| Estado | Borde |
|---|---|
| seleccionada | `2px solid var(--accent)` + `boxShadow: var(--sombra-panel)` |
| hover | `2px solid var(--borde-campo)` |
| normal | `2px solid transparent` |

El borde de 2px está **siempre** presente (transparente cuando no toca) para que la tarjeta no
dé un salto de 4px al seleccionarla.

Contenido:

- **Logo** 44px, `borderRadius: 12`, `background: var(--bg-elevated)`, inicial de la empresa
  20px/800 en `var(--${oferta.logo})`.
- Puesto 15.5px/700.
- `{empresa} · {ciudad} · {modalidad}` 13px `var(--text-secondary)`.
- Sueldo 13.5px/700.
- **Línea de brecha** 12.5px/600:
  - `✓ Cumples todas las obligatorias` en `var(--dato-4)` si `m.faltan.length === 0`
  - `Te falta: {m.faltan.join(', ')}` en `var(--alerta-fg)` si no
- `{portal} · hace {dias} {día|días}` + ` · Guardada` / ` · Postulaste` cuando aplique.
- **Anillo de match** 54px a la derecha:

```jsx
const colorAnillo = m.pct === 100 ? 'var(--dato-4)' : m.pct >= 50 ? 'var(--accent)' : 'var(--alerta)';
style={{
  width: 54, height: 54, borderRadius: '50%',
  background: `conic-gradient(${colorAnillo} ${m.pct * 3.6}deg, var(--linea) 0)`,
  display: 'grid', placeItems: 'center',
}}
// centro: 44px, borderRadius '50%', background var(--bg-surface), "{pct}%" 13px/800
```

> El `tonoMatch()` que ya existe en `lib/mercado.js` devuelve otra cosa (fondo + texto, umbral 75).
> Este anillo usa los umbrales del handoff (100 / ≥50). **No cambiar `tonoMatch()`**: lo usan otras
> pantallas y `check-mercado` lo prueba. Definir el color del anillo aparte, en el componente.

El clic en la tarjeta: `setOfertasUI({ seleccionada: id })` + `marcarPaso('oferta')`.

---

## 6. Detalle con estructura de portal

Capturas: `capturas/10-ofertas-detalle-secciones-portal.jpg`,
`capturas/11-ofertas-detalle-75-aprender-docker.jpg`.

### 6.1 Cabecera

Logo 48px · empresa · `{ciudad} · publicado en {portal} hace {n} días` ·
h2 del puesto (`var(--font-display)`, 28px/700) ·
**sueldo 18px/800** seguido de `al mes` en 13px normal ·
píldoras `.insignia` con la modalidad y `Tiempo completo`.

### 6.2 CTAs según el match

| Match | Primario | Secundario |
|---|---|---|
| 100% | `Postular en {portal} ↗` — `<a href={urlPortal(oferta)} target="_blank" rel="noopener noreferrer">`, clase `btn btn--acento` | — |
| <100% | `Aprender {m.faltan[0]} · {h} h` → `/ruta?skill={skill}` | `Postular igual ↗` (enlace externo) |

`h` sale de `rutaDe(rol, skills, ciudades, horasSemana).find(p => p.skill === m.faltan[0])?.horas`.
Si esa skill no está en la ruta (no la desbloquea nada), ocultar las horas y dejar
`Aprender {skill}`.

`urlPortal(oferta)` ya existe en `src/data/mercado.js:740`: abre el buscador del portal con el rol
y la ciudad, porque las empresas son inventadas y un `href="#"` se lee como botón roto (§7.7).

Siempre presentes:

- `Ajustar mi CV para esta oferta` → `/cv?oferta={id}` (`CV.jsx` ya lee ese parámetro).
- `Guardar` / `Guardada` — toggle con icono feather `bookmark` + toast
  `Guardada. La encuentras en «Guardadas».` / `Quitada de guardadas`.
  Estado guardada: `background: var(--bg-elevated)`, `color: var(--accent)`.

### 6.3 Flujo «Postulada»

Capturas: `capturas/13-ofertas-banda-pudiste-postular.jpg`, `capturas/14-ofertas-tras-postular.jpg`.

Al pulsar «Postular…» se abre el portal en otra pestaña y, **al volver**, aparece la banda.

- Prototipo: `setTimeout(..., 900)` en el `onClick` del enlace.
- **Producción (lo que hay que implementar):** escuchar el regreso real.

```jsx
const onPostular = (id) => {
  const volver = () => {
    if (document.visibilityState !== 'visible') return;
    setOfertasUI({ preguntaPostulacion: id });
    document.removeEventListener('visibilitychange', volver);
  };
  document.addEventListener('visibilitychange', volver);
  // red de seguridad: si el navegador bloquea la pestaña nueva, no se queda colgado
  setTimeout(volver, 60000);
};
```

Limpiar el listener al desmontar.

**Banda noche** (`background: var(--bg-noche)`, `color: var(--blanco-fijo)`, `borderRadius: 16`,
`padding: '12px 14px'`, entrada `.animate-fade-up`):

```
[Lumi 34px]  ¿Pudiste postular en {portal}?   [Sí, postulé]  [Todavía no]
```

- `Sí, postulé` → añade a `postuladas`, limpia `preguntaPostulacion`,
  toast `Listo. Pasó a «Postuladas».`
- `Todavía no` → solo limpia `preguntaPostulacion`.

**Banda verde** cuando ya está postulada (`background: var(--cv-aplicada)`,
`color: var(--resalte-fg)`, `borderRadius: 14`):

```
✓ Postulaste a esta oferta. La encuentras en «Postuladas».        Deshacer
```

`Deshacer` la saca de `postuladas`.

> `--cv-aplicada` es un token de papel (mismo valor en los dos temas). Aquí va sobre
> `--bg-surface`, así que en tema oscuro queda una banda clara sobre tarjeta oscura: es llamativa
> pero legible (texto `--resalte-fg` oscuro sobre verde claro). Si se prefiere que siga el tema,
> usar `var(--match-ok-bg)`, que sí cambia. **Decisión recomendada: `--match-ok-bg`.**

### 6.4 Caja «Cómo calzas»

`borderRadius: 20`, `padding: 20`.
`background: m.pct === 100 ? 'var(--match-ok-bg)' : 'var(--bg-elevated)'`.

- Anillo de 72px (misma fórmula que el de 54px).
- **Veredicto** 15px/700:
  - 100% → `Cumples todas las obligatorias. Puedes postular hoy.`
  - <100% → `Te falta {m.faltan.join(' y ')} para cumplir todas las obligatorias.`
- Resumen 13px: `{m.obligHechas} de {m.obligTotal} obligatorias · {m.desHechas} de {m.desTotal} deseables`
- **Una sola lista de requisitos.** Hoy están duplicados: en la columna izquierda
  (`OfertaDetalle.jsx:~82`) y otra vez en el panel lateral (`:~95`). **Dejar una.**

Cada requisito:

```
{req.k}                                    [estado]
Obligatorio|Deseable · {req.n}
«{req.f}»                                  ← cursiva, var(--text-secondary)
```

Estados — usar `estadoRequisito(req, skills)` de `lib/mercado.js`, que ya devuelve los tokens
correctos (`✓ Lo tienes` lima, `✗ Te falta` coral en obligatoria, `○ Te falta` gris en deseable).
**No reimplementarlos.**

> Dentro de la caja al 100% (`--match-ok-bg`), **no** usar `--dato-4` como color de texto: da
> 4.45:1. Usar `--resalte-fg` (11.24:1). Ver `02-tokens-y-store.md` §A.3.

### 6.5 Secciones del portal

| Sección | Fuente |
|---|---|
| `Acerca del empleo` | `oferta.intro` |
| `Responsabilidades` | lista de `oferta.req.filter(r => r.t === 'O').map(r => r.f)` |
| `Beneficios` | `oferta.beneficios` como píldoras `background: var(--bg-elevated)` |
| `Sobre {empresa}` | `oferta.sobre`, en caja con `border: 1px solid var(--linea)` |

---

## 7. Estados vacíos

Captura: `capturas/12-ofertas-guardadas-vacio.jpg`.

Caja centrada, `border: 2px dashed var(--borde-campo)`, `borderRadius: 24`, `padding: 40`.

| Caso | Título | Texto | CTA |
|---|---|---|---|
| Guardadas vacío | `Aún no guardas ofertas` | `Usa «Guardar» en cualquier aviso para volver a él después.` | `Ver recomendadas` |
| Postuladas vacío | `Todavía no registras postulaciones` | `Cuando postules en el portal, vuelve y Lumi te preguntará si lo hiciste para llevar la cuenta aquí.` | `Ver recomendadas` |
| Filtro sin resultados | `No hay ofertas en modalidad {x}` | `Prueba con otra modalidad o quita el filtro.` | `Quitar filtro` |

Los tres CTA hacen algo (§8.1 de reglas). Cuando la lista está vacía, el panel de detalle no se
renderiza.

---

## Criterios de aceptación

- [ ] `/ofertas` muestra lista y detalle lado a lado; al entrar hay una oferta preseleccionada.
- [ ] `/ofertas/b3` selecciona Fintech Andina y deja la URL en `/ofertas`.
- [ ] Seleccionar una oferta marca el paso `oferta` de la checklist (pasa a 3 de 5).
- [ ] Las tres pestañas filtran y sus contadores cuadran con lo que muestran.
- [ ] Los cuatro filtros de modalidad filtran; `Todas` los quita.
- [ ] «Orden: más recientes» reordena por `dias` ascendente.
- [ ] Anillo: 100% verde `--dato-4`, 75% índigo `--accent`, 25% coral `--alerta`.
- [ ] Una oferta al 100% muestra `Postular en {portal} ↗` como primario.
- [ ] Una oferta al 75% muestra `Aprender Docker · 7 h` como primario y `Postular igual ↗` al lado.
- [ ] `Aprender Docker · 7 h` lleva a `/ruta?skill=Docker` con el panel de Docker abierto (paso 06).
- [ ] `Ajustar mi CV para esta oferta` lleva a `/cv?oferta={id}` y el CV muestra el chip del puesto.
- [ ] `Guardar` cambia a `Guardada`, saca toast, y la oferta aparece en la pestaña Guardadas.
- [ ] Pulsar «Postular», cambiar de pestaña del navegador y volver → aparece la banda noche.
- [ ] `Sí, postulé` la mueve a Postuladas, saca el toast, y Recomendadas baja en 1.
- [ ] La banda verde con `Deshacer` aparece, y `Deshacer` la devuelve a Recomendadas.
- [ ] Los requisitos salen **una sola vez** por oferta.
- [ ] Las secciones de portal no aparecen en una oferta de Frontend/QA/Datos (sin `intro`), y la
      pantalla no se rompe.
- [ ] Los 8 logos de Backend se distinguen y la inicial se lee en tema claro **y** oscuro.
- [ ] Las tres cajas de estado vacío salen cuando toca y sus CTA funcionan.
- [ ] Con plan gratis, `BloqueoPro` sigue envolviendo la vista y nada se desborda ni queda pegado.
- [ ] A ~900px de ancho el detalle baja debajo de la lista sin solaparse.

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

`check-tema` es el que caza el error de `logo`. Si falla con
*"colores literales en JSX … data/mercado.js: '#126E6B'"*, se copió el hex en vez del token.
