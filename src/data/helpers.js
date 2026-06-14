import dataset from './demographics.json';
import provincesData from './provinces.json';
import natalityData from './natality.json';
import { COUNTRY_NAMES_ES } from './countryNamesES.js';

const PALETTE = {
  OWID_WRL: '#9aa7b4', ESP: '#ff6b6b', JPN: '#4c9aff', KOR: '#ffb454',
  NGA: '#51cf66', USA: '#cc5de8', CHN: '#ff922b', IND: '#20c997',
  DEU: '#fcc419', SWE: '#74c0fc', ITA: '#f783ac', NER: '#a9e34b',
};

// Color estable para cualquier país/provincia (paleta fija o HSL por hash).
export function colorFor(code) {
  if (PALETTE[code]) return PALETTE[code];
  let h = 0;
  for (let i = 0; i < code.length; i++) h = (h * 31 + code.charCodeAt(i)) % 360;
  return `hsl(${h}, 65%, 62%)`;
}

// Compatibilidad: COLORS[code] devuelve el color (con fallback).
export const COLORS = new Proxy(PALETTE, { get: (t, k) => t[k] || colorFor(String(k)) });

// Países que aparecen como acceso rápido / selección por defecto.
export const CURATED = ['OWID_WRL', 'ESP', 'JPN', 'KOR', 'NGA', 'USA', 'CHN', 'IND', 'DEU', 'SWE', 'ITA', 'NER'];

export const COUNTRIES = dataset.countries;

// Nombre del país en español (con respaldo al nombre del dataset si faltara).
export function countryName(code) {
  return COUNTRY_NAMES_ES[code] || COUNTRIES[code] || code;
}

// Opciones para los desplegables de país: España primero y el resto en orden
// alfabético español. Por defecto se excluye el agregado "Mundo".
export function countryOptions({ includeWorld = false } = {}) {
  return Object.keys(COUNTRIES)
    .filter((c) => includeWorld || c !== 'OWID_WRL')
    .map((c) => [c, countryName(c)])
    .sort((a, b) => {
      if (a[0] === 'ESP') return -1;
      if (b[0] === 'ESP') return 1;
      return a[1].localeCompare(b[1], 'es');
    });
}

// --- Provincias de España (INE) ---
export const PROVINCES = provincesData.provinces;
export const PROVINCES_META = provincesData.meta;

// Comunidad autónoma de cada provincia (todas, también las uniprovinciales).
const PROVINCE_CA = {
  'Almería': 'Andalucía', 'Cádiz': 'Andalucía', 'Córdoba': 'Andalucía',
  'Granada': 'Andalucía', 'Huelva': 'Andalucía', 'Jaén': 'Andalucía',
  'Málaga': 'Andalucía', 'Sevilla': 'Andalucía',
  'Huesca': 'Aragón', 'Teruel': 'Aragón', 'Zaragoza': 'Aragón',
  'Asturias': 'Principado de Asturias',
  'Balears (Illes)': 'Illes Balears',
  'Palmas (Las)': 'Canarias', 'Santa Cruz de Tenerife': 'Canarias',
  'Cantabria': 'Cantabria',
  'Albacete': 'Castilla-La Mancha', 'Ciudad Real': 'Castilla-La Mancha',
  'Cuenca': 'Castilla-La Mancha', 'Guadalajara': 'Castilla-La Mancha',
  'Toledo': 'Castilla-La Mancha',
  'Ávila': 'Castilla y León', 'Burgos': 'Castilla y León', 'León': 'Castilla y León',
  'Palencia': 'Castilla y León', 'Salamanca': 'Castilla y León',
  'Segovia': 'Castilla y León', 'Soria': 'Castilla y León',
  'Valladolid': 'Castilla y León', 'Zamora': 'Castilla y León',
  'Barcelona': 'Cataluña', 'Girona': 'Cataluña', 'Lleida': 'Cataluña',
  'Tarragona': 'Cataluña',
  'Alicante/Alacant': 'Comunitat Valenciana', 'Castellón/Castelló': 'Comunitat Valenciana',
  'Valencia/València': 'Comunitat Valenciana',
  'Badajoz': 'Extremadura', 'Cáceres': 'Extremadura',
  'Coruña (A)': 'Galicia', 'Lugo': 'Galicia', 'Ourense': 'Galicia',
  'Pontevedra': 'Galicia',
  'Madrid': 'Comunidad de Madrid',
  'Murcia': 'Región de Murcia',
  'Navarra': 'Comunidad Foral de Navarra',
  'Álava': 'País Vasco', 'Guipúzcoa': 'País Vasco', 'Vizcaya': 'País Vasco',
  'Rioja (La)': 'La Rioja',
  'Ceuta': 'Ceuta', 'Melilla': 'Melilla',
};

// Provincias agrupadas por comunidad autónoma, ordenadas alfabéticamente
// (la CA y, dentro, las provincias). Devuelve [[ca, [provincia, ...]], ...].
export function provinceGroups() {
  const byCA = {};
  for (const p of PROVINCES) {
    const ca = PROVINCE_CA[p] || 'Otras';
    (byCA[ca] ||= []).push(p);
  }
  return Object.entries(byCA)
    .map(([ca, ps]) => [ca, ps.sort((a, b) => a.localeCompare(b, 'es'))])
    .sort((a, b) => a[0].localeCompare(b[0], 'es'));
}

// Esperanza de vida de una provincia para sexo ('ambos'|'hombres'|'mujeres') y año (más cercano).
export function provinceLE(prov, sex, year) {
  const obj = provincesData.data[prov]?.[sex];
  if (!obj) return null;
  if (obj[year] != null) return obj[year];
  const years = Object.keys(obj).map(Number).sort((a, b) => a - b);
  let best = null, bestD = Infinity;
  for (const y of years) { const d = Math.abs(y - year); if (d < bestD) { bestD = d; best = y; } }
  return best == null ? null : obj[best];
}

export function provinceSeries(prov, sex) {
  const obj = provincesData.data[prov]?.[sex];
  if (!obj) return [];
  return Object.keys(obj).map(Number).sort((a, b) => a - b).map((y) => [y, obj[y]]);
}

// Media (no ponderada) de la esperanza de vida de todas las provincias para un
// sexo/año. Sirve de referencia nacional coherente con el sexo, ya que el INE
// no publica un total nacional por sexo en esta tabla.
export function provinceMeanLE(sex, year) {
  let sum = 0, n = 0;
  for (const p of PROVINCES) {
    const v = provinceLE(p, sex, year);
    if (v != null) { sum += v; n++; }
  }
  return n ? sum / n : null;
}

// Provincias con menor y mayor esperanza de vida (= curva de supervivencia más
// baja y más alta) para un sexo/año dados.
export function provinceExtremesLE(sex, year) {
  let min = null, max = null;
  for (const p of PROVINCES) {
    const v = provinceLE(p, sex, year);
    if (v == null) continue;
    if (!min || v < min.le) min = { prov: p, le: v };
    if (!max || v > max.le) max = { prov: p, le: v };
  }
  return { min, max };
}

// --- Natalidad por edad de la madre (INE, España) ---
export const NATALITY_META = natalityData.meta;
export const NATALITY_YEARS = natalityData.years;
export const NATALITY_AGES = natalityData.ages;

// Curva [[edad, tasa]] de fecundidad para un año dado.
export function natalityCurve(year) {
  const obj = natalityData.data[year];
  if (!obj) return [];
  return NATALITY_AGES.map((a) => [a, obj[a]]).filter(([, v]) => v != null);
}
export const METRICS = dataset.metrics;
export const META = dataset.meta;
export const AGE = dataset.ageStructure;

// Devuelve [[year, value], ...] ordenado para una métrica/país.
export function getSeries(metricKey, code) {
  const m = METRICS[metricKey];
  const obj = m?.data?.[code];
  if (!obj) return [];
  return Object.keys(obj)
    .map(Number)
    .sort((a, b) => a - b)
    .map((y) => [y, obj[y]]);
}

// Valor más cercano <= year (o el más próximo) para una métrica/país.
export function valueAt(metricKey, code, year) {
  const obj = METRICS[metricKey]?.data?.[code];
  if (!obj) return null;
  if (obj[year] != null) return obj[year];
  const years = Object.keys(obj).map(Number).sort((a, b) => a - b);
  let best = null, bestD = Infinity;
  for (const y of years) { const d = Math.abs(y - year); if (d < bestD) { bestD = d; best = y; } }
  return best == null ? null : obj[best];
}

export function ageAt(code, year) {
  const obj = AGE[code];
  if (!obj) return null;
  if (obj[year]) return obj[year];
  const years = Object.keys(obj).map(Number).sort((a, b) => a - b);
  let best = null, bestD = Infinity;
  for (const y of years) { const d = Math.abs(y - year); if (d < bestD) { bestD = d; best = y; } }
  return best == null ? null : obj[best];
}

export const fmtNum = (v) => {
  if (v == null || Number.isNaN(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1e9) return (v / 1e9).toFixed(2) + ' MM';
  if (a >= 1e6) return (v / 1e6).toFixed(1) + ' M';
  if (a >= 1e3) return (v / 1e3).toFixed(0) + ' mil';
  if (a >= 10) return v.toFixed(0);
  return v.toFixed(2);
};

export const fmtDec = (v) => (v == null || Number.isNaN(v) ? '—' : v.toFixed(1));
