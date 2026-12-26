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

  Tu lista (openspec lista-compartida-en-vivo) viaja igual, un registro por
  producto. La primera vez en un espacio, la lista del telefono se junta con la
  del espacio.

  Sin red no se avisa: queda pendiente. Un 403 (ya no es miembro) o un 404 (el
  hogar se borro) pasan al espacio personal con aviso. Un tope muestra su motivo.
*/
import type { Gasto, ItemLista } from "../types";
import { guardarCompras, leerTodas, compraValida, vigente } from "./comprasDelHogar";
import { guardarLista, leerLista, MAXIMO_PEDIDO, MAXIMO_UNIDADES, sumarListas } from "./lista";
import { leerGastos, guardarGastos } from "./gastos";
import { guardarFundador, leerFundador, leerGastosPropios, registrarFundador } from "./tuMes";
import { guardarRubros, leerRubros, type RubroNoSuper } from "./rubrosNoSuper";
import { fijosValidos, guardarFijos, leerFijos } from "./gastosFijos";
import { olvidarCopiaDeComidas } from "./comidasPendientes";
import type { Miembro, PagoEntreMiembros } from "./saldoHogar";
import * as api from "../api/cuentas";
import { FallaCuenta, type RegistroApi, type RegistroSubida, type ResumenCuenta } from "../api/cuentas";

const CLAVE_CUENTA = "changuito.cuenta.v1";
const CLAVE_PENDIENTES = "changuito.pendientes.v1";
const CLAVE_PAGOS = "changuito.pagos.v1";
const CLAVE_PERSONALES = "changuito.gastos.personales.v1";
const CLAVE_LISTA_EN = "changuito.lista.espacio.v1";

/** Lo que llego del servidor cambio la lista guardada: ProveedorLista la vuelve a leer. */
export const EVENTO_LISTA_REMOTA = "changuito:lista-remota";
/** La persona cambio la lista: hay que sincronizar. */
export const EVENTO_LISTA_LOCAL = "changuito:lista-local";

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
  /** delHogar: lo que cambio otro miembro. lista: productos que no entraron. */
  | { estado: "ok"; delHogar?: string; lista?: string }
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

const clavePendiente = (p: Pendiente) => `${p.espacio}|${p.tipo}|${p.id}`;
/** Cuantas veces se marco cada uno: distingue un cambio hecho mientras el anterior del mismo registro se estaba subiendo. */
const veces = new Map<string, number>();

/** Marca cambios para subir. El ultimo cambio de un mismo registro reemplaza al anterior. */
export function marcarPendientes(nuevos: Pendiente[]): void {
  if (!leerCuenta() || nuevos.length === 0) return;
  const mapa = new Map(leerPendientes().map((p) => [clavePendiente(p), p]));
  for (const p of nuevos) {
    mapa.set(clavePendiente(p), p);
    veces.set(clavePendiente(p), (veces.get(clavePendiente(p)) ?? 0) + 1);
  }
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

/** Las compras empezadas o por retirar del hogar (openspec terminar-la-compra). */
function aplicarCompras(registros: RegistroApi[], reemplazar: boolean, pendientes: Set<string>): void {
  const llegan = registros.filter((r) => r.tipo === "compra" && !pendientes.has(`compra|${r.id}`));
  if (llegan.length === 0 && !reemplazar) return;
  const mapa = new Map(
    (reemplazar ? leerTodas().filter((c) => pendientes.has(`compra|c-${c.id}`)) : leerTodas()).map((c) => [c.id, c]),
  );
  for (const r of llegan) {
    if (!r.borrado && compraValida(r.datos)) mapa.set(r.datos.id, r.datos);
    else mapa.delete(r.id.slice(2));
  }
  guardarCompras([...mapa.values()]);
}

/** Quien empezo una compra que ya vencio la borra, para que no ocupe lugar en el hogar. */
function borrarComprasVencidas(c: EstadoCuenta, ahora: number): void {
  const vencidas = leerTodas().filter((x) => !vigente(x, ahora) && x.de === c.uid);
  if (vencidas.length === 0) return;
  guardarCompras(leerTodas().filter((x) => !vencidas.some((v) => v.id === x.id)));
  marcarPendientes(vencidas.map((x) => ({ espacio: c.espacio, id: `c-${x.id}`, tipo: "compra", borrado: true })));
}

// ---------------------------------------------------------------------------
// Tu lista (openspec lista-compartida-en-vivo)
// ---------------------------------------------------------------------------
/** El espacio con el que la lista del telefono ya esta junta. manda: al
 *  juntarla con el proximo, gana el telefono (se volvio de un hogar). */
type ListaEn = { espacio: string; manda?: boolean };
const leerListaEn = () => leer<ListaEn | null>(CLAVE_LISTA_EN, null);
const guardarListaEn = (v: ListaEn | null) => guardar(CLAVE_LISTA_EN, v);

const ID_PRODUCTO = /^\d{4,14}$/;
const idRegistro = (idProducto: string) => `l-${idProducto}`;

/** Pone el momento en que se sumo a los productos que no lo tienen, sin cambiar el orden. */
export function conOrden(lista: ItemLista[], ahora = Date.now()): ItemLista[] {
  let ultimo = 0;
  return lista.map((i) => {
    ultimo = i.orden ?? Math.max(ultimo + 1, ahora);
    return i.orden === undefined ? { ...i, orden: ultimo } : i;
  });
}

/** Lo que cambio entre dos listas, como pendientes del espacio. */
export function pendientesDeLista(antes: ItemLista[], despues: ItemLista[], espacio: string): Pendiente[] {
  const previos = new Map(antes.map((i) => [i.id_producto, i]));
  const cambios: Pendiente[] = [];
  const anotar = (idProducto: string, borrado: boolean) => {
    if (ID_PRODUCTO.test(idProducto)) cambios.push({ espacio, id: idRegistro(idProducto), tipo: "item_lista", borrado });
  };
  for (const i of despues) {
    const p = previos.get(i.id_producto);
    if (!p || p.cantidad !== i.cantidad || !p.tachado !== !i.tachado || p.pedido !== i.pedido || p.nombre !== i.nombre) anotar(i.id_producto, false);
    previos.delete(i.id_producto);
  }
  for (const id of previos.keys()) anotar(id, true);
  return cambios;
}

function datosDeItem(i: ItemLista) {
  return {
    id_producto: i.id_producto,
    nombre: i.nombre.slice(0, 120),
    cantidad: i.cantidad,
    ...(i.categoria ? { categoria: i.categoria.slice(0, 80) } : {}),
    ...(i.pedido ? { pedido: i.pedido.slice(0, MAXIMO_PEDIDO) } : {}),
    tachado: i.tachado === true,
    orden: i.orden ?? Date.now(),
  };
}

function itemDe(r: RegistroApi): ItemLista | null {
  const d = r.datos as Partial<ItemLista> | null;
  if (r.borrado || !d || typeof d.id_producto !== "string" || typeof d.nombre !== "string" || !Number.isInteger(d.cantidad)) return null;
  return {
    id_producto: d.id_producto,
    nombre: d.nombre,
    cantidad: Math.min(Math.max(d.cantidad!, 1), MAXIMO_UNIDADES),
    ...(typeof d.categoria === "string" ? { categoria: d.categoria } : {}),
    ...(typeof d.pedido === "string" ? { pedido: d.pedido } : {}),
    ...(d.tachado === true ? { tachado: true } : {}),
    ...(typeof d.orden === "number" ? { orden: d.orden } : {}),
    ...(r.autor ? { autor: r.autor } : {}),
  };
}

const porOrden = (a: ItemLista, b: ItemLista) => (a.orden ?? Number.MAX_SAFE_INTEGER) - (b.orden ?? Number.MAX_SAFE_INTEGER);

function publicarLista(lista: ItemLista[]): void {
  guardarLista(lista);
  window.dispatchEvent(new Event(EVENTO_LISTA_REMOTA));
}

/** Aplica altas y borrados de productos sobre la lista del telefono. */
function aplicarALista(registros: RegistroApi[], reemplazar: boolean, pendientes: Set<string>): void {
  const llegan = registros.filter((r) => r.tipo === "item_lista" && !pendientes.has(`item_lista|${r.id}`));
  if (llegan.length === 0 && !reemplazar) return;
  const locales = leerLista();
  const mapa = new Map(
    (reemplazar ? locales.filter((i) => pendientes.has(`item_lista|${idRegistro(i.id_producto)}`)) : locales).map((i) => [i.id_producto, i]),
  );
  for (const r of llegan) {
    const item = itemDe(r);
    if (item) mapa.set(item.id_producto, item);
    else mapa.delete(r.id.slice(2));
  }
  publicarLista([...mapa.values()].sort(porOrden));
}

/**
 * La primera vez en un espacio: junta la lista del telefono con la del espacio
 * (registros: todos los del espacio) y deja pendiente lo que difiere.
 * Devuelve cuantos productos del telefono no entraron.
 */
function juntarListas(registros: RegistroApi[], espacio: string, manda: boolean): number {
  const mapa = new Map<string, ItemLista>();
  for (const r of registros) {
    if (r.tipo !== "item_lista") continue;
    const item = itemDe(r);
    if (item) mapa.set(item.id_producto, item);
    else mapa.delete(r.id.slice(2));
  }
  const remota = [...mapa.values()].sort(porOrden);
  const propia = leerLista();
  guardarListaEn({ espacio });
  let junta: ItemLista[];
  let pendientes: Pendiente[];
  if (manda) {
    // Suben todos los del telefono y se borra lo que habia de antes en la cuenta.
    junta = conOrden(propia);
    const delTelefono = new Set(junta.map((i) => i.id_producto));
    pendientes = [...pendientesDeLista(remota.filter((i) => !delTelefono.has(i.id_producto)), [], espacio), ...pendientesDeLista([], junta, espacio)];
  } else {
    const tachados = new Set(propia.filter((i) => i.tachado && !mapa.has(i.id_producto)).map((i) => i.id_producto));
    junta = conOrden(sumarListas(remota, propia).map((i) => (tachados.has(i.id_producto) ? { ...i, tachado: true } : i)));
    pendientes = pendientesDeLista(remota, junta, espacio);
  }
  publicarLista(junta);
  marcarPendientes(pendientes);
  const quedaron = new Set(junta.map((i) => i.id_producto));
  return propia.filter((i) => !quedaron.has(i.id_producto)).length;
}

const ACCIONES = { tacho: "tachó", sumo: "sumó", saco: "sacó" } as const;

/** "Sofía tachó Leche y 2 más": lo que cambio otro miembro, o null. */
export function avisosDeLista(antes: ItemLista[], registros: RegistroApi[], uidPropio: string, miembros: Miembro[]): string | null {
  const previos = new Map(antes.map((i) => [idRegistro(i.id_producto), i]));
  const grupos = new Map<string, { uid: string; accion: keyof typeof ACCIONES; nombres: string[] }>();
  for (const r of registros) {
    if (r.tipo !== "item_lista" || !r.editado_por || r.editado_por === uidPropio) continue;
    const previo = previos.get(r.id);
    const item = itemDe(r);
    const accion = !item ? (previo ? "saco" : null) : !previo ? "sumo" : item.tachado && !previo.tachado ? "tacho" : null;
    if (!accion) continue;
    const clave = `${r.editado_por}|${accion}`;
    const grupo = grupos.get(clave) ?? { uid: r.editado_por, accion, nombres: [] };
    grupo.nombres.push((item ?? previo)!.nombre);
    grupos.set(clave, grupo);
  }
  const [mayor] = [...grupos.values()].sort((a, b) => b.nombres.length - a.nombres.length);
  if (!mayor) return null;
  const quien = miembros.find((m) => m.uid === mayor.uid)?.nombre ?? "Alguien del hogar";
  const mas = mayor.nombres.length - 1;
  return `${quien} ${ACCIONES[mayor.accion]} ${mayor.nombres[0]}${mas > 0 ? ` y ${mas} más` : ""}`;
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
  // Lo sacaron del hogar con la app cerrada: la lista del telefono manda.
  if (antes && antes.uid === r.uid && antes.hogar && !r.hogar) guardarListaEn({ espacio: "", manda: true });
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
  guardarCompras([]);
  const estado = aplicarResumen(r);
  // La lista del telefono se suma a la del hogar en la proxima vuelta.
  guardarListaEn(null);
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
  guardarCompras([]);
  // Los fijos eran los del hogar: los de la cuenta vuelven con la sincronizacion.
  guardarFijos([]);
  guardarPendientes(leerPendientes().filter((p) => p.espacio !== idHogar));
  marcarPendientes(propiosSinSubir.map((g) => ({ espacio: c.espacio_personal, id: g.id, tipo: "gasto", borrado: false })));
  const estado: EstadoCuenta = r
    ? { ...aplicarResumen(r), ultima_version: 0, ultima_vez: null }
    : { ...c, espacio: c.espacio_personal, hogar: null, ultima_version: 0, ultima_vez: null };
  guardarCuenta(estado);
  // El telefono se queda con la lista como estaba.
  guardarListaEn({ espacio: "", manda: true });
  return estado;
}

/** Cerrar la sesion: con copia, los gastos quedan como gastos del telefono; sin copia, el telefono queda vacio. */
export function olvidarCuenta(conCopia: boolean): void {
  // Con copia quedan los gastos que se ven y los "Solo mios", como gastos sin cuenta.
  guardarGastos(conCopia ? [...leerPersonales(), ...leerGastos()].map(limpiarLocal) : []);
  guardarPagos([]);
  guardarPersonales(null);
  guardarCompras([]);
  // Sin copia el telefono queda vacio: un fijo que sigue volveria a anotar gastos.
  if (!conCopia) {
    guardarFijos([]);
    guardarFundador(null);
  } else {
    const f = leerFundador();
    if (f) guardarFundador({ desde: f.desde });
  }
  guardarPendientes([]);
  // Mis comidas queda en el telefono (openspec comidas-en-la-cuenta): solo se olvida lo que faltaba subir.
  olvidarCopiaDeComidas();
  guardarListaEn(null);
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
  if (p.tipo === "item_lista") {
    const item = leerLista().find((i) => idRegistro(i.id_producto) === p.id);
    return item && p.espacio === c.espacio ? { id: p.id, tipo: p.tipo, datos: datosDeItem(item) } : null;
  }
  if (p.tipo === "compra") {
    const compra = leerTodas().find((x) => `c-${x.id}` === p.id);
    return compra && p.espacio === c.espacio ? { id: p.id, tipo: p.tipo, datos: { ...compra, de: c.uid } } : null;
  }
  if (p.tipo === "fundador") {
    const f = leerFundador();
    return f ? { id: "fundador", tipo: "fundador", datos: { desde: f.desde } } : null;
  }
  if (p.tipo === "fijos") return { id: "fijos", tipo: "fijos", datos: { lista: leerFijos() } };
  if (p.tipo === "pago_entre_miembros") {
    const pago = leerPagos().find((x) => x.id === p.id);
    return pago ? { id: p.id, tipo: p.tipo, datos: pago } : null;
  }
  const lista = p.espacio === c.espacio ? leerGastos() : p.espacio === c.espacio_personal ? leerPersonales() : [];
  const g = lista.find((x) => x.id === p.id);
  return g && !g.solo_en_telefono ? { id: p.id, tipo: "gasto", datos: paraSubir(g) } : null;
}

/** Devuelve el mensaje del servidor si algun producto de la lista no entro por el tope. */
async function subirPendientes(c: EstadoCuenta): Promise<string | undefined> {
  let mensaje: string | undefined;
  // Solo los espacios de esta cuenta: lo pendiente de un hogar viejo se descarta.
  const validos = new Set([c.espacio, c.espacio_personal]);
  const todos = leerPendientes();
  if (todos.some((p) => !validos.has(p.espacio))) guardarPendientes(todos.filter((p) => validos.has(p.espacio)));
  for (const espacio of [c.espacio_personal, c.espacio].filter((e, i, a) => a.indexOf(e) === i)) {
    for (;;) {
      // Los borrados primero: con la lista llena, cambiar un producto por otro tiene que entrar.
      const tanda = leerPendientes().filter((p) => p.espacio === espacio).sort((a, b) => Number(b.borrado) - Number(a.borrado)).slice(0, TANDA);
      if (tanda.length === 0) break;
      const registros = tanda.map((p) => registroDe(p, c)).filter((r): r is RegistroSubida => r !== null);
      const version = (p: Pendiente) => `${clavePendiente(p)}|${p.borrado}|${veces.get(clavePendiente(p)) ?? 0}`;
      const subidos = new Set(tanda.map(version));
      const respuesta = registros.length > 0 ? await api.subir(espacio, registros) : null;
      // Se sacan los que se subieron, salvo que hayan vuelto a cambiar mientras tanto.
      guardarPendientes(leerPendientes().filter((p) => !subidos.has(version(p))));
      if (respuesta?.rechazados?.length) {
        const afuera = new Set(respuesta.rechazados);
        publicarLista(leerLista().filter((i) => !afuera.has(idRegistro(i.id_producto))));
        guardarPendientes(leerPendientes().filter((p) => p.tipo !== "item_lista" || !afuera.has(p.id)));
        mensaje = respuesta.mensaje;
      }
    }
  }
  return mensaje;
}

function gastoDe(r: RegistroApi): Gasto | null {
  const d = r.datos as Gasto | null;
  if (!d || typeof d.id !== "string" || typeof d.fecha !== "string" || typeof d.total !== "number") return null;
  return { ...d, lineas: Array.isArray(d.lineas) ? d.lineas : [], descuentos: Array.isArray(d.descuentos) ? d.descuentos : [], cargado_por: r.autor || undefined };
}

/** Aplica los registros que llegaron. reemplazar=true cuando la API manda todo de nuevo. */
export function aplicarRegistros(registros: RegistroApi[], reemplazar: boolean, conLista = true): void {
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
  if (conLista) aplicarALista(registros, reemplazar, pendientes);
  aplicarCompras(registros, reemplazar, pendientes);
  guardarGastos([...gastos.values()]);
  guardarPagos([...pagos.values()]);
  if (rubros) guardarRubros(rubros);
  if (fijos !== null) guardarFijos(fijosValidos(fijos));
}

/*
  El distintivo de socio fundador (openspec socios-fundadores) va en el espacio
  personal, aun dentro de un hogar: es de la persona. Gana el mes mas viejo, asi
  que antes de subirlo se mira lo que ya hay en la cuenta.
*/
async function sincronizarFundador(c: EstadoCuenta, llegados: RegistroApi[], primera: boolean, completo: boolean): Promise<void> {
  const propios = leerGastosPropios();
  const local = registrarFundador(propios);
  if (!primera && (!local || local.cuenta === c.uid)) return;
  // En el espacio personal y trayendo desde cero, ya llego todo.
  let registros = llegados;
  if (c.hogar || !completo) {
    registros = [];
    let desde = 0;
    for (let vueltas = 0; vueltas < 50; vueltas++) {
      const r = await api.traerCambios(c.espacio_personal, desde, null);
      registros.push(...r.registros);
      desde = r.registros.reduce((m, x) => Math.max(m, x.version), desde);
      if (!r.hay_mas) break;
    }
  }
  const remoto = registros.filter((r) => r.tipo === "fundador" && !r.borrado).at(-1);
  const enCuenta = (remoto?.datos as { desde?: unknown } | null | undefined)?.desde;
  const viejo = typeof enCuenta === "string" && (!local || enCuenta <= local.desde) ? enCuenta : null;
  if (viejo) {
    guardarFundador({ desde: viejo, cuenta: c.uid });
    return;
  }
  // Si eligio dejar todos sus gastos solo en este telefono, no se sube nada.
  if (!local || !propios.some((g) => !g.solo_en_telefono)) return;
  marcarPendientes([{ espacio: c.espacio_personal, id: "fundador", tipo: "fundador", borrado: false }]);
  await subirPendientes(c);
  guardarFundador({ desde: local.desde, cuenta: c.uid });
}

const MENSAJE_FUERA = "Ya no estás en el hogar: tus gastos quedaron en tu cuenta.";

let enCurso: Promise<unknown> = Promise.resolve();

/** Una vuelta completa. Nunca tira: devuelve que paso. Nunca hay dos a la vez:
 *  si ya hay una, esta empieza cuando termine. */
export function sincronizar(ahora = Date.now()): Promise<ResultadoSync> {
  const turno = enCurso.then(() => vuelta(ahora));
  enCurso = turno.catch(() => undefined);
  return turno;
}

async function vuelta(ahora: number): Promise<ResultadoSync> {
  let c = leerCuenta();
  if (!c) return { estado: "sin_sesion" };
  if (c.subida_pendiente) return { estado: "ok" };
  const uid = c.uid;
  const espacio = c.espacio;
  // Mientras se esperaba una respuesta, la persona pudo salir o cambiar de espacio.
  const cambioDeEspacio = () => {
    const actual = leerCuenta();
    return !actual || actual.uid !== uid || actual.espacio !== espacio;
  };
  try {
    const listaEn = leerListaEn();
    const juntar = listaEn?.espacio !== espacio;
    // Lo anotado antes de juntar las listas no se sube suelto: sale de la lista al juntarlas.
    if (juntar) guardarPendientes(leerPendientes().filter((p) => p.tipo !== "item_lista"));
    borrarComprasVencidas(c, ahora);
    let topeLista = await subirPendientes(c);
    const primera = juntar || c.ultima_version === 0;
    let desde = juntar ? 0 : c.ultima_version;
    let reemplazar = false;
    // ultima_vez va solo en el primer pedido: en las paginas siguientes la API
    // volveria a mandar todo de nuevo.
    let ultimaVez = juntar ? null : c.ultima_vez;
    const llegados: RegistroApi[] = [];
    const listaAntes = leerLista();
    const sinSubir = new Set(leerPendientes().map((p) => p.id));
    for (let vueltas = 0; vueltas < 50; vueltas++) {
      const r = await api.traerCambios(espacio, desde, ultimaVez);
      if (cambioDeEspacio()) return { estado: "ok" };
      ultimaVez = null;
      if (r.completo) reemplazar = true;
      llegados.push(...r.registros);
      aplicarRegistros(r.registros, reemplazar && vueltas === 0, !juntar);
      desde = r.registros.reduce((m, x) => Math.max(m, x.version), r.completo && vueltas === 0 ? 0 : desde);
      c = {
        ...c,
        hogar: r.espacio.tipo === "hogar" ? { id: r.espacio.id, miembros: miembrosDe(r.espacio.miembros, r.espacio.ex) } : null,
        ultima_version: desde,
      };
      if (!r.hay_mas) break;
    }
    guardarCuenta({ ...c, ultima_vez: ahora });
    let afuera = 0;
    if (juntar) {
      afuera = juntarListas(llegados, espacio, listaEn?.manda === true);
      topeLista = (await subirPendientes(c)) ?? topeLista;
    }
    // Es solo el distintivo: si falla, se reintenta en otra vuelta y no
    // cambia como le fue a los gastos (un 404 aca no es "el hogar se borro").
    await sincronizarFundador(c, llegados, primera, juntar || reemplazar).catch(() => undefined);
    const delHogar =
      primera || reemplazar || !c.hogar ? null : avisosDeLista(listaAntes, llegados.filter((r) => !sinSubir.has(r.id)), uid, c.hogar.miembros);
    const lista =
      afuera === 0 ? topeLista : `${afuera === 1 ? "1 de tus productos no entró" : `${afuera} de tus productos no entraron`}: la lista llegó a 50.`;
    return { estado: "ok", ...(delHogar ? { delHogar } : {}), ...(lista ? { lista } : {}) };
  } catch (error) {
    if (!(error instanceof FallaCuenta)) return { estado: "error", mensaje: "No se pudo sincronizar. Tus gastos quedaron en el teléfono." };
    if (error.estado === 0) return { estado: "sin_red" };
    if (error.estado === 401) return { estado: "sin_sesion" };
    if ((error.estado === 403 && error.motivo === "no_miembro") || (error.estado === 404 && error.motivo === "no_existe")) {
      if (c.hogar) {
        volverAPersonal();
        const segunda = await vuelta(ahora);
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
