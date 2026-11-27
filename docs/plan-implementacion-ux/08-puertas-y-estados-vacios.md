# 08 · Puertas, estados vacíos y toast compartido

Paso de limpieza. Corto. Depende de los pasos 05 y 07 (ahí nacen las piezas que aquí se unifican).

Archivos: `src/components/mercado.jsx` (`SinDiagnostico`), `src/components/Toast.jsx` (nuevo),
`src/pages/Chat.jsx` (precarga de pregunta).

Captura: `capturas/22-puerta-sin-diagnostico.jpg`.

---

## 1. `SinDiagnostico` rediseñada (pantalla 7 del handoff)

### 1.1 Lo que hay hoy

`src/components/mercado.jsx:123`:

```jsx
<h1>Primero, tu diagnóstico</h1>
<p>{que} se ordena contra tu propia brecha, así que necesito saber qué sabes hoy.
   Son 3 pasos y no tienes que escribir nada.</p>
<Link to="/diagnostico">Hacer mi diagnóstico →</Link>
```

Un solo CTA, y habla de «3 pasos» cuando el flujo nuevo es soltar un archivo.

### 1.2 Lo que debe quedar

Tarjeta centrada, `maxWidth: 560`, `borderRadius: 28`, `padding: 40`, `gap: 16`,
`background: var(--bg-surface)`, `border: '1px solid var(--linea)'`, `textAlign: 'center'`.

```
[<Lumi pose="saluda" alto={96} />]
{ETIQUETA DE LA SECCIÓN}                      ← eti, 11px/800, var(--accent)
Primero, deja que lea tu CV                   ← var(--font-display), 30px/700
Para ordenar ofertas, armar tu ruta y adaptar tu CV necesito saber qué sabes hoy.
Toma menos de un minuto.
[Subir mi CV]  [Usar el CV de ejemplo]
```

La prop cambia de `que` (texto largo) a `eti` (la etiqueta corta de la sección), porque el párrafo
ahora es fijo:

| Pantalla | `eti` |
|---|---|
| `Ofertas.jsx` | `OFERTAS PARA MÍ` |
| `Ruta.jsx` | `RUTA DE APRENDIZAJE` |
| `CV.jsx` | `ADAPTAR MI CV` |

Botones:

| Botón | Clase | Destino |
|---|---|---|
| `Subir mi CV` | `btn btn--acento` | `/diagnostico` |
| `Usar el CV de ejemplo` | `btn btn--linea` | `/diagnostico?demo=1` |

`?demo=1` lo lee `Diagnostico.jsx` y dispara el mismo camino que «Probar con el CV de ejemplo de
Frank» de la fase `subir`. Los dos botones llevan a alguna parte (§8.1 de las reglas).

Actualizar las tres llamadas: `Ofertas.jsx`, `Ruta.jsx`, `CV.jsx`.

---

## 2. Toast compartido

El paso 01 dejó un toast local en `CV.jsx`. Los pasos 05 (guardar, postular) y 06 («Ya lo sé»)
también lo necesitan. Extraerlo ahora, no antes: tres usos justifican el componente, uno no.

```jsx
// src/components/Toast.jsx
export default function Toast({ texto }) {
  if (!texto) return null;
  return (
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
      {texto}
    </div>
  );
}
```

Y un hook mínimo junto a él:

```jsx
export function useToast() {
  const [texto, setTexto] = useState('');
  const ref = useRef(null);
  const avisar = useCallback((t) => {
    clearTimeout(ref.current);
    setTexto(t);
    ref.current = setTimeout(() => setTexto(''), 2600);
  }, []);
  useEffect(() => () => clearTimeout(ref.current), []);
  return { texto, avisar };
}
```

2.6 s, como pide el handoff. `--bg-noche` y `--blanco-fijo` para que siga siendo una píldora
oscura en los dos temas.

> No meterlo en `src/components/mercado.jsx`: ese archivo exporta solo componentes a propósito
> (ver el comentario de cabecera de `src/lib/motor.js`), y mezclar un hook ahí rompe el refresco
> en caliente de Vite en todas las pantallas que lo importan.

### Inventario de toasts

| Mensaje | Dónde | Paso |
|---|---|---|
| `Primero confirma que usaste {skill} en ese proyecto.` | CV | 01 |
| `Guardada. La encuentras en «Guardadas».` | Ofertas | 05 |
| `Quitada de guardadas` | Ofertas | 05 |
| `Listo. Pasó a «Postuladas».` | Ofertas | 05 |
| `Ahora calzas con el {pct}% de las ofertas.` | Ruta | 06 |

---

## 3. Precarga de pregunta en el chat

Desde la Ruta, «Preguntar a Lumi por este rol» navega a
`/chat?q=¿Qué necesito para pasar a {rol}?`.

En `src/pages/Chat.jsx`, al montar:

```jsx
const [params, setParams] = useSearchParams();
useEffect(() => {
  const q = params.get('q');
  if (!q) return;
  setTexto(q);                                   // el estado del input del chat
  params.delete('q');
  setParams(params, { replace: true });          // un refresh no lo repite
}, []);  // solo al montar
```

**No llamar a `enviar()`.** El chat consume una consulta del plan gratis vía
`registrarConsulta()`; enviarla sin que el usuario pulse le gasta la cuota. Ver `06-ruta.md` §5.6.

---

## 4. Repaso de «ningún botón puede no llevar a ninguna parte»

Antes de cerrar el paso, recorrer la app y comprobar que cada control nuevo hace algo:

| Control | Destino / efecto |
|---|---|
| Bienvenida · `Empezar con mi CV` | cierra + `/diagnostico` |
| Bienvenida · `Explorar por mi cuenta` | cierra |
| Cabecera · `Ver guía` | reabre la bienvenida |
| Checklist · los 5 ítems | su ruta |
| Diagnóstico · chip de skill | abre su caja de fuente |
| Diagnóstico · `Cambiar archivo` / `Cancelar` | fase `subir` |
| Diagnóstico · chip de ciudad | recalcula el mercado |
| Resultado · `Ver mis N ofertas` / `Ver mi ruta` | `/ofertas` / `/ruta` |
| Resultado · `Subir otra versión` | `/diagnostico?rehacer=1` |
| Ofertas · `¿De dónde salen?` | despliega la nota |
| Ofertas · pestañas, modalidad, orden | filtran |
| Ofertas · `Aprender X · N h` | `/ruta?skill=X` |
| Ofertas · `Postular` / `Postular igual` | portal externo + banda al volver |
| Ofertas · `Ajustar mi CV` | `/cv?oferta=id` |
| Ofertas · `Guardar` | toggle + toast |
| Ofertas · estados vacíos | `Ver recomendadas` / `Quitar filtro` |
| Ruta · nodos y ramas | abren el drawer |
| Ruta · `Ya lo sé` | suma la skill y recalcula |
| Ruta · `Lo estoy aprendiendo` | marca el nodo |
| Ruta · `Ver dónde lo vi en mi CV` | `/diagnostico?fuente=X` |
| Ruta · `Preguntar a Lumi` | `/chat?q=…` con el texto escrito |
| CV · bloques del documento | seleccionan su tarjeta en el panel |
| CV · `Aplicar` / `Deshacer` / `No aplica a mí` / `Restaurar` | cambian el estado |
| CV · chip de oferta `×` | quita el parámetro |
| Puerta · `Subir mi CV` / `Usar el CV de ejemplo` | `/diagnostico` y `/diagnostico?demo=1` |

---

## Criterios de aceptación

- [ ] Sin diagnóstico, `/ofertas`, `/ruta` y `/cv` muestran la puerta nueva con su etiqueta correcta.
- [ ] `Subir mi CV` lleva a la fase `subir`.
- [ ] `Usar el CV de ejemplo` arranca el flujo del CV de ejemplo sin pasos intermedios.
- [ ] Los cinco toasts salen cuando toca, duran ~2.6 s y no se solapan al encadenarlos rápido.
- [ ] Un lector de pantalla anuncia el toast sin que se mueva el foco.
- [ ] `/chat?q=hola` deja «hola» escrito en el input, **no enviado**, y el parámetro desaparece de
      la URL. Refrescar no lo vuelve a poner.
- [ ] Con plan gratis, la cuota de consultas **no** baja al llegar desde la Ruta.
- [ ] Toda la tabla de §4 comprobada a mano, control por control.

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
