import type { PrecioViejo } from "../../types";
import { delDia } from "../../utils/cadenasDeOtroDia";
import { formatearPesos } from "../../utils/formato";
import AvisoPreciosViejos from "./AvisoPreciosViejos";

/*
  Los precios de un producto en los super que faltan, cada uno con su cartel
  antes y su fecha al lado. Nunca se destacan ni entran en una comparacion.
*/
export default function PreciosViejos({ precios, className = "" }: { precios: PrecioViejo[]; className?: string }) {
  if (precios.length === 0) return null;
  return (
    <ul className={className}>
      {precios.map((p) => (
        <li key={p.cadena} className="mt-3">
          <AvisoPreciosViejos cadena={p.cadena} fecha={p.fecha_precio} />
          <div className="flex min-h-12 items-center justify-between gap-3 px-1 font-semibold text-tinta">
            <span>
              {p.cadena}
              <small className="ml-1.5 text-xs font-medium text-tinta-media">{delDia(p.fecha_precio)}</small>
            </span>
            <span className="cifra text-[27px]">{formatearPesos(p.precio_mediano)}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
