/** Un monto escrito como en la Argentina: "43.900", "43900,50", "$ 1.234". */
export function leerMonto(texto: string): number | null {
  let limpio = texto.replace(/[$\s]/g, "");
  if (!limpio) return null;
  if (limpio.includes(",")) limpio = limpio.replace(/\./g, "").replace(",", ".");
  // "43.900" con punto de miles y sin coma: tres digitos despues del ultimo punto.
  else if (/^\d{1,3}(\.\d{3})+$/.test(limpio)) limpio = limpio.replace(/\./g, "");
  const valor = Number(limpio);
  return Number.isFinite(valor) && valor >= 0 ? Math.round(valor * 100) / 100 : null;
}

const PARA_ESCRIBIR = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2, useGrouping: true });

/** Un monto guardado, listo para editarlo en un campo: "450.000", "1.234,5". */
export function montoParaEscribir(valor: number): string {
  return PARA_ESCRIBIR.format(valor);
}

/*
  Los puntos de miles mientras se escribe (pedido de Rodrigo del 05-12: con
  "12000000" no se sabe cuantos ceros hay; "12.000.000" se lee). Los puntos los
  pone el campo; la coma es el decimal. Un punto tecleado al final es la coma
  (hay teclados de telefono que solo tienen punto), y "1234.56" pegado tambien:
  sin puntos de miles antes, un punto con uno o dos digitos detras es decimal.
*/
export function ponerPuntos(texto: string): string {
  let t = texto.replace(/[^\d.,]/g, "");
  if (!t.includes(",")) {
    if (t.endsWith(".")) t = `${t.slice(0, -1)},`;
    else if (/^\d{4,}\.\d{1,2}$/.test(t)) t = t.replace(".", ",");
  }
  const coma = t.indexOf(",");
  const entera = (coma < 0 ? t : t.slice(0, coma)).replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const conPuntos = entera.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  if (coma < 0) return conPuntos;
  const decimales = t.slice(coma + 1).replace(/\D/g, "").slice(0, 2);
  return `${conPuntos || "0"},${decimales}`;
}

/** Donde queda el cursor despues de poner los puntos: delante de los mismos digitos que tenia
 *  detras (contar desde el final aguanta el "0" que se agrega delante de una coma tecleada sola). */
export function posicionTrasPuntos(crudo: string, cursor: number, formateado: string): number {
  const detras = crudo.slice(cursor).replace(/[^\d,]/g, "").length;
  if (detras === 0) return formateado.length;
  let vistos = 0;
  for (let i = formateado.length - 1; i >= 0; i--) {
    if (/[\d,]/.test(formateado[i])) vistos++;
    // Entre un digito y un punto, el cursor va delante del punto: pegado al digito.
    if (vistos === detras) return i > 0 && formateado[i - 1] === "." ? i - 1 : i;
  }
  return 0;
}

/*
  Borrar justo sobre un punto de miles no haria nada: el campo lo vuelve a
  poner. Entonces se borra el digito de al lado, como si el punto no estuviera
  (con Retroceso el de la izquierda; con Suprimir el de la derecha).
*/
export function sinPuntoBorrado(antes: string, crudo: string, cursor: number, tipo?: string): { crudo: string; posicion: number } {
  const borroUnPunto = antes.length - crudo.length === 1 && antes[cursor] === "." && antes.slice(0, cursor) + antes.slice(cursor + 1) === crudo;
  if (!borroUnPunto) return { crudo, posicion: cursor };
  if (tipo === "deleteContentForward") return { crudo: crudo.slice(0, cursor) + crudo.slice(cursor + 1), posicion: cursor };
  if (cursor === 0) return { crudo, posicion: cursor };
  return { crudo: crudo.slice(0, cursor - 1) + crudo.slice(cursor), posicion: cursor - 1 };
}
