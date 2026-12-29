/*
  Gastos especiales (openspec gasto-especial): un viaje o una salida con amigos,
  aparte de Mis gastos, compartido con un link y sin cuenta.

  - El link es /especial/<id>#<clave>. La clave va en el fragmento (no viaja al
    pedir la pagina) y se manda a la API en X-Clave-Especial.
  - El telefono recuerda los que creo o abrio (changuito.especiales.v1): el id,
    la clave, el nombre y quien es la persona en ese gasto especial.
  - El saldo reusa la regla del hogar: los gastos se pasan a Gasto con
    `reparto` en partes iguales entre los de `entre`.
*/
import { origenPublico } from "./plataforma";
import type { Gasto } from "../types";
import { saldoDelHogar, type Miembro, type PagoEntreMiembros, type Saldo } from "./saldoHogar";

const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";
export const CLAVE_ESPECIALES = "changuito.especiales.v1";

export type Participante = { id: string; nombre: string };
export type GastoEspecial = {
  id: string;
  descripcion: string;
  monto: number;
  fecha: string;
  pago_de: string;
  entre: string[];
  creado: number;
  actualizado: number;
};
export type PagoEspecial = { id: string; de: string; a: string; monto: number; fecha: string; creado: number };
export type Especial = {
  id: string;
  nombre: string;
  cerrado: boolean;
  version: number;
  participantes: Participante[];
  gastos: GastoEspecial[];
  pagos: PagoEspecial[];
};

export type Operacion =
  | { op: "anotar" | "editar"; gasto: Omit<GastoEspecial, "creado" | "actualizado"> }
  | { op: "borrar" | "borrar_pago"; id: string }
  | { op: "saldar"; pago: Omit<PagoEspecial, "creado"> }
  | { op: "sumarme"; nombre: string; a_los_anteriores?: boolean }
  | { op: "cerrar" | "reabrir" };

/** Una respuesta fallida, con el motivo y el mensaje de la API. estado 0 = sin red. */
export class FallaEspecial extends Error {
  estado: number;
  motivo: string;
  constructor(estado: number, motivo: string, mensaje: string) {
    super(mensaje);
    this.estado = estado;
    this.motivo = motivo;
  }
}

export const MENSAJE_SIN_RED = "No hay conexión. Lo que escribiste sigue acá: probá de nuevo en un rato.";
export const MENSAJE_APAGADO = "Los gastos especiales todavía no están disponibles.";

async function pedir<T>(ruta: string, opciones: RequestInit = {}, clave?: string): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API_BASE}${ruta}`, {
      ...opciones,
      headers: { ...(opciones.body ? { "Content-Type": "application/json" } : {}), ...(clave ? { "X-Clave-Especial": clave } : {}) },
    });
  } catch {
    throw new FallaEspecial(0, "sin_red", MENSAJE_SIN_RED);
  }
  const datos = await r.json().catch(() => null);
  if (!r.ok) {
    const d = datos?.detail;
    if (d && d.activo === false) throw new FallaEspecial(r.status, "apagado", MENSAJE_APAGADO);
    throw new FallaEspecial(r.status, d?.motivo ?? "error", d?.mensaje ?? "No se pudo. Probá de nuevo en un rato.");
  }
  return datos as T;
}

export async function especialesActivos(): Promise<boolean> {
  try {
    return (await pedir<{ activo: boolean }>("/especiales/estado")).activo === true;
  } catch {
    return false;
  }
}

let activoCache: Promise<boolean> | null = null;
/** Si el servicio esta prendido: una consulta por carga de la app. */
export function consultarActivos(): Promise<boolean> {
  activoCache ??= especialesActivos();
  return activoCache;
}
export function reiniciarEspecialesParaTests(): void {
  activoCache = null;
}

export function crearEspecial(nombre: string, participantes: string[]): Promise<{ id: string; clave: string; especial: Especial }> {
  return pedir("/especiales", { method: "POST", body: JSON.stringify({ nombre, participantes }) });
}

export function leerEspecial(id: string, clave: string): Promise<Especial> {
  return pedir(`/especiales/${encodeURIComponent(id)}`, {}, clave);
}

export function cambiarEspecial(id: string, clave: string, op: Operacion): Promise<Especial> {
  return pedir(`/especiales/${encodeURIComponent(id)}/cambios`, { method: "POST", body: JSON.stringify(op) }, clave);
}

// ---------------------------------------------------------------------------
// El link
// ---------------------------------------------------------------------------
export function rutaDelEspecial(id: string, clave: string): string {
  return `/especial/${id}#${clave}`;
}

export function linkDelEspecial(id: string, clave: string, origen = origenPublico()): string {
  return `${origen}${rutaDelEspecial(id, clave)}`;
}

// ---------------------------------------------------------------------------
// La lista del telefono
// ---------------------------------------------------------------------------
export type EspecialGuardado = { id: string; clave: string; nombre: string; yo: string | null; cerrado?: boolean; abierto_en: number };

export function leerMisEspeciales(): EspecialGuardado[] {
  try {
    const d = JSON.parse(window.localStorage.getItem(CLAVE_ESPECIALES) ?? "[]");
    return Array.isArray(d)
      ? d.filter((e) => e && typeof e.id === "string" && typeof e.clave === "string" && typeof e.nombre === "string").sort((a, b) => b.abierto_en - a.abierto_en)
      : [];
  } catch {
    return [];
  }
}

function guardarMisEspeciales(lista: EspecialGuardado[]): void {
  try {
    if (lista.length) window.localStorage.setItem(CLAVE_ESPECIALES, JSON.stringify(lista));
    else window.localStorage.removeItem(CLAVE_ESPECIALES);
  } catch {
    /* sin almacenamiento: se pierde solo la lista de accesos, no los datos */
  }
}

/** Suma o actualiza uno en la lista (al crearlo, abrirlo o elegir quién sos). */
export function recordarEspecial(e: Omit<EspecialGuardado, "abierto_en" | "yo"> & { yo?: string | null }, ahora = Date.now()): EspecialGuardado {
  const lista = leerMisEspeciales();
  const antes = lista.find((x) => x.id === e.id);
  const nuevo: EspecialGuardado = { ...antes, ...e, yo: e.yo !== undefined ? e.yo : (antes?.yo ?? null), abierto_en: ahora };
  guardarMisEspeciales([nuevo, ...lista.filter((x) => x.id !== e.id)]);
  return nuevo;
}

export function olvidarEspecial(id: string): void {
  guardarMisEspeciales(leerMisEspeciales().filter((x) => x.id !== id));
}

// ---------------------------------------------------------------------------
// El saldo, con la regla del hogar
// ---------------------------------------------------------------------------
export function saldoDelEspecial(e: Pick<Especial, "participantes" | "gastos" | "pagos">): Saldo {
  const miembros: Miembro[] = e.participantes.map((p) => ({ uid: p.id, nombre: p.nombre }));
  const gastos = e.gastos.map(
    (g) =>
      ({
        id: g.id,
        origen: "mano",
        cadena: "",
        cadenas_sepa: [],
        sucursal: null,
        fecha: g.fecha,
        comprobante: null,
        total: g.monto,
        lineas: [],
        descuentos: [],
        creado: g.creado,
        pago_de: g.pago_de,
        reparto: Object.fromEntries(g.entre.map((id) => [id, 1])),
      }) satisfies Gasto,
  );
  const pagos: PagoEntreMiembros[] = e.pagos.map((p) => ({ id: p.id, de: p.de, a: p.a, monto: p.monto, fecha: p.fecha, creado: p.creado }));
  return saldoDelHogar(gastos, pagos, miembros);
}

export function nuevoIdEspecial(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}
