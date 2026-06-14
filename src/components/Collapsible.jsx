import React, { useState } from 'react';

// Panel plegable: la cabecera (título) actúa como botón para mostrar/ocultar.
export default function Collapsible({ title, defaultOpen = true, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="panel">
      <button className="collapse-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="chev">{open ? '▾' : '▸'}</span>
        <h2 style={{ margin: 0 }}>{title}</h2>
      </button>
      {open && <div className="collapse-body">{children}</div>}
    </div>
  );
}
