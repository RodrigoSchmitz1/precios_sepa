/*
  La copia de Mis comidas en la cuenta (openspec comidas-en-la-cuenta).

  localStorage sigue siendo lo que muestra la pantalla. Con una sesion, cada
  cambio queda pendiente (comidasPendientes.ts) y este ciclo:
    1. trae los cambios del espacio personal desde la ultima version;
    2. los aplica (gana el servidor, salvo un dia con cambios pendientes: ahi se
       juntan las anotaciones por id y el dia vuelve a subir);
    3. sube los pendientes, en tandas de hasta 50;
    4. guarda la ultima version.
  Se baja antes de subir: si se subiera primero, el dia de este telefono pisaria
  las anotaciones que otro telefono subio y todavia no se bajaron.

  Va siempre contra el espacio personal (p_{uid}), aunque la persona este en un
  hogar: lo que come cada uno es de cada uno. Tiene su propia version guardada,
  asi que no depende del ciclo de gastos.
*/
import * as api from "../api/cuentas";
import { FallaCuenta, type RegistroApi, type RegistroSubida } from "../api/cuentas";
import {
  esAnotacion,
  guardarComidasGuardadas,
  guardarDias,
  guardarMetas,
  guardarPorciones,
  guardarPerfil,
  guardarActividades,
  guardarPesos,
  leerActividades,
  actividadesPorMes,
  guardarPropios,
  leerComidasGuardadas,
  leerDias,
  leerMetas,
  leerPorciones,
  leerPerfil,
  leerPesos,
  leerPropios,
  pesosPorMes,
  esPerfil,
  type Anotacion,
  type ComidaGuardada,
  type Dias,
  type ProductoPropio,
} from "./comidasGuardadas";
import {
  EVENTO_COMIDAS_REMOTAS,
  guardarPendientesComidas,
  guardarVersionComidas,
  hayQueBorrarTodoEnLaCuenta,
  idDeDia,
  idDeGuardada,
  idDePropio,
  ID_METAS,
  ID_PERFIL,
  ID_AYUDANTE,
  idDeMesDeActividad,
  idDeMesDePeso,
  ID_PORCIONES,
  leerPendientesComidas,
  leerVersionComidas,
  marcarPendientesComidas,
  pedirBorrarTodoEnLaCuenta,
  uidConSesion,
  versionDeMarca,
  type PendienteComida,
  type TipoComida,
} from "./comidasPendientes";
import { esActividad } from "./actividad";
import { leerCuenta } from "./sincronizar";
import { ESTADO_VACIO, guardarAyudante, leerAyudante, validarEstado } from "./ayudante/almacen";

export const TANDA_COMIDAS = 50;
const TIPOS: ReadonlySet<string> = new Set<TipoComida>(["comidas_dia", "comidas_metas", "producto_propio", "comida_guardada", "comidas_porciones", "peso", "actividad", "perfil_fitness", "ayudante"]);
const CAMPOS_ANOTACION = ["id", "momento", "codigo", "nombre", "origen", "estado", "como", "nota", "porcion", "personas", "desde", "del_ticket", "gramos", "por100"] as const;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const CAMPOS_PERFIL = ["sexo", "nacimiento", "altura", "actividad", "objetivo", "peso_meta", "embarazo_lactancia"] as const;

export type ResultadoComidas =
  | { estado: "ok"; mensaje?: string }
  | { estado: "sin_sesion" }
  | { estado: "sin_red" }
  | { estado: "tope"; mensaje: string }
  | { estado: "error"; mensaje: string };

const clave = (p: { tipo: string; id: string }) => `${p.tipo}|${p.id}`;
/** Lo ultimo que este telefono subio de cada registro: si vuelve igual, es el eco de su propia subida. */
const subidos = new Map<string, string>();
/** Para los tests, que simulan dos telefonos en un mismo proceso: cada telefono tiene su propia memoria. */
export const olvidarSubidos = () => subidos.clear();

// ---------------------------------------------------------------------------
// Lo que se sube
// ---------------------------------------------------------------------------
/** Solo los campos que la API conoce. */
function paraSubir(a: Anotacion): Partial<Anotacion> {
  const copia: Record<string, unknown> = {};
  for (const campo of CAMPOS_ANOTACION) if (a[campo] !== undefined && a[campo] !== null) copia[campo] = a[campo];
  // El precio del ticket viaja con la anotacion (openspec del-ticket-al-plato).
  if (a.desde === "ticket" && a.costo) copia.costo = a.costo;
  return copia as Partial<Anotacion>;
}

function metasParaSubir() {
  const metas = leerMetas();
  return Object.fromEntries(
    (["kcal", "proteinas", "hidratos", "grasas"] as const).filter((n) => typeof metas[n] === "number" && Number.isFinite(metas[n])).map((n) => [n, metas[n]]),
  );
}

/** El registro de un pendiente con lo que hay hoy en el telefono, o null si ya no hay nada que subir. */
export function registroDeComidas(p: PendienteComida): RegistroSubida | null {
  if (p.borrado) return { id: p.id, tipo: p.tipo, borrado: true };
  if (p.tipo === "comidas_dia") {
    const fecha = p.id.slice(3);
    const anotaciones = leerDias()[fecha] ?? [];
    // Un dia vacio se sube como borrado: deja lapida y no ocupa lugar.
    return anotaciones.length === 0 ? { id: p.id, tipo: p.tipo, borrado: true } : { id: p.id, tipo: p.tipo, datos: { fecha, anotaciones: anotaciones.map(paraSubir) } };
  }
  if (p.tipo === "comidas_metas") return { id: p.id, tipo: p.tipo, datos: metasParaSubir() };
  if (p.tipo === "comidas_porciones") return Object.keys(leerPorciones()).length === 0 ? { id: p.id, tipo: p.tipo, borrado: true } : { id: p.id, tipo: p.tipo, datos: { razones: leerPorciones() } };
  if (p.tipo === "peso") {
    const mes = p.id.slice(3);
    const dias = Object.fromEntries(Object.entries(leerPesos()).filter(([f]) => f.startsWith(`${mes}-`)));
    return Object.keys(dias).length === 0 ? { id: p.id, tipo: p.tipo, borrado: true } : { id: p.id, tipo: p.tipo, datos: { mes, dias } };
  }
  if (p.tipo === "actividad") {
    const mes = p.id.slice(3);
    const entradas = actividadesPorMes(leerActividades()).get(p.id) ?? [];
    return entradas.length === 0 ? { id: p.id, tipo: p.tipo, borrado: true } : { id: p.id, tipo: p.tipo, datos: { mes, entradas } };
  }
  if (p.tipo === "perfil_fitness") {
    const perfil = leerPerfil();
    return perfil ? { id: p.id, tipo: p.tipo, datos: Object.fromEntries(CAMPOS_PERFIL.filter((c) => perfil[c] !== undefined).map((c) => [c, perfil[c]])) } : { id: p.id, tipo: p.tipo, borrado: true };
  }
  if (p.tipo === "ayudante") {
    const estado = leerAyudante();
    if (JSON.stringify(estado) === JSON.stringify(ESTADO_VACIO)) return { id: p.id, tipo: p.tipo, borrado: true };
    const { mascota, foco, ...resto } = estado;
    return { id: p.id, tipo: p.tipo, datos: { ...resto, ...(mascota ? { mascota } : {}), ...(foco ? { foco } : {}) } };
  }
  if (p.tipo === "producto_propio") {
    const propio = leerPropios().find((x) => idDePropio(x.id) === p.id);
    return propio ? { id: p.id, tipo: p.tipo, datos: { id: propio.id, nombre: propio.nombre, ...(propio.codigo ? { codigo: propio.codigo } : {}), tabla: propio.tabla } } : null;
  }
  const guardada = leerComidasGuardadas().find((x) => idDeGuardada(x.id) === p.id);
  return guardada ? { id: p.id, tipo: p.tipo, datos: { id: guardada.id, nombre: guardada.nombre, partes: guardada.partes.map(paraSubir) } } : null;
}

/** Marca todo lo del telefono para subir: la primera vez en una cuenta. */
function marcarTodoLoLocal(): void {
  const marcas: PendienteComida[] = [];
  for (const [fecha, anotaciones] of Object.entries(leerDias())) if (anotaciones.length > 0) marcas.push({ id: idDeDia(fecha), tipo: "comidas_dia", borrado: false });
  if (Object.keys(metasParaSubir()).length > 0) marcas.push({ id: ID_METAS, tipo: "comidas_metas", borrado: false });
  if (Object.keys(leerPorciones()).length > 0) marcas.push({ id: ID_PORCIONES, tipo: "comidas_porciones", borrado: false });
  for (const id of pesosPorMes(leerPesos()).keys()) marcas.push({ id, tipo: "peso", borrado: false });
  for (const id of actividadesPorMes(leerActividades()).keys()) marcas.push({ id, tipo: "actividad", borrado: false });
  if (leerPerfil()) marcas.push({ id: ID_PERFIL, tipo: "perfil_fitness", borrado: false });
  if (JSON.stringify(leerAyudante()) !== JSON.stringify(ESTADO_VACIO)) marcas.push({ id: ID_AYUDANTE, tipo: "ayudante", borrado: false });
  for (const p of leerPropios()) marcas.push({ id: idDePropio(p.id), tipo: "producto_propio", borrado: false });
  for (const c of leerComidasGuardadas()) marcas.push({ id: idDeGuardada(c.id), tipo: "comida_guardada", borrado: false });
  marcarPendientesComidas(marcas);
}

// ---------------------------------------------------------------------------
// Lo que se baja
// ---------------------------------------------------------------------------
function anotacionesDe(datos: unknown): Anotacion[] {
  const lista = (datos as { anotaciones?: unknown } | null)?.anotaciones;
  return Array.isArray(lista) ? (lista.filter(esAnotacion) as Anotacion[]) : [];
}

/**
 * Aplica lo que llego de la cuenta. Un registro con cambios pendientes de este
 * telefono no se pisa; un dia se junta por id con el del servidor (nunca se
 * pierde una anotacion) y vuelve a subir. reemplazar: la API mando todo de nuevo.
 * Devuelve lo que hay que volver a subir.
 */
export function aplicarRegistrosComidas(registros: RegistroApi[], reemplazar = false): PendienteComida[] {
  const marcas = new Map(leerPendientesComidas().map((p) => [clave(p), p]));
  const pendientes = new Set(marcas.keys());
  const volver: PendienteComida[] = [];
  const delTelefono = <T extends { id: string }>(lista: T[], id: (x: T) => string, tipo: TipoComida) =>
    reemplazar ? lista.filter((x) => pendientes.has(`${tipo}|${id(x)}`)) : lista;
  const dias: Dias = Object.fromEntries(Object.entries(leerDias()).filter(([f]) => !reemplazar || pendientes.has(`comidas_dia|${idDeDia(f)}`)));
  let metas = reemplazar && !pendientes.has(`comidas_metas|${ID_METAS}`) ? {} : leerMetas();
  let porciones = reemplazar && !pendientes.has(`comidas_porciones|${ID_PORCIONES}`) ? {} : leerPorciones();
  let cambioPorciones = reemplazar;
  // Los pesos son de un mes por registro: con "reemplazar" quedan solo los meses con cambios sin subir.
  const pesos = Object.fromEntries(Object.entries(leerPesos()).filter(([f]) => !reemplazar || pendientes.has(`peso|${idDeMesDePeso(f.slice(0, 7))}`)));
  let actividades = leerActividades().filter((a) => !reemplazar || pendientes.has(`actividad|${idDeMesDeActividad(a.fecha.slice(0, 7))}`));
  let cambioActividades = reemplazar;
  let perfil = reemplazar && !pendientes.has(`perfil_fitness|${ID_PERFIL}`) ? null : leerPerfil();
  let ayudante = reemplazar && !pendientes.has(`ayudante|${ID_AYUDANTE}`) ? ESTADO_VACIO : leerAyudante();
  let cambioAyudante = reemplazar;
  let cambioPesos = reemplazar;
  let cambioPerfil = reemplazar;
  const propios = new Map(delTelefono(leerPropios(), (x) => idDePropio(x.id), "producto_propio").map((x) => [x.id, x]));
  const guardadas = new Map(delTelefono(leerComidasGuardadas(), (x) => idDeGuardada(x.id), "comida_guardada").map((x) => [x.id, x]));
  let cambioMetas = reemplazar;
  let cambioPropios = reemplazar;
  let cambioGuardadas = reemplazar;

  for (const r of registros) {
    if (!TIPOS.has(r.tipo)) continue;
    const pendiente = pendientes.has(clave(r));
    if (r.tipo === "comidas_dia") {
      const fecha = r.id.slice(3);
      if (!FECHA.test(fecha)) continue;
      if (!pendiente) {
        const anotaciones = r.borrado ? [] : anotacionesDe(r.datos);
        if (anotaciones.length > 0) dias[fecha] = anotaciones;
        else delete dias[fecha];
        continue;
      }
      // Cambios de este telefono sin subir. Si lo que vuelve es lo que este telefono subio, es el eco.
      if (r.borrado || marcas.get(clave(r))?.borrado || JSON.stringify(r.datos) === subidos.get(clave(r))) continue;
      const propias = dias[fecha] ?? [];
      const ids = new Set(propias.map((a) => a.id));
      const ajenas = anotacionesDe(r.datos).filter((a) => !ids.has(a.id));
      if (ajenas.length > 0) {
        dias[fecha] = [...propias, ...ajenas];
        volver.push({ id: r.id, tipo: "comidas_dia", borrado: false });
      }
    } else if (r.tipo === "comidas_metas") {
      if (pendiente) continue;
      const d = (r.borrado ? null : r.datos) as Record<string, unknown> | null;
      metas = d ? Object.fromEntries(Object.entries(d).filter(([, v]) => typeof v === "number" && Number.isFinite(v))) : {};
      cambioMetas = true;
    } else if (r.tipo === "comidas_porciones") {
      if (pendiente) continue;
      const razones = (r.borrado ? null : (r.datos as { razones?: unknown } | null)?.razones) as Record<string, unknown> | null;
      porciones = {};
      for (const [k, v] of Object.entries(razones && typeof razones === "object" ? razones : {})) {
        const lista = Array.isArray(v) ? v.filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0).slice(-10) : [];
        if (lista.length > 0) porciones[k] = lista;
      }
      cambioPorciones = true;
    } else if (r.tipo === "peso") {
      const mes = r.id.slice(3);
      if (pendiente || !MES.test(mes)) continue;
      for (const f of Object.keys(pesos)) if (f.startsWith(`${mes}-`)) delete pesos[f];
      const dias = (r.borrado ? null : (r.datos as { dias?: unknown } | null)?.dias) as Record<string, unknown> | null;
      for (const [f, kg] of Object.entries(dias && typeof dias === "object" ? dias : {})) {
        if (FECHA.test(f) && f.startsWith(`${mes}-`) && typeof kg === "number" && kg >= 30 && kg <= 300) pesos[f] = kg;
      }
      cambioPesos = true;
    } else if (r.tipo === "actividad") {
      const mes = r.id.slice(3);
      if (!MES.test(mes)) continue;
      const lista = (r.borrado ? null : (r.datos as { entradas?: unknown } | null))?.entradas;
      const llegan = (Array.isArray(lista) ? lista.filter(esActividad) : []).filter((a) => a.fecha.startsWith(`${mes}-`));
      if (!pendiente) {
        actividades = [...actividades.filter((a) => !a.fecha.startsWith(`${mes}-`)), ...llegan];
        cambioActividades = true;
        continue;
      }
      // Con cambios sin subir se juntan por id, como los dias de comidas.
      if (r.borrado || marcas.get(clave(r))?.borrado || JSON.stringify(r.datos) === subidos.get(clave(r))) continue;
      const ids = new Set(actividades.map((a) => a.id));
      const ajenas = llegan.filter((a) => !ids.has(a.id));
      if (ajenas.length > 0) {
        actividades = [...actividades, ...ajenas];
        cambioActividades = true;
        volver.push({ id: r.id, tipo: "actividad", borrado: false });
      }
    } else if (r.tipo === "perfil_fitness") {
      if (pendiente) continue;
      perfil = !r.borrado && esPerfil(r.datos) ? (r.datos as unknown as NonNullable<typeof perfil>) : null;
      cambioPerfil = true;
    } else if (r.tipo === "ayudante") {
      if (pendiente) continue;
      ayudante = r.borrado ? ESTADO_VACIO : validarEstado(r.datos);
      cambioAyudante = true;
    } else if (r.tipo === "producto_propio") {
      if (pendiente) continue;
      const d = r.datos as Partial<ProductoPropio> | null;
      if (!r.borrado && d && typeof d.id === "string" && typeof d.nombre === "string" && typeof d.tabla?.kcal === "number") propios.set(d.id, d as ProductoPropio);
      else propios.delete(r.id.slice(3));
      cambioPropios = true;
    } else {
      if (pendiente) continue;
      const d = r.datos as Partial<ComidaGuardada> | null;
      if (!r.borrado && d && typeof d.id === "string" && typeof d.nombre === "string" && Array.isArray(d.partes)) {
        guardadas.set(d.id, { id: d.id, nombre: d.nombre, partes: d.partes.filter(esAnotacion) });
      } else guardadas.delete(r.id.slice(3));
      cambioGuardadas = true;
    }
  }
  // Lo que llega de la cuenta se guarda sin volver a marcarlo para subir.
  guardarDias(dias, false);
  if (cambioMetas) guardarMetas(metas, false);
  if (cambioPorciones) guardarPorciones(porciones, false);
  if (cambioPesos) guardarPesos(pesos, false);
  if (cambioActividades) guardarActividades(actividades, false);
  if (cambioPerfil) guardarPerfil(perfil, false);
  if (cambioAyudante) guardarAyudante(ayudante, false);
  if (cambioPropios) guardarPropios([...propios.values()], false);
  if (cambioGuardadas) guardarComidasGuardadas([...guardadas.values()], false);
  return volver;
}

// ---------------------------------------------------------------------------
// El ciclo
// ---------------------------------------------------------------------------
/** Sube los pendientes. Devuelve el mensaje del servidor si algo no entro por un tope. */
async function subirPendientes(espacio: string): Promise<string | undefined> {
  let mensaje: string | undefined;
  for (let vueltas = 0; vueltas < 200; vueltas++) {
    const tanda = leerPendientesComidas().slice(0, TANDA_COMIDAS);
    if (tanda.length === 0) break;
    const registros = tanda.map((p) => ({ p, r: registroDeComidas(p) }));
    const aSubir = registros.filter((x): x is { p: PendienteComida; r: RegistroSubida } => x.r !== null).map((x) => x.r);
    const marcas = new Set(tanda.map(versionDeMarca));
    const sacar = (ids: Set<string>) => guardarPendientesComidas(leerPendientesComidas().filter((p) => !ids.has(p.id)));
    try {
      const respuesta = aSubir.length > 0 ? await api.subir(espacio, aSubir) : null;
      for (const r of aSubir) if (r.datos !== undefined) subidos.set(`${r.tipo}|${r.id}`, JSON.stringify(r.datos));
      // Se sacan los que se subieron, salvo que hayan vuelto a cambiar mientras tanto.
      guardarPendientesComidas(leerPendientesComidas().filter((p) => !marcas.has(versionDeMarca(p))));
      if (respuesta?.rechazados?.length) {
        // Por el tope: lo nuevo queda en el telefono.
        sacar(new Set(respuesta.rechazados));
        mensaje = respuesta.mensaje;
      }
    } catch (error) {
      // Un registro que la API no acepta (gramos imposibles, tabla que no cierra) queda solo en el telefono
      // y no frena a los demas.
      if (error instanceof FallaCuenta && error.id && (error.motivo === "dato_invalido" || error.motivo === "bytes_por_gasto") && tanda.some((p) => p.id === error.id)) {
        sacar(new Set([error.id]));
        continue;
      }
      throw error;
    }
  }
  return mensaje;
}

/** Todos los registros del espacio personal (para "Borrar todo": lo que este telefono no conoce). */
async function traerTodo(espacio: string): Promise<RegistroApi[]> {
  const registros: RegistroApi[] = [];
  let desde = 0;
  for (let vueltas = 0; vueltas < 50; vueltas++) {
    const r = await api.traerCambios(espacio, desde, null);
    registros.push(...r.registros);
    desde = r.registros.reduce((m, x) => Math.max(m, x.version), desde);
    if (!r.hay_mas) break;
  }
  return registros;
}

let enCurso: Promise<unknown> = Promise.resolve();

/** Una vuelta completa. Nunca tira: devuelve que paso. Nunca hay dos a la vez. */
export function sincronizarComidas(ahora = Date.now()): Promise<ResultadoComidas> {
  const turno = enCurso.then(() => vuelta(ahora));
  enCurso = turno.catch(() => undefined);
  return turno;
}

async function vuelta(ahora: number): Promise<ResultadoComidas> {
  const c = leerCuenta();
  if (!c) return { estado: "sin_sesion" };
  // Antes de decidir que hacer con los gastos del telefono no se sube nada.
  if (c.subida_pendiente) return { estado: "ok" };
  const uid = c.uid;
  const espacio = c.espacio_personal;
  const cambioDeCuenta = () => uidConSesion() !== uid;
  try {
    let guardada = leerVersionComidas();
    // Otra cuenta en este telefono: lo pendiente era de la anterior.
    if (guardada && guardada.uid !== uid) {
      guardarPendientesComidas([]);
      guardada = null;
    }
    const primera = guardada === null;
    // La primera vez, todo lo del telefono se junta con lo de la cuenta.
    if (primera) marcarTodoLoLocal();
    if (hayQueBorrarTodoEnLaCuenta()) {
      const vivos = (await traerTodo(espacio)).filter((r) => TIPOS.has(r.tipo) && !r.borrado);
      marcarPendientesComidas(vivos.map((r) => ({ id: r.id, tipo: r.tipo as TipoComida, borrado: true })));
      pedirBorrarTodoEnLaCuenta(false);
    }
    let desde = guardada?.version ?? 0;
    let ultimaVez = guardada?.ultima_vez ?? null;
    let vuelve = false;
    /** Trae y aplica lo nuevo. false si la persona cambio de cuenta mientras tanto. */
    const bajar = async (): Promise<boolean> => {
      let reemplazar = false;
      for (let vueltas = 0; vueltas < 50; vueltas++) {
        const r = await api.traerCambios(espacio, desde, ultimaVez);
        if (cambioDeCuenta()) return false;
        ultimaVez = null;
        if (r.completo) reemplazar = true;
        const volver = aplicarRegistrosComidas(r.registros, reemplazar && vueltas === 0);
        marcarPendientesComidas(volver);
        vuelve ||= volver.length > 0;
        desde = r.registros.reduce((m, x) => Math.max(m, x.version), r.completo && vueltas === 0 ? 0 : desde);
        guardarVersionComidas({ uid, version: desde, ultima_vez: guardada?.ultima_vez ?? null });
        if (!r.hay_mas) break;
      }
      return true;
    };
    if (!(await bajar())) return { estado: "ok" };
    const habiaQueSubir = leerPendientesComidas().length > 0;
    const tope = await subirPendientes(espacio);
    // Lo que se subio tiene version nueva: se baja el eco para no volver a leerlo en la proxima vuelta.
    if (habiaQueSubir || vuelve) await bajar();
    guardarVersionComidas({ uid, version: desde, ultima_vez: ahora });
    window.dispatchEvent(new Event(EVENTO_COMIDAS_REMOTAS));
    return { estado: "ok", ...(tope ? { mensaje: tope } : {}) };
  } catch (error) {
    if (!(error instanceof FallaCuenta)) return { estado: "error", mensaje: "No se pudo sincronizar Mis comidas. Quedan en el teléfono." };
    if (error.estado === 0) return { estado: "sin_red" };
    if (error.estado === 401) return { estado: "sin_sesion" };
    if (error.estado === 429 || error.estado === 413) return { estado: "tope", mensaje: error.message };
    return { estado: "error", mensaje: error.message };
  }
}
