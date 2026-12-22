import { MOMENTOS, totalDelDia } from "../../utils/comidas";
import { type Anotacion, type Momento } from "../../utils/comidasGuardadas";
import type { Placa } from "./marioneta/marioneta.js";

/*
  El color de cada comida y los discos que carga la barra (openspec
  fitness-con-estilo-nuevo). Cada comida tiene siempre el mismo color: en el
  fondo, en su disco y en sus cartas. El lima no se usa: es del ahorro.
*/

const OSCURO = "#17142e";
const CLARO = "#fff";

type Color = { color: string; tinta: string; fondo: string; sobre: string };

const de = (color: string, tinta = OSCURO, fondo = color, sobre = tinta): Color => ({ color, tinta, fondo, sobre });

export const COLOR: Record<Momento, Color> = {
  desayuno: de("#ffc62e"),
  almuerzo: de("#ff6a45"),
  merienda: de("#ff9ed2"),
  cena: de("#7055f5", CLARO, "#2c1c86"),
  colacion: de("#35d0a5"),
};

/** Sin comidas: el fondo lavanda. */
export const SIN_COMIDAS = de("#b9b6c9", OSCURO, "#d5cdfb");

export const momentoDe = (a: Anotacion): Momento | undefined => (a.momento && MOMENTOS.includes(a.momento) ? a.momento : undefined);

export const colorDe = (momento: Momento | undefined): Color => (momento ? COLOR[momento] : SIN_COMIDAS);

/** La ultima comida anotada: le da color al fondo. */
export function ultimoMomento(anotaciones: Anotacion[]): Momento | undefined {
  for (let i = anotaciones.length - 1; i >= 0; i--) {
    const m = momentoDe(anotaciones[i]);
    if (m) return m;
  }
  return undefined;
}

/** Un disco por comida anotada; el de la ultima va afuera. Lo sin momento, en uno gris. */
export function placasDe(anotaciones: Anotacion[]): Placa[] {
  const orden = new Map<Momento | "sin", Anotacion[]>();
  for (const a of anotaciones) {
    const m = momentoDe(a) ?? "sin";
    const lista = [...(orden.get(m) ?? []), a];
    orden.delete(m);
    orden.set(m, lista);
  }
  return [...orden].map(([m, lista]) => {
    const kcal = Math.round(totalDelDia(lista).kcal);
    const { color, tinta } = colorDe(m === "sin" ? undefined : m);
    return { id: `${m}${kcal}`, nombre: m.toUpperCase(), kcal, color, tinta };
  });
}
