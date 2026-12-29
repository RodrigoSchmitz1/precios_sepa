/* En que orden salen las marcas, y como se buscan. Funciones puras. */
import type { Marca, ProductoDeMarca } from "../../api/marcas";

/** Las de rubro, primero las con oferta cerca, mezcladas para que no salgan todas las yerbas juntas. */
export function ordenar(marcas: Marca[], ofertas: Record<string, number>): Marca[] {
  const grupos = new Map<string, Marca[]>();
  for (const m of marcas) {
    if (!m.rubro) continue;
    const grupo = grupos.get(m.rubro);
    if (grupo) grupo.push(m);
    else grupos.set(m.rubro, [m]);
  }
  const listas = [...grupos.values()].map((g) => [...g].sort((a, b) => Number(!ofertas[a.id]) - Number(!ofertas[b.id])));
  const salida: Marca[] = [];
  for (let k = 0; listas.some((l) => k < l.length); k++) for (const l of listas) if (l[k]) salida.push(l[k]);
  return salida;
}

export const sinSignos = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "");

/** Sin mayusculas, tildes ni signos; primero las que empiezan con lo escrito. */
export function buscar(marcas: Marca[], texto: string): Marca[] {
  const q = sinSignos(texto);
  if (!q) return [];
  const empiezan: Marca[] = [];
  const tienen: Marca[] = [];
  for (const m of marcas) {
    const donde = Math.max(sinSignos(m.nombre).indexOf(q), -1);
    const porId = m.id.indexOf(q);
    if (donde === 0 || porId === 0) empiezan.push(m);
    else if (donde > 0 || porId > 0) tienen.push(m);
  }
  return [...empiezan, ...tienen];
}

/** El precio mas bajo entre las cadenas de la zona, con la cadena; si no, "desde" el mas bajo. */
export function precioDe(p: ProductoDeMarca, cadenas: Set<string> | null): { rotulo: string; valor: number } | null {
  const cerca = cadenas && p.precios.find(([c]) => cadenas.has(c));
  if (cerca) return { rotulo: cerca[0], valor: cerca[1] };
  return p.precios[0] ? { rotulo: "desde", valor: p.precios[0][1] } : null;
}

export const DE_A = 40;
/* Al bajar entran de a pocas: 40 juntas trababan un telefono lento. */
export const TANDA = 8;
/* Lo elegido en Marcas dura la visita: volver de una marca deja la grilla como estaba. */
export const elegido = { texto: "", rubro: "Todas", cuantas: DE_A };
export const olvidarBusqueda = () => void Object.assign(elegido, { texto: "", rubro: "Todas", cuantas: DE_A });
