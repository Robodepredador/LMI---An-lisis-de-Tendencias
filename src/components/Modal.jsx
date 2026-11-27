import { useEffect, useRef } from 'react';

// Usa el <dialog> nativo en vez de un div con overlay: trae gratis la tecla
// Escape, el atrapado del foco, el backdrop y el aria-modal. Reimplementar eso
// a mano es la vía rápida a un diálogo inaccesible.
export default function Modal({ abierto, onCerrar, titulo, cabecera, ancho, children }) {
  const ref = useRef(null);
  const cierreRef = useRef(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return undefined;
    clearTimeout(cierreRef.current);

    if (abierto) {
      d.classList.remove('modal--cerrando');
      if (!d.open) d.showModal();
      return undefined;
    }

    if (d.open) {
      const sinAnim = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (sinAnim) {
        d.close();
        return undefined;
      }
      d.classList.add('modal--cerrando');
      cierreRef.current = setTimeout(() => {
        d.classList.remove('modal--cerrando');
        if (d.open) d.close();
      }, 280);
    }
    return () => clearTimeout(cierreRef.current);
  }, [abierto]);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-titulo"
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClose={() => {
        if (abierto) onCerrar();
      }}
      // Clic en el backdrop: el evento llega al propio <dialog>, no a su contenido.
      onClick={(e) => { if (e.target === ref.current) onCerrar(); }}
    >
      <div
        className="modal__caja"
        style={{
          ...(ancho ? { maxWidth: ancho } : null),
          ...(cabecera ? { borderRadius: 28 } : null),
        }}
      >
        {cabecera ?? (
          <header className="modal__cabecera">
            <h2 id="modal-titulo" className="display" style={{ margin: 0, fontSize: 26 }}>{titulo}</h2>
            <button className="modal__cerrar" onClick={onCerrar} aria-label="Cerrar">✕</button>
          </header>
        )}
        <div
          className="modal__cuerpo"
          style={cabecera ? { padding: 0, gap: 0 } : undefined}
        >
          {children}
        </div>
      </div>
    </dialog>
  );
}
