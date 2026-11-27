// Helpers puros de cobertura para los 35 roles de `catalogo.json`.
// No modifica `src/lib/mercado.js`: distingue entre los 4 roles con avisos
// detallados (`ROLES_MOTOR`) y los 31 roles con cobertura de catálogo
// (habilidades demandadas, ofertas por ciudad, sueldos y cursos reales).

import catalogo from '../data/catalogo.json' with { type: 'json' };
import { ROLES_MOTOR } from '../data/mercado.js';
import { cursosDe, rol as rolCatalogo, salarioDe } from './consultar.js';
import { MIN_MUESTRA, tieneSkill, totalDe } from './mercado.js';

export const esRolMotor = (rolId) => ROLES_MOTOR.includes(rolId);

export function rolesAgrupadosPorArea() {
  const porArea = new Map();
  for (const r of catalogo.roles) {
    const lista = porArea.get(r.area) ?? [];
    lista.push({
      id: r.id,
      nombre: r.nombre,
      area: r.area,
      ofertas: r.ofertas ?? 0,
      completo: esRolMotor(r.id),
    });
    porArea.set(r.area, lista);
  }
  return [...porArea.entries()]
    .map(([area, roles]) => ({
      area,
      roles: roles.sort((a, b) => Number(b.completo) - Number(a.completo) || b.ofertas - a.ofertas),
    }))
    .sort((a, b) => {
      const aComp = a.roles.some((r) => r.completo) ? 1 : 0;
      const bComp = b.roles.some((r) => r.completo) ? 1 : 0;
      return bComp - aComp || a.area.localeCompare(b.area, 'es');
    });
}

export function datosCatalogoRol(rolId, ciudades = []) {
  const r = rolCatalogo(rolId);
  if (!r) return null;
  const total = ciudades.length ? totalDe(rolId, ciudades) : (r.ofertas ?? 0);
  const ciudadPrincipal = ciudades.length === 1 ? ciudades[0] : null;
  const sal = salarioDe(r, ciudadPrincipal);
  return {
    id: r.id,
    nombre: r.nombre,
    area: r.area,
    completo: esRolMotor(r.id),
    habilidades: r.habilidades ?? [],
    total,
    salario: sal.n >= MIN_MUESTRA && sal.cifras ? sal.cifras : null,
    salarioAmbito: sal.ambito,
    cursos: cursosDe([r]),
    porCiudad: r.porCiudad ?? {},
  };
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

export function coincideSkillCatalogo(display, skills = []) {
  if (tieneSkill(display, skills)) return true;
  const objetivo = norm(display);
  return skills.some((k) => {
    const n = norm(k);
    return n === objetivo || (n.length >= 4 && objetivo.includes(n)) || (objetivo.length >= 4 && n.includes(objetivo));
  });
}

export function resumenCatalogo(rolId, skills = [], ciudades = []) {
  const datos = datosCatalogoRol(rolId, ciudades);
  if (!datos) {
    return {
      datos: null,
      tiene: [],
      faltan: [],
      pct: 0,
      totalOfertas: 0,
      suficiente: false,
      salario: null,
      cursos: [],
    };
  }
  const habs = datos.habilidades;
  const tiene = habs.filter((h) => coincideSkillCatalogo(h.k, skills));
  const faltan = habs.filter((h) => !coincideSkillCatalogo(h.k, skills));
  const pesoTotal = habs.reduce((a, h) => a + (h.pct || 0), 0);
  const pesoTiene = tiene.reduce((a, h) => a + (h.pct || 0), 0);
  const pct = pesoTotal > 0 ? Math.round((pesoTiene / pesoTotal) * 100) : 0;
  return {
    datos,
    tiene,
    faltan,
    pct,
    totalOfertas: datos.total,
    suficiente: datos.total >= MIN_MUESTRA,
    salario: datos.salario,
    cursos: datos.cursos,
  };
}
