import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import type { Gasto } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { fechaLocal, leerDias } from "../../utils/comidasGuardadas";
import { idsComprados, loQueCompraste } from "../../utils/loQueCompraste";
import { useNutricionDeProductos } from "../../utils/nutricionDeProductos";
import FotoProducto from "../FotoProducto";

/*
  "Ticket leido" (openspec gastos-y-tarjeta-con-otra-cara): al guardar un ticket
  con foto, las lineas aparecen una a una con una marca en las que se vincularon
  con SEPA, y queda el resumen. Se saltea con un toque; con "Reducir movimiento"
  se muestra directo el resumen.
*/
const LINEAS_ANIMADAS = 40;
const PASO_MS = 90;

export default function TicketRecienLeido({ gasto, onCerrar }: { gasto: Gasto; onCerrar: () => void }) {
  const reducido = useMovimientoReducido();
  const [terminado, setTerminado] = useState(false);
  const caja = useRef<HTMLElement>(null);
  const resumen = terminado || reducido;
  const lineas = gasto.lineas;
  const reconocidos = lineas.filter((l) => l.vinculo !== "ninguno").length;

  // Cuantos de este ticket quedaron listos para anotar en Fitness (openspec del-ticket-al-plato).
  const hoy = fechaLocal();
  const productos = useNutricionDeProductos(idsComprados([gasto], hoy));
  const listos = loQueCompraste({ gastos: [gasto], productos, dias: leerDias(), yaNoTengo: {}, hoy }).filter((p) => p.tabla).length;

  useEffect(() => {
    caja.current?.scrollIntoView?.({ block: "nearest" });
  }, []);
  useEffect(() => {
    if (resumen) return;
    const reloj = setTimeout(() => setTerminado(true), Math.min(lineas.length, LINEAS_ANIMADAS) * PASO_MS + 1200);
    return () => clearTimeout(reloj);
  }, [resumen, lineas.length]);

  return (
    <section ref={caja} aria-label="Ticket leído" className="panel-oscuro rounded-3xl p-5 mb-4 shadow-flotante">
      <h2 className="text-base font-bold">{resumen ? "Ticket guardado" : "Ticket leído"}</h2>
      {resumen ? (
        <>
          <p className="mt-1 text-2xl font-extrabold numero break-words">
            {gasto.cadena} · {formatearPesos(gasto.total)}
          </p>
          <p className="mt-1 text-sm font-semibold text-sobre-oscuro-barato">
            {reconocidos} de {lineas.length} productos reconocidos
          </p>
          {listos > 0 && (
            <div className="mt-3">
              <p role="status" className="text-sm">
                {listos === 1 ? "1 producto quedó listo" : `${listos} productos quedaron listos`} para anotar en Fitness.
              </p>
              <Link to="/fitness?anotar=super" className="inline-flex items-center min-h-11 text-sm font-bold underline underline-offset-2">
                Ver lo que compraste
              </Link>
            </div>
          )}
          <button type="button" onClick={onCerrar} className="mt-3 rounded-2xl bg-white/15 border border-white/20 font-bold min-h-11 px-5">
            Listo
          </button>
        </>
      ) : (
        <div onClick={() => setTerminado(true)}>
          <span className="relative block max-h-80 overflow-hidden mt-2">
            {lineas.map((l, i) => (
              <span
                key={i}
                data-linea
                className="aparece flex items-center gap-2.5 py-1"
                style={{ animationDelay: `${Math.min(i, LINEAS_ANIMADAS) * PASO_MS}ms` }}
                onAnimationStart={(e) => {
                  // La lista sigue a la linea que aparece, sin mover la pagina.
                  const linea = e.currentTarget;
                  const lista = linea.parentElement!;
                  lista.scrollTop = linea.offsetTop + linea.offsetHeight - lista.clientHeight;
                }}
              >
                {l.vinculo !== "ninguno" ? <FotoProducto idProducto={l.id_producto} tam={28} /> : <span aria-hidden="true" className="w-7 shrink-0" />}
                <span className="flex-1 min-w-0 truncate text-sm">{l.nombre ?? l.descripcion}</span>
                {l.vinculo !== "ninguno" && (
                  <span data-vinculado className="shrink-0 text-sobre-oscuro-barato font-bold">
                    ✓<span className="sr-only"> reconocido</span>
                  </span>
                )}
              </span>
            ))}
          </span>
          <button type="button" className="mt-2 text-xs font-semibold text-panel-suave underline underline-offset-2 min-h-8">
            Saltear
          </button>
        </div>
      )}
    </section>
  );
}
