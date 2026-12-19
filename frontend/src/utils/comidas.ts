/*
  Las cuentas de Mis comidas (openspec registro-de-comidas). La validacion de
  una tabla es la de la API (api/nutricion.py, tabla_valida): los umbrales
  llegan de /nutricion/cortes y comidas.test.ts corre los mismos casos que el
  test de Python.
*/
import type { Corte, EfectoDePregunta, TablaNutricional, UmbralesTabla } from "../types";
import { correrDia, nuevoId, type Anotacion, type ComidaGuardada, type CostoGuardado, type Dias, type Momento, type Rinde } from "./comidasGuardadas";
import { normalizar } from "./texto";
import { fechaEnPalabras, formatearNumero, formatearPesos } from "./formato";
import { formatearValor } from "./nutricion";

/** Lo que se puede anotar de una vez. */
export const GRAMOS_MINIMOS = 1;
export const GRAMOS_MAXIMOS = 2000;
export const MOTIVO_GRAMOS = `Los gramos van de ${GRAMOS_MINIMOS} a ${GRAMOS_MAXIMOS}.`;

export type Valores = { kcal: number; proteinas: number; hidratos: number; grasas: number };

/** Un entero de 1 a 2000, o null. */
export function leerGramos(texto: string): number | null {
  if (!/^\d+$/.test(texto.trim())) return null;
  const gramos = Number(texto);
  return gramos >= GRAMOS_MINIMOS && gramos <= GRAMOS_MAXIMOS ? gramos : null;
}

/** "3,5" o "3.5" -> 3.5. null si esta vacio o no es un numero. */
export function leerDecimal(texto: string): number | null {
  const limpio = texto.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(limpio) ? Number(limpio) : null;
}

/** La tabla de una base para guardar en la anotacion: sin el fdc, las unidades ni la
 *  cocion ("como" no es un nutriente; va aparte). */
export function separarTabla(tabla: TablaNutricional): { por100: TablaNutricional; como?: string } {
  const { como, fdc, unidades, ...por100 } = tabla as TablaNutricional & { como?: string; fdc?: number; unidades?: unknown };
  void fdc;
  void unidades;
  return { por100, como };
}

export function valoresPorGramos(tabla100: TablaNutricional, gramos: number): Valores {
  const de = (valor: number | undefined) => ((valor ?? 0) * gramos) / 100;
  return { kcal: de(tabla100.kcal), proteinas: de(tabla100.proteinas), hidratos: de(tabla100.hidratos), grasas: de(tabla100.grasas) };
}

/** La tabla por porcion del envase, llevada a cada 100 g. */
export function aCada100(porcion: TablaNutricional, gramosPorcion: number): TablaNutricional {
  return Object.fromEntries(
    Object.entries(porcion).map(([campo, valor]) => [campo, Math.round(((valor as number) * 10000) / gramosPorcion) / 100]),
  ) as TablaNutricional;
}

/** El maximo del rango de la fibra, igual que nutricion.KCAL_POR_GRAMO_DE_FIBRA en la API. */
const KCAL_POR_GRAMO_DE_FIBRA = 2;
const EN_GRAMOS = ["proteinas", "hidratos", "azucares", "grasas", "saturadas", "fibra"] as const;

/** Por que no se acepta la tabla cada 100 g, o null si cierra. */
export function validarTabla(tabla: Partial<TablaNutricional>, umbrales: UmbralesTabla): string | null {
  const { kcal, proteinas, hidratos, grasas } = tabla;
  if (kcal === undefined || proteinas === undefined) return "Faltan las calorías o las proteínas.";
  const gramos = EN_GRAMOS.flatMap((n) => tabla[n] ?? []);
  if (tabla.sodio !== undefined) gramos.push(tabla.sodio / 1000);
  if (kcal < 0 || gramos.some((g) => g < 0 || g > umbrales.maximo_gramos)) return "Hay un valor negativo o de más de 100 g cada 100 g.";
  if (proteinas + (hidratos ?? 0) + (grasas ?? 0) > umbrales.maximo_suma_macros) {
    return "Las proteínas, los hidratos y las grasas suman más que el alimento.";
  }
  if (hidratos !== undefined && grasas !== undefined) {
    const sinFibra = 4 * proteinas + 4 * hidratos + 9 * grasas;
    const conFibra = sinFibra + KCAL_POR_GRAMO_DE_FIBRA * Math.max(tabla.fibra ?? 0, 0);
    // Entre las dos cuentas esta bien; afuera se mide contra la mas cercana.
    const esperadas = Math.min(Math.max(kcal, sinFibra), conFibra);
    const diferencia = Math.abs(kcal - esperadas);
    if (diferencia > umbrales.tolerancia_kcal && diferencia > umbrales.tolerancia_kcal_pct * esperadas) {
      return "Las calorías no cierran con las proteínas, los hidratos y las grasas.";
    }
  }
  return null;
}

export function totalDelDia(anotaciones: { por100: TablaNutricional; gramos: number }[]): Valores {
  const total: Valores = { kcal: 0, proteinas: 0, hidratos: 0, grasas: 0 };
  for (const a of anotaciones) {
    const valores = valoresPorGramos(a.por100, a.gramos);
    for (const campo of Object.keys(total) as (keyof Valores)[]) total[campo] += valores[campo];
  }
  return total;
}

/** Las calorias en enteros. */
export function formatearKcal(kcal: number): string {
  return formatearNumero(Math.round(kcal));
}

export type Metas = { kcal?: number; proteinas?: number; hidratos?: number; grasas?: number };

/** Una frase por cada meta puesta. Sin metas, ninguna: la pagina no recomienda. */
export function frasesDeMeta(total: Valores, metas: Metas): string[] {
  const frase = (meta: number, llevas: number, unidad: string, de: string) => {
    const falta = Math.round((meta - llevas) * 10) / 10;
    if (falta > 0) return `Te faltan ${formatearValor(falta)} ${unidad}`;
    if (falta < 0) return `Te pasaste ${formatearValor(-falta)} ${unidad}`;
    return `Llegaste a tu meta de ${de}`;
  };
  return [
    ...(metas.proteinas ? [frase(metas.proteinas, total.proteinas, "g de proteína", "proteína")] : []),
    ...(metas.kcal ? [frase(metas.kcal, Math.round(total.kcal), "kcal", "calorías")] : []),
    ...(metas.hidratos ? [frase(metas.hidratos, total.hidratos, "g de hidratos", "hidratos")] : []),
    ...(metas.grasas ? [frase(metas.grasas, total.grasas, "g de grasas", "grasas")] : []),
  ];
}

/** De donde sale un valor, para mostrarlo junto a cada alimento. */
export function fuenteDe(origen: "corte" | "fresco" | "sepa" | "propio" | "usuarios" | "estimado", personas = 1): string {
  if (origen === "estimado") return "Estimado por una IA: no es un valor de referencia";
  if (origen === "corte" || origen === "fresco") return "Valor de referencia del USDA";
  if (origen === "sepa") return "Tabla de Open Food Facts";
  if (origen === "propio") return "Cargado por vos";
  return personas > 1 ? `Cargada por usuarios, coinciden ${personas} personas` : "Cargada por usuarios, sin confirmar";
}

/* Anotar por unidad (openspec frutas-y-verduras): "2 bananas medianas". */

/** De media unidad a veinte, en pasos de media. */
export const CANTIDADES = Array.from({ length: 40 }, (_, i) => (i + 1) / 2);

/** 0,5 -> "½", 1,5 -> "1½", 2 -> "2". */
export function formatearCantidad(cantidad: number): string {
  const entero = Math.floor(cantidad);
  const media = cantidad - entero === 0.5;
  return `${entero > 0 || !media ? entero : ""}${media ? "½" : ""}`;
}

/** Los gramos que resultan, redondeados al gramo. */
export function gramosDeUnidades(unidad: { gramos: number }, cantidad: number): number {
  return Math.round(unidad.gramos * cantidad);
}

function pluralDe(palabra: string): string {
  if (/y$/.test(palabra)) return palabra; // cherry
  if (/ón$/.test(palabra)) return `${palabra.slice(0, -2)}ones`;
  if (/z$/.test(palabra)) return `${palabra.slice(0, -1)}ces`;
  return /[aeiouáéíóú]$/.test(palabra) ? `${palabra}s` : `${palabra}es`;
}

const ADJETIVOS = ["mediana", "mediano", "chica", "chico", "grande", "cherry"];

/**
 * Lo que se anoto, dicho como se dice: "2 bananas medianas", "½ palta".
 * `unidad` es el nombre del USDA ("1 mediana", "1 palta", "1 hoja grande").
 */
export function describirPorcion(alimento: string, unidad: string, cantidad: number): string {
  const resto = unidad.replace(/^1\s+/, "").trim();
  const sustantivo = alimento.replace(/\s*\(.*\)\s*$/, "").toLowerCase();
  const adjetivo = ADJETIVOS.includes(resto.split(" ")[0]);
  const dicho = adjetivo ? `${sustantivo} ${resto}` : resto;
  const plural = cantidad > 1;
  return `${formatearCantidad(cantidad)} ${plural ? dicho.split(" ").map(pluralDe).join(" ") : dicho}`;
}

/* Momentos del dia, repetir, recientes y semana (openspec comidas-de-todos-los-dias). */

export const MOMENTOS: Momento[] = ["desayuno", "almuerzo", "merienda", "cena", "colacion"];
export const NOMBRE_DE_MOMENTO: Record<Momento, string> = {
  desayuno: "Desayuno",
  almuerzo: "Almuerzo",
  merienda: "Merienda",
  cena: "Cena",
  colacion: "Colación",
};

/** Primera hora de cada momento propuesto; antes de la primera y desde la ultima es cena. */
export const CORTES_DE_HORA = { desayuno: 5, almuerzo: 11, merienda: 16, cena: 20 } as const;

/** El momento que se propone segun la hora local. La colacion no se propone: se elige. */
export function momentoPorHora(fecha: Date): Momento {
  const hora = fecha.getHours();
  if (hora >= CORTES_DE_HORA.cena || hora < CORTES_DE_HORA.desayuno) return "cena";
  if (hora >= CORTES_DE_HORA.merienda) return "merienda";
  if (hora >= CORTES_DE_HORA.almuerzo) return "almuerzo";
  return "desayuno";
}

/** Copia las anotaciones de un dia (o de un momento) sobre otro, con ids nuevos. Suma, no reemplaza. */
export function copiarAnotaciones(
  origen: Anotacion[],
  destino: Anotacion[],
  momento?: Momento,
): { anotaciones: Anotacion[]; ids: string[] } {
  const copias = origen.filter((a) => !momento || a.momento === momento).map((a) => ({ ...a, id: nuevoId() }));
  return { anotaciones: [...destino, ...copias], ids: copias.map((c) => c.id) };
}

export const DIAS_DE_RECIENTES = 30;
export const MAX_RECIENTES = 8;
export const MAX_FRECUENTES = 8;

export type Reciente = { clave: string; anotacion: Anotacion; dias: number };

/** Un alimento se identifica por origen y codigo, o por origen y nombre. */
export function claveDeAlimento(a: Anotacion): string {
  return `${a.origen}|${a.codigo ?? a.nombre.toLowerCase()}`;
}

const tiempoDelId = (id: string) => parseInt(id.split("-")[0], 36) || 0;

/** Los ultimos y los mas usados de los ultimos 30 dias, con los gramos de la ultima vez. */
export function recientesYFrecuentes(dias: Dias, hoy: string): { recientes: Reciente[]; frecuentes: Reciente[] } {
  const desde = correrDia(hoy, -(DIAS_DE_RECIENTES - 1));
  const vistas = Object.entries(dias)
    .filter(([fecha]) => fecha >= desde && fecha <= hoy)
    .flatMap(([fecha, lista]) => lista.map((anotacion, i) => ({ fecha, anotacion, i })))
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || tiempoDelId(b.anotacion.id) - tiempoDelId(a.anotacion.id) || b.i - a.i);
  const porClave = new Map<string, Reciente & { fechas: Set<string> }>();
  for (const { fecha, anotacion } of vistas) {
    const clave = claveDeAlimento(anotacion);
    const ya = porClave.get(clave);
    if (ya) ya.fechas.add(fecha);
    else porClave.set(clave, { clave, anotacion, dias: 1, fechas: new Set([fecha]) });
  }
  // El Map conserva el orden de la primera vez vista: de la mas reciente a la mas vieja.
  const todos = [...porClave.values()].map((r) => ({ clave: r.clave, anotacion: r.anotacion, dias: r.fechas.size }));
  const recientes = todos.slice(0, MAX_RECIENTES);
  const usadas = new Set(recientes.map((r) => r.clave));
  const frecuentes = todos
    .map((r, orden) => ({ r, orden }))
    .filter(({ r }) => !usadas.has(r.clave) && r.dias >= 2)
    .sort((a, b) => b.r.dias - a.r.dias || a.orden - b.orden)
    .slice(0, MAX_FRECUENTES)
    .map(({ r }) => r);
  return { recientes, frecuentes };
}

export type Nutriente = "kcal" | "proteinas";
export const DIAS_DE_SEMANA = 7;
export const DIAS_DE_MES = 30;

export type Semana = { filas: { fecha: string; valor: number | null }[]; promedio: number | null; anotados: number };

/** Los `cantidad` dias que terminan en `hasta`; un dia sin anotaciones es null, no cero. */
export function periodo(dias: Dias, hasta: string, nutriente: Nutriente, cantidad: number): Semana {
  const filas = Array.from({ length: cantidad }, (_, i) => {
    const fecha = correrDia(hasta, i - (cantidad - 1));
    const lista = dias[fecha] ?? [];
    return { fecha, valor: lista.length > 0 ? totalDelDia(lista)[nutriente] : null };
  });
  const anotados = filas.filter((f) => f.valor !== null);
  const promedio = anotados.length ? anotados.reduce((s, f) => s + (f.valor as number), 0) / anotados.length : null;
  return { filas, promedio, anotados: anotados.length };
}

/** Los 7 dias que terminan en `hasta`. */
export function semana(dias: Dias, hasta: string, nutriente: Nutriente): Semana {
  return periodo(dias, hasta, nutriente, DIAS_DE_SEMANA);
}

/** Los dias seguidos con anotaciones que terminan hoy; si hoy todavia no anotaste, que terminan ayer. */
export function diasSeguidos(dias: Dias, hoy: string): number {
  let fecha = (dias[hoy] ?? []).length > 0 ? hoy : correrDia(hoy, -1);
  let cuenta = 0;
  while ((dias[fecha] ?? []).length > 0) {
    cuenta += 1;
    fecha = correrDia(fecha, -1);
  }
  return cuenta;
}

/** "Esta semana promediaste 132 g de proteína, 8 menos que tu meta (5 días anotados)". */
export function fraseDeSemana(s: Semana, nutriente: Nutriente, meta?: number, cuando = "esta semana"): string {
  if (s.promedio === null) return `Todavía no anotaste nada ${cuando}`;
  const unidad = nutriente === "kcal" ? "kcal" : "g de proteína";
  const redondo = nutriente === "kcal" ? Math.round(s.promedio) : Math.round(s.promedio * 10) / 10;
  const numero = (n: number) => (nutriente === "kcal" ? formatearNumero(n) : formatearValor(n));
  const dias = `${s.anotados} ${s.anotados === 1 ? "día anotado" : "días anotados"}`;
  let frase = `${cuando.charAt(0).toUpperCase()}${cuando.slice(1)} promediaste ${numero(redondo)} ${unidad}`;
  if (meta) {
    const diferencia = Math.round((meta - redondo) * 10) / 10;
    if (diferencia > 0) frase += `, ${numero(diferencia)} menos que tu meta`;
    else if (diferencia < 0) frase += `, ${numero(-diferencia)} más que tu meta`;
    else frase += ", justo tu meta";
  }
  return `${frase} (${dias})`;
}

/* El costo de lo que se come (openspec cuanto-te-cuesta-comer). */

/** El kilo que se acepta en "Tu precio". */
export const PRECIO_KG_MINIMO = 100;
export const PRECIO_KG_MAXIMO = 200000;
export const MOTIVO_PRECIO = `El kilo va de ${formatearPesos(PRECIO_KG_MINIMO)} a ${formatearPesos(PRECIO_KG_MAXIMO)}.`;
/** Con menos de esta parte de las anotaciones con precio, el total del dia es parcial. */
export const UMBRAL_DE_PARCIAL = 0.5;

/** Un entero de $ 100 a $ 200.000, o null. */
export function leerPrecioKg(texto: string): number | null {
  const limpio = texto.trim().replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(limpio)) return null;
  const precio = Number(limpio);
  return precio >= PRECIO_KG_MINIMO && precio <= PRECIO_KG_MAXIMO ? precio : null;
}

/**
 * Los gramos que se pagaron: en una fruta o verdura, con la cascara; en un corte
 * anotado cocido, el peso crudo segun la proteina (que no se pierde al cocinar);
 * en una presa, ademas, el hueso. Sin el dato, los gramos tal cual.
 */
export function gramosComprados(a: Pick<Anotacion, "gramos" | "estado" | "por100" | "rinde">): number {
  const { desperdicio, proteinaCruda, hueso } = a.rinde ?? {};
  if (desperdicio !== undefined && desperdicio >= 0 && desperdicio < 100 && a.estado !== "cocido") return a.gramos / (1 - desperdicio / 100);
  const cocida = a.por100.proteinas;
  const carne = a.estado === "cocido" && proteinaCruda && proteinaCruda > 0 && cocida > 0 ? (a.gramos * cocida) / proteinaCruda : a.gramos;
  return hueso !== undefined && hueso > 0 && hueso < 100 ? carne / (1 - hueso / 100) : carne;
}

/** El rinde de un alimento de las bases, para todos los que anotan. */
export function rindeDe(
  alimento: { crudo: { proteinas?: number }; hueso?: number; desperdicio?: { porcentaje: number } },
  tipo: "corte" | "fresco",
): Rinde | undefined {
  const rinde: Rinde =
    tipo === "corte"
      ? { proteinaCruda: alimento.crudo.proteinas, ...(alimento.hueso ? { hueso: alimento.hueso } : {}) }
      : alimento.desperdicio
        ? { desperdicio: alimento.desperdicio.porcentaje }
        : {};
  return Object.values(rinde).some((v) => v !== undefined) ? rinde : undefined;
}

/**
 * Suma el hueso a una anotacion de un corte que no lo tenia: solo para una copia
 * nueva o un precio que se carga ahora. Lo guardado no se recalcula solo.
 */
export function conHueso(a: Anotacion, cortes: Corte[]): Anotacion {
  if (a.origen !== "corte" || a.rinde?.hueso !== undefined) return a;
  const hueso = cortes.find((c) => c.nombre === a.nombre)?.hueso;
  return hueso ? { ...a, rinde: { ...a.rinde, hueso } } : a;
}

/** Que incluyen los gramos pagados, para decirlo al lado. */
export function detalleDePagados(a: Pick<Anotacion, "estado" | "por100" | "rinde">): string {
  const hueso = (a.rinde?.hueso ?? 0) > 0;
  if (conversionDeCocido(a)) return hueso ? "crudo y con hueso, según la proteína" : "crudo, según la proteína";
  return hueso ? "con hueso" : "con cáscara";
}

/** Si el cocido se pudo llevar a crudo (para decirlo en el detalle). */
export function conversionDeCocido(a: Pick<Anotacion, "estado" | "por100" | "rinde">): boolean {
  return a.estado === "cocido" && (a.rinde?.proteinaCruda ?? 0) > 0 && a.por100.proteinas > 0;
}

/** Lo que cuesta la anotacion, o null si no tiene precio. */
export function costoDeAnotacion(a: Anotacion): number | null {
  return a.costo ? (a.costo.precio_kg * gramosComprados(a)) / 1000 : null;
}

export function costoDeLista(lista: Anotacion[]): { costo: number; proteinas: number; conPrecio: number; total: number; mayor: { anotacion: Anotacion; costo: number } | null } {
  let costo = 0;
  let proteinas = 0;
  let conPrecio = 0;
  let mayor: { anotacion: Anotacion; costo: number } | null = null;
  for (const anotacion of lista) {
    const c = costoDeAnotacion(anotacion);
    if (c === null) continue;
    conPrecio += 1;
    costo += c;
    proteinas += valoresPorGramos(anotacion.por100, anotacion.gramos).proteinas;
    if (!mayor || c > mayor.costo) mayor = { anotacion, costo: c };
  }
  return { costo, proteinas, conPrecio, total: lista.length, mayor };
}

export const formatearCosto = (valor: number) => formatearPesos(Math.round(valor));

const DIAS_DE_LA_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

/** "hoy", "ayer", "el martes" o "el 3 de diciembre". */
export function cuandoFue(fecha: string, hoy: string): string {
  if (fecha === hoy) return "hoy";
  if (fecha === correrDia(hoy, -1)) return "ayer";
  if (fecha < correrDia(hoy, -6) || fecha > hoy) return `el ${fechaEnPalabras(fecha)}`;
  const [anio, mes, dia] = fecha.split("-").map(Number);
  return `el ${DIAS_DE_LA_SEMANA[new Date(anio, mes - 1, dia).getDay()]}`;
}

/** De donde salio el precio de una anotacion. */
export function textoDelCosto(costo: CostoGuardado, hoy: string): string {
  if (costo.fuente === "ticket") return ["precio de tu ticket", costo.cadena, costo.fecha && cuandoFue(costo.fecha, hoy)].filter(Boolean).join(", ");
  if (costo.fuente === "sepa") return costo.cadena ? `precio de ${costo.cadena} en tu zona` : "precio del súper";
  return "tu precio";
}

/** "Comer hoy te costó $ 6.300 (9 de 10 con precio). 10 g de proteína: $ 525. Lo que más costó: nalga, $ 2.800". */
export function fraseDelCosto(lista: Anotacion[], cuando = "hoy"): string | null {
  const { costo, proteinas, conPrecio, total, mayor } = costoDeLista(lista);
  if (conPrecio === 0) return null;
  const partes = [
    conPrecio < total * UMBRAL_DE_PARCIAL
      ? `Total parcial: solo ${conPrecio} de ${total} anotaciones tienen precio y suman ${formatearCosto(costo)}`
      : `Comer ${cuando} te costó ${formatearCosto(costo)} (${conPrecio} de ${total} con precio)`,
  ];
  if (proteinas > 0) partes.push(`10 g de proteína: ${formatearCosto((costo / proteinas) * 10)}`);
  if (mayor) partes.push(`Lo que más costó: ${mayor.anotacion.nombre}, ${formatearCosto(mayor.costo)}`);
  return `${partes.join(". ")}`;
}

/** El costo promedio de los dias de los ultimos `cantidad` que tienen anotaciones con precio. */
export function costoDelPeriodo(dias: Dias, hasta: string, cantidad: number): { promedio: number | null; dias: number } {
  const costos = Array.from({ length: cantidad }, (_, i) => costoDeLista(dias[correrDia(hasta, i - (cantidad - 1))] ?? []))
    .filter((c) => c.conPrecio > 0)
    .map((c) => c.costo);
  return { promedio: costos.length ? costos.reduce((s, c) => s + c, 0) / costos.length : null, dias: costos.length };
}

/** El costo promedio de los dias de la semana que tienen anotaciones con precio. */
export function costoDeLaSemana(dias: Dias, hasta: string): { promedio: number | null; dias: number } {
  return costoDelPeriodo(dias, hasta, DIAS_DE_SEMANA);
}

export function fraseDeCostoSemanal(s: { promedio: number | null; dias: number }): string | null {
  if (s.promedio === null) return null;
  return `Comer te costó ${formatearCosto(s.promedio)} por día en promedio (${s.dias} ${s.dias === 1 ? "día" : "días"} con precio)`;
}


/* Foto del plato precisa (openspec foto-del-plato-precisa). */

/** Tus porciones: cuantas correcciones hacen falta, cuantas se recuerdan y el tope del factor. */
export const CORRECCIONES_MINIMAS = 3;
export const CORRECCIONES_RECORDADAS = 10;
export const FACTOR_MINIMO = 0.5;
export const FACTOR_MAXIMO = 2;
/** Una comida "de siempre" por repeticion: veces en los ultimos dias. */
export const VECES_DE_SIEMPRE = 3;
export const DIAS_DE_SIEMPRE = 30;

/** Por alimento (la clave del catalogo), las ultimas razones entre los gramos confirmados y los estimados. */
export type Razones = Record<string, number[]>;

function mediana(numeros: number[]): number {
  const orden = [...numeros].sort((a, b) => a - b);
  const medio = Math.floor(orden.length / 2);
  return orden.length % 2 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2;
}

/** Suma una correccion: lo que la persona dejo sobre lo que estimo la foto. Ignora lo que no sirve. */
export function sumarRazon(razones: Razones, clave: string, estimados: number, confirmados: number): Razones {
  if (!(estimados > 0) || !(confirmados > 0) || !Number.isFinite(estimados) || !Number.isFinite(confirmados)) return razones;
  const anteriores = razones[clave] ?? [];
  return { ...razones, [clave]: [...anteriores, confirmados / estimados].slice(-CORRECCIONES_RECORDADAS) };
}

/** Cuanto corrige la persona cada alimento: la mediana de las ultimas razones, entre 0,5 y 2, y solo con 3 correcciones o mas. */
export function factoresDePorcion(razones: Razones): Record<string, number> {
  const factores: Record<string, number> = {};
  for (const [clave, lista] of Object.entries(razones)) {
    const validas = lista.filter((r) => Number.isFinite(r) && r > 0).slice(-CORRECCIONES_RECORDADAS);
    if (validas.length < CORRECCIONES_MINIMAS) continue;
    factores[clave] = Math.min(FACTOR_MAXIMO, Math.max(FACTOR_MINIMO, mediana(validas)));
  }
  return factores;
}

export type ParteDeSiempre = { nombre: string; gramos: number };
export type ComidaDeSiempre = { nombre: string; partes: ParteDeSiempre[]; origen: "guardada" | "frecuente" };

const conjunto = (nombres: string[]) => [...new Set(nombres.map(normalizar))].sort().join("|");

/**
 * Si las partes leidas son una comida guardada o una combinacion repetida (3 veces
 * en 30 dias, en el mismo momento del dia), la devuelve con los gramos de siempre.
 * Se compara por el nombre de las partes y se hace en el telefono.
 */
export function coincidenciaDeSiempre(nombres: string[], guardadas: ComidaGuardada[], dias: Dias, hoy: string): ComidaDeSiempre | null {
  const actual = conjunto(nombres);
  if (nombres.length === 0 || new Set(nombres.map(normalizar)).size !== nombres.length) return null;
  for (const guardada of guardadas) {
    if (guardada.partes.length === nombres.length && conjunto(guardada.partes.map((p) => p.nombre)) === actual) {
      return { nombre: guardada.nombre, partes: guardada.partes.map((p) => ({ nombre: p.nombre, gramos: p.gramos })), origen: "guardada" };
    }
  }
  const desde = correrDia(hoy, -(DIAS_DE_SIEMPRE - 1));
  const veces = new Map<string, { fecha: string; partes: ParteDeSiempre[] }[]>();
  for (const [fecha, anotaciones] of Object.entries(dias)) {
    if (fecha < desde || fecha > hoy) continue;
    const porMomento = new Map<string, Anotacion[]>();
    for (const a of anotaciones) porMomento.set(a.momento ?? "", [...(porMomento.get(a.momento ?? "") ?? []), a]);
    for (const grupo of porMomento.values()) {
      if (grupo.length !== nombres.length) continue;
      const clave = conjunto(grupo.map((a) => a.nombre));
      veces.set(clave, [...(veces.get(clave) ?? []), { fecha, partes: grupo.map((a) => ({ nombre: a.nombre, gramos: a.gramos })) }]);
    }
  }
  const repetidas = veces.get(actual);
  if (!repetidas || repetidas.length < VECES_DE_SIEMPRE) return null;
  const ultima = repetidas.reduce((a, b) => (b.fecha > a.fecha ? b : a));
  return { nombre: ultima.partes.map((p) => p.nombre).join(" y "), partes: ultima.partes, origen: "frecuente" };
}

/** Lo minimo de una parte para aplicar el efecto de una respuesta. */
export type ParteAjustable = { estado: "crudo" | "cocido"; gramos: string; gramosModelo?: number };

/** Aplica el efecto de una respuesta a una parte: estado o gramos. "sumar" y "nada" no la cambian. */
export function aplicarEfectoAParte<T extends ParteAjustable>(parte: T, efecto: EfectoDePregunta): T {
  if (efecto.tipo === "estado") return { ...parte, estado: efecto.estado };
  if (efecto.tipo === "factor") {
    const actual = leerGramos(parte.gramos);
    if (!actual) return parte;
    const nuevos = Math.min(GRAMOS_MAXIMOS, Math.max(GRAMOS_MINIMOS, Math.round(actual * efecto.factor)));
    // Lo que cambia una respuesta no es una correccion de la persona: no cuenta para aprender sus porciones.
    return { ...parte, gramos: String(nuevos), gramosModelo: parte.gramosModelo === undefined ? undefined : parte.gramosModelo * (nuevos / actual) };
  }
  return parte;
}
