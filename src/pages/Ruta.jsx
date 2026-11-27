// Ruta de aprendizaje · roadmap con tronco dinámico del motor (`rutaDe`),
// ramas derivadas de `calc` + `candidatos`, y drawer lateral accesible.
// IMPORTANTE (§1 de 06-ruta.md): el tronco nunca se hardcodea; `EXCLUYENTES`
// filtra Node.js cuando el estudiante ya sabe Java, así que con el CV de Frank
// el tronco tiene 2 pasos reales (Docker y Cloud), no 3.

import { Fragment, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  PERFILES, PORQUE, ROLES_MOTOR, SIGUIENTE_NIVEL, nombreRol,
} from '../data/mercado.js';
import { GUIAS_ROL_TRANSICION, GUIAS_SIGUIENTE_NIVEL, GUIAS_SKILL } from '../data/guias_ruta.js';
import { SKILLS_DETECTADAS } from '../data/cv_frank.js';
import {
  calc, candidatos, enlaceDe, ofertasDe, ordenarOfertas, recursosDe, rutaDe, soles, totalDe,
} from '../lib/mercado.js';
import { coincideSkillCatalogo, esRolMotor, resumenCatalogo } from '../lib/catalogo_rol.js';
import { BloqueoPro, SinDiagnostico } from '../components/mercado.jsx';
import Toast from '../components/Toast.jsx';
import { useToast } from '../lib/useToast.js';
import { useMotor } from '../lib/motor.js';
import { useApp } from '../store.js';
import Lumi from '../mascota/Lumi.jsx';

function Tallo() {
  return (
    <div className="ruta-grid__tallo" aria-hidden="true">
      <div style={{ width: 2, height: 28, background: 'var(--accent)' }} />
    </div>
  );
}

function ConectorHorizontal({ lado }) {
  return (
    <div
      className={lado === 'izq' ? 'ruta-grid__con-i' : 'ruta-grid__con-d'}
      aria-hidden="true"
      style={{ borderTop: '2px dashed var(--borde-campo)', width: '100%' }}
    />
  );
}

function NodoRama({ rama, onAbrir }) {
  const distancia = rama.falta.length === 0
    ? 'Ya calzas con este rol'
    : `A ${rama.falta.length} ${rama.falta.length === 1 ? 'skill' : 'skills'}: ${rama.falta.join(', ')}`;

  return (
    <button
      type="button"
      onClick={(e) => onAbrir({ tipo: 'rama', id: rama.id }, e.currentTarget)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        width: '100%',
        textAlign: 'left',
        padding: '14px 16px',
        borderRadius: 16,
        background: 'var(--bg-surface)',
        border: '1.5px dashed var(--borde-campo)',
        color: 'var(--text-primary)',
        cursor: 'pointer',
        transition: 'transform var(--duration) var(--ease-out), border-color var(--duration) var(--ease-out)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-2px)';
        e.currentTarget.style.borderColor = 'var(--accent)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'none';
        e.currentTarget.style.borderColor = 'var(--borde-campo)';
      }}
    >
      <strong style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.25 }}>{rama.nombre}</strong>
      <span style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--accent)', lineHeight: 1.35 }}>
        {distancia}
      </span>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
        {rama.ofertas.toLocaleString('es-PE')} ofertas activas
      </span>
    </button>
  );
}

function NodoTronco({ paso, estado, onAbrir }) {
  const esHecha = estado === 'hecha';
  const esSiguiente = estado === 'siguiente';
  const esAprendiendo = estado === 'aprendiendo';
  const guia = GUIAS_SKILL[paso.skill];
  const temas = guia?.conceptos?.slice(0, 3) ?? [];

  const bg = esHecha
    ? 'var(--resalte)'
    : esSiguiente
      ? 'var(--accent)'
      : 'var(--bg-surface)';
  const fg = esHecha
    ? 'var(--resalte-fg)'
    : esSiguiente
      ? 'var(--accent-fg)'
      : 'var(--text-primary)';
  const subFg = esHecha
    ? 'var(--resalte-fg)'
    : esSiguiente
      ? 'var(--sobre-accent-tenue)'
      : 'var(--text-secondary)';
  const borde = esHecha
    ? '1px solid transparent'
    : esSiguiente
      ? '1px solid transparent'
      : esAprendiendo
        ? '2px solid var(--accent)'
        : '1px solid var(--borde-campo)';
  const sombra = esSiguiente
    ? '0 0 0 6px var(--bg-elevated), var(--sombra-cta)'
    : 'var(--sombra-sm)';

  return (
    <button
      type="button"
      onClick={(e) => onAbrir({ tipo: 'skill', k: paso.skill }, e.currentTarget)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        width: '100%',
        textAlign: 'left',
        padding: '16px 18px',
        borderRadius: 18,
        background: bg,
        color: fg,
        border: borde,
        boxShadow: sombra,
        cursor: 'pointer',
        transition: 'transform var(--duration) var(--ease-out)',
      }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
    >
      <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: 16, fontWeight: 700 }}>{paso.skill}</strong>
        {esHecha ? (
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '.04em',
              padding: '3px 9px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
            }}
          >
            LO TIENES
          </span>
        ) : esSiguiente ? (
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '.04em',
              padding: '3px 9px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--lima-fija)',
              color: 'var(--sobre-lima-fija)',
            }}
          >
            SIGUIENTE
          </span>
        ) : esAprendiendo ? (
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '.04em',
              padding: '3px 9px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-elevated)',
              color: 'var(--accent)',
            }}
          >
            APRENDIENDO
          </span>
        ) : (
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 9px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {paso.horas} H
          </span>
        )}
      </div>

      <span style={{ fontSize: 13, fontWeight: 600 }}>
        {esHecha
          ? 'Ya cuenta en tu diagnóstico'
          : `+${paso.gana.toLocaleString('es-PE')} ofertas (llegas a ${paso.pct}%)`}
      </span>

      <span style={{ fontSize: 13, color: subFg, lineHeight: 1.45 }}>
        {PORQUE[paso.skill]}
      </span>

      {temas.length > 0 && !esHecha && (
        <div className="fila" style={{ gap: 6, marginTop: 2 }}>
          {temas.map((t) => (
            <span
              key={t.titulo}
              style={{
                fontSize: 12,
                fontWeight: 600,
                padding: '2px 8px',
                borderRadius: 'var(--radio-full)',
                background: esSiguiente ? 'var(--bg-noche)' : 'var(--bg-elevated)',
                color: esSiguiente ? 'var(--blanco-fijo)' : 'var(--text-secondary)',
              }}
            >
              {t.titulo}
            </span>
          ))}
        </div>
      )}

      <span style={{ fontSize: 12, fontWeight: 700, color: esSiguiente ? 'var(--lima-fija)' : 'var(--accent)', marginTop: 2 }}>
        {esHecha ? 'Ver guía de repaso →' : 'Abrir guía de estudio y recursos →'}
      </span>

      {paso.par && !esHecha && (
        <span style={{ fontSize: 12, fontStyle: 'italic', color: subFg, lineHeight: 1.4 }}>
          Esta y la siguiente van juntas: por separado ninguna de las dos desbloquea nada.
        </span>
      )}
    </button>
  );
}

function RecursoItem({ r }) {
  const enlace = enlaceDe(r);
  return (
    <div
      className="fila"
      style={{
        gap: 12,
        padding: '12px 14px',
        alignItems: 'center',
        borderRadius: 14,
        background: 'var(--bg-page)',
        border: '1px solid var(--linea)',
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 700,
          padding: '5px 10px',
          borderRadius: 10,
          background: 'var(--bg-noche)',
          color: 'var(--blanco-fijo)',
          whiteSpace: 'nowrap',
          flex: 'none',
        }}
      >
        {r.tipo}
      </span>

      <div className="pila" style={{ gap: 2, flex: 1, minWidth: 160 }}>
        <strong style={{ fontSize: 13.5, fontWeight: 700, lineHeight: 1.35 }}>
          {r.titulo}
        </strong>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          {r.plataforma}, {r.horas} h{r.rating ? `, ★ ${r.rating}` : ''}
        </span>
      </div>

      <div className="fila" style={{ gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
        {r.rec && (
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-elevated)',
              color: 'var(--accent)',
            }}
          >
            Recomendado
          </span>
        )}
        <span
          style={{
            fontSize: 12.5,
            fontWeight: 700,
            whiteSpace: 'nowrap',
            padding: r.precio === 0 ? '3px 10px' : 0,
            borderRadius: 'var(--radio-full)',
            background: r.precio === 0 ? 'var(--resalte)' : 'transparent',
            color: r.precio === 0 ? 'var(--resalte-fg)' : 'var(--text-secondary)',
          }}
        >
          {r.precio === 0 ? 'Gratis' : `S/ ${r.precio}`}
        </span>
        {enlace && (
          <a
            href={enlace}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              whiteSpace: 'nowrap',
              color: 'var(--accent)',
            }}
          >
            Abrir ↗
            <span className="visualmente-oculto">
              : {r.titulo} en {r.plataforma}, se abre en otra pestaña
            </span>
          </a>
        )}
      </div>
    </div>
  );
}

export default function Ruta() {
  const ir = useNavigate();
  const [params] = useSearchParams();
  const { listo, rol, skills, ciudades, esPro, perfil } = useMotor();
  const guardarPerfilMotor = useApp((s) => s.guardarPerfilMotor);
  const cambiarRolBusqueda = useApp((s) => s.cambiarRolBusqueda);
  const aprendiendo = useApp((s) => s.aprendiendo);
  const alternarAprendiendo = useApp((s) => s.alternarAprendiendo);
  const setOfertasUI = useApp((s) => s.setOfertasUI);
  const marcarPaso = useApp((s) => s.marcarPaso);

  // Las skills con las que entró a la pantalla para el rol actual: marcar una como
  // aprendida la suma al perfil y deja el nodo en verde en vez de hacerlo desaparecer.
  // Si el usuario cambia de rol estando en /ruta, toma las skills frescas del nuevo rol.
  const [baseEstado] = useState(() => ({ rol, skills }));
  const base = baseEstado.rol === rol ? baseEstado.skills : skills;

  const skillParam = params.get('skill');
  const skillParamValida = Boolean(
    skillParam && (PORQUE[skillParam] || recursosDe(skillParam).length > 0),
  );
  const [panel, setPanel] = useState(() =>
    esPro && listo && skillParamValida ? { tipo: 'skill', k: skillParam } : null,
  );
  const [cerrandoPanel, setCerrandoPanel] = useState(false);

  const drawerRef = useRef(null);
  const openerRef = useRef(null);
  const cierreTimerRef = useRef(null);
  const { texto: toast, avisar } = useToast();

  useEffect(() => () => clearTimeout(cierreTimerRef.current), []);

  const abrirPanel = (nuevo, origen = null) => {
    if (!esPro) return;
    clearTimeout(cierreTimerRef.current);
    setCerrandoPanel(false);
    openerRef.current = origen;
    setPanel(nuevo);
    marcarPaso('ruta');
  };

  const cerrarPanel = () => {
    if (!panel || cerrandoPanel) return;
    const sinAnim = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (sinAnim) {
      setPanel(null);
      requestAnimationFrame(() => openerRef.current?.focus?.({ preventScroll: true }));
      return;
    }
    setCerrandoPanel(true);
    clearTimeout(cierreTimerRef.current);
    cierreTimerRef.current = setTimeout(() => {
      setPanel(null);
      setCerrandoPanel(false);
      requestAnimationFrame(() => openerRef.current?.focus?.({ preventScroll: true }));
    }, 280);
  };

  // Marcar paso si se abrió por deep link (?skill=Docker)
  useEffect(() => {
    if (panel) marcarPaso('ruta');
  }, [panel, marcarPaso]);

  // Foco, atrapado con Tab y Escape del drawer
  useEffect(() => {
    if (!panel || !esPro) return undefined;
    // preventScroll evita que el navegador desplace la página hacia la derecha
    // mientras el drawer entra con translate3d(100% -> 0).
    drawerRef.current?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const sinAnim = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (sinAnim) {
          setPanel(null);
          requestAnimationFrame(() => openerRef.current?.focus?.({ preventScroll: true }));
        } else {
          setCerrandoPanel(true);
          clearTimeout(cierreTimerRef.current);
          cierreTimerRef.current = setTimeout(() => {
            setPanel(null);
            setCerrandoPanel(false);
            requestAnimationFrame(() => openerRef.current?.focus?.({ preventScroll: true }));
          }, 280);
        }
        return;
      }
      if (e.key === 'Tab' && drawerRef.current) {
        const focusables = drawerRef.current.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === drawerRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, esPro]);

  if (!listo) return <SinDiagnostico eti="Ruta de aprendizaje" />;

  // Roles fuera de los 4 del motor (ej. Marketing, Finanzas): ruta educativa real desde catalogo.json
  if (!esRolMotor(rol)) {
    const resCat = resumenCatalogo(rol, skills, ciudades);
    const habs = resCat.datos?.habilidades ?? [];
    const alternarSkillCat = (k) => {
      const ya = coincideSkillCatalogo(k, skills);
      const nuevas = ya
        ? skills.filter((x) => !coincideSkillCatalogo(k, [x]))
        : Array.from(new Set([...skills, k]));
      guardarPerfilMotor({ skills: nuevas });
      avisar(ya ? `Quitaste ${k} de tu perfil.` : `Agregaste ${k} a tu perfil.`);
    };

    const vistaCatalogo = (
      <div className="pila" style={{ gap: 20 }}>
        <div
          className="pila"
          style={{
            gap: 10,
            padding: 20,
            borderRadius: 20,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-sm)',
          }}
        >
          <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <strong style={{ fontSize: 16 }}>
              Cobertura de habilidades clave para {nombreRol(rol)}
            </strong>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800, color: 'var(--accent)' }}>
              {resCat.pct}%
            </span>
          </div>
          <div className="barra" style={{ height: 8 }}>
            <span style={{ width: `${resCat.pct}%` }} />
          </div>
          <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
            Cubres {resCat.tiene.length} de {habs.length} habilidades más pedidas en{' '}
            {resCat.totalOfertas.toLocaleString('es-PE')} ofertas activas ({ciudades.join(' y ')}). Toca
            cualquier habilidad para marcarla como aprendida.
          </span>
        </div>

        <div className="pila" style={{ gap: 10 }}>
          <strong style={{ fontSize: 15 }}>Habilidades demandadas por el mercado</strong>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 12,
            }}
          >
            {habs.map((h) => {
              const tiene = coincideSkillCatalogo(h.k, skills);
              return (
                <button
                  key={h.k}
                  type="button"
                  aria-pressed={tiene}
                  onClick={() => alternarSkillCat(h.k)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    textAlign: 'left',
                    padding: '14px 16px',
                    borderRadius: 16,
                    cursor: 'pointer',
                    background: tiene ? 'var(--match-ok-bg)' : 'var(--bg-surface)',
                    border: tiene ? '1.5px solid var(--dato-4)' : '1px solid var(--linea)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{h.k}</strong>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 'var(--radio-full)',
                        background: tiene ? 'var(--resalte)' : 'var(--bg-elevated)',
                        color: tiene ? 'var(--resalte-fg)' : 'var(--accent)',
                      }}
                    >
                      {tiene ? '✓ Lo tienes' : `${h.pct}% avisos`}
                    </span>
                  </div>
                  <div className="barra" style={{ height: 5 }}>
                    <span style={{ width: `${h.pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {resCat.cursos.length > 0 && (
          <div className="pila" style={{ gap: 10 }}>
            <strong style={{ fontSize: 15 }}>Cursos recomendados del catálogo</strong>
            <div className="pila" style={{ gap: 8 }}>
              {resCat.cursos.map((c) => (
                <div
                  key={c.id}
                  className="fila"
                  style={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 16px',
                    borderRadius: 14,
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--linea)',
                  }}
                >
                  <div className="pila" style={{ gap: 2 }}>
                    <strong style={{ fontSize: 14 }}>{c.nombre}</strong>
                    <span style={{ fontSize: 12.5, color: 'var(--text-secondary)' }}>
                      {c.proveedor}{c.horas ? ` (${c.horas} h)` : ''}
                    </span>
                  </div>
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: 'var(--radio-full)',
                      background: 'var(--bg-elevated)',
                      color: 'var(--accent)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {c.gratis ? 'Gratis' : (c.costo || 'De pago')}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="fila" style={{ gap: 10 }}>
          <button
            type="button"
            className="btn btn--acento"
            onClick={() => ir(`/chat?q=${encodeURIComponent(`¿Qué cursos y plan de estudio me recomiendas para ${nombreRol(rol)}?`)}`)}
          >
            Pedir plan de estudio a Lumi
          </button>
          <Link to="/diagnostico?nuevo=1" className="btn btn--linea">
            Cambiar de objetivo
          </Link>
        </div>
      </div>
    );

    return (
      <div className="panel" style={{ paddingTop: 20, gap: 18 }}>
        {esPro ? (
          vistaCatalogo
        ) : (
          <BloqueoPro
            titulo={`Tu plan de habilidades para ${nombreRol(rol)} está listo.`}
            detalle="Habilidades más pedidas por el mercado y cursos recomendados para cerrar brechas."
            destino="/ruta"
          >
            {vistaCatalogo}
          </BloqueoPro>
        )}
        <Toast texto={toast} />
      </div>
    );
  }

  const horasSemana = perfil?.tiempoSemanal ?? 6;
  const tronco = rutaDe(rol, base, ciudades, horasSemana); // 0 a 3 pasos
  const pctHoy = calc(rol, skills, ciudades).pct;
  const pctBase = calc(rol, base, ciudades).pct;
  const pctFinal = tronco.length ? tronco[tronco.length - 1].pct : pctHoy;

  // Skills de la base del rol (más frecuentes en PERFILES[rol])
  const freq = new Map();
  for (const p of PERFILES[rol] ?? []) {
    for (const s of p.s) freq.set(s, (freq.get(s) ?? 0) + p.n);
  }
  const coreOrdenadas = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
  const baseTienes = coreOrdenadas.filter((k) => skills.includes(k));
  const baseChips = baseTienes.length > 0 ? baseTienes : coreOrdenadas.slice(0, 4);

  // Ramas laterales derivadas del motor (más cerca primero)
  const ramas = ROLES_MOTOR
    .filter((r) => r !== rol)
    .map((r) => {
      const falta = candidatos(r, skills);
      const cR = calc(r, skills, ciudades);
      return {
        id: r,
        nombre: nombreRol(r),
        falta,
        ofertas: totalDe(r, ciudades),
        pct: cR.pct,
        sueldo: cR.sueldo,
        tiene: (PERFILES[r] ?? [])
          .flatMap((p) => p.s)
          .filter((k, i, a) => skills.includes(k) && a.indexOf(k) === i),
      };
    })
    .sort((a, b) => a.falta.length - b.falta.length)
    .slice(0, 3);

  const siguienteNivel = SIGUIENTE_NIVEL[rol] ?? null;

  const primerPendienteIdx = tronco.findIndex((p) => !skills.includes(p.skill));

  const marcarSabida = (k, si) => {
    const nuevas = si
      ? Array.from(new Set([...skills, k]))
      : skills.filter((x) => x !== k);
    guardarPerfilMotor({ skills: nuevas });
    if (si) {
      const nuevoPct = calc(rol, nuevas, ciudades).pct;
      avisar(`Ahora calzas con el ${nuevoPct}% de las ofertas.`);
    }
  };

  // Renderizado del contenido del drawer lateral
  const renderDrawerContenido = () => {
    if (!panel) return null;

    if (panel.tipo === 'skill') {
      const k = panel.k;
      const yaTiene = skills.includes(k);
      const pasoIdx = tronco.findIndex((p) => p.skill === k);
      const paso = pasoIdx >= 0 ? tronco[pasoIdx] : null;
      const pctAnterior = pasoIdx > 0 ? tronco[pasoIdx - 1].pct : pctBase;
      const estaAprendiendo = aprendiendo.includes(k);
      const recursos = [...recursosDe(k)].sort((a, b) => a.precio - b.precio);
      const guia = GUIAS_SKILL[k];

      if (yaTiene) {
        const avisosRol = ofertasDe(rol);
        const apariciones = avisosRol.filter((o) => o.req.some((r) => r.k === k)).length;
        const vieneDelCV = SKILLS_DETECTADAS.some((d) => d.k === k);
        const marcadaAqui = !base.includes(k);

        return (
          <div className="pila" style={{ gap: 18 }}>
            <div className="fila" style={{ gap: 12, alignItems: 'center', paddingRight: 36 }}>
              <Lumi pose="celebra" alto={52} />
              <div className="pila" style={{ gap: 4 }}>
                <span className="eti" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                  Habilidad en tu perfil
                </span>
                <h2
                  id="ruta-drawer-titulo"
                  style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, margin: 0 }}
                >
                  {k}
                </h2>
              </div>
            </div>

            {marcadaAqui && (
              <div
                className="pila"
                style={{
                  gap: 8,
                  padding: 16,
                  borderRadius: 16,
                  background: 'var(--match-ok-bg)',
                  color: 'var(--text-primary)',
                }}
              >
                <strong style={{ fontSize: 14.5 }}>
                  Ahora calzas con el {pctHoy}% de las ofertas.
                </strong>
                <Link to="/ofertas" style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--accent)' }}>
                  Ver mis ofertas →
                </Link>
              </div>
            )}

            {(guia?.queEs || PORQUE[k]) && (
              <div className="pila" style={{ gap: 6 }}>
                <strong style={{ fontSize: 14 }}>Cómo se evalúa en el trabajo</strong>
                <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
                  {guia?.queEs || PORQUE[k]}
                </p>
              </div>
            )}

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 14,
                background: 'var(--bg-elevated)',
                fontSize: 13.5,
                fontWeight: 600,
              }}
            >
              Aparece en {apariciones} de los {avisosRol.length} avisos de {nombreRol(rol)}
            </div>

            {guia?.conceptos?.length > 0 && (
              <div className="pila" style={{ gap: 8 }}>
                <strong style={{ fontSize: 14 }}>Temas clave para repasar antes de entrevistas</strong>
                <div className="pila" style={{ gap: 8 }}>
                  {guia.conceptos.map((c) => (
                    <div
                      key={c.titulo}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 12,
                        background: 'var(--bg-page)',
                        border: '1px solid var(--linea)',
                      }}
                    >
                      <strong style={{ fontSize: 13, display: 'block', marginBottom: 2 }}>{c.titulo}</strong>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                        {c.desc}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {guia?.preguntaEntrevista && (
              <div
                className="pila"
                style={{
                  gap: 6,
                  padding: 14,
                  borderRadius: 14,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--linea)',
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
                  Autoevaluación de entrevista técnica
                </span>
                <span style={{ fontSize: 13.5, lineHeight: 1.45, color: 'var(--text-primary)' }}>
                  {guia.preguntaEntrevista}
                </span>
              </div>
            )}

            <div className="pila" style={{ gap: 10 }}>
              {vieneDelCV && (
                <button
                  type="button"
                  className="btn btn--linea"
                  onClick={() => ir(`/diagnostico?fuente=${encodeURIComponent(k)}`)}
                >
                  Ver dónde lo vi en mi CV
                </button>
              )}
              {marcadaAqui && (
                <button
                  type="button"
                  className="btn btn--linea"
                  onClick={() => marcarSabida(k, false)}
                >
                  Ya no lo sé (deshacer)
                </button>
              )}
            </div>
          </div>
        );
      }

      // Skill pendiente: guía educativa completa
      const desbloquea = ordenarOfertas(rol, skills).filter(
        (m) => m.faltan.length === 1 && m.faltan[0] === k,
      );

      return (
        <div className="pila" style={{ gap: 20 }}>
          <div className="fila" style={{ gap: 12, alignItems: 'center', paddingRight: 36 }}>
            <Lumi pose="piensa" alto={52} />
            <div className="pila" style={{ gap: 6 }}>
              <span className="eti" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                Guía de aprendizaje
              </span>
              <h2
                id="ruta-drawer-titulo"
                style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, margin: 0 }}
              >
                {k}
              </h2>
            </div>
          </div>

          {paso && (
            <span
              style={{
                alignSelf: 'flex-start',
                padding: '6px 12px',
                borderRadius: 'var(--radio-full)',
                background: 'var(--resalte)',
                color: 'var(--resalte-fg)',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              +{paso.gana.toLocaleString('es-PE')} ofertas, +{Math.max(0, paso.pct - pctAnterior)} pts de match, ~{paso.horas} h
            </span>
          )}

          {/* Qué es y por qué importa */}
          <div className="pila" style={{ gap: 6 }}>
            <strong style={{ fontSize: 14.5 }}>Qué es y para qué te lo piden</strong>
            {guia?.queEs && (
              <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-primary)', margin: 0 }}>
                {guia.queEs}
              </p>
            )}
            {PORQUE[k] && (
              <p style={{ fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-secondary)', margin: 0 }}>
                En el mercado local: {PORQUE[k]}
              </p>
            )}
          </div>

          {/* Conceptos clave (temario mínimo) */}
          {guia?.conceptos?.length > 0 && (
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 14.5 }}>Conceptos clave que debes dominar</strong>
              <div className="pila" style={{ gap: 8 }}>
                {guia.conceptos.map((c) => (
                  <div
                    key={c.titulo}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'var(--bg-page)',
                      border: '1px solid var(--linea)',
                    }}
                  >
                    <strong style={{ fontSize: 13, display: 'block', marginBottom: 2 }}>{c.titulo}</strong>
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {c.desc}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Plan práctico paso a paso */}
          {guia?.pasos?.length > 0 && (
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 14.5 }}>Plan de práctica paso a paso</strong>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: 13.5,
                  lineHeight: 1.5,
                  color: 'var(--text-primary)',
                }}
              >
                {guia.pasos.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
            </div>
          )}

          {/* Evidencia demostrable + autoevaluación de entrevista */}
          {(guia?.evidencia || guia?.preguntaEntrevista) && (
            <div
              className="pila"
              style={{
                gap: 10,
                padding: 14,
                borderRadius: 16,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--linea)',
              }}
            >
              {guia.evidencia && (
                <div className="pila" style={{ gap: 2 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)' }}>
                    Cómo demostrarlo en tu CV
                  </span>
                  <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--text-primary)' }}>
                    {guia.evidencia}
                  </span>
                </div>
              )}
              {guia.preguntaEntrevista && (
                <div className="pila" style={{ gap: 2, paddingTop: 8, borderTop: '1px solid var(--linea)' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Antes de marcar «Ya lo sé», intenta responder:
                  </span>
                  <span style={{ fontSize: 13, fontStyle: 'italic', lineHeight: 1.45, color: 'var(--text-primary)' }}>
                    {guia.preguntaEntrevista}
                  </span>
                </div>
              )}
            </div>
          )}

          {desbloquea.length > 0 && (
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 14 }}>Avisos que pasarían a 100% compatible</strong>
              {desbloquea.map((m) => (
                <button
                  key={m.oferta.id}
                  type="button"
                  onClick={() => {
                    setOfertasUI({ seleccionada: m.oferta.id, tab: 'rec' });
                    ir('/ofertas');
                  }}
                  style={{
                    textAlign: 'left',
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '1px solid var(--linea)',
                    background: 'var(--bg-elevated)',
                    color: 'var(--text-primary)',
                    fontSize: 13.5,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {m.oferta.puesto}{' '}
                  <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                    ({m.oferta.empresa})
                  </span>
                </button>
              ))}
            </div>
          )}

          {recursos.length > 0 && (
            <div className="pila" style={{ gap: 10 }}>
              <strong style={{ fontSize: 14.5 }}>Recursos recomendados (gratis primero)</strong>
              {recursos.map((r) => (
                <RecursoItem key={`${r.plataforma}-${r.titulo}`} r={r} />
              ))}
            </div>
          )}

          <div className="fila" style={{ gap: 10, paddingTop: 6 }}>
            <button
              type="button"
              className="btn btn--acento"
              onClick={() => marcarSabida(k, true)}
            >
              Ya lo sé
            </button>
            <button
              type="button"
              className="btn btn--linea"
              aria-pressed={estaAprendiendo}
              onClick={() => alternarAprendiendo(k)}
            >
              {estaAprendiendo ? '✓ Lo estoy aprendiendo' : 'Lo estoy aprendiendo'}
            </button>
          </div>
        </div>
      );
    }

    if (panel.tipo === 'rama') {
      const rama = ramas.find((r) => r.id === panel.id);
      if (!rama) return null;
      return (
        <div className="pila" style={{ gap: 18 }}>
          <div className="fila" style={{ gap: 12, alignItems: 'center', paddingRight: 36 }}>
            <Lumi pose="saluda" alto={52} />
            <div className="pila" style={{ gap: 4 }}>
              <span className="eti" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                Otro rol con tu perfil
              </span>
              <h2
                id="ruta-drawer-titulo"
                style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, margin: 0 }}
              >
                {rama.nombre}
              </h2>
            </div>
          </div>

          <span
            style={{
              alignSelf: 'flex-start',
              padding: '6px 12px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            {rama.ofertas.toLocaleString('es-PE')} ofertas activas
            {rama.sueldo > 0 ? ` (${soles(rama.sueldo)})` : ''}
          </span>

          <div className="pila" style={{ gap: 6 }}>
            <strong style={{ fontSize: 14 }}>Qué hace este rol</strong>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
              {GUIAS_ROL_TRANSICION[rama.id]} Hoy calzas con el {rama.pct}% de los avisos activos en{' '}
              {ciudades.join(' y ')}.
            </p>
          </div>

          {rama.tiene.length > 0 && (
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 13.5 }}>Base que ya puedes aprovechar</strong>
              <div className="fila" style={{ gap: 8 }}>
                {rama.tiene.map((k) => (
                  <span
                    key={k}
                    style={{
                      padding: '5px 12px',
                      borderRadius: 'var(--radio-full)',
                      background: 'var(--resalte)',
                      color: 'var(--resalte-fg)',
                      fontSize: 12.5,
                      fontWeight: 700,
                    }}
                  >
                    ✓ {k}
                  </span>
                ))}
              </div>
            </div>
          )}

          {rama.falta.length > 0 && (
            <div className="pila" style={{ gap: 8 }}>
              <strong style={{ fontSize: 13.5 }}>Habilidades a estudiar (toca una para abrir su guía)</strong>
              <div className="fila" style={{ gap: 8 }}>
                {rama.falta.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPanel({ tipo: 'skill', k })}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 'var(--radio-full)',
                      border: '1px solid var(--borde-campo)',
                      background: 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                      fontSize: 12.5,
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {k} →
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="fila" style={{ gap: 10, paddingTop: 4 }}>
            <button
              type="button"
              className="btn btn--acento"
              onClick={() => {
                cambiarRolBusqueda(rama.id, { crearNueva: esPro });
                cerrarPanel();
                avisar(`Ahora trabajas con el objetivo ${rama.nombre}.`);
              }}
            >
              Cambiar mi búsqueda a este rol
            </button>
            <button
              type="button"
              className="btn btn--linea"
              onClick={() =>
                ir(`/chat?q=${encodeURIComponent(`¿Qué necesito para pasar a ${rama.nombre}?`)}`)
              }
            >
              Preguntar a Lumi por este rol
            </button>
          </div>
        </div>
      );
    }

    if (panel.tipo === 'nivel' && siguienteNivel) {
      return (
        <div className="pila" style={{ gap: 18 }}>
          <div className="fila" style={{ gap: 12, alignItems: 'center', paddingRight: 36 }}>
            <Lumi pose="piensa" alto={52} />
            <div className="pila" style={{ gap: 4 }}>
              <span className="eti" style={{ fontWeight: 700, color: 'var(--accent)' }}>
                Siguiente nivel profesional
              </span>
              <h2
                id="ruta-drawer-titulo"
                style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, margin: 0 }}
              >
                {siguienteNivel.nombre}
              </h2>
            </div>
          </div>

          <span
            style={{
              alignSelf: 'flex-start',
              padding: '6px 12px',
              borderRadius: 'var(--radio-full)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              fontSize: 12.5,
              fontWeight: 700,
            }}
          >
            {siguienteNivel.distancia} ({siguienteNivel.sueldo})
          </span>

          <div className="pila" style={{ gap: 6 }}>
            <strong style={{ fontSize: 14 }}>Qué cambia en este nivel</strong>
            <p style={{ fontSize: 14, lineHeight: 1.55, color: 'var(--text-secondary)', margin: 0 }}>
              {siguienteNivel.texto}
            </p>
          </div>

          <div className="pila" style={{ gap: 8 }}>
            <strong style={{ fontSize: 14 }}>Temas clave para prepararte</strong>
            <div className="pila" style={{ gap: 8 }}>
              {siguienteNivel.falta.map((k) => (
                <div
                  key={k}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--bg-page)',
                    border: '1px solid var(--linea)',
                  }}
                >
                  <strong style={{ fontSize: 13.5, display: 'block', marginBottom: 2 }}>{k}</strong>
                  {GUIAS_SIGUIENTE_NIVEL[k] && (
                    <span style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                      {GUIAS_SIGUIENTE_NIVEL[k]}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn btn--acento"
            style={{ alignSelf: 'flex-start' }}
            onClick={() =>
              ir(`/chat?q=${encodeURIComponent(`¿Qué necesito para pasar a ${siguienteNivel.nombre}?`)}`)
            }
          >
            Preguntar a Lumi por este rol
          </button>
        </div>
      );
    }

    return null;
  };

  // Rama extra que podría quedar si tronco.length === 1 y ramas.length === 3
  const ramaHito = tronco.length === 1 && ramas[2] ? ramas[2] : null;
  const ramasRestantesEnCero = tronco.length === 0 ? ramas.slice(1) : [];

  const contenido = (
    <div className="pila" style={{ gap: 24 }}>
      {/* Leyenda de 5 ítems */}
      <div className="fila" style={{ gap: 16, fontSize: 12.5, color: 'var(--text-secondary)' }}>
        <span className="fila" style={{ gap: 6 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: 'var(--resalte)' }} />
          Lo tienes
        </span>
        <span className="fila" style={{ gap: 6 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: 'var(--accent)' }} />
          Siguiente paso
        </span>
        <span className="fila" style={{ gap: 6 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: 'var(--bg-surface)', border: '2px solid var(--accent)' }} />
          Aprendiendo
        </span>
        <span className="fila" style={{ gap: 6 }}>
          <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: 'var(--bg-surface)', border: '1px solid var(--borde-campo)' }} />
          Pendiente
        </span>
        <span className="fila" style={{ gap: 6 }}>
          <span aria-hidden="true" style={{ width: 18, borderTop: '2px dashed var(--borde-campo)' }} />
          Otro rol
        </span>
      </div>

      {/* Grid del roadmap */}
      <div style={{ overflowX: 'auto' }}>
      <div className="ruta-grid">
        {/* Fila 1: Nodo noche TU META */}
        <div
          className="ruta-grid__centro pila"
          style={{
            gap: 4,
            alignItems: 'center',
            textAlign: 'center',
            background: 'var(--bg-noche)',
            color: 'var(--blanco-fijo)',
            borderRadius: 18,
            padding: '16px 20px',
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em', color: 'var(--sobre-noche)' }}>
            TU META
          </span>
          <strong style={{ fontSize: 16, fontWeight: 700, color: 'var(--blanco-fijo)' }}>
            {nombreRol(rol)}
          </strong>
        </div>

        <Tallo />

        {/* Fila 2: LA BASE + primera rama a la izquierda */}
        {ramas[0] && (
          <>
            <div className="ruta-grid__izq">
              <NodoRama rama={ramas[0]} onAbrir={abrirPanel} />
            </div>
            <ConectorHorizontal lado="izq" />
          </>
        )}

        <div
          className="ruta-grid__centro pila"
          style={{
            gap: 10,
            padding: 18,
            borderRadius: 18,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-sm)',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
            Base actual
          </span>
          <div className="fila" style={{ gap: 6 }}>
            {baseChips.map((k) => {
              const tiene = skills.includes(k);
              return (
                <button
                  key={k}
                  type="button"
                  onClick={(e) => abrirPanel({ tipo: 'skill', k }, e.currentTarget)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: 'var(--radio-full)',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: tiene ? 'var(--resalte)' : 'var(--bg-surface)',
                    color: tiene ? 'var(--resalte-fg)' : 'var(--text-secondary)',
                    border: tiene ? '0' : '1px solid var(--borde-campo)',
                  }}
                >
                  {tiene ? '✓' : '○'} {k}
                </button>
              );
            })}
          </div>
        </div>

        {/* Caso 0 pasos: ya sabe todo */}
        {tronco.length === 0 && (
          <>
            <Tallo />
            <div
              className="ruta-grid__centro pila"
              style={{
                gap: 8,
                padding: 20,
                borderRadius: 18,
                background: 'var(--resalte)',
                color: 'var(--resalte-fg)',
                textAlign: 'center',
              }}
            >
              <strong style={{ fontSize: 15, fontWeight: 700 }}>
                Ya cumples todo lo que piden los avisos de {nombreRol(rol)}.
              </strong>
              <span style={{ fontSize: 13.5, lineHeight: 1.45 }}>
                Mira las ramas: hay roles donde ya estás a medio camino.
              </span>
            </div>
            {ramasRestantesEnCero.map((rama) => (
              <Fragment key={rama.id}>
                <Tallo />
                <div className="ruta-grid__izq">
                  <NodoRama rama={rama} onAbrir={abrirPanel} />
                </div>
                <ConectorHorizontal lado="izq" />
                <div className="ruta-grid__centro" />
              </Fragment>
            ))}
          </>
        )}

        {/* Pasos dinámicos del tronco (1 a 3 nodos) */}
        {tronco.map((paso, idx) => {
          const ya = skills.includes(paso.skill);
          const estado = ya
            ? 'hecha'
            : idx === primerPendienteIdx
              ? 'siguiente'
              : aprendiendo.includes(paso.skill)
                ? 'aprendiendo'
                : 'pendiente';
          const ramaFila = ramas[idx + 1] || null;

          return (
            <Fragment key={paso.skill}>
              <Tallo />
              {ramaFila && (
                <>
                  <div className="ruta-grid__izq">
                    <NodoRama rama={ramaFila} onAbrir={abrirPanel} />
                  </div>
                  <ConectorHorizontal lado="izq" />
                </>
              )}
              <div className="ruta-grid__centro">
                <NodoTronco paso={paso} estado={estado} onAbrir={abrirPanel} />
              </div>
            </Fragment>
          );
        })}

        {/* Hito final (solo si tronco.length > 0) + Siguiente nivel a la derecha */}
        {tronco.length > 0 && (
          <>
            <Tallo />
            {ramaHito && (
              <>
                <div className="ruta-grid__izq">
                  <NodoRama rama={ramaHito} onAbrir={abrirPanel} />
                </div>
                <ConectorHorizontal lado="izq" />
              </>
            )}
            <div
              className="ruta-grid__centro pila"
              style={{
                gap: 4,
                alignItems: 'center',
                textAlign: 'center',
                background: 'var(--resalte)',
                color: 'var(--resalte-fg)',
                borderRadius: 18,
                padding: '18px 20px',
              }}
            >
              <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.06em' }}>
                AL COMPLETAR EL TRONCO
              </span>
              <strong style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.3 }}>
                Calzas con el {pctFinal}% de {nombreRol(rol)}
              </strong>
            </div>

            {siguienteNivel && (
              <>
                <ConectorHorizontal lado="der" />
                <div className="ruta-grid__der">
                  <button
                    type="button"
                    onClick={(e) => abrirPanel({ tipo: 'nivel' }, e.currentTarget)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 5,
                      width: '100%',
                      textAlign: 'left',
                      padding: '14px 16px',
                      borderRadius: 16,
                      background: 'var(--bg-surface)',
                      border: '1.5px dashed var(--borde-campo)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      transition: 'transform var(--duration) var(--ease-out), border-color var(--duration) var(--ease-out)',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = 'translateY(-2px)';
                      e.currentTarget.style.borderColor = 'var(--accent)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = 'none';
                      e.currentTarget.style.borderColor = 'var(--borde-campo)';
                    }}
                  >
                    <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.06em', color: 'var(--text-secondary)' }}>
                      SIGUIENTE NIVEL
                    </span>
                    <strong style={{ fontSize: 14, fontWeight: 700 }}>{siguienteNivel.nombre}</strong>
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.35 }}>
                      {siguienteNivel.distancia} ({siguienteNivel.sueldo})
                    </span>
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
      </div>
    </div>
  );

  return (
    <div className="panel" style={{ paddingTop: 20, gap: 18 }}>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
        <strong style={{ color: 'var(--text-primary)' }}>Compatibilidad actual: {pctHoy}%.</strong>{' '}
        Selecciona una habilidad para abrir su guía de estudio, conceptos clave, pasos prácticos y recursos.
      </p>

      {esPro ? (
        contenido
      ) : (
        <BloqueoPro
          titulo={tronco[0] ? `Tu ruta a ${pctFinal}% está lista.` : 'Tu ruta está lista.'}
          detalle="Qué estudiar, en qué orden y con qué recursos gratis. Con las horas que cuesta cada paso."
          destino="/ruta"
        >
          {contenido}
        </BloqueoPro>
      )}

      {/* Drawer lateral: NUNCA se monta bajo BloqueoPro (00-reglas-del-repo.md §9).
          Se monta en document.body mediante portal para que no lo afecten .panel > * ni su scroll. */}
      {esPro && panel && createPortal(
        <>
          <div
            className={`ruta-overlay${cerrandoPanel ? ' ruta-overlay--cerrando' : ''}`}
            onClick={cerrarPanel}
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              background: 'var(--bg-overlay)',
              zIndex: 90,
            }}
          />
          <aside
            ref={drawerRef}
            className={`ruta-drawer${cerrandoPanel ? ' ruta-drawer--cerrando' : ''}`}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ruta-drawer-titulo"
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: 'min(520px, 100vw)',
              background: 'var(--bg-surface)',
              boxShadow: 'var(--sombra-modal)',
              overflowY: 'auto',
              padding: 28,
              zIndex: 91,
              outline: 'none',
            }}
          >
            <button
              type="button"
              onClick={cerrarPanel}
              aria-label="Cerrar panel"
              style={{
                position: 'absolute',
                top: 20,
                right: 20,
                zIndex: 10,
                width: 34,
                height: 34,
                borderRadius: '50%',
                border: '1px solid var(--linea)',
                background: 'var(--bg-page)',
                color: 'var(--text-primary)',
                fontSize: 15,
                cursor: 'pointer',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              ✕
            </button>
            <div
              key={`${panel.tipo}-${panel.k || panel.id || 'nivel'}`}
              className="ruta-drawer__contenido"
            >
              {renderDrawerContenido()}
            </div>
          </aside>
        </>,
        document.body,
      )}
      <Toast texto={toast} />
    </div>
  );
}
