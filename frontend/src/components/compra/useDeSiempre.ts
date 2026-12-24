import { useEffect, useState } from "react";
import { obtenerBasicos } from "../../api/client";
import type { ItemLista } from "../../types";
import { compraHabitual } from "../../utils/compraHabitual";
import { elegirComunes } from "../../utils/comunes";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";

/** La compra habitual de Mis gastos o, sin ella, lo que mas se lleva. */
export function useDeSiempre(): { titulo: string; items: ItemLista[] } {
  const [habitual] = useState<ItemLista[]>(() =>
    compraHabitual(leerGastos(), hoyEnArgentina()).map((p) => ({ id_producto: p.id_producto, nombre: p.descripcion, cantidad: p.cantidad })),
  );
  const [comunes, setComunes] = useState<ItemLista[]>([]);
  useEffect(() => {
    if (habitual.length > 0) return;
    let cancelado = false;
    obtenerBasicos()
      .then((b) => !cancelado && setComunes(elegirComunes(b)))
      // Es un atajo: si falla, queda el campo para anotar.
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [habitual]);
  return habitual.length > 0 ? { titulo: "Lo de siempre", items: habitual } : { titulo: "Lo que más se lleva", items: comunes };
}
