/*
  La tarjeta de credito (openspec tarjeta-de-credito): tarjetas con su dia de
  cierre, consumos anotados a mano y lo que se paga cada mes.

  Todo queda en el telefono (changuito.tarjeta.v1); no viaja a la cuenta. Un
  consumo en cuotas se anota una sola vez: las cuotas salen de `primera_cuota`
  y `cuotas`. Los meses son "AAAA-MM" y se cuentan con enteros (año x 12 + mes),
  sin Date, para no correrse por la zona horaria.
*/

export type TarjetaCredito = {
  id: string;
  nombre: string;
  cierre: number;
  /** Dia de vencimiento, opcional: solo lo usa la agenda de Tu mes; las cuotas salen del cierre. */
  vence?: number;
  /** El banco o billetera de las promos cargadas, opcional: solo para mostrar su promo del super. No viaja. */
  entidad?: string;
};

export type Moneda = "ARS" | "USD";

export type ConsumoTarjeta = {
  id: string;
  /** id de la tarjeta. */
  tarjeta: string;
  /** Fecha de compra, "AAAA-MM-DD". */
  fecha: string;
  comercio: string;
  moneda: Moneda;
  total: number;
  cuotas: number;
  /** "AAAA-MM": mes en que se paga la cuota 1. Se calcula con el cierre y se puede corregir. */
  primera_cuota: string;
  /** El gasto de Mis gastos que salio de este consumo, si se sumo. */
  gasto_id?: string;
  creado: number;
  actualizado: number;
};

export type DatosTarjeta = {
  tarjetas: TarjetaCredito[];
  consumos: ConsumoTarjeta[];
  /** La ultima tarjeta usada al anotar, para no elegirla cada vez. */
  ultima_tarjeta?: string;
};

export const CLAVE_TARJETA = "changuito.tarjeta.v1";
export const MAXIMO_CONSUMOS = 2000;
export const MAXIMO_CUOTAS = 24;
export const CIERRE_POR_DEFECTO = 25;
export const LARGO_NOMBRE_TARJETA = 30;
export const LARGO_COMERCIO = 60;

const VACIO: DatosTarjeta = { tarjetas: [], consumos: [] };
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

// ---------------------------------------------------------------------------
// Meses como enteros
// ---------------------------------------------------------------------------
export function numeroDeMes(mes: string): number {
  return Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1;
}

export function mesDeNumero(n: number): string {
  const anio = Math.floor(n / 12);
  return `${anio}-${String((n % 12) + 1).padStart(2, "0")}`;
}

export function sumarMeses(mes: string, cuantos: number): string {
  return mesDeNumero(numeroDeMes(mes) + cuantos);
}

export function diasDelMes(anio: number, mes: number): number {
  if (mes === 2) return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(mes) ? 30 : 31;
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "2027-01" → "enero 2027"; sin el año si es el del mes de referencia. */
export function nombreDelMes(mes: string, anioActual?: number): string {
  const anio = Number(mes.slice(0, 4));
  const nombre = MESES[Number(mes.slice(5, 7)) - 1];
  return anioActual === anio ? nombre : `${nombre} ${anio}`;
}

// ---------------------------------------------------------------------------
// Cuotas
// ---------------------------------------------------------------------------
/**
 * Mes de la primera cuota: una compra hasta el dia de cierre (inclusive) entra
 * en el resumen de ese mes, una posterior en el del mes siguiente; la cuota 1
 * se paga el mes siguiente al del resumen. Un cierre 31 en un mes de 30 dias
 * cuenta el ultimo dia del mes.
 */
export function primeraCuotaSegunCierre(fecha: string, cierre: number): string {
  const anio = Number(fecha.slice(0, 4));
  const mes = Number(fecha.slice(5, 7));
  const dia = Number(fecha.slice(8, 10));
  const cierreDelMes = Math.min(cierre, diasDelMes(anio, mes));
  const resumen = sumarMeses(fecha.slice(0, 7), dia <= cierreDelMes ? 0 : 1);
  return sumarMeses(resumen, 1);
}

/** Cada cuota en centavos exactos; lo que sobra del redondeo va en la primera. */
export function montosDeCuotas(total: number, cuotas: number): number[] {
  const centavos = Math.round(total * 100);
  const base = Math.floor(centavos / cuotas);
  const resto = centavos - base * cuotas;
  return Array.from({ length: cuotas }, (_, i) => (i === 0 ? base + resto : base) / 100);
}

/** Que cuota (desde 1) se paga en ese mes, o null. */
export function cuotaDelMes(c: Pick<ConsumoTarjeta, "primera_cuota" | "cuotas">, mes: string): number | null {
  const k = numeroDeMes(mes) - numeroDeMes(c.primera_cuota) + 1;
  return k >= 1 && k <= c.cuotas ? k : null;
}

/** El mes de la ultima cuota. */
export function ultimaCuota(c: Pick<ConsumoTarjeta, "primera_cuota" | "cuotas">): string {
  return sumarMeses(c.primera_cuota, c.cuotas - 1);
}

// ---------------------------------------------------------------------------
// Lo que viene
// ---------------------------------------------------------------------------
export type CuotaDelMes = { consumo: ConsumoTarjeta; numero: number; monto: number };
export type TotalTarjeta = { tarjeta: TarjetaCredito; pesos: number; dolares: number };
export type MesAPagar = {
  mes: string;
  pesos: number;
  dolares: number;
  porTarjeta: TotalTarjeta[];
  cuotas: CuotaDelMes[];
  /** Los consumos que pagan su ultima cuota ese mes. */
  terminan: ConsumoTarjeta[];
};

const redondear = (n: number) => Math.round(n * 100) / 100;

/** Los meses desde el actual (hasta `meses`) que tienen alguna cuota. */
export function proximosPagos(consumos: ConsumoTarjeta[], tarjetas: TarjetaCredito[], mesActual: string, meses = 12): MesAPagar[] {
  const porId = new Map(tarjetas.map((t) => [t.id, t]));
  const desde = numeroDeMes(mesActual);
  const resultado: MesAPagar[] = [];
  for (let n = desde; n < desde + meses; n++) {
    const mes = mesDeNumero(n);
    const cuotas: CuotaDelMes[] = [];
    for (const c of consumos) {
      if (!porId.has(c.tarjeta)) continue;
      const numero = cuotaDelMes(c, mes);
      if (numero !== null) cuotas.push({ consumo: c, numero, monto: montosDeCuotas(c.total, c.cuotas)[numero - 1] });
    }
    if (cuotas.length === 0) continue;
    cuotas.sort((a, b) => b.monto - a.monto || a.consumo.comercio.localeCompare(b.consumo.comercio, "es"));
    const totales = new Map<string, TotalTarjeta>();
    let pesos = 0;
    let dolares = 0;
    for (const q of cuotas) {
      const t = totales.get(q.consumo.tarjeta) ?? { tarjeta: porId.get(q.consumo.tarjeta)!, pesos: 0, dolares: 0 };
      if (q.consumo.moneda === "USD") {
        t.dolares = redondear(t.dolares + q.monto);
        dolares += q.monto;
      } else {
        t.pesos = redondear(t.pesos + q.monto);
        pesos += q.monto;
      }
      totales.set(q.consumo.tarjeta, t);
    }
    resultado.push({
      mes,
      pesos: redondear(pesos),
      dolares: redondear(dolares),
      porTarjeta: tarjetas.map((t) => totales.get(t.id)).filter((t): t is TotalTarjeta => !!t),
      cuotas,
      terminan: cuotas.filter((q) => q.numero === q.consumo.cuotas && q.consumo.cuotas > 1).map((q) => q.consumo),
    });
  }
  return resultado;
}

// ---------------------------------------------------------------------------
// Repetidos
// ---------------------------------------------------------------------------
/** Un consumo con la misma tarjeta, fecha, moneda y monto (sin contar el que se esta editando). */
export function buscarRepetido(
  consumos: ConsumoTarjeta[],
  nuevo: Pick<ConsumoTarjeta, "tarjeta" | "fecha" | "total" | "moneda">,
  editando?: string,
): ConsumoTarjeta | null {
  return (
    consumos.find(
      (c) => c.id !== editando && c.tarjeta === nuevo.tarjeta && c.fecha === nuevo.fecha && c.moneda === nuevo.moneda && Math.abs(c.total - nuevo.total) < 0.005,
    ) ?? null
  );
}

// ---------------------------------------------------------------------------
// Guardado
// ---------------------------------------------------------------------------
const esDia = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 31;

/** Un vencimiento que no es un dia, o un banco que no es texto, se descartan sin perder la tarjeta. */
function conOpcionalesValidos({ vence, entidad, ...t }: TarjetaCredito): TarjetaCredito {
  return { ...t, ...(esDia(vence) ? { vence } : {}), ...(typeof entidad === "string" && entidad ? { entidad } : {}) };
}

function tarjetaValida(t: unknown): t is TarjetaCredito {
  const x = t as TarjetaCredito;
  return !!x && typeof x.id === "string" && typeof x.nombre === "string" && Number.isInteger(x.cierre) && x.cierre >= 1 && x.cierre <= 31;
}

function consumoValido(c: unknown): c is ConsumoTarjeta {
  const x = c as ConsumoTarjeta;
  return (
    !!x &&
    typeof x.id === "string" &&
    typeof x.tarjeta === "string" &&
    typeof x.fecha === "string" &&
    FECHA.test(x.fecha) &&
    typeof x.comercio === "string" &&
    (x.moneda === "ARS" || x.moneda === "USD") &&
    typeof x.total === "number" &&
    Number.isFinite(x.total) &&
    x.total > 0 &&
    Number.isInteger(x.cuotas) &&
    x.cuotas >= 1 &&
    x.cuotas <= MAXIMO_CUOTAS &&
    typeof x.primera_cuota === "string" &&
    MES.test(x.primera_cuota)
  );
}

/** Lo guardado, descartando lo que no tenga forma (un dato roto no tira la pantalla). */
export function leerTarjeta(): DatosTarjeta {
  try {
    const crudo = window.localStorage.getItem(CLAVE_TARJETA);
    if (!crudo) return VACIO;
    const d = JSON.parse(crudo) as Partial<DatosTarjeta>;
    const tarjetas = Array.isArray(d.tarjetas) ? d.tarjetas.filter(tarjetaValida).map(conOpcionalesValidos) : [];
    const ids = new Set(tarjetas.map((t) => t.id));
    const consumos = Array.isArray(d.consumos) ? d.consumos.filter(consumoValido).filter((c) => ids.has(c.tarjeta)) : [];
    const ultima = typeof d.ultima_tarjeta === "string" && ids.has(d.ultima_tarjeta) ? d.ultima_tarjeta : undefined;
    return { tarjetas, consumos, ...(ultima ? { ultima_tarjeta: ultima } : {}) };
  } catch {
    return VACIO;
  }
}

export function guardarTarjeta(d: DatosTarjeta): boolean {
  try {
    if (d.tarjetas.length === 0 && d.consumos.length === 0) window.localStorage.removeItem(CLAVE_TARJETA);
    else window.localStorage.setItem(CLAVE_TARJETA, JSON.stringify(d));
    return true;
  } catch {
    return false;
  }
}
