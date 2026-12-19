import { ID_AYUDANTE, marcarPendientesComidas } from "../comidasPendientes";

/*
  Lo que recuerda el ayudante, solo en este telefono (changuito.ayudante.v1):
  la mascota elegida, como quiere el usuario que le digan, los consejos silenciados, cuando se vio cada uno
  y el foco de la semana.
*/

const CLAVE = "changuito.ayudante.v1";
export const EVENTO_AYUDANTE = "changuito:ayudante";

export type Mascota = "gorila" | "coneja" | "ninguna";
export type Habito = "proteina-desayuno" | "proteina-almuerzo" | "proteina-cena" | "verduras" | "anotar";
export type FocoGuardado = { semana: string; habito: Habito | null };

export type EstadoAyudante = {
  /** null: todavia no eligio (se le ofrece la primera vez). */
  mascota: Mascota | null;
  /** Como quiere el usuario que le digan; "" si no lo dijo. */
  apodo: string;
  silenciados: string[];
  vistos: Record<string, string>;
  foco: FocoGuardado | null;
};

export const MAX_APODO = 20;
export const MAX_SILENCIADOS = 50;
export const MAX_VISTOS = 60;
const HABITOS: Habito[] = ["proteina-desayuno", "proteina-almuerzo", "proteina-cena", "verduras", "anotar"];

export const ESTADO_VACIO: EstadoAyudante = { mascota: null, apodo: "", silenciados: [], vistos: {}, foco: null };

const esFecha = (x: unknown): x is string => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

/** Valida todo: lo que viene del telefono o de la cuenta no se cree. */
export function validarEstado(x: unknown): EstadoAyudante {
  if (typeof x !== "object" || x === null || Array.isArray(x)) return ESTADO_VACIO;
  const o = x as Record<string, unknown>;
  const mascota = o.mascota === "gorila" || o.mascota === "coneja" || o.mascota === "ninguna" ? o.mascota : null;
  const apodo = typeof o.apodo === "string" ? o.apodo.replace(/[<>]/g, "").trim().slice(0, MAX_APODO) : "";
  const silenciados = Array.isArray(o.silenciados) ? [...new Set(o.silenciados.filter((s): s is string => typeof s === "string" && s.length <= 40))].slice(0, MAX_SILENCIADOS) : [];
  const vistos = Object.fromEntries(
    (typeof o.vistos === "object" && o.vistos !== null && !Array.isArray(o.vistos) ? Object.entries(o.vistos) : []).filter(([k, v]) => k.length <= 40 && esFecha(v)),
  ) as Record<string, string>;
  const f = o.foco as Record<string, unknown> | null;
  const foco =
    f && typeof f === "object" && esFecha(f.semana) && (f.habito === null || HABITOS.includes(f.habito as Habito)) ? { semana: f.semana, habito: f.habito as Habito | null } : null;
  return { mascota, apodo, silenciados, vistos: Object.fromEntries(Object.entries(vistos).slice(-MAX_VISTOS)), foco };
}

export function leerAyudante(): EstadoAyudante {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    return crudo ? validarEstado(JSON.parse(crudo)) : ESTADO_VACIO;
  } catch {
    return ESTADO_VACIO;
  }
}

/** marcar: false cuando lo que se guarda viene de la cuenta y no hay que volver a subirlo. */
export function guardarAyudante(estado: EstadoAyudante, marcar = true): boolean {
  try {
    const nuevo = validarEstado(estado);
    if (marcar && JSON.stringify(nuevo) !== JSON.stringify(leerAyudante())) {
      marcarPendientesComidas([{ id: ID_AYUDANTE, tipo: "ayudante", borrado: JSON.stringify(nuevo) === JSON.stringify(ESTADO_VACIO) }]);
    }
    window.localStorage.setItem(CLAVE, JSON.stringify(nuevo));
    window.dispatchEvent(new Event(EVENTO_AYUDANTE));
    return true;
  } catch {
    return false;
  }
}

/** El texto dirigido al usuario por su apodo ("Rodri, te faltan 30 g"); sin apodo, igual. */
export function conApodo(e: EstadoAyudante, texto: string): string {
  if (!e.apodo) return texto;
  // Baja la mayuscula inicial (tambien despues de ¡ o ¿), salvo en siglas.
  const resto = texto.replace(/^([¡¿]?)(\p{Lu})(?=[\p{Ll} ])/u, (_, signo: string, letra: string) => signo + letra.toLowerCase());
  return `${e.apodo}, ${resto}`;
}

/** "AAAA-MM-DD" corrida `dias` dias (se arma a mano: new Date("AAAA-MM-DD") es UTC). */
function correr(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const x = new Date(a, m - 1, d + dias);
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`;
}

/** Los vistos de hace mas de lo que sirve se tiran. */
export function marcarVisto(e: EstadoAyudante, id: string, hoy: string): EstadoAyudante {
  if (e.vistos[id] === hoy) return e;
  const vistos = Object.fromEntries(Object.entries({ ...e.vistos, [id]: hoy }).filter(([, f]) => f >= correr(hoy, -30)));
  return { ...e, vistos };
}

export const silenciar = (e: EstadoAyudante, id: string): EstadoAyudante => (e.silenciados.includes(id) ? e : { ...e, silenciados: [...e.silenciados, id] });
export const reactivarTodos = (e: EstadoAyudante): EstadoAyudante => ({ ...e, silenciados: [] });

/** "Borrar todo": el ayudante vuelve a empezar (se vuelve a ofrecer elegir la mascota). */
export const borrarAyudante = (): boolean => guardarAyudante(ESTADO_VACIO);
