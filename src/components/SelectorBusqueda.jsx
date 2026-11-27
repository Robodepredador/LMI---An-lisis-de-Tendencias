// Selector desplegable de objetivo laboral en la barra superior.
// Permite alternar entre búsquedas guardadas, crear un nuevo objetivo (con otro
// CV o de forma manual), pausar la búsqueda actual (modo exploración libre) o
// eliminar una búsqueda sin perder el plan ni el historial de consultas.

import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../store.js';
import { nombreRol } from '../data/mercado.js';
import { esRolMotor } from '../lib/catalogo_rol.js';

export default function SelectorBusqueda() {
  const ir = useNavigate();
  const { pathname } = useLocation();
  const perfil = useApp((s) => s.perfil);
  const diagnostico = useApp((s) => s.diagnostico);
  const plan = useApp((s) => s.plan);
  const busquedas = useApp((s) => s.busquedas) || [];
  const busquedaActivaId = useApp((s) => s.busquedaActivaId);
  const activarBusqueda = useApp((s) => s.activarBusqueda);
  const pausarBusqueda = useApp((s) => s.pausarBusqueda);
  const eliminarBusqueda = useApp((s) => s.eliminarBusqueda);
  const puedeDiagnosticar = useApp((s) => s.puedeDiagnosticar);
  const abrirPaywall = useApp((s) => s.abrirPaywall);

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

  const esPro = plan === 'pro' || plan === 'institucional';
  const rolActivo = perfil?.rolObjetivo ?? diagnostico?.rol ?? null;
  const tieneActiva = Boolean(diagnostico && rolActivo);

  // Construir lista visible: si el usuario tiene un diagnóstico activo que aún no
  // figuraba en `busquedas`, lo mostramos igual para consistencia.
  const lista = busquedas.length > 0
    ? busquedas
    : tieneActiva
      ? [{ id: busquedaActivaId || `busq-${rolActivo}`, rol: rolActivo, pausada: false, archivo: perfil?.cvParseado || '' }]
      : [];

  const pausadas = lista.filter((b) => b.pausada || b.id !== busquedaActivaId);

  const irANuevoObjetivo = () => {
    setAbierto(false);
    if (!esPro && lista.length >= 1 && !puedeDiagnosticar()) {
      abrirPaywall('diagnostico', '/diagnostico?nuevo=1');
      return;
    }
    ir('/diagnostico?nuevo=1');
  };

  const alActivar = (id) => {
    activarBusqueda(id);
    setAbierto(false);
    if (pathname === '/diagnostico') ir('/diagnostico/resultado');
  };

  const alPausar = () => {
    pausarBusqueda();
    setAbierto(false);
    if (pathname === '/diagnostico/resultado') ir('/chat');
  };

  return (
    <div ref={contRef} style={{ position: 'relative' }}>
      <button
        type="button"
        className="barra-rol"
        aria-expanded={abierto}
        aria-haspopup="true"
        onClick={() => setAbierto((v) => !v)}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          cursor: 'pointer',
          transition: 'border-color var(--duration) var(--ease-out), background var(--duration) var(--ease-out)',
        }}
        title={tieneActiva ? 'Cambiar o gestionar objetivo laboral' : 'Definir o reanudar objetivo laboral'}
      >
        <span>
          {tieneActiva
            ? nombreRol(rolActivo)
            : pausadas.length > 0
              ? `Exploración libre (${pausadas.length})`
              : '+ Elegir objetivo'}
        </span>
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.3"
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
            left: 0,
            transformOrigin: 'top left',
            width: 310,
            maxWidth: 'calc(100vw - 32px)',
            padding: 12,
            borderRadius: 18,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-modal)',
            gap: 8,
            zIndex: 80,
          }}
        >
          <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'center', padding: '2px 6px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 12, fontWeight: 700, color: 'var(--accent)', letterSpacing: '.04em' }}>
              TUS OBJETIVOS
            </span>
            <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              {esPro ? 'Ilimitados (Pro)' : '1 en plan gratis'}
            </span>
          </div>

          {lista.length === 0 ? (
            <div style={{ padding: '10px 8px', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              Aún no tienes un objetivo laboral activo. Puedes consultar a Lumi libremente o crear uno cuando quieras.
            </div>
          ) : (
            <div className="pila" style={{ gap: 4, maxHeight: 240, overflowY: 'auto' }}>
              {lista.map((b) => {
                const esActiva = tieneActiva && (b.id === busquedaActivaId || (!busquedaActivaId && b.rol === rolActivo));
                const completa = esRolMotor(b.rol);
                return (
                  <div
                    key={b.id}
                    className="fila"
                    style={{
                      gap: 6,
                      alignItems: 'center',
                      padding: '4px 6px',
                      borderRadius: 12,
                      background: esActiva ? 'var(--bg-elevated)' : 'transparent',
                      border: esActiva ? '1px solid color-mix(in oklch, var(--accent) 26%, transparent)' : '1px solid transparent',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => alActivar(b.id)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        textAlign: 'left',
                        background: 'none',
                        border: 0,
                        padding: '4px 2px',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 13.5,
                          fontWeight: esActiva ? 700 : 600,
                          color: esActiva ? 'var(--accent)' : 'var(--text-primary)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {esActiva ? '✓ ' : ''}{nombreRol(b.rol)}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                        {b.pausada
                          ? 'Pausada (toca para reanudar)'
                          : completa
                            ? (b.archivo ? b.archivo : 'Cobertura completa')
                            : 'Datos de catálogo y ruta'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        eliminarBusqueda(b.id);
                      }}
                      title="Eliminar objetivo"
                      aria-label={`Eliminar objetivo ${nombreRol(b.rol)}`}
                      style={{
                        flex: 'none',
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        border: 0,
                        background: 'transparent',
                        color: 'var(--text-secondary)',
                        fontSize: 15,
                        cursor: 'pointer',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          <div style={{ height: 1, background: 'var(--linea)', margin: '2px 0' }} />

          <div className="pila" style={{ gap: 4 }}>
            <button
              type="button"
              onClick={irANuevoObjetivo}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '9px 10px',
                borderRadius: 10,
                border: 0,
                background: 'var(--bg-elevated)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-display)',
                fontSize: 13.5,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Nuevo objetivo o nuevo CV
            </button>

            {tieneActiva && (
              <button
                type="button"
                onClick={alPausar}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: 0,
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Pausar búsqueda (solo explorar con Lumi)
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
