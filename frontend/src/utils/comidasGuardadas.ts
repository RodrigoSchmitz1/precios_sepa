/*
  Lo de Mis comidas se guarda solo en este telefono, como Mis gastos (openspec
  registro-de-comidas): sin cuenta y sin mandarlo a la API. En modo incognito o
  con el almacenamiento lleno localStorage tira excepcion: ahi queda en memoria
  mientras dure la visita y la pagina lo avisa.
*/
import { esActividad, MAXIMO_POR_MES, type Actividad } from "./actividad";
import type { TablaNutricional } from "../types";
import { borrarAyudante } from "./ayudante/almacen";
import type { Metas, Razones } from "./comidas";
import type { Perfil, Pesos } from "./objetivo";
import {
  ID_METAS,
  ID_PORCIONES,
  ID_PERFIL,
  idDeDia,
  idDeMesDeActividad,
  idDeMesDePeso,
  idDeGuardada,
  idDePropio,
  marcarPendientesComidas,
  pedirBorrarTodoEnLaCuenta,
  uidConSesion,
  type PendienteComida,
} from "./comidasPendientes";

const CLAVE = "changuito.comidas.v1";
const CLAVE_METAS = "changuito.comidas.metas.v1";
const CLAVE_PROPIOS = "changuito.comidas.propios.v1";
const CLAVE_ESTADOS = "changuito.comidas.estado-por-corte.v1";
const CLAVE_GUARDADAS = "changuito.comidas.guardadas.v1";
const CLAVE_PORCIONES = "changuito.comidas.porciones.v1";
const CLAVE_TU_PRECIO = "changuito.comidas.tu-precio.v1";
const CLAVE_PESOS = "changuito.fitness.pesos.v1";
const CLAVE_ACTIVIDADES = "changuito.fitness.actividades.v1";
const CLAVE_PERFIL = "changuito.fitness.perfil.v1";
const CLAVE_AJUSTE_DESCARTADO = "changuito.fitness.ajuste-descartado.v1";
const CLAVE_AYUDANTE = "changuito.ayudante.v1";
const CLAVE_AVISO_COMPARTIR = "changuito.comidas.aviso-compartir.v1";

export type EstadoCorte = "crudo" | "cocido";

export type Origen = "corte" | "fresco" | "sepa" | "propio" | "usuarios" | "estimado";

export type Momento = "desayuno" | "almuerzo" | "merienda" | "cena" | "colacion";

/** Lo que costaba el kilo al anotar (openspec cuanto-te-cuesta-comer): no cambia si despues cambia el precio. */
/** "ticket": lo pagado en ese ticket (openspec del-ticket-al-plato), con su fecha. */
export type CostoGuardado = { precio_kg: number; fuente: "sepa" | "tuyo" | "ticket"; cadena?: string; fecha?: string };

/** Lo que hace falta para saber cuantos gramos se compraron: el desperdicio (%), la proteina cruda cada 100 g y el hueso (%). */
export type Rinde = { desperdicio?: number; proteinaCruda?: number; hueso?: number };

export type Anotacion = {
  id: string;
  /** Las anotaciones de antes de los momentos no lo tienen: van a "Sin momento". */
  momento?: Momento;
  /** Codigo de barras del producto, si lo tiene: identifica al alimento en recientes. */
  codigo?: string;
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
  /** "ticket": salio de "Lo que compraste". "foto": anotaciones viejas de la foto del plato. */
  desde?: "foto" | "ticket";
  /** El renglon del ticket: asi se descuenta lo que queda del envase. */
  del_ticket?: { gasto: string; renglon: number };
  /** El id_producto de SEPA, si se anoto un producto del super. */
  producto?: string;
  costo?: CostoGuardado;
  rinde?: Rinde;
  gramos: number;
  /** Copia de los valores cada 100 g usados: el dia no cambia si cambia la base. */
  por100: TablaNutricional;
};

export type ComidaGuardada = { id: string; nombre: string; partes: Anotacion[] };

/** Topes de las comidas guardadas. */
export const MAX_COMIDAS_GUARDADAS = 50;
export const MAX_PARTES_POR_COMIDA = 20;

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

export function esAnotacion(x: unknown): boolean {
  const a = x as Anotacion;
  return typeof a?.id === "string" && typeof a.nombre === "string" && typeof a.gramos === "number" && typeof a.por100?.kcal === "number";
}

export type Dias = Record<string, Anotacion[]>;

export function leerDias(): Dias {
  const dias = leer<Dias>(CLAVE, esObjeto, {});
  return Object.fromEntries(Object.entries(dias).filter(([, a]) => Array.isArray(a)).map(([f, a]) => [f, a.filter(esAnotacion)]));
}

/**
 * Lo que cambio entre dos versiones de una coleccion con id, como pendientes de
 * la cuenta (openspec comidas-en-la-cuenta): cada dia, producto propio o comida
 * guardada que cambia, o que ya no esta, queda marcado para subir.
 */
function marcarCambios<T>(antes: Map<string, T>, despues: Map<string, T>, tipo: PendienteComida["tipo"]): void {
  if (!uidConSesion()) return;
  const cambios: PendienteComida[] = [];
  for (const [id, valor] of despues) if (JSON.stringify(antes.get(id)) !== JSON.stringify(valor)) cambios.push({ id, tipo, borrado: false });
  for (const id of antes.keys()) if (!despues.has(id)) cambios.push({ id, tipo, borrado: true });
  marcarPendientesComidas(cambios);
}

/** marcar=false: lo que llega de la cuenta se guarda sin volver a subirlo. */
export function guardarDias(dias: Dias, marcar = true): boolean {
  const vivos = Object.entries(dias).filter(([, a]) => a.length > 0);
  if (marcar) marcarCambios(new Map(Object.entries(leerDias()).filter(([, a]) => a.length > 0).map(([f, a]) => [idDeDia(f), a])), new Map(vivos.map(([f, a]) => [idDeDia(f), a])), "comidas_dia");
  return escribir(CLAVE, Object.fromEntries(vivos));
}

export const leerMetas = () => leer<Metas>(CLAVE_METAS, esObjeto, {});
export function guardarMetas(metas: Metas, marcar = true): boolean {
  if (marcar && JSON.stringify(leerMetas()) !== JSON.stringify(metas)) marcarPendientesComidas([{ id: ID_METAS, tipo: "comidas_metas", borrado: false }]);
  return escribir(CLAVE_METAS, metas);
}

/** Tus porciones (openspec foto-del-plato-precisa): por alimento, las ultimas razones confirmados / estimados. */
export function leerPorciones(): Razones {
  const crudo = leer<Razones>(CLAVE_PORCIONES, esObjeto, {});
  const limpio: Razones = {};
  for (const [clave, lista] of Object.entries(crudo)) {
    if (!Array.isArray(lista)) continue;
    const numeros = lista.filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0).slice(-10);
    if (numeros.length > 0) limpio[clave] = numeros;
  }
  return limpio;
}
export function guardarPorciones(razones: Razones, marcar = true): boolean {
  if (marcar && JSON.stringify(leerPorciones()) !== JSON.stringify(razones)) {
    marcarPendientesComidas([{ id: ID_PORCIONES, tipo: "comidas_porciones", borrado: Object.keys(razones).length === 0 }]);
  }
  return escribir(CLAVE_PORCIONES, razones);
}

export function leerPropios(): ProductoPropio[] {
  return leer<ProductoPropio[]>(CLAVE_PROPIOS, Array.isArray, []).filter(
    (p) => typeof p?.nombre === "string" && typeof p.tabla?.kcal === "number",
  );
}
export function guardarPropios(propios: ProductoPropio[], marcar = true): boolean {
  if (marcar) marcarCambios(new Map(leerPropios().map((p) => [idDePropio(p.id), p])), new Map(propios.map((p) => [idDePropio(p.id), p])), "producto_propio");
  return escribir(CLAVE_PROPIOS, propios);
}

/** Los pesos: {fecha: kg}. El registro de la cuenta es de un mes. */
export function leerPesos(): Pesos {
  const datos = leer<Pesos>(CLAVE_PESOS, esObjeto, {});
  return Object.fromEntries(Object.entries(datos).filter(([f, kg]) => /^\d{4}-\d{2}-\d{2}$/.test(f) && typeof kg === "number" && kg >= 30 && kg <= 300));
}

/** Los pesos agrupados por el id del registro de su mes. */
export function pesosPorMes(pesos: Pesos): Map<string, Pesos> {
  const meses = new Map<string, Pesos>();
  for (const [f, kg] of Object.entries(pesos)) {
    const id = idDeMesDePeso(f.slice(0, 7));
    meses.set(id, { ...meses.get(id), [f]: kg });
  }
  return meses;
}

export function guardarPesos(pesos: Pesos, marcar = true): boolean {
  if (marcar) marcarCambios(pesosPorMes(leerPesos()), pesosPorMes(pesos), "peso");
  return escribir(CLAVE_PESOS, pesos);
}

/** Anota el peso de un dia: un segundo peso del mismo dia reemplaza al primero. */
export function anotarPeso(fecha: string, kg: number): boolean {
  return guardarPesos({ ...leerPesos(), [fecha]: kg });
}

/** Las caminatas y corridas (openspec caminatas-y-corridas). El registro de la cuenta es de un mes. */
export const leerActividades = (): Actividad[] => leer<Actividad[]>(CLAVE_ACTIVIDADES, Array.isArray, []).filter(esActividad);

export function actividadesPorMes(actividades: Actividad[]): Map<string, Actividad[]> {
  const meses = new Map<string, Actividad[]>();
  for (const a of actividades) {
    const id = idDeMesDeActividad(a.fecha.slice(0, 7));
    meses.set(id, [...(meses.get(id) ?? []), a]);
  }
  return meses;
}

export function guardarActividades(actividades: Actividad[], marcar = true): boolean {
  if (marcar) marcarCambios(actividadesPorMes(leerActividades()), actividadesPorMes(actividades), "actividad");
  return escribir(CLAVE_ACTIVIDADES, actividades);
}

/** Anota una, o dice por que no. */
export function anotarActividad(nueva: Omit<Actividad, "id">): { guardado: boolean } | { motivo: string } {
  const todas = leerActividades();
  if (todas.filter((a) => a.fecha.slice(0, 7) === nueva.fecha.slice(0, 7)).length >= MAXIMO_POR_MES) return { motivo: `Podés anotar hasta ${MAXIMO_POR_MES} por mes.` };
  return { guardado: guardarActividades([...todas, { ...nueva, id: nuevoId() }]) };
}

export const borrarActividad = (id: string) => guardarActividades(leerActividades().filter((a) => a.id !== id));

/** "Dejarla": el aviso de ajuste no vuelve hasta que pase un tiempo. Guarda la fecha. */
export const ajusteDescartadoEl = () => leer<string | null>(CLAVE_AJUSTE_DESCARTADO, (x) => typeof x === "string", null);
export const descartarAjuste = (fecha: string) => escribir(CLAVE_AJUSTE_DESCARTADO, fecha);

export function esPerfil(x: unknown): boolean {
  const p = x as Perfil;
  return (
    esObjeto(x) && (p.sexo === "hombre" || p.sexo === "mujer") && typeof p.nacimiento === "number" && typeof p.altura === "number" && typeof p.actividad === "number" && ["bajar", "mantener", "subir"].includes(p.objetivo)
  );
}

export const leerPerfil = (): Perfil | null => leer<Perfil | null>(CLAVE_PERFIL, esPerfil, null);

export function guardarPerfil(perfil: Perfil | null, marcar = true): boolean {
  if (marcar && JSON.stringify(leerPerfil()) !== JSON.stringify(perfil)) marcarPendientesComidas([{ id: ID_PERFIL, tipo: "perfil_fitness", borrado: perfil === null }]);
  return escribir(CLAVE_PERFIL, perfil);
}

export function estadoRecordado(corte: string): EstadoCorte | null {
  return leer<Record<string, EstadoCorte>>(CLAVE_ESTADOS, esObjeto, {})[corte] ?? null;
}

export function recordarEstado(corte: string, estado: EstadoCorte): boolean {
  return escribir(CLAVE_ESTADOS, { ...leer<Record<string, EstadoCorte>>(CLAVE_ESTADOS, esObjeto, {}), [corte]: estado });
}

/** "Tu precio": el kilo que pagaste, por alimento (la clave es la de los recientes). */
export type TuPrecio = Record<string, { precio_kg: number; fecha: string }>;

export function leerTuPrecio(): TuPrecio {
  const datos = leer<TuPrecio>(CLAVE_TU_PRECIO, esObjeto, {});
  return Object.fromEntries(Object.entries(datos).filter(([, v]) => typeof v?.precio_kg === "number" && v.precio_kg > 0));
}

export function guardarTuPrecio(clave: string, precio_kg: number): boolean {
  return escribir(CLAVE_TU_PRECIO, { ...leerTuPrecio(), [clave]: { precio_kg, fecha: fechaLocal() } });
}

export const avisoDeCompartirVisto = () => leer<boolean>(CLAVE_AVISO_COMPARTIR, (x) => x === true, false);
export const aceptarAvisoDeCompartir = () => escribir(CLAVE_AVISO_COMPARTIR, true);

export function leerComidasGuardadas(): ComidaGuardada[] {
  return leer<ComidaGuardada[]>(CLAVE_GUARDADAS, Array.isArray, []).filter(
    (c) => typeof c?.id === "string" && typeof c.nombre === "string" && Array.isArray(c.partes),
  ).map((c) => ({ ...c, partes: c.partes.filter(esAnotacion) }));
}
export function guardarComidasGuardadas(comidas: ComidaGuardada[], marcar = true): boolean {
  if (marcar) marcarCambios(new Map(leerComidasGuardadas().map((c) => [idDeGuardada(c.id), c])), new Map(comidas.map((c) => [idDeGuardada(c.id), c])), "comida_guardada");
  return escribir(CLAVE_GUARDADAS, comidas);
}

/** Suma una comida guardada, o dice por que no se puede. Copia los valores de cada parte. */
export function sumarComidaGuardada(
  comidas: ComidaGuardada[],
  nombre: string,
  partes: Anotacion[],
): { comidas: ComidaGuardada[] } | { motivo: string } {
  const limpio = nombre.trim();
  if (!limpio) return { motivo: "Ponele un nombre a la comida." };
  if (partes.length === 0) return { motivo: "No hay nada para guardar." };
  if (partes.length > MAX_PARTES_POR_COMIDA) return { motivo: `Una comida guardada puede tener hasta ${MAX_PARTES_POR_COMIDA} partes.` };
  if (comidas.length >= MAX_COMIDAS_GUARDADAS) return { motivo: `Podés guardar hasta ${MAX_COMIDAS_GUARDADAS} comidas. Borrá alguna.` };
  const copia = partes.map((p) => ({ ...p, momento: undefined }));
  return { comidas: [...comidas, { id: nuevoId(), nombre: limpio, partes: copia }] };
}

/**
 * "Borrar todo lo de Mis comidas". Con sesion, tambien se borra de la cuenta:
 * lo que este telefono conoce queda marcado, y un indicador hace que la
 * proxima vuelta borre ademas lo que solo estaba en otro telefono.
 */
export function borrarTodo(): void {
  if (uidConSesion()) {
    guardarDias({});
    guardarMetas({}, false);
    guardarPorciones({}, false);
    marcarPendientesComidas([{ id: ID_PORCIONES, tipo: "comidas_porciones", borrado: true }]);
    guardarPropios([]);
    guardarComidasGuardadas([]);
    guardarPesos({});
    guardarActividades([]);
    guardarPerfil(null);
    borrarAyudante();
    marcarPendientesComidas([{ id: ID_METAS, tipo: "comidas_metas", borrado: true }]);
    pedirBorrarTodoEnLaCuenta(true);
  }
  memoria.clear();
  for (const clave of [CLAVE, CLAVE_METAS, CLAVE_PORCIONES, CLAVE_PROPIOS, CLAVE_ESTADOS, CLAVE_GUARDADAS, CLAVE_TU_PRECIO, CLAVE_AVISO_COMPARTIR, CLAVE_PESOS, CLAVE_ACTIVIDADES, CLAVE_PERFIL, CLAVE_AJUSTE_DESCARTADO, CLAVE_AYUDANTE, "changuito.ya-no-tengo.v1"]) {
    try {
      window.localStorage.removeItem(clave);
    } catch {
      /* sin almacenamiento no habia nada guardado */
    }
  }
}
