/* Las marcas de la compra habitual: solo viajan los codigos, y no se guardan. */
import { useEffect, useState } from "react";
import type { Listado, Marca } from "../../api/marcas";
import type { ProductoHabitual } from "../../utils/compraHabitual";

const MAXIMO = 5;

export function marcasMasCompradas(habitual: ProductoHabitual[], deProducto: Record<string, string>, listado: Listado): Marca[] {
  const veces = new Map<string, number>();
  for (const p of habitual) {
    const id = deProducto[p.id_producto];
    if (id && listado.porId.has(id)) veces.set(id, (veces.get(id) ?? 0) + p.tickets);
  }
  return [...veces].sort((a, b) => b[1] - a[1]).slice(0, MAXIMO).map(([id]) => listado.porId.get(id)!);
}

export function useHabituales(listado: Listado, leer: () => ProductoHabitual[], pedir: (codigos: string[]) => Promise<Record<string, string>>): Marca[] {
  const [habitual] = useState(leer);
  const [marcas, setMarcas] = useState<Marca[]>([]);
  useEffect(() => {
    if (habitual.length === 0) return;
    let vigente = true;
    pedir(habitual.map((p) => p.id_producto))
      .then((d) => vigente && setMarcas(marcasMasCompradas(habitual, d, listado)))
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [habitual, listado, pedir]);
  return marcas;
}
