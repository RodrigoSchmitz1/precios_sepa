/*
  Resumen de Mis gastos por mes (openspec mis-gastos-y-barra-nueva). Los meses
  son "AAAA-MM" y se comparan como texto: nunca new Date("AAAA-MM-DD"), que en
  Argentina corre la fecha un dia.
*/
import type { Gasto } from "../types";
import { CATEGORIA_SIN_DETALLE, PREFIJO_NO_SUPER, esDelSuper, nombreRubroNoSuper } from "./gastos";
import { RUBRO_PRODUCTO_DE } from "./rubrosNoSuper";
import { formatearPesos, mesEnPalabras, porcentajeEntero } from "./formato";

export type FilaResumen = {
  nombre: string;
  total: number;
  /** Solo en la fila "Otros" por rubro: los rubros que junta. */
  detalle?: FilaResumen[];
};

export type ResumenMes = {
  mes: string;
  total: number;
  /** El total del mes anterior, o null si no hay gastos ese mes. */
  mesAnterior: number | null;
  /** Fraccion: 0,2 es un 20 % mas que el mes anterior. */
  variacion: number | null;
  /** Solo los gastos del super (gastos-compartidos). */
  porSuper: FilaResumen[];
  /** Las categorias del super y, con PREFIJO_NO_SUPER, los rubros que no son del super. */
  porCategoria: FilaResumen[];
  /** El total partido: super y otros gastos (alquiler, servicios...). */
  totalSuper: number;
  totalOtros: number;
  ahorroPromos: number;
  gastos: Gasto[];
};

export const mesDe = (fecha: string) => fecha.slice(0, 7);

export function mesAnteriorDe(mes: string): string {
  const [anio, m] = mes.split("-").map(Number);
  return m === 1 ? `${anio - 1}-12` : `${anio}-${String(m - 1).padStart(2, "0")}`;
}

/** Los meses con gastos, del mas nuevo al mas viejo. */
export function mesesConGastos(gastos: Gasto[]): string[] {
  return [...new Set(gastos.map((g) => mesDe(g.fecha)))].sort().reverse();
}

function ordenar(mapa: Map<string, number>): FilaResumen[] {
  return [...mapa.entries()]
    .map(([nombre, total]) => ({ nombre, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre));
}

/*
  Por categoria se reparte lo que se pago de verdad: cada linea suma su importe
  y los descuentos del ticket se restan en proporcion a cada categoria, asi la
  suma de las categorias da el total del ticket. Lo que no se explica con
  lineas (un ticket con lineas que faltan, o un gasto anotado a mano) va a
  "Sin detalle".
*/
export function categoriasDeGasto(gasto: Gasto): Map<string, number> {
  const mapa = new Map<string, number>();
  if (!esDelSuper(gasto)) {
    mapa.set(`${PREFIJO_NO_SUPER}${gasto.rubro}`, gasto.total);
    return mapa;
  }
  const bruto = gasto.lineas.reduce((s, l) => s + l.importe, 0);
  if (gasto.origen === "mano" || bruto <= 0) {
    mapa.set(CATEGORIA_SIN_DETALLE, gasto.total);
    return mapa;
  }
  const descuentos = gasto.descuentos.reduce((s, d) => s + d.importe, 0);
  const pagadoPorLineas = Math.min(Math.max(bruto - descuentos, 0), gasto.total);
  const factor = pagadoPorLineas / bruto;
  for (const linea of gasto.lineas) {
    mapa.set(linea.categoria, (mapa.get(linea.categoria) ?? 0) + linea.importe * factor);
  }
  const resto = gasto.total - pagadoPorLineas;
  if (resto > 0.5) mapa.set(CATEGORIA_SIN_DETALLE, (mapa.get(CATEGORIA_SIN_DETALLE) ?? 0) + resto);
  return mapa;
}

export function resumirMes(gastos: Gasto[], mes: string): ResumenMes {
  const delMes = gastos
    .filter((g) => mesDe(g.fecha) === mes)
    .sort((a, b) => (b.fecha === a.fecha ? b.creado - a.creado : b.fecha.localeCompare(a.fecha)));
  const total = delMes.reduce((s, g) => s + g.total, 0);
  const anteriores = gastos.filter((g) => mesDe(g.fecha) === mesAnteriorDe(mes));
  const mesAnterior = anteriores.length > 0 ? anteriores.reduce((s, g) => s + g.total, 0) : null;

  const porSuper = new Map<string, number>();
  const porCategoria = new Map<string, number>();
  let ahorroPromos = 0;
  let totalSuper = 0;
  for (const g of delMes) {
    if (esDelSuper(g)) {
      porSuper.set(g.cadena, (porSuper.get(g.cadena) ?? 0) + g.total);
      totalSuper += g.total;
    }
    for (const [categoria, monto] of categoriasDeGasto(g)) {
      porCategoria.set(categoria, (porCategoria.get(categoria) ?? 0) + monto);
    }
    if (g.origen === "foto") ahorroPromos += g.descuentos.reduce((s, d) => s + d.importe, 0);
  }

  return {
    mes,
    total: Math.round(total * 100) / 100,
    mesAnterior,
    variacion: mesAnterior ? total / mesAnterior - 1 : null,
    porSuper: ordenar(porSuper),
    porCategoria: ordenar(porCategoria),
    totalSuper: Math.round(totalSuper * 100) / 100,
    totalOtros: Math.round((total - totalSuper) * 100) / 100,
    ahorroPromos: Math.round(ahorroPromos * 100) / 100,
    gastos: delMes,
  };
}

/*
  El texto de "Compartir" del resumen del mes (openspec mis-gastos-para-volver).
  Sale del mismo resumen que muestra la pantalla. No nombra supers ni
  sucursales: el resumen de alguien no tiene por que decir donde compra.
*/
export function textoInformeDelMes(resumen: ResumenMes, nombreDeCategoria: (c: string) => string = (c) => c): string {
  const [anio] = resumen.mes.split("-");
  const partes = [
    resumen.totalOtros > 0
      ? `En ${mesEnPalabras(`${resumen.mes}-01`)} ${anio} gasté ${formatearPesos(resumen.total)} (${formatearPesos(resumen.totalSuper)} en el súper)`
      : `En ${mesEnPalabras(`${resumen.mes}-01`)} ${anio} gasté ${formatearPesos(resumen.total)} en el súper`,
  ];
  if (resumen.variacion != null && Math.abs(resumen.variacion) >= 0.005) {
    partes.push(`${porcentajeEntero(Math.abs(resumen.variacion))} ${resumen.variacion > 0 ? "más" : "menos"} que el mes anterior`);
  }
  const principal = resumen.porCategoria.find((f) => f.nombre !== CATEGORIA_SIN_DETALLE && !esNoSuper(f.nombre));
  if (principal) partes.push(`en el súper, donde más gasté fue ${nombreDeCategoria(principal.nombre)}`);
  if (resumen.ahorroPromos > 0) partes.push(`ahorré ${formatearPesos(resumen.ahorroPromos)} en promos`);
  return `${partes.join(", ")}. Lo llevo con Changuito.`;
}

/* Mis gastos como app (openspec mis-gastos-como-app). */

export type TramoSemana = { etiqueta: string; total: number };

function diasDelMes(mes: string): number {
  const [anio, m] = mes.split("-").map(Number);
  // Dia 0 del mes siguiente = ultimo dia de este; en UTC no hay corrimiento.
  return new Date(Date.UTC(anio, m, 0)).getUTCDate();
}

/** Cinco tramos fijos del mes (1-7, 8-14, 15-21, 22-28 y 29 al fin); el ultimo no existe en un febrero de 28. */
export function semanasDelMes(gastos: Gasto[], mes: string): TramoSemana[] {
  const fin = diasDelMes(mes);
  const tramos: TramoSemana[] = [];
  for (let desde = 1; desde <= fin; desde += 7) {
    const hasta = desde === 29 || desde + 6 >= fin ? fin : desde + 6;
    const total = gastos
      .filter((g) => mesDe(g.fecha) === mes)
      .filter((g) => {
        const dia = Number(g.fecha.slice(8, 10));
        return dia >= desde && dia <= hasta;
      })
      .reduce((s, g) => s + g.total, 0);
    tramos.push({ etiqueta: desde === hasta ? `${desde}` : `${desde}–${hasta}`, total: Math.round(total * 100) / 100 });
    if (hasta === fin) break;
  }
  return tramos;
}

/** Cuantas compras hubo en cada super entre los gastos dados. */
export function comprasPorSuper(gastos: Gasto[]): Map<string, number> {
  const mapa = new Map<string, number>();
  for (const g of gastos) if (esDelSuper(g)) mapa.set(g.cadena, (mapa.get(g.cadena) ?? 0) + 1);
  return mapa;
}

/** El total sobre los dias que pasaron: hasta hoy en el mes en curso, el mes entero si ya termino. */
export function gastoPorDia(total: number, mes: string, hoy: string): number {
  const dias = mesDe(hoy) === mes ? Number(hoy.slice(8, 10)) : diasDelMes(mes);
  return dias > 0 ? Math.round((total / dias) * 100) / 100 : 0;
}

const DIAS_SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES_CORTOS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "Hoy · 26 nov", "Ayer · 25 nov" o "Jueves 20 nov": el encabezado de un dia en Movimientos. */
export function encabezadoDeDia(fecha: string, hoy: string): string {
  const [anio, mes, dia] = fecha.split("-").map(Number);
  const corto = `${dia} ${MESES_CORTOS[mes - 1]}`;
  if (fecha === hoy) return `Hoy · ${corto}`;
  const [ah, mh, dh] = hoy.split("-").map(Number);
  const diferencia = (Date.UTC(ah, mh - 1, dh) - Date.UTC(anio, mes - 1, dia)) / 86400000;
  if (diferencia === 1) return `Ayer · ${corto}`;
  return `${DIAS_SEMANA[new Date(Date.UTC(anio, mes - 1, dia)).getUTCDay()]} ${corto}`;
}

/** Los gastos agrupados por fecha, del dia mas nuevo al mas viejo (vienen ordenados de resumirMes). */
export function porDia(gastos: Gasto[]): { fecha: string; gastos: Gasto[] }[] {
  const grupos: { fecha: string; gastos: Gasto[] }[] = [];
  for (const g of gastos) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.fecha === g.fecha) ultimo.gastos.push(g);
    else grupos.push({ fecha: g.fecha, gastos: [g] });
  }
  return grupos;
}

/* ---------------------------------------------------------------------------
   Rubros y productos del mes (openspec app-para-el-usuario). Las categorias de
   SEPA son muy finas (Yerba mate, Galletitas dulces...) y "Otras" se llevaba el
   50% de la dona. El mapa categoria -> rubro lo manda la API (/gastos/estado),
   armado con la misma taxonomia que el resto del sitio.
--------------------------------------------------------------------------- */

/** Cuantos rubros se ven; el resto va a "Otros". */
export const RUBROS_VISIBLES = 7;
export const RUBRO_OTROS = "Otros";

export type MapaRubros = Record<string, string>;

/** Una fila del resumen que es un rubro que no es del super (gastos-compartidos). */
export function esNoSuper(nombre: string): boolean {
  return nombre.startsWith(PREFIJO_NO_SUPER);
}

/** El nombre de pantalla de una fila de categoria: los rubros que no son del super por su nombre. */
export function nombreDeFila(nombre: string, nombreDeCategoria: (c: string) => string): string {
  return esNoSuper(nombre) ? nombreRubroNoSuper(nombre.slice(PREFIJO_NO_SUPER.length)) : nombreDeCategoria(nombre);
}

/** El rubro de una categoria; sin dato, "Otros". "Sin detalle" queda aparte. */
export function rubroDe(categoria: string, rubros: MapaRubros): string {
  if (categoria === CATEGORIA_SIN_DETALLE) return CATEGORIA_SIN_DETALLE;
  return rubros[categoria] ?? RUBRO_OTROS;
}

/**
 * Lo gastado por rubro: los RUBROS_VISIBLES con mas gasto y el resto en "Otros",
 * con "Sin detalle" (gastos a mano) al final. Sin mapa de rubros, las categorias
 * como hasta ahora. Carniceria y Verduleria suman en Carnes y en Verduleria y
 * frutas (tickets-de-otros-comercios).
 */
export function porRubro(porCategoria: FilaResumen[], rubros: MapaRubros | null): FilaResumen[] {
  if (!rubros || Object.keys(rubros).length === 0) return porCategoria;
  const suma = new Map<string, number>();
  let sinDetalle = 0;
  // Los rubros que no son del super van aparte, con su nombre, despues de los del super.
  const fuera: FilaResumen[] = [];
  for (const f of porCategoria) {
    if (esNoSuper(f.nombre)) {
      const deProducto = RUBRO_PRODUCTO_DE[f.nombre.slice(PREFIJO_NO_SUPER.length)];
      if (deProducto) {
        suma.set(deProducto, (suma.get(deProducto) ?? 0) + f.total);
        continue;
      }
      fuera.push({ nombre: nombreDeFila(f.nombre, (c) => c), total: f.total });
      continue;
    }
    const rubro = rubroDe(f.nombre, rubros);
    if (rubro === CATEGORIA_SIN_DETALLE) sinDetalle += f.total;
    else suma.set(rubro, (suma.get(rubro) ?? 0) + f.total);
  }
  const otrosAparte = suma.get(RUBRO_OTROS) ?? 0;
  suma.delete(RUBRO_OTROS);
  const orden = [...suma.entries()].sort((a, b) => b[1] - a[1]);
  const visibles = orden.slice(0, RUBROS_VISIBLES).map(([nombre, total]) => ({ nombre, total }));
  const agrupados: FilaResumen[] = orden.slice(RUBROS_VISIBLES).map(([nombre, total]) => ({ nombre, total }));
  const otros = otrosAparte + agrupados.reduce((s, f) => s + f.total, 0);
  // Las categorias que el mapa no conoce tambien caen en "Otros": se nombran para que el desglose cierre.
  if (otrosAparte > 0.5) agrupados.push({ nombre: "Sin clasificar", total: otrosAparte });
  return [
    ...visibles,
    ...(otros > 0.5 ? [{ nombre: RUBRO_OTROS, total: otros, detalle: agrupados }] : []),
    ...fuera,
    ...(sinDetalle > 0.5 ? [{ nombre: CATEGORIA_SIN_DETALLE, total: sinDetalle }] : []),
  ];
}

export type ProductoDelMes = {
  clave: string;
  nombre: string;
  cantidad: number;
  total: number;
  cadenas: string[];
  rubro: string;
  /** La de SEPA, si la linea esta vinculada: elige el icono cuando no hay foto. */
  categoria?: string | null;
  /** Un gasto entero de la carniceria o la verduleria, no un producto. */
  comercio?: boolean;
};

/**
 * Los productos del mes, de mayor a menor gasto. Las lineas con el mismo
 * producto de SEPA se suman como uno; las no vinculadas, por su descripcion. El
 * importe de cada linea se reparte los descuentos del ticket, igual que la dona.
 */
export function productosDelMes(gastos: Gasto[], rubros: MapaRubros): ProductoDelMes[] {
  const porClave = new Map<string, ProductoDelMes>();
  for (const g of gastos) {
    const bruto = g.lineas.reduce((s, l) => s + l.importe, 0);
    if (g.origen === "mano" || bruto <= 0) continue;
    const descuentos = g.descuentos.reduce((s, d) => s + d.importe, 0);
    const factor = Math.min(Math.max(bruto - descuentos, 0), g.total) / bruto;
    for (const l of g.lineas) {
      const clave = l.id_producto ?? `d:${l.descripcion.trim().toLowerCase()}`;
      const p = porClave.get(clave) ?? {
        clave,
        nombre: l.nombre ?? l.descripcion,
        cantidad: 0,
        total: 0,
        cadenas: [],
        rubro: rubroDe(l.categoria, rubros),
        categoria: l.categoria,
      };
      p.cantidad += l.cantidad;
      p.total += l.importe * factor;
      if (!p.cadenas.includes(g.cadena)) p.cadenas.push(g.cadena);
      porClave.set(clave, p);
    }
  }
  return [...porClave.values()].sort((a, b) => b.total - a.total);
}

/**
 * Los productos de un rubro de la dona ("Otros" junta los rubros que no se ven).
 * Con `gastos`, suma un renglon por cada gasto de la carniceria o la verduleria,
 * con el nombre del comercio.
 */
export function productosDeRubro(productos: ProductoDelMes[], rubro: string, visibles: string[], gastos: Gasto[] = []): ProductoDelMes[] {
  const comercios: ProductoDelMes[] = gastos
    .filter((g) => !!g.rubro && g.rubro in RUBRO_PRODUCTO_DE)
    .map((g) => ({
      clave: `g:${g.id}`,
      nombre: g.descripcion || nombreRubroNoSuper(g.rubro!),
      cantidad: 1,
      total: g.total,
      cadenas: [],
      rubro: RUBRO_PRODUCTO_DE[g.rubro!],
      comercio: true,
    }));
  const todos = [...productos, ...comercios].sort((a, b) => b.total - a.total);
  if (rubro === RUBRO_OTROS) return todos.filter((p) => !visibles.includes(p.rubro) || p.rubro === RUBRO_OTROS);
  return todos.filter((p) => p.rubro === rubro);
}
