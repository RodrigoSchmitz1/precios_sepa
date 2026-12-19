import { formatearValor } from "../nutricion";
import type { Momento } from "../comidasGuardadas";
import { comeMuyPoco, deMomento, del, totalDe, type Ctx } from "./contexto";
import type { Humor } from "./consejos";

/*
  Reaccion al anotar (openspec ayudante-fitness): una frase corta sobre la comida
  que se acaba de anotar. Festeja si llega a la proteina por comida o sugiere con
  que completarla. Nunca festeja si el usuario viene comiendo muy poco.
*/

export type Reaccion = { texto: string; humor: Humor };

const CON_ARTICULO: Partial<Record<Momento, string>> = { desayuno: "el desayuno", almuerzo: "el almuerzo", merienda: "la merienda", cena: "la cena" };

export function reaccionAlAnotar(ctx: Ctx, momento: Momento | undefined): Reaccion | null {
  if (!momento || !CON_ARTICULO[momento]) return null;
  const lista = deMomento(del(ctx, ctx.hoy), momento);
  if (lista.length === 0) return null;
  if (comeMuyPoco(ctx)) return { texto: "Anotado. Para rendir hay que comer: sumale algo más a tu día.", humor: "alentando" };
  const proteinas = totalDe({ ...ctx, dias: { [ctx.hoy]: lista } }, ctx.hoy).proteinas;
  const redondo = Math.round(proteinas);
  if (proteinas >= ctx.proteinaPorComida) return { texto: `¡${formatearValor(redondo)} g de proteína en ${CON_ARTICULO[momento]}, bien ahí!`, humor: "festejando" };
  if (momento === "merienda") return null;
  const falta = Math.ceil(ctx.proteinaPorComida - proteinas);
  return { texto: `Anotado: ${formatearValor(redondo)} g de proteína. Para llegar a ${ctx.proteinaPorComida} g sumale un huevo o un yogur (faltan ${falta} g).`, humor: "contenta" };
}
