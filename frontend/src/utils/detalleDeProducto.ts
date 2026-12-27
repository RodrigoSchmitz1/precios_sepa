/*
  El detalle de un producto (openspec detalle-de-producto). Una sola cuenta arma
  toda la pantalla: el precio de arriba, las filas con lo que se paga de mas, el
  titulo, lo plegado y la frase para compartir. Asi ninguna parte puede
  contradecir a otra. El precio de arriba es la base de todas las barras.

  Que caso es (con zona o sin ella, casi lo mismo, una sola cadena...) lo sigue
  decidiendo titularDelProducto, y que ofertas convienen, promosQueConvienen.
*/
import type { Gasto, PrecioEnCadena, ProductoDetalle, PromoCerca } from "../types";
import { etiquetaFechaPrecio } from "./cadenasDeOtroDia";
import { nombrarCadenas } from "./formatosDeCadena";
import { fechaCorta, formatearPesos } from "./formato";
import { PREFIJO_EJEMPLO } from "./gastosDeEjemplo";
import { esDeTiendaOnline, TEXTO_TIENDA_ONLINE } from "./origenPrecio";
import { direccionPromo, promosQueConvienen, textoVigencia } from "./promosCerca";
import { listarConY } from "./texto";
import { DIFERENCIA_CASI_IGUAL_PCT, titularDelProducto } from "./titularProducto";

/** Con menos sucursales que esto, la fila dice cuantas son (como en la API). */
export const SUCURSALES_MINIMAS = 3;
/** Sin zona se ven las filas mas baratas; el resto va plegado. */
export const FILAS_SIN_ZONA = 6;
/** La barra mas larga vale al menos esto del precio de arriba: un 2% se ve como un 2%. */
export const ESCALA_MINIMA = 0.35;
export const PROMOS_EN_EL_DETALLE = 3;

export type Cambio = { texto: string; sube: boolean };

export type Fila = {
  clave: string;
  cadenas: string[];
  nombre: string;
  precio: number;
  creible: boolean;
  /** La fila que conviene: va destacada. */
  gana: boolean;
  /** Cuantos pesos mas que el de arriba; null si no hay nada que comparar. */
  masCaro: number | null;
  /** La barra, de 0 a 1 contra la escala de la lista. */
  barra: number;
  notas: string[];
  cambios: Cambio[];
};

export type Caso = "no_en_zona" | "sin_creible_en_zona" | "una_cadena" | "igual" | "casi_igual" | "diferencia" | "sin_respaldo";

export type Detalle = {
  alcance: "zona" | "pais";
  caso: Caso;
  arriba: {
    precio: number;
    /** Las cadenas de ese precio. */
    cadenas: string[];
    /** La oferta, si el precio de arriba es el de una. */
    promo: PromoCerca | null;
    /** Con zona, pero el precio es el mas bajo del pais. */
    delPais: boolean;
  };
  titulo: string;
  filas: Fila[];
  resto: Fila[];
  otrasOfertas: PromoCerca[];
  /** El super mas barato, a precio de lista: contra el se comparan los mayoristas. */
  precioSuper: number;
  deZona: boolean;
};

type Opciones = {
  /** Las cadenas de la zona (cadenasDelDetalle), o null sin zona. */
  cadenasZona: Set<string> | null;
  promos?: PromoCerca[] | null;
  tiendaOnline?: Set<string>;
};

type Grupo = { precios: PrecioEnCadena[]; tienda: boolean };

/**
 * Las cadenas con exactamente el mismo precio van juntas, sean o no de la misma
 * empresa. No se juntan un precio creible con uno que no lo es, precios de
 * fechas distintas, ni un super con una farmacia o una tienda online. De menor a
 * mayor, con los no creibles al final.
 */
export function agruparPorPrecio(precios: PrecioEnCadena[], tiendaOnline: Set<string> = new Set()): Grupo[] {
  const grupos = new Map<string, Grupo>();
  for (const p of precios) {
    const tienda = esDeTiendaOnline(p.cadena, tiendaOnline);
    const clave = [Math.round(p.precio_mediano * 100), p.precio_creible, p.fecha_precio ?? "", !!p.farmacia, tienda].join("|");
    const grupo = grupos.get(clave);
    if (grupo) grupo.precios.push(p);
    else grupos.set(clave, { precios: [p], tienda });
  }
  return [...grupos.values()].sort(
    (a, b) =>
      Number(b.precios[0].precio_creible) - Number(a.precios[0].precio_creible) ||
      a.precios[0].precio_mediano - b.precios[0].precio_mediano,
  );
}

/** Que cadenas de la fila cambiaron de precio. Sin nombres solo si es el mismo cambio en todas. */
function cambiosDe(precios: PrecioEnCadena[]): Cambio[] {
  const porCambio = new Map<string, { sube: boolean; pct: number; fecha: string; cadenas: string[] }>();
  for (const p of precios) {
    if (!p.cambio) continue;
    const sube = p.cambio.pct > 0;
    const pct = Math.round(Math.abs(p.cambio.pct));
    const clave = `${sube}|${pct}|${p.cambio.fecha}`;
    const grupo = porCambio.get(clave) ?? { sube, pct, fecha: p.cambio.fecha, cadenas: [] };
    grupo.cadenas.push(p.cadena);
    porCambio.set(clave, grupo);
  }
  return [...porCambio.values()].map(({ sube, pct, fecha, cadenas }) => {
    const todas = cadenas.length === precios.length;
    const varias = !todas && cadenas.length > 1;
    const verbo = sube ? (varias ? "subieron" : "subió") : varias ? "bajaron" : "bajó";
    const frase = todas ? verbo.charAt(0).toUpperCase() + verbo.slice(1) : `${listarConY(cadenas)} ${verbo}`;
    return { texto: `${frase} ${pct}% el ${fechaCorta(fecha)}`, sube };
  });
}

function fila({ precios, tienda }: Grupo, fechaDatos: string): Fila {
  const [primero] = precios;
  const cadenas = precios.map((p) => p.cadena);
  const sucursales = precios.reduce((s, p) => s + p.sucursales, 0);
  const otroDia = etiquetaFechaPrecio(primero.fecha_precio, fechaDatos);
  const notas = [
    primero.farmacia ? "farmacia" : "",
    tienda ? TEXTO_TIENDA_ONLINE : "",
    sucursales < SUCURSALES_MINIMAS ? `${sucursales} ${sucursales === 1 ? "sucursal" : "sucursales"} en el país` : "",
    otroDia ?? "",
    primero.precio_creible ? "" : "fuera de la comparación: puede estar mal cargado",
  ].filter(Boolean);
  return {
    clave: `${cadenas.join("|")}|${primero.precio_mediano}`,
    cadenas,
    nombre: listarConY(cadenas),
    precio: primero.precio_mediano,
    creible: primero.precio_creible,
    gana: false,
    masCaro: null,
    barra: 0,
    notas,
    cambios: cambiosDe(precios),
  };
}

export function detalleDeProducto(p: ProductoDetalle, { cadenasZona, promos, tiendaOnline }: Opciones): Detalle {
  const t = titularDelProducto(p, cadenasZona);
  const alcance = t.alcance;
  const deZona = alcance === "zona" && t.tipo !== "no_en_zona" && t.tipo !== "sin_creible_en_zona";
  const enZona = cadenasZona ? p.precios.filter((x) => cadenasZona.has(x.cadena)) : p.precios;
  const fuera = cadenasZona ? p.precios.filter((x) => !cadenasZona.has(x.cadena)) : [];
  const precioLista = t.cifras.precio;

  const conviene = cadenasZona ? promosQueConvienen(promos ?? undefined, deZona ? precioLista : undefined) : [];
  const ofertas = [...conviene].sort((a, b) => a.precio_promo - b.precio_promo);
  const farmacias = new Set(p.precios.filter((x) => x.farmacia).map((x) => x.cadena));
  // La que gana: de un super, de una sola unidad y por debajo del precio de la zona.
  const promo = deZona
    ? (ofertas.find((o) => !o.requiere_compra_multiple && !o.mayorista && !farmacias.has(o.cadena)) ?? null)
    : null;
  const otrasOfertas = ofertas.filter((o) => o !== promo).slice(0, PROMOS_EN_EL_DETALLE - (promo ? 1 : 0));

  const precio = promo ? promo.precio_promo : precioLista;
  // La cadena de la oferta aparece una sola vez, en la fila de la oferta.
  const listados = promo ? enZona.filter((x) => x.cadena !== promo.cadena) : enZona;
  const vacia = t.tipo === "no_en_zona";
  const todas = vacia ? [] : agruparPorPrecio(listados, tiendaOnline).map((g) => fila(g, p.fecha_datos));
  const creibles = todas.filter((f) => f.creible);
  const caro = creibles.length ? Math.max(...creibles.map((f) => f.precio)) : precio;
  const dif = Math.max(0, caro - precio);
  const casi = (dif / precio) * 100 < DIFERENCIA_CASI_IGUAL_PCT;

  let caso: Caso;
  if (t.tipo === "no_en_zona" || t.tipo === "sin_creible_en_zona" || t.tipo === "sin_respaldo") caso = t.tipo;
  else if (promo) caso = creibles.length === 0 ? "una_cadena" : casi ? "casi_igual" : "diferencia";
  else caso = t.tipo;

  const escala = Math.max(ESCALA_MINIMA * precio, dif);
  const comparable = caso !== "sin_creible_en_zona";
  const medidas = todas.map((f) => {
    const masCaro = comparable && f.creible && f.precio > precio ? f.precio - precio : null;
    return {
      ...f,
      gana: !promo && caso === "diferencia" && f.creible && f.precio === precio,
      masCaro,
      barra: masCaro === null ? 0 : masCaro / escala,
    };
  });

  if (promo) {
    medidas.unshift({
      clave: "oferta",
      cadenas: [promo.cadena],
      nombre: promo.cadena,
      precio,
      creible: true,
      gana: caso === "diferencia",
      masCaro: null,
      barra: 0,
      notas: [`Con la oferta en ${direccionPromo(promo)}`],
      cambios: [],
    });
  }

  const filas = cadenasZona ? medidas : medidas.slice(0, FILAS_SIN_ZONA);
  const resto = cadenasZona ? agruparPorPrecio(fuera, tiendaOnline).map((g) => fila(g, p.fecha_datos)) : medidas.slice(FILAS_SIN_ZONA);
  // Sin zona, o sin un precio creible cerca, el precio de arriba es el mas bajo del pais.
  const delPais = alcance === "zona" && !deZona;
  const cadenasArriba = promo
    ? [promo.cadena]
    : (deZona ? enZona : p.precios).filter((x) => x.precio_creible && x.precio_mediano === precio).map((x) => x.cadena);

  const caras = creibles.filter((f) => f.precio === caro).flatMap((f) => f.cadenas);
  const titulo =
    caso === "diferencia"
      ? promo
        ? "Cuánto más pagás en otro súper"
        : `En ${nombrarCadenas(caras)} pagás ${formatearPesos(dif)} más`
      : caso === "casi_igual"
        ? `Sale casi lo mismo en todos: ${formatearPesos(dif)} de diferencia`
        : caso === "igual"
          ? "Sale lo mismo en todas"
          : caso === "sin_respaldo"
            ? "Cuánto sale en cada súper"
            : "Cerca tuyo";

  return {
    alcance,
    caso,
    arriba: {
      precio,
      cadenas: cadenasArriba.length ? cadenasArriba : p.precios.filter((x) => x.precio_mediano === precio).map((x) => x.cadena),
      promo,
      delPais,
    },
    titulo,
    filas,
    resto,
    otrasOfertas,
    precioSuper: deZona ? precioLista : p.precio_mas_bajo,
    deZona,
  };
}

/** "a 100 m", "a 1,2 km". */
export function textoDistancia(km: number): string {
  if (km < 0.95) return `a ${Math.max(1, Math.round(km * 10)) * 100} m`;
  return `a ${km.toLocaleString("es-AR", { maximumFractionDigits: 1 })} km`;
}

/** La frase que acompaña el link: el producto, el precio de arriba y donde esta.
 *  Quien la recibe no esta "cerca": se dice la zona de quien comparte. */
export function fraseParaCompartir(nombre: string, d: Detalle, zona: string | null): string {
  const precio = formatearPesos(d.arriba.precio);
  const quien = nombrarCadenas(d.arriba.cadenas);
  const { promo } = d.arriba;
  if (promo) {
    const vigencia = textoVigencia(promo);
    return `${nombre}: oferta de ${precio} en ${quien} (${direccionPromo(promo)})${vigencia ? `, ${vigencia}` : ""}`;
  }
  if (!d.deZona || !zona) return `${nombre}: ${precio} en ${quien}, el más bajo del país`;
  if (d.caso === "una_cadena") return `${nombre}: ${precio} en ${quien}, la única cadena que informa su precio cerca de ${zona}`;
  if (d.caso === "igual") return `${nombre}: ${precio} en todos los súper cerca de ${zona}`;
  if (d.caso === "casi_igual") return `${nombre}: ${precio} en ${quien} y casi lo mismo en los demás, cerca de ${zona}`;
  return `${nombre}: ${precio} en ${quien}, el más bajo cerca de ${zona}`;
}

/* ---------- lo que salio la ultima vez ---------- */

export const DIAS_DE_LA_ULTIMA_COMPRA = 90;

export type UltimaCompra = {
  precio: number;
  cadena: string;
  fecha: string;
  /** El ticket tiene descuentos que no dicen a que producto son. */
  conDescuentos: boolean;
  /** Cuanto menos sale hoy, solo si sale menos. */
  menos: number | null;
};

/** Dias entre dos "AAAA-MM-DD", sin husos. */
function diasEntre(desde: string, hasta: string): number {
  const utc = (f: string) => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10)));
  return Math.round((utc(hasta) - utc(desde)) / 86_400_000);
}

/**
 * La compra mas reciente del producto en los ultimos 90 dias: de un ticket con
 * foto o de una compra online que no sea estimada. No cuentan los productos por
 * peso ni el mes de ejemplo. Si el precio es menos de la mitad o mas del doble
 * del de hoy puede ser un error de lectura, y no se dice nada.
 */
export function ultimaCompra(gastos: Gasto[], idProducto: string, hoy: string, precioHoy: number): UltimaCompra | null {
  const compras = gastos
    .filter((g) => (g.origen === "foto" || (g.origen === "online" && !g.estimado)) && !g.id.startsWith(PREFIJO_EJEMPLO))
    .filter((g) => diasEntre(g.fecha, hoy) <= DIAS_DE_LA_ULTIMA_COMPRA)
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  for (const g of compras) {
    const lineas = g.lineas.filter((l) => l.id_producto === idProducto && l.cantidad > 0 && Number.isInteger(l.cantidad));
    if (lineas.length === 0) continue;
    const precio = lineas.reduce((s, l) => s + l.importe, 0) / lineas.reduce((s, l) => s + l.cantidad, 0);
    if (!(precio >= precioHoy / 2 && precio <= precioHoy * 2)) return null;
    return {
      precio,
      cadena: g.cadena,
      fecha: g.fecha,
      conDescuentos: g.descuentos.length > 0,
      menos: precioHoy < precio ? precio - precioHoy : null,
    };
  }
  return null;
}
