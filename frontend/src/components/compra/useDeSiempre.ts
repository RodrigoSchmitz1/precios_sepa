import { useEffect, useState } from "react";
import type { ItemLista } from "../../types";
import { haceCuanto, loQueCompraste, teEstaraFaltando, ultimaCompra } from "../../utils/compraHabitual";
import { hoyEnArgentina, leerGastos } from "../../utils/gastos";
import { EVENTO_GASTOS } from "../../utils/terminarCompra";
import { nombreLegible } from "../../utils/texto";

export type Sugerido = ItemLista & { detalle?: string };

/** Los tickets guardan el nombre de SEPA, en mayusculas; el que ya se lee bien queda igual. */
const comoSeLee = (nombre: string) => (nombre === nombre.toUpperCase() ? nombreLegible(nombre, null) : nombre);

/**
 * Solo lo tuyo: "Te estará faltando" (openspec terminar-la-compra) y, si nada
 * toca todavía, "Lo que ya compraste". Sin compras no se ofrece nada. Lo que ya
 * está en la lista no se ofrece.
 */
export function useDeSiempre(lista: ItemLista[]): { titulo: string; items: Sugerido[]; ultima: ItemLista[] | null } {
  const [gastos, setGastos] = useState(leerGastos);
  useEffect(() => {
    const releer = () => setGastos(leerGastos());
    window.addEventListener(EVENTO_GASTOS, releer);
    return () => window.removeEventListener(EVENTO_GASTOS, releer);
  }, []);
  const hoy = hoyEnArgentina();
  const enLista = new Set(lista.map((i) => i.id_producto));
  const repetir = ultimaCompra(gastos);
  const ultima = repetir ? repetir.map((p) => ({ id_producto: p.id_producto, nombre: comoSeLee(p.descripcion), cantidad: p.cantidad })) : null;
  const faltan = teEstaraFaltando(gastos, hoy, enLista);
  const items = (faltan.length > 0 ? faltan : loQueCompraste(gastos, hoy, enLista)).map((p) => ({
    id_producto: p.id_producto,
    nombre: comoSeLee(p.descripcion),
    cantidad: p.cantidad,
    detalle: haceCuanto(p.dias),
  }));
  return { titulo: faltan.length > 0 ? "Te estará faltando" : "Lo que ya compraste", items, ultima };
}
