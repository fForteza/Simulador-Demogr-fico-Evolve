import React from 'react';
import { CURATED, colorFor, countryName, countryOptions } from '../data/helpers.js';

// Selector escalable: chips de países elegidos (clic para quitar) + desplegable
// para añadir cualquiera de los 200+ países.
export default function CountryChips({ selected, onToggle }) {
  const options = countryOptions({ includeWorld: true });

  return (
    <div>
      <div className="country-chips">
        {selected.map((code) => (
          <button key={code} className="chip on" style={{ color: colorFor(code) }}
                  onClick={() => onToggle(code)} title="Quitar">
            <span className="dot" style={{ background: colorFor(code) }} />
            {countryName(code)} ✕
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        <select value="" onChange={(e) => { if (e.target.value) onToggle(e.target.value); }}>
          <option value="">+ Añadir país…</option>
          {options.filter(([c]) => !selected.includes(c)).map(([c, n]) => (
            <option key={c} value={c}>{n}</option>
          ))}
        </select>
        <div className="country-chips">
          {CURATED.filter((c) => !selected.includes(c)).map((c) => (
            <button key={c} className="chip" onClick={() => onToggle(c)}>
              <span className="dot" style={{ background: colorFor(c) }} />{countryName(c)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
