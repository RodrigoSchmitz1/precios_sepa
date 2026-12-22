import { cierreDeHoy } from "../../utils/tarjetaDePromo";
import { nombreDelMes } from "../../utils/tarjetaCredito";

/** "Cierra hoy", "Cierra en 5 días" o "Cierra el 18 de enero". */
export function textoDeCierre(hoy: string, cierre: number): string {
  const c = cierreDeHoy(hoy, cierre);
  if (c.enDias === 0) return "Cierra hoy";
  if (c.cierra.slice(0, 7) === hoy.slice(0, 7)) return `Cierra en ${c.enDias} ${c.enDias === 1 ? "día" : "días"}`;
  return `Cierra el ${Number(c.cierra.slice(8, 10))} de ${nombreDelMes(c.cierra.slice(0, 7), Number(c.cierra.slice(0, 4)))}`;
}
