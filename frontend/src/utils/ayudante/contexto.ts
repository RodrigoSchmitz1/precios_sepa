import { totalDelDia, type Metas, type Valores } from "../comidas";
import { correrDia, type Anotacion, type ComidaGuardada, type Dias, type Momento } from "../comidasGuardadas";
import { EDAD_MINIMA, MINIMO_KCAL, tendencia, ultimaFecha, type Objetivo, type Perfil, type Pesos } from "../objetivo";
import type { Bases } from "./bases";
import type { FuentesDePrecio } from "./precios";
import { DIAS_CON_POCO, EXCESO_DE_KCAL, PROTEINA_POR_COMIDA_SIN_PESO, PROTEINA_POR_KILO_Y_COMIDA, REDONDEO_DE_PROTEINA } from "./reglas";

/*
  Todo lo que saben las reglas del ayudante (openspec ayudante-fitness), junto en
  un solo objeto: el dia y la semana, las metas, el peso y el objetivo (con valores
  por defecto si faltan), la hora, las bases y los precios.
*/

export type Ctx = {
  hoy: string;
  /** 0 a 23. */
  hora: number;
  dias: Dias;
  metas: Metas;
  perfil: Perfil | null;
  pesos: Pesos;
  /** El peso de la tendencia; null si no cargo ninguno. */
  peso: number | null;
  /** "mantener" si no hay perfil: lo dice la pantalla de Como se calcula. */
  objetivo: Objetivo;
  /** Para menores, embarazo y lactancia no hay consejos para bajar. */
  puedeBajar: boolean;
  minimoKcal: number;
  proteinaPorComida: number;
  guardadas: ComidaGuardada[];
  bases: Bases;
  fuentes: FuentesDePrecio;
  anio: number;
};

export type EntradaDeCtx = Omit<Ctx, "peso" | "objetivo" | "puedeBajar" | "minimoKcal" | "proteinaPorComida"> ;

/** 0,4 g por kilo redondeado a 5 g, o 30 g sin peso. */
export function proteinaPorComida(peso: number | null): number {
  if (peso === null || peso <= 0) return PROTEINA_POR_COMIDA_SIN_PESO;
  return Math.max(REDONDEO_DE_PROTEINA, Math.round((peso * PROTEINA_POR_KILO_Y_COMIDA) / REDONDEO_DE_PROTEINA) * REDONDEO_DE_PROTEINA);
}

export function armarCtx(e: EntradaDeCtx): Ctx {
  const tend = tendencia(e.pesos);
  const ultima = ultimaFecha(e.pesos);
  const peso = ultima ? tend[ultima] : null;
  const menor = e.perfil ? e.anio - e.perfil.nacimiento < EDAD_MINIMA : false;
  const puedeBajar = !menor && !e.perfil?.embarazo_lactancia;
  const objetivo: Objetivo = !e.perfil || (e.perfil.objetivo === "bajar" && !puedeBajar) ? "mantener" : e.perfil.objetivo;
  return {
    ...e,
    peso,
    objetivo,
    puedeBajar,
    minimoKcal: MINIMO_KCAL[e.perfil?.sexo ?? "mujer"],
    proteinaPorComida: proteinaPorComida(peso),
  };
}

export const del = (ctx: Ctx, fecha: string): Anotacion[] => ctx.dias[fecha] ?? [];
export const totalDe = (ctx: Ctx, fecha: string): Valores => totalDelDia(del(ctx, fecha));
export const deMomento = (lista: Anotacion[], m: Momento) => lista.filter((a) => a.momento === m);

/** Los ultimos 7 dias con anotaciones que terminan en `hasta`, de mas nuevo a mas viejo. */
export function diasAnotados(ctx: Ctx, hasta: string, cantidad = 7): string[] {
  return Array.from({ length: cantidad }, (_, i) => correrDia(hasta, -i)).filter((f) => del(ctx, f).length > 0);
}

/** Come muy poco: en 3 dias de la ultima semana (sin contar hoy, que todavia no termino) anoto menos que el minimo. */
export function comeMuyPoco(ctx: Ctx): boolean {
  const ayer = correrDia(ctx.hoy, -1);
  const pocos = diasAnotados(ctx, ayer).filter((f) => totalDe(ctx, f).kcal < ctx.minimoKcal);
  return pocos.length >= DIAS_CON_POCO;
}

/** El dia cerro 300 kcal o mas arriba de la meta. */
export function diaAlto(ctx: Ctx, fecha: string): boolean {
  const meta = ctx.metas.kcal;
  return !!meta && del(ctx, fecha).length > 0 && totalDe(ctx, fecha).kcal >= meta + EXCESO_DE_KCAL;
}
