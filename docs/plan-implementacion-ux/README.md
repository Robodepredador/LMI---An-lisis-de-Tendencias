# Plan de implementación · Mejoras UX de los 5 casos de uso (LMI-U)

Plan ejecutable para llevar el prototipo de `docs/design_handoff_lmi_mejoras_ux/` al código de
`lmi-prototype`. Está escrito para que un agente lo implemente **sin acceso al prototipo ni a la
conversación donde se analizó**: todo lo que hace falta está aquí o en los archivos del repo que
este plan nombra por ruta y línea.

---

## Ubicación de todo

| Qué | Dónde |
|---|---|
| **Este plan** | `lmi-prototype/docs/plan-implementacion-ux/` |
| Capturas del prototipo | `lmi-prototype/docs/plan-implementacion-ux/capturas/` (23 archivos) |
| Handoff de diseño original | `lmi-prototype/docs/design_handoff_lmi_mejoras_ux/README.md` |
| Prototipo navegable | `lmi-prototype/docs/design_handoff_lmi_mejoras_ux/LMI-U Prototipo Mejorado.dc.html` |
| Análisis UX (el porqué) | `lmi-prototype/docs/design_handoff_lmi_mejoras_ux/Analisis UX Lumi.dc.html` |
| Código a modificar | `lmi-prototype/src/` |

### Cómo abrir el prototipo

El `.dc.html` necesita `support.js` servido por HTTP; con `file://` se rompe y se ve como
`{{ plantillas }}` sin renderizar. Está dentro del proyecto, así que el dev server de vite lo sirve:

```powershell
npm --prefix lmi-prototype run dev
```

Luego abrir `http://localhost:5173/docs/design_handoff_lmi_mejoras_ux/LMI-U%20Prototipo%20Mejorado.dc.html`
(si el 5173 está ocupado, vite asigna otro puerto y lo imprime en consola).

El estado del prototipo vive en `localStorage` bajo `lmiu-mejorado-v1` y `lmiu-mejorado-v1-bv`.
Para volver al primer inicio (modal de bienvenida + puerta sin diagnóstico), en la consola:

```js
localStorage.removeItem('lmiu-mejorado-v1'); localStorage.removeItem('lmiu-mejorado-v1-bv'); location.reload();
```

Atajo: en la fase `subir` el botón «Probar con el CV de ejemplo de Frank» **salta** el escáner y va
directo al resultado. Para ver el escáner hay que soltar un archivo en la zona de carga.

---

## Archivos de este plan, en orden de lectura

| # | Archivo | Qué contiene |
|---|---|---|
| — | [`PROMPT-AGENTE.md`](PROMPT-AGENTE.md) | El mensaje con el que se arranca al agente que implementa. |
| 0 | [`00-reglas-del-repo.md`](00-reglas-del-repo.md) | **Leer siempre antes de escribir código.** Qué rompe `npm run verify`, los patrones del repo, lo que ya existe y no hay que reescribir. |
| 1 | [`01-bugs-cv-b1-b2.md`](01-bugs-cv-b1-b2.md) | B1 y B2 de `CV.jsx`. Los dos bugs críticos. PR pequeño. |
| 2 | [`02-tokens-y-store.md`](02-tokens-y-store.md) | Tokens nuevos en `tokens.css` y todo el estado nuevo en `store.js`. Base de los pasos 3–7. |
| 3 | [`03-appshell-bienvenida-checklist.md`](03-appshell-bienvenida-checklist.md) | Modal de bienvenida, botón «Ver guía», tarjeta «Tus primeros pasos». |
| 4 | [`04-diagnostico.md`](04-diagnostico.md) | Drag & drop, escáner en vivo, fase revisar, fase resultado. La pantalla más grande. |
| 5 | [`05-ofertas.md`](05-ofertas.md) | Vista dividida, pestañas, guardadas/postuladas, detalle con estructura de portal. |
| 6 | [`06-ruta.md`](06-ruta.md) | Roadmap con tronco y ramas + drawer lateral. **Contiene un conflicto bloqueante con el prototipo: leerlo entero antes de empezar.** |
| 7 | [`07-cv.md`](07-cv.md) | Documento + panel de sugerencias. Depende de que B1 esté hecho. |
| 8 | [`08-puertas-y-estados-vacios.md`](08-puertas-y-estados-vacios.md) | `SinDiagnostico` rediseñada, estados vacíos, toast. |
| 9 | [`09-validacion-final.md`](09-validacion-final.md) | Checklist de aceptación de todo el conjunto y guion de prueba manual. |

---

## Reglas de ejecución

1. **Un paso a la vez, en orden.** Los pasos 3–8 asumen que el 2 (tokens y store) está hecho.
2. **`npm run verify` al final de cada paso.** Si falla, se arregla antes de pasar al siguiente.
   Nunca se avanza con verify en rojo.
3. **Al terminar cada paso**, además: `npm run lint` y `npm run build`.
4. **No inventar colores.** Todo color sale de `var(--token)`. Ver `00-reglas-del-repo.md` §1.
5. **No copiar el `<script>` del prototipo.** Es un framework distinto (`x-dc`). Se recrea el
   diseño con React + los patrones del repo.
6. **Los números salen del motor** (`src/lib/mercado.js`), no de los mocks del prototipo.
   Ver `00-reglas-del-repo.md` §6 y `06-ruta.md` §1.

---

## Índice de capturas

| Archivo | Pantalla |
|---|---|
| `01-bienvenida-modal.jpg` | Modal de bienvenida, primer inicio |
| `02-diagnostico-stepper.jpg` | Stepper de 3 pasos · Tu CV / Lo que encontré / Tu match |
| `03-diagnostico-subir-dropzone.jpg` | Fase `subir`, zona de carga en reposo |
| `04-diagnostico-escaneando.jpg` | Fase `escaneando`: miniatura, línea de escaneo, marcas, 4 etapas |
| `05-diagnostico-revisar.jpg` | Fase `revisar`: chips, caja Docker, «¿También sabes…?», rol y ciudades |
| `06-diagnostico-revisar-chip-fuente.jpg` | Chip seleccionado con la caja «DÓNDE VI …» abierta |
| `06b-diagnostico-donde-vi-detalle.png` | Recorte de la cita y la acción «No lo sé usar: quitar …» |
| `07-diagnostico-resultado.jpg` | Fase `resultado`: tarjeta noche con anillo + perfil |
| `08-ofertas-split-nota-honestidad.jpg` | Nota «¿De dónde salen?» desplegada |
| `09-ofertas-split-match-100.jpg` | Vista dividida, oferta al 100% |
| `10-ofertas-detalle-secciones-portal.jpg` | Acerca del empleo / Responsabilidades / Beneficios / Sobre la empresa |
| `11-ofertas-detalle-75-aprender-docker.jpg` | Oferta al 75% con CTA «Aprender Docker · 7 h» |
| `12-ofertas-guardadas-vacio.jpg` | Pestaña Guardadas vacía |
| `13-ofertas-banda-pudiste-postular.jpg` | Banda noche «¿Pudiste postular en …?» |
| `14-ofertas-tras-postular.jpg` | Contadores tras «Sí, postulé» (Recomendadas 7 · Postuladas 1) |
| `15-ruta-roadmap-arriba.jpg` | Roadmap: meta, la base, Docker (SIGUIENTE), ramas |
| `16-ruta-roadmap-abajo.jpg` | Roadmap: hito final y rama «Siguiente nivel» |
| `17-ruta-drawer-skill.jpg` | Drawer de una skill del tronco con recursos |
| `18-cv-documento-y-panel.jpg` | CV: documento + panel, estado inicial |
| `19-cv-panel-necesitan-confirmacion.jpg` | Panel con «Necesitan tu confirmación · 1» |
| `20-cv-tarjeta-confirmar-aplicar-deshabilitado.jpg` | Tarjeta con check y «Aplicar» deshabilitado |
| `21-cv-tras-aplicar-las-6.jpg` | Tras «Aplicar las 6»: medidor 62 → 83, la de confirmar **sin aplicar** |
| `22-puerta-sin-diagnostico.jpg` | Puerta «Primero, deja que lea tu CV» |
