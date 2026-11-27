// Fase 3 del diagnóstico: tu punto de partida.
// Todas las cifras salen del motor (`calc`, `rutaDe`, `ordenarOfertas`) para los
// 4 roles completos, o de `catalogo_rol.js` para los otros 31 roles del catálogo.

import { Navigate, useNavigate } from 'react-router-dom';
import { nombreRol } from '../data/mercado.js';
import { calc, ordenarOfertas, rutaDe, soles } from '../lib/mercado.js';
import { esRolMotor, resumenCatalogo } from '../lib/catalogo_rol.js';
import { useMotor } from '../lib/motor.js';
import { useApp } from '../store.js';
import StepperDiagnostico from '../components/StepperDiagnostico.jsx';

export default function DiagnosticoResultado() {
  const ir = useNavigate();
  const { diagnostico, skills, rol, ciudades, perfil } = useMotor();
  const postuladas = useApp((s) => s.ofertasUI?.postuladas) || [];

  // Sin diagnóstico no hay reporte: se hace primero.
  if (!diagnostico || !rol) return <Navigate to="/diagnostico" replace />;

  const esMotor = esRolMotor(rol);
  const hoy = esMotor ? calc(rol, skills, ciudades) : null;
  const resCat = !esMotor ? resumenCatalogo(rol, skills, ciudades) : null;

  const horasSemana = perfil?.tiempoSemanal ?? 6;
  const primerPaso = esMotor ? (rutaDe(rol, skills, ciudades, horasSemana)[0] || null) : null;
  const coincideCiudad = (o) =>
    ciudades.includes(o.ciudad) || (ciudades.includes('Remoto') && o.modalidad === 'Remoto');
  const ofertasPendientes = esMotor
    ? ordenarOfertas(rol, skills).filter(
      (m) => m.faltan.length === 0 && !postuladas.includes(m.oferta.id) && coincideCiudad(m.oferta),
    ).length
    : 0;

  const archivo = perfil?.modoEntrada === 'manual'
    ? 'Perfil configurado manualmente'
    : (perfil?.cvParseado || 'CV - Frank Li.pdf');
  const fecha = new Date(diagnostico.fecha).toLocaleDateString('es-PE');

  const pctAnillo = esMotor ? (hoy.suficiente ? hoy.pct : 0) : resCat.pct;
  const textoAnillo = esMotor ? (hoy.suficiente ? `${hoy.pct}%` : 'N/A') : `${resCat.pct}%`;
  const faltaPrincipalCat = !esMotor ? (resCat.faltan[0] || null) : null;

  return (
    <div className="panel panel--diagnostico panel--resultado">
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
                background: `conic-gradient(var(--lima-fija) ${pctAnillo * 3.6}deg, var(--borde-noche) 0)`,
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
                {textoAnillo}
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
                {esMotor ? 'Compatibilidad actual' : 'Cobertura de habilidades clave'}
              </span>
              {esMotor ? (
                hoy.suficiente ? (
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
                )
              ) : (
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
                    Cubres {resCat.tiene.length} de {resCat.datos?.habilidades.length ?? 0} habilidades de {nombreRol(rol)}
                  </strong>
                  <span style={{ fontSize: 13, lineHeight: 1.4, color: 'var(--sobre-noche)' }}>
                    {resCat.totalOfertas.toLocaleString('es-PE')} ofertas activas en {ciudades.join(' y ')}
                    {resCat.salario ? ` (sueldo típico ${soles(resCat.salario.med)})` : ''}
                  </span>
                </>
              )}
            </div>
          </div>

          {esMotor && primerPaso && (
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

          {!esMotor && faltaPrincipalCat && (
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
                Habilidad más pedida que aún te falta
              </span>
              <strong style={{ fontSize: 15, fontWeight: 700, color: 'var(--blanco-fijo)' }}>
                {faltaPrincipalCat.k}: aparece en el {faltaPrincipalCat.pct}% de los avisos del mercado
              </strong>
            </div>
          )}

          <div className="fila" style={{ gap: 10 }}>
            {esMotor ? (
              <>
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
                  {ofertasPendientes > 0
                    ? `Ver mis ${ofertasPendientes} ofertas`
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
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => ir('/ruta')}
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
                  Ver habilidades y cursos
                </button>
                <button
                  type="button"
                  onClick={() => ir(`/chat?q=${encodeURIComponent(`¿Qué habilidades y sueldo tiene ${nombreRol(rol)} en ${ciudades[0] || 'Lima'}?`)}`)}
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
                  Preguntar a Lumi
                </button>
              </>
            )}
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

            {skills.length > 0 ? (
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
            ) : (
              <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                Aún no marcaste habilidades para este rol. Puedes empezar desde tu ruta de habilidades.
              </span>
            )}

            {!esMotor && (
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: 'var(--bg-elevated)',
                  fontSize: 12.5,
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                }}
              >
                Este rol usa datos reales del catálogo general (demanda por ciudad, habilidades y cursos). Los avisos individuales se irán agregando por área.
              </div>
            )}
          </div>

          <div className="pila" style={{ gap: 10 }}>
            <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              Origen: {archivo} ({fecha})
            </span>

            <div className="fila" style={{ gap: 8 }}>
              <button
                type="button"
                className="btn btn--linea"
                style={{ padding: '9px 16px', fontSize: 13 }}
                onClick={() => ir('/diagnostico?rehacer=1')}
              >
                Subir otro CV
              </button>
              <button
                type="button"
                className="btn btn--linea"
                style={{ padding: '9px 16px', fontSize: 13 }}
                onClick={() => ir('/diagnostico?nuevo=1')}
              >
                Nuevo objetivo
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
