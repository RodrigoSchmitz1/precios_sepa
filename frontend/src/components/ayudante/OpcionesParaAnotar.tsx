import { useState } from "react";
import { formatearCosto } from "../../utils/comidas";
import type { Momento } from "../../utils/comidasGuardadas";
import { anotarOpcion } from "../../utils/ayudante/desdeAlmacen";
import type { Opcion } from "../../utils/ayudante/opciones";
import { formatearKcal } from "../../utils/comidas";
import { formatearValor } from "../../utils/nutricion";

/** Las opciones de que comer, cada una con su "Anotar". El costo solo si todas las partes tienen precio. */
export default function OpcionesParaAnotar({ opciones, momento }: { opciones: Opcion[]; momento: Momento }) {
  const [anotadas, setAnotadas] = useState<string[]>([]);
  return (
    <ul className="flex flex-col gap-2 mt-2">
      {opciones.map((o) => (
        <li key={o.id} className="rounded-xl border border-linea bg-white px-3 py-2.5 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-tinta">{o.nombre}</p>
            <p className="text-xs text-tinta-media">{o.detalle}</p>
            <p className="text-xs text-tinta-suave numero">
              {formatearKcal(o.valores.kcal)} kcal · {formatearValor(Math.round(o.valores.proteinas))} g de proteína
              {o.costo !== null ? ` · ${formatearCosto(o.costo)} (${o.fuenteDelCosto})` : ""}
            </p>
          </div>
          <button
            type="button"
            disabled={anotadas.includes(o.id)}
            onClick={() => {
              anotarOpcion(o, momento);
              setAnotadas((a) => [...a, o.id]);
            }}
            aria-label={`Anotar ${o.nombre}`}
            className="shrink-0 min-h-11 px-3 rounded-xl bg-marca-tenue text-marca text-sm font-bold disabled:opacity-60"
          >
            {anotadas.includes(o.id) ? "Anotada" : "Anotar"}
          </button>
        </li>
      ))}
    </ul>
  );
}
