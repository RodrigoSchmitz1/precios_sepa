/*
  Los puntos de Changuito (openspec puntos-changuito). El nombre, los valores y
  el texto del canje los entrega la API: aca no se escribe ninguno a mano.
  Apagados (PUNTOS_ACTIVOS), la app no muestra nada de puntos.
*/
import { pedir } from "./cuentas";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

export type ConstantesDePuntos = {
  nombre: { singular: string; plural: string };
  pesos_por_punto: number;
  puntos_invitada: number;
  texto_del_canje: string;
};

export type EstadoDePuntos = { activo: false } | ({ activo: true } & ConstantesDePuntos);

export type ProductoDeMarca = { id: string; nombre: string; pesos: number; tickets: number };
export type MarcaConPuntos = { marca: string; puntos: number; pesos: number; resto: number; tickets: number; productos: ProductoDeMarca[] };
export type Movimiento = { fecha: number; motivo: "ticket" | "invitacion"; puntos: number; doble: boolean; marcas: { marca: string; puntos: number }[] };
export type MisPuntos = { activo: false } | ({ activo: true; saldo: number; movimientos: Movimiento[]; marcas: MarcaConPuntos[] } & ConstantesDePuntos);

export type ResultadoDeTicket =
  | { activo: false }
  | { activo: true; suma: boolean; puntos: number; doble?: boolean; motivo?: string; mensaje?: string; saldo?: number };

let estado: Promise<EstadoDePuntos> | null = null;

/** Si los puntos estan prendidos. Se pregunta una vez; ante un error se asume apagado, pero esa
 *  respuesta no se guarda: la proxima pantalla vuelve a preguntar. */
export function estadoDePuntos(): Promise<EstadoDePuntos> {
  if (estado) return estado;
  const pedido: Promise<EstadoDePuntos> = fetch(`${API_BASE}/puntos/estado`)
    .then(async (r) => {
      if (!r.ok) throw new Error("estado");
      return (await r.json()) as EstadoDePuntos;
    })
    .catch(() => {
      if (estado === pedido) estado = null;
      return { activo: false as const };
    });
  estado = pedido;
  return pedido;
}

export const reiniciarEstadoDePuntos = () => {
  estado = null;
};

export const misPuntos = () => pedir<MisPuntos>("/puntos");

export type TicketParaPuntos = {
  cuit: string;
  comprobante: string;
  cae: string;
  cae_vencimiento: string | null;
  fecha: string | null;
  total: number | null;
  /** La suma de los descuentos del ticket: las lineas van antes de descuentos y el total despues. */
  descuentos: number;
  lineas: { id_producto: string; importe: number }[];
};

export const sumarTicket = (ticket: TicketParaPuntos) => pedir<ResultadoDeTicket>("/puntos/ticket", ticket);
