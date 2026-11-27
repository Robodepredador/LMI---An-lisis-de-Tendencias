// Diagnóstico rápido con escáner en vivo (fases: subir | escaneando | revisar).
// La fase final (resultado) vive en `/diagnostico/resultado` (DiagnosticoResultado.jsx)
// para conservar el acceso de solo lectura sin gastar el cupo mensual (§7.8).

import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.js';
import {
  CIUDADES_DEFECTO, CIUDADES_DIAG, ROLES_MOTOR, nombreRol,
} from '../data/mercado.js';
import {
  CV_FRANK_RAW, DOCKER_DUDA, SKILLS_DETECTADAS, SKILLS_SUGERIDAS,
} from '../data/cv_frank.js';
import { calc, camino, totalDe } from '../lib/mercado.js';
import { datosCatalogoRol, esRolMotor, resumenCatalogo, rolesAgrupadosPorArea } from '../lib/catalogo_rol.js';
import StepperDiagnostico from '../components/StepperDiagnostico.jsx';
import '../theme/cv-documento.css';

const MAX_MB = 5;

// Pendientes de producción (fuera de alcance del prototipo):
// 1. PDF escaneado sin texto seleccionable (OCR / aviso de PDF imagen).
// 2. Detección escasa (0–2 skills encontradas → flujo guiado de respaldo).
// 3. Error de red o timeout del parser con acción de reintento.

function MiniaturaCV({ progreso, menosMovimiento }) {
  const marcasVisibles = SKILLS_DETECTADAS.filter((s) => s.y <= progreso);
  const mostrarDocker = DOCKER_DUDA.y <= progreso;

  return (
    <div className="cv-miniatura" aria-hidden="true">
      <div style={{ textAlign: 'center', marginBottom: 6 }}>
        <div style={{ fontWeight: 800, fontSize: 8.5 }}>{CV_FRANK_RAW.nombre}</div>
        <div className="cv-miniatura__sub">{CV_FRANK_RAW.contacto}</div>
      </div>

      <div className="cv-miniatura__sec">EDUCACIÓN</div>
      <div>
        <strong>{CV_FRANK_RAW.educacion.institucion}</strong>{' '}
        <span className="cv-miniatura__sub">({CV_FRANK_RAW.educacion.periodo})</span>
      </div>
      <div>{CV_FRANK_RAW.educacion.carrera}</div>

      <div className="cv-miniatura__sec">PERFIL</div>
      <div>{CV_FRANK_RAW.perfil}</div>

      <div className="cv-miniatura__sec">EXPERIENCIA TÉCNICA Y PROYECTOS</div>
      {CV_FRANK_RAW.proyectos.map((p) => (
        <div key={p.id} style={{ marginBottom: 4 }}>
          <strong>{p.titulo}</strong>{' '}
          <span className="cv-miniatura__sub">({p.fecha})</span>
          {p.bullets.map((b) => (
            <div key={b.id} style={{ paddingLeft: 6 }}>• {b.texto}</div>
          ))}
        </div>
      ))}

      <div className="cv-miniatura__sec">HABILIDADES TÉCNICAS</div>
      {CV_FRANK_RAW.habilidades.map((h) => (
        <div key={h.cat}>
          <strong>{h.cat}:</strong> {h.items.join(', ')}
        </div>
      ))}

      <div className="cv-miniatura__sec">LOGROS Y ACTIVIDADES</div>
      {CV_FRANK_RAW.logros.map((l, idx) => (
        <div key={idx}>• {l.tipo}: {l.texto}</div>
      ))}

      {!menosMovimiento && (
        <>
          {/* Velo de lo ya escaneado */}
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: `${progreso * 100}%`,
              background: 'linear-gradient(180deg, transparent, var(--velo-escaner))',
              pointerEvents: 'none',
            }}
          />
          {/* Línea de escaneo */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              width: '100%',
              height: 2,
              top: `${progreso * 100}%`,
              background: 'var(--accent)',
              boxShadow: '0 0 14px 2px var(--halo-escaner)',
              pointerEvents: 'none',
            }}
          />
          {/* Marcas de skills detectadas */}
          {marcasVisibles.map((m) => (
            <span
              key={m.k}
              className="animate-pop"
              style={{
                position: 'absolute',
                right: 12,
                top: `${m.y * 100}%`,
                transform: 'translateY(-50%)',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 'var(--radio-full)',
                background: 'var(--resalte)',
                color: 'var(--resalte-fg)',
                boxShadow: 'var(--sombra-sm)',
                whiteSpace: 'nowrap',
              }}
            >
              {m.k}
            </span>
          ))}
          {mostrarDocker && (
            <span
              className="animate-pop"
              style={{
                position: 'absolute',
                right: 12,
                top: `${DOCKER_DUDA.y * 100}%`,
                transform: 'translateY(-50%)',
                fontSize: 11,
                fontWeight: 700,
                padding: '3px 10px',
                borderRadius: 'var(--radio-full)',
                background: 'var(--alerta-bg)',
                color: 'var(--alerta-fg)',
                boxShadow: 'var(--sombra-sm)',
                whiteSpace: 'nowrap',
              }}
            >
              Docker ?
            </span>
          )}
        </>
      )}
    </div>
  );
}

export default function Diagnostico() {
  const ir = useNavigate();
  const [params, setParams] = useSearchParams();
  const usuario = useApp((s) => s.usuario);
  const perfilGuardado = useApp((s) => s.perfil);
  const diagnostico = useApp((s) => s.diagnostico);
  const diag = useApp((s) => s.diag);
  const setDiag = useApp((s) => s.setDiag);
  const guardarBusquedaActual = useApp((s) => s.guardarBusquedaActual);
  const marcarPaso = useApp((s) => s.marcarPaso);
  const puedeDiagnosticar = useApp((s) => s.puedeDiagnosticar);
  const abrirPaywall = useApp((s) => s.abrirPaywall);

  const nuevoObjetivo = params.get('nuevo') === '1';
  const rehacer = params.get('rehacer') === '1' || nuevoObjetivo;
  const demoParam = params.get('demo') === '1';
  const fuenteParam = params.get('fuente');

  const [rolElegido, setRolElegido] = useState(
    () => (nuevoObjetivo ? ROLES_MOTOR[0] : (perfilGuardado?.rolObjetivo ?? ROLES_MOTOR[0])),
  );
  const [modoManual, setModoManual] = useState(false);
  const [buscadorRol, setBuscadorRol] = useState('');
  const [skillsManuales, setSkillsManuales] = useState([]);
  const [selectorRolAbierto, setSelectorRolAbierto] = useState(false);

  const rol = rolElegido || ROLES_MOTOR[0];
  const areasRoles = rolesAgrupadosPorArea();
  const filtroNorm = buscadorRol.trim().toLowerCase();
  const areasFiltradas = areasRoles
    .map((g) => ({
      ...g,
      roles: filtroNorm
        ? g.roles.filter((r) => r.nombre.toLowerCase().includes(filtroNorm) || g.area.toLowerCase().includes(filtroNorm))
        : g.roles,
    }))
    .filter((g) => g.roles.length > 0);
  const datosRolActual = datosCatalogoRol(rol, Array.isArray(diag.ciudades) ? diag.ciudades : CIUDADES_DEFECTO);

  const [arrastrando, setArrastrando] = useState(false);
  const archivoRef = useRef(null);
  const tRef = useRef(null);
  const t2Ref = useRef(null);

  const menosMovimiento = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Entrar con un diagnóstico hecho lleva al reporte, no lo repite (§7.8).
  // Excepción: ?fuente=X viene desde Ruta para ver la cita de una skill en el CV (§5.4).
  useEffect(() => {
    if (diagnostico && !rehacer && !fuenteParam) {
      ir('/diagnostico/resultado', { replace: true });
    }
  }, [diagnostico, rehacer, fuenteParam, ir]);

  // Rehacerlo sí consume el cupo: en gratis con el cupo gastado, el muro.
  useEffect(() => {
    if (rehacer && !puedeDiagnosticar()) {
      abrirPaywall('diagnostico', '/diagnostico/resultado');
      ir('/diagnostico/resultado', { replace: true });
    }
  }, [rehacer, puedeDiagnosticar, abrirPaywall, ir]);

  // Al montar:
  // - ?fuente=X abre revisar con esa cita desplegada (si existe en el CV); si no, vuelve al resultado.
  // - Un refresh a mitad de 'escaneando' vuelve a 'subir', nunca a una barra congelada.
  // - ?rehacer=1 estando en 'resultado' arranca limpio en 'subir'.
  useEffect(() => {
    const { diag: actual, setDiag: actualizar, diagnostico: diagHecho } = useApp.getState();
    if (fuenteParam) {
      const existe = SKILLS_DETECTADAS.some((d) => d.k === fuenteParam);
      if (existe) {
        actualizar({
          fase: 'revisar',
          detectadas: actual.detectadas?.length ? actual.detectadas : SKILLS_DETECTADAS,
          fuenteAbierta: fuenteParam,
        });
      } else if (diagHecho) {
        ir('/diagnostico/resultado', { replace: true });
      }
      return;
    }
    if (actual.fase === 'escaneando' || (rehacer && actual.fase === 'resultado')) {
      actualizar({
        fase: 'subir',
        progreso: 0,
        error: '',
        fuenteAbierta: null,
        removidas: [],
        extra: [],
        dockerResp: null,
      });
    }
  }, [rehacer, fuenteParam, ir]);

  // Limpiar temporizadores al desmontar para no escribir al store en segundo plano.
  useEffect(() => () => {
    clearInterval(tRef.current);
    clearTimeout(t2Ref.current);
  }, []);

  // ?demo=1 desde la puerta SinDiagnostico: dispara el flujo del CV de ejemplo sin pasos intermedios.
  const demoLanzado = useRef(false);
  useEffect(() => {
    if (!demoParam || demoLanzado.current) return;
    if (diagnostico && !rehacer) return;
    demoLanzado.current = true;
    const next = new URLSearchParams(params);
    next.delete('demo');
    setParams(next, { replace: true });
    const sd = useApp.getState().setDiag;
    clearInterval(tRef.current);
    clearTimeout(t2Ref.current);
    sd({
      archivo: 'CV - Frank Li.pdf',
      fase: 'escaneando',
      progreso: 0,
      error: '',
      fuenteAbierta: null,
    });
    if (menosMovimiento) {
      t2Ref.current = setTimeout(() => {
        useApp.getState().setDiag({
          fase: 'revisar',
          progreso: 1,
          detectadas: SKILLS_DETECTADAS,
          removidas: [],
          dockerResp: null,
          fuenteAbierta: null,
        });
      }, 600);
      return;
    }
    const t0 = Date.now();
    tRef.current = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 5000);
      useApp.getState().setDiag({ progreso: p });
      if (p >= 1) {
        clearInterval(tRef.current);
        t2Ref.current = setTimeout(() => {
          useApp.getState().setDiag({
            fase: 'revisar',
            detectadas: SKILLS_DETECTADAS,
            removidas: [],
            dockerResp: null,
            fuenteAbierta: null,
          });
        }, 450);
      }
    }, 50);
  }, [demoParam, diagnostico, rehacer, menosMovimiento, params, setParams]);

  const limpiarTimers = () => {
    clearInterval(tRef.current);
    clearTimeout(t2Ref.current);
  };

  // OJO: no hay parseo real de PDF (no-objetivo del plan). Esto es un
  // temporizador de 5 s sobre SKILLS_DETECTADAS, que son fijas. Cuando exista
  // parser, `progreso` debe reflejar su avance real: una barra que miente es
  // peor que no tener barra. El mínimo visible de ~5 s se mantiene.
  const iniciarEscaneo = (nombreArchivo) => {
    limpiarTimers();
    setDiag({
      archivo: nombreArchivo,
      fase: 'escaneando',
      progreso: 0,
      error: '',
      fuenteAbierta: null,
      removidas: [],
      extra: [],
      dockerResp: null,
    });

    if (menosMovimiento) {
      t2Ref.current = setTimeout(() => {
        setDiag({
          fase: 'revisar',
          progreso: 1,
          detectadas: SKILLS_DETECTADAS,
          removidas: [],
          extra: [],
          dockerResp: null,
          fuenteAbierta: null,
        });
      }, 600);
      return;
    }

    const t0 = Date.now();
    tRef.current = setInterval(() => {
      const p = Math.min(1, (Date.now() - t0) / 5000);
      setDiag({ progreso: p });
      if (p >= 1) {
        clearInterval(tRef.current);
        t2Ref.current = setTimeout(() => {
          setDiag({
            fase: 'revisar',
            detectadas: SKILLS_DETECTADAS,
            removidas: [],
            extra: [],
            dockerResp: null,
            fuenteAbierta: null,
          });
        }, 450);
      }
    }, 50);
  };

  const validar = (f) => {
    if (!f) return;
    if ((f.type && f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name))
      || (!f.type && !/\.pdf$/i.test(f.name))) {
      setDiag({ error: 'Por ahora solo leo PDF. Exporta tu CV como PDF y vuelve a subirlo.' });
      return;
    }
    if (f.size > MAX_MB * 1024 * 1024) {
      setDiag({
        error: `Tu archivo pesa ${(f.size / 1048576).toFixed(1)} MB. Sube uno de hasta ${MAX_MB} MB.`,
      });
      return;
    }
    iniciarEscaneo(f.name);
  };

  const cancelarEscaneo = () => {
    limpiarTimers();
    setDiag({ fase: 'subir', progreso: 0, error: '', fuenteAbierta: null });
  };

  const fase = diag.fase === 'resultado' ? 'subir' : diag.fase;
  const stepIdx = fase === 'subir' || fase === 'escaneando' ? 1 : 2;

  const TITULO = {
    subir: 'Sube tu CV para analizar tu perfil',
    escaneando: 'Analizando tu CV',
    revisar: 'Revisa las habilidades detectadas',
  };
  const SUBTITULO = {
    subir: 'Extraemos tus habilidades técnicas y calculamos tu compatibilidad con las ofertas activas.',
    escaneando: 'Identificamos las tecnologías de tus proyectos para cruzarlas con el mercado actual.',
    revisar: 'Verifica lo que encontramos en tu CV, responde la consulta sobre Docker y elige tus ciudades.',
  };

  const ciudadesSeleccionadas = Array.isArray(diag.ciudades) ? diag.ciudades : CIUDADES_DEFECTO;
  const ciudadesParaMercado = ciudadesSeleccionadas.length ? ciudadesSeleccionadas : CIUDADES_DEFECTO;
  const totalMercado = totalDe(rol, ciudadesParaMercado);
  const ciudadTexto = ciudadesParaMercado.join(' y ');

  const detectadasVisibles = SKILLS_DETECTADAS.filter((s) => s.y <= diag.progreso);
  const detectadasRevisar = diag.detectadas?.length ? diag.detectadas : SKILLS_DETECTADAS;
  const fuenteSeleccionada = detectadasRevisar.find((d) => d.k === diag.fuenteAbierta) || null;

  const alternarRemovida = (k) => {
    const ya = diag.removidas.includes(k);
    setDiag({
      removidas: ya ? diag.removidas.filter((x) => x !== k) : [...diag.removidas, k],
    });
  };

  const alternarExtra = (k) => {
    const ya = diag.extra.includes(k);
    setDiag({
      extra: ya ? diag.extra.filter((x) => x !== k) : [...diag.extra, k],
    });
  };

  const alternarCiudad = (c) => {
    const ya = ciudadesSeleccionadas.includes(c);
    setDiag({
      ciudades: ya
        ? ciudadesSeleccionadas.filter((x) => x !== c)
        : [...ciudadesSeleccionadas, c],
    });
  };

  const confirmarDiagnostico = (opts = {}) => {
    const manual = Boolean(opts.manual);
    if (!ciudadesSeleccionadas.length) return;

    // Cierra el bypass del cupo mensual gratuito (por ejemplo al entrar vía ?fuente=X)
    if (!puedeDiagnosticar()) {
      abrirPaywall('diagnostico', '/diagnostico/resultado');
      ir('/diagnostico/resultado', { replace: true });
      return;
    }

    const finales = manual
      ? Array.from(new Set(skillsManuales))
      : Array.from(
        new Set([
          ...detectadasRevisar.map((d) => d.k).filter((k) => !diag.removidas.includes(k)),
          ...(diag.dockerResp === 'si' ? ['Docker'] : []),
          ...diag.extra,
        ]),
      );

    const nuevoPerfil = {
      modoEntrada: manual ? 'manual' : 'cv',
      cvParseado: manual ? '' : (diag.archivo || 'CV - Frank Li.pdf'),
      skills: finales,
      carrera: usuario?.carrera ?? 'Ingeniería de Sistemas de Información',
      universidad: usuario?.universidad ?? 'Universidad San Ignacio de Loyola (USIL)',
      ciclo: perfilGuardado?.ciclo ?? usuario?.ciclo ?? 3,
      rolObjetivo: rol,
      ciudades: ciudadesSeleccionadas,
      tiempoSemanal: perfilGuardado?.tiempoSemanal ?? 6,
      presupuesto: perfilGuardado?.presupuesto ?? 0,
    };

    const motorCompleto = esRolMotor(rol);
    const c = motorCompleto ? calc(rol, finales, ciudadesSeleccionadas) : null;
    const rc = !motorCompleto ? resumenCatalogo(rol, finales, ciudadesSeleccionadas) : null;

    const nuevoDiag = motorCompleto
      ? {
        fecha: Date.now(),
        rol,
        ciudades: ciudadesSeleccionadas,
        pctHoy: c.pct,
        nHoy: c.N,
        total: c.T,
        sueldo: c.sueldo,
        camino: camino(rol, finales, ciudadesSeleccionadas).map((p) => ({
          skill: p.skill,
          gana: p.gana,
          pct: p.pct,
          par: p.par,
        })),
      }
      : {
        fecha: Date.now(),
        rol,
        ciudades: ciudadesSeleccionadas,
        pctHoy: rc.pct,
        nHoy: rc.tiene.length,
        total: rc.totalOfertas,
        sueldo: rc.salario?.med ?? 0,
        camino: [],
      };

    guardarBusquedaActual({
      nueva: nuevoObjetivo || manual,
      perfil: nuevoPerfil,
      diagnostico: nuevoDiag,
      consumirCupo: true,
    });

    marcarPaso('cv');
    ir('/diagnostico/resultado', { replace: true });
  };

  const etapasEscaner = [
    { hasta: 0.20, t: 'Leyendo tu CV (2 páginas)' },
    { hasta: 0.78, t: `Detectando habilidades (${detectadasVisibles.length} encontradas)` },
    {
      hasta: 0.90,
      t: 'Comparando con 35 roles del mercado',
      hecho: `Tu perfil se parece más a ${nombreRol(rol)}`,
    },
    {
      hasta: 1.00,
      t: 'Cruzando con el mercado',
      hecho: `Cruzando con ${totalMercado.toLocaleString('es-PE')} ofertas activas en ${ciudadTexto}`,
    },
  ];

  return (
    <div className="panel panel--diagnostico">
      <StepperDiagnostico paso={stepIdx} />

      <div className="pila animate-fade-up" style={{ gap: 4 }}>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 22,
            fontWeight: 700,
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          {TITULO[fase]}
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
          {SUBTITULO[fase]}
        </p>
      </div>

      {/* ── Fase 1 · Subir CV ── */}
      {fase === 'subir' && (
        <div className="pila animate-fade-up" style={{ gap: 16 }}>
          <div
            role="button"
            tabIndex={0}
            onDragOver={(e) => {
              e.preventDefault();
              setArrastrando(true);
            }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => {
              e.preventDefault();
              setArrastrando(false);
              validar(e.dataTransfer.files?.[0]);
            }}
            onClick={() => archivoRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                archivoRef.current?.click();
              }
            }}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              textAlign: 'center',
              padding: '52px 24px',
              borderRadius: 24,
              cursor: 'pointer',
              transition: 'all var(--duration) var(--ease-out)',
              border: arrastrando ? '2px solid var(--accent)' : '2px dashed var(--borde-campo)',
              background: arrastrando ? 'var(--bg-surface)' : 'var(--bg-elevated)',
              transform: arrastrando ? 'scale(1.01)' : 'none',
            }}
          >
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'var(--bg-surface)',
                border: '1px solid var(--linea)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--accent)',
              }}
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
            </div>
            <strong style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
              {arrastrando ? 'Suéltalo, ya lo leo' : 'Suelta tu CV aquí'}
            </strong>
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              O haz clic para seleccionarlo (PDF hasta {MAX_MB} MB, uso exclusivo para tu diagnóstico)
            </span>
            <input
              ref={archivoRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                validar(e.target.files?.[0]);
                e.target.value = '';
              }}
              className="visualmente-oculto"
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>

          {diag.error && (
            <div
              role="alert"
              style={{
                background: 'var(--alerta-bg)',
                color: 'var(--alerta-fg)',
                fontSize: 14,
                fontWeight: 600,
                borderRadius: 14,
                padding: '12px 16px',
              }}
            >
              {diag.error}
            </div>
          )}

          <div className="fila" style={{ gap: 8, alignItems: 'center', fontSize: 14 }}>
            <span style={{ color: 'var(--text-secondary)' }}>¿No tienes tu CV a la mano?</span>
            <button
              type="button"
              onClick={() => iniciarEscaneo('CV - Frank Li.pdf')}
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
              Probar con el CV de ejemplo de Frank
            </button>
          </div>

          {/* Camino alternativo: elegir cualquiera de los 35 roles del catálogo sin subir CV */}
          <div
            className="pila"
            style={{
              gap: 14,
              padding: 20,
              borderRadius: 20,
              background: 'var(--bg-surface)',
              border: '1px solid var(--linea)',
              boxShadow: 'var(--sombra-sm)',
            }}
          >
            <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div className="pila" style={{ gap: 3 }}>
                <strong style={{ fontSize: 15 }}>¿Quieres probar otra carrera o puesto sin subir CV?</strong>
                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Elige entre 35 roles de 8 áreas (Marketing, Finanzas, Datos, Sistemas, Administración y más).
                </span>
              </div>
              <button
                type="button"
                className="btn btn--linea"
                style={{ padding: '8px 16px', fontSize: 13 }}
                onClick={() => setModoManual((v) => !v)}
              >
                {modoManual ? 'Ocultar selector' : 'Elegir rol manualmente'}
              </button>
            </div>

            {modoManual && (
              <div className="pila animate-fade" style={{ gap: 16, paddingTop: 6, borderTop: '1px solid var(--linea)' }}>
                <div className="pila" style={{ gap: 8 }}>
                  <input
                    type="search"
                    value={buscadorRol}
                    onChange={(e) => setBuscadorRol(e.target.value)}
                    placeholder="Buscar puesto o área (ej. Marketing, Community Manager, Datos, Finanzas)..."
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '1px solid var(--borde-campo)',
                      background: 'var(--bg-page)',
                      color: 'var(--text-primary)',
                      fontSize: 14,
                    }}
                  />

                  <div className="pila" style={{ gap: 10, maxHeight: 220, overflowY: 'auto', paddingRight: 4 }}>
                    {areasFiltradas.map((g) => (
                      <div key={g.area} className="pila" style={{ gap: 6 }}>
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                          {g.area}
                        </span>
                        <div className="fila" style={{ gap: 6 }}>
                          {g.roles.map((r) => {
                            const activo = rol === r.id;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                aria-pressed={activo}
                                onClick={() => {
                                  setRolElegido(r.id);
                                  setSkillsManuales([]);
                                }}
                                style={{
                                  padding: '6px 12px',
                                  borderRadius: 'var(--radio-full)',
                                  fontSize: 12.5,
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  border: activo ? '1.5px solid var(--accent)' : '1px solid var(--linea)',
                                  background: activo ? 'var(--accent)' : 'var(--bg-elevated)',
                                  color: activo ? 'var(--accent-fg)' : 'var(--text-primary)',
                                }}
                              >
                                {r.nombre}
                                {r.completo ? ' ★' : ''}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    ★ Roles con cobertura completa (avisos detallados, ruta y editor de CV). Los demás usan datos de mercado, habilidades y cursos del catálogo.
                  </span>
                </div>

                {datosRolActual && (
                  <div className="pila" style={{ gap: 8 }}>
                    <strong style={{ fontSize: 13.5 }}>
                      Marca las habilidades que ya manejas para {datosRolActual.nombre}
                    </strong>
                    <div className="fila" style={{ gap: 6 }}>
                      {datosRolActual.habilidades.map((h) => {
                        const on = skillsManuales.includes(h.k);
                        return (
                          <button
                            key={h.k}
                            type="button"
                            aria-pressed={on}
                            onClick={() => setSkillsManuales((prev) => (
                              prev.includes(h.k) ? prev.filter((x) => x !== h.k) : [...prev, h.k]
                            ))}
                            style={{
                              padding: '6px 12px',
                              borderRadius: 'var(--radio-full)',
                              fontSize: 12.5,
                              fontWeight: 600,
                              cursor: 'pointer',
                              border: on ? '0' : '1px solid var(--borde-campo)',
                              background: on ? 'var(--resalte)' : 'var(--bg-surface)',
                              color: on ? 'var(--resalte-fg)' : 'var(--text-primary)',
                            }}
                          >
                            {on ? '✓ ' : '+ '}{h.k} ({h.pct}%)
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="pila" style={{ gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Ciudades donde buscas
                  </span>
                  <div className="fila" style={{ gap: 8 }}>
                    {CIUDADES_DIAG.map((c) => {
                      const on = ciudadesSeleccionadas.includes(c);
                      const nCiudad = totalDe(rol, [c]);
                      return (
                        <button
                          key={c}
                          type="button"
                          aria-pressed={on}
                          onClick={() => alternarCiudad(c)}
                          style={{
                            padding: '7px 13px',
                            borderRadius: 'var(--radio-full)',
                            fontSize: 12.5,
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: on ? '1px solid var(--accent)' : '1px solid var(--linea)',
                            background: on ? 'var(--accent)' : 'var(--bg-elevated)',
                            color: on ? 'var(--accent-fg)' : 'var(--text-primary)',
                          }}
                        >
                          {c} ({nCiudad.toLocaleString('es-PE')})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn--acento"
                  style={{ alignSelf: 'flex-start' }}
                  disabled={ciudadesSeleccionadas.length === 0}
                  onClick={() => confirmarDiagnostico({ manual: true })}
                >
                  Crear objetivo para {nombreRol(rol)} →
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Fase 2 · Escaneando ── */}
      {fase === 'escaneando' && (
        <div
          className="animate-fade-up"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
            gap: 28,
            alignItems: 'start',
          }}
        >
          <MiniaturaCV progreso={diag.progreso} menosMovimiento={menosMovimiento} />

          <div className="pila" style={{ gap: 18 }}>
            <div className="pila" style={{ gap: 4 }}>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                Archivo: {diag.archivo || 'CV - Frank Li.pdf'}
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 22,
                  fontWeight: 700,
                  margin: 0,
                }}
              >
                Lumi está leyendo tu CV
              </h2>
            </div>

            <div className="pila" style={{ gap: 12 }}>
              {etapasEscaner.map((etapa, i) => {
                const hecha = diag.progreso >= etapa.hasta;
                const activa = !hecha && (i === 0 || diag.progreso >= etapasEscaner[i - 1].hasta);
                const texto = hecha && etapa.hecho ? etapa.hecho : etapa.t;
                return (
                  <div key={etapa.t} className="fila" style={{ gap: 12, alignItems: 'center', flexWrap: 'nowrap' }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: '50%',
                        flex: 'none',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 12,
                        fontWeight: 700,
                        background: hecha
                          ? 'var(--resalte)'
                          : activa
                            ? 'var(--accent)'
                            : 'transparent',
                        color: hecha
                          ? 'var(--resalte-fg)'
                          : activa
                            ? 'var(--accent-fg)'
                            : 'transparent',
                        border: hecha || activa ? '0' : '2px solid var(--borde-campo)',
                      }}
                    >
                      {hecha ? '✓' : ''}
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: activa ? 700 : 500,
                        color: hecha || activa ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {texto}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pila" style={{ gap: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                Habilidades encontradas ({detectadasVisibles.length})
              </span>
              <div className="fila" style={{ gap: 8 }}>
                {detectadasVisibles.map((s) => (
                  <span
                    key={s.k}
                    className={menosMovimiento ? undefined : 'animate-pop'}
                    style={{
                      padding: '6px 14px',
                      borderRadius: 'var(--radio-full)',
                      background: 'var(--accent)',
                      color: 'var(--accent-fg)',
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  >
                    {s.k}
                  </span>
                ))}
              </div>
            </div>

            <div className="barra" style={{ height: 8 }}>
              <span
                style={{
                  width: `${Math.round(diag.progreso * 100)}%`,
                  transition: menosMovimiento ? 'none' : 'width 60ms linear',
                }}
              />
            </div>

            <button
              type="button"
              onClick={cancelarEscaneo}
              style={{
                alignSelf: 'flex-start',
                background: 'none',
                border: 0,
                padding: 0,
                fontSize: 13.5,
                color: 'var(--text-secondary)',
                textDecoration: 'underline',
                cursor: 'pointer',
              }}
            >
              Cancelar y elegir otro archivo
            </button>
          </div>
        </div>
      )}

      {/* ── Fase 3 · Revisar ── */}
      {fase === 'revisar' && (
        <div
          className="animate-fade-up"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
            gap: 28,
            alignItems: 'start',
          }}
        >
          {/* Tarjeta izquierda: skills detectadas, cita, Docker y sugeridas */}
          <div
            className="pila"
            style={{
              gap: 18,
              padding: 24,
              borderRadius: 24,
              background: 'var(--bg-surface)',
              border: '1px solid var(--linea)',
              boxShadow: 'var(--sombra-panel)',
            }}
          >
            <div className="pila" style={{ gap: 6 }}>
              <strong style={{ fontSize: 18, fontWeight: 700 }}>
                Encontré {detectadasRevisar.length} skills en tu CV
              </strong>
              <span style={{ fontSize: 13.5, color: 'var(--text-secondary)' }}>
                Toca una para ver dónde la vi. Quita las que no reconozcas.
              </span>
              <button
                type="button"
                className="chip"
                style={{ alignSelf: 'flex-start', marginTop: 4 }}
                onClick={cancelarEscaneo}
              >
                Cambiar archivo
              </button>
            </div>

            <div className="fila" style={{ gap: 8 }}>
              {detectadasRevisar.map((d) => {
                const quitada = diag.removidas.includes(d.k);
                const seleccionada = diag.fuenteAbierta === d.k;
                return (
                  <button
                    key={d.k}
                    type="button"
                    aria-pressed={seleccionada}
                    onClick={() =>
                      setDiag({ fuenteAbierta: seleccionada ? null : d.k })
                    }
                    style={{
                      padding: '8px 14px',
                      borderRadius: 'var(--radio-full)',
                      fontSize: 13.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                      background: quitada ? 'var(--bg-surface)' : 'var(--accent)',
                      color: quitada ? 'var(--text-secondary)' : 'var(--accent-fg)',
                      textDecoration: quitada ? 'line-through' : 'none',
                      border: seleccionada
                        ? '3px solid var(--resalte)'
                        : quitada
                          ? '1px dashed var(--borde-campo)'
                          : '3px solid transparent',
                      transition: 'all var(--duration) var(--ease-out)',
                    }}
                  >
                    {d.k}
                  </button>
                );
              })}
            </div>

            {fuenteSeleccionada && (
              <div
                className="pila animate-fade"
                style={{
                  gap: 8,
                  background: 'var(--bg-elevated)',
                  borderRadius: 16,
                  padding: 16,
                }}
              >
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: '.06em',
                    color: 'var(--accent)',
                  }}
                >
                  DÓNDE VI {fuenteSeleccionada.k.toUpperCase()}
                </span>
                <p style={{ fontSize: 13.5, fontStyle: 'italic', lineHeight: 1.5, margin: 0 }}>
                  {fuenteSeleccionada.fuente}
                </p>
                <button
                  type="button"
                  onClick={() => alternarRemovida(fuenteSeleccionada.k)}
                  style={{
                    alignSelf: 'flex-start',
                    background: 'none',
                    border: 0,
                    padding: 0,
                    fontSize: 13,
                    fontWeight: 700,
                    color: 'var(--accent)',
                    cursor: 'pointer',
                  }}
                >
                  {diag.removidas.includes(fuenteSeleccionada.k)
                    ? `Volver a incluir ${fuenteSeleccionada.k}`
                    : `No lo sé usar: quitar ${fuenteSeleccionada.k}`}
                </button>
              </div>
            )}

            {/* Caja de Docker */}
            <div
              className="pila"
              style={{
                gap: 8,
                padding: 16,
                borderRadius: 16,
                border: '1px solid var(--linea)',
                background: 'var(--bg-page)',
              }}
            >
              <strong style={{ fontSize: 14, lineHeight: 1.4 }}>{DOCKER_DUDA.pregunta}</strong>
              <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                {DOCKER_DUDA.nota}
              </span>
              <div className="fila" style={{ gap: 8, marginTop: 4 }}>
                {[
                  ['si', 'Sí, lo usé'],
                  ['no', 'Solo conceptos'],
                ].map(([val, label]) => {
                  const on = diag.dockerResp === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDiag({ dockerResp: val })}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 'var(--radio-full)',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: on ? '1px solid var(--accent)' : '1px solid var(--linea)',
                        background: on ? 'var(--accent)' : 'var(--bg-surface)',
                        color: on ? 'var(--accent-fg)' : 'var(--text-primary)',
                      }}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ¿También sabes…? */}
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 14.5 }}>¿También sabes…?</strong>
              <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                No las vi en tu CV. Márcalas solo si las has usado.
              </span>
              <div className="fila" style={{ gap: 8, marginTop: 2 }}>
                {SKILLS_SUGERIDAS.map((s) => {
                  const on = diag.extra.includes(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={on}
                      onClick={() => alternarExtra(s)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 'var(--radio-full)',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: on ? '1px solid var(--accent)' : '1px solid var(--borde-campo)',
                        background: on ? 'var(--accent)' : 'var(--bg-surface)',
                        color: on ? 'var(--accent-fg)' : 'var(--text-primary)',
                      }}
                    >
                      {on ? `✓ ${s}` : `+ ${s}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tarjeta derecha: rol sugerido, ciudades y CTA */}
          <div
            className="pila"
            style={{
              gap: 18,
              padding: 24,
              borderRadius: 24,
              background: 'var(--bg-surface)',
              border: '1px solid var(--linea)',
              boxShadow: 'var(--sombra-panel)',
            }}
          >
            <div className="pila" style={{ gap: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', color: 'var(--text-secondary)' }}>
                TU CV APUNTA A
              </span>
              <div
                className="fila"
                style={{
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: 16,
                  borderRadius: 16,
                  border: '2px solid var(--accent)',
                  background: 'var(--bg-surface)',
                }}
              >
                <div className="pila" style={{ gap: 4, flex: 1, minWidth: 160 }}>
                  <strong style={{ fontSize: 16 }}>{nombreRol(rol)}</strong>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                    {rol === 'desarrollador-backend-jr'
                      ? 'Spring Boot, APIs REST y SQL pesan más en tus proyectos'
                      : esRolMotor(rol)
                        ? 'Rol con avisos detallados, ruta paso a paso y adaptador de CV'
                        : 'Rol del catálogo general (datos de mercado, habilidades y cursos)'}
                  </span>
                </div>
                <span
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radio-full)',
                    background: 'var(--resalte)',
                    color: 'var(--resalte-fg)',
                    fontSize: 12,
                    fontWeight: 700,
                    flex: 'none',
                  }}
                >
                  {rol === 'desarrollador-backend-jr' ? 'Sugerido' : 'Elegido'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSelectorRolAbierto((v) => !v)}
                style={{
                  alignSelf: 'flex-start',
                  background: 'none',
                  border: 0,
                  padding: 0,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--accent)',
                  cursor: 'pointer',
                }}
              >
                {selectorRolAbierto ? 'Ocultar lista de roles' : '¿Te interesa otro rol? Cámbialo aquí'}
              </button>

              {selectorRolAbierto && (
                <div
                  className="pila animate-fade"
                  style={{
                    gap: 10,
                    padding: 12,
                    borderRadius: 14,
                    background: 'var(--bg-page)',
                    border: '1px solid var(--linea)',
                  }}
                >
                  <input
                    type="search"
                    value={buscadorRol}
                    onChange={(e) => setBuscadorRol(e.target.value)}
                    placeholder="Buscar rol (ej. Marketing, Datos, Frontend)..."
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: 10,
                      border: '1px solid var(--borde-campo)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: 13,
                    }}
                  />
                  <div className="pila" style={{ gap: 8, maxHeight: 170, overflowY: 'auto' }}>
                    {areasFiltradas.map((g) => (
                      <div key={g.area} className="pila" style={{ gap: 4 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>{g.area}</span>
                        <div className="fila" style={{ gap: 6 }}>
                          {g.roles.map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => {
                                setRolElegido(r.id);
                                setSelectorRolAbierto(false);
                              }}
                              style={{
                                padding: '5px 10px',
                                borderRadius: 'var(--radio-full)',
                                fontSize: 12,
                                fontWeight: 600,
                                cursor: 'pointer',
                                border: rol === r.id ? '1.5px solid var(--accent)' : '1px solid var(--linea)',
                                background: rol === r.id ? 'var(--accent)' : 'var(--bg-surface)',
                                color: rol === r.id ? 'var(--accent-fg)' : 'var(--text-primary)',
                              }}
                            >
                              {r.nombre}{r.completo ? ' ★' : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pila" style={{ gap: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.06em', color: 'var(--text-secondary)' }}>
                ¿DÓNDE BUSCAS?
              </span>
              <div className="fila" style={{ gap: 8 }}>
                {CIUDADES_DIAG.map((c) => {
                  const on = ciudadesSeleccionadas.includes(c);
                  const nCiudad = totalDe(rol, [c]);
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={on}
                      onClick={() => alternarCiudad(c)}
                      style={{
                        padding: '8px 14px',
                        borderRadius: 'var(--radio-full)',
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: 'pointer',
                        border: on ? '1px solid var(--accent)' : '1px solid var(--linea)',
                        background: on ? 'var(--accent)' : 'var(--bg-elevated)',
                        color: on ? 'var(--accent-fg)' : 'var(--text-primary)',
                      }}
                    >
                      {c} ({nCiudad.toLocaleString('es-PE')})
                    </button>
                  );
                })}
              </div>
              {ciudadesSeleccionadas.length === 0 && (
                <span role="alert" style={{ fontSize: 13, fontWeight: 600, color: 'var(--alerta-fg)' }}>
                  Elige al menos una ciudad para compararte con su mercado.
                </span>
              )}
            </div>

            {fuenteParam && !puedeDiagnosticar() ? (
              <button
                type="button"
                className="btn btn--linea btn--grande btn--bloque"
                onClick={() => ir('/ruta')}
              >
                Volver a mi ruta de aprendizaje
              </button>
            ) : (
              <button
                type="button"
                className={`btn btn--acento btn--grande btn--bloque${ciudadesSeleccionadas.length ? '' : ' btn--apagado'}`}
                disabled={ciudadesSeleccionadas.length === 0}
                onClick={() => confirmarDiagnostico({ manual: false })}
              >
                {ciudadesSeleccionadas.length > 0
                  ? 'Ver mi diagnóstico →'
                  : 'Elige una ciudad para continuar'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
