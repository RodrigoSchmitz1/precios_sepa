/*
  Lo de Mis comidas se guarda solo en este telefono, como Mis gastos (openspec
  registro-de-comidas): sin cuenta y sin mandarlo a la API. En modo incognito o
  con el almacenamiento lleno localStorage tira excepcion: ahi queda en memoria
  mientras dure la visita y la pagina lo avisa.
*/
import type { TablaNutricional } from "../types";
import type { Metas } from "./comidas";

const CLAVE = "changuito.comidas.v1";
const CLAVE_METAS = "changuito.comidas.metas.v1";
const CLAVE_PROPIOS = "changuito.comidas.propios.v1";
const CLAVE_ESTADOS = "changuito.comidas.estado-por-corte.v1";
const CLAVE_AVISO_COMPARTIR = "changuito.comidas.aviso-compartir.v1";

export type EstadoCorte = "crudo" | "cocido";

export type Origen = "corte" | "fresco" | "sepa" | "propio" | "usuarios";

export type Anotacion = {
  id: string;
  nombre: string;
  origen: Origen;
  estado?: EstadoCorte;
  /** "a la parrilla", "al horno". */
  como?: string;
  nota?: string;
  /** "2 bananas medianas": lo que se anoto por unidad. Se guarda en gramos. */
  porcion?: string;
  /** Cuantas personas coincidieron en una tabla cargada por usuarios. */
  personas?: number;
  gramos: number;
  /** Copia de los valores cada 100 g usados: el dia no cambia si cambia la base. */
  por100: TablaNutricional;
};

export type ProductoPropio = { id: string; nombre: string; codigo?: string; tabla: TablaNutricional };

/** Lo que no se pudo guardar, hasta que se cierre la pagina. */
const memoria = new Map<string, string>();

function leer<T>(clave: string, sirve: (x: unknown) => boolean, vacio: T): T {
  try {
    const crudo = memoria.get(clave) ?? window.localStorage.getItem(clave);
    const datos: unknown = crudo ? JSON.parse(crudo) : null;
    return datos !== null && sirve(datos) ? (datos as T) : vacio;
  } catch {
    return vacio;
  }
}

/** true si quedo guardado en el telefono. */
function escribir(clave: string, datos: unknown): boolean {
  const texto = JSON.stringify(datos);
  try {
    window.localStorage.setItem(clave, texto);
    memoria.delete(clave);
    return true;
  } catch {
    memoria.set(clave, texto);
    return false;
  }
}

const esObjeto = (x: unknown) => typeof x === "object" && x !== null && !Array.isArray(x);

export function nuevoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** "AAAA-MM-DD" del calendario del telefono (no de UTC). */
export function fechaLocal(fecha = new Date()): string {
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}

export function correrDia(fecha: string, dias: number): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return fechaLocal(new Date(anio, mes - 1, dia + dias));
}

function esAnotacion(x: unknown): boolean {
  const a = x as Anotacion;
  return typeof a?.id === "string" && typeof a.nombre === "string" && typeof a.gramos === "number" && typeof a.por100?.kcal === "number";
}

export type Dias = Record<string, Anotacion[]>;

export function leerDias(): Dias {
  const dias = leer<Dias>(CLAVE, esObjeto, {});
  return Object.fromEntries(Object.entries(dias).filter(([, a]) => Array.isArray(a)).map(([f, a]) => [f, a.filter(esAnotacion)]));
}

export function guardarDias(dias: Dias): boolean {
  return escribir(CLAVE, Object.fromEntries(Object.entries(dias).filter(([, a]) => a.length > 0)));
}

export const leerMetas = () => leer<Metas>(CLAVE_METAS, esObjeto, {});
export const guardarMetas = (metas: Metas) => escribir(CLAVE_METAS, metas);

export function leerPropios(): ProductoPropio[] {
  return leer<ProductoPropio[]>(CLAVE_PROPIOS, Array.isArray, []).filter(
    (p) => typeof p?.nombre === "string" && typeof p.tabla?.kcal === "number",
  );
}
export const guardarPropios = (propios: ProductoPropio[]) => escribir(CLAVE_PROPIOS, propios);

export function estadoRecordado(corte: string): EstadoCorte | null {
  return leer<Record<string, EstadoCorte>>(CLAVE_ESTADOS, esObjeto, {})[corte] ?? null;
}

export function recordarEstado(corte: string, estado: EstadoCorte): boolean {
  return escribir(CLAVE_ESTADOS, { ...leer<Record<string, EstadoCorte>>(CLAVE_ESTADOS, esObjeto, {}), [corte]: estado });
}

export const avisoDeCompartirVisto = () => leer<boolean>(CLAVE_AVISO_COMPARTIR, (x) => x === true, false);
export const aceptarAvisoDeCompartir = () => escribir(CLAVE_AVISO_COMPARTIR, true);

/** "Borrar todo lo de Mis comidas". */
export function borrarTodo(): void {
  memoria.clear();
  for (const clave of [CLAVE, CLAVE_METAS, CLAVE_PROPIOS, CLAVE_ESTADOS, CLAVE_AVISO_COMPARTIR]) {
    try {
      window.localStorage.removeItem(clave);
    } catch {
      /* sin almacenamiento no habia nada guardado */
    }
  }
}
