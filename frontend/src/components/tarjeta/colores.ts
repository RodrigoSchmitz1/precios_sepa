/*
  El color de cada tarjeta dibujada, por su lugar en la lista: sumar otra no
  cambia las que ya estan. Plenos y oscuros para que el texto blanco pase AA
  (lo comprueba contraste.test.ts); sin logos de bancos ni de redes de pago.
*/
export const COLORES_DE_TARJETA = ["#c43d0b", "#1f5fd6", "#0b7468", "#7a1f5c", "#4327d9", "#33415c"];

export const colorDeTarjeta = (indice: number) => COLORES_DE_TARJETA[indice % COLORES_DE_TARJETA.length];
