import React, { useState } from 'react';
import LineChart from './LineChart.jsx';
import Collapsible from './Collapsible.jsx';
import NumberSlider from './NumberSlider.jsx';
import { COLORS, getSeries, valueAt, ageAt, fmtDec, fmtNum, countryName, countryOptions } from '../data/helpers.js';

const AGE_GROUPS = [
  { key: 'u5', label: '0–4', color: '#74c0fc' },
  { key: 'a514', label: '5–14', color: '#4c9aff' },
  { key: 'a1524', label: '15–24', color: '#51cf66' },
  { key: 'a2564', label: '25–64', color: '#ffb454' },
  { key: 'o65', label: '65+', color: '#ff6b6b' },
];

export default function ActuarialTab() {
  const [code, setCode] = useState('ESP');
  const [year, setYear] = useState(2023);

  const le = valueAt('lifeExp', code, year);
  const med = valueAt('medianAge', code, year);
  const dep = valueAt('oldDep', code, year);
  const fert = valueAt('fertility', code, year);
  const ages = ageAt(code, year);

  let total = 0, share65 = null, shareU15 = null;
  if (ages) {
    total = AGE_GROUPS.reduce((s, g) => s + ages[g.key], 0);
    share65 = (ages.o65 / total) * 100;
    shareU15 = ((ages.u5 + ages.a514) / total) * 100;
  }

  const depSeries = [
    { code, name: countryName(code), color: COLORS[code], points: getSeries('oldDep', code) },
    { code: 'OWID_WRL', name: 'Mundo', color: COLORS.OWID_WRL, points: getSeries('oldDep', 'OWID_WRL') },
  ].filter((s) => s.points.length);

  const medSeries = [
    { code, name: countryName(code), color: COLORS[code], points: getSeries('medianAge', code) },
    { code: 'OWID_WRL', name: 'Mundo', color: COLORS.OWID_WRL, points: getSeries('medianAge', 'OWID_WRL') },
  ].filter((s) => s.points.length);

  return (
    <>
      <div className="panel">
        <h2>Vista actuarial · riesgo de longevidad y envejecimiento</h2>
        <p className="sub">Indicadores relevantes para seguros de vida, rentas vitalicias y pensiones.</p>
        <div className="controls">
          <div className="field">
            <label>País</label>
            <select value={code} onChange={(e) => setCode(e.target.value)}>
              {countryOptions().map(([c, n]) => (
                <option key={c} value={c}>{n}</option>
              ))}
            </select>
          </div>
          <NumberSlider label="Año" min={1950} max={2023} value={year} onChange={setYear} minWidth={240} />
        </div>
      </div>

      <div className="panel">
        <h2>Indicadores clave — {countryName(code)} ({year})</h2>
        <div className="stat-grid">
          <div className="stat"><div className="k">Esperanza de vida al nacer</div><div className="v">{fmtDec(le)} <small>años</small></div></div>
          <div className="stat"><div className="k">Edad mediana</div><div className="v">{fmtDec(med)} <small>años</small></div></div>
          <div className="stat"><div className="k">Dependencia vejez</div><div className="v">{fmtDec(dep)} <small>%</small></div></div>
          <div className="stat"><div className="k">Población 65+</div><div className="v">{fmtDec(share65)} <small>%</small></div></div>
          <div className="stat"><div className="k">Fecundidad</div><div className="v">{fmtDec(fert)} <small>hijos</small></div></div>
        </div>
        <p className="note" style={{ marginTop: 12 }}>
          <strong>Dependencia de la vejez</strong> = personas 65+ por cada 100 en edad de trabajar (15–64).
          Es el indicador central para la sostenibilidad de pensiones y el coste de las rentas vitalicias:
          cuanto más alto, más años de pago esperado por cotizante.
        </p>
      </div>

      <div className="panel">
        <h2>Estructura por edad — {countryName(code)} ({year})</h2>
        <p className="sub">Reparto de la población por grandes grupos. {total ? `Total ≈ ${fmtNum(total)} personas.` : ''}</p>
        {ages ? AGE_GROUPS.slice().reverse().map((g) => {
          const pct = (ages[g.key] / total) * 100;
          return (
            <div className="pyramid-row" key={g.key}>
              <span className="lbl">{g.label}</span>
              <span className="bar-wrap"><span className="bar" style={{ width: `${pct}%`, background: g.color }} /></span>
              <span className="val">{pct.toFixed(1)}%</span>
            </div>
          );
        }) : <p className="note">Sin datos de estructura por edad para este año.</p>}
        {share65 != null && (
          <div className={`callout ${share65 >= 20 ? 'warn' : ''}`} style={{ marginTop: 14 }}>
            {share65 >= 20
              ? `Población envejecida: ${share65.toFixed(0)}% tiene 65+ y solo ${shareU15.toFixed(0)}% es menor de 15. Cartera con alto riesgo de longevidad y presión sobre rentas vitalicias / pensiones.`
              : `Población aún joven: ${shareU15.toFixed(0)}% es menor de 15 frente a ${share65.toFixed(0)}% de 65+. Mayor exposición a mortalidad temprana que a riesgo de longevidad.`}
          </div>
        )}
      </div>

      <Collapsible title="Evolución de la dependencia de la vejez">
        <p className="sub">{countryName(code)} vs. media mundial. Personas 65+ por cada 100 en edad de trabajar.</p>
        {depSeries.length ? <LineChart series={depSeries} unit="%" height={300} fmt={fmtDec} /> : <p className="note">Sin datos.</p>}
      </Collapsible>

      <Collapsible title="Evolución de la edad mediana">
        <p className="sub">{countryName(code)} vs. media mundial.</p>
        {medSeries.length ? <LineChart series={medSeries} unit="años" height={300} fmt={fmtDec} /> : <p className="note">Sin datos.</p>}
      </Collapsible>
    </>
  );
}
