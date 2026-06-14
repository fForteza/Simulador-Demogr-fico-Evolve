// Motor actuarial.
//
// OWID no publica tablas de mortalidad por edad (q_x). Aquí construimos una
// tabla de mortalidad PARAMÉTRICA y la CALIBRAMOS para que su esperanza de
// vida al nacer coincida con la cifra real de OWID del país/año elegido.
//
// Forma base del riesgo instantáneo de muerte (fuerza de mortalidad):
//   mu(x) = A + B*c^x + I*exp(-x/s)
//     A        -> componente de Makeham (riesgo de fondo, accidentes)
//     B*c^x    -> componente de Gompertz (senescencia, sube con la edad)
//     I*exp()  -> sobre-mortalidad infantil en los primeros años
//
// Calibración: escalamos toda la fuerza de mortalidad por un factor k
//   mu_k(x) = k * mu(x)
// y buscamos k (bisección) tal que la esperanza de vida resultante = objetivo.
// Subir k baja la esperanza de vida y viceversa, de forma monótona.

export const MAX_AGE = 120;

export const BASE = { A: 0.0002, B: 0.00004, c: 1.10, I: 0.022, s: 1.4 };

function baseMu(x) {
  return BASE.A + BASE.B * Math.pow(BASE.c, x) + BASE.I * Math.exp(-x / BASE.s);
}

// Construye la tabla con un factor de escala k dado.
function tableForK(k) {
  const rows = [];
  let lx = 100000;
  for (let x = 0; x <= MAX_AGE; x++) {
    const mu = k * baseMu(x);
    let qx = 1 - Math.exp(-mu);
    if (x === MAX_AGE) qx = 1; // cierre de la tabla
    const dx = lx * qx;
    rows.push({ age: x, qx, lx, dx });
    lx = lx - dx;
    if (lx < 1e-6) lx = 0;
  }
  return rows;
}

// Esperanza de vida al nacer a partir de la tabla.
function lifeExpectancy(rows, fromAge = 0) {
  const l0 = rows[fromAge].lx;
  if (l0 <= 0) return 0;
  let sumL = 0;
  for (let x = fromAge; x < rows.length - 1; x++) {
    sumL += (rows[x].lx + rows[x + 1].lx) / 2; // L_x ~ media de extremos
  }
  return sumL / l0;
}

// Tabla calibrada a una esperanza de vida objetivo (al nacer).
export function buildLifeTable(targetE0) {
  let lo = 0.05, hi = 30;
  let rows = tableForK(1);
  for (let iter = 0; iter < 60; iter++) {
    const mid = (lo + hi) / 2;
    rows = tableForK(mid);
    const e0 = lifeExpectancy(rows);
    if (Math.abs(e0 - targetE0) < 0.01) break;
    // más k => menor e0
    if (e0 > targetE0) lo = mid; else hi = mid;
  }
  // añade e_x (esperanza de vida residual) a cada edad
  for (let x = 0; x < rows.length; x++) rows[x].ex = lifeExpectancy(rows, x);
  return rows;
}

// Probabilidad de sobrevivir t años desde la edad x: t_p_x = l_{x+t}/l_x
function tpx(rows, x, t) {
  const a = rows[x]?.lx ?? 0;
  const b = rows[x + t]?.lx ?? 0;
  return a > 0 ? b / a : 0;
}

// Renta vitalicia anticipada unitaria (ä_x): paga 1 al principio de cada año
// mientras la persona vive. i = tipo de interés técnico anual (ej. 0.02).
export function annuityDue(rows, x, i) {
  const v = 1 / (1 + i);
  let sum = 0;
  for (let t = 0; x + t < rows.length; t++) {
    sum += Math.pow(v, t) * tpx(rows, x, t);
  }
  return sum;
}

// Seguro de vida entero unitario (A_x): valor actual de pagar 1 al final del
// año de fallecimiento.
export function wholeLifeInsurance(rows, x, i) {
  const v = 1 / (1 + i);
  let sum = 0;
  for (let t = 0; x + t < rows.length; t++) {
    const surv = tpx(rows, x, t);
    const q = rows[x + t].qx;
    sum += Math.pow(v, t + 1) * surv * q;
  }
  return sum;
}

// Seguro temporal a n años (term life), unitario.
export function termInsurance(rows, x, i, n) {
  const v = 1 / (1 + i);
  let sum = 0;
  for (let t = 0; t < n && x + t < rows.length; t++) {
    const surv = tpx(rows, x, t);
    const q = rows[x + t].qx;
    sum += Math.pow(v, t + 1) * surv * q;
  }
  return sum;
}
