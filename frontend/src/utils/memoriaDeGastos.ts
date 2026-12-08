/*
  Carga rapida en Mis gastos (openspec carga-rapida-en-gastos, D1 y D3).

  La memoria de "Edenor fue Servicios" sale de los gastos guardados: no hay una
  clave aparte que sincronizar ni borrar, y en un hogar el otro telefono aprende
  con los gastos que le llegan.
*/
import type { Gasto } from "../types";
import { normalizarNombre } from "./rubrosNoSuper";

/** Los super que el campo sugiere aunque nunca se hayan anotado. */
export const SUPERS_CONOCIDOS = ["Carrefour", "Coto", "Día", "Jumbo", "Disco", "Vea", "Changomas", "La Anónima", "Cooperativa Obrera", "Chino del barrio"];

/** El rubro del super en el formulario y en la memoria. */
export const SUPER = "super";

export type Recuerdo = {
  /** SUPER o la clave del rubro. */
  rubro: string;
  /** El texto como se escribio la ultima vez. */
  texto: string;
  /** El monto del ultimo gasto; null para un super conocido que nunca se anoto. */
  total: number | null;
};

/** Sin mayusculas, sin tildes y sin espacios de mas: la misma regla que los nombres de rubro. */
export const normalizarTexto = normalizarNombre;

/** El texto con el que se recuerda un gasto: el super o el detalle. */
export function textoDelGasto(g: Gasto): string {
  return (g.rubro ? g.descripcion ?? "" : g.cadena).trim();
}

/** Texto normalizado -> lo ultimo que se anoto con ese texto. */
export function memoriaDeGastos(gastos: Gasto[]): Map<string, Recuerdo> {
  const memoria = new Map<string, Recuerdo>();
  for (const s of SUPERS_CONOCIDOS) memoria.set(normalizarTexto(s), { rubro: SUPER, texto: s, total: null });
  const ordenados = [...gastos].sort((a, b) => a.creado - b.creado);
  for (const g of ordenados) {
    const texto = textoDelGasto(g);
    const clave = normalizarTexto(texto);
    if (!clave) continue;
    memoria.set(clave, { rubro: g.rubro || SUPER, texto, total: g.total });
  }
  return memoria;
}

export function recuerdoDe(memoria: Map<string, Recuerdo>, texto: string): Recuerdo | null {
  const clave = normalizarTexto(texto);
  return clave ? memoria.get(clave) ?? null : null;
}

/** Los ultimos gastos anotados a mano, sin repetir rubro y texto. Fotos, online y fijos no. */
export function ultimosParaRepetir(gastos: Gasto[], n = 3): Gasto[] {
  const vistos = new Set<string>();
  const salida: Gasto[] = [];
  const ordenados = gastos.filter((g) => g.origen === "mano" && !g.fijo).sort((a, b) => b.creado - a.creado);
  for (const g of ordenados) {
    const clave = `${g.rubro || SUPER}|${normalizarTexto(textoDelGasto(g))}`;
    if (vistos.has(clave)) continue;
    vistos.add(clave);
    salida.push(g);
    if (salida.length >= n) break;
  }
  return salida;
}
