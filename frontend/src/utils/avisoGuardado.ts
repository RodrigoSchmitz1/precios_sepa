/*
  El aviso de promo bancaria como lo recuerda el telefono (openspec
  aviso-de-promo-bancaria): si esta prendido, el dia, los super que se sacaron y
  lo ultimo que se mando al servidor.
*/
import { useSyncExternalStore } from "react";
import { DIAS_SEMANA, type DiaSemana } from "./promosBancarias";

export const CLAVE_AVISO = "changuito.aviso-de-promo.v1";

export type Enviado = { bancos: string[]; segmentos: string[]; cadenas: string[]; dia: DiaSemana | null };

export type AvisoGuardado = {
  activo: boolean;
  /** La direccion de avisos anotada en el servidor. */
  direccion: string | null;
  dia: DiaSemana | null;
  /** Los super sacados a mano ("Coto"): no vuelven al cambiar de zona. */
  sacados: string[];
  ultimoAviso: string | null;
  enviado: Enviado | null;
  /** Direcciones que hay que borrar del servidor cuando vuelva la conexion. */
  porBorrar: string[];
  /** Cuantas veces se apago: un pedido empezado antes ya no puede escribir nada. */
  apagados: number;
};

const VACIO: AvisoGuardado = { activo: false, direccion: null, dia: null, sacados: [], ultimoAviso: null, enviado: null, porBorrar: [], apagados: 0 };

const textos = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
const texto = (x: unknown): string | null => (typeof x === "string" ? x : null);
const dia = (x: unknown): DiaSemana | null => ((DIAS_SEMANA as readonly unknown[]).includes(x) ? (x as DiaSemana) : null);

function interpretar(crudo: string | null): AvisoGuardado {
  try {
    const d = JSON.parse(crudo ?? "null");
    if (!d || typeof d !== "object") return VACIO;
    const e = d.enviado;
    return {
      activo: d.activo === true,
      direccion: texto(d.direccion),
      dia: dia(d.dia),
      sacados: textos(d.sacados),
      ultimoAviso: texto(d.ultimoAviso),
      enviado: e ? { bancos: textos(e.bancos), segmentos: textos(e.segmentos), cadenas: textos(e.cadenas), dia: dia(e.dia) } : null,
      porBorrar: textos(d.porBorrar),
      apagados: Number.isInteger(d.apagados) ? d.apagados : 0,
    };
  } catch {
    return VACIO;
  }
}

const EVENTO = "changuito-aviso-de-promo";
let cache: { crudo: string | null; aviso: AvisoGuardado } = { crudo: null, aviso: VACIO };

export function leerAviso(): AvisoGuardado {
  let crudo: string | null;
  try {
    crudo = window.localStorage.getItem(CLAVE_AVISO);
  } catch {
    return cache.aviso;
  }
  if (crudo !== cache.crudo) cache = { crudo, aviso: interpretar(crudo) };
  return cache.aviso;
}

export function cambiarAviso(cambios: Partial<AvisoGuardado>): void {
  const aviso = { ...leerAviso(), ...cambios };
  const crudo = JSON.stringify(aviso);
  try {
    window.localStorage.setItem(CLAVE_AVISO, crudo);
  } catch {
    // Sin almacenamiento vale solo en esta visita.
    cache = { crudo, aviso };
  }
  window.dispatchEvent(new Event(EVENTO));
}

function suscribir(avisar: () => void): () => void {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

export function useAvisoGuardado(): AvisoGuardado {
  return useSyncExternalStore(suscribir, leerAviso, () => VACIO);
}
