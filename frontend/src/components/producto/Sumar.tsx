import { useEffect, useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { useLista } from "../../contexto/lista";
import type { ItemLista } from "../../types";
import { MAXIMO_UNIDADES } from "../../utils/lista";
import BotonAvisame from "../BotonAvisame";
import Icono from "../Icono";

/*
  "Sumar a mi compra" y, despues de sumarlo, la cantidad en el mismo lugar, al
  lado de "Avisame" (openspec detalle-de-producto).
*/
export default function Sumar({
  item,
  aviso,
  onSumar,
}: {
  /** Lo que se agrega al tocar "Sumar": una unidad. */
  item: ItemLista;
  aviso: { id_producto: string; descripcion: string };
  onSumar: () => void;
}) {
  const { lista, agregar, cambiarCantidad, quitar } = useLista();
  const cantidad = lista.find((i) => i.id_producto === item.id_producto)?.cantidad ?? 0;
  const sumar = useRef<HTMLButtonElement>(null);
  const mas = useRef<HTMLButtonElement>(null);
  // Al cambiar de boton, el foco pasa al que lo reemplaza.
  const enfocar = useRef<"sumar" | "mas" | null>(null);
  useEffect(() => {
    if (enfocar.current === "sumar") sumar.current?.focus({ preventScroll: true });
    if (enfocar.current === "mas") mas.current?.focus({ preventScroll: true });
    enfocar.current = null;
  }, [cantidad]);

  return (
    <div className="hacer">
      {cantidad === 0 ? (
        <button
          ref={sumar}
          type="button"
          className="sumar"
          onClick={() => {
            enfocar.current = "mas";
            onSumar();
            agregar(item);
          }}
        >
          <Icono de={Plus} /> Sumar a mi compra
        </button>
      ) : (
        <div className="cuantos" role="group" aria-label="Cantidad en Mi compra">
          <button
            type="button"
            aria-label={cantidad > 1 ? "Uno menos" : "Sacar de Mi compra"}
            onClick={() => {
              if (cantidad > 1) return cambiarCantidad(item.id_producto, cantidad - 1);
              enfocar.current = "sumar";
              quitar(item.id_producto);
            }}
          >
            <Icono de={Minus} />
          </button>
          <span aria-live="polite">{cantidad} en tu compra</span>
          <button
            ref={mas}
            type="button"
            aria-label="Uno más"
            disabled={cantidad >= MAXIMO_UNIDADES}
            onClick={() => cambiarCantidad(item.id_producto, cantidad + 1)}
          >
            <Icono de={Plus} />
          </button>
        </div>
      )}
      <BotonAvisame producto={aviso} soloCampana={cantidad > 0} />
    </div>
  );
}
