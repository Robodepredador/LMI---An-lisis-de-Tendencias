const PASOS = [
  ['1', 'Tu CV'],
  ['2', 'Lo que encontré'],
  ['3', 'Tu match'],
];

export default function StepperDiagnostico({ paso }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 160px), 1fr))',
        gap: 12,
      }}
    >
      {PASOS.map(([n, t], i) => {
        const idx = i + 1;
        const hecho = paso > idx;
        const activo = paso === idx;
        return (
          <div
            key={n}
            className={`diag-paso${activo ? ' diag-paso--activo' : ''}`}
            aria-current={activo ? 'step' : undefined}
          >
            <span
              aria-hidden="true"
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 13,
                fontWeight: 700,
                flex: 'none',
                background: hecho
                  ? 'var(--resalte)'
                  : activo
                    ? 'var(--accent)'
                    : 'var(--bg-surface)',
                color: hecho
                  ? 'var(--resalte-fg)'
                  : activo
                    ? 'var(--accent-fg)'
                    : 'var(--text-secondary)',
                border: hecho || activo ? '0' : '1px solid var(--linea)',
                transition: 'all var(--duration) var(--ease-out)',
              }}
            >
              {hecho ? '✓' : n}
            </span>
            <span className="diag-paso__txt">{t}</span>
          </div>
        );
      })}
    </div>
  );
}
