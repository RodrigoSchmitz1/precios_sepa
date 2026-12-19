/* Ayudas de los tests del ayudante: las bases reales (api/datos) y un ctx armable. */
import { readFileSync } from "node:fs";
import type { AlimentoFresco, Corte } from "../../types";
import type { Anotacion, Momento } from "../comidasGuardadas";
import type { Perfil, Pesos } from "../objetivo";
import type { Bases } from "./bases";
import { armarCtx, type Ctx } from "./contexto";
import type { PreciosDeReferencia } from "./precios";

const leer = (nombre: string) => JSON.parse(readFileSync(`../api/datos/${nombre}.json`, "utf-8"));

export const BASES: Bases = {
  cortes: leer("cortes").cortes as Corte[],
  frescos: [
    ...(leer("frutas_y_verduras").alimentos as AlimentoFresco[]),
    ...(leer("platos").alimentos as (Omit<AlimentoFresco, "crudo" | "grupo"> & { valores: AlimentoFresco["crudo"] })[]).map(({ valores, ...r }) => ({ ...r, grupo: "Platos" as const, crudo: valores })),
  ],
};

let n = 0;
export const anotacion = (nombre: string, gramos: number, por100: Anotacion["por100"], momento?: Momento): Anotacion => ({ id: `t${n++}`, momento, nombre, origen: "fresco", gramos, por100 });

/** Una comida con `proteinas` g y `kcal` kcal en total (gramos = 100). */
export const comida = (momento: Momento, proteinas: number, kcal = proteinas * 5): Anotacion => anotacion(`comida ${momento}`, 100, { kcal, proteinas }, momento);

export const REFERENCIA: PreciosDeReferencia = { fuente: "precio promedio GBA, INDEC", region: "GBA", mes: "2026-11", precios: { papa: 1800, zapallo: 1200 } };

export function ctxDe(parcial: Partial<{ hoy: string; hora: number; dias: Record<string, Anotacion[]>; metas: Ctx["metas"]; perfil: Perfil | null; pesos: Pesos; referencia: PreciosDeReferencia | null; guardadas: Ctx["guardadas"]; tuPrecio: Ctx["fuentes"]["tuPrecio"] }> = {}): Ctx {
  return armarCtx({
    hoy: parcial.hoy ?? "2026-12-16",
    hora: parcial.hora ?? 12,
    dias: parcial.dias ?? {},
    metas: parcial.metas ?? {},
    perfil: parcial.perfil ?? null,
    pesos: parcial.pesos ?? {},
    guardadas: parcial.guardadas ?? [],
    bases: BASES,
    fuentes: { referencia: parcial.referencia ?? null, tuPrecio: parcial.tuPrecio ?? {} },
    anio: 2026,
  });
}

export const PERFIL: Perfil = { sexo: "hombre", nacimiento: 1990, altura: 175, actividad: 1, objetivo: "bajar" };
