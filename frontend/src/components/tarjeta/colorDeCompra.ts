import { TONOS } from "../../utils/laminas";

/** El color de una compra sale de su id: es el mismo en todos los meses y no cambia al anotar otra. */
export function colorDeCompra(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `var(--color-lamina-${TONOS[h % TONOS.length]})`;
}
