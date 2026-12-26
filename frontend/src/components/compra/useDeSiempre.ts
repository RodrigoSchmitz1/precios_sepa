import { useEffect, useState } from "react";
import { obtenerBasicos } from "../../api/client";
import type { ItemLista } from "../../types";
import { compraHabitual, haceCuanto, teEstaraFaltando, ultimaCompra } from "../../utils/compraHabitual";
import { elegirComunes } from "../../utils/comunes";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { EVENTO_GASTOS } from "../../utils/terminarCompra";

export type Sugerido = ItemLista & { detalle?: string };

/**
 * "Te estará faltando" (openspec terminar-la-compra) o, sin compra habitual, lo
 * que mas se lleva; y la ultima compra, para repetirla. Lo que ya esta en la
 * lista no se ofrece.
 */
export function useDeSiempre(lista: ItemLista[]): { titulo: string; items: Sugerido[]; ultima: ItemLista[] | null } {
  const [gastos, setGastos] = useState(leerGastos);
  useEffect(() => {
    const releer = () => setGastos(leerGastos());
    window.addEventListener(EVENTO_GASTOS, releer);
    return () => window.removeEventListener(EVENTO_GASTOS, releer);
  }, []);
  const hoy = hoyEnArgentina();
  const hayHabitual = compraHabitual(gastos, hoy).length > 0;
  const [comunes, setComunes] = useState<ItemLista[]>([]);
  useEffect(() => {
    if (hayHabitual) return;
    let cancelado = false;
    obtenerBasicos()
      .then((b) => !cancelado && setComunes(elegirComunes(b)))
      // Es un atajo: si falla, queda el campo para anotar.
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [hayHabitual]);

  const enLista = new Set(lista.map((i) => i.id_producto));
  const repetir = ultimaCompra(gastos);
  const ultima = repetir ? repetir.map((p) => ({ id_producto: p.id_producto, nombre: p.descripcion, cantidad: p.cantidad })) : null;
  if (!hayHabitual) return { titulo: "Lo que más se lleva", items: comunes.filter((i) => !enLista.has(i.id_producto)), ultima };
  const items = teEstaraFaltando(gastos, hoy, enLista).map((p) => ({
    id_producto: p.id_producto,
    nombre: p.descripcion,
    cantidad: p.cantidad,
    detalle: haceCuanto(p.dias),
  }));
  return { titulo: "Te estará faltando", items, ultima };
}
