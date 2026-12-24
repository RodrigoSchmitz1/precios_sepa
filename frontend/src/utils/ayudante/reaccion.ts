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

const FELICITACION: Reaccion = { texto: "¡Bien ahí! Anotado. Venís cuidándote de diez.", humor: "festejando" };

export function reaccionAlAnotar(ctx: Ctx, momento: Momento | undefined): Reaccion | null {
  if (!momento) return null;
  const lista = deMomento(del(ctx, ctx.hoy), momento);
  if (lista.length === 0) return null;
  if (comeMuyPoco(ctx)) return { texto: "¡Bien por anotarlo! Para rendir hay que comer: sumale algo más a tu día, que te lo merecés.", humor: "alentando" };
  // Lo que no tiene meta de proteina (la colacion) se festeja igual.
  if (!CON_ARTICULO[momento]) return FELICITACION;
  const proteinas = totalDe({ ...ctx, dias: { [ctx.hoy]: lista } }, ctx.hoy).proteinas;
  const redondo = Math.round(proteinas);
  if (proteinas >= ctx.proteinaPorComida) return { texto: `¡${formatearValor(redondo)} g de proteína en ${CON_ARTICULO[momento]}, sos un crack!`, humor: "festejando" };
  if (momento === "merienda") return FELICITACION;
  const falta = Math.ceil(ctx.proteinaPorComida - proteinas);
  return { texto: `¡Bien ahí! Ya van ${formatearValor(redondo)} g de proteína. Con un huevo o un yogur llegás a ${ctx.proteinaPorComida} g (faltan ${falta} g).`, humor: "contenta" };
}
