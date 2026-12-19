import { diasSeguidos, formatearCosto, fraseDeCostoSemanal, costoDeLaSemana, semana, valoresPorGramos } from "../comidas";
import { correrDia, type Anotacion, type Momento } from "../comidasGuardadas";
import { diasEntre, fraseDeRitmo, ritmo, tendencia, ultimaFecha } from "../objetivo";
import { formatearNumero } from "../formato";
import { normalizar } from "../texto";
import { formatearValor } from "../nutricion";
import { buscarAlimento, costoDeComer } from "./bases";
import { comeMuyPoco, deMomento, del, diaAlto, totalDe, type Ctx } from "./contexto";
import type { EstadoAyudante } from "./almacen";
import { queComer, type Opcion } from "./opciones";
import { precioDe } from "./precios";
import {
  DIAS_SIN_REPETIR,
  FALTA_PARA_LA_CENA,
  FIBRA_DEL_DIA,
  FRACCION_DE_COMIDA_FLOJA,
  FRACCION_QUE_QUEDA,
  GRAMOS_DE_PORCION_QUE_LLENA,
  HORA_DE_LA_CENA,
  KCAL_QUE_LLENA,
} from "./reglas";

/*
  El catalogo de consejos (openspec ayudante-fitness). Cada uno es
  {id, prioridad, aplica, armar}: puro, sin IA y sin consultas. Los textos tienen
  variantes que se eligen por fecha, para que sean estables en el dia. El tono es
  voseo, informal y de aliento: nunca reta, no opina del cuerpo y no manda a nadie
  a un profesional.
*/

export type Humor = "contenta" | "pensando" | "festejando" | "alentando" | "durmiendo";
export type PreguntaId = "que-ceno" | "como-voy" | "llena" | "proteina-barata" | "por-que-30";

export type AccionDeConsejo = { tipo: "preguntar"; pregunta: PreguntaId; texto: string } | { tipo: "alimentos"; texto: string };

export type Consejo = {
  id: string;
  texto: string;
  /** La version de pocas palabras, para el globo del ayudante. */
  corto: string;
  /** El dato concreto del usuario o de las bases en que se apoya. */
  dato: string;
  humor: Humor;
  opciones?: Opcion[];
  acciones?: AccionDeConsejo[];
  /** De donde sale, para "Como se calcula". */
  fuente?: string;
};

export type Regla = {
  id: string;
  prioridad: number;
  /** Los que mandan a bajar de peso o comer menos: el aliento a comer bien los bloquea. */
  bajar?: boolean;
  aplica: (ctx: Ctx) => boolean;
  armar: (ctx: Ctx) => Consejo;
};

/** Una variante estable en el dia: la misma fecha y el mismo consejo dan siempre el mismo texto. */
export function variante<T>(ctx: Pick<Ctx, "hoy">, id: string, opciones: T[]): T {
  let h = 0;
  for (const c of `${ctx.hoy}|${id}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return opciones[h % opciones.length];
}

const g = (n: number) => `${formatearValor(Math.round(n))} g`;
const kcalTexto = (n: number) => `${formatearNumero(Math.round(n))} kcal`;

export const ES_VERDURA_O_ENSALADA = (ctx: Ctx) => {
  const verduras = new Set(ctx.bases.frescos.filter((f) => f.grupo === "Verduras").map((f) => normalizar(f.nombre)));
  return (a: Anotacion) => {
    const n = normalizar(a.nombre);
    return verduras.has(n) || n.includes("ensalada") || n.includes("sopa de verdura");
  };
};

const fibraDe = (lista: Anotacion[]) => lista.reduce((s, a) => s + ((a.por100.fibra ?? 0) * a.gramos) / 100, 0);
const NOMBRE_DEL_MOMENTO: Partial<Record<Momento, string>> = { desayuno: "el desayuno", almuerzo: "el almuerzo", merienda: "la merienda", cena: "la cena" };

/** La proteina que falta hoy para la meta, o null si no hay meta. */
export function faltaDeProteina(ctx: Ctx, fecha = ctx.hoy): number | null {
  return ctx.metas.proteinas ? ctx.metas.proteinas - totalDe(ctx, fecha).proteinas : null;
}

function kcalQueQuedan(ctx: Ctx): number | null {
  return ctx.metas.kcal ? ctx.metas.kcal - totalDe(ctx, ctx.hoy).kcal : null;
}

const aliento: Regla = {
  id: "aliento",
  prioridad: 100,
  aplica: (ctx) => comeMuyPoco(ctx),
  armar: (ctx) => ({
    id: "aliento",
    corto: "Sumá una buena cena",
    texto: variante(ctx, "aliento", [
      "Para rendir hay que comer: hoy sumale una buena cena.",
      "Tu cuerpo necesita combustible: armate un plato completo hoy.",
      "Comer bien también es parte del plan: sumale algo rico a tu día.",
    ]),
    dato: `En los últimos 7 días anotaste menos de ${kcalTexto(ctx.minimoKcal)} en ${DIAS_CON_POCO_TEXTO(ctx)} días`,
    humor: "alentando",
    acciones: [{ tipo: "preguntar", pregunta: "que-ceno", texto: "¿Qué ceno?" }],
    fuente: "Mínimo de calorías de Objetivo y progreso",
  }),
};

function DIAS_CON_POCO_TEXTO(ctx: Ctx): number {
  let n = 0;
  for (let i = 1; i <= 7; i++) {
    const f = correrDia(ctx.hoy, -i);
    if (del(ctx, f).length > 0 && totalDe(ctx, f).kcal < ctx.minimoKcal) n += 1;
  }
  return n;
}

const unDiaAlto: Regla = {
  id: "dia-alto",
  prioridad: 70,
  aplica: (ctx) => diaAlto(ctx, correrDia(ctx.hoy, -1)) && del(ctx, ctx.hoy).length === 0,
  armar: (ctx) => ({
    id: "dia-alto",
    corto: "Hoy arrancamos de nuevo",
    texto: variante(ctx, "dia-alto", ["Un día no cambia nada: hoy arrancamos de nuevo.", "Ayer ya fue: hoy sumamos un día más al plan."]),
    dato: `Esta semana ya anotaste ${semana(ctx.dias, ctx.hoy, "kcal").anotados} ${semana(ctx.dias, ctx.hoy, "kcal").anotados === 1 ? "día" : "días"}`,
    humor: "contenta",
  }),
};

const proteinaEnLaCena: Regla = {
  id: "proteina-cena",
  prioridad: 80,
  aplica: (ctx) => {
    const falta = faltaDeProteina(ctx);
    return falta !== null && falta >= FALTA_PARA_LA_CENA && ctx.hora >= HORA_DE_LA_CENA && deMomento(del(ctx, ctx.hoy), "cena").length === 0;
  },
  armar: (ctx) => {
    const falta = faltaDeProteina(ctx) as number;
    const quedan = kcalQueQuedan(ctx);
    const { opciones, justo } = queComer(ctx, { momento: "cena", kcalMax: quedan !== null && quedan > 0 ? quedan : null, proteinaMin: falta });
    return {
      id: "proteina-cena",
      corto: `Te faltan ${g(falta)} de proteína`,
      // Si ninguna opcion llega sola, no se promete que la cena cubra todo.
      texto: justo
        ? variante(ctx, "proteina-cena", [`Te faltan ${g(falta)} de proteína: la cena es el momento de sumarlos.`, `Con la cena podés llegar: faltan ${g(falta)} de proteína.`])
        : `Te faltan ${g(falta)} de proteína: una buena cena suma una parte grande.`,
      dato: `Llevás ${g(totalDe(ctx, ctx.hoy).proteinas)} de ${g(ctx.metas.proteinas as number)}`,
      humor: "pensando",
      opciones,
      acciones: [{ tipo: "preguntar", pregunta: "por-que-30", texto: "¿Por qué tanta proteína?" }],
      fuente: "Meta de proteína de Mis metas",
    };
  },
};

const comidaFloja: Regla = {
  id: "comida-floja",
  prioridad: 60,
  aplica: (ctx) => comidaFlojaDeHoy(ctx) !== null,
  armar: (ctx) => {
    const { momento, proteinas } = comidaFlojaDeHoy(ctx) as { momento: Momento; proteinas: number };
    const huevo = buscarAlimento(ctx.bases, "plato:huevo-duro");
    const unHuevo = huevo ? Math.round(valoresPorGramos(huevo.por100, 50).proteinas) : null;
    const idea = unHuevo ? `un huevo duro suma ${unHuevo} g` : "un yogur o un huevo suman bastante";
    return {
      id: "comida-floja",
      corto: "Sumá proteína en la próxima",
      texto: variante(ctx, "comida-floja", [
        `${cap(NOMBRE_DEL_MOMENTO[momento] ?? "la comida")} quedó con ${g(proteinas)} de proteína: en la próxima, ${idea}.`,
        `Para la próxima comida: ${idea} y llegás mejor a tu meta.`,
      ]),
      dato: `${g(proteinas)} de ${g(ctx.proteinaPorComida)} por comida`,
      humor: "alentando",
      acciones: [{ tipo: "alimentos", texto: "Ver alimentos" }],
      fuente: "Proteína por comida",
    };
  },
};

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function comidaFlojaDeHoy(ctx: Ctx): { momento: Momento; proteinas: number } | null {
  const lista = del(ctx, ctx.hoy);
  for (const [momento, desde] of [["almuerzo", 15], ["desayuno", 11]] as const) {
    const delMomento = deMomento(lista, momento);
    if (delMomento.length === 0 || ctx.hora < desde) continue;
    const proteinas = totalDe({ ...ctx, dias: { [ctx.hoy]: delMomento } }, ctx.hoy).proteinas;
    if (proteinas < ctx.proteinaPorComida * FRACCION_DE_COMIDA_FLOJA) return { momento, proteinas };
  }
  return null;
}

/** Lo que llena con pocas calorias, en el orden de preferencia. */
const QUE_LLENA = [
  { clave: "fresco:papa", estado: "cocido", como: "papa hervida" },
  { clave: "fresco:zapallo", estado: "cocido", como: "zapallo" },
  { clave: "fresco:zapallo-anco", estado: "crudo", como: "zapallo anco" },
  { clave: "fresco:batata", estado: "cocido", como: "batata" },
  { clave: "fresco:zanahoria", estado: "cocido", como: "zanahoria" },
] as const;

export function queLlena(ctx: Ctx, gramos = GRAMOS_DE_PORCION_QUE_LLENA, desdeElIndice = 0) {
  const disponibles = QUE_LLENA.map((q) => ({ q, a: buscarAlimento(ctx.bases, q.clave, q.estado) })).filter(
    (x): x is { q: (typeof QUE_LLENA)[number]; a: NonNullable<ReturnType<typeof buscarAlimento>> } => x.a !== null && x.a.por100.kcal < KCAL_QUE_LLENA,
  );
  if (disponibles.length === 0) return null;
  const { q, a } = disponibles[desdeElIndice % disponibles.length];
  const precio = precioDe(a, ctx.fuentes, ctx.hoy);
  return {
    nombre: q.como,
    gramos,
    kcal: (a.por100.kcal * gramos) / 100,
    costo: precio ? costoDeComer(a, gramos, precio.precio_kg) : null,
    fuenteDelPrecio: precio?.texto ?? null,
    clave: a.clave,
  };
}

/** "300 g de papa hervida son unas 260 kcal y llenan mucho; salen $ 540 (Tu precio)". Solo dice barato con precio. */
export function fraseDeLoQueLlena(ctx: Ctx, indice = 0): string | null {
  const x = queLlena(ctx, GRAMOS_DE_PORCION_QUE_LLENA, indice);
  if (!x) return null;
  const base = `${x.gramos} g de ${x.nombre} son unas ${kcalTexto(Math.round(x.kcal / 10) * 10)} y llenan mucho`;
  return x.costo === null ? `${base}.` : `${base}, y es barato: salen unos ${formatearCosto(x.costo)} (${x.fuenteDelPrecio}).`;
}

const llenaPocasCalorias: Regla = {
  id: "llena-poco",
  prioridad: 50,
  bajar: true,
  aplica: (ctx) => {
    if (ctx.hora < 11 || !queLlena(ctx)) return false;
    const quedan = kcalQueQuedan(ctx);
    const poco = quedan !== null && quedan > 0 && quedan < (ctx.metas.kcal as number) * FRACCION_QUE_QUEDA;
    return ctx.objetivo === "bajar" || poco;
  },
  armar: (ctx) => {
    const indice = variante(ctx, "llena-indice", [0, 1, 2]);
    const x = queLlena(ctx, GRAMOS_DE_PORCION_QUE_LLENA, indice) as NonNullable<ReturnType<typeof queLlena>>;
    return {
      id: "llena-poco",
      corto: "Tengo algo que llena",
      texto: fraseDeLoQueLlena(ctx, indice) as string,
      dato: `${kcalTexto(Math.round(x.kcal / 10) * 10)} cada ${x.gramos} g`,
      humor: "contenta",
      acciones: [{ tipo: "preguntar", pregunta: "llena", texto: "¿Qué más llena?" }],
      fuente: "Índice de saciedad de Holt (1995) y bases de nutrición",
    };
  },
};

const verduras: Regla = {
  id: "verduras",
  prioridad: 55,
  aplica: (ctx) => {
    const lista = del(ctx, ctx.hoy);
    if (lista.length === 0 || ctx.hora < 16) return false;
    const esVerdura = ES_VERDURA_O_ENSALADA(ctx);
    const sinVerdura = !lista.some(esVerdura);
    return sinVerdura || (ctx.hora >= 19 && fibraDe(lista) < FIBRA_DEL_DIA);
  },
  armar: (ctx) => {
    const lista = del(ctx, ctx.hoy);
    const sinVerdura = !lista.some(ES_VERDURA_O_ENSALADA(ctx));
    return {
      id: "verduras",
      corto: sinVerdura ? "Sumá una verdura" : "Sumá algo de fibra",
      texto: sinVerdura
        ? variante(ctx, "verduras-sin", ["Hoy todavía no anotaste verduras: una ensalada en la cena te suma fibra y llena.", "Todavía no hay verduras en tu día: con una ensalada o una sopa lo arreglás fácil."])
        : variante(ctx, "verduras-fibra", ["Vas con poca fibra hoy: sumá una verdura o una fruta.", "Una fruta o una verdura más y cerrás el día con más fibra."]),
      dato: `${g(fibraDe(lista))} de fibra hoy, la referencia son ${FIBRA_DEL_DIA} g`,
      humor: "contenta",
      acciones: [{ tipo: "alimentos", texto: "Ver alimentos" }],
      fuente: `Referencia de ${FIBRA_DEL_DIA} g de fibra por día`,
    };
  },
};

const racha: Regla = {
  id: "racha",
  prioridad: 40,
  aplica: (ctx) => diasSeguidos(ctx.dias, ctx.hoy) >= 3,
  armar: (ctx) => {
    const n = diasSeguidos(ctx.dias, ctx.hoy);
    return {
      id: "racha",
      corto: `¡${n} días seguidos!`,
      texto: variante(ctx, "racha", [`¡${n} días seguidos anotando! Eso es constancia.`, `¡Qué constancia: ${n} días seguidos!`]),
      dato: `${n} días seguidos con comidas anotadas`,
      humor: "festejando",
    };
  },
};

const semanaDeProteina: Regla = {
  id: "semana-proteina",
  prioridad: 45,
  aplica: (ctx) => {
    const s = semana(ctx.dias, ctx.hoy, "proteinas");
    return !!ctx.metas.proteinas && s.anotados >= 4 && (s.promedio ?? 0) >= ctx.metas.proteinas * 0.95;
  },
  armar: (ctx) => {
    const s = semana(ctx.dias, ctx.hoy, "proteinas");
    return {
      id: "semana-proteina",
      corto: "¡Semana redonda!",
      texto: variante(ctx, "semana-proteina", ["¡Semana de proteína redonda! Así se sostiene el objetivo.", "Tu semana de proteína viene de diez: seguí así."]),
      dato: `Promedio de ${g(s.promedio as number)} contra una meta de ${g(ctx.metas.proteinas as number)}`,
      humor: "festejando",
    };
  },
};

const ritmoDelPeso: Regla = {
  id: "ritmo-peso",
  prioridad: 35,
  aplica: (ctx) => !!ctx.perfil && ritmo(tendencia(ctx.pesos)) !== null && !!ultimaFecha(ctx.pesos),
  armar: (ctx) => {
    const tend = tendencia(ctx.pesos);
    const frase = fraseDeRitmo(ctx.objetivo, ctx.peso as number, ritmo(tend), ctx.perfil?.peso_meta, ctx.hoy);
    return { id: "ritmo-peso", corto: "Mirá cómo va tu peso", texto: frase, dato: `Tu peso: ${formatearNumero(Math.round((ctx.peso as number) * 10) / 10)} kg`, humor: "contenta", fuente: "Tendencia de tus pesos (Progreso)" };
  },
};

const costoDeLaSemanaRegla: Regla = {
  id: "costo-semana",
  prioridad: 30,
  aplica: (ctx) => costoDeLaSemana(ctx.dias, ctx.hoy).promedio !== null,
  armar: (ctx) => {
    const c = costoDeLaSemana(ctx.dias, ctx.hoy);
    return { id: "costo-semana", corto: "Mirá tu gasto de la semana", texto: fraseDeCostoSemanal(c) as string, dato: `${c.dias} ${c.dias === 1 ? "día" : "días"} con precio`, humor: "pensando", fuente: "Lo que anotaste con precio" };
  },
};

export const CATALOGO: Regla[] = [aliento, unDiaAlto, proteinaEnLaCena, comidaFloja, verduras, llenaPocasCalorias, semanaDeProteina, racha, ritmoDelPeso, costoDeLaSemanaRegla];

/** Se vio hace menos de 3 dias (y no hoy: hoy se sigue mostrando el mismo). */
export function visto(estado: EstadoAyudante, id: string, hoy: string): boolean {
  const cuando = estado.vistos[id];
  if (!cuando || cuando === hoy) return false;
  const dias = diasEntre(cuando, hoy);
  return dias >= 0 && dias < DIAS_SIN_REPETIR;
}

/** El consejo de mayor prioridad que aplica, no silenciado ni repetido. El aliento a comer bien bloquea a los de bajar. */
export function elegirConsejo(ctx: Ctx, estado: EstadoAyudante): Consejo | null {
  const poco = comeMuyPoco(ctx);
  const candidatas = CATALOGO.filter(
    (r) => !estado.silenciados.includes(r.id) && (r.id === "aliento" || !visto(estado, r.id, ctx.hoy)) && !(poco && r.bajar) && r.aplica(ctx),
  ).sort((a, b) => b.prioridad - a.prioridad);
  return candidatas[0]?.armar(ctx) ?? null;
}

export function consejosQueAplican(ctx: Ctx): Regla[] {
  return CATALOGO.filter((r) => r.aplica(ctx));
}
