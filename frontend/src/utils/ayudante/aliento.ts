/*
  El aliento de las mascotas: siempre en positivo, sobre lo que la persona hizo
  (anotar, moverse), nunca sobre cuanto comio de mas o de menos.
*/

/** Pide a la mascota animada que festeje. */
export const EVENTO_FELICITAR = "changuito:felicitar";

const CAMINATA = ["¡Bien ahí! Esa caminata cuenta un montón.", "¡Qué grande! Cada paso suma.", "¡Buenísimo! Saliste a caminar y eso ya es un logro."];
const CORRIDA = ["¡Crack! Qué buena corrida.", "¡Tremendo! Saliste a correr y la rompiste.", "¡Vamos todavía! Esa corrida vale oro."];

/** Una frase distinta cada vez; `n` es cuantas van anotadas. */
export const alientoPorMoverse = (que: "caminar" | "correr", n: number) => (que === "correr" ? CORRIDA : CAMINATA)[n % 3];
