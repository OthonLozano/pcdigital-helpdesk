// naelson
// Componente de resumen con valores derivados (.filter().length), operador ternario y renderizado con &&.
import { esTicketActivo } from '../utils/ayudantes';

export default function ResumenTickets({ tickets, totalFiltrados }) {
  const total = tickets.length;
  const activos = tickets.filter((t) => esTicketActivo(t)).length;
  const sinAsignar = tickets.filter((t) => !t.idTecnico && esTicketActivo(t)).length;
  const resueltos = tickets.filter((t) => ['Resuelto', 'Cerrado'].includes(t.estado)).length;

  return (
    <section className="resumen-grid" aria-label="Resumen de bandeja">
      <div className="resumen-card">
        <span className="texto-suave">Total en bandeja</span>
        <strong>{total}</strong>
      </div>
      <div className="resumen-card">
        <span className="texto-suave">Activos</span>
        <strong>{activos}</strong>
      </div>
      <div className="resumen-card">
        <span className="texto-suave">Resueltos / Cerrados</span>
        <strong>{resueltos}</strong>
      </div>
      <div className="resumen-card">
        <span className="texto-suave">Mostrados ahora</span>
        <strong>{totalFiltrados}</strong>
      </div>

      <div className="resumen-nota">
        <span>
          {activos > 0
            ? `Hay ${activos} ticket(s) pendientes de cierre.`
            : 'No hay tickets pendientes por atender en este momento.'}
        </span>

        {sinAsignar > 0 && (
          <span className="badge badge-amarillo">
            Atencion: {sinAsignar} ticket(s) sin tecnico asignado
          </span>
        )}
      </div>
    </section>
  );
}
