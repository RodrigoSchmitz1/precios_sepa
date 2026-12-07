import { useMemo } from "react";
import { hoyEnArgentina, leerGastos } from "../utils/gastos";
import type { TopeRestanteDe } from "../utils/promosBancarias";
import { leerPersonales } from "../utils/sincronizar";
import { topeRestante } from "../utils/topes";
import { useCuenta } from "./cuenta";
import { usePromosBancarias } from "./usePromosBancarias";

/*
  Cuanto tope le queda al usuario en cada promo, hoy (openspec tope-restante-y-
  reintegro-esperado): con los gastos guardados en el telefono (los del hogar y
  los propios) y, en un hogar, solo los que pago esta persona. Se vuelve a
  calcular cuando cambian los datos de la cuenta. Sin gastos, el tope entero.
*/
/** `fecha`: el dia para el que se calcula (por defecto, hoy). */
export function useTopeRestante(fecha?: string): TopeRestanteDe {
  const { activo, cuenta, revision } = useCuenta();
  const estado = usePromosBancarias();
  const promos = estado && estado !== "error" ? estado.promos : null;
  const yo = activo === true && cuenta?.hogar ? cuenta.uid : null;
  return useMemo(() => {
    const gastos = [...leerGastos(), ...(activo === true && cuenta ? leerPersonales() : [])];
    const dia = fecha ?? hoyEnArgentina();
    return (promo) => topeRestante(promo, gastos, dia, yo, promos ?? []);
    // revision: los gastos guardados cambiaron (sincronizacion o accion del hogar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promos, yo, activo, cuenta, revision, fecha]);
}
