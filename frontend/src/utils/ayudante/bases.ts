import type { AlimentoFresco, Corte, TablaNutricional } from "../../types";
import { gramosComprados, separarTabla, valoresPorGramos, type Valores } from "../comidas";
import type { Anotacion, EstadoCorte, Rinde } from "../comidasGuardadas";

/*
  Las bases de nutricion (cortes, frutas, verduras y platos) como las usa el
  ayudante. Una clave es "corte:...", "fresco:..." o "plato:...", igual que la
  foto del plato.
*/

export type Bases = { cortes: Corte[]; frescos: AlimentoFresco[] };
export type Parte = { clave: string; estado?: EstadoCorte; gramos: number };

export type AlimentoBase = {
  clave: string;
  nombre: string;
  por100: TablaNutricional;
  estado: EstadoCorte | null;
  como?: string;
  origen: "corte" | "fresco";
  grupo: string;
  /** Lo que se tira (cascara) o la proteina cruda del corte: para saber cuanto se compro. */
  rinde?: Rinde;
  /** Parte del peso comprado que es hueso (%). */
  hueso?: number;
};

/* Refuse de SR28 (FOOD_DES.txt, dominio publico): NDB 05006, pollo entero con piel. */
const HUESO: Record<string, number> = { "corte:pollo-entero-con-piel": 32 };

/** Lo que cuesta comer `gramos`: se paga con la cascara y el hueso, y la carne cocida se compra cruda. */
export function costoDeComer(a: AlimentoBase, gramos: number, precioKg: number): number {
  const comprados = gramosComprados({ gramos, estado: a.estado ?? undefined, por100: a.por100, rinde: a.rinde });
  return (precioKg * comprados) / (1 - (a.hueso ?? 0) / 100) / 1000;
}

export function buscarAlimento(bases: Bases, clave: string, estado?: EstadoCorte): AlimentoBase | null {
  const [tipo, id] = clave.split(":");
  const fila =
    tipo === "corte"
      ? bases.cortes.find((c) => c.clave === id)
      : bases.frescos.find((f) => f.clave === id && (tipo === "plato" ? f.grupo === "Platos" : f.grupo !== "Platos"));
  if (!fila) return null;
  const tabla = estado === "cocido" ? fila.cocido : fila.crudo;
  if (!tabla) return null;
  const { por100, como } = separarTabla(tabla);
  const rinde: Rinde | undefined =
    tipo === "corte"
      ? { proteinaCruda: fila.crudo?.proteinas }
      : tipo === "fresco" && (fila as AlimentoFresco).desperdicio
        ? { desperdicio: (fila as AlimentoFresco).desperdicio!.porcentaje }
        : undefined;
  return { hueso: HUESO[clave], rinde, clave, nombre: fila.nombre, por100, estado: tipo === "plato" ? null : (estado ?? "crudo"), como, origen: tipo === "corte" ? "corte" : "fresco", grupo: fila.grupo };
}

/** La anotacion que resulta de comer `gramos` de un alimento de las bases. */
export function comoAnotacion(a: AlimentoBase, gramos: number, id: string, momento?: Anotacion["momento"]): Anotacion {
  return { id, momento, nombre: a.nombre, origen: a.origen, estado: a.estado ?? undefined, como: a.como, gramos, por100: a.por100 };
}

export type Plato = { partes: { alimento: AlimentoBase; gramos: number }[]; valores: Valores };

/** null si falta alguna parte en las bases: un plato a medias no se ofrece. */
export function armarPlato(bases: Bases, partes: Parte[]): Plato | null {
  const armadas: Plato["partes"] = [];
  for (const p of partes) {
    const alimento = buscarAlimento(bases, p.clave, p.estado);
    if (!alimento) return null;
    armadas.push({ alimento, gramos: p.gramos });
  }
  const valores: Valores = { kcal: 0, proteinas: 0, hidratos: 0, grasas: 0 };
  for (const { alimento, gramos } of armadas) {
    const v = valoresPorGramos(alimento.por100, gramos);
    valores.kcal += v.kcal;
    valores.proteinas += v.proteinas;
    valores.hidratos += v.hidratos;
    valores.grasas += v.grasas;
  }
  return { partes: armadas, valores };
}
