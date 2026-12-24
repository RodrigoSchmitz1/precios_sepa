import { leerComidasGuardadas, leerDias, leerMetas, leerPerfil, leerPesos, leerTuPrecio, fechaLocal, nuevoId, guardarDias, type Dias, type Momento } from "../comidasGuardadas";
import type { Metas } from "../comidas";
import { EVENTO_COMIDAS_REMOTAS } from "../comidasPendientes";
import type { Bases } from "./bases";
import type { PreguntaId } from "./consejos";
import { armarCtx, type Ctx } from "./contexto";
import type { Opcion } from "./opciones";
import type { PreciosDeReferencia } from "./precios";

/*
  El ayudante lee lo del usuario del telefono (openspec ayudante-fitness): lo
  anotado, las metas, el perfil, los pesos, las comidas guardadas y "Tu precio".
*/

export const EVENTO_ANOTADO = "changuito:ayudante-anotado";

export function construirCtx(bases: Bases, referencia: PreciosDeReferencia | null, otros: { dias?: Dias; metas?: Metas } = {}, ahora = new Date()): Ctx {
  return armarCtx({
    hoy: fechaLocal(ahora),
    hora: ahora.getHours(),
    dias: otros.dias ?? leerDias(),
    metas: otros.metas ?? leerMetas(),
    perfil: leerPerfil(),
    pesos: leerPesos(),
    guardadas: leerComidasGuardadas(),
    bases,
    fuentes: { referencia, tuPrecio: leerTuPrecio() },
    anio: ahora.getFullYear(),
  });
}

/** Avisa que se anoto una comida, para que el ayudante reaccione. Despues de guardar. */
export function avisarAnotado(momento?: Momento): void {
  window.dispatchEvent(new CustomEvent(EVENTO_ANOTADO, { detail: { momento } }));
}

/** Anota una opcion del ayudante en el dia de hoy y avisa a las pantallas para que se vuelvan a leer. */
export function anotarOpcion(opcion: Opcion, momento: Momento, hoy = fechaLocal()): boolean {
  const dias = leerDias();
  const nuevas = opcion.partes.map((p) => ({ ...p, id: nuevoId(), momento }));
  const guardado = guardarDias({ ...dias, [hoy]: [...(dias[hoy] ?? []), ...nuevas] });
  window.dispatchEvent(new Event(EVENTO_COMIDAS_REMOTAS));
  avisarAnotado(momento);
  return guardado;
}

export const EVENTO_ABRIR_PANEL = "changuito:ayudante-abrir";

/** Abre el panel del ayudante, con una pregunta ya respondida si se la pasa. */
export function abrirPanelDelAyudante(pregunta?: PreguntaId): void {
  window.dispatchEvent(new CustomEvent(EVENTO_ABRIR_PANEL, { detail: { pregunta } }));
}

/** Abre la eleccion de mascota y apodo desde cualquier parte de Fitness. */
export const EVENTO_ELEGIR_AYUDANTE = "changuito:elegir-ayudante";
export const elegirOtroAyudante = () => window.dispatchEvent(new Event(EVENTO_ELEGIR_AYUDANTE));
