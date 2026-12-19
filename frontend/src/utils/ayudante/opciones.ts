import { conHueso, recientesYFrecuentes, totalDelDia, valoresPorGramos, type Valores } from "../comidas";
import type { Anotacion, Momento } from "../comidasGuardadas";
import { armarPlato, comoAnotacion, type AlimentoBase, type Parte, costoDeComer } from "./bases";
import type { Ctx } from "./contexto";
import { MENUS } from "./menus";
import { precioDe } from "./precios";
import { MAX_OPCIONES, TOLERANCIA_DE_PROTEINA } from "./reglas";

/*
  Que comer: la busqueda chica y determinista de "¿Qué ceno?" y del consejo de
  la cena (openspec ayudante-fitness). Candidatos: lo que el usuario come seguido
  y guarda, los menus que rinden y, de ultimo recurso, un corte con una guarnicion
  de frescos. No usa IA ni consultas.
*/

export type OrigenDeOpcion = "seguido" | "menu" | "corte";

export type Opcion = {
  id: string;
  nombre: string;
  origen: OrigenDeOpcion;
  /** Lo que se anota: las partes, sin id (lo pone quien anota). */
  partes: Omit<Anotacion, "id">[];
  /** "200 g de pechuga": lo que se come, para leerlo. */
  detalle: string;
  valores: Valores;
  /** Solo si todas las partes tienen precio. */
  costo: number | null;
  /** De donde sale el precio, si hay costo. */
  fuenteDelCosto?: string;
  /** Para no repetir el mismo corte o plato principal entre las opciones. */
  principal: string;
};

export type Pedido = {
  momento: Momento;
  /** null: sin tope de calorias. */
  kcalMax: number | null;
  proteinaMin: number;
};

const GUARNICION: Parte[] = [{ clave: "plato:ensalada-mixta", gramos: 150 }];
const GRUPOS_CON_CORTE_PRINCIPAL = ["Pollo", "Carne vacuna"];
const redondear = (n: number) => Math.round(n);

function costoDe(ctx: Ctx, partes: { alimento: AlimentoBase; gramos: number }[]): { costo: number; fuente: string } | null {
  let costo = 0;
  const fuentes = new Set<string>();
  for (const { alimento, gramos } of partes) {
    const precio = precioDe(alimento, ctx.fuentes, ctx.hoy);
    if (!precio) return null;
    costo += costoDeComer(alimento, gramos, precio.precio_kg);
    fuentes.add(precio.texto);
  }
  return partes.length ? { costo, fuente: [...fuentes].join(" y ") } : null;
}

function deMenu(ctx: Ctx, id: string, nombre: string, origen: OrigenDeOpcion, principal: string, partes: Parte[]): Opcion | null {
  const plato = armarPlato(ctx.bases, partes);
  if (!plato) return null;
  const costo = costoDe(ctx, plato.partes);
  return {
    id,
    nombre,
    origen,
    principal,
    partes: plato.partes.map(({ alimento, gramos }) => {
      const { id: _id, ...sin } = comoAnotacion(alimento, gramos, "");
      void _id;
      return sin;
    }),
    detalle: plato.partes.map(({ alimento, gramos }) => `${gramos} g de ${alimento.nombre.toLowerCase()}`).join(" con "),
    valores: plato.valores,
    costo: costo?.costo ?? null,
    fuenteDelCosto: costo?.fuente,
  };
}

/** Los menus que rinden de un momento, con su nutricion calculada de las bases. */
export function menusQueRinden(ctx: Ctx, momento: Momento): Opcion[] {
  return MENUS.filter((m) => (m.momentos as Momento[]).includes(momento))
    .map((m) => deMenu(ctx, m.id, m.nombre, "menu", m.id, m.partes))
    .filter((o): o is Opcion => o !== null);
}

/** Un corte (cocido) con una ensalada: el ultimo recurso. */
function cortesConGuarnicion(ctx: Ctx): Opcion[] {
  return ctx.bases.cortes
    .filter((c) => GRUPOS_CON_CORTE_PRINCIPAL.includes(c.grupo) && c.cocido)
    .map((c) => deMenu(ctx, `corte-${c.clave}`, `${c.nombre} con ensalada`, "corte", `corte:${c.clave}`, [{ clave: `corte:${c.clave}`, estado: "cocido", gramos: 150 }, ...GUARNICION]))
    .filter((o): o is Opcion => o !== null);
}

/** Lo que el usuario guardo o come seguido, con lo que anoto. */
function deSiempre(ctx: Ctx): Opcion[] {
  const guardadas = ctx.guardadas.map((g): Opcion => {
    const valores = totalDelDia(g.partes);
    return {
      id: `guardada-${g.id}`,
      nombre: g.nombre,
      origen: "seguido",
      principal: `guardada:${g.id}`,
      partes: g.partes.map((p) => conHueso(p, ctx.bases.cortes)).map(({ id: _id, ...resto }) => (void _id, resto)),
      detalle: g.partes.map((p) => `${p.gramos} g de ${p.nombre.toLowerCase()}`).join(" con "),
      valores,
      costo: null,
    };
  });
  const frecuentes = recientesYFrecuentes(ctx.dias, ctx.hoy).frecuentes.map((r): Opcion => {
    const { id: _id, ...resto } = conHueso(r.anotacion, ctx.bases.cortes);
    void _id;
    return {
      id: `frecuente-${r.clave}`,
      nombre: r.anotacion.nombre,
      origen: "seguido",
      principal: `frecuente:${r.clave}`,
      partes: [resto],
      detalle: `${r.anotacion.gramos} g`,
      valores: valoresPorGramos(r.anotacion.por100, r.anotacion.gramos),
      costo: null,
    };
  });
  return [...guardadas, ...frecuentes];
}

export type Resultado = { opciones: Opcion[]; /** false: ninguna entraba justo, se muestran las mas cercanas. */ justo: boolean };

const densidad = (o: Opcion) => (o.valores.kcal > 0 ? o.valores.proteinas / o.valores.kcal : 0);

/** Hasta 3 opciones que entren en las calorias que quedan y lleguen a la proteina pedida. */
export function queComer(ctx: Ctx, pedido: Pedido): Resultado {
  const candidatas = [...deSiempre(ctx), ...menusQueRinden(ctx, pedido.momento), ...cortesConGuarnicion(ctx)];
  const entra = (o: Opcion) => pedido.kcalMax === null || o.valores.kcal <= pedido.kcalMax;
  const llega = (o: Opcion) => o.valores.proteinas >= pedido.proteinaMin - TOLERANCIA_DE_PROTEINA;
  const rango = { seguido: 0, menu: 1, corte: 2 } as const;
  const todasConCosto = candidatas.length > 0 && candidatas.every((o) => o.costo !== null);
  const orden = (a: Opcion, b: Opcion) =>
    rango[a.origen] - rango[b.origen] || (todasConCosto ? (a.costo as number) - (b.costo as number) : 0) || densidad(b) - densidad(a) || a.id.localeCompare(b.id);
  const elegir = (lista: Opcion[]) => {
    const usadas = new Set<string>();
    const salida: Opcion[] = [];
    for (const o of [...lista].sort(orden)) {
      if (usadas.has(o.principal)) continue;
      usadas.add(o.principal);
      salida.push(o);
      if (salida.length === MAX_OPCIONES) break;
    }
    return salida;
  };
  const justas = elegir(candidatas.filter((o) => entra(o) && llega(o)));
  if (justas.length > 0) return { opciones: justas, justo: true };
  // Ninguna llega justo: las que entran en las calorias, con mas proteina primero.
  const cercanas = [...candidatas.filter(entra)].sort((a, b) => b.valores.proteinas - a.valores.proteinas || a.id.localeCompare(b.id));
  return { opciones: elegir(cercanas.slice(0, 12)), justo: false };
}

export const proteinaDe = (o: Opcion) => redondear(o.valores.proteinas);
