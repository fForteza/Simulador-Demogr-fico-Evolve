import React, { useMemo, useRef, useState } from 'react';

// genera múltiplos de `step` dentro de [min, max]
function rangeTicks(min, max, step) {
  const out = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) out.push(v);
  return out;
}

// series: [{ code, name, color, points: [[year, value], ...] }]
// yDomain  -> [min, max] fuerza la escala vertical (en lugar de auto-ajustarla)
// yGridStep / yLabelStep -> separación de líneas horizontales y de etiquetas
// yFmt     -> formato para las etiquetas del eje Y (por defecto usa fmt)
// xMaxLabel-> texto a mostrar al final del eje X (p. ej. "> 120")
export default function LineChart({
  series, unit, height = 320, log = false, fmt = (v) => v, markerX = null,
  yDomain = null, yGridStep = null, yLabelStep = null, yFmt = null, xMaxLabel = null,
}) {
  const ref = useRef(null);
  const [hover, setHover] = useState(null);
  const W = 760, H = height, m = { t: 16, r: 16, b: 34, l: 56 };
  const fmtY = yFmt || fmt;
  const dMin = yDomain ? yDomain[0] : null;
  const dMax = yDomain ? yDomain[1] : null;

  const { xMin, xMax, yMin, yMax, allYears } = useMemo(() => {
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    const ys = new Set();
    for (const s of series) for (const [x, y] of s.points) {
      if (x < xMin) xMin = x; if (x > xMax) xMax = x;
      const yy = log ? Math.log10(Math.max(y, 1e-9)) : y;
      if (yy < yMin) yMin = yy; if (yy > yMax) yMax = yy;
      ys.add(x);
    }
    if (yMin === yMax) { yMin -= 1; yMax += 1; }
    if (!log) { const pad = (yMax - yMin) * 0.08; yMin -= pad; yMax += pad; if (yMin < 0) yMin = 0; }
    // escala vertical fija si se ha indicado (solo en escala lineal)
    if (!log && dMin != null && dMax != null) { yMin = dMin; yMax = dMax; }
    return { xMin, xMax, yMin, yMax, allYears: [...ys].sort((a, b) => a - b) };
  }, [series, log, dMin, dMax]);

  const sx = (x) => m.l + ((x - xMin) / (xMax - xMin || 1)) * (W - m.l - m.r);
  const sy = (y) => {
    const yy = log ? Math.log10(Math.max(y, 1e-9)) : y;
    return H - m.b - ((yy - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b);
  };

  // líneas horizontales: paso fijo si se pide, si no 5 divisiones automáticas
  const yGrid = useMemo(() => {
    if (!log && yGridStep) return rangeTicks(yMin, yMax, yGridStep);
    const ticks = [];
    const n = 5;
    for (let i = 0; i <= n; i++) {
      const t = yMin + (i / n) * (yMax - yMin);
      ticks.push(log ? Math.pow(10, t) : t);
    }
    return ticks;
  }, [yMin, yMax, log, yGridStep]);

  // etiquetas del eje Y: por defecto coinciden con las líneas
  const yLabels = useMemo(() => {
    if (!log && yLabelStep) return rangeTicks(yMin, yMax, yLabelStep);
    return yGrid;
  }, [yMin, yMax, log, yLabelStep, yGrid]);

  const xTicks = useMemo(() => {
    const span = xMax - xMin;
    const step = span > 200 ? 50 : span > 100 ? 25 : span > 50 ? 10 : 5;
    const ticks = [];
    for (let y = Math.ceil(xMin / step) * step; y <= xMax; y += step) ticks.push(y);
    return ticks;
  }, [xMin, xMax]);

  function onMove(e) {
    const svg = ref.current;
    // Convertimos las coordenadas de pantalla a las del viewBox usando la matriz
    // real del SVG. Así respetamos el margen lateral que introduce
    // preserveAspectRatio cuando el contenedor es más ancho que el viewBox,
    // y la línea vertical queda exactamente bajo el cursor.
    const ctm = svg.getScreenCTM();
    if (!ctm) return;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const px = pt.matrixTransform(ctm.inverse()).x;
    const year = Math.round(xMin + ((px - m.l) / (W - m.l - m.r)) * (xMax - xMin));
    // año más cercano con datos
    let nearest = allYears[0], best = Infinity;
    for (const y of allYears) { const d = Math.abs(y - year); if (d < best) { best = d; nearest = y; } }
    setHover(nearest);
  }

  return (
    <div style={{ position: 'relative' }}>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} width="100%" height={H}
           onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {yGrid.map((t, i) => (
          <line key={`g${i}`} x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} stroke="var(--grid)" strokeWidth="1" />
        ))}
        {yLabels.map((t, i) => (
          <text key={`yl${i}`} x={m.l - 8} y={sy(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmtY(t)}</text>
        ))}
        {xTicks.filter((t) => xMaxLabel == null || t < xMax).map((t, i) => (
          <text key={i} x={sx(t)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{t}</text>
        ))}
        {xMaxLabel != null && (
          <text x={sx(xMax)} y={H - 12} textAnchor="middle" fontSize="11" fill="var(--muted)">{xMaxLabel}</text>
        )}
        {series.map((s) => {
          const d = s.points.map(([x, y], i) => `${i ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}`).join(' ');
          return <path key={s.code} d={d} fill="none" stroke={s.color} strokeWidth="2" />;
        })}
        {markerX != null && markerX >= xMin && markerX <= xMax && (
          <line x1={sx(markerX)} x2={sx(markerX)} y1={m.t} y2={H - m.b} stroke="var(--accent-2)" strokeWidth="1.5" />
        )}
        {hover != null && <line x1={sx(hover)} x2={sx(hover)} y1={m.t} y2={H - m.b} stroke="var(--muted)" strokeDasharray="3 3" />}
        {hover != null && series.map((s) => {
          const p = s.points.find(([x]) => x === hover);
          if (!p) return null;
          return <circle key={s.code} cx={sx(p[0])} cy={sy(p[1])} r="3.5" fill={s.color} />;
        })}
      </svg>
      {hover != null && (
        <Tooltip year={hover} series={series} sx={sx} unit={unit} fmt={fmt} svgRef={ref} />
      )}
    </div>
  );
}

function Tooltip({ year, series, sx, unit, fmt, svgRef }) {
  const rows = series
    .map((s) => ({ s, p: s.points.find(([x]) => x === year) }))
    .filter((r) => r.p);
  if (!rows.length) return null;
  // Posición real (en píxeles, relativa al contenedor) del punto del viewBox,
  // teniendo en cuenta el margen que añade preserveAspectRatio.
  let left = `${(sx(year) / 760) * 100}%`;
  const svg = svgRef?.current;
  if (svg) {
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = sx(year);
      pt.y = 0;
      const rect = svg.getBoundingClientRect();
      left = `${pt.matrixTransform(ctm).x - rect.left}px`;
    }
  }
  return (
    <div className="chart-tip" style={{ left, top: 8, transform: 'translateX(8px)' }}>
      <div className="ty">{year}</div>
      {rows.map(({ s, p }) => (
        <div className="row" key={s.code}>
          <span><span className="dot" style={{ background: s.color }} />{s.name}</span>
          <strong>{fmt(p[1])}{unit ? ` ${unit}` : ''}</strong>
        </div>
      ))}
    </div>
  );
}
