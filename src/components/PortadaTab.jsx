import React from 'react';

// Descripción de cada sección del simulador. `key` coincide con el id de pestaña.
const SECTIONS = [
  {
    key: 'explorer', n: '01', title: 'Tendencias Demográficas',
    desc: 'Evolución histórica de población, esperanza de vida, fecundidad y mortalidad infantil de más de 200 países. Incluye mortalidad por edad y natalidad por edad de la madre en España.',
  },
  {
    key: 'actuarial', n: '02', title: 'Vista Actuarial',
    desc: 'Indicadores de envejecimiento y riesgo de longevidad: dependencia de la vejez, edad mediana y estructura por edades de cada país.',
  },
  {
    key: 'calculator', n: '03', title: 'Calculadora Actuarial',
    desc: 'Rentas vitalicias y primas de seguro de vida a partir de una tabla de mortalidad calibrada. Compara provincias españolas por sexo.',
  },
  {
    key: 'formulas', n: '04', title: 'Fórmulas',
    desc: 'Todas las expresiones actuariales que emplea la calculadora, explicadas paso a paso.',
  },
];

export default function PortadaTab({ onNavigate }) {
  return (
    <div className="panel">
      <h2>Bienvenido al Simulador Demográfico</h2>
      <p className="sub">
        Explora tendencias de población y longevidad y traduce el riesgo demográfico a números
        actuariales. Elige una sección para empezar:
      </p>
      <div className="portada-grid">
        {SECTIONS.map((s) => (
          <button key={s.key} className="portada-card" onClick={() => onNavigate(s.key)}>
            <span className="pc-num">{s.n}</span>
            <span className="pc-title">{s.title}</span>
            <span className="pc-desc">{s.desc}</span>
            <span className="pc-go">Abrir →</span>
          </button>
        ))}
      </div>
    </div>
  );
}
