import { useNavigate } from 'react-router-dom';
import Modal from './Modal.jsx';
import Lumi from '../mascota/Lumi.jsx';

const GUIA_PASOS = [
  ['1', 'Sube tu CV', 'Lo leo y detecto tus skills en segundos.'],
  ['2', 'Mira tus ofertas', 'Ordenadas por lo que ya cumples.'],
  ['3', 'Sigue tu ruta', 'Qué aprender para desbloquear más.'],
  ['4', 'Adapta tu CV', 'Con las palabras que usan los avisos.'],
];

export default function Bienvenida({ abierto, onCerrar, nombre }) {
  const ir = useNavigate();
  const primerNombre = (nombre || '').trim().split(/\s+/)[0] || 'estudiante';

  const cabecera = (
    <div
      className="animate-fade-up"
      style={{
        background: 'var(--bg-elevated)',
        padding: '32px 36px 24px',
        display: 'flex',
        alignItems: 'center',
        gap: 22,
        flexWrap: 'wrap',
      }}
    >
      <Lumi pose="saluda" alto={130} />
      <div className="pila" style={{ flex: 1, minWidth: 240, gap: 8 }}>
        <span
          style={{
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: '.06em',
            color: 'var(--accent)',
          }}
        >
          BIENVENIDO A LMI-U
        </span>
        <h2
          id="modal-titulo"
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1.1,
            margin: 0,
          }}
        >
          Hola, {primerNombre}. Soy Lumi.
        </h2>
        <p style={{ fontSize: 16, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
          Te muestro en qué ofertas ya calzas y qué te falta para las demás. Así funciona:
        </p>
      </div>
    </div>
  );

  return (
    <Modal abierto={abierto} onCerrar={onCerrar} cabecera={cabecera} ancho={760}>
      <div
        style={{
          padding: '24px 36px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
          gap: 12,
        }}
      >
        {GUIA_PASOS.map(([num, titulo, desc], idx) => (
          <div key={num} className="pila" style={{ gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  flex: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 13,
                  fontWeight: 700,
                  background: idx === 0 ? 'var(--accent)' : 'var(--bg-elevated)',
                  color: idx === 0 ? 'var(--accent-fg)' : 'var(--accent)',
                }}
              >
                {num}
              </span>
              {idx < GUIA_PASOS.length - 1 && (
                <span
                  aria-hidden="true"
                  style={{ flex: 1, borderTop: '2px dashed var(--sobre-noche)' }}
                />
              )}
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>
              {titulo}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {desc}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          padding: '0 36px 30px',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="btn btn--acento"
          onClick={() => {
            onCerrar();
            ir('/diagnostico');
          }}
        >
          Empezar con mi CV
        </button>
        <button
          type="button"
          onClick={onCerrar}
          style={{
            background: 'none',
            border: 0,
            padding: 0,
            color: 'var(--accent)',
            fontSize: 14,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Explorar por mi cuenta
        </button>
        <span style={{ marginLeft: 'auto', fontSize: 12.5, color: 'var(--text-secondary)' }}>
          Vuelve a verla con «Ver guía», arriba a la derecha.
        </span>
      </div>
    </Modal>
  );
}
