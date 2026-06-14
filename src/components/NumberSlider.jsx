import React from 'react';

// Campo con barra deslizante + caja numérica sincronizadas: permite arrastrar
// o teclear el valor exacto. onChange recibe siempre un número.
export default function NumberSlider({ label, min, max, step = 1, value, onChange, minWidth = 220 }) {
  const clamp = (v) => Math.max(min, Math.min(max, v));
  return (
    <div className="field" style={{ minWidth }}>
      <label>{label}</label>
      <div className="slider-row">
        <input
          type="range" min={min} max={max} step={step} value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        <input
          type="number" min={min} max={max} step={step} value={value} className="slider-num"
          onChange={(e) => { if (e.target.value !== '') onChange(Number(e.target.value)); }}
          onBlur={(e) => onChange(clamp(Number(e.target.value) || min))}
        />
      </div>
    </div>
  );
}
