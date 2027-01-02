import { formatearPesos } from "../../utils/formato";
import type { ProductoDelMes } from "../../utils/resumenGastos";
import { nombreLegible } from "../../utils/texto";
import FotoProducto from "../FotoProducto";
import AtribucionFotos from "../AtribucionFotos";

/* "Lo que mas compraste" (openspec diseno-v2): los productos del mes con mas gasto, con su foto. */
export default function LoQueMasCompraste({ productos }: { productos: ProductoDelMes[] }) {
  if (productos.length === 0) return null;
  return (
    <section className="tarjeta p-5 sm:p-6 mb-4" aria-labelledby="titulo-mas-compraste">
      <h2 id="titulo-mas-compraste" className="text-base font-bold text-tinta mb-2">
        Lo que más compraste
      </h2>
      <ul className="divide-y divide-linea">
        {productos.slice(0, 4).map((p) => (
          <li key={p.clave} className="flex items-center gap-3 py-2">
            <FotoProducto idProducto={p.clave.startsWith("d:") ? null : p.clave} categoria={p.categoria} tam={44} />
            <span className="flex-1 min-w-0">
              <span className="block text-sm font-semibold text-tinta truncate">{nombreLegible(p.nombre, null)}</span>
              <span className="block text-xs text-tinta-suave">
                ×{Math.round(p.cantidad * 100) / 100} · {p.cadenas.join(", ")}
              </span>
            </span>
            <span className="text-sm font-bold text-tinta numero shrink-0">{formatearPesos(Math.round(p.total))}</span>
          </li>
        ))}
      </ul>
      <AtribucionFotos />
    </section>
  );
}
