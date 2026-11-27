# Handoff: LMI-U · Mejoras UX de los 5 casos de uso

## Overview
Rediseño de la experiencia de LMI-U (repo `lmi-prototype`, React 19 + React Router 7 + Zustand + Vite) para los 5 casos de uso del PO:

1. **Bienvenida en el primer inicio de sesión** (Consultar a Lumi)
2. **Mi diagnóstico** con escáner del CV en vivo
3. **Ofertas para mí** en vista dividida tipo LinkedIn + detalle con estructura de portal
4. **Ruta de aprendizaje** como roadmap con tronco y ramas
5. **Adaptar mi CV** con documento + panel de sugerencias

Incluye dos correcciones críticas de reglas de negocio (ver "Bugs a corregir primero").

## About the Design Files
Los archivos de este paquete son **referencias de diseño hechas en HTML**: prototipos que muestran la apariencia y el comportamiento esperados, **no código de producción para copiar**. La tarea es **recrear estos diseños dentro del código existente de `lmi-prototype`**, con sus patrones: páginas en `src/pages/*.jsx`, layout en `src/layouts/AppShell.jsx`, estado en `src/store.js` (Zustand con `persist`), datos en `src/data/*.js`, lógica en `src/lib/*.js`, estilos con las variables de `src/theme/tokens.css` y las clases de `src/theme/componentes.css`.

Reglas del repo que hay que respetar:
- `tokens.css` es el **único archivo con colores literales**. En JSX usa siempre `var(--…)` (si no, falla `npm run verify` → `check-tema`). Los hex de este README son solo para mapear a tokens.
- Mascota: usar `src/mascota/Lumi.jsx` (`<Lumi pose="saluda|piensa|celebra|alerta" />`) y `LumiLogo`. No copiar el SVG del prototipo.
- "Ningún botón puede no llevar a ninguna parte" (spec `docs/superpowers/specs/2026-10-23-motor-decision-design.md` §1).
- Datos: reutilizar `OFERTAS`, `PORQUE`, `RECURSOS` de `src/data/mercado.js` y `CV_FRANK_RAW`, `MEJORAS_POR_ROL` de `src/data/cv_frank.js`. El prototipo los copió tal cual.

## Fidelity
**Alta fidelidad (hifi).** Colores, tipografía, espaciados, copys e interacciones son finales. Recrear con precisión usando los tokens y componentes del repo.

---

## Bugs a corregir primero

### B1 · `CV.jsx` confirma por el usuario (CRÍTICO)
`aplicarTodas()` agrega a `confirmadas` todas las mejoras con `confirmar`, y `alternarAplicada()` auto-confirma al aplicar. Viola el anti-objetivo de la spec ("el CV no puede inventar experiencia").
**Fix:** una mejora con `confirmar` solo se aplica si `confirmadas.includes(id)`. "Aplicar todas" pasa a **"Aplicar las N listas"** y solo aplica las que **no** tienen `confirmar`. Si se intenta aplicar sin confirmar: toast "Primero confirma que usaste {skill} en ese proyecto."

### B2 · Encabezado del CV con datos mezclados (CRÍTICO)
El documento muestra el nombre de la sesión ("Valeria Ríos") con el contacto de `CV_FRANK_RAW` (frankfrodriguez12@gmail.com). **Fix:** nombre y contacto salen del mismo origen (el CV parseado). En la demo: "Frank Li Figueroa Rodríguez" + su contacto.

### B3 · "Arrastra tu CV" no acepta arrastrar
`Diagnostico.jsx` no tiene `onDragOver`/`onDrop`. **Fix:** ver pantalla 2.

---

## Screens / Views

### 0. AppShell (cambios)
Archivo: `src/layouts/AppShell.jsx`.
- **Login aterriza en `/chat`** (ya es así). La bienvenida se monta en AppShell.
- **Cabecera** (alto 76px, `border-bottom: 1px solid var(--linea)`, padding `0 28px`): a la derecha, nuevo botón **"Ver guía"** (icono help 16px + texto 13px/600, fondo `--bg-surface`, borde `1px solid var(--linea)`, radio full, padding `7px 14px`, hover borde `--accent`) que reabre la bienvenida. Luego pill de plan y avatar (sin cambios).
- **Barra lateral (300px)**: sobre el medidor del plan, nueva tarjeta **"Tus primeros pasos"**:
  - Contenedor: padding 16, radio 16, fondo `--bg-surface`, borde `1px solid var(--linea)`, sombra `--sombra-panel`, gap 10.
  - Fila título: "Tus primeros pasos" 14px/700 · "{n} de 5" 12px/600 `--text-secondary`.
  - Barra: alto 6, radio full, fondo `--linea`, relleno `--accent`, `transition: width .4s`.
  - 5 ítems (botones, 13px, padding `6px 4px`, radio 8, hover fondo `--bg-page`). Punto de 20px: hecho = fondo `--resalte` + "✓" `--resalte-fg`; pendiente = blanco con borde `2px solid #D6D3F5`. Texto hecho: `--text-secondary` + tachado.
  - Ítems y destino al hacer clic: `Creaste tu cuenta` (siempre hecho, progreso dotado) → /chat · `Sube tu CV` → /diagnostico · `Revisa una oferta` → /ofertas · `Elige tu siguiente skill` → /ruta · `Adapta tu CV` → /cv.
  - Se oculta al completar 5/5.
  - ⚠ Con la tarjeta, la barra lateral puede pasar el alto de la ventana (se corta el medidor del plan). Opciones: tarjeta colapsable (solo título + barra hasta hover/clic), o mover el historial a un área con scroll propio.
- Quitar las etiquetas `Pro` del menú cuando el plan es Pro (ya es así) y considerar mostrarlas en gratis solo después de la bienvenida.

### 1. Bienvenida (modal, primer inicio)
- Overlay `--bg-overlay`, z-index alto, centrado, padding 24.
- Tarjeta: ancho `min(760px,100%)`, radio 28, sombra `--sombra-modal`, animación fade-up 350ms.
- **Cabecera** (fondo `--bg-elevated`, padding `32px 36px 24px`, flex gap 22): `<Lumi pose="saluda" alto={130} />` · eti "BIENVENIDO A LMI-U" (13px/700, tracking .06em, `--accent`) · h2 "Hola, {nombre}. Soy Lumi." (Bricolage 34px/700, -0.02em) · p "Te muestro en qué ofertas ya calzas y qué te falta para las demás. Así funciona:" (16px, `--text-secondary`).
- **Mini-mapa** (padding `24px 36px`, grid de 4 columnas, gap 12). Cada paso: círculo 32px con número (el 1 en `--accent`/blanco, el resto `--bg-elevated`/`--accent`) + línea punteada `2px dashed #D6D3F5` + título 15px/700 + descripción 13px `--text-secondary`:
  1. Sube tu CV · "Lo leo y detecto tus skills en segundos."
  2. Mira tus ofertas · "Ordenadas por lo que ya cumples."
  3. Sigue tu ruta · "Qué aprender para desbloquear más."
  4. Adapta tu CV · "Con las palabras que usan los avisos."
- **Acciones** (padding `0 36px 30px`): primario "Empezar con mi CV" (→ /diagnostico) · enlace "Explorar por mi cuenta" (cierra) · nota a la derecha 12.5px: "Vuelve a verla con «Ver guía», arriba a la derecha."
- **Persistencia:** flag `bienvenidaVista` por usuario en el store; se muestra solo la primera vez. "Ver guía" la reabre siempre.

### 2. Mi diagnóstico (`src/pages/Diagnostico.jsx`)
Stepper de 3 pasos con significado: **Tu CV → Lo que encontré → Tu match** (ya no "Tu perfil / Tu meta / Tu diagnóstico"; la carga deja de ser un paso). Grid `repeat(auto-fit,minmax(min(100%,160px),1fr))`.

Título según la fase: "{nombre}, veamos con cuántas ofertas calzas hoy" → "Esto es lo que encontré en tu CV" → "{nombre}, este es tu punto de partida".

**Fase `subir`**
- Zona de carga (botón, padding `52px 24px`, radio 24): normal = borde `2px dashed var(--borde-campo)` + fondo `--bg-elevated`; **arrastrando** = borde `2px solid var(--accent)` + fondo `--bg-surface` + `scale(1.01)`, y el título cambia a "Suéltalo, ya lo leo".
- Copy: título "Suelta tu CV aquí" (18px/700) · "o haz clic para elegirlo · PDF, hasta 5 MB · solo lo uso para tu diagnóstico".
- Handlers: `onDragOver` (preventDefault + drag=true), `onDragLeave`, `onDrop`, clic → input file oculto.
- Errores (caja `--alerta-bg`/`--alerta-fg`, 14px/600, radio 14): no-PDF → "Por ahora solo leo PDF. Exporta tu CV como PDF y vuelve a subirlo." · >5MB → "Tu archivo pesa {x} MB. Sube uno de hasta 5 MB."
- Enlace: "¿No tienes tu CV a la mano?" + "Probar con el CV de ejemplo de Frank".
- Pendientes para producción: PDF escaneado sin texto ("No pude leer el texto de tu CV"), 0–2 skills detectadas y error de red con reintento.

**Fase `escaneando` (~5 s, efecto *labor illusion*)**. Grid `repeat(auto-fit,minmax(min(100%,300px),1fr))`, gap 28.
- Izquierda: **miniatura del CV** (alto 440, fondo blanco, radio 16, sombra panel, texto real del CV a 6.6px). Encima:
  - Línea de escaneo: 2px `--accent`, `box-shadow 0 0 14px 2px rgba(75,59,255,.55)`, `top = progreso%`.
  - Velo de lo ya leído: degradado `rgba(75,59,255,0)→.10`, alto = progreso%.
  - **Marcas**: cuando la línea pasa la posición `y` de cada skill aparece una pill (11px/700, `--resalte`/`--resalte-fg`, animación pop 350ms `scale .6→1.08→1`) a la derecha, a esa altura. "Docker ?" aparece en coral (`--alerta-bg`/`--alerta-fg`) porque el CV dice "conceptos".
- Derecha: nombre del archivo · título "Lumi está leyendo tu CV" (Bricolage 22px) · **4 etapas** con punto de 22px (hecha = lima ✓, activa = `--accent`, pendiente = borde): 
  1. "Leyendo tu CV · 2 páginas" (0–20%)
  2. "Detectando skills · {n} encontradas" (20–78%)
  3. "Comparando con 35 roles del mercado" → "Tu perfil se parece más a Desarrollador Backend Jr" (78–90%)
  4. "Cruzando con el mercado" → "Cruzando con 581 ofertas activas en Lima" (90–100%)
- "SKILLS ENCONTRADAS · {n}": las chips aparecen con pop (`--accent`/blanco).
- Barra de progreso de 8px y enlace "Cancelar y elegir otro archivo".
- En producción, el progreso debe reflejar el avance real del parseo y la detección (el *labor illusion* solo funciona con trabajo real). Mínimo visible: ~5 s. Respetar `prefers-reduced-motion`.
- Posiciones `y` y fuentes usadas (en producción las da el parser):
  Spring Boot .17 · APIs REST .38 · TypeScript .40 · SQL .44 · HTML y CSS .51 · JavaScript .55 · Python .59 · Java .73 · Git .80 · Docker? .82 · Inglés intermedio .92.

**Fase `revisar`**. Grid auto-fit `minmax(min(100%,340px),1fr)`.
- Tarjeta izquierda: "Encontré {n} skills en tu CV" + "Toca una para ver dónde la vi. Quita las que no reconozcas." + botón "Cambiar archivo".
  - Chips detectadas: activas en `--accent`/blanco; seleccionada con borde `3px solid var(--resalte)`; quitadas en blanco con borde punteado y tachado.
  - Al tocar una chip se abre la caja **"DÓNDE VI {SKILL}"** (fondo `--bg-elevated`, radio 16) con la cita del CV en cursiva + acción "No lo sé usar: quitar {skill}" / "Volver a incluir {skill}".
  - Caja de **Docker**: "Tu CV dice «Docker (conceptos)». ¿Lo usaste en algún proyecto?" · "Solo cuento lo que puedas defender en una entrevista." · [Sí, lo usé] [Solo conceptos]. Solo "Sí" lo suma.
  - **"¿También sabes…?"** · "No las vi en tu CV. Márcalas solo si las has usado." Chips "+ Node.js", "+ Cloud (AWS/Azure)", "+ React", "+ Pruebas de API" (marcadas: "✓ X" en `--accent`).
- Tarjeta derecha:
  - "TU CV APUNTA A": caja con borde `2px solid var(--accent)`, "Desarrollador Backend Jr", subtítulo "Spring Boot, APIs REST y SQL pesan más en tus proyectos" y pill "Sugerido" en lima. Enlace "¿Te interesa otro rol? Míralo en tu ruta" (→ /ruta con el panel de rama abierto).
  - "¿DÓNDE BUSCAS?": chips "Lima · 581", "Arequipa · 114", "Trujillo · 78", "Remoto · 114". Si no hay ninguna: "Elige al menos una ciudad para compararte con su mercado." y el CTA se deshabilita con el texto "Elige una ciudad para continuar".
  - CTA "Ver mi diagnóstico →".

**Fase `resultado`**. Grid auto-fit.
- Tarjeta noche (`--bg-noche`, radio 28, padding 32): anillo de 132px (`conic-gradient(var(--lima-fija) pct*3.6deg, var(--borde-noche) 0)`, centro de 104px) con "{pct}%" en Bricolage 38/800 · "TU MATCH CON EL MERCADO" · "Calzas con {N} de {T} ofertas de Backend Jr" · "en {ciudades} · cumples todas sus obligatorias" · caja "Lo que más te abre puertas: Docker: +{n} ofertas en unas 7 horas" · CTAs "Ver mis {k} ofertas para postular hoy" (lima) y "Ver mi ruta" (contorno blanco).
- Tarjeta derecha: "Tu perfil para este diagnóstico" con las chips ✓ en lima + "Leído de {archivo}…" + "Subir otra versión de mi CV".
- Completa el paso `cv` de la checklist.

### 3. Ofertas para mí (`Ofertas.jsx` + `OfertaDetalle.jsx` → una vista dividida)
- Cabecera: eti "OFERTAS PARA MÍ · BACKEND JR" · h1 "**{k} ofertas para postular hoy**" · sub "y {m} a una o dos skills de distancia. Ordenadas por cuánto cumples de lo obligatorio." + enlace **"¿De dónde salen?"** que despliega la nota de honestidad (antes estaba siempre visible arriba de la lista).
- Barra: pestañas **Recomendadas / Guardadas / Postuladas** con contador (activa: 700 + borde inferior `3px solid var(--accent)`) · filtros de modalidad Todas/Remoto/Híbrido/Presencial (activo `--text-primary`/blanco) · "Orden: mejor match | más recientes".
- Layout: `flex-wrap`. Lista `flex:1 1 300px; max-width:440px` y detalle `flex:2 1 380px`, sticky en `top:96px`. Si no caben, el detalle baja debajo de la lista.
- **Tarjeta de lista** (padding 16, radio 20, borde `2px solid transparent`; seleccionada `--accent` + sombra panel; hover `--borde-campo`):
  - Logo 44px, radio 12, con la inicial de la empresa (en producción, el logo real).
  - Puesto 15.5px/700 · "{empresa} · {ciudad} · {modalidad}" 13px · sueldo 13.5px/700.
  - Línea de brecha 12.5px/600: "Te falta: Docker" (`--alerta-fg`) o "✓ Cumples todas las obligatorias" (verde `--dato-4`).
  - "{portal} · hace {n} días" + "· Guardada" / "· Postulaste".
  - **Anillo de match** 54px: `conic-gradient(color pct*3.6deg, var(--linea) 0)` con centro blanco de 44px y "{pct}%". Color: 100 → `--dato-4`; ≥50 → `--accent`; <50 → `--alerta`.
- **Detalle (estructura de portal)**:
  - Cabecera: logo 48 · empresa · "{ciudad} · publicado en {portal} hace {n} días" · h2 puesto (Bricolage 28/700) · **sueldo destacado 18px/800 + "al mes"** · pills de modalidad y "Tiempo completo".
  - **CTAs según el match:**
    - 100% → primario "**Postular en {portal} ↗**" (enlace externo).
    - <100% → primario "**Aprender {skill} · {h} h**" (→ /ruta con el panel de esa skill) y secundario "Postular igual ↗".
    - Siempre: "Ajustar mi CV para esta oferta" (→ /cv?oferta=id) y "Guardar"/"Guardada" (toggle con icono bookmark y toast).
  - **Flujo «Postulada»:** al hacer clic en Postular se abre el portal; al volver (en el prototipo, 900 ms después; en producción, con `visibilitychange`/`focus`) aparece la banda noche con Lumi: "¿Pudiste postular en {portal}?" [Sí, postulé] [Todavía no]. "Sí" la mueve a **Postuladas**, muestra el toast "Listo. Pasó a «Postuladas»." y la banda verde "✓ Postulaste a esta oferta. La encuentras en «Postuladas»." con "Deshacer".
  - **Cómo calzas** (caja con fondo `#F1FADF` si 100%, si no `--bg-elevated`; radio 20): anillo 72px · veredicto ("Cumples todas las obligatorias. Puedes postular hoy." / "Te falta X y Y para cumplir todas las obligatorias.") · resumen "{a} de {b} obligatorias · {c} de {d} deseables" · **una sola lista** de requisitos (antes estaba duplicada en la columna y el panel lateral): nombre 14.5/700 · "Obligatorio|Deseable · nivel" · estado ("✓ Lo tienes" lima, "✗ Te falta" coral en obligatoria, "○ Te falta" gris en deseable) · cita del aviso en cursiva «…».
  - Secciones "Acerca del empleo" (texto), "Responsabilidades" (lista: las frases de los requisitos obligatorios), "Beneficios" (pills `--bg-elevated`) y "Sobre {empresa}" (caja con borde). Agregar a `OFERTAS` en `mercado.js` los campos nuevos: `intro`, `beneficios[]`, `sobre`, `logo`.
  - Al hacer clic en una oferta se completa el paso `oferta`.
- Estados vacíos (borde punteado `--borde-campo`, radio 24):
  - Guardadas: "Aún no guardas ofertas" / "Usa «Guardar» en cualquier aviso para volver a él después." / [Ver recomendadas].
  - Postuladas: "Todavía no registras postulaciones" / "Cuando postules en el portal, vuelve y Lumi te preguntará si lo hiciste para llevar la cuenta aquí." / [Ver recomendadas].
  - Filtro sin resultados: "No hay ofertas en modalidad {x}" / "Prueba con otra modalidad o quita el filtro." / [Quitar filtro].

### 4. Ruta de aprendizaje (`src/pages/Ruta.jsx`)
- Cabecera: eti "RUTA DE APRENDIZAJE" · h1 "Tu camino a Backend Jr, y lo que hay más allá" · "Hoy calzas con el {pct}% de las ofertas. Cada paso del tronco suma ofertas; las ramas son roles a los que ya estás a medio camino. Toca cualquier nodo."
- Leyenda: Lo tienes (lima) · Siguiente paso (`--accent`) · Aprendiendo (borde `--accent`) · Pendiente (borde `--borde-campo`) · Otro rol (línea punteada).
- **Grid de 5 columnas:** `minmax(150px,1fr) 28px minmax(210px,320px) 28px minmax(150px,1fr)`. Columna central = tronco, conectado con segmentos verticales de 2×28px en `--accent`. Las ramas se unen con `border-top: 2px dashed var(--borde-campo)`.
  - Fila 1: nodo noche "TU META · Desarrollador Backend Jr".
  - Fila 2: "LA BASE · YA LA TIENES" con chips de Java, Spring Boot, SQL, Git y APIs REST (✓ lima; ○ con borde si falta) · rama izquierda **Desarrollador Frontend Jr** ("A 1 skill: React", "412 ofertas activas").
  - Filas 3–5: nodos **Docker**, **Cloud (AWS/Azure)** y **Node.js** (botones de padding `16px 18px` y radio 18):
    - sabe: fondo `--resalte`, tag "LO TIENES", "Ya cuenta en tu diagnóstico".
    - siguiente (el primero pendiente): fondo `--accent`, texto blanco, halo `0 0 0 6px rgba(75,59,255,.18)` + sombra CTA, tag "SIGUIENTE" en lima.
    - aprendiendo: fondo blanco, borde `2px solid var(--accent)`, tag "APRENDIENDO".
    - pendiente: borde `1px solid var(--borde-campo)`, tag "{h} H".
    - Línea de ganancia acumulada: "+{n} ofertas · llegas a {pct}%".
    - Hover: `translateY(-2px)`.
  - Ramas izquierdas junto a Docker y Cloud: **Analista QA** ("A 2 skills: Pruebas funcionales, Pruebas de API", 298) y **Analista de Datos Jr** ("A 2 skills: Power BI, Estadística", 356).
  - Fila final: hito lima "AL COMPLETAR EL TRONCO · Calzas con el {pctFinal}% de Backend Jr" → rama derecha **SIGUIENTE NIVEL · Backend Semi-Senior** ("Con 1–2 años de experiencia · S/ 5,500 – 7,000").
- Ganancia por skill (mock): Docker +16 pts / 7 h · Cloud +10 / 11 h · Node.js +7 / 8 h · base 54%.
- **Panel lateral** (drawer fijo a la derecha, `min(440px,100vw)`, overlay `rgba(15,14,41,.35)`, sombra modal):
  - **Skill pendiente:** eti, título (Bricolage 30), pill "+{n} ofertas · +{p} puntos de match · ~{h} h", texto `PORQUE[k]`, "AVISOS QUE PASAN A «POSTULA HOY»" (ofertas donde esa skill es la única obligatoria que falta) y "RECURSOS · GRATIS PRIMERO" (`RECURSOS[k]` ordenados por precio; badge de tipo noche en texto, **sin emojis**; precio "Gratis" en lima). Acciones: **"Ya lo sé"** (la suma a `skills`, recalcula match, ofertas y ruta, y muestra "Ahora calzas con el {pct}% de las ofertas. Ver mis ofertas") y **"Lo estoy aprendiendo"** (toggle).
  - **Skill que ya tiene:** texto + "Aparece en {n} de los 8 avisos" + "Ver dónde lo vi en mi CV" (→ diagnóstico con la fuente abierta). Si ya la marcó: "Ya no lo sé (deshacer)".
  - **Rama/rol:** "OTRO ROL CON TU PERFIL" o "SIGUIENTE NIVEL", pill "{n} ofertas activas · {sueldo}", texto, chips "YA TIENES" (lima) y "TE FALTA" (contorno), acción "Preguntar a Lumi por este rol" (envía la pregunta al chat).
  - Abrir una skill completa el paso `ruta`.

### 5. Adaptar mi CV (`src/pages/CV.jsx`)
- Cabecera (sin cambios de copy): eti "ADAPTAR MI CV · DESARROLLADOR BACKEND JR" · h1 "Tu CV, con las palabras que usan los avisos" · "No inventamos experiencia: si algo no está en tu CV, no lo agregamos y te avisamos."
- Barra: segmentado **Con mejoras / Original** · chip "Para: {puesto} · {empresa}" con × (si viene de una oferta) · a la derecha "Copiar texto" (contorno) y "Descargar PDF" (primario).
- Se quitan el selector de 5 roles (el rol viene del diagnóstico) y el párrafo de leyenda "Las líneas en lila…".
- Layout `flex-wrap`: documento `flex:1.45 1 440px` (padding `clamp(24px,5vw,56px)`, radio 24, sombra panel) y panel `flex:1 1 300px`, sticky.
- **Documento:** CV completo de `CV_FRANK_RAW`. Los bloques mejorables (edu, perfil, sum-2, sum-3, dom-3, deb-1, habilidades) son clicables (padding `3–6px 8px`, margen negativo, radio 8):
  - pendiente lista: `#EFE9FF`.
  - pendiente de confirmar: `#FFF1EC`.
  - aplicada: `#EAF7E0`, con las keywords resaltadas en `#DDF3C8` y 700 `--resalte-fg`.
  - seleccionada: `outline 2px solid var(--accent)`.
  - descartada o vista Original: sin fondo.
  - Las tarjetas **ya no se abren dentro del documento**: así no lo empujan hacia abajo.
- **Panel:**
  1. Medidor noche **"PALABRAS DE LOS AVISOS EN TU CV"**: base tachada 62% → actual (Bricolage 40/800, blanco) + "+{n} puntos con tus cambios" + barra lima. Pesos (mock): edu 1 · perfil 6 · sum-2 4 · sum-3 3 · dom-3 2 · deb-1 2 · hab 5.
  2. **"Listas para aplicar · N"** + botón "Aplicar las N". Tarjetas (radio 18): sección 11px/800 `--accent` · después recortado a 110 caracteres. Al seleccionar: después completo, antes tachado, razón, [Aplicar] y "No aplica a mí".
  3. **"Necesitan tu confirmación · N"**: sección en `--alerta-fg` con "· CONFIRMA ANTES", caja de alerta coral y check "Confirmo que usé {skill} en ese proyecto y puedo explicarlo en una entrevista." **Aplicar queda deshabilitado** (`--accent-apagado`) hasta marcar el check.
  4. **"Aplicadas · N"**: filas verdes "✓ {sección}" + "Deshacer".
  5. "Restaurar {n} descartada(s)".
- Aplicar una mejora completa el paso `adaptar`.
- "Descargar PDF" en el prototipo abre una ventana de impresión con el texto; en producción, generar el PDF real del documento.

### 6. Consultar a Lumi (`src/pages/Chat.jsx`)
Sin rediseño. El prototipo solo simula respuestas. Integración nueva: "Preguntar a Lumi por este rol" (desde la Ruta) abre el chat y envía "¿Qué necesito para pasar a {rol}?".

### 7. Puertas sin diagnóstico (Ofertas, Ruta, CV)
Reemplaza `SinDiagnostico`: tarjeta centrada (máx. 560px, radio 28) con Lumi, eti de la sección, "Primero, deja que lea tu CV", "Para ordenar ofertas, armar tu ruta y adaptar tu CV necesito saber qué sabes hoy. Toma menos de un minuto." y los botones [Subir mi CV] [Usar el CV de ejemplo].

---

## Interactions & Behavior
- Transiciones: entrada de sección `lmiFade` (opacidad 0→1, translateY 8px→0) de 300–400ms ease-out · aparición de chips y marcas `lmiPop` 350ms · barras `width .4s` · hover de botones 200ms (`--duration`, `--ease-out`).
- Toast: pill noche abajo al centro, 2.6 s.
- Todo el estado nuevo persiste (Zustand `persist`).
- Responsive: con la barra lateral abierta y un ancho de main de unos 600px, todas las vistas se reacomodan (auto-fit o flex-wrap). No hay diseño móvil (no-objetivo de la spec).

## State Management (agregar a `src/store.js`)
- `bienvenidaVista: boolean` y `abrirBienvenida()`.
- `primerosPasos: { cuenta, cv, oferta, ruta, adaptar }` y `marcarPaso(id)`.
- Diagnóstico: `fase`, `archivo`, `progreso`, `skillsDetectadas[{k, fuente, y}]`, `removidas[]`, `dockerResp`, `extra[]`, `ciudades[]`. Se conserva `perfil`/`diagnostico`.
- Ofertas: `guardadas[]`, `postuladas[]`, `ofertaSeleccionada`, `tab`, `filtroModalidad`, `orden`, `preguntaPostulacion` (id pendiente).
- Ruta: `aprendiendo[]`. "Ya lo sé" usa el `guardarPerfilMotor({skills})` actual.
- CV: `aplicadas[]`, `confirmadas[]`, `descartadas[]`, `mejoraSeleccionada`, `vista`.

## Design Tokens (de `src/theme/tokens.css`)
| Uso | Token | Claro |
|---|---|---|
| Fondo página | `--bg-page` | #F7F7FC |
| Superficie | `--bg-surface` | #FFFFFF |
| Elevado | `--bg-elevated` | #F3F2FF |
| Noche | `--bg-noche` | #17153A |
| Texto | `--text-primary` / `--text-secondary` | #17153A / #55527A |
| Acción | `--accent` / `--accent-hover` | #4B3BFF / #3326D9 |
| Deshabilitado | `--accent-apagado` / `-fg` | #C9C4FF / #2E2A66 |
| Resalte | `--resalte` / `--resalte-fg` | #C6F24E / #2F3A0E |
| Línea / campo | `--linea` / `--borde-campo` | #EEEDF8 / #928BC0 |
| Alerta | `--alerta` / `-bg` / `-fg` | #FF6B4A / #FFE6DF / #B23A1E |
| Verde de match | `--dato-4` | #5A7D0C |

Colores nuevos sin token (agregarlos a `tokens.css`, también en `[data-theme="dark"]`):
- `--cv-pendiente` #EFE9FF
- `--cv-confirmar` #FFF1EC
- `--cv-aplicada` #EAF7E0
- `--cv-keyword` #DDF3C8
- `--match-ok-bg` #F1FADF
- `--punto-vacio` #D6D3F5 (ya existe como `--sobre-noche`)

Tipografía: Display **Bricolage Grotesque** (700–800; h1 `clamp(30px,4vw,46px)`, -0.02em) · Body **Onest** (400–800). Escala usada: 11, 12, 13, 14, 15, 16, 17, 18, 20, 22, 28, 30, 34, 38, 40.
Radios: 8, 10, 12, 14, 16, 18, 20, 24, 28, full. Sombras: `--sombra-cta`, `--sombra-panel`, `--sombra-modal`.

## Assets
- Mascota y logo: `src/mascota/Lumi.jsx` (el prototipo usa una copia estática de la pose `saluda` y del `LumiLogo`).
- Iconos: trazos de 2px estilo feather inline (panel, upload, help, send, external-link, bookmark), igual que los SVG que ya hay en `AppShell.jsx` y `Diagnostico.jsx`.
- Logos de empresas: placeholder con la inicial; en producción usar el logo real si el scraper lo trae.

## Files
- `LMI-U Prototipo Mejorado.dc.html`: el prototipo navegable con las 5 secciones. Se abre en el navegador junto con `support.js` (en la misma carpeta). Toda la lógica está en el `<script>` de la clase `Component`: datos, cálculos de match y handlers.
- `Analisis UX Lumi.dc.html`: el análisis heurístico, las alternativas evaluadas y las fuentes (el porqué de cada decisión).
- `support.js`: runtime necesario para abrir los `.dc.html`. No hay que portarlo.

## Orden sugerido de implementación
1. B1 + B2 (bugs críticos del CV) → PR pequeño.
2. AppShell: checklist + "Ver guía" + modal de bienvenida.
3. Diagnóstico: drag & drop, escáner, revisar y resultado.
4. Ofertas: vista dividida + guardar/postuladas (fusionar `Ofertas.jsx` y `OfertaDetalle.jsx`; mantener `/ofertas/:id` como deep link que selecciona la oferta).
5. Ruta: roadmap + drawer.
6. CV: documento + panel.
7. `npm run verify && npm run lint && npm run build`.
