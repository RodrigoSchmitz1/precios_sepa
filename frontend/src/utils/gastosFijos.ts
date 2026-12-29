/*
  Gastos fijos de cada mes (openspec carga-rapida-en-gastos, D4).

  Un fijo es una plantilla: rubro, detalle, monto y dia. Cada mes, cuando llega
  el dia, Mis gastos anota un gasto con el id `fijo-<id>-AAAA-MM`. Ese id es el
  mismo en todos los telefonos del hogar, asi que dos telefonos que lo anotan
  quedan con un solo gasto. Un mes borrado va a `saltear` y no vuelve.

  Fechas como texto "AAAA-MM" y "AAAA-MM-DD": nunca new Date("AAAA-MM-DD").
*/
import type { Gasto, GastoFijo } from "../types";
import { gastoNoSuper, nuevoId } from "./gastos";

const CLAVE = "changuito.gastos.fijos.v1";
export const MAXIMO_FIJOS = 30;
/** Al volver despues de mucho, se anotan como mucho los ultimos 12 meses. */
export const MESES_HACIA_ATRAS = 12;
/** `saltear` guarda solo lo que todavia puede generarse (12 meses) y uno mas. */
const MESES_SALTEAR = 13;

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

function esFijo(x: unknown): x is GastoFijo {
  const f = x as GastoFijo;
  return (
    typeof f?.id === "string" &&
    f.id !== "" &&
    typeof f.rubro === "string" &&
    f.rubro !== "" &&
    typeof f.monto === "number" &&
    f.monto > 0 &&
    Number.isInteger(f.dia) &&
    f.dia >= 1 &&
    f.dia <= 31 &&
    typeof f.desde === "string" &&
    MES.test(f.desde) &&
    Array.isArray(f.saltear)
  );
}

/** Valida una lista que llega (del telefono o del hogar). */
export function fijosValidos(datos: unknown): GastoFijo[] {
  if (!Array.isArray(datos)) return [];
  return datos.filter(esFijo).map((f) => ({ ...f, descripcion: f.descripcion ?? null, saltear: f.saltear.filter((m) => typeof m === "string" && MES.test(m)) }));
}

export function leerFijos(): GastoFijo[] {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    return crudo ? fijosValidos(JSON.parse(crudo)) : [];
  } catch {
    return [];
  }
}

/** true si quedo guardado. */
export function guardarFijos(fijos: GastoFijo[]): boolean {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(fijos));
    return true;
  } catch {
    return false;
  }
}

export function borrarFijos(): void {
  try {
    window.localStorage.removeItem(CLAVE);
  } catch {
    /* sin almacenamiento no habia nada guardado */
  }
}

// ---------------------------------------------------------------------------
// Meses como texto
// ---------------------------------------------------------------------------
export function mesDeFecha(fecha: string): string {
  return fecha.slice(0, 7);
}

function partes(mes: string): [number, number] {
  return [Number(mes.slice(0, 4)), Number(mes.slice(5, 7))];
}

export function sumarMeses(mes: string, n: number): string {
  const [a, m] = partes(mes);
  const total = a * 12 + (m - 1) + n;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, "0")}`;
}

export function diasDelMes(mes: string): number {
  const [a, m] = partes(mes);
  if (m === 2) return (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

/** El dia del fijo en ese mes; en un mes mas corto, el ultimo dia. */
export function fechaDelMes(mes: string, dia: number): string {
  return `${mes}-${String(Math.min(dia, diasDelMes(mes))).padStart(2, "0")}`;
}

/** La fecha si es "AAAA-MM-DD" de verdad y no es futura; si no, null. */
export function fechaValida(fecha: string, hoy: string): string | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(fecha) || fecha > hoy) return null;
  const dia = Number(fecha.slice(8, 10));
  return dia >= 1 && dia <= diasDelMes(fecha.slice(0, 7)) ? fecha : null;
}

export function idDelGastoFijo(idFijo: string, mes: string): string {
  return `fijo-${idFijo}-${mes}`;
}

// ---------------------------------------------------------------------------
// Generar
// ---------------------------------------------------------------------------
function gastoDelFijo(f: GastoFijo, mes: string, ahora: number): Gasto {
  const base = gastoNoSuper(f.rubro, fechaDelMes(mes, f.dia), f.monto, f.descripcion, ahora);
  const gasto: Gasto = { ...base, id: idDelGastoFijo(f.id, mes), fijo: f.id, actualizado: ahora };
  if (f.pago_de) gasto.pago_de = f.pago_de;
  if (f.reparto) gasto.reparto = f.reparto;
  return gasto;
}

/** Los gastos de los fijos que ya tendrian que estar y no estan. hoy: "AAAA-MM-DD". */
export function fijosQueFaltan(fijos: GastoFijo[], gastos: Gasto[], hoy: string, ahora = Date.now()): Gasto[] {
  const ids = new Set(gastos.map((g) => g.id));
  const mesHoy = mesDeFecha(hoy);
  const primero = sumarMeses(mesHoy, -(MESES_HACIA_ATRAS - 1));
  const faltan: Gasto[] = [];
  for (const f of fijos) {
    const saltear = new Set(f.saltear);
    for (let mes = f.desde > primero ? f.desde : primero; mes <= mesHoy; mes = sumarMeses(mes, 1)) {
      if (fechaDelMes(mes, f.dia) > hoy || saltear.has(mes) || ids.has(idDelGastoFijo(f.id, mes))) continue;
      faltan.push(gastoDelFijo(f, mes, ahora));
    }
  }
  return faltan;
}

/** Al borrar el gasto de un mes, el fijo lo saltea (y recorta lo viejo). */
export function saltearMes(f: GastoFijo, mes: string, ahora = Date.now()): GastoFijo {
  const saltear = [...new Set([...f.saltear, mes])].sort().slice(-MESES_SALTEAR);
  return { ...f, saltear, actualizado: ahora };
}

/** Un fijo nuevo desde el gasto que se esta guardando, y el gasto con su id de ese mes. */
export function fijoDesdeGasto(g: Gasto, ahora = Date.now()): { fijo: GastoFijo; gasto: Gasto } {
  if (!g.rubro) throw new Error("Los fijos no son del super");
  const id = nuevoId();
  const mes = mesDeFecha(g.fecha);
  const fijo: GastoFijo = {
    id,
    rubro: g.rubro,
    descripcion: g.descripcion ?? null,
    monto: g.total,
    dia: Number(g.fecha.slice(8, 10)),
    desde: mes,
    saltear: [],
    actualizado: ahora,
  };
  if (g.pago_de) fijo.pago_de = g.pago_de;
  if (g.reparto) fijo.reparto = g.reparto;
  return { fijo, gasto: { ...g, id: idDelGastoFijo(id, mes), fijo: id } };
}

/** Los fijos despues de borrar estos gastos: cada mes borrado de un fijo queda salteado. null si no cambia nada. */
export function saltearBorrados(fijos: GastoFijo[], borrados: Gasto[], ahora = Date.now()): GastoFijo[] | null {
  let cambio = false;
  const nuevos = fijos.map((f) => {
    const meses = borrados.filter((g) => g.fijo === f.id).map((g) => mesDeFecha(g.fecha));
    if (meses.length === 0) return f;
    cambio = true;
    return meses.reduce((acc, mes) => saltearMes(acc, mes, ahora), f);
  });
  return cambio ? nuevos : null;
}
