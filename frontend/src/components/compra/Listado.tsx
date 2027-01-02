import { Minus, Plus, X } from "lucide-react";
import { useCuenta } from "../../contexto/cuenta";
import { useLista } from "../../contexto/lista";
import type { ItemLista } from "../../types";
import { delDia } from "../../utils/cadenasDeOtroDia";
import { fechaCorta, formatearPesos } from "../../utils/formato";
import { MAXIMO_UNIDADES } from "../../utils/lista";
import FotoProducto from "../FotoProducto";
import Icono from "../Icono";
import type { Plan } from "./usePlan";

/** "− 2 +": con una sola unidad, el menos saca el producto. */
export function MasMenos({ item }: { item: ItemLista }) {
  const { cambiarCantidad, quitar } = useLista();
  return (
    <span className="mas-menos" role="group" aria-label={`Cantidad de ${item.nombre}`}>
      <button
        type="button"
        onClick={() => (item.cantidad > 1 ? cambiarCantidad(item.id_producto, item.cantidad - 1) : quitar(item.id_producto))}
        aria-label={item.cantidad > 1 ? `Una menos de ${item.nombre}` : `Quitar ${item.nombre}`}
      >
        <Icono de={item.cantidad > 1 ? Minus : X} tam={18} />
      </button>
      <span>{item.cantidad}</span>
      <button
        type="button"
        onClick={() => cambiarCantidad(item.id_producto, item.cantidad + 1)}
        disabled={item.cantidad >= MAXIMO_UNIDADES}
        aria-label={`Una más de ${item.nombre}`}
      >
        <Icono de={Plus} tam={18} />
      </button>
    </span>
  );
}

/** El renglon de la lista: precio donde se compra y, debajo, solo si conviene, la promo o donde sale menos. */
export default function Listado({ plan, onFicha }: { plan: Plan; onFicha: (id: string) => void }) {
  const { lista } = useLista();
  const { cuenta } = useCuenta();
  // En un hogar, quien pidio lo que no pedi yo (openspec terminar-la-compra).
  const pidio = (autor?: string) =>
    autor && autor !== cuenta?.uid ? cuenta?.hogar?.miembros.find((m) => m.uid === autor && !m.ex)?.nombre : undefined;
  return (
    <ul>
      {[...lista].reverse().map((item) => {
        const id = item.id_producto;
        const donde = plan.superDe(id);
        const precio = plan.precioDe(id);
        const promo = plan.promoDe(id);
        const otro = plan.vista?.alcance === "zona" ? plan.r?.zona?.mas_barato[id] : undefined;
        return (
          <li key={id} className="ren">
            <button type="button" className="prod" onClick={() => onFicha(id)}>
              <span className="mini" aria-hidden="true">
                <FotoProducto idProducto={id} categoria={plan.categoriaDe(item)} tam={52} />
              </span>
              <span className="datos">
                {item.pedido && <small>{item.pedido}</small>}
                <b>{item.nombre}</b>
                {(donde || pidio(item.autor)) && (
                  <small>
                    {[donde && (precio !== undefined ? `${formatearPesos(precio * item.cantidad)}${plan.viejo ? ` ${delDia(plan.viejo.fecha_precio)}` : ""}` : `No está en ${donde}`), pidio(item.autor)].filter(Boolean).join(" · ")}
                  </small>
                )}
                {promo ? (
                  <small className="promo">
                    En {promo.cadena}, {formatearPesos(promo.precio_promo)}
                    {promo.vigente_hasta && ` hasta el ${fechaCorta(promo.vigente_hasta)}`}
                  </small>
                ) : (
                  donde &&
                  otro &&
                  otro.cadena !== donde &&
                  precio !== undefined &&
                  otro.precio < precio - 0.5 && (
                    <small>
                      En {otro.cadena}, {formatearPesos(otro.precio)}
                    </small>
                  )
                )}
              </span>
            </button>
            <MasMenos item={item} />
          </li>
        );
      })}
    </ul>
  );
}
