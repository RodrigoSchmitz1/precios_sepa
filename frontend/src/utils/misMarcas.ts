/*
  Lo de Comunidad que queda en el telefono (openspec comunidad-con-marcas-reales):
  las marcas seguidas, los pedidos de desafio y las ofertas ya vistas. Como
  avisos.ts: cada acceso va envuelto, porque en modo incognito o con el
  almacenamiento lleno localStorage tira excepcion.
*/
import { useSyncExternalStore } from "react";

export type Seguida = { id: string; nombre: string; desde: string; silenciada: boolean };
export type Pedido = {
  id: string;
  /** Al azar, distinto para cada marca: con el se saca. */
  numero: string;
  estado: "por-mandar" | "mandado" | "por-sacar";
  /** Ya se intento mandar: puede haber llegado aunque no volviera la respuesta. */
  intentado?: boolean;
};
export type MisMarcas = { seguidas: Seguida[]; pedidos: Pedido[]; vistas: string[] };

const CLAVE = "changuito.marcas.v1";
const EVENTO = "changuito-marcas";
export const MAXIMO_SEGUIDAS = 50;
const MAXIMO_PEDIDOS = 200;
const MAXIMO_VISTAS = 300;
const VACIO: MisMarcas = { seguidas: [], pedidos: [], vistas: [] };
const ID = /^[a-z0-9]{2,60}$/;

const esSeguida = (x: unknown): x is Seguida => {
  const s = x as Seguida;
  return typeof s?.id === "string" && ID.test(s.id) && typeof s.nombre === "string";
};
const esPedido = (x: unknown): x is Pedido => {
  const p = x as Pedido;
  return typeof p?.id === "string" && ID.test(p.id) && typeof p.numero === "string" && ["por-mandar", "mandado", "por-sacar"].includes(p.estado);
};

let cache: { crudo: string | null; datos: MisMarcas } = { crudo: null, datos: VACIO };

export function leerMarcas(): MisMarcas {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    // useSyncExternalStore exige devolver el mismo objeto si nada cambio.
    if (crudo === cache.crudo) return cache.datos;
    let datos = VACIO;
    try {
      const d = crudo ? (JSON.parse(crudo) as Partial<MisMarcas>) : null;
      if (d) {
        datos = {
          seguidas: Array.isArray(d.seguidas) ? d.seguidas.filter(esSeguida).slice(0, MAXIMO_SEGUIDAS) : [],
          pedidos: Array.isArray(d.pedidos) ? d.pedidos.filter(esPedido) : [],
          vistas: Array.isArray(d.vistas) ? d.vistas.filter((v) => typeof v === "string") : [],
        };
      }
    } catch {
      // Guardado roto: se empieza de nuevo.
    }
    cache = { crudo, datos };
    return datos;
  } catch {
    return cache.datos;
  }
}

/** false si el navegador no deja guardar. */
export function guardarMarcas(datos: MisMarcas): boolean {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(datos));
  } catch {
    return false;
  }
  window.dispatchEvent(new Event(EVENTO));
  return true;
}

export type ResultadoSeguir = "agregado" | "sacado" | "tope" | "sin-guardar";

export function alternarSeguida(marca: { id: string; nombre: string }, hoy: string): ResultadoSeguir {
  const d = leerMarcas();
  if (d.seguidas.some((s) => s.id === marca.id)) {
    return guardarMarcas({ ...d, seguidas: d.seguidas.filter((s) => s.id !== marca.id) }) ? "sacado" : "sin-guardar";
  }
  if (d.seguidas.length >= MAXIMO_SEGUIDAS) return "tope";
  const nueva = { id: marca.id, nombre: marca.nombre, desde: hoy, silenciada: false };
  return guardarMarcas({ ...d, seguidas: [...d.seguidas, nueva] }) ? "agregado" : "sin-guardar";
}

export function seguirVarias(marcas: { id: string; nombre: string }[], hoy: string): ResultadoSeguir {
  let resultado: ResultadoSeguir = "agregado";
  for (const m of marcas) {
    if (leerMarcas().seguidas.some((s) => s.id === m.id)) continue;
    resultado = alternarSeguida(m, hoy);
    if (resultado !== "agregado") break;
  }
  return resultado;
}

export function alternarSilencio(id: string): boolean {
  const d = leerMarcas();
  return guardarMarcas({ ...d, seguidas: d.seguidas.map((s) => (s.id === id ? { ...s, silenciada: !s.silenciada } : s)) });
}

/** Una oferta es la misma si coinciden producto, cadena y precio. */
export const claveDeOferta = (o: { id_producto: string; cadena: string; precio_promo: number | null }) =>
  `${o.id_producto}|${o.cadena}|${o.precio_promo}`;

export function marcarVistas(claves: string[]): void {
  const d = leerMarcas();
  const nuevas = claves.filter((c) => !d.vistas.includes(c));
  if (nuevas.length) guardarMarcas({ ...d, vistas: [...d.vistas, ...nuevas].slice(-MAXIMO_VISTAS) });
}

export const estaPedida = (d: MisMarcas, id: string) => d.pedidos.some((p) => p.id === id && p.estado !== "por-sacar");

/** Un numero al azar con forma de UUID 4; randomUUID no existe sin https. */
function numeroAlAzar(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Pide o se arrepiente. Devuelve si quedo pedida; null si no se pudo guardar. */
export function alternarPedido(id: string): boolean | null {
  const d = leerMarcas();
  const previo = d.pedidos.find((p) => p.id === id);
  const sinEl = d.pedidos.filter((p) => p.id !== id);
  let queda: Pedido | null;
  if (!previo) queda = { id, numero: numeroAlAzar(), estado: "por-mandar" };
  else if (previo.estado === "por-sacar") queda = { ...previo, estado: "por-mandar" };
  // Si nunca salio del telefono, arrepentirse no manda nada.
  else if (previo.estado === "por-mandar" && !previo.intentado) queda = null;
  else queda = { ...previo, estado: "por-sacar" };
  const pedidos = queda ? [...sinEl, queda].slice(-MAXIMO_PEDIDOS) : sinEl;
  if (!guardarMarcas({ ...d, pedidos })) return null;
  return queda !== null && queda.estado !== "por-sacar";
}

function suscribir(avisar: () => void): () => void {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

export function useMisMarcas(): MisMarcas {
  return useSyncExternalStore(suscribir, leerMarcas, () => VACIO);
}
