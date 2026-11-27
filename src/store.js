import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { CUENTAS_DEMO } from './data/demo.js';
import { CIUDADES_DEFECTO, CIUDADES_DIAG } from './data/mercado.js';

export const CONSULTAS_GRATIS = 3;

// El plan gratis se queda en un diagnóstico al mes, y es deliberado: el muro
// es parte del experimento. En Pro es ilimitado (§7.9 del plan).
export const DIAGNOSTICOS_GRATIS = 1;

export const PRECIO_PRO = 19;

const periodoActual = () => new Date().toISOString().slice(0, 7); // 'YYYY-MM'

// Los cuatro tramos que el registro aprobado ofrece. El indice es lo que se
// guarda; el texto es lo que Lumi repite en su consejo.
export const CICLOS = ['1ro – 2do', '3ro – 4to', '5to – 6to', '7mo o más'];

const iniciales = (nombre) =>
  nombre.trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

// Estado limpio aislado por búsqueda (al cambiar o pausar una búsqueda no se
// pierde `bienvenidaVista` ni `primerosPasos`).
const ESTADO_BUSQUEDA_LIMPIA = () => ({
  // ── Diagnóstico con escáner (§2) ──
  diag: {
    fase: 'subir',          // 'subir' | 'escaneando' | 'revisar' | 'resultado'
    archivo: '',
    progreso: 0,            // 0..1
    error: '',
    detectadas: [],         // [{ k, fuente, y }]
    removidas: [],          // [k]
    dockerResp: null,       // null | 'si' | 'no'
    extra: [],              // [k] marcadas en "¿También sabes…?"
    ciudades: [...CIUDADES_DEFECTO],
    fuenteAbierta: null,    // k del chip con la caja "DÓNDE VI …" abierta
  },

  // ── Ofertas (§3) ──
  ofertasUI: {
    guardadas: [],          // [idOferta]
    postuladas: [],         // [idOferta]
    seleccionada: null,     // idOferta
    tab: 'rec',             // 'rec' | 'guard' | 'post'
    modalidad: 'Todas',     // 'Todas' | 'Remoto' | 'Híbrido' | 'Presencial'
    orden: 'match',         // 'match' | 'fecha'
    preguntaPostulacion: null, // idOferta con la banda "¿Pudiste postular?" abierta
  },

  // ── Ruta (§4) ──
  aprendiendo: [],          // [skill] marcadas "Lo estoy aprendiendo"

  // ── Adaptar mi CV (§5) ──
  cvUI: {
    aplicadas: [],          // [idMejora]
    confirmadas: [],        // [idMejora]
    descartadas: [],        // [idMejora] "No aplica a mí"
    seleccionada: null,     // idMejora abierta en el panel
    vista: 'mejoras',       // 'mejoras' | 'original'
  },
});

// Lo que una cuenta nueva (o recién reseteada) tiene de la capa de experiencia.
// Función y no literal para que cada cuenta reciba copias frescas de arrays/objetos.
const EXPERIENCIA_LIMPIA = () => ({
  // ── Bienvenida y primeros pasos (§1 y §0 del handoff) ──
  // `cuenta` nace en true: tener sesión abierta ya es haber creado la cuenta.
  bienvenidaVista: false,
  primerosPasos: { cuenta: true, cv: false, oferta: false, ruta: false, adaptar: false },
  ...ESTADO_BUSQUEDA_LIMPIA(),
});

// Guarda la búsqueda activa actual dentro del arreglo `busquedas` antes de
// cambiar a otra o pausarla, para no perder avances ni mezclar estados.
const volcarActivaEnBusquedas = (s, { pausar = false } = {}) => {
  const lista = Array.isArray(s.busquedas) ? [...s.busquedas] : [];
  if (!s.busquedaActivaId && !s.diagnostico) return lista;
  const rol = s.perfil?.rolObjetivo ?? s.diagnostico?.rol ?? null;
  if (!rol) return lista;
  const id = s.busquedaActivaId || `busq-${rol}`;
  const ahora = Date.now();
  const idx = lista.findIndex((b) => b.id === id);
  const entrada = {
    id,
    rol,
    archivo: s.perfil?.cvParseado || '',
    modo: s.perfil?.modoEntrada || 'cv',
    creadaEn: idx >= 0 ? lista[idx].creadaEn : ahora,
    actualizadaEn: ahora,
    pausada: pausar,
    perfil: s.perfil,
    diagnostico: s.diagnostico,
    diag: s.diag,
    ofertasUI: s.ofertasUI,
    aprendiendo: s.aprendiendo,
    cvUI: s.cvUI,
  };
  if (idx >= 0) lista[idx] = entrada;
  else lista.unshift(entrada);
  return lista;
};

const estadoInicial = {
  usuario: null,          // { email, nombre, iniciales, rol, ciclo, carrera, universidad, areas, ciudades, tipo }
  cuentas: {},            // email -> { clave, perfil }  — el "servidor de cuentas" del navegador
  tenant: 'LMI-U',
  docenteOpcion: null,    // 'A' | 'B' — cuál vista docente eligió

  // Dos planes y nada más. 'institucional' no se compra: lo asigna el tenant
  // de marca blanca, así que se conserva (§7.5). 'creditos' desapareció: ese
  // modelo de negocio quedó inviable (§6.3).
  plan: 'free',           // 'free' | 'pro' | 'institucional'
  usadasMes: 0,
  periodo: periodoActual(),

  // El diagnóstico: lo que el estudiante contó de sí mismo y lo que salió.
  perfil: null,           // { modoEntrada, cvParseado, skills[], carrera, universidad, ciclo, rolObjetivo, ciudades[], tiempoSemanal, presupuesto }
  diagnostico: null,      // { fecha, pctHoy, nHoy, total, camino[], rol, ciudades }
  diagnosticosMes: 0,
  busquedas: [],          // [{ id, rol, archivo, modo, creadaEn, actualizadaEn, pausada, perfil, diagnostico, diag, ofertasUI, aprendiendo, cvUI }]
  busquedaActivaId: null, // id de la búsqueda activa (null = modo exploración libre)

  consultas: [],          // [{ id, pregunta, resultado, ts, costo }]
  hiloActual: null,       // la conversación abierta; null = la próxima pregunta abre una
  pagos: [],              // [{ id, ts, concepto, monto, metodo }]
  pendiente: null,        // pregunta guardada al chocar con el paywall

  metodoPago: 'yape',
  // El paywall nuevo reemplaza a ModalPlanes en toda la app (§7.4). `paywall`
  // es el motivo con el que se abrió, y da el titular; `paywallDestino` es a
  // dónde llevar al confirmar el pago.
  paywall: null,
  paywallDestino: null,
  rutaRetornoChat: '/chat',
  pagoReciente: false,
  ...EXPERIENCIA_LIMPIA(),
};

// Lo que se guarda de la sesión en su cuenta. Vive en un sitio porque cuatro
// acciones lo necesitan igual, y antes se repetía campo por campo: cada vez
// que se agregaba uno había que acordarse de las cuatro.
//
// OJO con el nombre: en el registro de la cuenta, `perfil` es la identidad
// (correo, nombre, iniciales) y existe desde antes. El perfil del diagnóstico
// se guarda aparte como `perfilMotor`, o escribirlo borraría la sesión.
const instantanea = (s) => ({
  consultas: s.consultas,
  plan: s.plan,
  usadasMes: s.usadasMes,
  periodo: s.periodo,
  pagos: s.pagos,
  tenant: s.tenant,
  docenteOpcion: s.docenteOpcion,
  perfilMotor: s.perfil,
  diagnostico: s.diagnostico,
  diagnosticosMes: s.diagnosticosMes,
  busquedas: s.busquedas,
  busquedaActivaId: s.busquedaActivaId,
  bienvenidaVista: s.bienvenidaVista,
  primerosPasos: s.primerosPasos,
  diag: s.diag,
  ofertasUI: s.ofertasUI,
  aprendiendo: s.aprendiendo,
  cvUI: s.cvUI,
});

export const useApp = create(
  persist(
    (set, get) => ({
      ...estadoInicial,

      // ── Paywall ───────────────────────────────────────────────────
      abrirPaywall: (motivo = null, destino = null) => set({ paywall: motivo ?? 'general', paywallDestino: destino }),
      cerrarPaywall: () => set({ paywall: null }),
      limpiarPaywallDestino: () => set({ paywallDestino: null }),
      setRutaRetornoChat: (rutaRetornoChat) => set({ rutaRetornoChat }),
      limpiarAvisoPago: () => set({ pagoReciente: false }),

      esPro: () => ['pro', 'institucional'].includes(get().plan),

      // ── Periodo: el plan gratis se renueva solo al cambiar de mes ──
      sincronizarPeriodo: () => {
        const p = periodoActual();
        if (get().periodo !== p) {
          set((s) => {
            const cuentas = { ...s.cuentas };
            if (s.usuario?.email) {
              const e = s.usuario.email.trim().toLowerCase();
              if (cuentas[e]) cuentas[e] = { ...cuentas[e], periodo: p, usadasMes: 0, diagnosticosMes: 0 };
            }
            return { periodo: p, usadasMes: 0, diagnosticosMes: 0, cuentas };
          });
        }
      },

      // ── Cuentas ───────────────────────────────────────────────────
      registrar: ({ email, clave, nombre, ciclo = 2, carrera = null, ...extra }) => {
        const e = email.trim().toLowerCase();
        if (get().cuentas[e]) return { ok: false, error: 'Ya existe una cuenta con este correo.' };
        const identidad = { email: e, nombre, iniciales: iniciales(nombre), rol: 'Estudiante',
          ciclo, carrera, universidad: null, areas: [], ciudades: [], tipo: 'personal', ...extra };
        const limpio = {
          consultas: [],
          plan: 'free',
          usadasMes: 0,
          periodo: periodoActual(),
          pagos: [],
          tenant: 'LMI-U',
          docenteOpcion: null,
          diagnostico: null,
          diagnosticosMes: 0,
          busquedas: [],
          busquedaActivaId: null,
          ...EXPERIENCIA_LIMPIA(),
        };
        set((s) => ({
          cuentas: { ...s.cuentas, [e]: { clave, perfil: identidad, perfilMotor: null, ...limpio } },
          usuario: identidad,
          perfil: null,
          ...limpio,
          hiloActual: null,
          pendiente: null,
        }));
        return { ok: true };
      },

      entrar: ({ email, clave }) => {
        const e = email.trim().toLowerCase();
        const cuenta = get().cuentas[e];
        if (!cuenta) return { ok: false, error: 'No existe una cuenta con este correo.' };
        if (cuenta.clave !== clave) return { ok: false, error: 'Contraseña incorrecta.' };
        const baseExp = EXPERIENCIA_LIMPIA();
        set({
          usuario: cuenta.perfil,
          consultas: cuenta.consultas || [],
          plan: cuenta.plan || 'free',
          usadasMes: cuenta.usadasMes ?? 0,
          periodo: cuenta.periodo || periodoActual(),
          pagos: cuenta.pagos || [],
          tenant: cuenta.tenant || 'LMI-U',
          docenteOpcion: cuenta.docenteOpcion ?? null,
          perfil: cuenta.perfilMotor ?? null,
          diagnostico: cuenta.diagnostico ?? null,
          diagnosticosMes: cuenta.diagnosticosMes ?? 0,
          busquedas: cuenta.busquedas ?? [],
          busquedaActivaId: cuenta.busquedaActivaId ?? null,
          bienvenidaVista: cuenta.bienvenidaVista ?? baseExp.bienvenidaVista,
          primerosPasos: cuenta.primerosPasos ?? baseExp.primerosPasos,
          diag: cuenta.diag ?? baseExp.diag,
          ofertasUI: cuenta.ofertasUI ?? baseExp.ofertasUI,
          aprendiendo: cuenta.aprendiendo ?? baseExp.aprendiendo,
          cvUI: cuenta.cvUI ?? baseExp.cvUI,
          hiloActual: null,
          pendiente: null,
          rutaRetornoChat: '/chat',
          paywall: null,
          paywallDestino: null,
        });
        return { ok: true };
      },

      entrarDemo: (id) => {
        const demo = CUENTAS_DEMO.find((c) => c.id === id);
        if (!demo) return { ok: false, error: 'Cuenta de demostración no encontrada.' };
        const e = demo.perfil.email.trim().toLowerCase();

        // Guardar el estado del usuario anterior si había uno
        const u = get().usuario;
        const cuentas = { ...get().cuentas };
        if (u?.email) {
          const prevE = u.email.trim().toLowerCase();
          const prevC = cuentas[prevE] || { perfil: u, clave: 'demo' };
          cuentas[prevE] = { ...prevC, ...instantanea(get()) };
        }

        // `estadoCargar` tiene la forma del ESTADO (su `perfil` es el del
        // diagnóstico). Al registro de la cuenta se escribe con
        // `instantanea`, que lo renombra a `perfilMotor` y deja intacta la
        // identidad.
        const g = cuentas[e];
        const baseExp = EXPERIENCIA_LIMPIA();
        const sinDiagDemo = demo.estado.diagnostico === null;
        const estadoCargar = {
          plan: g?.plan ?? demo.estado.plan,
          usadasMes: g?.usadasMes ?? demo.estado.usadasMes ?? 0,
          periodo: g?.periodo ?? demo.estado.periodo ?? periodoActual(),
          pagos: g?.pagos ?? demo.estado.pagos ?? [],
          consultas: g?.consultas ?? demo.estado.consultas ?? [],
          tenant: g?.tenant ?? demo.estado.tenant ?? 'LMI-U',
          docenteOpcion: g?.docenteOpcion ?? demo.estado.docenteOpcion ?? null,
          perfil: sinDiagDemo ? null : (g?.perfilMotor ?? demo.estado.perfil ?? null),
          diagnostico: sinDiagDemo ? null : (g?.diagnostico ?? demo.estado.diagnostico ?? null),
          diagnosticosMes: sinDiagDemo ? 0 : (g?.diagnosticosMes ?? demo.estado.diagnosticosMes ?? 0),
          busquedas: sinDiagDemo ? [] : (g?.busquedas ?? []),
          busquedaActivaId: sinDiagDemo ? null : (g?.busquedaActivaId ?? null),
          bienvenidaVista: g?.bienvenidaVista ?? demo.estado.bienvenidaVista ?? baseExp.bienvenidaVista,
          primerosPasos: g?.primerosPasos ?? demo.estado.primerosPasos ?? baseExp.primerosPasos,
          diag: sinDiagDemo ? baseExp.diag : (g?.diag ?? demo.estado.diag ?? baseExp.diag),
          ofertasUI: sinDiagDemo ? baseExp.ofertasUI : (g?.ofertasUI ?? demo.estado.ofertasUI ?? baseExp.ofertasUI),
          aprendiendo: sinDiagDemo ? baseExp.aprendiendo : (g?.aprendiendo ?? demo.estado.aprendiendo ?? baseExp.aprendiendo),
          cvUI: sinDiagDemo ? baseExp.cvUI : (g?.cvUI ?? demo.estado.cvUI ?? baseExp.cvUI),
        };

        set({
          ...estadoCargar,
          usuario: demo.perfil,
          hiloActual: null,
          pendiente: null,
          rutaRetornoChat: '/chat',
          paywall: null,
          paywallDestino: null,
          cuentas: {
            ...cuentas,
            [e]: { clave: 'demo', perfil: demo.perfil, ...instantanea(estadoCargar) },
          },
        });
        return { ok: true };
      },

      salir: () => {
        const u = get().usuario;
        const cuentas = { ...get().cuentas };
        if (u?.email) {
          const e = u.email.trim().toLowerCase();
          cuentas[e] = { ...(cuentas[e] || { perfil: u }), ...instantanea(get()) };
        }
        set({ ...estadoInicial, ...EXPERIENCIA_LIMPIA(), cuentas, periodo: periodoActual() });
      },

      actualizarPerfil: (cambios) =>
        set((s) => {
          const usuario = { ...s.usuario, ...cambios };
          const e = usuario.email.trim().toLowerCase();
          const cuenta = s.cuentas[e];

          // Sincronizar ciudades válidas del perfil de cuenta con el motor activo
          let perfil = s.perfil;
          let diag = s.diag;
          let diagnostico = s.diagnostico;
          if (Array.isArray(cambios.ciudades) && s.perfil) {
            const validas = cambios.ciudades.filter((c) => CIUDADES_DIAG.includes(c));
            if (validas.length > 0) {
              perfil = { ...s.perfil, ciudades: validas };
              diag = { ...s.diag, ciudades: validas };
              if (s.diagnostico) diagnostico = { ...s.diagnostico, ciudades: validas };
            }
          }
          const busquedas = volcarActivaEnBusquedas({ ...s, perfil, diag, diagnostico });
          const next = { usuario, perfil, diag, diagnostico, busquedas };
          return {
            ...next,
            cuentas: cuenta
              ? { ...s.cuentas, [e]: { ...cuenta, perfil: usuario, ...instantanea({ ...s, ...next }) } }
              : s.cuentas,
          };
        }),

      // ── Diagnóstico ───────────────────────────────────────────────
      // Entrar a "Mi diagnóstico" con uno hecho lleva al reporte; rehacerlo es
      // lo que consume el cupo del mes (§7.8). Así el límite de 1/mes no
      // castiga a quien solo quiere volver a mirar su reporte.
      guardarPerfilMotor: (cambios) =>
        set((s) => {
          const perfil = { ...(s.perfil ?? {}), ...cambios };
          const busquedas = volcarActivaEnBusquedas({ ...s, perfil });
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), perfilMotor: perfil, busquedas };
          }
          return { perfil, busquedas, cuentas };
        }),

      puedeDiagnosticar: () => {
        if (get().esPro()) return true;
        return get().diagnosticosMes < DIAGNOSTICOS_GRATIS;
      },

      guardarDiagnostico: (diagnostico) =>
        set((s) => {
          const diagnosticosMes = s.esPro() ? s.diagnosticosMes : s.diagnosticosMes + 1;
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), diagnostico, diagnosticosMes };
          }
          return { diagnostico, diagnosticosMes, cuentas };
        }),

      // ── Búsquedas independientes (múltiples objetivos / CVs) ──────
      // Acción atómica: guarda una instantánea de la búsqueda anterior ANTES de
      // sustituir `perfil` y `diagnostico`, evitando sobrescribir el objetivo previo.
      guardarBusquedaActual: ({ nueva = false, perfil: pIn, diagnostico: dIn, consumirCupo = false } = {}) =>
        set((s) => {
          const perfil = pIn ?? s.perfil;
          const diagnostico = dIn ?? s.diagnostico;
          const rol = perfil?.rolObjetivo ?? diagnostico?.rol ?? null;
          if (!rol) return {};

          const limpia = ESTADO_BUSQUEDA_LIMPIA();
          const ahora = Date.now();
          const diagnosticosMes = consumirCupo && !s.esPro() ? s.diagnosticosMes + 1 : s.diagnosticosMes;
          const activaPrev = s.busquedas.find((b) => b.id === s.busquedaActivaId) || null;
          const cambioRol = Boolean(activaPrev && activaPrev.rol !== rol);
          const cambioArchivo = Boolean(
            activaPrev && perfil?.cvParseado && activaPrev.archivo && activaPrev.archivo !== perfil.cvParseado,
          );

          let busquedas;
          let id;
          let ofertasUI = s.ofertasUI;
          let aprendiendo = s.aprendiendo;
          let cvUI = s.cvUI;

          if (nueva || !activaPrev || cambioRol) {
            busquedas = volcarActivaEnBusquedas(s);
            id = crypto.randomUUID();
            ofertasUI = limpia.ofertasUI;
            aprendiendo = [];
            cvUI = limpia.cvUI;
            busquedas.unshift({
              id,
              rol,
              archivo: perfil?.cvParseado || '',
              modo: perfil?.modoEntrada || 'cv',
              creadaEn: ahora,
              actualizadaEn: ahora,
              pausada: false,
              perfil,
              diagnostico,
              diag: { ...s.diag, fase: 'resultado' },
              ofertasUI,
              aprendiendo,
              cvUI,
            });
          } else {
            id = activaPrev.id;
            if (cambioArchivo) cvUI = limpia.cvUI;
            busquedas = s.busquedas.map((b) => (b.id === id
              ? {
                ...b,
                rol,
                archivo: perfil?.cvParseado || b.archivo,
                modo: perfil?.modoEntrada || b.modo,
                actualizadaEn: ahora,
                pausada: false,
                perfil,
                diagnostico,
                diag: { ...s.diag, fase: 'resultado' },
                ofertasUI,
                aprendiendo,
                cvUI,
              }
              : b));
          }

          const next = {
            perfil,
            diagnostico,
            diagnosticosMes,
            diag: { ...s.diag, fase: 'resultado' },
            ofertasUI,
            aprendiendo,
            cvUI,
            busquedas,
            busquedaActivaId: id,
          };
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), ...instantanea({ ...s, ...next }) };
          }
          return { ...next, cuentas };
        }),

      activarBusqueda: (id) =>
        set((s) => {
          const volcadas = volcarActivaEnBusquedas(s);
          const destino = volcadas.find((b) => b.id === id);
          if (!destino) return {};
          const limpia = ESTADO_BUSQUEDA_LIMPIA();
          const busquedas = volcadas.map((b) => (b.id === id ? { ...b, pausada: false, actualizadaEn: Date.now() } : b));
          const next = {
            busquedas,
            busquedaActivaId: destino.id,
            perfil: destino.perfil ?? null,
            diagnostico: destino.diagnostico ?? null,
            diag: destino.diag ?? limpia.diag,
            ofertasUI: destino.ofertasUI ?? limpia.ofertasUI,
            aprendiendo: destino.aprendiendo ?? [],
            cvUI: destino.cvUI ?? limpia.cvUI,
          };
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), ...instantanea({ ...s, ...next }) };
          }
          return { ...next, cuentas };
        }),

      cambiarRolBusqueda: (nuevoRol, { crearNueva = true } = {}) =>
        set((s) => {
          if (!nuevoRol) return {};
          const limpia = ESTADO_BUSQUEDA_LIMPIA();
          const ahora = Date.now();
          const ciudades = s.perfil?.ciudades?.length ? s.perfil.ciudades : CIUDADES_DEFECTO;
          const perfil = {
            ...(s.perfil ?? {}),
            rolObjetivo: nuevoRol,
            ciudades,
            skills: s.perfil?.skills ?? [],
          };
          const diagnostico = {
            ...(s.diagnostico ?? {}),
            fecha: ahora,
            rol: nuevoRol,
            ciudades,
          };
          const diag = { ...s.diag, fase: 'resultado', ciudades };

          // Si ya existe una búsqueda guardada con ese mismo rol y se pidió crear/cambiar,
          // la reactivamos con las habilidades actuales o creamos una nueva aislada.
          const volcadas = volcarActivaEnBusquedas(s);
          let busquedas;
          let busquedaActivaId;
          if (crearNueva || !s.busquedaActivaId) {
            const existente = volcadas.find((b) => b.rol === nuevoRol);
            if (existente) {
              busquedaActivaId = existente.id;
              busquedas = volcadas.map((b) => (b.id === existente.id
                ? { ...b, pausada: false, actualizadaEn: ahora, perfil, diagnostico, diag }
                : b));
            } else {
              busquedaActivaId = crypto.randomUUID();
              busquedas = [
                {
                  id: busquedaActivaId,
                  rol: nuevoRol,
                  archivo: perfil.cvParseado || '',
                  modo: perfil.modoEntrada || 'cv',
                  creadaEn: ahora,
                  actualizadaEn: ahora,
                  pausada: false,
                  perfil,
                  diagnostico,
                  diag,
                  ofertasUI: limpia.ofertasUI,
                  aprendiendo: [],
                  cvUI: limpia.cvUI,
                },
                ...volcadas,
              ];
            }
          } else {
            busquedaActivaId = s.busquedaActivaId;
            busquedas = volcadas.map((b) => (b.id === busquedaActivaId
              ? {
                ...b,
                rol: nuevoRol,
                actualizadaEn: ahora,
                pausada: false,
                perfil,
                diagnostico,
                diag,
                ofertasUI: limpia.ofertasUI,
                aprendiendo: [],
                cvUI: limpia.cvUI,
              }
              : b));
          }

          const destino = busquedas.find((b) => b.id === busquedaActivaId);
          const next = {
            busquedas,
            busquedaActivaId,
            perfil,
            diagnostico,
            diag,
            ofertasUI: destino?.ofertasUI ?? limpia.ofertasUI,
            aprendiendo: destino?.aprendiendo ?? [],
            cvUI: destino?.cvUI ?? limpia.cvUI,
          };
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), ...instantanea({ ...s, ...next }) };
          }
          return { ...next, cuentas };
        }),

      pausarBusqueda: () =>
        set((s) => {
          const busquedas = volcarActivaEnBusquedas(s, { pausar: true });
          const limpia = ESTADO_BUSQUEDA_LIMPIA();
          const next = {
            busquedas,
            busquedaActivaId: null,
            perfil: null,
            diagnostico: null,
            ...limpia,
          };
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), ...instantanea({ ...s, ...next }) };
          }
          return { ...next, cuentas };
        }),

      eliminarBusqueda: (id) =>
        set((s) => {
          const busquedas = (s.busquedas || []).filter((b) => b.id !== id);
          let next;
          if (s.busquedaActivaId === id) {
            const siguiente = busquedas.find((b) => !b.pausada) || null;
            const limpia = ESTADO_BUSQUEDA_LIMPIA();
            next = siguiente
              ? {
                busquedas,
                busquedaActivaId: siguiente.id,
                perfil: siguiente.perfil ?? null,
                diagnostico: siguiente.diagnostico ?? null,
                diag: siguiente.diag ?? limpia.diag,
                ofertasUI: siguiente.ofertasUI ?? limpia.ofertasUI,
                aprendiendo: siguiente.aprendiendo ?? [],
                cvUI: siguiente.cvUI ?? limpia.cvUI,
              }
              : {
                busquedas,
                busquedaActivaId: null,
                perfil: null,
                diagnostico: null,
                ...limpia,
              };
          } else {
            next = { busquedas };
          }
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            cuentas[e] = { ...(cuentas[e] || { perfil: s.usuario }), ...instantanea({ ...s, ...next }) };
          }
          return { ...next, cuentas };
        }),

      // ── Consumo ───────────────────────────────────────────────────
      // Cuántas consultas le quedan. null = ilimitadas.
      restantes: () => {
        const { plan, usadasMes } = get();
        if (plan === 'pro' || plan === 'institucional') return null;
        return Math.max(0, CONSULTAS_GRATIS - usadasMes);
      },

      puedeConsultar: () => get().restantes() !== 0,

      // Se cobra DESPUÉS de saber que hubo respuesta: las que salen sin datos
      // suficientes no consumen nada (es la promesa de la metodología).
      registrarConsulta: ({ pregunta, resultado, hiloId: hiloIdParam, retomada = false }) => {
        // Solo se cobra lo que de verdad se respondió: si no hay muestra
        // suficiente, la pregunta queda fuera de alcance, o no se encontró
        // ningún rol del catálogo, no hubo respuesta que cobrar.
        const cobra = !resultado.sinDatos
          && !resultado.fueraDeAlcance
          && (resultado.roleIds?.length ?? 0) > 0;
        const { plan } = get();
        // Una pregunta se une a la conversación abierta o al hilo indicado; si no hay ninguna,
        // abre una nueva. Es lo que hace que el historial tenga una fila por charla
        // y no una por pregunta (como en ChatGPT o Claude).
        const hiloId = hiloIdParam || get().hiloActual || crypto.randomUUID();
        const consulta = { id: crypto.randomUUID(), hiloId, pregunta, resultado, ts: Date.now(), costo: cobra ? 1 : 0, retomada };
        const nuevasConsultas = [consulta, ...get().consultas];
        const nuevasUsadas = cobra && plan === 'free' ? get().usadasMes + 1 : get().usadasMes;

        set((s) => {
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            const cuenta = cuentas[e] || { perfil: s.usuario };
            cuentas[e] = { ...cuenta, consultas: nuevasConsultas, usadasMes: nuevasUsadas };
          }
          return {
            consultas: nuevasConsultas,
            hiloActual: hiloId,
            usadasMes: nuevasUsadas,
            cuentas,
          };
        });
        return consulta;
      },

      setHiloActual: (hiloId) => set({ hiloActual: hiloId }),

      // Cierra la conversación abierta. No crea nada: la siguiente pregunta es
      // la que abre la nueva, así que pulsarlo no deja filas vacías.
      nuevaConsulta: () => set({ hiloActual: null, pendiente: null }),

      // Elimina una conversación entera del historial
      eliminarHilo: (hiloId) =>
        set((s) => {
          const nuevasConsultas = s.consultas.filter((c) => (c.hiloId ?? c.id) !== hiloId);
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            const cuenta = cuentas[e] || { perfil: s.usuario };
            cuentas[e] = { ...cuenta, consultas: nuevasConsultas };
          }
          return {
            consultas: nuevasConsultas,
            hiloActual: s.hiloActual === hiloId ? null : s.hiloActual,
            cuentas,
          };
        }),

      // Las consultas de un hilo, de la más antigua a la más reciente.
      // El `?? c.id` cubre el historial guardado antes de que existieran los
      // hilos: cada consulta suelta cuenta como su propia conversación.
      hiloDe: (id) => get().consultas.filter((c) => (c.hiloId ?? c.id) === id).slice().reverse(),

      // El hilo abierto ahora mismo. Vacío justo después de "+ Nueva consulta".
      hiloVisible: () => (get().hiloActual ? get().hiloDe(get().hiloActual) : []),

      // Una fila por conversación, de la más reciente a la más antigua.
      conversaciones: () => {
        const porHilo = new Map();
        // `consultas` va de la más nueva a la más vieja, así que la última que
        // se ve de cada hilo es su primera pregunta: esa da el título.
        for (const c of get().consultas) {
          const id = c.hiloId ?? c.id;
          const previa = porHilo.get(id);
          porHilo.set(id, {
            id,
            titulo: c.pregunta,
            ts: previa?.ts ?? c.ts,
            consultas: previa ? [c, ...previa.consultas] : [c],
          });
        }
        return [...porHilo.values()].sort((a, b) => b.ts - a.ts);
      },

      guardarPendiente: (pregunta) => set({ pendiente: pregunta }),
      limpiarPendiente: () => set({ pendiente: null }),
      resetearIntentos: () =>
        set((s) => {
          const limpio = {
            usadasMes: 0,
            plan: 'free',
            consultas: [],
            pagos: [],
            perfil: null,
            diagnostico: null,
            diagnosticosMes: 0,
            busquedas: [],
            busquedaActivaId: null,
            ...EXPERIENCIA_LIMPIA(),
          };
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            if (cuentas[e]) {
              cuentas[e] = {
                ...cuentas[e],
                ...limpio,
                perfil: cuentas[e].perfil,
                perfilMotor: null,
              };
            }
          }
          return {
            ...limpio,
            pendiente: null,
            hiloActual: null,
            rutaRetornoChat: '/chat',
            pagoReciente: false,
            paywall: null,
            paywallDestino: null,
            cuentas,
          };
        }),

      // ── Capa de experiencia (handoff de mejoras UX) ───────────────
      setDiag: (p) => set((s) => ({ diag: { ...s.diag, ...p } })),
      setOfertasUI: (p) => set((s) => ({ ofertasUI: { ...s.ofertasUI, ...p } })),
      setCvUI: (p) => set((s) => ({ cvUI: { ...s.cvUI, ...p } })),

      // `bienvenidaVista` significa «ya la vio», así que abrir la pone en false.
      abrirBienvenida: () => set({ bienvenidaVista: false }),
      cerrarBienvenida: () => set({ bienvenidaVista: true }),

      // Marcar un paso es idempotente: nunca se desmarca solo.
      marcarPaso: (id) =>
        set((s) =>
          s.primerosPasos[id] ? {} : { primerosPasos: { ...s.primerosPasos, [id]: true } }
        ),

      alternarGuardada: (id) =>
        set((s) => ({
          ofertasUI: {
            ...s.ofertasUI,
            guardadas: s.ofertasUI.guardadas.includes(id)
              ? s.ofertasUI.guardadas.filter((x) => x !== id)
              : [...s.ofertasUI.guardadas, id],
          },
        })),

      alternarAprendiendo: (skill) =>
        set((s) => ({
          aprendiendo: s.aprendiendo.includes(skill)
            ? s.aprendiendo.filter((x) => x !== skill)
            : [...s.aprendiendo, skill],
        })),

      // ── Compra ────────────────────────────────────────────────────
      setMetodoPago: (metodoPago) => set({ metodoPago }),

      // Un solo producto: la suscripción Pro estudiante. "Activar Pro" pasa
      // por la pasarela y es al confirmar cuando se desbloquea (§6.4).
      // `detalleMetodo` guarda lo justo para la boleta: marca y últimos 4
      // dígitos de la tarjeta, o el celular de Yape. Nunca el número completo.
      confirmarPago: (detalleMetodo = null) => {
        const { metodoPago } = get();
        const pago = {
          id: crypto.randomUUID(),
          ts: Date.now(),
          concepto: 'Pro estudiante · mensual',
          monto: PRECIO_PRO,
          metodo: metodoPago,
          detalleMetodo,
        };
        set((s) => {
          const nuevosPagos = [pago, ...s.pagos];
          const cuentas = { ...s.cuentas };
          if (s.usuario?.email) {
            const e = s.usuario.email.trim().toLowerCase();
            const cuenta = cuentas[e] || { perfil: s.usuario };
            cuentas[e] = { ...cuenta, plan: 'pro', pagos: nuevosPagos };
          }
          return { plan: 'pro', pagos: nuevosPagos, pagoReciente: true, paywall: null, cuentas };
        });
        return pago;
      },

      setTenant: (tenant) => set({ tenant }),
      setDocenteOpcion: (docenteOpcion) => set({ docenteOpcion }),
    }),
    {
      name: 'lmiu',
      // v3: se fue el plan de créditos.
      // v4: soporte de búsquedas independientes (`busquedas[]` + `busquedaActivaId`).
      version: 4,
      migrate: (persistedState, version) => {
        if (!persistedState) return persistedState;
        const s = { ...persistedState };

        if (version < 3) {
          const aPlanVigente = (c) => {
            const limpio = { ...c };
            delete limpio.creditos;
            if (limpio.plan === 'creditos') limpio.plan = 'free';
            return limpio;
          };
          // Quien tenía créditos pasa a gratis SIN perder su historial.
          delete s.creditos;
          delete s.pack;
          if (s.plan === 'creditos') s.plan = 'free';
          const cuentas = {};
          for (const [k, v] of Object.entries(s.cuentas || {})) cuentas[k] = aPlanVigente(v);
          s.cuentas = cuentas;
          s.perfil = s.perfil ?? null;
          s.diagnostico = s.diagnostico ?? null;
          s.diagnosticosMes = s.diagnosticosMes ?? 0;
        }

        if (version < 4) {
          if (!Array.isArray(s.busquedas)) {
            const rol = s.perfil?.rolObjetivo ?? s.diagnostico?.rol ?? null;
            if (s.diagnostico && rol) {
              const id = `busq-${rol}`;
              const limpia = ESTADO_BUSQUEDA_LIMPIA();
              s.busquedas = [{
                id,
                rol,
                archivo: s.perfil?.cvParseado || '',
                modo: s.perfil?.modoEntrada || 'cv',
                creadaEn: s.diagnostico.fecha || Date.now(),
                actualizadaEn: Date.now(),
                pausada: false,
                perfil: s.perfil,
                diagnostico: s.diagnostico,
                diag: s.diag ?? limpia.diag,
                ofertasUI: s.ofertasUI ?? limpia.ofertasUI,
                aprendiendo: s.aprendiendo ?? [],
                cvUI: s.cvUI ?? limpia.cvUI,
              }];
              s.busquedaActivaId = id;
            } else {
              s.busquedas = [];
              s.busquedaActivaId = null;
            }
          }
        }

        // Diego arranca sin historial propio del plan de créditos.
        const cuentas = { ...(s.cuentas || {}) };
        if (cuentas['diego.ramos@demo.pe']) {
          cuentas['diego.ramos@demo.pe'] = {
            ...cuentas['diego.ramos@demo.pe'],
            plan: 'free',
            usadasMes: 0,
          };
        }
        // Asegurar que las cuentas registradas mantengan sus consultas
        for (const k of Object.keys(cuentas)) {
          if (!cuentas[k].consultas) {
            if (s.usuario?.email?.toLowerCase() === k.toLowerCase()) {
              cuentas[k].consultas = s.consultas || [];
              cuentas[k].plan = s.plan;
              cuentas[k].usadasMes = s.usadasMes;
              cuentas[k].pagos = s.pagos || [];
            } else {
              cuentas[k].consultas = [];
            }
          }
        }
        let consultas = s.consultas || [];
        if (s.usuario?.email === 'diego.ramos@demo.pe') consultas = [];
        else consultas = consultas.filter((c) => !String(c.id).startsWith('demo-c'));

        return { ...s, cuentas, consultas };
      },
      // Las acciones no se serializan; solo el estado persistente. `paywall`
      // es de la sesión: un refresh no debe reabrir el muro.
      partialize: (s) => Object.fromEntries(
        Object.entries(s).filter(([k, v]) => typeof v !== 'function' && k !== 'paywall'),
      ),
    },
  ),
);
