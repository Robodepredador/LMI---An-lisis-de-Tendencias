import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../store.js';

// id, texto, destino
const PASOS = [
  ['cuenta', 'Creaste tu cuenta', '/chat'],
  ['cv', 'Sube tu CV', '/diagnostico'],
  ['oferta', 'Revisa una oferta', '/ofertas'],
  ['ruta', 'Elige tu siguiente habilidad', '/ruta'],
  ['adaptar', 'Adapta tu CV', '/cv'],
];

// Vive en la cabecera superior como píldora desplegable para no quitarle altura
// al historial de consultas en la barra lateral.
export default function PrimerosPasos() {
  const primerosPasos = useApp((s) => s.primerosPasos);
  const ir = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const contRef = useRef(null);

  useEffect(() => {
    if (!abierto) return undefined;
    const onDocClick = (e) => {
      if (contRef.current && !contRef.current.contains(e.target)) {
        setAbierto(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setAbierto(false);
    };
    document.addEventListener('mousedown', onDocClick);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      window.removeEventListener('keydown', onKey);
    };
  }, [abierto]);

  const hechos = PASOS.filter(([id]) => Boolean(primerosPasos?.[id])).length;
  if (hechos === PASOS.length) return null;

  return (
    <div ref={contRef} style={{ position: 'relative' }}>
      <button
        type="button"
        aria-expanded={abierto}
        aria-haspopup="true"
        onClick={() => setAbierto((v) => !v)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          background: 'var(--bg-surface)',
          border: abierto ? '1px solid var(--accent)' : '1px solid var(--linea)',
          borderRadius: 'var(--radio-full)',
          padding: '7px 14px',
          fontSize: 13,
          fontWeight: 600,
          color: 'var(--text-primary)',
          cursor: 'pointer',
          transition: 'border-color var(--duration) var(--ease-out)',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--accent)'; }}
        onMouseLeave={(e) => { if (!abierto) e.currentTarget.style.borderColor = 'var(--linea)'; }}
      >
        <span>Primeros pasos</span>
        <span
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            padding: '1px 7px',
            borderRadius: 'var(--radio-full)',
            background: 'var(--resalte)',
            color: 'var(--resalte-fg)',
          }}
        >
          {hechos}/{PASOS.length}
        </span>
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          style={{
            transform: abierto ? 'rotate(180deg)' : 'none',
            transition: 'transform var(--dur-popover) var(--ease-out)',
          }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {abierto && (
        <div
          className="pila popover-abajo"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            width: 270,
            padding: 16,
            borderRadius: 18,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-modal)',
            gap: 10,
            zIndex: 60,
          }}
        >
          <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontSize: 14, fontWeight: 700 }}>Tus primeros pasos</span>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>
              {hechos} de {PASOS.length}
            </span>
          </div>

          <div className="barra" style={{ height: 6 }}>
            <span
              style={{
                width: `${(hechos / PASOS.length) * 100}%`,
                transition: 'width .4s var(--ease-out)',
              }}
            />
          </div>

          <div className="pila" style={{ gap: 2 }}>
            {PASOS.map(([id, texto, destino]) => {
              const hecho = Boolean(primerosPasos?.[id]);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setAbierto(false);
                    ir(destino);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    width: '100%',
                    background: 'transparent',
                    border: 0,
                    padding: '7px 6px',
                    borderRadius: 8,
                    fontSize: 13,
                    textAlign: 'left',
                    cursor: 'pointer',
                    transition: 'background var(--duration) var(--ease-out)',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'var(--bg-page)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      flex: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                      background: hecho ? 'var(--resalte)' : 'var(--bg-surface)',
                      color: hecho ? 'var(--resalte-fg)' : 'transparent',
                      border: hecho ? '0' : '2px solid var(--sobre-noche)',
                    }}
                  >
                    {hecho ? '✓' : ''}
                  </span>
                  <span
                    style={{
                      color: hecho ? 'var(--text-secondary)' : 'var(--text-primary)',
                      textDecoration: hecho ? 'line-through' : 'none',
                      lineHeight: 1.35,
                    }}
                  >
                    {texto}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
