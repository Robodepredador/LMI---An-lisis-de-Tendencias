// Fase 3 del diagnóstico: tu punto de partida.
// Todas las cifras salen del motor (`calc`, `rutaDe`, `ordenarOfertas`), nunca hardcodeadas.

import { Navigate, useNavigate } from 'react-router-dom';
import { nombreRol } from '../data/mercado.js';
import { calc, ordenarOfertas, rutaDe } from '../lib/mercado.js';
import { useMotor } from '../lib/motor.js';
import StepperDiagnostico from '../components/StepperDiagnostico.jsx';
import Lumi from '../mascota/Lumi.jsx';

export default function DiagnosticoResultado() {
  const ir = useNavigate();
  const { diagnostico, skills, rol, ciudades, perfil } = useMotor();

  // Sin diagnóstico no hay reporte: se hace primero.
  if (!diagnostico || !rol) return <Navigate to="/diagnostico" replace />;

  const hoy = calc(rol, skills, ciudades);
  const horasSemana = perfil?.tiempoSemanal ?? 6;
  const primerPaso = rutaDe(rol, skills, ciudades, horasSemana)[0] || null;
  const ofertasListas = ordenarOfertas(rol, skills).filter((m) => m.faltan.length === 0).length;

  const archivo = perfil?.cvParseado || 'CV - Frank Li.pdf';
  const fecha = new Date(diagnostico.fecha).toLocaleDateString('es-PE');

  return (
    <div className="panel panel--diagnostico panel--resultado">
      {/* Cabecera */}
      <div className="diag-cabecera animate-fade-up" style={{ gap: 16 }}>
        <div className="diag-cabecera__lumi">
          <Lumi pose={hoy.suficiente && hoy.pct >= 50 ? 'celebra' : 'piensa'} alto={64} />
        </div>
        <div className="diag-cabecera__texto" style={{ gap: 4 }}>
          <div className="fila" style={{ gap: 8, alignItems: 'center' }}>
            <span className="eti" style={{ fontWeight: 700, color: 'var(--accent)' }}>
              Mi diagnóstico
            </span>
            <span className="insignia">{nombreRol(rol)}</span>
          </div>
          <h1 className="display" style={{ margin: 0, fontSize: 'clamp(26px, 3vw, 34px)', lineHeight: 1.1 }}>
            Resumen de tu perfil
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
            Compatibilidad actual para {nombreRol(rol)} en {ciudades.join(', ')}.
          </p>
        </div>
      </div>

      <StepperDiagnostico paso={3} />

      <div className="resultado-grid animate-fade-up">
        {/* Izquierda: tarjeta noche con anillo */}
        <div
          className="pila"
          style={{
            gap: 16,
            justifyContent: 'space-between',
            background: 'var(--bg-noche)',
            color: 'var(--sobre-noche)',
            borderRadius: 24,
            padding: 24,
          }}
        >
          <div className="fila" style={{ gap: 20, alignItems: 'center', flexWrap: 'nowrap' }}>
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                flex: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: `conic-gradient(var(--lima-fija) ${(hoy.suficiente ? hoy.pct : 0) * 3.6}deg, var(--borde-noche) 0)`,
              }}
            >
              <div
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: '50%',
                  background: 'var(--bg-noche)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: 32,
                  fontWeight: 800,
                  color: 'var(--blanco-fijo)',
                }}
              >
                {hoy.suficiente ? `${hoy.pct}%` : 'N/A'}
              </div>
            </div>

            <div className="pila" style={{ gap: 4, flex: 1, minWidth: 0 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: 'var(--lima-fija)',
                }}
              >
                Compatibilidad actual
              </span>
              {hoy.suficiente ? (
                <>
                  <strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 20,
                      fontWeight: 700,
                      lineHeight: 1.2,
                      color: 'var(--blanco-fijo)',
                    }}
                  >
                    Calzas con {hoy.N.toLocaleString('es-PE')} de {hoy.T.toLocaleString('es-PE')}{' '}
                    ofertas de {nombreRol(rol)}
                  </strong>
                  <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--sobre-noche)' }}>
                    En {ciudades.join(' y ')}, cumpliendo todos los requisitos obligatorios
                  </span>
                </>
              ) : (
                <>
                  <strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 18,
                      fontWeight: 700,
                      lineHeight: 1.25,
                      color: 'var(--blanco-fijo)',
                    }}
                  >
                    Faltan ofertas en estas ciudades para darte un porcentaje
                  </strong>
                  <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--sobre-noche)' }}>
                    Hay menos de 30 avisos activos; agrega otra ciudad para ver tu match real.
                  </span>
                </>
              )}
            </div>
          </div>

          {primerPaso && (
            <div
              className="pila"
              style={{
                gap: 2,
                background: 'var(--borde-noche)',
                borderRadius: 14,
                padding: '12px 16px',
              }}
            >
              <span style={{ fontSize: 12, color: 'var(--sobre-noche)' }}>
                Lo que más te abre puertas
              </span>
              <strong style={{ fontSize: 15, fontWeight: 700, color: 'var(--blanco-fijo)' }}>
                {primerPaso.skill}: +{primerPaso.gana.toLocaleString('es-PE')} ofertas en unas{' '}
                {primerPaso.horas} horas
              </strong>
            </div>
          )}

          <div className="fila" style={{ gap: 10 }}>
            <button
              type="button"
              onClick={() => ir('/ofertas')}
              style={{
                flex: '1 1 auto',
                background: 'var(--lima-fija)',
                color: 'var(--sobre-lima-fija)',
                border: 0,
                borderRadius: 'var(--radio-full)',
                padding: '11px 18px',
                fontSize: 13.5,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              {ofertasListas > 0
                ? `Ver mis ${ofertasListas} ofertas`
                : 'Ver mis ofertas'}
            </button>
            <button
              type="button"
              onClick={() => ir('/ruta')}
              style={{
                flex: '0 0 auto',
                background: 'transparent',
                color: 'var(--blanco-fijo)',
                border: '1px solid var(--sobre-noche)',
                borderRadius: 'var(--radio-full)',
                padding: '11px 18px',
                fontSize: 13.5,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                cursor: 'pointer',
              }}
            >
              Ver mi ruta
            </button>
          </div>
        </div>

        {/* Derecha: perfil para este diagnóstico */}
        <div
          className="pila"
          style={{
            gap: 14,
            justifyContent: 'space-between',
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            borderRadius: 24,
            padding: 24,
            boxShadow: 'var(--sombra-panel)',
          }}
        >
          <div className="pila" style={{ gap: 12 }}>
            <strong style={{ fontSize: 16, fontWeight: 700 }}>
              Habilidades de este diagnóstico
            </strong>

            <div className="fila" style={{ gap: 7 }}>
              {skills.map((s) => (
                <span
                  key={s}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 'var(--radio-full)',
                    background: 'var(--resalte)',
                    color: 'var(--resalte-fg)',
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  ✓ {s}
                </span>
              ))}
            </div>
          </div>

          <div className="pila" style={{ gap: 10 }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Archivo analizado: {archivo} ({fecha})
            </span>

            <button
              type="button"
              className="btn btn--linea"
              style={{ alignSelf: 'flex-start', padding: '10px 18px', fontSize: 13.5 }}
              onClick={() => ir('/diagnostico?rehacer=1')}
            >
              Subir otra versión de mi CV
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
