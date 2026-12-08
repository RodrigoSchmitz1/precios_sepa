/*
  La copia de los gastos en la cuenta (openspec gastos-compartidos, decisiones 3 y 4).

  localStorage sigue siendo lo que muestra la pantalla. Con una sesion, cada
  cambio queda "pendiente" y el ciclo:
    1. sube los pendientes, en tandas de hasta 50;
    2. trae los cambios del espacio desde la ultima version;
    3. los aplica (gana el servidor; un borrado quita el gasto);
    4. guarda la ultima version.

  Un espacio es el personal de la cuenta o el del hogar. El telefono sincroniza
  el actual; los gastos personales de antes de sumarse a un hogar quedan en una
  copia aparte ("Solo mios").

  Sin red no se avisa: queda pendiente. Un 403 (ya no es miembro) o un 404 (el
  hogar se borro) pasan al espacio personal con aviso. Un tope muestra su motivo.
*/
import type { Gasto } from "../types";
import { leerGastos, guardarGastos } from "./gastos";
import { guardarRubros, leerRubros, type RubroNoSuper } from "./rubrosNoSuper";
import { fijosValidos, guardarFijos, leerFijos } from "./gastosFijos";
import type { Miembro, PagoEntreMiembros } from "./saldoHogar";
import * as api from "../api/cuentas";
import { FallaCuenta, type RegistroApi, type RegistroSubida, type ResumenCuenta } from "../api/cuentas";

const CLAVE_CUENTA = "changuito.cuenta.v1";
const CLAVE_PENDIENTES = "changuito.pendientes.v1";
const CLAVE_PAGOS = "changuito.pagos.v1";
const CLAVE_PERSONALES = "changuito.gastos.personales.v1";

export const TANDA = 50;

export type EstadoCuenta = {
  uid: string;
  nombre: string;
  espacio: string;
  espacio_personal: string;
  /** El hogar, con sus miembros y ex miembros (los que salieron o borraron la cuenta). */
  hogar: { id: string; miembros: Miembro[] } | null;
  ultima_version: number;
  /** Cuando sincronizo por ultima vez (ms), para que la API sepa si mandar todo. */
  ultima_vez: number | null;
  estudios: ResumenCuenta["estudios"];
  version_texto_estudios: string;
  /** Primera vez en este telefono con gastos: falta que diga si los sube. No se sincroniza hasta entonces. */
  subida_pendiente?: boolean;
};

export type Pendiente = { espacio: string; id: string; tipo: RegistroSubida["tipo"]; borrado: boolean };

export type ResultadoSync =
  | { estado: "ok" }
  | { estado: "sin_sesion" }
  | { estado: "sin_red" }
  | { estado: "tope"; mensaje: string }
  | { estado: "error"; mensaje: string }
  | { estado: "fuera_del_hogar"; mensaje: string };

// ---------------------------------------------------------------------------
// Lo guardado en el telefono
// ---------------------------------------------------------------------------
function leer<T>(clave: string, vacio: T): T {
  try {
    const crudo = window.localStorage.getItem(clave);
    return crudo ? (JSON.parse(crudo) as T) : vacio;
  } catch {
    return vacio;
  }
}

function guardar(clave: string, valor: unknown): boolean {
  try {
    if (valor === null) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

export const leerCuenta = () => leer<EstadoCuenta | null>(CLAVE_CUENTA, null);
export const guardarCuenta = (c: EstadoCuenta | null) => guardar(CLAVE_CUENTA, c);
export const leerPendientes = () => leer<Pendiente[]>(CLAVE_PENDIENTES, []);
const guardarPendientes = (p: Pendiente[]) => guardar(CLAVE_PENDIENTES, p.length ? p : null);
export const leerPagos = () => leer<PagoEntreMiembros[]>(CLAVE_PAGOS, []);
export const guardarPagos = (p: PagoEntreMiembros[]) => guardar(CLAVE_PAGOS, p.length ? p : null);
export const leerPersonales = () => leer<Gasto[]>(CLAVE_PERSONALES, []);
export const guardarPersonales = (g: Gasto[] | null) => guardar(CLAVE_PERSONALES, g && g.length ? g : null);

/** Marca cambios para subir. El ultimo cambio de un mismo registro reemplaza al anterior. */
export function marcarPendientes(nuevos: Pendiente[]): void {
  if (!leerCuenta() || nuevos.length === 0) return;
  const clave = (p: Pendiente) => `${p.espacio}|${p.tipo}|${p.id}`;
  const mapa = new Map(leerPendientes().map((p) => [clave(p), p]));
  for (const p of nuevos) mapa.set(clave(p), p);
  guardarPendientes([...mapa.values()]);
}

/** Lo que cambio entre dos listas de gastos, como pendientes del espacio actual. */
export function pendientesDeGastos(antes: Gasto[], despues: Gasto[], espacio: string): Pendiente[] {
  const previos = new Map(antes.map((g) => [g.id, g]));
  const cambios: Pendiente[] = [];
  for (const g of despues) {
    if (g.solo_en_telefono) continue;
    if (previos.get(g.id) !== g) cambios.push({ espacio, id: g.id, tipo: "gasto", borrado: false });
    previos.delete(g.id);
  }
  for (const g of previos.values()) if (!g.solo_en_telefono) cambios.push({ espacio, id: g.id, tipo: "gasto", borrado: true });
  return cambios;
}

/** Los campos que solo sirven en este telefono no viajan. */
export function paraSubir(g: Gasto): Omit<Gasto, "solo_en_telefono" | "cargado_por"> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { solo_en_telefono, cargado_por, ...resto } = g;
  return resto;
}

// ---------------------------------------------------------------------------
// Entrar, sumarse y salir: cambiar de espacio
// ---------------------------------------------------------------------------
export function miembrosDe(miembros: api.MiembroApi[], ex: api.MiembroApi[] = []): Miembro[] {
  return [...miembros.map((m) => ({ uid: m.uid, nombre: m.nombre })), ...ex.map((m) => ({ uid: m.uid, nombre: m.nombre, ex: true }))];
}

/** Guarda lo que devolvio la API (entrar, crear, unirse...), sin perder la version si sigue en el mismo espacio. */
export function aplicarResumen(r: ResumenCuenta): EstadoCuenta {
  const antes = leerCuenta();
  const mismo = antes && antes.uid === r.uid && antes.espacio === r.espacio;
  const exAntes = mismo && antes.hogar ? antes.hogar.miembros.filter((m) => m.ex) : [];
  const estado: EstadoCuenta = {
    uid: r.uid,
    nombre: r.nombre,
    espacio: r.espacio,
    espacio_personal: r.espacio_personal,
    hogar: r.hogar ? { id: r.hogar.id, miembros: [...miembrosDe(r.hogar.miembros), ...exAntes.filter((e) => !r.hogar!.miembros.some((m) => m.uid === e.uid))] } : null,
    ultima_version: mismo ? antes.ultima_version : 0,
    ultima_vez: mismo ? antes.ultima_vez : null,
    estudios: r.estudios,
    version_texto_estudios: r.version_texto_estudios,
    ...(antes && antes.uid === r.uid && antes.subida_pendiente ? { subida_pendiente: true } : {}),
  };
  guardarCuenta(estado);
  return estado;
}

/**
 * La primera vez que se inicia sesion en un telefono con gastos: subirlos a la
 * cuenta, o dejarlos "solo en este telefono".
 */
export function decidirSubida(subir: boolean): void {
  const leida = leerCuenta();
  if (!leida) return;
  const c = { ...leida, subida_pendiente: undefined };
  guardarCuenta(c);
  const gastos = leerGastos();
  if (subir) {
    if (c.hogar) {
      // En un hogar, lo del telefono va a la cuenta personal, no al hogar.
      guardarPersonales([...leerPersonales(), ...gastos]);
      guardarGastos([]);
      marcarPendientes(gastos.map((g) => ({ espacio: c.espacio_personal, id: g.id, tipo: "gasto", borrado: false })));
    } else {
      marcarPendientes(gastos.map((g) => ({ espacio: c.espacio, id: g.id, tipo: "gasto", borrado: false })));
      // Los gastos fijos van con los gastos (carga-rapida-en-gastos).
      if (leerFijos().length > 0) marcarPendientes([{ espacio: c.espacio, id: "fijos", tipo: "fijos", borrado: false }]);
    }
    return;
  }
  const marcados = gastos.map((g) => ({ ...g, solo_en_telefono: true }));
  if (c.hogar) {
    guardarPersonales([...leerPersonales(), ...marcados]);
    guardarGastos([]);
  } else {
    guardarGastos(marcados);
  }
}

/**
 * Pasar del espacio personal al de un hogar (al crearlo o sumarse). Los gastos
 * personales quedan en la copia "Solo mios"; si se sumaron al hogar, vuelven
 * con la sincronizacion y solo quedan aparte los que eran solo de este telefono.
 */
export function entrarAlHogar(r: ResumenCuenta, sumo: boolean, creado: boolean): EstadoCuenta {
  const gastos = leerGastos();
  guardarPersonales(sumo ? gastos.filter((g) => g.solo_en_telefono) : gastos);
  guardarGastos([]);
  guardarPagos([]);
  const estado = aplicarResumen(r);
  // La lista de rubros del hogar es la misma para todos: la pone quien lo crea.
  if (creado && r.hogar) marcarPendientes([{ espacio: r.hogar.id, id: "rubros", tipo: "rubros", borrado: false }]);
  // Los gastos fijos tambien (carga-rapida-en-gastos): quien crea el hogar sube
  // los suyos; quien se suma recibe los del hogar, y los suyos quedan en su cuenta.
  if (r.hogar) {
    if (creado && leerFijos().length > 0) marcarPendientes([{ espacio: r.hogar.id, id: "fijos", tipo: "fijos", borrado: false }]);
    else if (!creado) guardarFijos([]);
  }
  return estado;
}

/**
 * Volver al espacio personal (salir, ser sacado o que se borre el hogar). Los
 * gastos que la persona cargo estan copiados en su cuenta y vuelven con la
 * sincronizacion; lo que no llego a subir al hogar se sube a su cuenta.
 */
export function volverAPersonal(r?: ResumenCuenta): EstadoCuenta | null {
  const c = leerCuenta();
  if (!c) return null;
  const idHogar = c.hogar?.id;
  const sinSubir = new Set(leerPendientes().filter((p) => p.espacio === idHogar && p.tipo === "gasto" && !p.borrado).map((p) => p.id));
  const propiosSinSubir = leerGastos().filter((g) => sinSubir.has(g.id));
  const soloTelefono = leerPersonales().filter((g) => g.solo_en_telefono);
  guardarGastos([...soloTelefono, ...propiosSinSubir]);
  guardarPersonales(null);
  guardarPagos([]);
  // Los fijos eran los del hogar: los de la cuenta vuelven con la sincronizacion.
  guardarFijos([]);
  guardarPendientes(leerPendientes().filter((p) => p.espacio !== idHogar));
  marcarPendientes(propiosSinSubir.map((g) => ({ espacio: c.espacio_personal, id: g.id, tipo: "gasto", borrado: false })));
  const estado: EstadoCuenta = r
    ? { ...aplicarResumen(r), ultima_version: 0, ultima_vez: null }
    : { ...c, espacio: c.espacio_personal, hogar: null, ultima_version: 0, ultima_vez: null };
  guardarCuenta(estado);
  return estado;
}

/** Cerrar la sesion: con copia, los gastos quedan como gastos del telefono; sin copia, el telefono queda vacio. */
export function olvidarCuenta(conCopia: boolean): void {
  // Con copia quedan los gastos que se ven y los "Solo mios", como gastos sin cuenta.
  guardarGastos(conCopia ? [...leerPersonales(), ...leerGastos()].map(limpiarLocal) : []);
  guardarPagos([]);
  guardarPersonales(null);
  // Sin copia el telefono queda vacio: un fijo que sigue volveria a anotar gastos.
  if (!conCopia) guardarFijos([]);
  guardarPendientes([]);
  guardarCuenta(null);
}

function limpiarLocal(g: Gasto): Gasto {
  const copia = { ...g };
  delete copia.solo_en_telefono;
  delete copia.cargado_por;
  return copia;
}

// ---------------------------------------------------------------------------
// El ciclo
// ---------------------------------------------------------------------------
function registroDe(p: Pendiente, c: EstadoCuenta): RegistroSubida | null {
  if (p.borrado) return { id: p.id, tipo: p.tipo, borrado: true };
  if (p.tipo === "rubros") return { id: "rubros", tipo: "rubros", datos: { lista: leerRubros() } };
  if (p.tipo === "fijos") return { id: "fijos", tipo: "fijos", datos: { lista: leerFijos() } };
  if (p.tipo === "pago_entre_miembros") {
    const pago = leerPagos().find((x) => x.id === p.id);
    return pago ? { id: p.id, tipo: p.tipo, datos: pago } : null;
  }
  const lista = p.espacio === c.espacio ? leerGastos() : p.espacio === c.espacio_personal ? leerPersonales() : [];
  const g = lista.find((x) => x.id === p.id);
  return g && !g.solo_en_telefono ? { id: p.id, tipo: "gasto", datos: paraSubir(g) } : null;
}

async function subirPendientes(c: EstadoCuenta): Promise<void> {
  // Solo los espacios de esta cuenta: lo pendiente de un hogar viejo se descarta.
  const validos = new Set([c.espacio, c.espacio_personal]);
  const todos = leerPendientes();
  if (todos.some((p) => !validos.has(p.espacio))) guardarPendientes(todos.filter((p) => validos.has(p.espacio)));
  for (const espacio of [c.espacio_personal, c.espacio].filter((e, i, a) => a.indexOf(e) === i)) {
    for (;;) {
      const tanda = leerPendientes().filter((p) => p.espacio === espacio).slice(0, TANDA);
      if (tanda.length === 0) break;
      const registros = tanda.map((p) => registroDe(p, c)).filter((r): r is RegistroSubida => r !== null);
      if (registros.length > 0) await api.subir(espacio, registros);
      // Se sacan los que se subieron, salvo que hayan vuelto a cambiar mientras tanto.
      const subidos = new Set(tanda.map((p) => `${p.tipo}|${p.id}|${p.borrado}`));
      const restantes = leerPendientes();
      guardarPendientes(restantes.filter((p) => p.espacio !== espacio || !subidos.has(`${p.tipo}|${p.id}|${p.borrado}`)));
    }
  }
}

function gastoDe(r: RegistroApi): Gasto | null {
  const d = r.datos as Gasto | null;
  if (!d || typeof d.id !== "string" || typeof d.fecha !== "string" || typeof d.total !== "number") return null;
  return { ...d, lineas: Array.isArray(d.lineas) ? d.lineas : [], descuentos: Array.isArray(d.descuentos) ? d.descuentos : [], cargado_por: r.autor || undefined };
}

/** Aplica los registros que llegaron. reemplazar=true cuando la API manda todo de nuevo. */
export function aplicarRegistros(registros: RegistroApi[], reemplazar: boolean): void {
  const pendientes = new Set(leerPendientes().map((p) => `${p.tipo}|${p.id}`));
  const gastosLocales = leerGastos();
  const gastos = new Map(
    (reemplazar ? gastosLocales.filter((g) => g.solo_en_telefono || pendientes.has(`gasto|${g.id}`)) : gastosLocales).map((g) => [g.id, g]),
  );
  const pagos = new Map((reemplazar ? [] : leerPagos()).map((p) => [p.id, p]));
  let rubros: RubroNoSuper[] | null = null;
  let fijos: unknown = null;
  for (const r of registros) {
    // Lo que este telefono cambio y todavia no subio no se pisa.
    if (pendientes.has(`${r.tipo}|${r.id}`)) continue;
    if (r.tipo === "gasto") {
      const g = r.borrado ? null : gastoDe(r);
      if (g) gastos.set(r.id, g);
      else gastos.delete(r.id);
    } else if (r.tipo === "pago_entre_miembros") {
      const d = r.datos as PagoEntreMiembros | null;
      if (!r.borrado && d && typeof d.monto === "number") pagos.set(r.id, d);
      else pagos.delete(r.id);
    } else if (r.tipo === "rubros" && !r.borrado) {
      const lista = (r.datos as { lista?: RubroNoSuper[] } | null)?.lista;
      if (Array.isArray(lista) && lista.length > 0) rubros = lista;
    } else if (r.tipo === "fijos") {
      // Una lista vacia es valida: dejaron de repetir todos.
      fijos = r.borrado ? [] : ((r.datos as { lista?: unknown } | null)?.lista ?? null);
    }
  }
  guardarGastos([...gastos.values()]);
  guardarPagos([...pagos.values()]);
  if (rubros) guardarRubros(rubros);
  if (fijos !== null) guardarFijos(fijosValidos(fijos));
}

const MENSAJE_FUERA = "Ya no estás en el hogar: tus gastos quedaron en tu cuenta.";

/** Una vuelta completa. Nunca tira: devuelve que paso. */
export async function sincronizar(ahora = Date.now()): Promise<ResultadoSync> {
  let c = leerCuenta();
  if (!c) return { estado: "sin_sesion" };
  if (c.subida_pendiente) return { estado: "ok" };
  try {
    await subirPendientes(c);
    let desde = c.ultima_version;
    let reemplazar = false;
    // ultima_vez va solo en el primer pedido: en las paginas siguientes la API
    // volveria a mandar todo de nuevo.
    let ultimaVez = c.ultima_vez;
    for (let vueltas = 0; vueltas < 50; vueltas++) {
      const r = await api.traerCambios(c.espacio, desde, ultimaVez);
      ultimaVez = null;
      if (r.completo) reemplazar = true;
      aplicarRegistros(r.registros, reemplazar && vueltas === 0);
      desde = r.registros.reduce((m, x) => Math.max(m, x.version), r.completo && vueltas === 0 ? 0 : desde);
      c = {
        ...c,
        hogar: r.espacio.tipo === "hogar" ? { id: r.espacio.id, miembros: miembrosDe(r.espacio.miembros, r.espacio.ex) } : null,
        ultima_version: desde,
      };
      if (!r.hay_mas) break;
    }
    guardarCuenta({ ...c, ultima_vez: ahora });
    return { estado: "ok" };
  } catch (error) {
    if (!(error instanceof FallaCuenta)) return { estado: "error", mensaje: "No se pudo sincronizar. Tus gastos quedaron en el teléfono." };
    if (error.estado === 0) return { estado: "sin_red" };
    if (error.estado === 401) return { estado: "sin_sesion" };
    if ((error.estado === 403 && error.motivo === "no_miembro") || (error.estado === 404 && error.motivo === "no_existe")) {
      if (c.hogar) {
        volverAPersonal();
        const segunda = await sincronizar(ahora);
        const mensaje = error.estado === 404 ? error.message : MENSAJE_FUERA;
        return segunda.estado === "ok" || segunda.estado === "sin_red" ? { estado: "fuera_del_hogar", mensaje } : segunda;
      }
      return { estado: "error", mensaje: error.message };
    }
    if (error.estado === 429 || error.estado === 413) return { estado: "tope", mensaje: error.message };
    return { estado: "error", mensaje: error.message };
  }
}

/**
 * "Solo míos" dentro de un hogar: trae los gastos del espacio personal (al
 * abrir esa vista, no en cada vuelta) y los guarda en la copia del telefono.
 */
export async function traerPersonales(): Promise<boolean> {
  const c = leerCuenta();
  if (!c?.hogar) return false;
  try {
    const registros: RegistroApi[] = [];
    let desde = 0;
    for (let vueltas = 0; vueltas < 50; vueltas++) {
      const r = await api.traerCambios(c.espacio_personal, desde, null);
      registros.push(...r.registros);
      desde = r.registros.reduce((m, x) => Math.max(m, x.version), desde);
      if (!r.hay_mas) break;
    }
    const borrados = new Set(leerPendientes().filter((p) => p.espacio === c.espacio_personal && p.borrado).map((p) => p.id));
    const vivos = new Map<string, Gasto>();
    for (const r of registros) {
      if (r.tipo !== "gasto") continue;
      const g = r.borrado ? null : gastoDe(r);
      if (g && !borrados.has(r.id)) vivos.set(r.id, { ...g, cargado_por: undefined });
      else vivos.delete(r.id);
    }
    const locales = leerPersonales().filter((g) => g.solo_en_telefono || (!vivos.has(g.id) && leerPendientes().some((p) => p.espacio === c.espacio_personal && p.id === g.id && !p.borrado)));
    guardarPersonales([...locales, ...vivos.values()]);
    return true;
  } catch {
    return false;
  }
}
