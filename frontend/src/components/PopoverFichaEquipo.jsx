// raulhh
// Ficha desplegable por fila con useState local; recibe el activo encontrado con .find() desde la bandeja.
import { useState } from 'react';
import { describirActivo } from '../utils/ayudantes';

export default function PopoverFichaEquipo({ equipo }) {
  const [abierto, setAbierto] = useState(false);

  if (!equipo) return null;

  return (
    <div className="popover-wrap">
      <button
        type="button"
        className="btn-secundario btn-chico"
        aria-expanded={abierto}
        onClick={() => setAbierto(!abierto)}
      >
        {abierto ? 'Ocultar ficha' : 'Ficha rapida'}
      </button>

      {abierto && (
        <div className="popover-caja">
          <div className="popover-titulo">{describirActivo(equipo)}</div>
          <div className="popover-fila">
            <span>Tipo / Marca:</span>
            <strong>{equipo.tipo} {equipo.marca}</strong>
          </div>
          <div className="popover-fila">
            <span>Serie:</span>
            <strong>{equipo.numeroSerie}</strong>
          </div>
          <div className="popover-fila">
            <span>Estado:</span>
            <strong>{equipo.estadoOperativo}</strong>
          </div>
        </div>
      )}
    </div>
  );
}
