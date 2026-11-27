// Ofertas para mí · vista dividida (lista + detalle con estructura de portal).

import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.js';
import { nombreRol, urlPortal } from '../data/mercado.js';
import { calc, estadoRequisito, ordenarOfertas, rutaDe, soles } from '../lib/mercado.js';
import { datosCatalogoRol, esRolMotor } from '../lib/catalogo_rol.js';
import { BloqueoPro, SinDiagnostico } from '../components/mercado.jsx';
import Toast from '../components/Toast.jsx';
import { useToast } from '../lib/useToast.js';
import { useMotor } from '../lib/motor.js';
import Lumi from '../mascota/Lumi.jsx';

const MODALIDADES = ['Todas', 'Remoto', 'Híbrido', 'Presencial'];

function AnilloMatch({ pct, size = 54, fondoCentro = 'var(--bg-surface)' }) {
  const colorAnillo = pct === 100
    ? 'var(--dato-4)'
    : pct >= 50
      ? 'var(--accent)'
      : 'var(--alerta)';
  const interior = size === 72 ? 58 : 44;
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        flex: 'none',
        background: `conic-gradient(${colorAnillo} ${pct * 3.6}deg, var(--linea) 0)`,
        display: 'grid',
        placeItems: 'center',
      }}
    >
      <div
        style={{
          width: interior,
          height: interior,
          borderRadius: '50%',
          background: fondoCentro,
          display: 'grid',
          placeItems: 'center',
          fontSize: size === 72 ? 15 : 13,
          fontWeight: 800,
          color: 'var(--text-primary)',
          lineHeight: 1,
        }}
      >
        {pct}%
      </div>
    </div>
  );
}

function LogoEmpresa({ empresa, logo, size = 44 }) {
  const inicial = (empresa || '?').trim()[0]?.toUpperCase() || '?';
  const token = logo || 'dato-2';
  return (
    <div
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: 12,
        flex: 'none',
        background: 'var(--bg-elevated)',
        color: `var(--${token})`,
        display: 'grid',
        placeItems: 'center',
        fontSize: 20,
        fontWeight: 800,
      }}
    >
      {inicial}
    </div>
  );
}

function TarjetaLista({ m, seleccionada, guardada, postulada, onSeleccionar }) {
  const { oferta } = m;
  const [hover, setHover] = useState(false);

  return (
    <button
      type="button"
      onClick={onSeleccionar}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        width: '100%',
        textAlign: 'left',
        padding: 16,
        borderRadius: 20,
        background: 'var(--bg-surface)',
        border: seleccionada
          ? '2px solid var(--accent)'
          : hover
            ? '2px solid var(--borde-campo)'
            : '2px solid transparent',
        boxShadow: seleccionada ? 'var(--sombra-panel)' : 'none',
        cursor: 'pointer',
        transition: 'border-color var(--duration) var(--ease-out), box-shadow var(--duration) var(--ease-out)',
      }}
    >
      <LogoEmpresa empresa={oferta.empresa} logo={oferta.logo} size={44} />

      <div className="pila" style={{ gap: 4, flex: 1, minWidth: 0 }}>
        <strong style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.25, color: 'var(--text-primary)' }}>
          {oferta.puesto}
        </strong>
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {oferta.empresa}, {oferta.ciudad} ({oferta.modalidad})
        </span>
        <strong style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--text-primary)' }}>
          {oferta.sueldo}
        </strong>
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 600,
            color: m.faltan.length === 0 ? 'var(--dato-4)' : 'var(--alerta-fg)',
          }}
        >
          {m.faltan.length === 0
            ? '✓ Cumples todas las obligatorias'
            : `Te falta: ${m.faltan.join(', ')}`}
        </span>
        <div className="fila" style={{ gap: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {oferta.portal}, hace {oferta.dias} {oferta.dias === 1 ? 'día' : 'días'}
          </span>
          {guardada && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: 'var(--radio-full)',
                background: 'var(--bg-elevated)',
                color: 'var(--accent)',
              }}
            >
              Guardada
            </span>
          )}
          {postulada && (
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: 'var(--radio-full)',
                background: 'var(--match-ok-bg)',
                color: 'var(--text-primary)',
              }}
            >
              Postulada
            </span>
          )}
        </div>
      </div>

      <AnilloMatch pct={m.pct} size={54} fondoCentro="var(--bg-surface)" />
    </button>
  );
}

export default function Ofertas() {
  const [params, setParams] = useSearchParams();
  const { listo, rol, skills, ciudades, esPro, perfil } = useMotor();
  const ofertasUI = useApp((s) => s.ofertasUI);
  const setOfertasUI = useApp((s) => s.setOfertasUI);
  const alternarGuardada = useApp((s) => s.alternarGuardada);
  const marcarPaso = useApp((s) => s.marcarPaso);

  const [notaAbierta, setNotaAbierta] = useState(false);
  const [soloMisCiudades, setSoloMisCiudades] = useState(true);
  const { texto: toast, avisar } = useToast();
  const cleanupPostular = useRef(null);
  const detalleRef = useRef(null);

  useEffect(
    () => () => {
      cleanupPostular.current?.();
    },
    [],
  );

  // Aviso claro cuando un enlace profundo apunta a una oferta de otro rol
  useEffect(() => {
    if (params.get('otroRol') === '1') {
      avisar('Esa oferta pertenece a otro rol distinto a tu objetivo activo.');
      const next = new URLSearchParams(params);
      next.delete('otroRol');
      setParams(next, { replace: true });
    }
  }, [params, setParams, avisar]);

  if (!listo) return <SinDiagnostico eti="Ofertas para mí" />;

  // Roles fuera de los 4 del motor (ej. Marketing, Finanzas): vista honesta con datos del catálogo
  if (!esRolMotor(rol)) {
    const datos = datosCatalogoRol(rol, ciudades);
    return (
      <div className="panel" style={{ justifyContent: 'center' }}>
        <div
          className="pila animate-fade-up"
          style={{
            maxWidth: 600,
            width: '100%',
            marginInline: 'auto',
            borderRadius: 28,
            padding: 36,
            gap: 16,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-panel)',
            textAlign: 'center',
            alignItems: 'center',
          }}
        >
          <Lumi pose="piensa" alto={84} />
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
            Cobertura de catálogo ({datos?.area || 'Mercado laboral'})
          </span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 700, margin: 0, lineHeight: 1.2 }}>
            Aún no tenemos avisos individuales para {nombreRol(rol)}
          </h2>
          <p style={{ fontSize: 14.5, color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0, maxWidth: 480 }}>
            Registramos <strong>{(datos?.total ?? 0).toLocaleString('es-PE')} ofertas activas</strong> en{' '}
            {ciudades.join(' y ')}
            {datos?.salario ? ` con un sueldo típico de ${soles(datos.salario.med)}` : ''}.
            Mientras sumamos avisos detallados para esta área, puedes explorar su ruta de habilidades y consultar a Lumi.
          </p>
          <div className="fila" style={{ gap: 10, justifyContent: 'center', marginTop: 4 }}>
            <Link to="/ruta" className="btn btn--acento">
              Ver habilidades y cursos
            </Link>
            <Link
              to={`/chat?q=${encodeURIComponent(`¿Cómo está la demanda y sueldo para ${nombreRol(rol)} en ${ciudades[0] || 'Lima'}?`)}`}
              className="btn btn--linea"
            >
              Consultar a Lumi
            </Link>
            <Link to="/diagnostico?nuevo=1" className="btn btn--linea">
              Cambiar de objetivo
            </Link>
          </div>
        </div>
        <Toast texto={toast} />
      </div>
    );
  }

  const ordenMotor = ofertasUI.orden === 'fecha' ? 'fecha' : 'brecha';
  const todasDelRol = ordenarOfertas(rol, skills, ordenMotor);
  const coincideCiudad = (o) =>
    ciudades.includes(o.ciudad) || (ciudades.includes('Remoto') && o.modalidad === 'Remoto');
  const todasOrdenadas = soloMisCiudades
    ? todasDelRol.filter((m) => coincideCiudad(m.oferta))
    : todasDelRol;
  const mercado = calc(rol, skills, ciudades);
  const horasSemana = perfil?.tiempoSemanal ?? 6;
  const rutaActual = rutaDe(rol, skills, ciudades, horasSemana);

  const noPostuladas = todasOrdenadas.filter((m) => !ofertasUI.postuladas.includes(m.oferta.id));
  const k = noPostuladas.filter((m) => m.faltan.length === 0).length;
  const resto = noPostuladas.length - k;
  const calzaCompleto = todasOrdenadas.filter((m) => m.faltan.length === 0).length;

  const cntRec = noPostuladas.length;
  const cntGuard = todasOrdenadas.filter((m) => ofertasUI.guardadas.includes(m.oferta.id)).length;
  const cntPost = todasOrdenadas.filter((m) => ofertasUI.postuladas.includes(m.oferta.id)).length;

  let lista = todasOrdenadas;
  if (ofertasUI.tab === 'guard') {
    lista = lista.filter((m) => ofertasUI.guardadas.includes(m.oferta.id));
  } else if (ofertasUI.tab === 'post') {
    lista = lista.filter((m) => ofertasUI.postuladas.includes(m.oferta.id));
  } else {
    lista = lista.filter((m) => !ofertasUI.postuladas.includes(m.oferta.id));
  }
  if (ofertasUI.modalidad !== 'Todas') {
    lista = lista.filter((m) => m.oferta.modalidad === ofertasUI.modalidad);
  }

  const activa = lista.find((m) => m.oferta.id === ofertasUI.seleccionada) || lista[0] || null;

  const onPostular = (id) => {
    cleanupPostular.current?.();
    let hecho = false;
    const disparar = () => {
      if (hecho) return;
      hecho = true;
      document.removeEventListener('visibilitychange', volver);
      clearTimeout(fallback);
      cleanupPostular.current = null;
      setOfertasUI({ preguntaPostulacion: id });
    };
    const volver = () => {
      if (document.visibilityState === 'visible') disparar();
    };
    document.addEventListener('visibilitychange', volver);
    // Red de seguridad: si el navegador bloquea la pestaña nueva, no queda colgado.
    const fallback = setTimeout(disparar, 60000);
    cleanupPostular.current = () => {
      hecho = true;
      document.removeEventListener('visibilitychange', volver);
      clearTimeout(fallback);
    };
  };

  const confirmarPostulacion = (id) => {
    setOfertasUI({
      postuladas: ofertasUI.postuladas.includes(id)
        ? ofertasUI.postuladas
        : [...ofertasUI.postuladas, id],
      preguntaPostulacion: null,
    });
    avisar('Listo. Pasó a «Postuladas».');
  };

  const deshacerPostulacion = (id) => {
    setOfertasUI({
      postuladas: ofertasUI.postuladas.filter((x) => x !== id),
    });
  };

  const toggleGuardar = (id) => {
    const ya = ofertasUI.guardadas.includes(id);
    alternarGuardada(id);
    avisar(ya ? 'Quitada de guardadas' : 'Guardada. La encuentras en «Guardadas».');
  };

  // Estado vacío según pestaña / modalidad / ciudad
  const renderVacio = () => {
    let titulo = soloMisCiudades && ofertasUI.modalidad === 'Todas'
      ? `No hay avisos de muestra cargados en ${ciudades.join(' ni ')}`
      : `No hay ofertas en modalidad ${ofertasUI.modalidad}`;
    let texto = soloMisCiudades && ofertasUI.modalidad === 'Todas'
      ? 'Puedes ver los avisos de otras ciudades para revisar qué piden las empresas en este rol.'
      : 'Prueba con otra modalidad o quita el filtro.';
    let ctaTexto = soloMisCiudades && ofertasUI.modalidad === 'Todas'
      ? 'Ver todas las ciudades'
      : 'Quitar filtro';
    let ctaAccion = soloMisCiudades && ofertasUI.modalidad === 'Todas'
      ? () => setSoloMisCiudades(false)
      : () => setOfertasUI({ modalidad: 'Todas' });

    if (ofertasUI.tab === 'guard' && cntGuard === 0) {
      titulo = 'Aún no guardas ofertas';
      texto = 'Usa «Guardar» en cualquier aviso para volver a él después.';
      ctaTexto = 'Ver recomendadas';
      ctaAccion = () => setOfertasUI({ tab: 'rec', modalidad: 'Todas' });
    } else if (ofertasUI.tab === 'post' && cntPost === 0) {
      titulo = 'Todavía no registras postulaciones';
      texto = 'Cuando postules en el portal, vuelve y Lumi te preguntará si lo hiciste para llevar la cuenta aquí.';
      ctaTexto = 'Ver recomendadas';
      ctaAccion = () => setOfertasUI({ tab: 'rec', modalidad: 'Todas' });
    }

    return (
      <div
        className="pila"
        style={{
          alignItems: 'center',
          textAlign: 'center',
          gap: 12,
          padding: 40,
          borderRadius: 24,
          border: '2px dashed var(--borde-campo)',
          background: 'var(--bg-surface)',
        }}
      >
        <strong style={{ fontSize: 18, fontWeight: 700 }}>{titulo}</strong>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', maxWidth: 440, lineHeight: 1.5, margin: 0 }}>
          {texto}
        </p>
        <button type="button" className="btn btn--linea" onClick={ctaAccion} style={{ marginTop: 4 }}>
          {ctaTexto}
        </button>
      </div>
    );
  };

  const renderDetalle = () => {
    if (!activa) return null;
    const { oferta } = activa;
    const guardada = ofertasUI.guardadas.includes(oferta.id);
    const postulada = ofertasUI.postuladas.includes(oferta.id);
    const mostrarPregunta = ofertasUI.preguntaPostulacion === oferta.id && !postulada;
    const faltaPrimera = activa.faltan[0] || null;
    const horasFalta = faltaPrimera
      ? rutaActual.find((p) => p.skill === faltaPrimera)?.horas
      : null;
    const responsabilidades = oferta.req.filter((r) => r.t === 'O').map((r) => r.f);
    const fondoCalzas = activa.pct === 100 ? 'var(--match-ok-bg)' : 'var(--bg-elevated)';

    return (
      <div
        className="pila"
        style={{
          gap: 20,
          padding: 28,
          borderRadius: 24,
          background: 'var(--bg-surface)',
          border: '1px solid var(--linea)',
          boxShadow: 'var(--sombra-panel)',
        }}
      >
        {/* Cabecera del detalle */}
        <div className="pila" style={{ gap: 12 }}>
          <div className="fila" style={{ gap: 12, alignItems: 'center' }}>
            <LogoEmpresa empresa={oferta.empresa} logo={oferta.logo} size={48} />
            <div className="pila" style={{ gap: 2 }}>
              <strong style={{ fontSize: 15, fontWeight: 700 }}>{oferta.empresa}</strong>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {oferta.ciudad}, publicado en {oferta.portal} hace {oferta.dias}{' '}
                {oferta.dias === 1 ? 'día' : 'días'}
              </span>
            </div>
          </div>

          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 28,
              fontWeight: 700,
              lineHeight: 1.15,
              margin: 0,
            }}
          >
            {oferta.puesto}
          </h2>

          <div className="fila" style={{ gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 18, fontWeight: 800 }}>
              {oferta.sueldo}{' '}
              <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-secondary)' }}>
                al mes
              </span>
            </span>
            <span className="insignia">{oferta.modalidad}</span>
            <span className="insignia">Tiempo completo</span>
          </div>
        </div>

        {/* Banda noche: ¿Pudiste postular? */}
        {mostrarPregunta && (
          <div
            className="fila animate-fade-up"
            style={{
              gap: 12,
              alignItems: 'center',
              justifyContent: 'space-between',
              background: 'var(--bg-noche)',
              color: 'var(--blanco-fijo)',
              borderRadius: 16,
              padding: '12px 14px',
            }}
          >
            <div className="fila" style={{ gap: 10, alignItems: 'center' }}>
              <Lumi pose="saluda" alto={34} />
              <strong style={{ fontSize: 13.5, color: 'var(--blanco-fijo)' }}>
                ¿Pudiste postular en {oferta.portal}?
              </strong>
            </div>
            <div className="fila" style={{ gap: 8 }}>
              <button
                type="button"
                onClick={() => confirmarPostulacion(oferta.id)}
                style={{
                  background: 'var(--lima-fija)',
                  color: 'var(--sobre-lima-fija)',
                  border: 0,
                  borderRadius: 'var(--radio-full)',
                  padding: '7px 14px',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Sí, postulé
              </button>
              <button
                type="button"
                onClick={() => setOfertasUI({ preguntaPostulacion: null })}
                style={{
                  background: 'transparent',
                  color: 'var(--blanco-fijo)',
                  border: '1px solid var(--sobre-noche)',
                  borderRadius: 'var(--radio-full)',
                  padding: '7px 14px',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Todavía no
              </button>
            </div>
          </div>
        )}

        {/* Banda verde cuando ya postuló (--match-ok-bg sigue el tema) */}
        {postulada && (
          <div
            className="fila"
            style={{
              gap: 12,
              justifyContent: 'space-between',
              alignItems: 'center',
              background: 'var(--match-ok-bg)',
              color: 'var(--text-primary)',
              borderRadius: 14,
              padding: '12px 16px',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <span>✓ Postulaste a esta oferta. La encuentras en «Postuladas».</span>
            <button
              type="button"
              onClick={() => deshacerPostulacion(oferta.id)}
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                color: 'var(--accent)',
                fontSize: 13,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Deshacer
            </button>
          </div>
        )}

        {/* CTAs según match */}
        <div className="fila" style={{ gap: 10 }}>
          {activa.pct === 100 ? (
            <a
              href={urlPortal(oferta)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn--acento"
              onClick={() => onPostular(oferta.id)}
            >
              Postular en {oferta.portal} ↗
            </a>
          ) : (
            <>
              <Link
                to={`/ruta?skill=${encodeURIComponent(faltaPrimera)}`}
                className="btn btn--acento"
              >
                Aprender {faltaPrimera}
                {horasFalta ? ` (${horasFalta} h)` : ''}
              </Link>
              <a
                href={urlPortal(oferta)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--linea"
                onClick={() => onPostular(oferta.id)}
              >
                Postular igual ↗
              </a>
            </>
          )}

          <Link to={`/cv?oferta=${oferta.id}`} className="btn btn--linea">
            Ajustar mi CV para esta oferta
          </Link>

          <button
            type="button"
            onClick={() => toggleGuardar(oferta.id)}
            aria-pressed={guardada}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '12px 18px',
              borderRadius: 'var(--radio-full)',
              border: guardada ? '1px solid var(--accent)' : '1px solid var(--linea)',
              background: guardada ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              color: guardada ? 'var(--accent)' : 'var(--text-primary)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill={guardada ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
            </svg>
            {guardada ? 'Guardada' : 'Guardar'}
          </button>
        </div>

        {/* Caja «Cómo calzas» con lista única de requisitos */}
        <div
          className="pila"
          style={{
            gap: 16,
            borderRadius: 20,
            padding: 20,
            background: fondoCalzas,
            color: 'var(--text-primary)',
          }}
        >
          <div className="fila" style={{ gap: 16, alignItems: 'center' }}>
            <AnilloMatch pct={activa.pct} size={72} fondoCentro={fondoCalzas} />
            <div className="pila" style={{ gap: 4, flex: 1, minWidth: 180 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: '.06em',
                  color: 'var(--text-secondary)',
                }}
              >
                CÓMO CALZAS
              </span>
              <strong style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>
                {activa.pct === 100
                  ? 'Cumples todas las obligatorias. Puedes postular hoy.'
                  : `Te falta ${activa.faltan.join(' y ')} para cumplir todas las obligatorias.`}
              </strong>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                {activa.obligHechas} de {activa.obligTotal} obligatorias, {activa.desHechas} de{' '}
                {activa.desTotal} deseables
              </span>
            </div>
          </div>

          <div className="pila" style={{ gap: 0 }}>
            {oferta.req.map((req) => {
              const est = estadoRequisito(req, skills);
              return (
                <div
                  key={req.k}
                  className="pila"
                  style={{ gap: 4, padding: '12px 0', borderTop: '1px solid var(--linea)' }}
                >
                  <div className="fila" style={{ gap: 8, justifyContent: 'space-between', alignItems: 'center' }}>
                    <div className="fila" style={{ gap: 8, alignItems: 'baseline' }}>
                      <strong style={{ fontSize: 14 }}>{req.k}</strong>
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                        {req.t === 'O' ? 'Obligatorio' : 'Deseable'} ({req.n})
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 'var(--radio-full)',
                        background: est.bg,
                        color: est.fg,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {est.icono} {est.texto}
                    </span>
                  </div>
                  <span style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    «{req.f}»
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Secciones del portal (condicionales para roles sin ficha de empresa) */}
        {oferta.intro && (
          <div className="pila" style={{ gap: 6 }}>
            <strong style={{ fontSize: 16, fontWeight: 700 }}>Acerca del empleo</strong>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text-secondary)', margin: 0 }}>
              {oferta.intro}
            </p>
          </div>
        )}

        {responsabilidades.length > 0 && (
          <div className="pila" style={{ gap: 8 }}>
            <strong style={{ fontSize: 16, fontWeight: 700 }}>Responsabilidades</strong>
            <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
              {responsabilidades.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </div>
        )}

        {oferta.beneficios?.length > 0 && (
          <div className="pila" style={{ gap: 10 }}>
            <strong style={{ fontSize: 16, fontWeight: 700 }}>Beneficios</strong>
            <div className="fila" style={{ gap: 8 }}>
              {oferta.beneficios.map((b) => (
                <span
                  key={b}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radio-full)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  {b}
                </span>
              ))}
            </div>
          </div>
        )}

        {oferta.sobre && (
          <div
            className="pila"
            style={{
              gap: 6,
              padding: 18,
              borderRadius: 16,
              border: '1px solid var(--linea)',
            }}
          >
            <strong style={{ fontSize: 15, fontWeight: 700 }}>Sobre {oferta.empresa}</strong>
            <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
              {oferta.sobre}
            </p>
          </div>
        )}
      </div>
    );
  };

  const contenido = (
    <div className={esPro ? 'ofertas-cuerpo' : 'pila'} style={esPro ? undefined : { gap: 18 }}>
      {/* Barra de controles: pestañas + modalidad + orden */}
      <div
        className="fila"
        style={{
          flex: 'none',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 14,
          borderBottom: '1px solid var(--linea)',
          paddingBottom: 10,
        }}
      >
        <div className="fila" style={{ gap: 18 }}>
          {[
            ['rec', 'Recomendadas', cntRec],
            ['guard', 'Guardadas', cntGuard],
            ['post', 'Postuladas', cntPost],
          ].map(([id, label, n]) => {
            const on = ofertasUI.tab === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setOfertasUI({ tab: id })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  background: 'none',
                  border: 0,
                  borderBottom: on ? '3px solid var(--accent)' : '3px solid transparent',
                  padding: '8px 2px 10px',
                  marginBottom: -11,
                  fontSize: 14,
                  fontWeight: on ? 700 : 500,
                  color: on ? 'var(--text-primary)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                {label}
                <span
                  style={{
                    fontSize: 11.5,
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: 'var(--radio-full)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {n}
                </span>
              </button>
            );
          })}
        </div>

        <div className="fila" style={{ gap: 8, alignItems: 'center' }}>
          {MODALIDADES.map((mod) => {
            const on = ofertasUI.modalidad === mod;
            return (
              <button
                key={mod}
                type="button"
                aria-pressed={on}
                onClick={() => setOfertasUI({ modalidad: mod })}
                style={{
                  padding: '6px 13px',
                  borderRadius: 'var(--radio-full)',
                  border: on ? '1px solid var(--text-primary)' : '1px solid var(--linea)',
                  background: on ? 'var(--text-primary)' : 'var(--bg-surface)',
                  color: on ? 'var(--bg-surface)' : 'var(--text-primary)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {mod}
              </button>
            );
          })}

          <button
            type="button"
            aria-pressed={soloMisCiudades}
            onClick={() => setSoloMisCiudades((v) => !v)}
            style={{
              padding: '6px 13px',
              borderRadius: 'var(--radio-full)',
              border: soloMisCiudades ? '1px solid var(--accent)' : '1px solid var(--linea)',
              background: soloMisCiudades ? 'var(--bg-elevated)' : 'var(--bg-surface)',
              color: soloMisCiudades ? 'var(--accent)' : 'var(--text-primary)',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {soloMisCiudades ? `Ciudades: ${ciudades.join(', ')}` : 'Todas las ciudades'}
          </button>

          <button
            type="button"
            aria-pressed={ofertasUI.orden === 'fecha'}
            onClick={() =>
              setOfertasUI({ orden: ofertasUI.orden === 'fecha' ? 'match' : 'fecha' })
            }
            style={{
              padding: '6px 13px',
              borderRadius: 'var(--radio-full)',
              border: '1px solid var(--linea)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Orden: {ofertasUI.orden === 'fecha' ? 'más recientes' : 'mejor match'}
          </button>
        </div>
      </div>

      {/* Lista + detalle o estado vacío */}
      {lista.length === 0 ? (
        renderVacio()
      ) : (
        <div className="ofertas-split">
          <div className="ofertas-split__lista pila" style={{ gap: 12 }}>
            {lista.map((m) => (
              <TarjetaLista
                key={m.oferta.id}
                m={m}
                seleccionada={activa?.oferta.id === m.oferta.id}
                guardada={ofertasUI.guardadas.includes(m.oferta.id)}
                postulada={ofertasUI.postuladas.includes(m.oferta.id)}
                onSeleccionar={() => {
                  setOfertasUI({ seleccionada: m.oferta.id });
                  marcarPaso('oferta');
                  detalleRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            ))}
          </div>
          <div ref={detalleRef} className="ofertas-split__detalle">
            {renderDetalle()}
          </div>
        </div>
      )}

      <Toast texto={toast} />
    </div>
  );

  return (
    <div className={esPro ? 'panel panel--ofertas' : 'panel'}>
      {/* Resumen compacto (el título y el rol viven en la barra superior) */}
      <div
        className="fila"
        style={{
          flex: 'none',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>
          <strong style={{ color: 'var(--text-primary)' }}>
            {k === 1 ? '1 oferta compatible para postular' : `${k} ofertas compatibles para postular`}
          </strong>{' '}
          ({resto} con brechas menores, ordenadas por requisitos cumplidos).
        </p>
        <button
          type="button"
          onClick={() => setNotaAbierta((v) => !v)}
          style={{
            background: 'none',
            border: 0,
            padding: 0,
            color: 'var(--accent)',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          {notaAbierta ? 'Ocultar origen' : '¿De dónde salen?'}
        </button>
      </div>

      {notaAbierta && (
        <div className="nota animate-fade" style={{ flex: 'none' }}>
          <span className="pila" style={{ gap: 4 }}>
            <strong style={{ fontSize: 14.5 }}>
              {mercado.N === 0
                ? `Todavía no cumples todas las obligatorias de ninguna, pero en estos ${todasOrdenadas.length} avisos estás más cerca`
                : `Te mostramos los ${todasOrdenadas.length} avisos que tenemos cargados de esas ${mercado.N.toLocaleString('es-PE')}`}
            </strong>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              {mercado.N === 0
                ? `De las ${mercado.T.toLocaleString('es-PE')} ofertas activas no hay ninguna donde ya cumplas todo. Estos son los avisos que tenemos cargados, ordenados por lo poco que te falta en cada uno.`
                : `${mercado.N.toLocaleString('es-PE')} es la cifra de mercado: de ${mercado.T.toLocaleString('es-PE')} ofertas activas cumples todas las obligatorias en esas. Aquí abajo están los avisos concretos que ya tenemos con su texto completo${calzaCompleto > 0 ? `, y en ${calzaCompleto} de ellos no te falta ninguna obligatoria` : ''}.`}
            </span>
          </span>
        </div>
      )}

      {esPro ? (
        contenido
      ) : (
        <BloqueoPro
          titulo={
            mercado.N === 0
              ? 'Mira en cuáles estás más cerca de calzar.'
              : `Ya calzas con ${mercado.N.toLocaleString('es-PE')} ofertas. Te muestro cuáles.`
          }
          detalle="Cada aviso con su texto, qué te falta para postular y el enlace al portal."
          destino="/ofertas"
        >
          {contenido}
        </BloqueoPro>
      )}
    </div>
  );
}
