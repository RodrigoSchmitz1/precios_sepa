import { useState } from "react";
import { useCuenta } from "./cuenta";
import { partesIguales, problemaDelReparto, type QuienPagoValor } from "../utils/reparto";

/**
 * El estado del formulario: el valor elegido y si se puede guardar. Sin hogar,
 * valor null. "Partes iguales" sale explicito, entre los miembros de hoy.
 */
export function useQuienPago(inicial?: Partial<QuienPagoValor>) {
  const { cuenta } = useCuenta();
  const miembros = cuenta?.hogar?.miembros.filter((m) => !m.ex) ?? [];
  const yo = cuenta?.uid ?? "";
  const [valor, setValor] = useState<QuienPagoValor>({ pago_de: inicial?.pago_de || yo, reparto: inicial?.reparto ?? null });
  const enHogar = !!cuenta?.hogar;
  return {
    enHogar,
    miembros,
    valor: enHogar ? { ...valor, reparto: valor.reparto ?? partesIguales(miembros) } : null,
    problema: enHogar ? problemaDelReparto(valor.reparto) : null,
    setValor,
  };
}
