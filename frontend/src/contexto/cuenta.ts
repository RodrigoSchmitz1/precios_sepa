import { createContext, useContext } from "react";
import type { Proveedor } from "../utils/sesion";
import type { EstadoCuenta } from "../utils/sincronizar";

/*
  La cuenta y el hogar (openspec gastos-compartidos). Lo arma ProveedorCuenta,
  adentro del Layout. Sin proveedor (o con el interruptor apagado) todo queda
  apagado: Mis gastos funciona como antes y no ofrece cuenta.
*/
export type EstadoDeLaCuenta = {
  /** El interruptor de la API y la configuracion del sitio. null mientras se pregunta. */
  activo: boolean | null;
  /** La cuenta con sesion iniciada, o null. */
  cuenta: EstadoCuenta | null;
  /** Iniciando sesion o hablando con la API. */
  ocupado: boolean;
  /** Cuantos gastos del telefono preguntar si se suben (primera vez); 0 si no hay que preguntar. */
  preguntaSubida: number;
  /** Un aviso para mostrar (borrado a medias, error al iniciar sesion...). */
  aviso: string | null;
  /** Sube cada vez que cambian los datos guardados: la pagina los vuelve a leer. */
  revision: number;
  /** Pregunta el interruptor (una vez) cuando una pantalla lo necesita. */
  consultar: () => void;
  iniciar: (proveedor: Proveedor) => Promise<void>;
  responderSubida: (subir: boolean) => void;
  cerrarSesion: (conCopia: boolean) => Promise<void>;
  borrarCuenta: () => Promise<string>;
  /** Vuelve a leer la cuenta guardada y avisa que los datos cambiaron (despues de sincronizar o de una accion del hogar). */
  recargar: () => void;
  cerrarAviso: () => void;
};

export const CUENTA_APAGADA: EstadoDeLaCuenta = {
  activo: false,
  cuenta: null,
  ocupado: false,
  preguntaSubida: 0,
  aviso: null,
  revision: 0,
  consultar: () => undefined,
  iniciar: async () => undefined,
  responderSubida: () => undefined,
  cerrarSesion: async () => undefined,
  borrarCuenta: async () => "",
  recargar: () => undefined,
  cerrarAviso: () => undefined,
};

export const ContextoCuenta = createContext<EstadoDeLaCuenta>(CUENTA_APAGADA);

export function useCuenta(): EstadoDeLaCuenta {
  return useContext(ContextoCuenta);
}
