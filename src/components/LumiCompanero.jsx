// Presencia continua de Lumi en los cinco casos de uso.
// Reacciona a cada cambio de sección con una transición de pose y un comentario
// funcional según los datos reales del motor, además de abrir el chat con una
// pregunta contextual sin enviarla automáticamente.

import { memo, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../store.js';
import { useMotor } from '../lib/motor.js';
import { calc, ordenarOfertas, rutaDe } from '../lib/mercado.js';
import { esRolMotor, resumenCatalogo } from '../lib/catalogo_rol.js';
import { nombreRol } from '../data/mercado.js';
import Lumi from '../mascota/Lumi.jsx';

function contextoDe(pathname, { listo, rol, skills, ciudades, perfil, diag, cvUI }) {
  if (pathname.startsWith('/chat')) {
    return {
      pose: 'saluda',
      etiqueta: 'Lumi en línea',
      texto: 'Pregúntame sobre sueldos, demanda por ciudad o habilidades clave.',
      accion: null,
    };
  }

  if (pathname.startsWith('/diagnostico/resultado') && listo) {
    if (!esRolMotor(rol)) {
      const rc = resumenCatalogo(rol, skills, ciudades);
      return {
        pose: rc.pct >= 50 ? 'celebra' : 'piensa',
        etiqueta: 'Perfil del catálogo',
        texto: `Cubres el ${rc.pct}% de las habilidades clave de ${nombreRol(rol)} (${rc.totalOfertas.toLocaleString('es-PE')} ofertas activas).`,
        accion: {
          texto: 'Preguntar por este rol',
          q: `¿Qué habilidades y sueldo tiene ${nombreRol(rol)} en ${ciudades[0] || 'Lima'}?`,
        },
      };
    }
    const hoy = calc(rol, skills, ciudades);
    return {
      pose: hoy.pct >= 50 ? 'celebra' : 'piensa',
      etiqueta: 'Diagnóstico listo',
      texto: hoy.suficiente
        ? `Tu perfil cubre el ${hoy.pct}% de las ofertas activas de ${nombreRol(rol)}.`
        : 'Agrega otra ciudad para ampliar la muestra de ofertas.',
      accion: {
        texto: 'Preguntar por mi perfil',
        q: `¿Qué habilidades suben más mi perfil para ${nombreRol(rol)}?`,
      },
    };
  }

  if (pathname.startsWith('/diagnostico')) {
    if (diag.error) {
      return {
        pose: 'alerta',
        etiqueta: 'Revisa el archivo',
        texto: 'Solo acepto archivos PDF de hasta 5 MB.',
        accion: null,
      };
    }
    if (diag.fase === 'escaneando') {
      return {
        pose: 'piensa',
        etiqueta: 'Leyendo tu CV',
        texto: 'Estoy identificando tus tecnologías y proyectos.',
        accion: null,
      };
    }
    if (diag.fase === 'revisar') {
      return {
        pose: 'saluda',
        etiqueta: 'Revisión de perfil',
        texto: 'Confirma tus habilidades antes de calcular tu compatibilidad.',
        accion: null,
      };
    }
    return {
      pose: 'saluda',
      etiqueta: 'Paso inicial',
      texto: 'Sube tu CV en PDF o usa el ejemplo para empezar.',
      accion: null,
    };
  }

  if (pathname.startsWith('/ofertas')) {
    if (!listo) {
      return {
        pose: 'saluda',
        etiqueta: 'Falta tu diagnóstico',
        texto: 'Primero analiza tu CV para ordenar las ofertas según tu perfil.',
        accion: null,
      };
    }
    if (!esRolMotor(rol)) {
      return {
        pose: 'piensa',
        etiqueta: 'Cobertura de catálogo',
        texto: `Aún no cargamos avisos individuales para ${nombreRol(rol)}, pero puedo darte datos de demanda y sueldo.`,
        accion: {
          texto: 'Consultar sobre este rol',
          q: `¿Cómo está la demanda de ${nombreRol(rol)} en ${ciudades.join(' y ')}?`,
        },
      };
    }
    const ordenadas = ordenarOfertas(rol, skills, 'brecha');
    const listas = ordenadas.filter((m) => m.faltan.length === 0).length;
    return {
      pose: listas > 0 ? 'celebra' : 'piensa',
      etiqueta: 'Análisis de avisos',
      texto: listas > 0
        ? `Cumples todos los requisitos obligatorios en ${listas} avisos cargados.`
        : 'Revisa qué habilidad te acerca más a las ofertas disponibles.',
      accion: {
        texto: 'Consultar sobre ofertas',
        q: `¿Cómo está la demanda de ${nombreRol(rol)} en ${ciudades.join(' y ')}?`,
      },
    };
  }

  if (pathname.startsWith('/ruta')) {
    if (!listo) {
      return {
        pose: 'saluda',
        etiqueta: 'Ruta pendiente',
        texto: 'Sube tu CV para calcular qué te conviene estudiar primero.',
        accion: null,
      };
    }
    if (!esRolMotor(rol)) {
      const rc = resumenCatalogo(rol, skills, ciudades);
      const sig = rc.faltan[0];
      return {
        pose: sig ? 'piensa' : 'celebra',
        etiqueta: 'Plan de habilidades',
        texto: sig
          ? `${sig.k} aparece en el ${sig.pct}% de los avisos de ${nombreRol(rol)}.`
          : `Ya marcaste las habilidades principales de ${nombreRol(rol)}.`,
        accion: {
          texto: 'Pedir plan a Lumi',
          q: `¿Qué cursos recomiendas para ${nombreRol(rol)}?`,
        },
      };
    }
    const paso = rutaDe(rol, skills, ciudades, perfil?.tiempoSemanal ?? 6)[0];
    return {
      pose: paso ? 'piensa' : 'celebra',
      etiqueta: 'Siguiente paso',
      texto: paso
        ? `Aprender ${paso.skill} (${paso.horas} h) te desbloquea ${paso.gana} ofertas nuevas.`
        : `Ya cubres el tronco principal de ${nombreRol(rol)}. Explora otros roles.`,
      accion: {
        texto: 'Preguntar por esta ruta',
        q: paso
          ? `¿Por qué conviene aprender ${paso.skill} para ${nombreRol(rol)}?`
          : `¿Qué otros roles se parecen a ${nombreRol(rol)}?`,
      },
    };
  }

  if (pathname.startsWith('/cv')) {
    if (!listo) {
      return {
        pose: 'saluda',
        etiqueta: 'Editor de CV',
        texto: 'Analiza tu CV primero para ver sugerencias personalizadas.',
        accion: null,
      };
    }
    const aplicadas = cvUI.aplicadas.length;
    return {
      pose: aplicadas > 0 ? 'celebra' : 'piensa',
      etiqueta: 'Revisión de CV',
      texto: aplicadas > 0
        ? `Llevas ${aplicadas} ${aplicadas === 1 ? 'mejora aplicada' : 'mejoras aplicadas'} en tu documento.`
        : 'Toca un bloque resaltado para revisar la propuesta en el panel.',
      accion: {
        texto: 'Pedir consejo de CV',
        q: `¿Qué palabras clave buscan más para ${nombreRol(rol)}?`,
      },
    };
  }

  return {
    pose: 'saluda',
    etiqueta: 'Lumi',
    texto: 'Estoy disponible si quieres consultar datos del mercado laboral.',
    accion: {
      texto: 'Ir a consultar a Lumi',
      q: '',
    },
  };
}

function LumiCompanero() {
  const { pathname } = useLocation();
  const ir = useNavigate();
  const motor = useMotor();
  const diag = useApp((s) => s.diag);
  const cvUI = useApp((s) => s.cvUI);

  const esChat = pathname.startsWith('/chat');
  // Al cambiar de ruta fuera del chat se abre un instante la burbuja contextual
  // para que la transición de Lumi sea visible; el usuario puede cerrarla cuando quiera.
  const [abierto, setAbierto] = useState(!esChat);
  const [ultimaRuta, setUltimaRuta] = useState(pathname);

  if (pathname !== ultimaRuta) {
    setUltimaRuta(pathname);
    setAbierto(!pathname.startsWith('/chat'));
  }

  // Ocultar automáticamente la burbuja a los 6 s tras cambiar de sección
  // para dejar Lumi visible sin estorbar el contenido inferior derecho.
  useEffect(() => {
    if (!abierto || esChat) return undefined;
    const t = setTimeout(() => setAbierto(false), 6000);
    return () => clearTimeout(t);
  }, [abierto, esChat, pathname]);

  const ctx = contextoDe(pathname, { ...motor, diag, cvUI });

  return (
    <div
      className="lumi-companero"
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        zIndex: 55,
        display: 'flex',
        alignItems: 'flex-end',
        gap: 10,
        pointerEvents: 'none',
      }}
    >
      {abierto && (
        <div
          key={pathname}
          className="pila lumi-globo"
          style={{
            pointerEvents: 'auto',
            width: 264,
            padding: '12px 14px',
            borderRadius: 18,
            background: 'var(--bg-surface)',
            border: '1px solid var(--linea)',
            boxShadow: 'var(--sombra-modal)',
            gap: 6,
          }}
        >
          <div className="fila" style={{ justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--accent)' }}>
              {ctx.etiqueta}
            </span>
            <button
              type="button"
              onClick={() => setAbierto(false)}
              aria-label="Minimizar mensaje de Lumi"
              style={{
                background: 'none',
                border: 0,
                padding: 0,
                fontSize: 14,
                lineHeight: 1,
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              ×
            </button>
          </div>
          <p style={{ fontSize: 12.5, lineHeight: 1.45, color: 'var(--text-primary)', margin: 0 }}>
            {ctx.texto}
          </p>
          {ctx.accion && (
            <button
              type="button"
              onClick={() => {
                setAbierto(false);
                ir(ctx.accion.q ? `/chat?q=${encodeURIComponent(ctx.accion.q)}` : '/chat');
              }}
              style={{
                alignSelf: 'flex-start',
                background: 'none',
                border: 0,
                padding: 0,
                fontSize: 12.5,
                fontWeight: 700,
                color: 'var(--accent)',
                cursor: 'pointer',
              }}
            >
              {ctx.accion.texto} →
            </button>
          )}
        </div>
      )}

      <button
        key={`lumi-${pathname}-${ctx.pose}`}
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-label={abierto ? 'Ocultar asistente Lumi' : 'Mostrar mensaje contextual de Lumi'}
        title="Lumi"
        className="animate-pop"
        style={{
          pointerEvents: 'auto',
          width: 58,
          height: 58,
          borderRadius: '50%',
          background: 'var(--bg-surface)',
          border: '2px solid var(--accent)',
          boxShadow: 'var(--sombra-panel)',
          display: 'grid',
          placeItems: 'center',
          padding: 0,
          cursor: 'pointer',
          flex: 'none',
          transition: 'transform var(--duration) var(--ease-out)',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = 'scale(1.06)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; }}
      >
        <Lumi pose={ctx.pose} alto={44} />
      </button>
    </div>
  );
}

export default memo(LumiCompanero);
