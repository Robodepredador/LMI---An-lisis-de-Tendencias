// Adaptador de CV · documento A4 a la izquierda + panel lateral de sugerencias.
// Reglas clave (B1 y B2):
// - B1: una mejora con `confirmar` NUNCA se aplica sin confirmación explícita del usuario.
// - B2: el encabezado del documento siempre viene del CV parseado (Frank), nunca de la sesión.

import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useApp } from '../store.js';
import { useMotor } from '../lib/motor.js';
import { ofertaPorId } from '../lib/mercado.js';
import { datosCatalogoRol, esRolMotor } from '../lib/catalogo_rol.js';
import { nombreRol } from '../data/mercado.js';
import { BloqueoPro, SinDiagnostico } from '../components/mercado.jsx';
import Toast from '../components/Toast.jsx';
import { useToast } from '../lib/useToast.js';
import { CV_FRANK_RAW, KW_BASE, MEJORAS_POR_ROL } from '../data/cv_frank.js';
import Lumi from '../mascota/Lumi.jsx';
import '../theme/cv-documento.css';

function partirKeywords(texto, keywords = []) {
  if (!keywords.length) return [{ t: texto, kw: false }];
  let partes = [{ t: texto, kw: false }];
  for (const kw of keywords) {
    partes = partes
      .flatMap((p) => {
        if (p.kw) return [p];
        const trozos = p.t.split(kw);
        return trozos.flatMap((x, i) =>
          i < trozos.length - 1 ? [{ t: x, kw: false }, { t: kw, kw: true }] : [{ t: x, kw: false }],
        );
      })
      .filter((p) => p.t);
  }
  return partes;
}

function TextoConBadges({ texto, keywords = [] }) {
  const partes = partirKeywords(texto, keywords);
  return (
    <>
      {partes.map((p, i) =>
        p.kw ? (
          <span key={`${p.t}-${i}`} className="cv-kw-badge">
            {p.t}
          </span>
        ) : (
          <span key={`${p.t}-${i}`}>{p.t}</span>
        ),
      )}
    </>
  );
}

const recortar = (txt, max = 110) => (txt.length > max ? `${txt.slice(0, max).trimEnd()}…` : txt);

export default function CV() {
  const [params, setParams] = useSearchParams();
  const { listo, rol: rolDiagnostico, esPro, perfil, ciudades } = useMotor();
  const cvUI = useApp((s) => s.cvUI);
  const setCvUI = useApp((s) => s.setCvUI);
  const marcarPaso = useApp((s) => s.marcarPaso);

  const [copiado, setCopiado] = useState(false);
  const [tabPanel, setTabPanel] = useState('pendientes');
  const { texto: toast, avisar } = useToast();
  const tCopiado = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(tCopiado.current);
    },
    [],
  );

  if (!listo) return <SinDiagnostico eti="Adaptar mi CV" />;

  const rol = rolDiagnostico || 'desarrollador-backend-jr';

  // Si el rol está fuera de los 4 del motor (ej. Marketing) o el usuario configuró
  // su perfil sin subir CV, no mostramos el CV de Frank ni mejoras de Backend:
  // ofrecemos una guía honesta de palabras clave reales del catálogo para ese rol.
  if (!esRolMotor(rol) || perfil?.modoEntrada === 'manual') {
    const datos = datosCatalogoRol(rol, ciudades);
    const habs = datos?.habilidades ?? [];
    const copiarKeywords = async () => {
      try {
        await navigator.clipboard.writeText(habs.map((h) => `${h.k} (${h.pct}%)`).join('\n'));
        avisar('Palabras clave copiadas al portapapeles.');
      } catch {
        avisar('No se pudo copiar al portapapeles.');
      }
    };

    const guiaSinPlantilla = (
      <div
        className="pila animate-fade-up"
        style={{
          maxWidth: 680,
          width: '100%',
          marginInline: 'auto',
          borderRadius: 24,
          padding: 32,
          gap: 18,
          background: 'var(--bg-surface)',
          border: '1px solid var(--linea)',
          boxShadow: 'var(--sombra-panel)',
        }}
      >
        <div className="fila" style={{ gap: 14, alignItems: 'center' }}>
          <Lumi pose="piensa" alto={64} />
          <div className="pila" style={{ gap: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
              Palabras clave para tu CV
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 700, margin: 0 }}>
              Qué buscan los avisos de {nombreRol(rol)}
            </h2>
          </div>
        </div>

        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.55, margin: 0 }}>
          {!esRolMotor(rol)
            ? 'El editor interactivo sobre documento aún está disponible solo para los 4 roles de tecnología. Mientras sumamos esta área, usa estas palabras clave reales del mercado para redactar tu CV sin inventar experiencia.'
            : 'Configuraste este objetivo de forma manual sin subir un archivo PDF. Sube tu CV para activar las sugerencias línea por línea, o usa esta lista de palabras clave del puesto.'}
        </p>

        {habs.length > 0 && (
          <div className="pila" style={{ gap: 10 }}>
            <strong style={{ fontSize: 14 }}>Términos más frecuentes en ofertas activas</strong>
            <div className="fila" style={{ gap: 8 }}>
              {habs.map((h) => (
                <span
                  key={h.k}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radio-full)',
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--linea)',
                    fontSize: 13,
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  {h.k} <span style={{ color: 'var(--accent)', fontWeight: 700 }}>({h.pct}%)</span>
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="fila" style={{ gap: 10, paddingTop: 4 }}>
          {habs.length > 0 && (
            <button type="button" className="btn btn--acento" onClick={copiarKeywords}>
              Copiar palabras clave
            </button>
          )}
          <Link
            to={`/chat?q=${encodeURIComponent(`¿Cómo debo redactar mi CV para postular a ${nombreRol(rol)}?`)}`}
            className="btn btn--linea"
          >
            Consultar a Lumi sobre mi CV
          </Link>
          {esRolMotor(rol) && (
            <Link to="/diagnostico?rehacer=1" className="btn btn--linea">
              Subir mi CV en PDF
            </Link>
          )}
        </div>
      </div>
    );

    return (
      <div className="panel" style={{ justifyContent: 'center' }}>
        {esPro ? (
          guiaSinPlantilla
        ) : (
          <BloqueoPro
            titulo={`Palabras clave para tu CV de ${nombreRol(rol)}.`}
            detalle="Consulta qué términos piden las ofertas reales de este puesto."
            destino="/cv"
          >
            {guiaSinPlantilla}
          </BloqueoPro>
        )}
        <Toast texto={toast} />
      </div>
    );
  }
  const ofertaId = params.get('oferta');
  const oferta = ofertaId ? ofertaPorId(ofertaId) : null;

  const mejoras = MEJORAS_POR_ROL[rol] || MEJORAS_POR_ROL['desarrollador-backend-jr'];
  const mejorasMap = Object.fromEntries(mejoras.map((m) => [m.id, m]));

  const buscarMejora = (id) => mejorasMap[id];
  const estaAplicada = (id) => cvUI.aplicadas.includes(id);
  const estaConfirmada = (id) => cvUI.confirmadas.includes(id);
  const estaDescartada = (id) => cvUI.descartadas.includes(id);

  const aplicarMejora = (id) => {
    const mej = buscarMejora(id);
    if (!mej) return;
    // B1: una mejora con `confirmar` solo se aplica si está confirmada.
    if (mej.confirmar && !estaConfirmada(id)) {
      avisar(`Primero confirma que usaste ${mej.confirmar} en ese proyecto.`);
      return;
    }
    if (!estaAplicada(id)) {
      setCvUI({
        aplicadas: [...cvUI.aplicadas, id],
        descartadas: cvUI.descartadas.filter((x) => x !== id),
        seleccionada: null,
      });
      marcarPaso('adaptar');
    }
  };

  const deshacerMejora = (id) => {
    setCvUI({
      aplicadas: cvUI.aplicadas.filter((x) => x !== id),
    });
  };

  const alternarConfirmada = (id) => {
    const yaConfirmada = estaConfirmada(id);
    const nuevasConfirmadas = yaConfirmada
      ? cvUI.confirmadas.filter((x) => x !== id)
      : [...cvUI.confirmadas, id];
    // Desconfirmar también desaplica para no dejar experiencia sin confirmar (B1).
    const nuevasAplicadas = yaConfirmada
      ? cvUI.aplicadas.filter((x) => x !== id)
      : cvUI.aplicadas;
    setCvUI({ confirmadas: nuevasConfirmadas, aplicadas: nuevasAplicadas });
  };

  const descartarMejora = (id) => {
    setCvUI({
      descartadas: Array.from(new Set([...cvUI.descartadas, id])),
      aplicadas: cvUI.aplicadas.filter((x) => x !== id),
      seleccionada: cvUI.seleccionada === id ? null : cvUI.seleccionada,
    });
  };

  const restaurarDescartadas = () => {
    setCvUI({ descartadas: [] });
  };

  // Listas del panel
  const listasParaAplicar = mejoras.filter(
    (m) => !m.confirmar && !estaAplicada(m.id) && !estaDescartada(m.id),
  );
  const porConfirmar = mejoras.filter(
    (m) => Boolean(m.confirmar) && !estaAplicada(m.id) && !estaDescartada(m.id),
  );
  const aplicadasLista = mejoras.filter((m) => estaAplicada(m.id));
  const descartadasLista = mejoras.filter((m) => estaDescartada(m.id));

  const aplicarListas = () => {
    if (!listasParaAplicar.length) return;
    setCvUI({
      aplicadas: Array.from(new Set([...cvUI.aplicadas, ...listasParaAplicar.map((m) => m.id)])),
      seleccionada: null,
    });
    marcarPaso('adaptar');
  };

  const sumaPesos = aplicadasLista.reduce((a, m) => a + (m.peso ?? 1), 0);
  const actual = KW_BASE + sumaPesos;

  const quitarOfertaParam = () => {
    const next = new URLSearchParams(params);
    next.delete('oferta');
    setParams(next, { replace: true });
  };

  const copiarTexto = async () => {
    const lines = [
      CV_FRANK_RAW.nombre,
      CV_FRANK_RAW.contacto,
      '',
      'EDUCACIÓN',
      CV_FRANK_RAW.educacion.institucion,
      CV_FRANK_RAW.educacion.periodo,
      estaAplicada('m-edu') && buscarMejora('m-edu')
        ? buscarMejora('m-edu').despues
        : CV_FRANK_RAW.educacion.carrera,
      '',
      'PERFIL',
      estaAplicada('m-perfil') && buscarMejora('m-perfil')
        ? buscarMejora('m-perfil').despues
        : CV_FRANK_RAW.perfil,
      '',
      'EXPERIENCIA TÉCNICA Y PROYECTOS',
      ...CV_FRANK_RAW.proyectos.flatMap((p) => [
        `${p.titulo} (${p.fecha})`,
        ...p.bullets.map((b) => {
          const m = mejoras.find((x) => x.targetId === b.id);
          const t = m && estaAplicada(m.id) ? m.despues : b.texto;
          return `• ${t}`;
        }),
        '',
      ]),
      'HABILIDADES TÉCNICAS',
      estaAplicada('m-hab') && buscarMejora('m-hab')
        ? buscarMejora('m-hab').despues
        : CV_FRANK_RAW.habilidades.map((h) => `${h.cat}: ${h.items.join(', ')}`).join('\n'),
      '',
      'LOGROS Y ACTIVIDADES',
      ...CV_FRANK_RAW.logros.map((l) => `• ${l.tipo}: ${l.texto}`),
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiado(true);
      clearTimeout(tCopiado.current);
      tCopiado.current = setTimeout(() => setCopiado(false), 2500);
      avisar('Texto del CV copiado al portapapeles.');
    } catch {
      avisar('No se pudo copiar al portapapeles.');
    }
  };

  // Seleccionar una mejora desde la hoja abre la pestaña correspondiente en el panel
  const seleccionarDesdeHoja = (mejoraId, aplicada, necesitaConfirmar) => {
    const yaSel = cvUI.seleccionada === mejoraId;
    setCvUI({ seleccionada: yaSel ? null : mejoraId });
    if (!yaSel) {
      if (aplicada) setTabPanel('aplicadas');
      else if (necesitaConfirmar) setTabPanel('confirmar');
      else setTabPanel('pendientes');
    }
  };

  // En el documento solo se resalta y selecciona: las tarjetas viven en el panel lateral.
  const renderBloqueMejorable = (mejoraId, textoOriginal, esParrafo = false) => {
    if (cvUI.vista === 'original') {
      return <span>{textoOriginal}</span>;
    }

    const mejora = buscarMejora(mejoraId);
    if (!mejora || estaDescartada(mejoraId)) {
      return <span>{textoOriginal}</span>;
    }

    const aplicada = estaAplicada(mejoraId);
    const necesitaConfirmar = Boolean(mejora.confirmar);
    const seleccionada = cvUI.seleccionada === mejoraId;
    const claseHighlight = aplicada
      ? 'cv-verde'
      : necesitaConfirmar
        ? 'cv-coral'
        : 'cv-lila';

    return (
      <div
        role="button"
        tabIndex={0}
        className={`${
          esParrafo
            ? `cv-bloque-interactivo ${claseHighlight}`
            : `cv-linea-interactiva ${claseHighlight}`
        }${seleccionada ? ' cv-seleccionada' : ''}`}
        onClick={() => seleccionarDesdeHoja(mejoraId, aplicada, necesitaConfirmar)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            seleccionarDesdeHoja(mejoraId, aplicada, necesitaConfirmar);
          }
        }}
        title="Toca para revisar esta mejora en el panel"
      >
        {aplicada ? (
          <TextoConBadges texto={mejora.despues} keywords={mejora.kw} />
        ) : (
          <span>{textoOriginal}</span>
        )}
      </div>
    );
  };

  const renderTarjetaPanel = (m, esConfirmacion = false) => {
    const seleccionada = cvUI.seleccionada === m.id;
    const confirmada = estaConfirmada(m.id);

    return (
      <div
        key={m.id}
        style={{
          borderRadius: 18,
          background: 'var(--bg-surface)',
          border: seleccionada ? '2px solid var(--accent)' : '1px solid var(--linea)',
          boxShadow: seleccionada ? 'var(--sombra-panel)' : 'none',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <button
          type="button"
          onClick={() => setCvUI({ seleccionada: seleccionada ? null : m.id })}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            width: '100%',
            background: 'none',
            border: 0,
            padding: 0,
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <div className="fila" style={{ gap: 8, alignItems: 'center' }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: esConfirmacion ? 'var(--alerta-fg)' : 'var(--accent)',
              }}
            >
              {m.seccion}
            </span>
            {esConfirmacion && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: 'var(--radio-full)',
                  background: 'var(--alerta-bg)',
                  color: 'var(--alerta-fg)',
                }}
              >
                Confirmar antes
              </span>
            )}
          </div>
          <span style={{ fontSize: 13.5, lineHeight: 1.45, color: 'var(--text-primary)' }}>
            {seleccionada ? m.despues : recortar(m.despues, 110)}
          </span>
        </button>

        {seleccionada && (
          <div className="pila animate-fade" style={{ gap: 10 }}>
            <span
              style={{
                fontSize: 12.5,
                lineHeight: 1.45,
                color: 'var(--text-secondary)',
                textDecoration: 'line-through',
              }}
            >
              {m.antes}
            </span>

            <span style={{ fontSize: 12.5, lineHeight: 1.45, color: 'var(--text-secondary)' }}>
              {m.razon}
            </span>

            {esConfirmacion && (
              <>
                <div
                  style={{
                    background: 'var(--alerta-bg)',
                    color: 'var(--alerta-fg)',
                    borderRadius: 12,
                    padding: '10px 12px',
                    fontSize: 12.5,
                    lineHeight: 1.45,
                    fontWeight: 500,
                  }}
                >
                  {m.alertaConfirmar
                    || `Confirma que sea cierto antes de usarlo: tu CV menciona ${m.confirmar}, pero no dónde lo usaste.`}
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    fontSize: 12.5,
                    lineHeight: 1.4,
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={confirmada}
                    onChange={() => alternarConfirmada(m.id)}
                    style={{ marginTop: 2, accentColor: 'var(--accent)', cursor: 'pointer' }}
                  />
                  <span>
                    Confirmo que usé {m.confirmar} en ese proyecto y puedo explicarlo en una entrevista.
                  </span>
                </label>
              </>
            )}

            <div className="fila" style={{ gap: 12, alignItems: 'center', paddingTop: 2 }}>
              <button
                type="button"
                disabled={esConfirmacion && !confirmada}
                onClick={() => aplicarMejora(m.id)}
                style={{
                  padding: '8px 16px',
                  borderRadius: 'var(--radio-full)',
                  border: 0,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: esConfirmacion && !confirmada ? 'not-allowed' : 'pointer',
                  background:
                    esConfirmacion && !confirmada ? 'var(--accent-apagado)' : 'var(--accent)',
                  color:
                    esConfirmacion && !confirmada ? 'var(--accent-apagado-fg)' : 'var(--accent-fg)',
                }}
              >
                Aplicar
              </button>
              <button
                type="button"
                onClick={() => descartarMejora(m.id)}
                style={{
                  background: 'none',
                  border: 0,
                  padding: 0,
                  fontSize: 13,
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                No aplica a mí
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const contenido = (
    <div className="cv-cuerpo">
      {/* ── Documento + panel lateral con scroll independiente ── */}
      <div className="cv-split">
        {/* Hoja de CV A4 */}
        <div className="cv-split__hoja">
          <div
            className="cv-hoja"
            style={{
              minWidth: 0,
              padding: 'clamp(24px, 4vw, 44px)',
              borderRadius: 20,
              boxShadow: 'var(--sombra-panel)',
            }}
          >
          {/* El documento es el CV parseado, no la identidad de la sesión: mezclarlos
              ponía el nombre de la sesión sobre el contacto de Frank (B2 del handoff).
              Mientras no haya parseo real de PDF, el CV de la demo es siempre el de Frank. */}
          <div className="cv-hoja-header">
            <h1 className="cv-hoja-nombre">{CV_FRANK_RAW.nombre}</h1>
            <div className="cv-hoja-contacto">{CV_FRANK_RAW.contacto}</div>
          </div>

          {/* EDUCACIÓN */}
          <div className="cv-seccion">
            <div className="cv-seccion-titulo">EDUCACIÓN</div>
            <div className="pila" style={{ gap: 2 }}>
              <strong style={{ fontSize: 14 }}>{CV_FRANK_RAW.educacion.institucion}</strong>
              <span style={{ fontSize: 12.5, fontStyle: 'italic' }}>
                {CV_FRANK_RAW.educacion.periodo}
              </span>
              <div style={{ marginTop: 2 }}>
                {renderBloqueMejorable('m-edu', CV_FRANK_RAW.educacion.carrera)}
              </div>
            </div>
          </div>

          {/* PERFIL */}
          <div className="cv-seccion">
            <div className="cv-seccion-titulo">PERFIL</div>
            {renderBloqueMejorable('m-perfil', CV_FRANK_RAW.perfil, true)}
          </div>

          {/* EXPERIENCIA TÉCNICA Y PROYECTOS */}
          <div className="cv-seccion">
            <div className="cv-seccion-titulo">EXPERIENCIA TÉCNICA Y PROYECTOS</div>
            <div className="pila" style={{ gap: 16 }}>
              <div className="pila" style={{ gap: 6 }}>
                <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 13.5 }}>Sistema web de gestión de cadena de suministros</strong>
                  <span style={{ fontSize: 12, fontStyle: 'italic' }}>Agos 2025</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', fontSize: 13.5, lineHeight: 1.55 }}>
                  <li>
                    {renderBloqueMejorable(
                      'm-sum-1',
                      'Diseñé y desarrollé una aplicación web completa para optimizar el control de inventarios, modelando procesos de abastecimiento, almacenamiento y distribución.',
                    )}
                  </li>
                  <li style={{ marginTop: 6 }}>
                    {renderBloqueMejorable(
                      'm-sum-2',
                      'Backend: Implementé una API REST con Spring Boot, aplicando arquitectura por capas. Frontend: Desarrollé la interfaz de usuario modular y reactiva con Angular (TypeScript), consumiendo la API.',
                    )}
                  </li>
                  <li style={{ marginTop: 6 }}>
                    {renderBloqueMejorable(
                      'm-sum-3',
                      'Base de datos: Modelé e implementé el esquema relacional en MySQL, definiendo entidades, relaciones y flujos de información críticos.',
                    )}
                  </li>
                </ul>
              </div>

              <div className="pila" style={{ gap: 6 }}>
                <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 13.5 }}>
                    Sistema de procesamiento de voz en una arquitectura Cliente-Servidor para un sistema de control domótico
                  </strong>
                  <span style={{ fontSize: 12, fontStyle: 'italic' }}>Agos 2025</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', fontSize: 13.5, lineHeight: 1.55 }}>
                  <li>
                    {renderBloqueMejorable(
                      'm-dom-1',
                      'Diseñé un sistema domótico basado en una arquitectura cliente–servidor para el control de dispositivos mediante comandos de voz.',
                    )}
                  </li>
                  <li style={{ marginTop: 4 }}>
                    {renderBloqueMejorable(
                      'm-dom-2',
                      'Desplegué en la web una interfaz amigable utilizando Ngrok para la ejecución de comandos usando HTML, CSS y JavaScript.',
                    )}
                  </li>
                  <li style={{ marginTop: 4 }}>
                    {renderBloqueMejorable(
                      'm-dom-3',
                      'Implementé en la parte del Backend con Python el API Cloud Speech-to-text de Google para el procesamiento de los comandos de voz.',
                    )}
                  </li>
                </ul>
              </div>

              <div className="pila" style={{ gap: 6 }}>
                <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <strong style={{ fontSize: 13.5 }}>Configuración de servidor web de auto hosting en Debian 13 (Linux)</strong>
                  <span style={{ fontSize: 12, fontStyle: 'italic' }}>Mar 2025</span>
                </div>
                <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', fontSize: 13.5, lineHeight: 1.55 }}>
                  <li>
                    {renderBloqueMejorable(
                      'm-deb-1',
                      'Diseñé la arquitectura del servidor con el objetivo de desplegar aplicaciones de proyectos web personales.',
                    )}
                  </li>
                  <li style={{ marginTop: 4 }}>
                    {renderBloqueMejorable(
                      'm-deb-2',
                      'Configuré dos máquinas virtuales para albergar las aplicaciones y la base de datos de manera independiente.',
                    )}
                  </li>
                  <li style={{ marginTop: 4 }}>
                    {renderBloqueMejorable(
                      'm-deb-3',
                      'Configuré Apache (HTTP Server) como servidor para alojar las aplicaciones web.',
                    )}
                  </li>
                </ul>
              </div>
            </div>
          </div>

          {/* HABILIDADES TÉCNICAS */}
          <div className="cv-seccion">
            <div className="cv-seccion-titulo">HABILIDADES TÉCNICAS</div>
            <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: 'pre-line' }}>
              {renderBloqueMejorable(
                'm-hab',
                '• Lenguajes: Java, TypeScript/JavaScript, Python, SQL, C/C++ (Arduino)\n• Frameworks: Spring Boot, FastAPI, Angular, Hibernate, Bootstrap\n• Bases de Datos & Herramientas: PostgreSQL, MySQL, Git, Docker (conceptos), Arduino IDE\n• Metodologías: Desarrollo API REST, Modelado ER, Scrum, Dmbook.',
                true,
              )}
            </div>
          </div>

          {/* LOGROS Y ACTIVIDADES */}
          <div className="cv-seccion" style={{ marginBottom: 0 }}>
            <div className="cv-seccion-titulo">LOGROS Y ACTIVIDADES</div>
            <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', fontSize: 13, lineHeight: 1.6 }}>
              <li>
                {renderBloqueMejorable(
                  'm-logro-ieee',
                  'Extracurricular: Director de Proyectos e Investigación del IEEE Computer Society USIL.',
                )}
              </li>
              <li>Miembro activo del Grupo de Investigación de Ciencias de la Computación USIL (GICC).</li>
              <li>
                Participación: “Training Camp UPC 2025”: Campamento de programación competitiva, 4to lugar.
              </li>
              <li>
                {renderBloqueMejorable(
                  'm-logro-oracle',
                  'Cursos complementarios: “Database for Developers: Foundations”, “Database for Developers: Next Level” (Oracle Dev Gym, 2025).',
                )}
              </li>
              <li>Idiomas: Español (Nativo), Inglés (Intermedio B1 – en formación activa).</li>
            </ul>
          </div>
          </div>
        </div>

        {/* ── Panel lateral de sugerencias (cabecera + pestañas fijas, lista scrolleable) ── */}
        <aside className="cv-panel-sugerencias cv-split__panel">
          <div className="cv-panel-cabecera">
            {/* Progreso compacto de palabras clave */}
            <div className="pila" style={{ gap: 8 }}>
              <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Palabras clave de avisos
                </span>
                <div className="fila" style={{ gap: 6, alignItems: 'baseline' }}>
                  {sumaPesos > 0 && (
                    <span
                      style={{
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: 'var(--text-secondary)',
                        textDecoration: 'line-through',
                      }}
                    >
                      {KW_BASE}%
                    </span>
                  )}
                  <strong
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: 22,
                      fontWeight: 800,
                      lineHeight: 1,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {actual}%
                  </strong>
                  {sumaPesos > 0 && (
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '2px 7px',
                        borderRadius: 'var(--radio-full)',
                        background: 'var(--match-ok-bg)',
                        color: 'var(--resalte-fg)',
                      }}
                    >
                      +{sumaPesos} pts
                    </span>
                  )}
                </div>
              </div>

              <div
                style={{
                  height: 6,
                  borderRadius: 'var(--radio-full)',
                  background: 'var(--bg-elevated)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, actual)}%`,
                    borderRadius: 'var(--radio-full)',
                    background: sumaPesos > 0 ? 'var(--dato-4)' : 'var(--accent)',
                    transition: 'width 0.4s var(--ease-out)',
                  }}
                />
              </div>
            </div>

            {/* Pestañas fijas */}
            <div className="cv-panel-tabs" role="tablist" aria-label="Categorías de sugerencias">
              <button
                type="button"
                role="tab"
                aria-selected={tabPanel === 'pendientes'}
                className={`cv-panel-tab${tabPanel === 'pendientes' ? ' cv-panel-tab--activo' : ''}`}
                onClick={() => setTabPanel('pendientes')}
              >
                <span>Sugerencias</span>
                <span style={{ fontSize: 11.5, opacity: 0.8 }}>({listasParaAplicar.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tabPanel === 'confirmar'}
                className={`cv-panel-tab${tabPanel === 'confirmar' ? ' cv-panel-tab--activo' : ''}`}
                onClick={() => setTabPanel('confirmar')}
              >
                <span>Confirmar</span>
                {porConfirmar.length > 0 ? (
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      padding: '1px 6px',
                      borderRadius: 'var(--radio-full)',
                      background: 'var(--alerta-bg)',
                      color: 'var(--alerta-fg)',
                    }}
                  >
                    {porConfirmar.length}
                  </span>
                ) : (
                  <span style={{ fontSize: 11.5, opacity: 0.8 }}>(0)</span>
                )}
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={tabPanel === 'aplicadas'}
                className={`cv-panel-tab${tabPanel === 'aplicadas' ? ' cv-panel-tab--activo' : ''}`}
                onClick={() => setTabPanel('aplicadas')}
              >
                <span>Aplicadas</span>
                <span style={{ fontSize: 11.5, opacity: 0.8 }}>({aplicadasLista.length})</span>
              </button>
            </div>
          </div>

          <div className="cv-panel-lista">
            {tabPanel === 'pendientes' && (
              <>
                {listasParaAplicar.length > 0 ? (
                  <>
                    <div
                      className="fila"
                      style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8, paddingBottom: 2 }}
                    >
                      <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                        Toca una tarjeta para ver el cambio
                      </span>
                      <button
                        type="button"
                        className="btn btn--acento"
                        style={{ padding: '7px 14px', fontSize: 12.5 }}
                        onClick={aplicarListas}
                      >
                        Aplicar las {listasParaAplicar.length}
                      </button>
                    </div>
                    {listasParaAplicar.map((m) => renderTarjetaPanel(m, false))}
                  </>
                ) : (
                  <div
                    className="pila"
                    style={{
                      gap: 10,
                      alignItems: 'center',
                      textAlign: 'center',
                      padding: '28px 16px',
                    }}
                  >
                    <Lumi pose="celebra" alto={44} />
                    <strong style={{ fontSize: 14 }}>No quedan sugerencias pendientes</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {porConfirmar.length > 0
                        ? `Revisa la pestaña «Confirmar» (${porConfirmar.length}) o descarga tu CV.`
                        : 'Ya puedes copiar el texto o descargar el PDF.'}
                    </span>
                  </div>
                )}

                {descartadasLista.length > 0 && (
                  <button
                    type="button"
                    onClick={restaurarDescartadas}
                    style={{
                      alignSelf: 'flex-start',
                      background: 'none',
                      border: 0,
                      padding: '4px 0',
                      fontSize: 12.5,
                      fontWeight: 700,
                      color: 'var(--accent)',
                      cursor: 'pointer',
                    }}
                  >
                    Restaurar {descartadasLista.length}{' '}
                    {descartadasLista.length === 1 ? 'descartada' : 'descartadas'}
                  </button>
                )}
              </>
            )}

            {tabPanel === 'confirmar' && (
              <>
                {porConfirmar.length > 0 ? (
                  <>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      Estas mejoras solo se aplican si confirmas que corresponden a tu experiencia real.
                    </span>
                    {porConfirmar.map((m) => renderTarjetaPanel(m, true))}
                  </>
                ) : (
                  <div
                    className="pila"
                    style={{
                      gap: 8,
                      alignItems: 'center',
                      textAlign: 'center',
                      padding: '28px 16px',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>Nada pendiente por confirmar</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      Todas las verificaciones de experiencia están al día.
                    </span>
                  </div>
                )}
              </>
            )}

            {tabPanel === 'aplicadas' && (
              <>
                {aplicadasLista.length > 0 ? (
                  aplicadasLista.map((m) => (
                    <div
                      key={m.id}
                      className="fila"
                      style={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 14px',
                        borderRadius: 14,
                        background: 'var(--match-ok-bg)',
                        color: 'var(--text-primary)',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      <span>✓ {m.seccion}</span>
                      <button
                        type="button"
                        onClick={() => deshacerMejora(m.id)}
                        style={{
                          background: 'none',
                          border: 0,
                          padding: 0,
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: 'var(--accent)',
                          cursor: 'pointer',
                        }}
                      >
                        Deshacer
                      </button>
                    </div>
                  ))
                ) : (
                  <div
                    className="pila"
                    style={{
                      gap: 8,
                      alignItems: 'center',
                      textAlign: 'center',
                      padding: '28px 16px',
                    }}
                  >
                    <strong style={{ fontSize: 14 }}>Aún no has aplicado mejoras</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      Aplica sugerencias desde la pestaña «Sugerencias» para verlas aquí.
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      <Toast texto={toast} />
    </div>
  );

  return (
    <div className={esPro ? 'panel panel--cv' : 'panel'}>
      {/* Barra de controles del editor (vista, oferta contextual y exportación) */}
      {(esPro || oferta) && (
        <div className="cv-topbar">
          <div className="fila" style={{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {esPro && (
              <div className="cv-selector-vistas">
                <button
                  type="button"
                  aria-pressed={cvUI.vista === 'mejoras'}
                  className={`cv-btn-vista${cvUI.vista === 'mejoras' ? ' cv-btn-vista--activo' : ''}`}
                  onClick={() => setCvUI({ vista: 'mejoras' })}
                >
                  Con mejoras
                </button>
                <button
                  type="button"
                  aria-pressed={cvUI.vista === 'original'}
                  className={`cv-btn-vista${cvUI.vista === 'original' ? ' cv-btn-vista--activo' : ''}`}
                  onClick={() => setCvUI({ vista: 'original', seleccionada: null })}
                >
                  Original
                </button>
              </div>
            )}
            {oferta && (
              <span
                className="fila"
                style={{
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 'var(--radio-full)',
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--linea)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <span>
                  Oferta: {oferta.puesto} ({oferta.empresa})
                </span>
                <button
                  type="button"
                  onClick={quitarOfertaParam}
                  aria-label="Quitar oferta de referencia"
                  style={{
                    background: 'none',
                    border: 0,
                    padding: 0,
                    color: 'var(--text-secondary)',
                    fontSize: 14,
                    lineHeight: 1,
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </span>
            )}
          </div>

          {esPro && (
            <div className="fila" style={{ gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--linea"
                style={{ padding: '7px 14px', fontSize: 13 }}
                onClick={copiarTexto}
              >
                {copiado ? '✓ Copiado' : 'Copiar texto'}
              </button>
              {/* Descargar PDF usa la impresión nativa con @media print de cv-documento.css. */}
              <button
                type="button"
                className="btn-noche"
                style={{ padding: '8px 16px', fontSize: 13 }}
                onClick={() => window.print()}
              >
                Descargar PDF
              </button>
            </div>
          )}
        </div>
      )}

      {esPro ? (
        contenido
      ) : (
        <BloqueoPro
          titulo="Adapta tu CV con las palabras de los avisos."
          detalle={`Sugerencias sección por sección según las ofertas de ${nombreRol(
            rol,
          )}, respetando siempre tu experiencia real.`}
          destino="/cv"
        >
          {contenido}
        </BloqueoPro>
      )}
    </div>
  );
}
