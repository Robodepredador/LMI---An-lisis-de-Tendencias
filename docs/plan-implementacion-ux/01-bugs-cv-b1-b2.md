# 01 · Bugs críticos del CV (B1 y B2)

**PR pequeño y autocontenido.** Un solo archivo: `src/pages/CV.jsx`. No depende de ningún otro paso
y no introduce estado nuevo. Hacerlo primero.

Requisito previo: haber leído [`00-reglas-del-repo.md`](00-reglas-del-repo.md).

---

## B1 · El CV se auto-confirma por el usuario

### El defecto

`src/pages/CV.jsx:129-152`, tal como está hoy:

```jsx
const alternarAplicada = (id) => {
  const mej = buscarMejora(id);
  if (!mej) return;
  if (mej.confirmar && !estaConfirmada(id) && !estaAplicada(id)) {
    setConfirmadas((prev) => [...prev, id]);      // ← (a) auto-confirma al aplicar
  }
  setAplicadas((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  );
};

const aplicarTodas = () => {
  const todosIds = mejoras.map((m) => m.id);
  const aConfirmarIds = mejoras.filter((m) => m.confirmar).map((m) => m.id);
  setConfirmadas((prev) => Array.from(new Set([...prev, ...aConfirmarIds])));  // ← (b)
  setAplicadas(todosIds);                                                      // ← (c)
  setAbierta(null);
};
```

Tres fallos, el mismo problema de fondo:

- **(a)** Aplicar una mejora que exige confirmación la marca como confirmada sin que el usuario
  haya afirmado nada.
- **(b)** «Aplicar todas» confirma en bloque **todas** las que requieren confirmación.
- **(c)** Y las aplica.

Resultado: el CV del estudiante afirma que desarrolló endpoints en Python y procesó audio en tiempo
real porque pulsó un botón que decía otra cosa. Viola directamente el anti-objetivo de la spec
(`docs/superpowers/specs/2026-10-23-motor-decision-design.md`): **el CV no puede inventar experiencia.**

En los datos reales de Backend Jr hay exactamente una mejora así: `m-dom-3`, con
`confirmar: 'Python'` (`src/data/cv_frank.js:195-210`).

### Cómo debe quedar

Regla única: **una mejora con `confirmar` solo se aplica si su id está en `confirmadas`.**

```jsx
const alternarAplicada = (id) => {
  const mej = buscarMejora(id);
  if (!mej) return;
  // Quitar una aplicada no necesita permiso: solo aplicarla.
  if (!estaAplicada(id) && mej.confirmar && !estaConfirmada(id)) {
    avisar(`Primero confirma que usaste ${mej.confirmar} en ese proyecto.`);
    return;
  }
  setAplicadas((prev) =>
    prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
  );
};
```

```jsx
// Solo las que no piden confirmación. Las otras se aplican una a una, tras confirmar.
const listasParaAplicar = mejoras.filter((m) => !m.confirmar && !estaAplicada(m.id));

const aplicarListas = () => {
  setAplicadas((prev) => Array.from(new Set([...prev, ...listasParaAplicar.map((m) => m.id)])));
  setAbierta(null);
};
```

### Cambios de copy

| Dónde | Antes | Después |
|---|---|---|
| `CV.jsx:292` botón | `Aplicar todas` | `Aplicar las {listasParaAplicar.length}` |
| toast nuevo | — | `Primero confirma que usaste {skill} en ese proyecto.` |

El botón se oculta (o se deshabilita con `--accent-apagado`) cuando `listasParaAplicar.length === 0`.
«Ningún botón puede no llevar a ninguna parte» (§8.1 de las reglas).

### El toast

Aún no existe `.toast` en el repo. Para este paso basta una implementación mínima dentro de
`CV.jsx`; el paso 8 la extrae a componente compartido cuando Ofertas y Ruta también la necesiten.

```jsx
const [toast, setToast] = useState('');
const tToast = useRef(null);
const avisar = (t) => {
  clearTimeout(tToast.current);
  setToast(t);
  tToast.current = setTimeout(() => setToast(''), 2600);
};
useEffect(() => () => clearTimeout(tToast.current), []);
```

Marcado, al final del `contenido`:

```jsx
{toast && (
  <div
    role="status"
    className="animate-fade-up"
    style={{
      position: 'fixed', left: '50%', bottom: 28, transform: 'translateX(-50%)', zIndex: 60,
      background: 'var(--bg-noche)', color: 'var(--blanco-fijo)',
      padding: '12px 22px', borderRadius: 'var(--radio-full)',
      fontSize: 13.5, fontWeight: 600, boxShadow: 'var(--sombra-panel)',
    }}
  >
    {toast}
  </div>
)}
```

`role="status"` hace que un lector de pantalla lo anuncie sin robar el foco.

### Efecto colateral que NO hay que tocar

`copiarTexto()` (`CV.jsx:155-190`) ya decide por `estaAplicada(id)`. Al arreglar B1, el texto
copiado deja de incluir las mejoras sin confirmar **automáticamente**. No hay que cambiar nada ahí.
Comprobarlo en la aceptación.

---

## B2 · Encabezado del CV con datos de dos personas

### El defecto

`src/pages/CV.jsx:320-321`:

```jsx
<h1 className="cv-hoja-nombre">{usuario?.nombre || CV_FRANK_RAW.nombre}</h1>
<div className="cv-hoja-contacto">{CV_FRANK_RAW.contacto}</div>
```

El nombre sale de la sesión y el contacto del CV parseado. Con la cuenta demo de Valeria, el
documento dice **«Valeria Ríos»** sobre **`+51 910981285 | frankfrodriguez12@gmail.com`**. Son dos
personas en la misma hoja.

### El arreglo

Nombre y contacto salen **del mismo origen: el CV parseado.**

```jsx
<h1 className="cv-hoja-nombre">{CV_FRANK_RAW.nombre}</h1>
<div className="cv-hoja-contacto">{CV_FRANK_RAW.contacto}</div>
```

Y en `copiarTexto()` ya es así (`CV.jsx:156-157` usa `CV_FRANK_RAW.nombre`), así que queda coherente.

Tras el cambio, `usuario` deja de usarse en el archivo: quitar la línea
`const usuario = useApp((s) => s.usuario);` (`CV.jsx:108`) y el import de `useApp` si no queda otro
uso. `npm run lint` (oxlint) avisa de variables sin usar.

### Por qué está bien que el CV sea siempre el de Frank

Es la limitación aceptada de la demo: no hay parseo de PDF real, así que el documento siempre es
`CV_FRANK_RAW`. El handoff lo acepta explícitamente («En la demo: "Frank Li Figueroa Rodríguez" +
su contacto»). Lo que no se acepta es **mezclar** dos identidades.

Dejarlo anotado en el código para que nadie lo "arregle" al revés:

```jsx
// El documento es el CV parseado, no la identidad de la sesión: mezclarlos
// ponía el nombre de la sesión sobre el contacto de Frank (B2 del handoff).
// Mientras no haya parseo real de PDF, el CV de la demo es siempre el de Frank.
```

---

## Criterios de aceptación

Marcar uno por uno. Cuenta demo con plan Pro y diagnóstico hecho, en `/cv`.

- [ ] **B2-1** · El encabezado muestra «Frank Li Figueroa Rodríguez» sobre
      `+51 910981285 | frankfrodriguez12@gmail.com | LinkedIn`, sea cual sea la cuenta con sesión abierta.
- [ ] **B2-2** · Probado con **al menos dos** cuentas demo distintas; el encabezado no cambia.
- [ ] **B1-1** · El botón dice «Aplicar las 6» (no «Aplicar todas»), porque de las 7 mejoras de
      Backend Jr solo 6 no piden confirmación.
- [ ] **B1-2** · Al pulsarlo, se aplican 6. `m-dom-3` (la de Python) **sigue sin aplicar**.
      Comparar con `capturas/21-cv-tras-aplicar-las-6.jpg`.
- [ ] **B1-3** · Tras pulsarlo, el botón desaparece o queda deshabilitado (ya no quedan listas).
- [ ] **B1-4** · Abrir `m-dom-3` y pulsar «Aplicar» **sin** marcar el check: no se aplica y sale el
      toast «Primero confirma que usaste Python en ese proyecto.»
- [ ] **B1-5** · Marcar el check y pulsar «Aplicar»: ahora **sí** se aplica.
- [ ] **B1-6** · Desmarcar el check de una mejora ya aplicada: el comportamiento es coherente
      (decisión recomendada: desconfirmar **también desaplica**, porque dejarla aplicada sin
      confirmación reintroduce el bug).
- [ ] **B1-7** · Quitar una mejora ya aplicada (deshacer) **no** pide confirmación.
- [ ] **B1-8** · «Copiar texto» con `m-dom-3` sin confirmar **no** incluye el texto de esa mejora;
      con ella confirmada y aplicada, **sí**.
- [ ] El toast desaparece solo a los ~2.6 s y no deja temporizadores vivos al desmontar.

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

Los tres en verde antes de pasar al paso 02.

## Capturas de referencia

- `capturas/18-cv-documento-y-panel.jpg` — estado inicial
- `capturas/20-cv-tarjeta-confirmar-aplicar-deshabilitado.jpg` — el check y el botón apagado
- `capturas/21-cv-tras-aplicar-las-6.jpg` — **la prueba de B1**: «Listas para aplicar · 0»,
  «Necesitan tu confirmación · 1», «Aplicadas · 6»

> En este paso **solo** se arregla la lógica. El rediseño visual del panel
> (medidor, listas, tarjetas) es el paso 07. Aquí el panel aún no existe: las aceptaciones B1-2 y
> B1-3 se comprueban sobre la UI actual (la barra con «N de M mejoras aplicadas»).
