// naelson
// Boton reutilizable con estado local independiente para copiar folios o codigos de equipo al portapapeles.
import { useState } from 'react';

export default function BotonCopiarCodigo({ etiqueta, valor }) {
  const [copiado, setCopiado] = useState(false);

  const manejarCopiado = () => {
    if (!valor) return;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(valor);
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1400);
  };

  return (
    <button
      type="button"
      onClick={manejarCopiado}
      className={`btn-copiar ${copiado ? 'btn-copiar-ok' : ''}`}
      title={`Copiar ${etiqueta}`}
    >
      <span>{etiqueta}:</span> <strong>{copiado ? 'Copiado' : valor}</strong>
    </button>
  );
}
