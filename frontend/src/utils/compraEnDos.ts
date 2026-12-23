import type { ProductoCotizado } from "./listaEnZona";

/*
  La compra en dos super (openspec mi-compra-con-buscar): con los precios que ya
  llegaron con la cotizacion, sin pedir nada mas. 8 cadenas son 28 pares.
*/
export type ParteDeLaCompra = { cadena: string; ids: string[]; total: number };

export type CompraEnDos = {
  /** La que se lleva mas productos va primero. */
  partes: [ParteDeLaCompra, ParteDeLaCompra];
  total: number;
  /** Cuanto menos sale que comprar todo en la que conviene. */
  ahorro: number;
};

/** `contra` es lo que cuesta completar la compra en la cadena que conviene. */
export function compraEnDos(productos: ProductoCotizado[], cadenas: string[], contra: number): CompraEnDos | null {
  let mejor: CompraEnDos | null = null;
  for (let i = 0; i < cadenas.length; i++) {
    for (let j = i + 1; j < cadenas.length; j++) {
      const a: ParteDeLaCompra = { cadena: cadenas[i], ids: [], total: 0 };
      const b: ParteDeLaCompra = { cadena: cadenas[j], ids: [], total: 0 };
      let cubre = true;
      for (const p of productos) {
        const enA = p.precios?.[a.cadena] ?? Infinity;
        const enB = p.precios?.[b.cadena] ?? Infinity;
        if (enA === Infinity && enB === Infinity) {
          cubre = false;
          break;
        }
        const parte = enA <= enB ? a : b;
        parte.ids.push(p.id_producto);
        parte.total += Math.min(enA, enB) * p.cantidad;
      }
      if (!cubre || a.ids.length === 0 || b.ids.length === 0) continue;
      const total = a.total + b.total;
      const ahorro = contra - total;
      if (ahorro >= 1 && (!mejor || total < mejor.total)) {
        mejor = { partes: b.ids.length > a.ids.length ? [b, a] : [a, b], total, ahorro };
      }
    }
  }
  return mejor;
}
