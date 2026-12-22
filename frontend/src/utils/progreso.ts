import { MOMENTOS, claveDeAlimento, totalDelDia, type Nutriente } from "./comidas";
import { correrDia, type Anotacion, type Momento } from "./comidasGuardadas";

/*
  Los datos del Progreso nuevo (openspec fitness-progreso-y-cuidado): cada dia
  repartido por comida y lo que mas se comio.
*/

type Dias = Record<string, Anotacion[]>;

/** Una comida de un dia; sin momento asignado va aparte. */
export type Parte = { momento: Momento | undefined; valor: number };
/** total null: ese dia no se anoto nada (no es cero). */
export type DiaDeProgreso = { fecha: string; total: number | null; partes: Parte[] };

const momentoValido = (a: Anotacion) => (a.momento && MOMENTOS.includes(a.momento) ? a.momento : undefined);

/** Los `cantidad` dias que terminan en `hoy`, del mas viejo al de hoy. */
export function porDia(dias: Dias, hoy: string, cantidad: number, nutriente: Nutriente): DiaDeProgreso[] {
  return Array.from({ length: cantidad }, (_, i) => {
    const fecha = correrDia(hoy, i - (cantidad - 1));
    const lista = dias[fecha] ?? [];
    if (lista.length === 0) return { fecha, total: null, partes: [] };
    const partes = [...MOMENTOS, undefined].flatMap((momento) => {
      const suyas = lista.filter((a) => momentoValido(a) === momento);
      return suyas.length ? [{ momento, valor: totalDelDia(suyas)[nutriente] }] : [];
    });
    return { fecha, total: totalDelDia(lista)[nutriente], partes };
  });
}

export type MasComido = { clave: string; anotacion: Anotacion; veces: number };

/** Los alimentos con mas anotaciones en los ultimos `cantidad` dias; a igual cantidad, el mas reciente. */
export function masComidos(dias: Dias, hoy: string, cantidad = 30, tope = 3): MasComido[] {
  const porClave = new Map<string, MasComido>();
  for (let i = 0; i < cantidad; i++) {
    for (const anotacion of [...(dias[correrDia(hoy, -i)] ?? [])].reverse()) {
      const clave = claveDeAlimento(anotacion);
      const ya = porClave.get(clave);
      if (ya) ya.veces += 1;
      else porClave.set(clave, { clave, anotacion, veces: 1 });
    }
  }
  return [...porClave.values()].sort((a, b) => b.veces - a.veces).slice(0, tope);
}
