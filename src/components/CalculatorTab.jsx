import React, { useMemo, useState } from 'react';
import LineChart from './LineChart.jsx';
import NumberSlider from './NumberSlider.jsx';
import { COLORS, colorFor, valueAt, fmtDec, provinceLE, provinceMeanLE, provinceExtremesLE, countryName, countryOptions, provinceGroups } from '../data/helpers.js';
import { buildLifeTable, annuityDue, wholeLifeInsurance, termInsurance } from '../data/actuarial.js';

const euro = (v) => (v == null || Number.isNaN(v))
  ? '—'
  : new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);

const SEX_LABEL = { ambos: 'Ambos sexos', hombres: 'Hombres', mujeres: 'Mujeres' };

export default function CalculatorTab() {
  const [code, setCode] = useState('ESP');
  const [province, setProvince] = useState('');
  const [province2, setProvince2] = useState('');
  const [sex, setSex] = useState('ambos');
  const [year, setYear] = useState(2023);
  const [age, setAge] = useState(65);
  const [iPct, setIPct] = useState(2);
  const [capital, setCapital] = useState(100000);
  const [term, setTerm] = useState(20);

  const i = iPct / 100;

  // Lista de regiones a calcular/comparar. En España: provincia(s) elegidas + España de referencia.
  const { regions, primary } = useMemo(() => {
    const metricsFor = (e0) => {
      if (!e0) return null;
      const t = buildLifeTable(e0);
      const ax = annuityDue(t, age, i);
      const Ax = wholeLifeInsurance(t, age, i);
      const nAx = termInsurance(t, age, i, term);
      return {
        e0, table: t, ex: t[age]?.ex ?? null, ax, Ax, nAx,
        annualIncome: capital / ax, monthlyIncome: capital / ax / 12,
        wholePremium: capital * Ax / ax, termPremium: capital * nAx / ax,
      };
    };
    const make = (name, color, e0) => ({ name, color, m: metricsFor(e0) });

    let list = [];
    if (code === 'ESP') {
      if (province) list.push(make(`${province} (${SEX_LABEL[sex]})`, colorFor(province), provinceLE(province, sex, year)));
      if (province2 && province2 !== province) list.push(make(`${province2} (${SEX_LABEL[sex]})`, colorFor(province2), provinceLE(province2, sex, year)));
      // Referencia nacional coherente con el sexo: total OWID para "ambos";
      // para hombres/mujeres, media provincial (el INE no da total nacional por sexo).
      const nationalE0 = sex === 'ambos' ? valueAt('lifeExp', 'ESP', year) : provinceMeanLE(sex, year);
      const nationalName = sex === 'ambos' ? 'España' : `España (media prov., ${SEX_LABEL[sex].toLowerCase()})`;
      list.push(make(nationalName, COLORS.ESP, nationalE0));
    } else {
      list.push(make(countryName(code), COLORS[code], valueAt('lifeExp', code, year)));
    }
    list = list.filter((r) => r.m);
    return { regions: list, primary: list[0] || null };
  }, [code, province, province2, sex, year, age, i, capital, term]);

  const survivalSeries = regions.map((r) => ({
    code: r.name, name: r.name, color: r.color,
    points: r.m.table.map((row) => [row.age, row.lx / 1000]),
  }));

  const comparing = regions.length > 1;

  // Provincias con la curva de supervivencia más baja y más alta (solo España).
  const provExtremes = useMemo(
    () => (code === 'ESP' ? provinceExtremesLE(sex, year) : null),
    [code, sex, year],
  );

  return (
    <>
      <div className="panel">
        <h2>Calculadora actuarial</h2>
        <p className="sub">
          Tabla de mortalidad calibrada a la esperanza de vida real. Calcula rentas vitalicias y
          primas de seguro de vida. En España puedes comparar hasta dos provincias junto al total nacional.
        </p>
        <div className="controls">
          <div className="field">
            <label>País</label>
            <select value={code} onChange={(e) => { setCode(e.target.value); setProvince(''); setProvince2(''); }}>
              {countryOptions().map(([c, n]) => <option key={c} value={c}>{n}</option>)}
            </select>
          </div>
          {code === 'ESP' && (
            <>
              <div className="field">
                <label>Provincia 1 (INE)</label>
                <select value={province} onChange={(e) => setProvince(e.target.value)}>
                  <option value="">— Toda España —</option>
                  {provinceGroups().map(([ca, provs]) => (
                    <optgroup key={ca} label={ca}>
                      {provs.map((p) => <option key={p} value={p}>{p}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Provincia 2 (comparar)</label>
                <select value={province2} onChange={(e) => setProvince2(e.target.value)} disabled={!province}>
                  <option value="">— Ninguna —</option>
                  {provinceGroups().map(([ca, provs]) => {
                    const opts = provs.filter((p) => p !== province);
                    return opts.length ? (
                      <optgroup key={ca} label={ca}>
                        {opts.map((p) => <option key={p} value={p}>{p}</option>)}
                      </optgroup>
                    ) : null;
                  })}
                </select>
              </div>
              {(province || province2) && (
                <div className="field">
                  <label>Sexo</label>
                  <select value={sex} onChange={(e) => setSex(e.target.value)}>
                    <option value="ambos">Ambos sexos</option>
                    <option value="hombres">Hombres</option>
                    <option value="mujeres">Mujeres</option>
                  </select>
                </div>
              )}
            </>
          )}
          <NumberSlider label="Año" min={1950} max={2024} value={year} onChange={setYear} minWidth={200} />
          <NumberSlider label="Edad del asegurado" min={0} max={100} value={age} onChange={setAge} minWidth={200} />
          <NumberSlider label="Tipo de interés técnico (%)" min={0} max={6} step={0.5} value={iPct} onChange={setIPct} minWidth={200} />
          <div className="field">
            <label>Capital / prima única (€)</label>
            <select value={capital} onChange={(e) => setCapital(Number(e.target.value))}>
              {[50000, 100000, 200000, 500000].map((c) => <option key={c} value={c}>{euro(c)}</option>)}
            </select>
          </div>
        </div>
        {survivalSeries.length > 0 && (
          <div style={{ marginTop: 16, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <p className="sub" style={{ marginBottom: 6 }}>
              Curva de supervivencia — % de una cohorte de 100.000 nacidos viva a cada edad.
              La línea vertical marca la edad seleccionada ({age} años).
            </p>
            <LineChart series={survivalSeries} unit="%" height={260} fmt={(v) => v.toFixed(0)} markerX={age} />
            <div className="legend">
              {survivalSeries.map((s) => <span key={s.code}><span className="dot" style={{ background: s.color }} />{s.name}</span>)}
            </div>
            {provExtremes && provExtremes.min && provExtremes.max && (
              <p className="note" style={{ marginTop: 8 }}>
                Provincias ({SEX_LABEL[sex].toLowerCase()}, {year}) —
                {' '}menor supervivencia: <strong>{provExtremes.min.prov}</strong> (e₀ {fmtDec(provExtremes.min.le)} años) ·
                {' '}mayor supervivencia: <strong>{provExtremes.max.prov}</strong> (e₀ {fmtDec(provExtremes.max.le)} años).
              </p>
            )}
          </div>
        )}
      </div>

      {comparing && (
        <div className="panel">
          <h2>Comparativa — {year}, edad {age}, i={iPct}%</h2>
          <table className="cmp">
            <thead>
              <tr>
                <th>Región</th>
                <th>e₀ (años)</th>
                <th>eₓ a los {age}</th>
                <th>äₓ</th>
                <th>Renta anual / {euro(capital)}</th>
                <th>Prima vida entera/año</th>
              </tr>
            </thead>
            <tbody>
              {regions.map((r) => (
                <tr key={r.name}>
                  <td className="region"><span className="dot" style={{ background: r.color }} /> {r.name}</td>
                  <td>{fmtDec(r.m.e0)}</td>
                  <td>{fmtDec(r.m.ex)}</td>
                  <td>{r.m.ax.toFixed(2)}</td>
                  <td>{euro(r.m.annualIncome)}</td>
                  <td>{euro(r.m.wholePremium)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="callout" style={{ marginTop: 12 }}>
            A mayor esperanza de vida, mayor äₓ y renta vitalicia más baja (el capital se reparte
            entre más años): es el riesgo de longevidad. La prima de vida entera, en cambio, baja
            cuando se vive más.
          </div>
        </div>
      )}

      {primary && (
        <>
          <div className="panel">
            <h2>Factores actuariales — {primary.name} ({year}), edad {age}, i={iPct}%</h2>
            <div className="stat-grid">
              <div className="stat"><div className="k">Esperanza de vida residual eₓ</div><div className="v">{fmtDec(primary.m.ex)} <small>años</small></div></div>
              <div className="stat"><div className="k">Renta anticipada äₓ</div><div className="v">{primary.m.ax.toFixed(2)}</div></div>
              <div className="stat"><div className="k">Seguro vida entera Aₓ</div><div className="v">{primary.m.Ax.toFixed(3)}</div></div>
              <div className="stat"><div className="k">Seguro temporal {term} años</div><div className="v">{primary.m.nAx.toFixed(3)}</div></div>
            </div>
          </div>

          <div className="panel">
            <h2>Renta vitalicia — {primary.name}</h2>
            <p className="sub">Si aporta {euro(capital)} a la edad de {age} años para cobrar una renta de por vida:</p>
            <div className="stat-grid">
              <div className="stat"><div className="k">Renta anual vitalicia</div><div className="v">{euro(primary.m.annualIncome)}</div></div>
              <div className="stat"><div className="k">Equivalente mensual</div><div className="v">{euro(primary.m.monthlyIncome)}</div></div>
            </div>
            <div className="callout" style={{ marginTop: 12 }}>
              A mayor esperanza de vida o menor tipo de interés, la renta anual baja
              (el capital debe repartirse entre más años esperados de pago). Es el
              <strong> riesgo de longevidad</strong> en números.
            </div>
          </div>

          <div className="panel">
            <h2>Seguro de vida — prima nivelada anual — {primary.name}</h2>
            <p className="sub">Prima neta anual por un capital asegurado de {euro(capital)} pagadero al fallecer:</p>
            <div className="controls" style={{ marginBottom: 12 }}>
              <NumberSlider label="Plazo seguro temporal (años)" min={5} max={40} value={term} onChange={setTerm} minWidth={200} />
            </div>
            <div className="stat-grid">
              <div className="stat"><div className="k">Vida entera (prima/año)</div><div className="v">{euro(primary.m.wholePremium)}</div></div>
              <div className="stat"><div className="k">Temporal {term} años (prima/año)</div><div className="v">{euro(primary.m.termPremium)}</div></div>
            </div>
          </div>
        </>
      )}

    </>
  );
}
