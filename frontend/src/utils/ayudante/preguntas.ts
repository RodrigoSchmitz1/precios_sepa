import { fraseDeSemana, diasSeguidos, formatearCosto, semana } from "../comidas";
import { formatearNumero } from "../formato";
import { formatearValor } from "../nutricion";
import { fraseDeRitmo, ritmo, tendencia } from "../objetivo";
import { normalizar } from "../texto";
import { buscarAlimento, costoDeComer } from "./bases";
import { comeMuyPoco, totalDe, type Ctx } from "./contexto";
import { queLlena, type AccionDeConsejo, type Humor, type PreguntaId } from "./consejos";
import { queComer, type Opcion } from "./opciones";
import { precioDe } from "./precios";
import { KCAL_DE_CENA_SIN_META, KCAL_QUE_LLENA, MIN_LETRAS_PARA_TOLERAR, PROTEINA_POR_KILO_Y_COMIDA } from "./reglas";

/*
  Preguntale al ayudante (openspec ayudante-fitness): botones con preguntas que se
  responden con los datos del usuario, sin IA. El texto libre se lleva a la
  pregunta mas parecida (sin tildes ni mayusculas y con tolerancia a un error de
  tipeo), como hacia DESO.
*/

export type Respuesta = {
  texto: string;
  lineas?: string[];
  opciones?: Opcion[];
  humor: Humor;
  acciones?: AccionDeConsejo[];
  fuente?: string;
};

type Claves = { fuertes: string[]; debiles: string[]; negativas: string[] };
export const PREGUNTAS: { id: PreguntaId; texto: string; claves: Claves }[] = [
  {
    id: "que-ceno",
    texto: "¿Qué ceno?",
    claves: { fuertes: ["que ceno", "cenar", "para cenar", "de cena", "a la noche", "de noche", "cena"], debiles: ["noche", "como hoy", "que como"], negativas: [] },
  },
  {
    id: "como-voy",
    texto: "¿Cómo voy?",
    claves: { fuertes: ["como voy", "como vengo", "como me va", "como estoy", "mi progreso", "mi semana"], debiles: ["voy", "vengo", "progreso", "semana", "resumen"], negativas: [] },
  },
  {
    id: "llena",
    texto: "¿Qué me llena con pocas calorías?",
    claves: { fuertes: ["me llena", "llenan", "saciedad", "sacia", "pocas calorias", "poca caloria", "llenarme", "llenar"], debiles: ["hambre", "calorias", "liviano"], negativas: [] },
  },
  {
    id: "proteina-barata",
    texto: "¿Qué proteína barata hay?",
    claves: { fuertes: ["proteina barata", "proteina economica", "proteinas baratas", "proteina mas barata", "proteina"], debiles: ["barato", "barata", "economico", "economica"], negativas: ["por que", "porque", "30"] },
  },
  {
    id: "por-que-30",
    texto: "¿Por qué 30 g de proteína?",
    claves: { fuertes: ["por que 30", "porque 30", "por que tanta proteina", "porque tanta proteina", "cuanta proteina por comida", "proteina por comida", "por que 0 4"], debiles: ["por que", "porque", "30"], negativas: [] },
  },
];

/** Cuantas letras de diferencia se aceptan al leer una palabra suelta. */
export function distancia(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0];
    fila[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const guardado = fila[j];
      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + (a[i - 1] === b[j - 1] ? 0 : 1));
      anterior = guardado;
    }
  }
  return fila[b.length];
}

const limpiar = (t: string) => normalizar(t).replace(/[^a-z0-9ñ]+/g, " ").trim();

function aparece(clave: string, texto: string, palabras: string[]): boolean {
  if (clave.includes(" ")) return ` ${texto} `.includes(` ${clave} `);
  return palabras.some((p) => p === clave || (clave.length >= MIN_LETRAS_PARA_TOLERAR && p.length >= MIN_LETRAS_PARA_TOLERAR && distancia(p, clave) <= 1));
}

export type Entendido = { tipo: "una"; id: PreguntaId } | { tipo: "empate"; ids: PreguntaId[] } | { tipo: "ninguna" };

/** Lleva un texto libre a la pregunta mas parecida; si dos empatan, las ofrece; si ninguna, ofrece los botones. */
export function entender(texto: string): Entendido {
  const limpio = limpiar(texto.slice(0, 200));
  if (!limpio) return { tipo: "ninguna" };
  const palabras = limpio.split(" ");
  const puntajes = PREGUNTAS.map((p) => {
    if (p.claves.negativas.some((n) => aparece(n, limpio, palabras))) return { id: p.id, puntos: 0 };
    const fuertes = p.claves.fuertes.filter((c) => aparece(c, limpio, palabras)).length;
    const debiles = p.claves.debiles.filter((c) => aparece(c, limpio, palabras)).length;
    return { id: p.id, puntos: fuertes * 3 + debiles };
  })
    .filter((p) => p.puntos >= 2)
    .sort((a, b) => b.puntos - a.puntos);
  if (puntajes.length === 0) return { tipo: "ninguna" };
  const mejores = puntajes.filter((p) => p.puntos === puntajes[0].puntos);
  return mejores.length === 1 ? { tipo: "una", id: mejores[0].id } : { tipo: "empate", ids: mejores.map((p) => p.id) };
}

export const textoDe = (id: PreguntaId) => PREGUNTAS.find((p) => p.id === id)?.texto ?? "";

function queCeno(ctx: Ctx): Respuesta {
  const total = totalDe(ctx, ctx.hoy);
  const quedanKcal = ctx.metas.kcal ? ctx.metas.kcal - total.kcal : null;
  const quedanProteina = ctx.metas.proteinas ? Math.max(0, ctx.metas.proteinas - total.proteinas) : null;
  const kcalMax = quedanKcal === null ? KCAL_DE_CENA_SIN_META : quedanKcal > 0 ? quedanKcal : null;
  const proteinaMin = quedanProteina ?? ctx.proteinaPorComida;
  const { opciones, justo } = queComer(ctx, { momento: "cena", kcalMax, proteinaMin });
  const queda = quedanKcal !== null && quedanKcal > 0 ? `Te quedan ${formatearNumero(Math.round(quedanKcal))} kcal${quedanProteina !== null ? ` y ${formatearValor(Math.round(quedanProteina))} g de proteína` : ""}. ` : "";
  const encabezado = opciones.length === 0
    ? "No encontré una cena que entre en lo que te queda: probá algo liviano con proteína, como un huevo con ensalada."
    : justo
      ? `${queda}Ideas para la cena:`
      : `${queda}Ninguna llega justo a la proteína, pero estas se acercan:`;
  return {
    texto: encabezado,
    opciones,
    humor: opciones.length ? "pensando" : "alentando",
    fuente: "Tus comidas de siempre, menús que rinden y cortes de las bases",
  };
}

function comoVoy(ctx: Ctx): Respuesta {
  const kcal = semana(ctx.dias, ctx.hoy, "kcal");
  const proteina = semana(ctx.dias, ctx.hoy, "proteinas");
  const lineas = [fraseDeSemana(kcal, "kcal", ctx.metas.kcal), fraseDeSemana(proteina, "proteinas", ctx.metas.proteinas)];
  const seguidos = diasSeguidos(ctx.dias, ctx.hoy);
  if (seguidos >= 2) lineas.push(`${seguidos} días seguidos anotando.`);
  const tend = tendencia(ctx.pesos);
  if (ctx.perfil && ctx.peso !== null && ritmo(tend) !== null) lineas.push(fraseDeRitmo(ctx.objetivo, ctx.peso, ritmo(tend), ctx.perfil.peso_meta, ctx.hoy));
  if (kcal.anotados === 0) return { texto: "Todavía no anotaste nada esta semana: con la primera comida arrancamos.", humor: "contenta", lineas: [] };
  if (comeMuyPoco(ctx)) return { texto: "Para rendir hay que comer: sumale algo más a tu día, vas bien en lo importante: anotar.", humor: "alentando", lineas };
  return { texto: "Así viene tu semana:", humor: "contenta", lineas, fuente: "Tus comidas anotadas de los últimos 7 días" };
}

function loQueLlena(ctx: Ctx): Respuesta {
  const lineas: string[] = [];
  let hayPrecio = false;
  const vistos = new Set<string>();
  for (let i = 0; i < 5; i++) {
    const x = queLlena(ctx, 300, i);
    if (!x || vistos.has(x.clave)) continue;
    vistos.add(x.clave);
    const precio = x.costo !== null ? `, unos ${formatearCosto(x.costo)} (${x.fuenteDelPrecio})` : "";
    hayPrecio ||= x.costo !== null;
    lineas.push(`${x.gramos} g de ${x.nombre}: unas ${formatearNumero(Math.round(x.kcal / 10) * 10)} kcal${precio}`);
  }
  if (lineas.length === 0) return { texto: "Por ahora no tengo esos alimentos en las bases.", humor: "pensando" };
  return {
    texto: `Menos de ${KCAL_QUE_LLENA} kcal cada 100 g, y llenan mucho:`,
    lineas,
    humor: "contenta",
    acciones: hayPrecio ? [] : [{ tipo: "alimentos", texto: "Cargá Tu precio en Alimentos" }],
    fuente: "Índice de saciedad de Holt (1995)",
  };
}

function proteinaBarata(ctx: Ctx): Respuesta {
  const todos = [...ctx.bases.cortes.map((c) => `corte:${c.clave}`), ...ctx.bases.frescos.map((f) => `${f.grupo === "Platos" ? "plato" : "fresco"}:${f.clave}`)];
  const conPrecio = todos
    .map((clave) => {
      const a = buscarAlimento(ctx.bases, clave, buscarAlimento(ctx.bases, clave, "cocido") ? "cocido" : "crudo");
      const precio = a ? precioDe(a, ctx.fuentes, ctx.hoy) : null;
      return a && precio && a.por100.proteinas >= 5 ? { a, precio, por10g: costoDeComer(a, 10 / (a.por100.proteinas / 100), precio.precio_kg) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((x, y) => x.por10g - y.por10g)
    .slice(0, 4);
  if (conPrecio.length > 0) {
    return {
      texto: "Con los precios que tengo, esto te da la proteína más barata:",
      lineas: conPrecio.map((x) => `${x.a.nombre}: ${formatearCosto(x.por10g)} cada 10 g de proteína (${x.precio.texto})`),
      humor: "contenta",
      acciones: [{ tipo: "alimentos", texto: "Ver alimentos" }],
    };
  }
  const ranking = [...todos]
    .map((clave) => buscarAlimento(ctx.bases, clave, buscarAlimento(ctx.bases, clave, "cocido") ? "cocido" : "crudo"))
    .filter((a): a is NonNullable<typeof a> => a !== null && a.por100.proteinas >= 10 && a.por100.kcal > 0)
    .sort((a, b) => b.por100.proteinas / b.por100.kcal - a.por100.proteinas / a.por100.kcal)
    .slice(0, 4);
  return {
    texto: "Todavía no tengo precios para decirte cuál es más barata. Sin precio no digo barato; estas son las que más proteína dan por caloría:",
    lineas: ranking.map((a) => `${a.nombre}: ${formatearValor(Math.round(a.por100.proteinas))} g de proteína cada 100 g`),
    humor: "pensando",
    acciones: [{ tipo: "alimentos", texto: "Cargá Tu precio en Alimentos" }],
    fuente: "Bases de nutrición (USDA)",
  };
}

function porQue30(ctx: Ctx): Respuesta {
  const con = ctx.peso !== null ? `Con tus ${formatearNumero(Math.round(ctx.peso))} kg son ${ctx.proteinaPorComida} g por comida.` : `Sin tu peso uso ${ctx.proteinaPorComida} g, que sale para unos 75 kg.`;
  return {
    texto: `Se propone ${formatearNumero(PROTEINA_POR_KILO_Y_COMIDA)} g de proteína por kilo en cada comida, repartida en al menos 4 comidas, para llegar a 1,6 g por kilo por día. ${con}`,
    humor: "contenta",
    fuente: "Schoenfeld y Aragon (2018)",
  };
}

export function responder(ctx: Ctx, id: PreguntaId): Respuesta {
  switch (id) {
    case "que-ceno":
      return queCeno(ctx);
    case "como-voy":
      return comoVoy(ctx);
    case "llena":
      return loQueLlena(ctx);
    case "proteina-barata":
      return proteinaBarata(ctx);
    case "por-que-30":
      return porQue30(ctx);
  }
}

