/*
  Lo que cambio en Mis comidas y todavia no llego a la cuenta (openspec
  comidas-en-la-cuenta). Es una cola aparte de la de gastos: las comidas van
  siempre al espacio personal, aunque el actual sea un hogar, y tienen su propia
  version guardada.

  Es una hoja: no importa nada del proyecto, para que comidasGuardadas.ts pueda
  marcar cambios y sincronizar.ts pueda limpiarlos sin importarse en circulo.
*/

const CLAVE_CUENTA = "changuito.cuenta.v1";
const CLAVE_PENDIENTES = "changuito.comidas.pendientes.v1";
const CLAVE_VERSION = "changuito.comidas.version.v1";
const CLAVE_BORRAR_TODO = "changuito.comidas.borrar-todo.v1";

export type TipoComida = "comidas_dia" | "comidas_metas" | "producto_propio" | "comida_guardada" | "comidas_porciones" | "peso" | "actividad" | "perfil_fitness" | "ayudante";
export type PendienteComida = { id: string; tipo: TipoComida; borrado: boolean };
/** Lo que se sabe de la copia en la cuenta: de quien es y hasta que version llego este telefono. */
export type VersionComidas = { uid: string; version: number; ultima_vez: number | null };

export const idDeDia = (fecha: string) => `cd-${fecha}`;
export const ID_METAS = "cm";
/** Tus porciones (openspec foto-del-plato-precisa): un solo registro. */
export const ID_PORCIONES = "cp";
export const idDePropio = (id: string) => `pp-${id}`;
export const idDeGuardada = (id: string) => `cg-${id}`;
/** Los pesos van de a un mes por registro (openspec objetivo-y-progreso). */
export const idDeMesDePeso = (mes: string) => `pe-${mes}`;
/** Las caminatas y corridas de un mes (openspec caminatas-y-corridas). */
export const idDeMesDeActividad = (mes: string) => `ac-${mes}`;
export const ID_PERFIL = "pf";
/** El ayudante de Fitness (openspec ayudante-fitness): un solo registro. */
export const ID_AYUDANTE = "ay";

function leer<T>(clave: string, vacio: T): T {
  try {
    const crudo = window.localStorage.getItem(clave);
    return crudo ? (JSON.parse(crudo) as T) : vacio;
  } catch {
    return vacio;
  }
}

function guardar(clave: string, valor: unknown): void {
  try {
    if (valor === null) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    /* sin almacenamiento no hay nada que recordar: la proxima vuelta lo vuelve a comparar */
  }
}

/** El uid de la sesion iniciada en este telefono, o null. */
export function uidConSesion(): string | null {
  const uid = leer<{ uid?: unknown } | null>(CLAVE_CUENTA, null)?.uid;
  return typeof uid === "string" ? uid : null;
}

/** El espacio personal de la sesion: ahi van siempre las comidas. */
export function espacioDeComidas(): string | null {
  const personal = leer<{ espacio_personal?: unknown } | null>(CLAVE_CUENTA, null)?.espacio_personal;
  return typeof personal === "string" ? personal : null;
}

export const leerPendientesComidas = () => leer<PendienteComida[]>(CLAVE_PENDIENTES, []);
export const guardarPendientesComidas = (p: PendienteComida[]) => guardar(CLAVE_PENDIENTES, p.length ? p : null);

/** Cuantas veces se marco cada uno: distingue un cambio hecho mientras el anterior se estaba subiendo. */
const veces = new Map<string, number>();
export const versionDeMarca = (p: PendienteComida) => `${p.tipo}|${p.id}|${p.borrado}|${veces.get(`${p.tipo}|${p.id}`) ?? 0}`;

/** Marca cambios para subir. El ultimo cambio de un mismo registro reemplaza al anterior. Sin sesion no hace nada. */
export function marcarPendientesComidas(nuevos: PendienteComida[]): void {
  if (!uidConSesion() || nuevos.length === 0) return;
  const mapa = new Map(leerPendientesComidas().map((p) => [`${p.tipo}|${p.id}`, p]));
  for (const p of nuevos) {
    mapa.set(`${p.tipo}|${p.id}`, p);
    veces.set(`${p.tipo}|${p.id}`, (veces.get(`${p.tipo}|${p.id}`) ?? 0) + 1);
  }
  guardarPendientesComidas([...mapa.values()]);
  window.dispatchEvent(new Event(EVENTO_COMIDAS_LOCAL));
}

/** La persona cambio algo de Mis comidas: hay que sincronizar. */
export const EVENTO_COMIDAS_LOCAL = "changuito:comidas-local";
/** Lo que llego de la cuenta cambio lo guardado: la pagina lo vuelve a leer. */
export const EVENTO_COMIDAS_REMOTAS = "changuito:comidas-remotas";

export const leerVersionComidas = () => leer<VersionComidas | null>(CLAVE_VERSION, null);
export const guardarVersionComidas = (v: VersionComidas | null) => guardar(CLAVE_VERSION, v);

/** "Borrar todo": falta borrar de la cuenta tambien lo que este telefono no conoce. */
export const hayQueBorrarTodoEnLaCuenta = () => leer<boolean>(CLAVE_BORRAR_TODO, false) === true;
export const pedirBorrarTodoEnLaCuenta = (si: boolean) => guardar(CLAVE_BORRAR_TODO, si ? true : null);

/** Cerrar la sesion: no queda nada pendiente ni recordado de la copia. */
export function olvidarCopiaDeComidas(): void {
  guardarPendientesComidas([]);
  guardarVersionComidas(null);
  pedirBorrarTodoEnLaCuenta(false);
}
