/*
  Lo que se lee de un gasto especial (openspec cuentas-compartidas-con-estilo-
  nuevo, decisiones 7 a 9): la respuesta de arriba, las columnas, los pagos y el
  mensaje para el grupo. Todo sale del mismo saldo, asi no se pueden contradecir.
*/
import { saldoDelEspecial, type Especial } from "./especial";
import { formatearNumero, formatearPesos } from "./formato";
import type { PagoSugerido, Saldo } from "./saldoHogar";

/** El color de cada persona, por su orden en la lista (los mismos del hogar). */
export const TONOS_DE_PERSONA = ["violeta", "rosa", "turquesa", "amarillo", "celeste", "coral"] as const;
export type Tono = (typeof TONOS_DE_PERSONA)[number];
export const tonoDe = (orden: number): Tono => TONOS_DE_PERSONA[Math.max(0, orden) % TONOS_DE_PERSONA.length];

export const COLUMNAS_A_LA_VISTA = 5;

type DelViaje = Pick<Especial, "nombre" | "participantes" | "gastos" | "pagos">;

/** monto null: la respuesta es solo la frase. */
export type Respuesta = { frase: string; monto: number | null };

export type Columna = {
  id: string;
  /** "Vos" para la persona del telefono. */
  nombre: string;
  tono: Tono;
  neto: number;
  /** De 0 a 1, en la misma escala para todas. */
  escala: number;
  /** Hacia arriba: puso de mas. En cero, del lado del que venia. */
  arriba: boolean;
  /** Lo que se escribe en la columna, sin "$"; vacio si esta a mano. */
  cifra: string;
  /** La frase que lee un lector de pantalla. */
  lectura: string;
};

export type Columnas = {
  columnas: Columna[];
  faltan: number;
  /** Donde va la linea: la parte de la altura que queda para arriba, de 0 a 1. */
  cero: number;
};

export type PagoEnPantalla = PagoSugerido & {
  /** El que paga o el que cobra es la persona del telefono. */
  mio: boolean;
  texto: string;
  boton: string;
  /** El nombre del boton para quien no ve a que renglon pertenece. */
  lectura: string;
  /** Lo que se avisa al marcarlo. */
  aviso: string;
};

export type ViajeEnPantalla = {
  saldo: Saldo;
  total: number;
  /** Hay una sola persona: falta que entren los demas. */
  solo: boolean;
  respuesta: Respuesta;
  /** null sin gastos o con una sola persona. */
  columnas: Columnas | null;
  pagos: PagoEnPantalla[];
};

/** "125.900"; desde un millon, "1,23 M". */
export function cifraDeColumna(valor: number): string {
  const v = Math.abs(valor);
  if (Math.round(v) >= 1e6) return `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(v / 1e6)} M`;
  return formatearNumero(Math.round(v));
}

function respuestaDe(e: DelViaje, saldo: Saldo, yo: string | null): Respuesta {
  const hay = e.gastos.length > 0 || e.pagos.length > 0;
  if (!hay) return { frase: "Todavía no hay gastos", monto: null };
  if (e.participantes.length < 2) return { frase: "Falta que entren los demás", monto: null };
  const neto = saldo.miembros.find((m) => m.uid === yo)?.neto;
  if (neto === undefined) return { frase: saldo.aMano ? "Están todos a mano" : "Todavía falta quedar a mano", monto: null };
  if (neto > 0) return { frase: "Te deben", monto: neto };
  if (neto < 0) {
    const mios = saldo.pagos.filter((p) => p.de === yo);
    const a = mios.length === 1 ? e.participantes.find((p) => p.id === mios[0].a)?.nombre : undefined;
    return { frase: a ? `Le debés a ${a}` : "Debés", monto: -neto };
  }
  return { frase: saldo.aMano ? "Están todos a mano" : "Vos ya estás a mano", monto: null };
}

function columnasDe(e: DelViaje, saldo: Saldo, yo: string | null): Columnas | null {
  if (e.gastos.length === 0 || e.participantes.length < 2) return null;
  /*
    La escala, el orden y cuales entran salen de las cuentas sin los pagos: asi
    al anotar uno las columnas vuelven a la linea, sin cambiar de lugar.
  */
  const sinPagos = new Map(saldoDelEspecial({ ...e, pagos: [] }).miembros.map((m) => [m.uid, m.neto]));
  const neto = new Map(saldo.miembros.map((m) => [m.uid, m.neto]));
  const personas = e.participantes.map((p, orden) => ({ ...p, orden, antes: sinPagos.get(p.id) ?? 0, neto: neto.get(p.id) ?? 0 }));
  const todos = personas.flatMap((p) => [p.antes, p.neto]);
  const maximo = Math.max(...todos.map(Math.abs), 0.01);
  const mayor = Math.max(...todos, 0);
  const menor = -Math.min(...todos, 0);
  const cero = mayor + menor > 0 ? Math.min(0.76, Math.max(0.3, mayor / (mayor + menor))) : 0.5;
  const diferencia = (p: (typeof personas)[number]) => Math.max(Math.abs(p.antes), Math.abs(p.neto));
  const entran = [...personas]
    .sort((a, b) => Number(b.id === yo) - Number(a.id === yo) || diferencia(b) - diferencia(a) || a.orden - b.orden)
    .slice(0, COLUMNAS_A_LA_VISTA)
    .sort((a, b) => b.antes - a.antes || a.orden - b.orden);
  return {
    faltan: personas.length - entran.length,
    cero,
    columnas: entran.map((p) => {
      const mia = p.id === yo;
      const nombre = mia ? "Vos" : p.nombre;
      const monto = formatearPesos(Math.abs(p.neto));
      const estado = p.neto > 0 ? `${mia ? "pusiste" : "puso"} de más ${monto}` : p.neto < 0 ? `${mia ? "te" : "le"} falta poner ${monto}` : "a mano";
      return {
        id: p.id,
        nombre,
        tono: tonoDe(p.orden),
        neto: p.neto,
        escala: Math.abs(p.neto) / maximo,
        arriba: p.neto > 0 || (p.neto === 0 && p.antes > 0),
        cifra: p.neto === 0 ? "" : cifraDeColumna(p.neto),
        lectura: `${nombre}: ${estado}`,
      };
    }),
  };
}

function pagosDe(e: DelViaje, saldo: Saldo, yo: string | null): PagoEnPantalla[] {
  const nombre = new Map(e.participantes.map((p) => [p.id, p.nombre]));
  const de = (id: string) => nombre.get(id) ?? "?";
  return saldo.pagos
    .map((p) => {
      const monto = formatearPesos(p.monto);
      if (p.de === yo) return { ...p, mio: true, texto: `Le pagás a ${de(p.a)}`, boton: "Ya pagué", lectura: `Ya pagué a ${de(p.a)}`, aviso: `Le pagaste ${monto} a ${de(p.a)}` };
      const mio = p.a === yo;
      return {
        ...p,
        mio,
        texto: mio ? `${de(p.de)} te paga` : `${de(p.de)} le paga a ${de(p.a)}`,
        boton: "Ya pagó",
        lectura: `${de(p.de)} ya pagó`,
        aviso: mio ? `${de(p.de)} te pagó ${monto}` : `${de(p.de)} le pagó ${monto} a ${de(p.a)}`,
      };
    })
    .sort((a, b) => Number(b.de === yo) - Number(a.de === yo) || Number(b.mio) - Number(a.mio));
}

export function viajeEnPantalla(e: DelViaje, yo: string | null): ViajeEnPantalla {
  const saldo = saldoDelEspecial(e);
  return {
    saldo,
    total: e.gastos.reduce((s, g) => s + Math.round(g.monto * 100), 0) / 100,
    solo: e.participantes.length < 2,
    respuesta: respuestaDe(e, saldo, yo),
    columnas: columnasDe(e, saldo, yo),
    pagos: pagosDe(e, saldo, yo),
  };
}

/** El mensaje para el grupo, sin el link: va aparte al compartir. */
export function textoDeLasCuentas(e: DelViaje): string {
  const nombre = new Map(e.participantes.map((p) => [p.id, p.nombre]));
  const lineas = saldoDelEspecial(e).pagos.map((p) => `${nombre.get(p.de)} le paga ${formatearPesos(p.monto)} a ${nombre.get(p.a)}`);
  return `${e.nombre}: ${lineas.join("\n")}`;
}

/** Los gastos repartidos entre todos los que estan hoy: por ellos se le pregunta a quien se suma. */
export function gastosEntreTodos(e: Pick<Especial, "participantes" | "gastos" | "cerrado">) {
  if (e.cerrado) return { cuantos: 0, leTocaria: 0 };
  const deTodos = e.gastos.filter((g) => e.participantes.every((p) => g.entre.includes(p.id)));
  const leTocaria = deTodos.reduce((s, g) => s + g.monto / (g.entre.length + 1), 0);
  return { cuantos: deTodos.length, leTocaria: Math.round(leTocaria * 100) / 100 };
}
