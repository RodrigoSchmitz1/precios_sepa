/*
  Mis gastos se guardan en el navegador, como Tu lista: sin cuentas y sin
  mandarlos al servidor (openspec mis-gastos-y-barra-nueva). Todos los accesos
  van envueltos: en modo incognito o con el almacenamiento lleno localStorage
  tira excepcion, y eso no puede romper la pagina.
*/
import type { Gasto, LineaGasto, TicketLeido } from "../types";
import { RUBROS_NO_SUPER, iconoRubroNoSuper, nombreRubroNoSuper, normalizarNombre } from "./rubrosNoSuper";

const CLAVE = "changuito.gastos.v1";
const CLAVE_AVISO = "changuito.gastos.aviso.v1";
/** Unos 3 KB por ticket: 500 son ~1,5 MB, lejos del limite de ~5 MB del navegador. */
export const MAXIMO_GASTOS = 500;
export const CATEGORIA_SIN_DETALLE = "Sin detalle";

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function esGasto(x: unknown): x is Gasto {
  const g = x as Gasto;
  return (
    typeof g?.id === "string" &&
    (g.origen === "foto" || g.origen === "mano" || g.origen === "online") &&
    typeof g.cadena === "string" &&
    typeof g.fecha === "string" &&
    FECHA.test(g.fecha) &&
    typeof g.total === "number" &&
    Array.isArray(g.lineas) &&
    Array.isArray(g.descuentos)
  );
}

export function leerGastos(): Gasto[] {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return [];
    const datos: unknown = JSON.parse(crudo);
    return Array.isArray(datos) ? datos.filter(esGasto) : [];
  } catch {
    return [];
  }
}

/** true si quedo guardado; false si el navegador no deja guardar. */
export function guardarGastos(gastos: Gasto[]): boolean {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(gastos));
    return true;
  } catch {
    return false;
  }
}

export function avisoAceptado(): boolean {
  try {
    return window.localStorage.getItem(CLAVE_AVISO) === "1";
  } catch {
    return false;
  }
}

export function aceptarAviso(): void {
  try {
    window.localStorage.setItem(CLAVE_AVISO, "1");
  } catch {
    /* sin almacenamiento, el aviso vuelve a aparecer la proxima vez */
  }
}

/** Borrar todos los gastos deja el aviso aceptado: ya lo leyo. */
export function borrarTodos(): boolean {
  try {
    window.localStorage.removeItem(CLAVE);
    return true;
  } catch {
    return false;
  }
}

/** Mismo ticket: misma cadena, mismo comprobante, misma fecha y mismo total.
 *  Sin numero de comprobante no se puede afirmar que es el mismo. */
export function buscarDuplicado(gastos: Gasto[], nuevo: Pick<Gasto, "cadena" | "comprobante" | "fecha" | "total">): Gasto | null {
  if (!nuevo.comprobante) return null;
  const cadena = nuevo.cadena.trim().toLowerCase();
  return (
    gastos.find(
      (g) =>
        g.comprobante === nuevo.comprobante &&
        g.fecha === nuevo.fecha &&
        Math.abs(g.total - nuevo.total) < 0.01 &&
        g.cadena.trim().toLowerCase() === cadena,
    ) ?? null
  );
}

/**
 * Un gasto de otro comercio ya cargado (openspec tickets-de-otros-comercios, D7):
 * por el comprobante si los dos lo tienen; si no, por comercio, fecha y total.
 */
export function yaCargado(
  gastos: Gasto[],
  nuevo: { nombre: string; comprobante: string | null; fecha: string; total: number },
): Gasto | null {
  const nombre = normalizarNombre(nuevo.nombre);
  return (
    gastos.find((g) => {
      if (!g.rubro) return false;
      if (nuevo.comprobante && g.comprobante) return g.comprobante === nuevo.comprobante;
      return g.fecha === nuevo.fecha && Math.abs(g.total - nuevo.total) < 0.01 && normalizarNombre(g.descripcion ?? "") === nombre;
    }) ?? null
  );
}

export function nuevoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Suma un gasto si no se paso el tope; devuelve la lista nueva o null si no entra. */
export function agregarGasto(gastos: Gasto[], gasto: Gasto): Gasto[] | null {
  if (gastos.length >= MAXIMO_GASTOS) return null;
  return [...gastos, gasto];
}

export function gastoDeTicket(
  ticket: TicketLeido,
  revisado: { cadena: string; fecha: string; total: number; lineas: LineaGasto[] },
  ahora = Date.now(),
): Gasto {
  return {
    id: nuevoId(),
    origen: "foto",
    cadena: revisado.cadena,
    cadenas_sepa: ticket.cadenas_sepa,
    sucursal: ticket.sucursal,
    fecha: revisado.fecha,
    comprobante: ticket.comprobante,
    total: revisado.total,
    lineas: revisado.lineas,
    descuentos: ticket.descuentos,
    creado: ahora,
  };
}

/*
  Gastos que no son del super (openspec gastos-compartidos): alquiler, servicios,
  salidas... Suman al total del mes y a "En que gastaste", pero los analisis de
  super (cadena mas barata, promos, tu inflacion, compra habitual, presupuesto)
  pasan por soloSuper. Las claves son propias y no chocan con los rubros de los
  productos del super (que tambien tienen, por ejemplo, "Mascotas").
*/
export { RUBROS_NO_SUPER, iconoRubroNoSuper, nombreRubroNoSuper };

/** Prefijo de las claves de estos rubros en el resumen por categoria. */
export const PREFIJO_NO_SUPER = "fuera:";

export function esDelSuper(g: Gasto): boolean {
  return !g.rubro;
}

/** El unico filtro de los analisis de super. */
export function soloSuper(gastos: Gasto[]): Gasto[] {
  return gastos.filter(esDelSuper);
}

/** El titulo de un gasto en la lista: el super, o el rubro (con su descripcion). */
export function tituloDelGasto(g: Gasto): string {
  if (esDelSuper(g)) return g.cadena;
  const nombre = nombreRubroNoSuper(g.rubro!);
  return g.descripcion ? `${nombre} · ${g.descripcion}` : nombre;
}

export function gastoNoSuper(rubro: string, fecha: string, total: number, descripcion: string | null, ahora = Date.now()): Gasto {
  return { ...gastoAMano("", fecha, total, ahora), rubro, descripcion: descripcion?.trim() || null };
}

/** El gasto de un ticket, nota o comprobante de otro comercio: rubro y total, sin lineas. */
export function gastoDeComercio(
  datos: { rubro: string; nombre: string; fecha: string; total: number; comprobante: string | null },
  ahora = Date.now(),
): Gasto {
  return {
    ...gastoNoSuper(datos.rubro, datos.fecha, datos.total, datos.nombre.trim().slice(0, 60), ahora),
    origen: "foto",
    comprobante: datos.comprobante,
  };
}

/*
  Editar un gasto anotado a mano (bug del 05-12: no se podia corregir el monto de
  un alquiler). Se editan los mismos campos que se anotan; el gasto conserva su
  id y cuando se creo, y "actualizado" cambia para que se suba en un hogar. Los
  de super con foto u online no pasan por aca: su total sale de las lineas del
  ticket. Uno de otro comercio con foto no tiene lineas y si se edita.
*/
export type CambiosAMano = {
  /** null: del super. */
  rubro: string | null;
  cadena: string;
  descripcion: string | null;
  fecha: string;
  total: number;
};

export function puedeEditarseAMano(g: Gasto): boolean {
  return g.origen === "mano" || (g.origen === "foto" && !!g.rubro && g.lineas.length === 0);
}

export function editarGastoAMano(original: Gasto, cambios: CambiosAMano, ahora = Date.now()): Gasto {
  if (!puedeEditarseAMano(original)) throw new Error("Este gasto tiene las lineas de un ticket: no se edita a mano");
  const esSuper = !cambios.rubro;
  const editado: Gasto = {
    ...original,
    // Pasado al super, un ticket de otro comercio queda como anotado a mano: no tiene productos.
    origen: esSuper ? "mano" : original.origen,
    rubro: esSuper ? null : cambios.rubro,
    cadena: esSuper ? cambios.cadena.trim() : "",
    descripcion: esSuper ? null : cambios.descripcion?.trim() || null,
    fecha: cambios.fecha,
    total: cambios.total,
    actualizado: ahora,
  };
  // Corregido a mano, el total deja de ser estimado (openspec terminar-la-compra).
  delete editado.estimado;
  // Las promos bancarias son del super: un gasto que deja de serlo no guarda ahorro del banco.
  if (!esSuper) delete editado.pago;
  return editado;
}

export function gastoAMano(cadena: string, fecha: string, total: number, ahora = Date.now()): Gasto {
  return {
    id: nuevoId(),
    origen: "mano",
    cadena,
    cadenas_sepa: [],
    sucursal: null,
    fecha,
    comprobante: null,
    total,
    lineas: [],
    descuentos: [],
    creado: ahora,
  };
}

/** Lo que falta (o sobra) entre las lineas menos los descuentos y el total impreso. */
export function diferenciaConTotal(lineas: LineaGasto[], descuentos: { importe: number }[], total: number): number {
  const suma = lineas.reduce((s, l) => s + l.importe, 0) - descuentos.reduce((s, d) => s + d.importe, 0);
  return Math.round((total - suma) * 100) / 100;
}

/** Hoy en Argentina como "AAAA-MM-DD", sin depender del huso del telefono. */
// Se arma una vez: hacerlo en cada llamada se notaba al dibujar listas.
const DIA_DE_ARGENTINA = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" });

export function hoyEnArgentina(ahora = new Date()): string {
  return DIA_DE_ARGENTINA.format(ahora);
}

/*
  Las reglas de la comparacion las define la API (api/tickets.py) y llegan con
  cada lectura: se guardan para usarlas al abrir un ticket guardado, sin copiar
  el numero aca. Un gasto de foto solo existe si este telefono ya leyo un
  ticket, asi que siempre hay un valor; si falta, no se compara.
*/
const CLAVE_CONSTANTES = "changuito.gastos.constantes.v1";

export function guardarConstantes(constantes: { cobertura_minima_comparacion: number }): void {
  try {
    window.localStorage.setItem(CLAVE_CONSTANTES, JSON.stringify(constantes));
  } catch {
    /* sin almacenamiento tampoco hay gastos guardados que comparar */
  }
}

export function leerCoberturaMinima(): number | null {
  try {
    const valor = JSON.parse(window.localStorage.getItem(CLAVE_CONSTANTES) ?? "null")?.cobertura_minima_comparacion;
    return typeof valor === "number" ? valor : null;
  } catch {
    return null;
  }
}
