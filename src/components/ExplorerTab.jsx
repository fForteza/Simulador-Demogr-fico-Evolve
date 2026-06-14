import React, { useMemo, useState } from 'react';
import LineChart from './LineChart.jsx';
import CountryChips from './CountryChips.jsx';
import Collapsible from './Collapsible.jsx';
import NumberSlider from './NumberSlider.jsx';
import {
  COLORS, METRICS, getSeries, valueAt, fmtNum, fmtDec, countryName,
  NATALITY_META, NATALITY_YEARS, natalityCurve,
} from '../data/helpers.js';
import { buildLifeTable } from '../data/actuarial.js';

const METRIC_KEYS = ['lifeExp', 'fertility', 'childMort', 'population'];
const NAT_MIN = NATALITY_YEARS[0];
const NAT_MAX = NATALITY_YEARS.at(-1);

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export default function ExplorerTab() {
  const [metric, setMetric] = useState('lifeExp');
  const [selected, setSelected] = useState(['OWID_WRL', 'ESP', 'JPN', 'NGA', 'KOR']);
  const [mortYear, setMortYear] = useState(2023);
  const [natYear, setNatYear] = useState(NAT_MAX);
  // Rango de años visible en la serie temporal (null = rango completo disponible).
  const [yrFrom, setYrFrom] = useState(null);
  const [yrTo, setYrTo] = useState(null);
  const log = metric === 'population';

  function toggle(code) {
    setSelected((s) => (s.includes(code) ? s.filter((c) => c !== code) : [...s, code]));
  }

  // 1) Series temporales (completas) y límites de años disponibles
  const tsAll = selected.map((code) => ({
    code, name: countryName(code), color: COLORS[code], points: getSeries(metric, code),
  })).filter((s) => s.points.length);
  const m = METRICS[metric];
  const fmt = metric === 'population' ? fmtNum : fmtDec;

  const tsBounds = useMemo(() => {
    let lo = Infinity, hi = -Infinity;
    for (const s of tsAll) for (const [x] of s.points) { if (x < lo) lo = x; if (x > hi) hi = x; }
    return Number.isFinite(lo) ? [lo, hi] : null;
  }, [tsAll]);

  // Rango efectivo (acotado a los límites disponibles) y series recortadas a él.
  const from = tsBounds ? clamp(yrFrom ?? tsBounds[0], tsBounds[0], tsBounds[1]) : 0;
  const to = tsBounds ? clamp(yrTo ?? tsBounds[1], tsBounds[0], tsBounds[1]) : 0;
  const tsSeries = tsAll.map((s) => ({
    ...s, points: s.points.filter(([x]) => x >= from && x <= to),
  })).filter((s) => s.points.length);

  // 2) Mortalidad vs edad (q_x del modelo calibrado), en % y escala lineal
  const mortSeries = useMemo(() => selected.map((code) => {
    const e0 = valueAt('lifeExp', code, mortYear);
    if (!e0) return null;
    const t = buildLifeTable(e0);
    return {
      code, name: countryName(code), color: COLORS[code],
      points: t.map((r) => [r.age, r.qx * 100]), // probabilidad de morir, en %
    };
  }).filter(Boolean), [selected, mortYear]);
  const fmtPct = (v) => (v >= 10 ? v.toFixed(0) : v.toFixed(1));

  // 3) Natalidad por edad de la madre (España, INE) para el año seleccionado, en %
  // INE da la tasa por 1.000 mujeres; /10 -> % de mujeres de esa edad con un hijo ese año.
  const natSeries = useMemo(() => {
    const points = natalityCurve(natYear).map(([age, rate]) => [age, rate / 10]);
    return points.length ? [{ code: `nat${natYear}`, name: String(natYear), color: '#ffb454', points }] : [];
  }, [natYear]);

  return (
    <>
      <div className="panel">
        <h2>Tendencias históricas</h2>
        <p className="sub">Selecciona indicador y países. Pasa el ratón por la gráfica para ver valores año a año.</p>
        <div className="controls">
          <div className="field">
            <label>Indicador</label>
            <select value={metric} onChange={(e) => { setMetric(e.target.value); setYrFrom(null); setYrTo(null); }}>
              {METRIC_KEYS.map((k) => <option key={k} value={k}>{METRICS[k].label}</option>)}
            </select>
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <CountryChips selected={selected} onToggle={toggle} />
        </div>
      </div>

      <Collapsible title={<>{m.label} <small style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 14 }}>({m.unit}{log ? ', escala log' : ''})</small></>}>
        <p className="sub">Evolución en el tiempo. Fuente: Our World in Data.</p>
        {tsBounds && (
          <div className="controls" style={{ marginBottom: 12 }}>
            <NumberSlider label="Desde" min={tsBounds[0]} max={tsBounds[1]} value={from}
                          onChange={(v) => setYrFrom(Math.min(v, to))} />
            <NumberSlider label="Hasta" min={tsBounds[0]} max={tsBounds[1]} value={to}
                          onChange={(v) => setYrTo(Math.max(v, from))} />
          </div>
        )}
        {tsSeries.length ? <LineChart series={tsSeries} unit="" height={360} log={log} fmt={fmt} />
          : <p className="note">Selecciona al menos un país.</p>}
        <div className="legend">
          {tsSeries.map((s) => <span key={s.code}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      </Collapsible>

      <Collapsible title={<>Mortalidad vs edad <small style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 14 }}>(q<sub>x</sub>, %)</small></>}>
        <p className="sub">
          Probabilidad de morir a cada edad (%), de los mismos países seleccionados. Se mantiene
          baja durante casi toda la vida y se dispara en las edades avanzadas.
        </p>
        <div className="controls" style={{ marginBottom: 12 }}>
          <NumberSlider label="Año" min={1950} max={2023} value={mortYear} onChange={setMortYear} minWidth={240} />
        </div>
        {mortSeries.length ? (
          <LineChart
            series={mortSeries} unit="%" height={340} fmt={fmtPct}
            yDomain={[0, 100]} yGridStep={20} yLabelStep={10} yFmt={(v) => v.toFixed(0)}
            xMaxLabel="> 120"
          />
        ) : <p className="note">Selecciona al menos un país.</p>}
        <div className="legend">
          {mortSeries.map((s) => <span key={s.code}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
        </div>
        <p className="note" style={{ marginTop: 8 }}>
          Modelo de mortalidad (Makeham + Gompertz + sobre-mortalidad infantil) calibrado a la
          esperanza de vida real de cada país/año.
        </p>
      </Collapsible>

      <Collapsible title={<>Natalidad vs edad de la madre <small style={{ color: 'var(--muted)', fontWeight: 400, fontSize: 14 }}>(España, %)</small></>}>
        <p className="sub">
          Porcentaje de mujeres de cada edad que tienen un hijo en el año seleccionado.
          Fuente: {NATALITY_META.source}.
        </p>
        <div className="controls" style={{ marginBottom: 12 }}>
          <NumberSlider label="Año" min={NAT_MIN} max={NAT_MAX} value={natYear} onChange={setNatYear} minWidth={240} />
        </div>
        {natSeries.length ? <LineChart series={natSeries} unit="%" height={340} fmt={(v) => v.toFixed(1)} />
          : <p className="note">Sin datos.</p>}
        <div className="callout" style={{ marginTop: 12 }}>
          Mueve el año para ver el cambio social: en 1975 el pico de natalidad estaba sobre los
          25 años; hoy es más bajo y se ha desplazado hacia los 32–34. Es el efecto de la educación
          y la incorporación de la mujer al trabajo: la maternidad se retrasa y se reduce.
        </div>
      </Collapsible>
    </>
  );
}
