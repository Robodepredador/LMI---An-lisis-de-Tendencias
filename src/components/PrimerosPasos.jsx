import { useNavigate } from 'react-router-dom';
import { useApp } from '../store.js';

// id, texto, destino
const PASOS = [
  ['cuenta', 'Creaste tu cuenta', '/chat'],
  ['cv', 'Sube tu CV', '/diagnostico'],
  ['oferta', 'Revisa una oferta', '/ofertas'],
  ['ruta', 'Elige tu siguiente skill', '/ruta'],
  ['adaptar', 'Adapta tu CV', '/cv'],
];

export default function PrimerosPasos() {
  const primerosPasos = useApp((s) => s.primerosPasos);
  const ir = useNavigate();

  const hechos = PASOS.filter(([id]) => Boolean(primerosPasos?.[id])).length;
  if (hechos === PASOS.length) return null;

  return (
    <div
      className="pila"
      style={{
        padding: 16,
        borderRadius: 16,
        background: 'var(--bg-surface)',
        border: '1px solid var(--linea)',
        boxShadow: 'var(--sombra-panel)',
        gap: 10,
        flex: 'none',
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
              onClick={() => ir(destino)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                background: 'transparent',
                border: 0,
                padding: '6px 4px',
                borderRadius: 8,
                fontSize: 13,
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'background var(--duration) var(--ease-out)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--bg-page)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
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
  );
}
