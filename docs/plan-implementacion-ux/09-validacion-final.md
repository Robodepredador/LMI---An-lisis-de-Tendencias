# 09 · Validación final

Se ejecuta **una vez terminados los ocho pasos**. No sustituye a los criterios de aceptación de
cada paso: los da por hechos y comprueba que el conjunto funciona junto.

---

## 1. Puertas automáticas

```powershell
npm --prefix lmi-prototype run verify
```

```powershell
npm --prefix lmi-prototype run lint
```

```powershell
npm --prefix lmi-prototype run build
```

Los tres en verde. `verify` debe imprimir, entre otros:

```
check-tema: OK
check-datos: OK
check-mercado: 32 avisos con 144 frases literales
check-mercado: pct === round(N/T·100) en 6240 combinaciones de skills y ciudades
check-mercado: OK
✓ store: autenticación, cobro, compra, renovación, cuentas demo y persistencia
```

Si el número de avisos o de frases cambió, es que se editaron datos de `OFERTAS` de más: los
campos nuevos (`intro`, `sobre`, `beneficios`, `logo`) **no** alteran `req`.

### Errores típicos y qué significan

| Mensaje | Causa |
|---|---|
| `colores literales en JSX … data/mercado.js: '#126E6B'` | Se copió el hex del `logo` en vez del nombre del token (`05-ofertas.md` §3) |
| `cada token de color claro necesita su contraparte oscura` | Falta declarar un `--cv-*` o `--match-ok-bg` en `[data-theme="dark"]` |
| `tamanos de letra fuera de la escala declarada` | Se metió un `font-size` del diseño en `componentes.css` en vez de inline en JSX (`00-reglas-del-repo.md` §2) |
| `todos los radios deben salir de la escala o de un token` | Igual, con `border-radius: 18px` |
| `componentes.css no debe llevar colores literales` | Un `rgba()` de halo o sombra acabó en el CSS |
| fallo en `check-store` sobre cuentas demo | Falta alguna clave nueva en `instantanea`, `entrar` o `entrarDemo` (`02-tokens-y-store.md` §B.3) |

---

## 2. Guion de prueba manual · recorrido completo

Cuentas demo disponibles (`src/data/demo.js`):

| id | Nombre | Plan | Diagnóstico |
|---|---|---|---|
| `frank` | Frank Li Figueroa Rodríguez | pro | sí |
| `valeria` | Valeria Ríos | free | sí |
| `diego` | Diego Ramos | free (2 usadas) | — |
| `martin` | Martín Salas | institucional | — |

### 2.1 Primer inicio, de cero

1. Vaciar el `localStorage` (`lmiu`) y recargar.
2. Registrar una cuenta nueva.
   - [ ] Se abre la bienvenida con el nombre de pila correcto.
   - [ ] La barra lateral muestra «Tus primeros pasos · 1 de 5».
3. Pulsar `Empezar con mi CV`.
   - [ ] Navega a `/diagnostico`, fase `subir`, stepper en «Tu CV».
4. Arrastrar un PDF cualquiera sobre la zona.
   - [ ] La zona reacciona al arrastrar y el título cambia.
   - [ ] Al soltarlo arranca el escáner: línea, marcas en orden, 4 etapas, chips.
5. Esperar a `revisar`.
   - [ ] 10 chips, caja de Docker, «¿También sabes…?», rol sugerido, 4 ciudades con conteo.
6. Quitar una skill, responder «Solo conceptos» a Docker, marcar `React`.
7. Deseleccionar todas las ciudades.
   - [ ] El CTA se deshabilita y aparece el aviso.
8. Volver a marcar Lima y Arequipa. Pulsar `Ver mi diagnóstico →`.
   - [ ] Checklist a **2 de 5**.
   - [ ] El `%` del anillo coincide con el que luego dirá la Ruta.

### 2.2 Coherencia de los números · lo más importante

Con el mismo perfil, anotar y comparar:

| Dónde | Qué | Debe coincidir |
|---|---|---|
| Resultado del diagnóstico | `{pct}%` del anillo | ← |
| Ruta, cabecera | `Hoy calzas con el {pct}% de las ofertas` | ← igual |
| Resultado · `Lo que más te abre puertas` | skill y horas | ← igual al primer nodo del tronco |
| Ruta · primer nodo | `+{n} ofertas · llegas a {pct}%` | ← igual |
| Ofertas · detalle de la oferta al 75% | `Aprender {skill} · {h} h` | ← mismas horas |

- [ ] Los cinco cuadran. **Si uno discrepa, hay un número escrito a mano en alguna parte.**
      Ese es exactamente el fallo que `lib/mercado.js` existe para evitar.

### 2.3 Ofertas

9. Ir a `Ofertas para mí`.
   - [ ] Checklist a **3 de 5** al seleccionar la primera oferta.
   - [ ] `¿De dónde salen?` despliega la nota de honestidad.
10. Probar las tres pestañas, los cuatro filtros de modalidad y los dos órdenes.
11. Guardar una oferta → pestaña `Guardadas` → aparece.
12. En una oferta al 100%, pulsar `Postular en …`, cambiar de pestaña del navegador y volver.
    - [ ] Aparece la banda noche. `Sí, postulé` la mueve y saca el toast.
    - [ ] `Deshacer` la devuelve.
13. En una oferta al 75%, pulsar `Aprender Docker · 7 h`.
    - [ ] Abre `/ruta` con el panel de Docker ya desplegado.
    - [ ] Checklist a **4 de 5**.

### 2.4 Ruta

14. - [ ] El tronco tiene los nodos que devuelve `rutaDe()`, **sin Node.js**.
    - [ ] Las ramas muestran los roles reales con su distancia.
15. Pulsar `Ya lo sé` en Docker.
    - [ ] Toast con el `%` nuevo.
    - [ ] Volver a `/ofertas`: hay más ofertas al 100% que antes.
    - [ ] Volver a `/diagnostico/resultado`: el `%` subió.
    - [ ] Volver a `/ruta`: el tronco tiene un nodo menos.
16. Deshacerlo (`Ya no lo sé`) y comprobar que todo vuelve atrás.
17. Pulsar `Preguntar a Lumi por este rol` en una rama.
    - [ ] El chat abre con la pregunta **escrita y sin enviar**.
    - [ ] El contador de consultas del plan gratis **no** bajó.

### 2.5 CV

18. Ir a `Adaptar mi CV`.
    - [ ] Encabezado: Frank + contacto de Frank (B2).
    - [ ] No hay selector de roles.
19. `Aplicar las 6`.
    - [ ] Medidor 62 → 83, `+21 puntos`.
    - [ ] `Listas · 0`, `Necesitan tu confirmación · 1`, `Aplicadas · 6` (B1).
    - [ ] Checklist a **5 de 5** y la tarjeta **desaparece** de la barra lateral.
20. Intentar aplicar `m-dom-3` sin marcar el check.
    - [ ] No se aplica. Sale el toast. El botón está `disabled`.
21. Marcar el check y aplicar.
    - [ ] Se aplica. Medidor a 85.
22. `Copiar texto` y pegar en un editor.
    - [ ] El texto refleja exactamente lo aplicado y nada más.

### 2.6 Persistencia y cuentas

23. Recargar la página en cada sección.
    - [ ] Todo el estado sobrevive (guardadas, postuladas, aplicadas, checklist).
    - [ ] La bienvenida **no** se reabre.
24. `entrarDemo('valeria')` → tocar cosas → `entrarDemo('martin')`.
    - [ ] Martín arranca limpio: checklist vacía, sin guardadas, sin aplicadas.
    - [ ] Volver a Valeria: su estado sigue intacto.
25. `salir()` y volver a entrar con la misma cuenta.
    - [ ] Todo sigue.

### 2.7 Planes y puertas

26. Con `diego` (free, sin diagnóstico):
    - [ ] `/ofertas`, `/ruta` y `/cv` muestran la puerta nueva con su etiqueta.
    - [ ] Los dos botones de la puerta funcionan.
27. Con `valeria` (free, con diagnóstico):
    - [ ] Las tres pantallas salen envueltas en `BloqueoPro`.
    - [ ] Nada se desborda del muro: ni el detalle pegajoso de Ofertas, ni el drawer de la Ruta,
          ni el panel del CV.

### 2.8 Tema y movimiento

28. Alternar claro/oscuro en cada pantalla nueva.
    - [ ] Nada desaparece ni queda ilegible.
    - [ ] Las tarjetas noche siguen con lima; el documento del CV y la miniatura siguen siendo
          papel blanco con texto oscuro.
29. Activar `prefers-reduced-motion: reduce` en el SO o en DevTools.
    - [ ] El escáner no anima y llega igual a `revisar`.
    - [ ] Los pops, los fades y el drawer no se mueven.

### 2.9 Teclado y lector de pantalla

30. Recorrer cada pantalla nueva solo con Tab / Shift+Tab / Enter / Espacio / Escape.
    - [ ] La zona de carga es alcanzable y se activa con Enter y Espacio.
    - [ ] La bienvenida atrapa el foco y Escape la cierra.
    - [ ] El drawer de la Ruta atrapa el foco, Escape lo cierra, y el foco vuelve al nodo.
    - [ ] Los chips, pestañas y filtros tienen estado accesible (`aria-pressed` o `aria-current`).
    - [ ] Los toasts se anuncian (`role="status"`) sin robar el foco.

### 2.10 Ancho y reflujo

31. Con la barra lateral abierta, estrechar la ventana hasta ~900 px y luego a ~700 px.
    - [ ] Ofertas: el detalle baja debajo de la lista.
    - [ ] Diagnóstico y CV: las columnas se apilan.
    - [ ] Ruta: el grid de 5 columnas se adapta o scrollea horizontalmente **dentro de su
          contenedor**, sin provocar scroll horizontal en la página entera.
    - [ ] La bienvenida no desborda la ventana.
32. Con el historial lleno (10+ conversaciones) y la ventana a 700 px de alto.
    - [ ] La checklist y el medidor del plan siguen visibles; el historial scrollea.

---

## 3. Lo que queda fuera y hay que decir al entregar

Dejarlo escrito en el PR, no en un comentario perdido:

1. **El escáner no parsea PDF.** Es un temporizador de 5 s sobre datos fijos. La barra de progreso
   no refleja trabajo real. El handoff lo asume, pero hay que repetirlo al entregar.
2. **El CV es siempre el de Frank**, sea cual sea la cuenta. Es la contrapartida de 1.
3. **Los campos de portal (`intro`, `sobre`, `beneficios`, `logo`) solo existen en los 8 avisos de
   Backend Jr.** Los otros 24 ocultan esas secciones.
4. **«Backend Semi-Senior» es contenido editorial**, no sale del catálogo, y por eso no declara
   número de ofertas activas.
5. **`Descargar PDF`** sigue siendo `window.print()` si no se implementó la generación real con
   `jspdf`.
6. **No hay diseño móvil.** Es un no-objetivo de la spec; las vistas reflúyen pero no están
   diseñadas para teléfono.

---

## 4. Resumen de archivos tocados

| Archivo | Paso | Tipo de cambio |
|---|---|---|
| `src/theme/tokens.css` | 02 | 5 tokens nuevos ×2 bloques |
| `src/theme/global.css` | 02 | `lmiPop` + `.animate-pop` |
| `src/store.js` | 02 | 6 claves nuevas en 5 sitios + 7 acciones |
| `src/components/Modal.jsx` | 03 | prop `cabecera` y `ancho` |
| `src/components/Bienvenida.jsx` | 03 | **nuevo** |
| `src/components/PrimerosPasos.jsx` | 03 | **nuevo** |
| `src/layouts/AppShell.jsx` | 03 | botón «Ver guía», checklist, modal |
| `src/data/cv_frank.js` | 04, 07 | `SKILLS_DETECTADAS`, `DOCKER_DUDA`, `SKILLS_SUGERIDAS`, `KW_BASE`, `peso`, `alertaConfirmar` |
| `src/pages/Diagnostico.jsx` | 04 | reescritura grande |
| `src/pages/DiagnosticoResultado.jsx` | 04 | rediseño de la tarjeta noche |
| `src/data/mercado.js` | 05, 06 | `intro`/`sobre`/`beneficios`/`logo` ×8, `SIGUIENTE_NIVEL` |
| `src/pages/Ofertas.jsx` | 05 | reescritura (vista dividida) |
| `src/pages/OfertaDetalle.jsx` | 05 | pasa a redirección |
| `src/pages/Ruta.jsx` | 06 | reescritura (roadmap + drawer) |
| `src/pages/CV.jsx` | 01, 07 | B1/B2 y reestructuración |
| `src/theme/cv-documento.css` | 07 | migración de washes a tokens |
| `src/components/mercado.jsx` | 08 | `SinDiagnostico` rediseñada |
| `src/components/Toast.jsx` | 08 | **nuevo** |
| `src/pages/Chat.jsx` | 08 | precarga `?q=` |

Sin tocar: `src/lib/mercado.js`, `src/lib/motor.js`, `scripts/*`, `src/mascota/*`,
`src/components/Paywall.jsx`, `src/data/catalogo.json`.

> Si hubo que **modificar `src/lib/mercado.js` o cualquier script de `scripts/`**, parar y
> revisarlo: este plan está diseñado para no tocarlos. Cambiar el motor o sus pruebas para que
> cuadre una pantalla es cómo se rompen las invariantes que `check-mercado` protege.
