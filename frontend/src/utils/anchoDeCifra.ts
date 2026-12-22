/*
  Cuanto mide una cifra con la letra de cartel (Sofia Sans Extra Condensed 800),
  en em. Sirve para darle el cuerpo mas grande que entra en un renglon.
  Medido en el navegador; redondeado hacia arriba, y alcanza tambien para la
  letra de reemplazo (Arial Narrow).
*/
const ANCHOS: Record<string, number> = { $: 0.46, ".": 0.25, ",": 0.25, " ": 0.23, "\u00a0": 0.23, "\u202f": 0.23, U: 0.6, S: 0.56, "%": 0.75 };

export function anchoDeCifra(texto: string): number {
  return Math.round([...texto].reduce((s, c) => s + (ANCHOS[c] ?? 0.47), 0) * 1000) / 1000;
}
