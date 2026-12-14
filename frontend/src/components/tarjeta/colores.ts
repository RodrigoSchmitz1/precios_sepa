/*
  Los fondos de las tarjetas dibujadas, por orden. Oscuros para que el texto
  blanco pase AA (lo comprueba contraste.test.ts); sin logos de bancos ni de
  redes de pago.
*/
export const FONDOS_DE_TARJETA: [string, string][] = [
  ["#4327d9", "#14123a"],
  ["#0b5d6b", "#0a2233"],
  ["#7a1f5c", "#240d30"],
  ["#0a6146", "#05261f"],
  ["#8a3b0e", "#2b1206"],
  ["#33415c", "#10151f"],
];

export const fondoDeTarjeta = (indice: number) => {
  const [de, a] = FONDOS_DE_TARJETA[indice % FONDOS_DE_TARJETA.length];
  return `linear-gradient(135deg, ${de}, ${a})`;
};
