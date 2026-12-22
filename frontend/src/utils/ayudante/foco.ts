import { semana } from "../comidas";
import { correrDia, type Anotacion } from "../comidasGuardadas";
import { diasEntre, tendencia } from "../objetivo";
import type { FocoGuardado, Habito } from "./almacen";
import { ES_VERDURA_O_ENSALADA } from "./consejos";
import { deMomento, del, type Ctx } from "./contexto";
import { PROTEINA_DEL_DESAYUNO } from "./reglas";
import { totalDelDia } from "../comidas";

/*
  Foco de la semana (openspec ayudante-fitness): cada lunes, o la primera vez que
  se abre Fitness en la semana, un repaso de la semana anterior y un solo habito
  para esta. Progreso muestra cuantos dias se cumplio.
*/

export type DefinicionDeHabito = { id: Habito; texto: (ctx: Ctx) => string; cumple: (ctx: Ctx, dia: Anotacion[]) => boolean };

const proteinaDeMomento = (dia: Anotacion[], m: "desayuno" | "almuerzo" | "cena") => totalDelDia(deMomento(dia, m)).proteinas;
const objetivoDeDesayuno = (ctx: Ctx) => Math.min(PROTEINA_DEL_DESAYUNO, ctx.proteinaPorComida);

export const HABITOS: DefinicionDeHabito[] = [
  { id: "proteina-desayuno", texto: (c) => `${objetivoDeDesayuno(c)} g de proteína en el desayuno`, cumple: (c, d) => proteinaDeMomento(d, "desayuno") >= objetivoDeDesayuno(c) },
  { id: "proteina-almuerzo", texto: (c) => `${c.proteinaPorComida} g de proteína en el almuerzo`, cumple: (c, d) => proteinaDeMomento(d, "almuerzo") >= c.proteinaPorComida },
  { id: "proteina-cena", texto: (c) => `${c.proteinaPorComida} g de proteína en la cena`, cumple: (c, d) => proteinaDeMomento(d, "cena") >= c.proteinaPorComida },
  { id: "verduras", texto: () => "verduras todos los días", cumple: (c, d) => d.some(ES_VERDURA_O_ENSALADA(c)) },
  { id: "anotar", texto: () => "anotar al menos 3 comidas por día", cumple: (_c, d) => new Set(d.map((a) => a.momento).filter(Boolean)).size >= 3 },
];

export const definicion = (id: Habito) => HABITOS.find((h) => h.id === id) as DefinicionDeHabito;

/** El lunes de la semana de una fecha. */
export function lunesDe(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  const dia = new Date(a, m - 1, d).getDay();
  return correrDia(fecha, -((dia + 6) % 7));
}

export type Repaso = { anotados: number; proteinaPromedio: number | null; metaDeProteina: number | null; cambioDePeso: number | null };

/** La semana anterior (de lunes a domingo) en tres datos. */
export function repasoDeSemana(ctx: Ctx): Repaso {
  const domingo = correrDia(lunesDe(ctx.hoy), -1);
  const s = semana(ctx.dias, domingo, "proteinas");
  const lunes = correrDia(domingo, -6);
  const tend = tendencia(ctx.pesos);
  const fechas = Object.keys(tend).filter((f) => f >= lunes && f <= domingo).sort();
  const cambio = fechas.length >= 2 ? Math.round((tend[fechas[fechas.length - 1]] - tend[fechas[0]]) * 10) / 10 : null;
  return { anotados: s.anotados, proteinaPromedio: s.promedio, metaDeProteina: ctx.metas.proteinas ?? null, cambioDePeso: cambio };
}

/** El habito en que la semana anterior mas se alejo de la meta. */
export function proponerHabito(ctx: Ctx): Habito {
  const domingo = correrDia(lunesDe(ctx.hoy), -1);
  const dias = Array.from({ length: 7 }, (_, i) => del(ctx, correrDia(domingo, -i))).filter((d) => d.length > 0);
  if (dias.length < 4) return "anotar";
  const brecha = (m: "desayuno" | "almuerzo" | "cena", objetivo: number) => {
    const con = dias.filter((d) => deMomento(d, m).length > 0);
    if (con.length === 0) return 0;
    const promedio = con.reduce((s, d) => s + proteinaDeMomento(d, m), 0) / con.length;
    return Math.max(0, 1 - promedio / objetivo);
  };
  const candidatos: { id: Habito; brecha: number }[] = [
    { id: "proteina-desayuno", brecha: brecha("desayuno", objetivoDeDesayuno(ctx)) },
    { id: "proteina-almuerzo", brecha: brecha("almuerzo", ctx.proteinaPorComida) },
    { id: "proteina-cena", brecha: brecha("cena", ctx.proteinaPorComida) },
  ];
  const mayor = candidatos.reduce((a, b) => (b.brecha > a.brecha ? b : a));
  return mayor.brecha >= 0.1 ? mayor.id : "verduras";
}

export type FocoDeLaSemana = { semana: string; habito: Habito | null; /** El usuario ya lo aceptó, cambió o rechazó. */ decidido: boolean; propuesto: Habito };

export function focoDeLaSemana(ctx: Ctx, guardado: FocoGuardado | null): FocoDeLaSemana {
  const semanaActual = lunesDe(ctx.hoy);
  const propuesto = proponerHabito(ctx);
  if (guardado && guardado.semana === semanaActual) return { semana: semanaActual, habito: guardado.habito, decidido: true, propuesto };
  return { semana: semanaActual, habito: propuesto, decidido: false, propuesto };
}

/** Los dias de la semana (desde el lunes hasta hoy) en que se cumplio el habito. */
export function cumplimiento(ctx: Ctx, habito: Habito): { cumplidos: number; transcurridos: number; de: number } {
  const lunes = lunesDe(ctx.hoy);
  const transcurridos = diasEntre(lunes, ctx.hoy) + 1;
  const h = definicion(habito);
  let cumplidos = 0;
  for (let i = 0; i < transcurridos; i++) {
    const dia = del(ctx, correrDia(lunes, i));
    if (dia.length > 0 && h.cumple(ctx, dia)) cumplidos += 1;
  }
  return { cumplidos, transcurridos, de: 7 };
}


export type DiaDelFoco = { fecha: string; hecho: boolean; hoy: boolean; futuro: boolean };

/** Los 7 dias de esta semana: hecho es cumplir el habito o, sin habito, haber anotado. */
export function diasDelFoco(dias: Record<string, Anotacion[]>, hoy: string, cumple?: (dia: Anotacion[]) => boolean): DiaDelFoco[] {
  const lunes = lunesDe(hoy);
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = correrDia(lunes, i);
    const dia = dias[fecha] ?? [];
    return { fecha, hecho: fecha <= hoy && dia.length > 0 && (cumple ? cumple(dia) : true), hoy: fecha === hoy, futuro: fecha > hoy };
  });
}
