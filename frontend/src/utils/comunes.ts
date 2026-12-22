import type { Basico, ItemLista } from "../types";
import { nombreParaLista } from "./nombreParaLista";

/*
  "Lo que mas se lleva" (openspec mi-compra-con-buscar): unos 12 productos
  comunes, para quien todavia no tiene compra habitual. No son de la persona.
*/
const POR_GRUPO = 2;
export const CUANTOS_COMUNES = 12;

/** En cada grupo de basicos, los que venden mas empresas. */
export function elegirComunes(basicos: Basico[]): ItemLista[] {
  const items: ItemLista[] = [];
  for (const grupo of new Set(basicos.map((b) => b.grupo))) {
    const delGrupo = basicos.filter((b) => b.grupo === grupo).sort((a, b) => (b.producto.empresas ?? 0) - (a.producto.empresas ?? 0));
    let puestos = 0;
    for (const { producto } of delGrupo) {
      if (puestos >= POR_GRUPO) break;
      if (items.some((i) => i.id_producto === producto.id_producto)) continue;
      items.push({ id_producto: producto.id_producto, nombre: nombreParaLista(producto), cantidad: 1, categoria: producto.categoria });
      puestos++;
    }
  }
  return items.slice(0, CUANTOS_COMUNES);
}
