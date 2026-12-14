/*
  La tarjeta de ejemplo de Tarjeta, para ver la pantalla antes de cargar nada.
  Vive solo en memoria: nunca se guarda.
*/
import { CIERRE_POR_DEFECTO, sumarMeses, type ConsumoTarjeta, type TarjetaCredito } from "./tarjetaCredito";

export const TARJETA_DE_EJEMPLO: TarjetaCredito = { id: "ejemplo", nombre: "Tu tarjeta", cierre: CIERRE_POR_DEFECTO };

export function consumosDeEjemplo(mesActual: string): ConsumoTarjeta[] {
  const consumo = (id: string, comercio: string, total: number, cuotas: number): ConsumoTarjeta => ({
    id,
    tarjeta: TARJETA_DE_EJEMPLO.id,
    fecha: `${mesActual}-01`,
    comercio,
    moneda: "ARS",
    total,
    cuotas,
    primera_cuota: sumarMeses(mesActual, 1),
    creado: 0,
    actualizado: 0,
  });
  return [consumo("ejemplo-1", "Heladera", 600000, 6), consumo("ejemplo-2", "Zapatillas", 90000, 3)];
}
