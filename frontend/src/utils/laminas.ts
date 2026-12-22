/*
  Que agrupa la pila de Mis gastos (openspec gastos-y-tarjetas-con-estilo-nuevo):
  con algun gasto que no es del super, por rubro del gasto; con solo super y dos
  rubros de producto conocidos, por rubro de producto; si no, una sola lamina.
  Hasta 8, sin repetir color.
*/
import type { Gasto } from "../types";
import { CATEGORIA_SIN_DETALLE, esDelSuper, nombreRubroNoSuper } from "./gastos";
import { CLAVE_OTROS, leerRubros } from "./rubrosNoSuper";
import { RUBRO_OTROS, categoriasDeGasto, rubroDe, type MapaRubros } from "./resumenGastos";

export const MAXIMO_LAMINAS = 8;

/** Los colores de index.css (--color-lamina-*). El lima no esta: es del ahorro. */
export const TONOS = ["violeta", "amarillo", "celeste", "coral", "rosa", "turquesa", "lila", "arena"] as const;
export type Tono = (typeof TONOS)[number];

const TONO_DE_RUBRO: Partial<Record<string, Tono>> = {
  alquiler: "amarillo",
  servicios: "celeste",
  salidas: "coral",
  delivery: "coral",
  carniceria: "rosa",
  transporte: "turquesa",
  salud: "turquesa",
  verduleria: "turquesa",
  mascotas: "lila",
  hogar: "arena",
  otros: "arena",
};

/** El violeta al final: es el del super, y los demas lo toman solo si no queda otro. */
const LIBRES: readonly Tono[] = [...TONOS.slice(1), "violeta"];

export type Lamina = {
  clave: string;
  nombre: string;
  total: number;
  /** Fraccion del mes, de 0 a 1. */
  parte: number;
  tono: Tono;
  tipo: "super" | "rubro" | "producto" | "sin-detalle" | "otros";
  /** Sus gastos del mes, en el orden en que llegan. */
  gastos: Gasto[];
  /** Solo en "Otros rubros": los que junta. */
  juntos: { nombre: string; total: number }[];
};

type Grupo = Omit<Lamina, "parte" | "tono" | "juntos">;

const redondear = (n: number) => Math.round(n * 100) / 100;
const deMayorAMenor = <T extends { total: number; nombre: string }>(a: T, b: T) => b.total - a.total || a.nombre.localeCompare(b.nombre);

const laminaDeSuper = (gastos: Gasto[]): Grupo => ({
  clave: "super",
  nombre: "Súper",
  total: redondear(gastos.reduce((s, g) => s + g.total, 0)),
  tipo: "super",
  gastos,
});

function porRubroDelGasto(gastos: Gasto[]): Grupo[] {
  const conocidos = new Set(leerRubros().map((r) => r.clave));
  const porClave = new Map<string, Gasto[]>();
  for (const g of gastos) {
    if (esDelSuper(g)) continue;
    const clave = conocidos.has(g.rubro!) ? g.rubro! : CLAVE_OTROS;
    porClave.set(clave, [...(porClave.get(clave) ?? []), g]);
  }
  const grupos: Grupo[] = [...porClave].map(([clave, suyos]) => ({
    clave: `rubro:${clave}`,
    nombre: nombreRubroNoSuper(clave),
    total: redondear(suyos.reduce((s, g) => s + g.total, 0)),
    tipo: "rubro",
    gastos: suyos,
  }));
  const delSuper = gastos.filter(esDelSuper);
  if (delSuper.length > 0) grupos.push(laminaDeSuper(delSuper));
  return grupos;
}

function porRubroDeProducto(gastos: Gasto[], rubros: MapaRubros): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const g of gastos) {
    const delGasto = new Map<string, number>();
    for (const [categoria, monto] of categoriasDeGasto(g)) {
      const rubro = rubroDe(categoria, rubros);
      delGasto.set(rubro, (delGasto.get(rubro) ?? 0) + monto);
    }
    for (const [rubro, monto] of delGasto) {
      const sinDetalle = rubro === CATEGORIA_SIN_DETALLE;
      const grupo: Grupo = grupos.get(rubro) ?? {
        clave: `producto:${rubro}`,
        nombre: rubro,
        total: 0,
        tipo: sinDetalle ? "sin-detalle" : "producto",
        gastos: [],
      };
      grupo.total += monto;
      grupo.gastos.push(g);
      grupos.set(rubro, grupo);
    }
  }
  return [...grupos.values()].map((g) => ({ ...g, total: redondear(g.total) }));
}

export function armarLaminas(gastos: Gasto[], rubros: MapaRubros | null): Lamina[] {
  let grupos: Grupo[];
  if (gastos.some((g) => !esDelSuper(g))) grupos = porRubroDelGasto(gastos);
  else {
    const deProducto = porRubroDeProducto(gastos, rubros ?? {});
    const conocidos = deProducto.filter((g) => g.tipo === "producto" && g.nombre !== RUBRO_OTROS && g.total >= 0.5);
    grupos = rubros && conocidos.length >= 2 ? deProducto : [laminaDeSuper(gastos)];
  }
  grupos = grupos.filter((g) => g.total >= 0.5).sort(deMayorAMenor);

  const juntos: { nombre: string; total: number }[] = [];
  if (grupos.length > MAXIMO_LAMINAS) {
    // El super conserva la suya; de los demas quedan los mas grandes y el resto va junto.
    const fijas = grupos.filter((g) => g.tipo === "super");
    const demas = grupos.filter((g) => g.tipo !== "super");
    const quedan = demas.slice(0, MAXIMO_LAMINAS - 1 - fijas.length);
    const resto = demas.slice(quedan.length);
    juntos.push(...resto.map(({ nombre, total }) => ({ nombre, total })));
    const otros: Grupo = {
      clave: "otros-rubros",
      nombre: "Otros rubros",
      total: redondear(resto.reduce((s, g) => s + g.total, 0)),
      tipo: "otros",
      gastos: [...new Set(resto.flatMap((g) => g.gastos))],
    };
    grupos = [...fijas, ...quedan, otros].sort(deMayorAMenor);
  }

  const suma = grupos.reduce((s, g) => s + g.total, 0);
  const usados = new Set<Tono>(grupos.some((g) => g.tipo === "super") ? ["violeta"] : []);
  return grupos.map((g) => {
    let tono: Tono = "violeta";
    if (g.tipo !== "super") {
      const preferido = g.tipo === "rubro" ? TONO_DE_RUBRO[g.clave.slice("rubro:".length)] : undefined;
      // Por producto no hay preferidos: en orden, empezando por el violeta.
      const orden = g.tipo === "producto" || g.tipo === "sin-detalle" ? TONOS : LIBRES;
      tono = preferido && !usados.has(preferido) ? preferido : orden.find((t) => !usados.has(t))!;
      usados.add(tono);
    }
    return { ...g, parte: g.total / suma, tono, juntos: g.tipo === "otros" ? juntos : [] };
  });
}
