import type { PrecioMayorista } from "../types";
import { claseCambio, textoCambioDetalle } from "../utils/cambioPrecio";
import { formatearPesos } from "../utils/formato";
import { diferenciaContraSuper, textoBulto } from "../utils/mayoristas";
import { nombreCadena } from "../utils/nombres";
import { Plegado } from "./producto/Supers";

/*
  Los mayoristas en el detalle de un producto (openspec sumar-mayoristas).

  Van aparte de la lista de precios de los súper, plegados y con su precio más
  bajo a la vista (openspec detalle-de-producto): el precio es por unidad
  comprando el bulto entero, no la compra de una persona. Por eso no cuentan para
  la más barata, la diferencia ni Tu lista, y cada uno dice cuánto sale contra el
  súper más barato (el de la zona si hay zona).
*/

/** " · mayorista cerca", o solo " · cerca" si el nombre ya lo dice
 *  ("La Agrícola Regional (mayorista)"). */
function etiquetaFila(cadena: string, cerca: boolean): string {
  if (/mayorista/i.test(cadena)) return cerca ? " · cerca" : "";
  return cerca ? " · mayorista cerca" : " · mayorista";
}

export default function BloqueMayoristas({
  mayoristas,
  precioSuper,
  deZona = false,
  cercanos = null,
}: {
  mayoristas: PrecioMayorista[] | undefined;
  /** El súper más barato del producto: de la zona si hay zona, si no del país. */
  precioSuper: number;
  deZona?: boolean;
  /** Los mayoristas a menos de 3 km de la zona (nombres de la API). */
  cercanos?: string[] | null;
}) {
  // Solo los precios creíbles: uno que contradice a los súper es un dato mal
  // cargado (Basualdo publica ~10% así) y no ayuda a decidir dónde comprar.
  const creibles = (mayoristas ?? []).filter((m) => m.precio_creible);
  if (creibles.length === 0) return null;
  const cerca = new Set((cercanos ?? []).map(nombreCadena));
  const orden = [...creibles].sort(
    (a, b) =>
      Number(cerca.has(b.cadena)) - Number(cerca.has(a.cadena)) ||
      a.precio_mediano - b.precio_mediano ||
      a.cadena.localeCompare(b.cadena),
  );
  const contra = deZona ? "el súper más barato de tu zona" : "el súper más barato";
  const desde = Math.min(...creibles.map((m) => m.precio_mediano));

  return (
    <Plegado titulo="En mayoristas, comprando el bulto" detalle={`Desde ${formatearPesos(desde)} cada uno`}>
      <ul>
        {orden.map((m) => (
          <li key={m.cadena} className="fila">
            <span>
              {m.cadena}
              <small>{etiquetaFila(m.cadena, cerca.has(m.cadena))}</small>
              <small>{textoBulto(m)}</small>
              <small className={m.precio_mediano < precioSuper ? "text-ahorro" : ""}>
                {diferenciaContraSuper(m.precio_mediano, precioSuper)} {contra}
              </small>
              {/* Su ultimo cambio de precio, como en las filas de los súper. */}
              {m.cambio && <small className={claseCambio(m.cambio)}>{textoCambioDetalle(m.cambio)}</small>}
            </span>
            <b className="cifra">{formatearPesos(m.precio_mediano)} c/u</b>
          </li>
        ))}
      </ul>
      <p className="nota">
        Precio por unidad comprando el bulto entero, con IVA: la mediana entre las sucursales del mayorista. No entra en la
        comparación entre súper.
      </p>
    </Plegado>
  );
}
