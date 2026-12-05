/*
  Importes de la tarjeta: las cuotas pueden tener centavos (1.000 en 3 cuotas son
  333,34 + 333,33 + 333,33), asi que aca se muestran hasta 2 decimales; los
  dolares van con "US$" y nunca se suman a los pesos.
*/
const PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const DOLARES = new Intl.NumberFormat("es-AR", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });

export function importe(valor: number, moneda: "ARS" | "USD" = "ARS"): string {
  return (moneda === "USD" ? DOLARES : PESOS).format(valor);
}

/** "$ 50.000 y US$ 20", "$ 50.000" o "US$ 20". */
export function pesosYDolares(pesos: number, dolares: number): string {
  if (pesos > 0 && dolares > 0) return `${importe(pesos)} y ${importe(dolares, "USD")}`;
  return dolares > 0 ? importe(dolares, "USD") : importe(pesos);
}
