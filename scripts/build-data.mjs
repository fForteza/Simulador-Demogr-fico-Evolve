// Procesa los CSV descargados de Our World in Data (OWID) y genera un JSON
// curado y compacto para la app. Ejecutar: node scripts/build-data.mjs
//
// Fuentes (OWID, dominio público / CC-BY):
//   life-expectancy            -> esperanza de vida al nacer
//   children-born-per-woman    -> tasa de fecundidad total (Gapminder + UN)
//   child-mortality            -> mortalidad de menores de 5 años (%)
//   population                 -> población total
//   age-dependency-ratio-old   -> tasa de dependencia de la vejez (% pob. activa)
//   median-age                 -> edad mediana
//   population-by-broad-age-group -> estructura por grandes grupos de edad
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

// Nombres en español para los países destacados (el resto usa el nombre OWID).
const ES_NAMES = {
  OWID_WRL: 'Mundo', ESP: 'España', JPN: 'Japón', KOR: 'Corea del Sur',
  NGA: 'Nigeria', USA: 'Estados Unidos', CHN: 'China', IND: 'India',
  DEU: 'Alemania', SWE: 'Suecia', ITA: 'Italia', NER: 'Níger',
  FRA: 'Francia', GBR: 'Reino Unido', MEX: 'México', BRA: 'Brasil',
  ARG: 'Argentina', PRT: 'Portugal', RUS: 'Rusia', MAR: 'Marruecos',
};

// Países = todas las entidades OWID con código ISO de 3 letras + Mundo.
const COUNTRIES = {};
for (const r of parseCSV(readFileSync(`${ROOT}/life-expectancy.csv`, 'utf8'))) {
  const [entity, code] = r;
  if (code === 'OWID_WRL') COUNTRIES.OWID_WRL = 'Mundo';
  else if (/^[A-Z]{3}$/.test(code)) COUNTRIES[code] = ES_NAMES[code] || entity;
}

function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    // columnas simples: Entity,Code,Year,Value[,Value2]
    const parts = lines[i].split(',');
    rows.push(parts);
  }
  return rows;
}

function load(slug) {
  return parseCSV(readFileSync(`${ROOT}/${slug}.csv`, 'utf8'));
}

// Mantiene el dato si: año < 1950 múltiplo de 10, o año >= 1950 (anual).
function keepYear(y) {
  return y >= 1950 ? true : y % 10 === 0;
}

// Series simples (una columna de valor en índice 3)
function series(slug, valueIdx = 3) {
  const out = {}; // code -> { year: value }
  for (const r of load(slug)) {
    const code = r[1];
    if (!COUNTRIES[code]) continue;
    const year = Number(r[2]);
    if (!Number.isFinite(year) || !keepYear(year)) continue;
    const cell = r[valueIdx];
    if (cell == null || cell === '') continue; // Number('') === 0: hay que descartarlo
    const v = Number(cell);
    if (!Number.isFinite(v)) continue;
    (out[code] ||= {})[year] = v;
  }
  return out;
}

const lifeExp = series('life-expectancy');
const fertility = series('children-born-per-woman');
const childMort = series('child-mortality');
const population = series('population');
const oldDep = series('age-dependency-ratio-old');
const medianAge = series('median-age');

// Estructura por edad: Ages 65+, 25-64, 15-24, 5-14, Under-5s (idx 3..7)
const ageStruct = {};
for (const r of load('population-by-broad-age-group')) {
  const code = r[1];
  if (!COUNTRIES[code]) continue;
  const year = Number(r[2]);
  if (!Number.isFinite(year) || !keepYear(year)) continue;
  const o65 = Number(r[3]), a2564 = Number(r[4]), a1524 = Number(r[5]),
        a514 = Number(r[6]), u5 = Number(r[7]);
  if (![o65, a2564, a1524, a514, u5].every(Number.isFinite)) continue;
  (ageStruct[code] ||= {})[year] = { o65, a2564, a1524, a514, u5 };
}

const dataset = {
  meta: {
    source: 'Our World in Data (OWID)',
    generated: new Date().toISOString().slice(0, 10),
    note: 'Datos < 1950 muestreados por década; >= 1950 anuales.',
  },
  countries: COUNTRIES,
  metrics: {
    lifeExp: { label: 'Esperanza de vida al nacer', unit: 'años', data: lifeExp },
    fertility: { label: 'Fecundidad (hijos por mujer)', unit: 'hijos', data: fertility },
    childMort: { label: 'Mortalidad menores de 5 años', unit: '%', data: childMort },
    population: { label: 'Población total', unit: 'personas', data: population },
    oldDep: { label: 'Dependencia de la vejez', unit: '% pob. activa', data: oldDep },
    medianAge: { label: 'Edad mediana', unit: 'años', data: medianAge },
  },
  ageStructure: ageStruct,
};

writeFileSync(`${ROOT}/src/data/demographics.json`, JSON.stringify(dataset));
const kb = (JSON.stringify(dataset).length / 1024).toFixed(0);
console.log(`OK -> src/data/demographics.json (${kb} KB, ${Object.keys(COUNTRIES).length} países)`);

// --- Provincias de España (INE, tabla 1485: esperanza de vida al nacimiento) ---
const INE_FILE = `${ROOT}/ine_le_prov_full.json`;
if (existsSync(INE_FILE)) {
  const raw = JSON.parse(readFileSync(INE_FILE, 'utf8'));
  const SEX = { 'Ambos sexos': 'ambos', 'Varones': 'hombres', 'Mujeres': 'mujeres' };
  const data = {};
  for (const serie of raw) {
    const parts = serie.Nombre.split('.').map((s) => s.trim());
    const prov = parts[1];
    const sex = SEX[parts[2]];
    if (!prov || !sex) continue;
    (data[prov] ||= { ambos: {}, hombres: {}, mujeres: {} });
    for (const d of serie.Data) {
      if (Number.isFinite(d.Valor)) data[prov][sex][d.Anyo] = d.Valor;
    }
  }
  const provinces = Object.keys(data).sort((a, b) => a.localeCompare(b, 'es'));
  const provDataset = {
    meta: {
      source: 'INE · Esperanza de vida al nacimiento por provincia y sexo (tabla 1485)',
      url: 'https://www.ine.es/jaxiT3/Tabla.htm?t=1485',
      generated: new Date().toISOString().slice(0, 10),
    },
    provinces,
    data,
  };
  writeFileSync(`${ROOT}/src/data/provinces.json`, JSON.stringify(provDataset));
  const pkb = (JSON.stringify(provDataset).length / 1024).toFixed(0);
  console.log(`OK -> src/data/provinces.json (${pkb} KB, ${provinces.length} provincias)`);
} else {
  console.log('AVISO: no se encontró ine_le_prov_full.json; provincias no generadas.');
}

// --- Natalidad por edad de la madre (INE, tabla 1406; España, por 1.000 mujeres) ---
const FEC_FILE = `${ROOT}/ine_fec_full.json`;
if (existsSync(FEC_FILE)) {
  const raw = JSON.parse(readFileSync(FEC_FILE, 'utf8'));
  // Solo el total nacional por edad simple (sin orden de nacimiento ni nacionalidad).
  const totals = raw.filter((s) => {
    const p = s.Nombre.split('.').map((x) => x.trim()).filter(Boolean);
    return p.length === 3 && p[1] === 'Total Nacional';
  });
  const data = {}; // year -> { age: rate }
  const ageSet = new Set();
  for (const s of totals) {
    const lbl = s.Nombre.split('.')[2];
    const age = Number((lbl.match(/\d+/) || [])[0]);
    if (!Number.isFinite(age)) continue;
    ageSet.add(age);
    for (const d of s.Data) {
      if (Number.isFinite(d.Valor)) (data[d.Anyo] ||= {})[age] = d.Valor;
    }
  }
  const natDataset = {
    meta: {
      source: 'INE · Tasas de fecundidad por edad de la madre (tabla 1406), España',
      url: 'https://www.ine.es/jaxiT3/Tabla.htm?t=1406',
      unit: 'nacimientos por 1.000 mujeres',
      generated: new Date().toISOString().slice(0, 10),
    },
    ages: [...ageSet].sort((a, b) => a - b),
    years: Object.keys(data).map(Number).sort((a, b) => a - b),
    data,
  };
  writeFileSync(`${ROOT}/src/data/natality.json`, JSON.stringify(natDataset));
  const nkb = (JSON.stringify(natDataset).length / 1024).toFixed(0);
  console.log(`OK -> src/data/natality.json (${nkb} KB, ${natDataset.years.length} años)`);
} else {
  console.log('AVISO: no se encontró ine_fec_full.json; natalidad no generada.');
}
