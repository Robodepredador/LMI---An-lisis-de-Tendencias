export default function Toast({ texto }) {
  if (!texto) return null;
  return (
    <div
      role="status"
      className="animate-fade-up"
      style={{
        position: 'fixed',
        left: '50%',
        bottom: 28,
        transform: 'translateX(-50%)',
        zIndex: 60,
        background: 'var(--bg-noche)',
        color: 'var(--blanco-fijo)',
        padding: '12px 22px',
        borderRadius: 'var(--radio-full)',
        fontSize: 13.5,
        fontWeight: 600,
        boxShadow: 'var(--sombra-panel)',
      }}
    >
      {texto}
    </div>
  );
}
