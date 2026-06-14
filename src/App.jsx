import React, { useState } from 'react';
import PortadaTab from './components/PortadaTab.jsx';
import ExplorerTab from './components/ExplorerTab.jsx';
import ActuarialTab from './components/ActuarialTab.jsx';
import CalculatorTab from './components/CalculatorTab.jsx';
import FormulasTab from './components/FormulasTab.jsx';
import { META } from './data/helpers.js';

const TABS = [
  { key: 'portada', label: '00 - Portada' },
  { key: 'explorer', label: '01 - Tendencias Demográficas' },
  { key: 'actuarial', label: '02 - Vista Actuarial' },
  { key: 'calculator', label: '03 - Calculadora Actuarial' },
  { key: 'formulas', label: '04 - Fórmulas' },
];

export default function App() {
  const [tab, setTab] = useState('portada');
  const [showWelcome, setShowWelcome] = useState(true);

  // Navega a una sección y cierra la pantalla de bienvenida si estuviera abierta.
  const go = (t) => { setTab(t); setShowWelcome(false); };

  return (
    <div className="app">
      {showWelcome && (
        <div className="welcome-overlay">
          <div className="welcome-inner">
            <h1 className="welcome-title">Simulador Demográfico</h1>
            <p className="welcome-sub">
              Tendencias de población, longevidad y fecundidad · {META.source} · datos {META.generated}
            </p>
            <PortadaTab onNavigate={go} />
            <button className="welcome-btn" onClick={() => go('explorer')}>
              Entrar al simulador →
            </button>
          </div>
        </div>
      )}

      <header>
        <h1>Simulador Demográfico</h1>
        <p>Tendencias de población, longevidad y fecundidad · {META.source} · datos {META.generated}</p>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'active' : ''} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </nav>

      {tab === 'portada' && <PortadaTab onNavigate={setTab} />}
      {tab === 'explorer' && <ExplorerTab />}
      {tab === 'actuarial' && <ActuarialTab />}
      {tab === 'calculator' && <CalculatorTab />}
      {tab === 'formulas' && <FormulasTab />}

      <p className="note" style={{ marginTop: 24 }}>
        Datos: <a href="https://ourworldindata.org/" target="_blank" rel="noreferrer">Our World in Data</a> (países)
        y <a href="https://www.ine.es/jaxiT3/Tabla.htm?t=1485" target="_blank" rel="noreferrer">INE</a> (provincias de España).
        Series &lt; 1950 muestreadas por década; ≥ 1950 anuales. Regenera con <code>npm run data</code>.
      </p>
    </div>
  );
}
