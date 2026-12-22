/*
  Las cuentas de objetivo y progreso (openspec objetivo-y-progreso): metas
  sugeridas, tendencia del peso, ritmo y ajuste con los datos de cada uno.
  Todo es puro. Las constantes viven aca arriba y "Como se calcula" las lee de
  aca, para que el texto y la cuenta no digan cosas distintas.
  Las fechas son "AAAA-MM-DD" del telefono, sin new Date("AAAA-MM-DD").
*/
import { correrDia, type Dias } from "./comidasGuardadas";
import { totalDelDia, type Metas } from "./comidas";
import { formatearNumero } from "./formato";

export type Sexo = "hombre" | "mujer";
export type Objetivo = "bajar" | "mantener" | "subir";

/** Perfil guardado: el anio de nacimiento y no la edad, para que no envejezca. */
export type Perfil = {
  sexo: Sexo;
  nacimiento: number;
  altura: number;
  /** Indice en FACTORES_DE_ACTIVIDAD. */
  actividad: number;
  objetivo: Objetivo;
  peso_meta?: number;
  embarazo_lactancia?: boolean;
};

/** Fecha -> kilos. */
export type Pesos = Record<string, number>;

// ---------------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------------
export const FACTORES_DE_ACTIVIDAD = [1.2, 1.375, 1.55, 1.725, 1.9] as const;
export const NOMBRES_DE_ACTIVIDAD = ["Sedentaria", "Liviana", "Moderada", "Intensa", "Muy intensa"] as const;
/** Cuanto es cada una, en el mismo orden. */
export const DETALLE_DE_ACTIVIDAD = ["casi sin ejercicio", "1 a 3 días por semana", "3 a 5 días por semana", "6 o 7 días por semana", "2 entrenos por día"] as const;
export const AJUSTE_POR_OBJETIVO: Record<Objetivo, number> = { bajar: 0.8, mantener: 1, subir: 1.1 };
export const MINIMO_KCAL: Record<Sexo, number> = { hombre: 1500, mujer: 1200 };
export const PROTEINA_POR_KILO = 1.6;
export const FRACCION_DE_GRASAS = 0.25;
export const KCAL_POR_KILO = 7700;
export const MAX_BAJADA_SEMANAL = 0.01;
export const EDAD_MINIMA = 18;
export const PESOS_PARA_TENDENCIA = 7;
export const DIAS_PARA_RITMO = 14;
export const DIAS_PARA_AJUSTE = 14;
export const VENTANA_DE_AJUSTE = 21;
export const UMBRAL_DE_AJUSTE = 150;
export const PESO_MINIMO = 30;
export const PESO_MAXIMO = 300;
export const ALTURA_MINIMA = 100;
export const ALTURA_MAXIMA = 250;
export const ANIO_MINIMO = 1900;
/** Menos que esto por semana se lee como "estable". */
export const RITMO_ESTABLE = 0.1;
/** Despues de "Dejarla", el aviso de ajuste espera esta cantidad de dias. */
export const DIAS_SIN_AVISO = 14;

// ---------------------------------------------------------------------------
// Fechas
// ---------------------------------------------------------------------------
const aUtc = (fecha: string) => {
  const [a, m, d] = fecha.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
};
/** Dias de calendario de `desde` a `hasta`. */
export const diasEntre = (desde: string, hasta: string) => Math.round((aUtc(hasta) - aUtc(desde)) / 86_400_000);

const redondear = (n: number, decimales = 1) => Math.round(n * 10 ** decimales) / 10 ** decimales;

/** Un peso valido: de 30 a 300 kg, con un decimal. */
export function leerPeso(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  if (!/^\d+(\.\d)?$/.test(limpio)) return null;
  const kg = Number(limpio);
  return kg >= PESO_MINIMO && kg <= PESO_MAXIMO ? kg : null;
}

// ---------------------------------------------------------------------------
// Metas sugeridas
// ---------------------------------------------------------------------------
export const edadDe = (perfil: Pick<Perfil, "nacimiento">, anio: number) => anio - perfil.nacimiento;

/** Mifflin-St Jeor por el factor de actividad, en kcal por dia. */
export function gastoEstimado(perfil: Perfil, peso: number, anio: number): number {
  const base = 10 * peso + 6.25 * perfil.altura - 5 * edadDe(perfil, anio) + (perfil.sexo === "hombre" ? 5 : -161);
  return Math.round(base * (FACTORES_DE_ACTIVIDAD[perfil.actividad] ?? FACTORES_DE_ACTIVIDAD[0]));
}

export type Sugerencia =
  | { motivo: "menor" | "embarazo_lactancia" }
  | {
      motivo: null;
      gasto: number;
      /** Lo que se come: el gasto por el ajuste del objetivo, con el minimo y el tope de bajada. */
      kcal: number;
      proteinas: number;
      grasas: number;
      hidratos: number;
      /** true: el minimo (o el tope de 1% por semana) cambio la cuenta. */
      limitada: boolean;
    };

/**
 * Metas para un objetivo. `gasto` reemplaza al estimado cuando ya se calculo
 * el real (ajuste con tus datos).
 */
export function metasSugeridas(perfil: Perfil, peso: number, anio: number, gasto?: number): Sugerencia {
  if (edadDe(perfil, anio) < EDAD_MINIMA) return { motivo: "menor" };
  if (perfil.embarazo_lactancia) return { motivo: "embarazo_lactancia" };
  const g = gasto ?? gastoEstimado(perfil, peso, anio);
  let kcal = g * AJUSTE_POR_OBJETIVO[perfil.objetivo];
  let limitada = false;
  // No bajar mas de 1% del peso por semana: el deficit diario tope es peso x 1% x 7700 / 7.
  if (perfil.objetivo === "bajar") {
    const piso = g - (peso * MAX_BAJADA_SEMANAL * KCAL_POR_KILO) / 7;
    if (kcal < piso) {
      kcal = piso;
      limitada = true;
    }
  }
  const minimo = MINIMO_KCAL[perfil.sexo];
  if (kcal < minimo) {
    kcal = minimo;
    limitada = true;
  }
  kcal = Math.round(kcal);
  const proteinas = Math.round(PROTEINA_POR_KILO * peso);
  const grasas = Math.round((FRACCION_DE_GRASAS * kcal) / 9);
  const hidratos = Math.max(0, Math.round((kcal - proteinas * 4 - grasas * 9) / 4));
  return { motivo: null, gasto: g, kcal, proteinas, grasas, hidratos, limitada };
}

export const comoMetas = (s: Extract<Sugerencia, { motivo: null }>): Metas => ({ kcal: s.kcal, proteinas: s.proteinas, hidratos: s.hidratos, grasas: s.grasas });

// ---------------------------------------------------------------------------
// Peso: tendencia y ritmo
// ---------------------------------------------------------------------------
/** Tendencia de cada dia con peso: la media de los ultimos 7 pesos anotados hasta ese dia. */
export function tendencia(pesos: Pesos): Pesos {
  const fechas = Object.keys(pesos).sort();
  const salida: Pesos = {};
  fechas.forEach((f, i) => {
    const ultimos = fechas.slice(Math.max(0, i - PESOS_PARA_TENDENCIA + 1), i + 1).map((x) => pesos[x]);
    salida[f] = redondear(ultimos.reduce((s, x) => s + x, 0) / ultimos.length, 2);
  });
  return salida;
}

/** La ultima fecha con peso, o null. */
export const ultimaFecha = (pesos: Pesos): string | null => Object.keys(pesos).sort().at(-1) ?? null;

/**
 * Kilos por semana (negativo: baja), por minimos cuadrados sobre la tendencia
 * de los ultimos 14 dias. null con menos de 14 dias de pesos o menos de 3 puntos.
 */
export function ritmo(tendencias: Pesos): number | null {
  const ultima = ultimaFecha(tendencias);
  if (!ultima) return null;
  const desde = correrDia(ultima, -(DIAS_PARA_RITMO - 1));
  const todas = Object.keys(tendencias).sort();
  if (todas[0] > desde) return null;
  const puntos = todas.filter((f) => f >= desde).map((f) => ({ x: diasEntre(desde, f), y: tendencias[f] }));
  if (puntos.length < 3) return null;
  const n = puntos.length;
  const mx = puntos.reduce((s, p) => s + p.x, 0) / n;
  const my = puntos.reduce((s, p) => s + p.y, 0) / n;
  const num = puntos.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
  const den = puntos.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  return den === 0 ? null : (num / den) * 7;
}

const FORMATO_FECHA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });
/** "9 de febrero de 2027". */
export function fechaEnEsAr(fecha: string): string {
  const [a, m, d] = fecha.split("-").map(Number);
  return FORMATO_FECHA.format(new Date(a, m - 1, d));
}

const kilos = (n: number) => `${formatearNumero(redondear(n, 1))} kg`;

export type Llegada = { semanas: number; fecha: string };

/** Cuando se llega al peso meta a este ritmo, o null si el ritmo no va hacia la meta. */
export function llegada(actual: number, meta: number, ritmoSemanal: number, hoy: string): Llegada | null {
  const falta = meta - actual;
  if (falta === 0) return { semanas: 0, fecha: hoy };
  if (ritmoSemanal === 0 || Math.sign(falta) !== Math.sign(ritmoSemanal)) return null;
  const semanas = Math.ceil(Math.abs(falta / ritmoSemanal));
  return { semanas, fecha: correrDia(hoy, semanas * 7) };
}

/** La frase de Progreso: el ritmo, el objetivo y, si va hacia la meta, cuando se llega. */
export function fraseDeRitmo(objetivo: Objetivo, actual: number, ritmoSemanal: number | null, pesoMeta: number | undefined, hoy: string): string {
  if (ritmoSemanal === null) return `Con ${DIAS_PARA_RITMO} días de pesos te digo cómo viene el ritmo.`;
  const abs = Math.abs(ritmoSemanal);
  if (abs < RITMO_ESTABLE) {
    return objetivo === "mantener" ? "Tu peso se mantiene estable: va con tu objetivo." : "Tu peso está estable.";
  }
  const verbo = ritmoSemanal < 0 ? "Bajás" : "Subís";
  const base = `${verbo} ${formatearNumero(redondear(abs, 1))} kg por semana`;
  const enContra = (objetivo === "bajar" && ritmoSemanal > 0) || (objetivo === "subir" && ritmoSemanal < 0);
  // En contra del objetivo va el ritmo solo, sin señalarlo.
  if (enContra || pesoMeta === undefined || objetivo === "mantener") return `${base}.`;
  const l = llegada(actual, pesoMeta, ritmoSemanal, hoy);
  if (!l) return `${base}.`;
  if (l.semanas === 0) return `${base}. Ya llegaste a ${kilos(pesoMeta)}.`;
  return `${base}. A este ritmo llegás a ${kilos(pesoMeta)} en ${l.semanas} ${l.semanas === 1 ? "semana" : "semanas"} (${fechaEnEsAr(l.fecha)}).`;
}

// ---------------------------------------------------------------------------
// Ajuste con tus datos
// ---------------------------------------------------------------------------
export type GastoReal = {
  gasto: number;
  /** Promedio de lo comido en los dias con peso y comidas. */
  promedio: number;
  /** Dias con peso y comidas anotados. */
  dias: number;
  /** Dias que abarca el periodo, contando el primero y el ultimo. */
  periodo: number;
  /** Cuanto cambio la tendencia, en kg. */
  cambio: number;
};

/**
 * El gasto real: kcal promedio comidas - cambio de la tendencia x 7.700 / dias.
 * Hace falta al menos 14 dias con peso y comidas dentro de los ultimos 21; de
 * los dias sin anotar no se inventa nada: el promedio es solo de los anotados.
 */
export function gastoReal(dias: Dias, pesos: Pesos, hoy: string): GastoReal | null {
  const desde = correrDia(hoy, -(VENTANA_DE_AJUSTE - 1));
  const tend = tendencia(pesos);
  const fechas = Object.keys(pesos).filter((f) => f >= desde && f <= hoy && (dias[f]?.length ?? 0) > 0).sort();
  if (fechas.length < DIAS_PARA_AJUSTE) return null;
  // Dias que abarca el periodo contando el primero y el ultimo (el spec cuenta 21 dias en 21 dias).
  const periodo = diasEntre(fechas[0], fechas.at(-1) as string) + 1;
  if (periodo < DIAS_PARA_AJUSTE) return null;
  const promedio = fechas.reduce((s, f) => s + totalDelDia(dias[f]).kcal, 0) / fechas.length;
  const cambio = tend[fechas.at(-1) as string] - tend[fechas[0]];
  return { gasto: Math.round(promedio - (cambio * KCAL_POR_KILO) / periodo), promedio: Math.round(promedio), dias: fechas.length, periodo, cambio: redondear(cambio, 2) };
}

export type Ajuste = { real: GastoReal; usado: number; propuesta: Extract<Sugerencia, { motivo: null }> };

/**
 * Si el gasto real difiere en mas de 150 kcal del que uso la meta, propone una
 * meta nueva con el mismo objetivo. null si no hay datos, perfil o meta, o si
 * esta dentro del margen.
 */
export function ajusteDeMeta(perfil: Perfil | null, metas: Metas, dias: Dias, pesos: Pesos, hoy: string, anio: number): Ajuste | null {
  if (!perfil || !metas.kcal) return null;
  const ultima = ultimaFecha(pesos);
  if (!ultima) return null;
  const real = gastoReal(dias, pesos, hoy);
  if (!real) return null;
  const usado = Math.round(metas.kcal / AJUSTE_POR_OBJETIVO[perfil.objetivo]);
  if (Math.abs(real.gasto - usado) <= UMBRAL_DE_AJUSTE) return null;
  const propuesta = metasSugeridas(perfil, pesos[ultima], anio, real.gasto);
  if (propuesta.motivo !== null) return null;
  // Si la meta ya es la propuesta (o casi), no hay nada que proponer.
  if (Math.abs(propuesta.kcal - metas.kcal) <= 10) return null;
  return { real, usado, propuesta };
}
