/*
  "Lo que compraste" (openspec del-ticket-al-plato): los productos de tus tickets
  de los ultimos dias, listos para anotar. Todo se arma en el telefono con los
  gastos guardados; de la API solo salen la tabla y el tamaño del envase.
*/
import type { Gasto, InfoDeProducto, TablaNutricional } from "../types";
import { codigosAProbar } from "./codigoDeBarras";
import { separarTabla } from "./comidas";
import { correrDia, nuevoId, type Anotacion, type Dias, type ProductoPropio } from "./comidasGuardadas";
import { formatearNumero } from "./formato";
import { esDelSuper } from "./gastos";

export const DIAS_DE_COMPRAS = 14;
export const FRACCIONES = [
  { valor: 0.25, etiqueta: "¼" },
  { valor: 0.5, etiqueta: "½" },
  { valor: 0.75, etiqueta: "¾" },
  { valor: 1, etiqueta: "Entero" },
] as const;

/** Menos de esto de un envase es el redondeo de los gramos, no algo que quede. */
const RESTO_DESPRECIABLE = 0.02;
const CLAVE_YA_NO_TENGO = "changuito.ya-no-tengo.v1";

export type ProductoComprado = {
  /** gasto + posicion del renglon. */
  clave: string;
  gasto: string;
  renglon: number;
  id_producto: string;
  nombre: string;
  cadena: string;
  /** "AAAA-MM-DD" del ticket. */
  fecha: string;
  /** Gramos o mililitros de un envase. */
  tamano: number;
  unidad: "g" | "ml";
  /** Envases comprados y los que quedan sin anotar. */
  envases: number;
  quedan: number;
  /** Lo pagado por un envase, o null si el renglon no tiene importe. */
  precioEnvase: number | null;
  /** null: no la tenemos; se carga desde el envase. */
  tabla: TablaNutricional | null;
  /** La tabla la cargo la persona desde el envase. */
  propio?: ProductoPropio;
};

const desdeCuando = (hoy: string) => correrDia(hoy, -(DIAS_DE_COMPRAS - 1));

function ticketsRecientes(gastos: Gasto[], hoy: string): Gasto[] {
  const desde = desdeCuando(hoy);
  return gastos.filter((g) => esDelSuper(g) && g.fecha >= desde && g.fecha <= hoy);
}

/** Los renglones que pueden aparecer: vinculados a SEPA y por envases enteros. */
const sirve = (l: Gasto["lineas"][number]) => !!l.id_producto && l.vinculo !== "ninguno" && Number.isInteger(l.cantidad) && l.cantidad >= 1;

export function idsComprados(gastos: Gasto[], hoy: string): string[] {
  return [...new Set(ticketsRecientes(gastos, hoy).flatMap((g) => g.lineas.filter(sirve).map((l) => l.id_producto!)))];
}

type Entrada = {
  gastos: Gasto[];
  /** La cache de nutricion por id_producto (null: la API no lo conoce o no se come). */
  productos: Record<string, InfoDeProducto | null>;
  dias: Dias;
  yaNoTengo: Record<string, string>;
  propios?: ProductoPropio[];
  hoy: string;
};

/** Del ticket mas nuevo al mas viejo, sin lo terminado ni lo que ya no tenes. */
export function loQueCompraste({ gastos, productos, dias, yaNoTengo, propios = [], hoy }: Entrada): ProductoComprado[] {
  const comido: Record<string, number> = {};
  for (const a of Object.values(dias).flat()) {
    if (!a.del_ticket) continue;
    const clave = `${a.del_ticket.gasto}#${a.del_ticket.renglon}`;
    comido[clave] = (comido[clave] ?? 0) + a.gramos;
  }
  return ticketsRecientes(gastos, hoy)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado)
    .flatMap((gasto) =>
      gasto.lineas.flatMap((linea, renglon): ProductoComprado[] => {
        if (!sirve(linea)) return [];
        const clave = `${gasto.id}#${renglon}`;
        const info = productos[linea.id_producto!];
        if (!info?.tamano || yaNoTengo[clave]) return [];
        const quedan = linea.cantidad - (comido[clave] ?? 0) / info.tamano;
        if (quedan <= RESTO_DESPRECIABLE) return [];
        const formas = codigosAProbar(linea.id_producto!);
        const propio = info.tabla ? undefined : propios.find((p) => p.codigo && formas.includes(p.codigo));
        return [
          {
            clave,
            gasto: gasto.id,
            renglon,
            id_producto: linea.id_producto!,
            nombre: info.nombre,
            cadena: gasto.cadena,
            fecha: gasto.fecha,
            tamano: info.tamano,
            unidad: info.unidad_normalizada === "cc" ? "ml" : "g",
            envases: linea.cantidad,
            quedan,
            precioEnvase: linea.importe > 0 ? linea.importe / linea.cantidad : null,
            tabla: info.tabla ?? propio?.tabla ?? null,
            ...(propio ? { propio } : {}),
          },
        ];
      }),
    );
}

/** La anotacion de `gramos` (o mililitros) de ese producto, con el precio de su ticket. */
export function anotacionDelTicket(p: ProductoComprado, gramos: number, fraccion?: number): Anotacion | null {
  if (!p.tabla) return null;
  const { por100 } = separarTabla(p.tabla);
  const etiqueta = FRACCIONES.find((f) => f.valor === fraccion);
  const envase = `envase de ${textoDelTamano(p.tamano, p.unidad)}`;
  const parte = etiqueta ? (etiqueta.valor === 1 ? `El ${envase} entero` : `${etiqueta.etiqueta} del ${envase}`) : null;
  const enMililitros = p.unidad === "ml" ? `${formatearNumero(gramos)} ml` : null;
  const porcion = [parte, enMililitros].filter(Boolean).join(", ");
  return {
    id: nuevoId(),
    // Con los topes que acepta la cuenta (api/espacio.py): 120 el nombre, 60 el super.
    nombre: p.nombre.slice(0, 120),
    origen: p.propio ? "propio" : "sepa",
    ...(p.propio?.codigo ? { codigo: p.propio.codigo } : {}),
    producto: p.id_producto,
    desde: "ticket",
    del_ticket: { gasto: p.gasto, renglon: p.renglon },
    ...(porcion ? { porcion } : {}),
    ...(p.precioEnvase ? { costo: { precio_kg: (p.precioEnvase / p.tamano) * 1000, fuente: "ticket" as const, ...(p.cadena ? { cadena: p.cadena.slice(0, 60) } : {}), fecha: p.fecha } } : {}),
    gramos,
    por100,
  };
}

/** "500 g", "1,5 L", "900 ml". */
export function textoDelTamano(tamano: number, unidad: "g" | "ml"): string {
  if (tamano >= 1000) return `${formatearNumero(tamano / 1000)} ${unidad === "g" ? "kg" : "L"}`;
  return `${formatearNumero(tamano)} ${unidad}`;
}

/** "te queda la mitad", redondeado a cuartos. null si esta todo sin tocar. */
export function textoDeLoQueQueda(quedan: number, envases: number): string | null {
  if (quedan >= envases - RESTO_DESPRECIABLE) return envases > 1 ? `compraste ${envases}` : null;
  const cuartos = Math.max(1, Math.round(quedan * 4));
  const enteros = Math.floor(cuartos / 4);
  const resto = ["", "¼", "½", "¾"][cuartos % 4];
  if (!enteros) return cuartos === 1 ? "te queda ¼" : cuartos === 2 ? "te queda la mitad" : "te quedan ¾";
  return enteros === 1 && !resto ? "te queda 1 entero" : `te quedan ${enteros}${resto}`;
}

/** "Ya no tengo": clave del renglon -> fecha del ticket. Queda solo en el telefono. */
export function leerYaNoTengo(): Record<string, string> {
  try {
    const datos: unknown = JSON.parse(window.localStorage.getItem(CLAVE_YA_NO_TENGO) ?? "{}");
    return datos && typeof datos === "object" && !Array.isArray(datos) ? (datos as Record<string, string>) : {};
  } catch {
    return {};
  }
}

/** Suma uno y descarta los de tickets que ya no entran en la lista. */
export function sacarDeLoQueTengo(p: ProductoComprado, antes: Record<string, string>, hoy: string): Record<string, string> {
  const desde = desdeCuando(hoy);
  const nuevos = Object.fromEntries(Object.entries({ ...antes, [p.clave]: p.fecha }).filter(([, fecha]) => fecha >= desde));
  try {
    window.localStorage.setItem(CLAVE_YA_NO_TENGO, JSON.stringify(nuevos));
  } catch {
    /* sin almacenamiento, vale mientras dure la visita */
  }
  return nuevos;
}
