/*
  Los rubros de los gastos que no son del super (openspec gastos-compartidos).

  Vienen 11 por defecto y el usuario los puede renombrar, agregar y sacar. Cada
  rubro tiene una clave fija: los gastos guardan la clave, asi que renombrar no
  toca ningun gasto. "otros" queda siempre, y una clave que no esta en la lista
  se muestra como "Otros gastos" (un gasto nunca queda sin nombre, aunque llegue
  de otro telefono antes que la lista).

  La lista va en el navegador, como los gastos. Se relee de localStorage en cada
  consulta (es un getItem chico) y se cachea por el texto crudo: asi todas las
  pantallas y el Excel ven siempre la misma lista, sin pasarla de mano en mano.
*/
import type { ComercioLeido, Gasto, TipoComercio } from "../types";
import type { Recuerdo } from "./memoriaDeGastos";

export type RubroNoSuper = { clave: string; nombre: string; icono: string };

export const RUBROS_NO_SUPER: readonly RubroNoSuper[] = [
  { clave: "alquiler", nombre: "Alquiler y expensas", icono: "🏠" },
  { clave: "servicios", nombre: "Servicios", icono: "💡" },
  { clave: "delivery", nombre: "Delivery y comida", icono: "🛵" },
  { clave: "salidas", nombre: "Salidas", icono: "🎉" },
  { clave: "transporte", nombre: "Transporte", icono: "🚌" },
  { clave: "salud", nombre: "Salud", icono: "🩺" },
  { clave: "hogar", nombre: "Casa y arreglos", icono: "🛠️" },
  { clave: "mascotas", nombre: "Veterinaria y mascotas", icono: "🐾" },
  { clave: "carniceria", nombre: "Carnicería", icono: "🥩" },
  { clave: "verduleria", nombre: "Verdulería", icono: "🥬" },
  { clave: "otros", nombre: "Otros gastos", icono: "🧾" },
];

export const CLAVE_OTROS = "otros";
export const MAXIMO_RUBROS = 20;
export const MAXIMO_NOMBRE = 30;

/** Los iconos para elegir: los de los rubros por defecto y algunos mas. "📌" es el de un rubro nuevo. */
export const ICONO_NUEVO = "📌";
export const ICONOS_RUBRO = [
  "🏠", "💡", "🛵", "🎉", "🚌", "🩺", "🛠️", "🐾", "🥩", "🥬", "🧾",
  "📌", "🚗", "⛽", "🏋️", "📚", "👕", "🎁", "✈️", "📱", "💊", "🧒", "💇", "🍷", "☕", "🎬", "💳",
];

const CLAVE = "changuito.rubros.v1";

function esRubro(x: unknown): x is RubroNoSuper {
  const r = x as RubroNoSuper;
  return typeof r?.clave === "string" && r.clave !== "" && typeof r.nombre === "string" && r.nombre.trim() !== "" && typeof r.icono === "string";
}

let cache: { crudo: string | null; lista: RubroNoSuper[] } | null = null;

function desdeTexto(crudo: string | null): RubroNoSuper[] {
  if (!crudo) return [...RUBROS_NO_SUPER];
  try {
    const datos: unknown = JSON.parse(crudo);
    if (!Array.isArray(datos)) return [...RUBROS_NO_SUPER];
    const vistos = new Set<string>();
    const lista = datos.filter(esRubro).filter((r) => !vistos.has(r.clave) && vistos.add(r.clave));
    // "Otros gastos" no se puede sacar: si falta, vuelve al final.
    if (!lista.some((r) => r.clave === CLAVE_OTROS)) lista.push(RUBROS_NO_SUPER.find((r) => r.clave === CLAVE_OTROS)!);
    return lista;
  } catch {
    return [...RUBROS_NO_SUPER];
  }
}

/** La lista actual: la guardada, o los 11 por defecto. */
export function leerRubros(): RubroNoSuper[] {
  let crudo: string | null;
  try {
    crudo = window.localStorage.getItem(CLAVE);
  } catch {
    crudo = null;
  }
  if (!cache || cache.crudo !== crudo) cache = { crudo, lista: desdeTexto(crudo) };
  return cache.lista;
}

/** true si quedo guardada; false si el navegador no deja guardar. */
export function guardarRubros(lista: RubroNoSuper[]): boolean {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(lista));
    return true;
  } catch {
    return false;
  }
}

function rubroDeClave(clave: string): RubroNoSuper {
  const lista = leerRubros();
  return lista.find((r) => r.clave === clave) ?? lista.find((r) => r.clave === CLAVE_OTROS)!;
}

/** Como se nombra un rubro; una clave desconocida va a "Otros gastos". */
export function nombreRubroNoSuper(clave: string): string {
  return rubroDeClave(clave).nombre;
}

export function iconoRubroNoSuper(clave: string): string {
  return rubroDeClave(clave).icono;
}

/** "S.R.L.", "SA" o "S.A.S." al final del nombre de un comercio. */
const SUFIJO_SOCIETARIO = /[\s,]+(s\.?r\.?l|s\.?a\.?s|s\.?a)\.?$/;

/** Para comparar nombres: sin mayusculas, sin tildes, sin espacios de mas y sin
 *  el sufijo societario ("CARNICERIA DON PEPE S.R.L." es "Carniceria Don Pepe"). */
export function normalizarNombre(nombre: string): string {
  return nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim().replace(SUFIJO_SOCIETARIO, "");
}

/**
 * El motivo por el que un nombre no sirve, o null si sirve. `rubrosDelSuper`
 * son los rubros de los productos (Almacén, Mascotas...): en "En qué gastaste"
 * se verian dos filas iguales.
 */
export function problemaDelNombre(nombre: string, lista: RubroNoSuper[], rubrosDelSuper: string[], claveQueSeRenombra?: string): string | null {
  const limpio = nombre.trim();
  if (limpio === "") return "Escribí un nombre.";
  if (limpio.length > MAXIMO_NOMBRE) return `El nombre puede tener hasta ${MAXIMO_NOMBRE} letras.`;
  const n = normalizarNombre(limpio);
  if (n === "super") return "\"Súper\" ya está: es para las compras del súper.";
  if (lista.some((r) => r.clave !== claveQueSeRenombra && normalizarNombre(r.nombre) === n)) return "Ya hay un rubro con ese nombre.";
  if (rubrosDelSuper.some((r) => normalizarNombre(r) === n)) return "Ese nombre ya lo usan los productos del súper: elegí otro.";
  return null;
}

export function renombrarRubro(lista: RubroNoSuper[], clave: string, nombre: string, icono: string): RubroNoSuper[] {
  return lista.map((r) => (r.clave === clave ? { ...r, nombre: nombre.trim(), icono } : r));
}

/** Suma un rubro antes de "Otros gastos", que queda siempre al final; null si ya hay 20. */
export function agregarRubro(lista: RubroNoSuper[], nombre: string, icono: string, id = Date.now().toString(36)): RubroNoSuper[] | null {
  if (lista.length >= MAXIMO_RUBROS) return null;
  const nuevo = { clave: `propio-${id}`, nombre: nombre.trim(), icono };
  const i = lista.findIndex((r) => r.clave === CLAVE_OTROS);
  return i < 0 ? [...lista, nuevo] : [...lista.slice(0, i), nuevo, ...lista.slice(i)];
}

export function gastosDelRubro(gastos: Gasto[], clave: string): number {
  return gastos.filter((g) => g.rubro === clave).length;
}

/** Saca un rubro y pasa sus gastos a "Otros gastos", sin tocar montos ni fechas. */
export function sacarRubro(lista: RubroNoSuper[], gastos: Gasto[], clave: string, ahora = Date.now()): { lista: RubroNoSuper[]; gastos: Gasto[] } {
  if (clave === CLAVE_OTROS) return { lista, gastos };
  return {
    lista: lista.filter((r) => r.clave !== clave),
    gastos: gastos.map((g) => (g.rubro === clave ? { ...g, rubro: CLAVE_OTROS, actualizado: ahora } : g)),
  };
}

/*
  Tickets de otros comercios (openspec tickets-de-otros-comercios, D4 y D5).
  Panaderia, kiosco y "otro" no tienen rubro: se pregunta.
*/
export const RUBRO_DE_COMERCIO: Partial<Record<TipoComercio, string>> = {
  carniceria: "carniceria",
  verduleria: "verduleria",
  farmacia: "salud",
  estacion_de_servicio: "transporte",
  bar_restaurante: "salidas",
  ferreteria: "hogar",
  veterinaria: "mascotas",
};

/** Rubros propios que en "En que gastaste" suman en un rubro de los productos del super. */
export const RUBRO_PRODUCTO_DE: Record<string, string> = {
  carniceria: "Carnes",
  verduleria: "Verdulería y frutas",
};

const NOMBRE_DE_TIPO: Partial<Record<TipoComercio, string>> = { kiosco: "Kiosco", panaderia: "Panadería" };

/**
 * El rubro con el que arranca la tarjeta: el de la ultima vez en ese comercio,
 * si no el de su tipo; null si hay que preguntar. "Otros gastos" nunca se
 * preselecciona, ni un rubro que ya no esta en la lista.
 */
export function rubroPropuesto(
  comercio: Pick<ComercioLeido, "nombre" | "tipo_comercio">,
  rubros: RubroNoSuper[],
  memoria: Map<string, Recuerdo>,
): string | null {
  const sirve = (clave: string | undefined) => !!clave && clave !== CLAVE_OTROS && rubros.some((r) => r.clave === clave);
  const recordado = memoria.get(normalizarNombre(comercio.nombre ?? ""))?.rubro;
  if (sirve(recordado)) return recordado!;
  const delTipo = RUBRO_DE_COMERCIO[comercio.tipo_comercio];
  return sirve(delTipo) ? delTipo! : null;
}

/** El nombre con el que se ofrece crear el rubro; "" si no hay uno. */
export function nombreSugerido(comercio: Pick<ComercioLeido, "tipo_comercio" | "rubro_sugerido">): string {
  return comercio.rubro_sugerido ?? NOMBRE_DE_TIPO[comercio.tipo_comercio] ?? "";
}

/**
 * El rubro por defecto de este tipo de comercio que el usuario no tiene
 * (Carniceria o Verduleria sacada, o una lista guardada de antes), o null si no
 * hay nada que ofrecer: ya esta, la lista esta llena o hay uno con ese nombre.
 */
export function rubroParaVolverAAgregar(tipo: TipoComercio, lista: RubroNoSuper[]): RubroNoSuper | null {
  const clave = RUBRO_DE_COMERCIO[tipo];
  if (!clave || !(clave in RUBRO_PRODUCTO_DE) || lista.length >= MAXIMO_RUBROS) return null;
  const rubro = RUBROS_NO_SUPER.find((r) => r.clave === clave)!;
  const n = normalizarNombre(rubro.nombre);
  return lista.some((r) => r.clave === clave || normalizarNombre(r.nombre) === n) ? null : rubro;
}

/** La lista con ese rubro antes de "Otros gastos". */
export function volverAAgregar(lista: RubroNoSuper[], rubro: RubroNoSuper): RubroNoSuper[] {
  const i = lista.findIndex((r) => r.clave === CLAVE_OTROS);
  return i < 0 ? [...lista, rubro] : [...lista.slice(0, i), rubro, ...lista.slice(i)];
}
