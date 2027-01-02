import type { Zona } from "../utils/zona";
import type {
  RenglonInterpretado,
  PromoBancaria,
  PromoMapa,
  LugarMapa,
  SucursalMapa,
  QuienGana,
  GrupoComposicion,
  Inflacion,
  InflacionResumen,
  IncidenciaCanasta,
  AhorroPorCategoria,
  ItemCanastaIA,
  ResultadoCanastaPersonalizada,
  LocalidadOpcion,
  CanastaPorCadena,
  CategoriaCanasta,
  ProductoComparado,
  ProductoDetalle,
  ProductoSugerido,
  PromoCerca,
  ResultadoLista,
  ResultadoOptimizacion, PromosDeLista, Basico, RespuestaLecturaTicket, ResultadoDondeComprar, Vidriera, Nutriente, RankingNutricional, NutricionProducto, CortesRespuesta, FrescosRespuesta, AlimentoFresco, LecturaDePlato, ParteParaCorregir, TablaDeUsuarios, InfoDeProducto } from "../types";
import { conNombresDeCadena } from "../utils/nombres";
import type { OfertasDeSucursales, SuperAusente } from "../types";
import type { CadenasDeOtroDia } from "../utils/cadenasDeOtroDia";
import type { PreciosDeReferencia } from "../utils/ayudante/precios";

/*
  En desarrollo apunta al uvicorn local; en produccion se define VITE_API_URL al
  compilar. Vite reemplaza import.meta.env en tiempo de build, asi que el valor
  queda incrustado en el bundle: no es un secreto ni puede serlo, es la URL
  publica de la API.
*/
const API_BASE = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8000/api";

/*
  Convierte una respuesta fallida en un error que se pueda mostrar.

  Cuando la API sabe por que fallo (por ejemplo, que se alcanzo el limite diario
  de consultas a la base de datos) lo explica en "detail", y eso es lo que tiene
  que leer el visitante. "Error al traer promos: 500" no le dice nada y hace
  parecer que el sitio esta roto, cuando en realidad es un limite puesto a
  proposito para que el proyecto no genere costos.
*/
/** El cuerpo de una respuesta, con los nombres de cadena como se muestran. */
async function leerJson(respuesta: Response) {
  return conNombresDeCadena(await respuesta.json());
}

async function fallar(respuesta: Response, contexto: string): Promise<never> {
  let detalle: string | undefined;
  try {
    const cuerpo = await respuesta.json();
    if (typeof cuerpo?.detail === "string") detalle = cuerpo.detail;
  } catch {
    // El cuerpo no era JSON, por ejemplo un error del balanceador.
  }
  throw new Error(detalle ?? `${contexto} (error ${respuesta.status})`);
}

type FiltrosPromos = {
  busqueda?: string;
  provincia?: string;
  limite?: number;
};

type BoundingBox = {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
};

type FiltrosMapa = FiltrosPromos & {
  bbox?: BoundingBox;
  /** Slug del rubro: la pagina de una categoria trae solo ese rubro. */
  rubro?: string;
  /** Centro de la zona: sucursales a menos de RADIO_CERCA_KM, como la vidriera. */
  cerca?: { latitud: number; longitud: number };
};

type RespuestaMapa = {
  promos: PromoMapa[];
  hay_mas: boolean;
  /** Cada sucursal nombrada por alguna promo, una sola vez, por numero. */
  sucursales: Record<string, SucursalMapa>;
};

function armarQuery(filtros: FiltrosPromos): string {
  const params = new URLSearchParams();
  if (filtros.limite) params.set("limite", String(filtros.limite));
  if (filtros.busqueda?.trim()) params.set("busqueda", filtros.busqueda.trim());
  if (filtros.provincia) params.set("provincia", filtros.provincia);
  return params.toString();
}

export async function obtenerPromosMapa(filtros: FiltrosMapa): Promise<RespuestaMapa> {
  const params = new URLSearchParams(armarQuery(filtros));
  if (filtros.bbox) {
    params.set("lat_min", String(filtros.bbox.latMin));
    params.set("lat_max", String(filtros.bbox.latMax));
    params.set("lng_min", String(filtros.bbox.lngMin));
    params.set("lng_max", String(filtros.bbox.lngMax));
  }
  if (filtros.rubro) params.set("rubro", filtros.rubro);
  if (filtros.cerca) {
    params.set("latitud", String(filtros.cerca.latitud));
    params.set("longitud", String(filtros.cerca.longitud));
  }
  const respuesta = await fetch(`${API_BASE}/promos/mapa?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer promos del mapa");
  return leerJson(respuesta);
}

/** Lo que trae la pagina de un super: sus promos y el nombre de la cadena como lo escribe la API. */
export type RespuestaPromosSuper = RespuestaMapa & {
  cadena: string;
  con_zona: boolean;
  radio_km: number;
};

/** Todas las promos de un super que cuenta su fila de la vidriera, cerca de la
 *  zona o en todo el pais (openspec promos-de-un-super). cadena va como slug. */
export async function obtenerPromosDeUnSuper(
  cadena: string,
  filtros: FiltrosPromos & { cerca?: { latitud: number; longitud: number } },
): Promise<RespuestaPromosSuper> {
  const params = new URLSearchParams(armarQuery(filtros));
  if (filtros.cerca) {
    params.set("latitud", String(filtros.cerca.latitud));
    params.set("longitud", String(filtros.cerca.longitud));
  }
  const respuesta = await fetch(`${API_BASE}/promos/super/${encodeURIComponent(cadena)}?${params.toString()}`);
  if (respuesta.status === 404) throw new SuperNoEncontrado();
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las promos del súper");
  return leerJson(respuesta);
}

/** La direccion nombra una cadena que la API no conoce (un link viejo o mal copiado). */
export class SuperNoEncontrado extends Error {
  constructor() {
    super("No encontramos ese súper");
    this.name = "SuperNoEncontrado";
  }
}

/** La portada de Promos: promos fuertes y filas por rubro y por cadena, cerca
 *  de la zona o en todo el pais (openspec promos-navegables-y-mes-en-gastos). */
export async function obtenerVidriera(zona: Pick<Zona, "latitud" | "longitud"> | null): Promise<Vidriera> {
  const parametros = zona ? `?${new URLSearchParams({ latitud: String(zona.latitud), longitud: String(zona.longitud) })}` : "";
  const respuesta = await fetch(`${API_BASE}/promos/vidriera${parametros}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las promos");
  return leerJson(respuesta);
}

export type PedidoDeOfertas = {
  latitud: number;
  longitud: number;
  cadena?: string;
  elegidas?: string[];
  gondola?: string;
  busqueda?: string;
  productos?: string[];
};

export type PedidoDeSuperAusente = { latitud: number; longitud: number; cadena: string; elegidas?: string[]; busqueda?: string };

/** Lo de un super que dejo de publicar (openspec ultimo-precio-de-un-super-ausente). */
export async function obtenerSuperAusente(pedido: PedidoDeSuperAusente): Promise<SuperAusente> {
  const respuesta = await fetch(`${API_BASE}/promos/ausente`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pedido),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al traer sus precios");
  return leerJson(respuesta);
}

/** Las ofertas de una sucursal, por gondola (openspec ofertas-en-una-pantalla).
 *  Por POST: los productos de la persona no viajan en la direccion. */
export async function obtenerOfertasDeSucursales(pedido: PedidoDeOfertas): Promise<OfertasDeSucursales> {
  const respuesta = await fetch(`${API_BASE}/promos/sucursales`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(pedido),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las ofertas");
  return leerJson(respuesta);
}

/*
  La lista entera de localidades y barrios, una sola vez: pesa unas decenas de
  KB y el buscador la filtra al tipear sin volver a pedir nada.
*/
export async function obtenerLugares(): Promise<LugarMapa[]> {
  const respuesta = await fetch(`${API_BASE}/promos/lugares`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las localidades");
  return leerJson(respuesta);
}

/*
  Los lugares que se pueden elegir como zona, con sus cadenas (zona compartida,
  2026-11). Una sola vez, como los lugares del mapa.
*/
export async function obtenerZonas(): Promise<Zona[]> {
  const respuesta = await fetch(`${API_BASE}/zonas`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las zonas");
  return leerJson(respuesta);
}

/** Quien gana en cada categoria contando solo las cadenas de la zona. Van los
 *  nombres crudos de la API (Zona.cadenas), no los que se muestran. */
export async function obtenerQuienGanaZona(cadenas: string[]): Promise<QuienGana[]> {
  const params = new URLSearchParams();
  for (const cadena of cadenas) params.append("cadenas", cadena);
  const respuesta = await fetch(`${API_BASE}/quien-gana/zona?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer quién gana en tu zona");
  return leerJson(respuesta);
}

export async function obtenerQuienGana(categoria: string): Promise<QuienGana[]> {
  const params = new URLSearchParams();
  if (categoria) params.set("categoria", categoria);
  const respuesta = await fetch(`${API_BASE}/quien-gana?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer quién gana");
  return leerJson(respuesta);
}

/** Las cadenas que hoy se muestran con precios de otro dia (SEPA no las
 *  publico en el ultimo). Vacia en un dia completo. */
export async function obtenerCadenasDeOtroDia(): Promise<CadenasDeOtroDia> {
  const respuesta = await fetch(`${API_BASE}/datos/cadenas-de-otro-dia`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las cadenas de otro día");
  return leerJson(respuesta);
}

// obtenerCategoriasDisponibles se elimino el 2026-09-11: la pagina trae el mart
// entero de una vez y saca la lista de categorias de ahi, asi que ese endpoint
// era una consulta a BigQuery para un dato que ya estaba en el navegador.

export async function obtenerComposicionCanasta(): Promise<GrupoComposicion[]> {
  const respuesta = await fetch(`${API_BASE}/canasta/composicion`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer la composición");
  return leerJson(respuesta);
}

/** mes: "AAAA-MM"; sin mes, el ultimo con datos. */
export async function obtenerInflacionResumen(mes?: string): Promise<InflacionResumen[]> {
  const params = new URLSearchParams();
  if (mes) params.set("mes", mes);
  const respuesta = await fetch(`${API_BASE}/inflacion/resumen?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer el resumen");
  return leerJson(respuesta);
}

export async function obtenerAhorroPorCategoria(): Promise<AhorroPorCategoria> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/ahorro`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer el ahorro por categoría");
  return leerJson(respuesta);
}

/** mes: "AAAA-MM"; sin mes, el ultimo con datos. Null si no hay periodo. */
export async function obtenerIncidenciaCanasta(mes?: string): Promise<IncidenciaCanasta | null> {
  const params = new URLSearchParams();
  if (mes) params.set("mes", mes);
  const respuesta = await fetch(`${API_BASE}/inflacion/incidencia?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer la incidencia");
  return leerJson(respuesta);
}

export async function obtenerInflacion(categoria: string, mes?: string): Promise<Inflacion[]> {
  const params = new URLSearchParams();
  if (categoria) params.set("categoria", categoria);
  if (mes) params.set("mes", mes);
  const respuesta = await fetch(`${API_BASE}/inflacion?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer inflación");
  return leerJson(respuesta);
}

export async function interpretarCanasta(descripcion: string): Promise<{ items: ItemCanastaIA[] }> {
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/interpretar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ descripcion }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al interpretar");
  return leerJson(respuesta);
}

export async function calcularCanastaPersonalizada(
  items: ItemCanastaIA[],
  localidades: LocalidadOpcion[]
): Promise<ResultadoCanastaPersonalizada> {
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/calcular`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, localidades }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al calcular");
  return leerJson(respuesta);
}

export async function buscarLocalidades(busqueda: string): Promise<LocalidadOpcion[]> {
  const params = new URLSearchParams();
  if (busqueda.trim()) params.set("busqueda", busqueda.trim());
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/localidades?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al buscar localidades");
  return leerJson(respuesta);
}

export async function obtenerCategoriasCanasta(): Promise<CategoriaCanasta[]> {
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/categorias`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las categorías");
  return leerJson(respuesta);
}

/** Con `parecidos`, si hay pocos suma al final los que tienen casi todas las palabras. */
export async function buscarProductos(
  consulta: string,
  { limite, parecidos, cadenas }: { limite?: number; parecidos?: boolean; cadenas?: string[] } = {},
): Promise<ProductoComparado[]> {
  const params = new URLSearchParams({ q: consulta.trim(), ...(limite ? { limite: String(limite) } : {}), ...(parecidos ? { parecidos: "true" } : {}), ...(cadenas?.length ? { cadenas: cadenas.join(",") } : {}) });
  const respuesta = await fetch(`${API_BASE}/mismo-producto/buscar?${params.toString()}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al buscar productos");
  return leerJson(respuesta);
}

export async function obtenerProductosDestacados(): Promise<ProductoComparado[]> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/destacados`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer los destacados");
  return leerJson(respuesta);
}

/** Tu lista: cuanto sale una lista de productos exactos en cada cadena. */
/** Con `cadenas` (los nombres crudos de Zona.cadenas, como en
 *  obtenerQuienGanaZona) la respuesta suma el bloque "zona". */
export async function cotizarLista(
  items: { id_producto: string; cantidad: number }[],
  cadenas?: string[],
  mayoristas?: string[],
): Promise<ResultadoLista> {
  // mayoristas: los de Zona.mayoristas (openspec sumar-mayoristas); la
  // respuesta suma "mayoristas", aparte de los totales.
  const cuerpo = {
    items,
    ...(cadenas && cadenas.length > 0 ? { cadenas } : {}),
    ...(mayoristas && mayoristas.length > 0 ? { mayoristas } : {}),
  };
  const respuesta = await fetch(`${API_BASE}/mismo-producto/lista`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al cotizar tu lista");
  return leerJson(respuesta);
}

/** Las promos vigentes de unos productos cerca de la zona, por id_producto
 *  (openspec promos-de-tu-lista). Solo trae los productos que tienen alguna. */
export async function obtenerPromosDeProductos(
  ids: string[],
  zona: Pick<Zona, "latitud" | "longitud">,
): Promise<Record<string, PromoCerca[]>> {
  // POST: la lista y la zona en el cuerpo, no en la URL que queda en los registros (arreglos-del-consejo).
  const respuesta = await fetch(`${API_BASE}/promos/productos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, latitud: zona.latitud, longitud: zona.longitud }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las promos");
  return (await leerJson(respuesta)).promos;
}

/** Cuanto sale Tu lista en cada cadena cerca con sus promos, en una sola
 *  sucursal por cadena (openspec total-con-promos-cerca). */
export async function obtenerPromosDeLista(
  items: { id_producto: string; cantidad: number }[],
  zona: Pick<Zona, "latitud" | "longitud" | "cadenas">,
): Promise<PromosDeLista> {
  const respuesta = await fetch(`${API_BASE}/promos/lista`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, cadenas: zona.cadenas, latitud: zona.latitud, longitud: zona.longitud }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al calcular la lista con promos");
  return leerJson(respuesta);
}

/** Una lista escrita (la de un chat) convertida en productos, un renglon por
 *  producto (openspec compartir-y-pegar-la-lista). Con dictado, el texto se
 *  parte por "y", comas y donde el buscador deja de encontrar (dictar-la-lista). */
export async function interpretarLista(texto: string, opciones: { dictado?: boolean } = {}): Promise<RenglonInterpretado[]> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/interpretar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texto, ...(opciones.dictado ? { dictado: true } : {}) }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al leer la lista");
  return leerJson(respuesta);
}

/** Los basicos del armado rapido de Tu lista (openspec lista-en-el-centro). */
export async function obtenerBasicos(): Promise<Basico[]> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/basicos`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer los básicos");
  return leerJson(respuesta);
}

/** De tu canasta a tu lista: los productos mas comunes de cada categoria. */
export async function obtenerSugeridos(categorias: string[], limite: number): Promise<Record<string, ProductoSugerido[]>> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/sugeridos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ categorias, limite }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al traer los productos de tu canasta");
  return leerJson(respuesta);
}

/* Precio y nutricion (openspec nutricion-por-peso). `cadenas` son los nombres
   crudos de Zona.cadenas, como en obtenerQuienGanaZona. */
function conCadenas(params: URLSearchParams, cadenas?: string[]): string {
  for (const cadena of cadenas ?? []) params.append("cadenas", cadena);
  const texto = params.toString();
  return texto ? `?${texto}` : "";
}

export async function obtenerRankingNutricional(
  nutriente: Nutriente,
  categoria?: string,
  cadenas?: string[],
): Promise<RankingNutricional> {
  const params = new URLSearchParams({ nutriente });
  if (categoria) params.set("categoria", categoria);
  const respuesta = await fetch(`${API_BASE}/nutricion/ranking${conCadenas(params, cadenas)}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al armar el ranking");
  return leerJson(respuesta);
}

export async function obtenerNutricionDelProducto(idProducto: string, cadenas?: string[]): Promise<NutricionProducto> {
  const consulta = conCadenas(new URLSearchParams(), cadenas);
  const respuesta = await fetch(`${API_BASE}/nutricion/producto/${encodeURIComponent(idProducto)}${consulta}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer la tabla nutricional");
  return leerJson(respuesta);
}

/* Mis comidas (openspec registro-de-comidas). */
export async function obtenerCortes(): Promise<CortesRespuesta> {
  const respuesta = await fetch(`${API_BASE}/nutricion/cortes`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer los cortes");
  return leerJson(respuesta);
}

export async function obtenerFrutasYVerduras(): Promise<FrescosRespuesta> {
  const respuesta = await fetch(`${API_BASE}/nutricion/frutas-y-verduras`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer las frutas y verduras");
  return leerJson(respuesta);
}

/** Los platos, con la misma forma que las frutas y verduras: los valores van en "crudo"
 *  (un plato no es crudo ni cocido; la pagina lo trata por su grupo "Platos"). */
/** Precios promedio por kilo de frutas y verduras (INDEC, GBA) para el ayudante: sin serie, null. */
export async function obtenerPreciosDeReferencia(): Promise<PreciosDeReferencia | null> {
  const respuesta = await fetch(`${API_BASE}/nutricion/precios-de-referencia`);
  if (!respuesta.ok) return null;
  const datos: { fuente: string | null; region: string | null; mes: string | null; precios: Record<string, number> } = await leerJson(respuesta);
  return datos.fuente && datos.region && datos.mes ? { fuente: datos.fuente, region: datos.region, mes: datos.mes, precios: datos.precios } : null;
}

export async function obtenerPlatos(): Promise<AlimentoFresco[]> {
  const respuesta = await fetch(`${API_BASE}/nutricion/platos`);
  if (!respuesta.ok) await fallar(respuesta, "Error al traer los platos");
  const datos: { alimentos: (Omit<AlimentoFresco, "crudo" | "grupo"> & { valores: AlimentoFresco["crudo"] })[] } = await leerJson(respuesta);
  return datos.alimentos.map(({ valores, ...resto }) => ({ ...resto, grupo: "Platos" as const, crudo: valores }));
}

export async function obtenerTablaDeUsuarios(codigo: string): Promise<TablaDeUsuarios> {
  const respuesta = await fetch(`${API_BASE}/tablas-de-usuarios/${encodeURIComponent(codigo)}`);
  if (!respuesta.ok) await fallar(respuesta, "Error al buscar la tabla");
  return leerJson(respuesta);
}

export async function obtenerProducto(idProducto: string): Promise<ProductoDetalle> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/${encodeURIComponent(idProducto)}`);
  if (!respuesta.ok) {
    // Un codigo que no esta se ofrece buscar por nombre, no reintentar (openspec detalle-de-producto).
    await fallar(respuesta, "Error al traer el producto").catch((e: Error) => {
      if (respuesta.status === 404) e.name = "ProductoNoEncontrado";
      throw e;
    });
  }
  return leerJson(respuesta);
}

/** Tu canasta en cada cadena: cuanto sale la compra entera en cada una. */
export async function cotizarCanastaPorCadena(
  items: ItemCanastaIA[],
  localidades: LocalidadOpcion[]
): Promise<CanastaPorCadena> {
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/por-cadena`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, localidades }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al comparar las cadenas");
  return leerJson(respuesta);
}

export async function optimizarCompra(
  items: ItemCanastaIA[],
  latitud: number,
  longitud: number,
  radioKm: number
): Promise<ResultadoOptimizacion> {
  const respuesta = await fetch(`${API_BASE}/canasta-personalizada/optimizar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, latitud, longitud, radio_km: radioKm }),
  });
  if (!respuesta.ok) await fallar(respuesta, "Error al optimizar la compra");
  return leerJson(respuesta);
}

/** Mis gastos: la API lee las fotos de un ticket y las descarta (openspec
 *  mis-gastos-y-barra-nueva). fotos: JPEG en base64, sin el prefijo data:. */
export async function leerTicket(fotos: string[]): Promise<RespuestaLecturaTicket> {
  const respuesta = await fetch(`${API_BASE}/gastos/leer-ticket`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fotos }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo leer el ticket");
  return respuesta.json();
}

/** La tabla nutricional de un envase leida de una foto (openspec
 *  foto-de-la-tabla-nutricional). foto: JPEG en base64, sin el prefijo data:. */
export type LecturaDeTabla =
  | { legible: false }
  | {
      legible: true;
      base: "100g" | "100ml" | "porcion";
      gramos_porcion: number | null;
      tabla: Partial<Record<"kcal" | "proteinas" | "hidratos" | "grasas" | "azucares" | "saturadas" | "fibra" | "sodio", number>>;
      nombre: string | null;
    };

export async function leerTablaDelEnvase(foto: string): Promise<LecturaDeTabla> {
  const respuesta = await fetch(`${API_BASE}/nutricion/leer-tabla`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ foto }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo leer la tabla");
  return respuesta.json();
}

/** Las partes de un plato contado con palabras. Trae que alimento es cada parte y
 *  los gramos; los valores salen de las bases. */
export async function leerPlato(texto: string): Promise<LecturaDePlato> {
  const respuesta = await fetch(`${API_BASE}/nutricion/leer-plato`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texto }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo leer el plato");
  return respuesta.json();
}

/** Corrige un plato ya leido con una frase (openspec foto-del-plato-precisa). */
export async function corregirPlato(partes: ParteParaCorregir[], frase: string): Promise<LecturaDePlato> {
  const respuesta = await fetch(`${API_BASE}/nutricion/corregir-plato`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ partes, frase }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo corregir el plato");
  return respuesta.json();
}

/** Tabla y tamaño de hasta 60 productos de un ticket (openspec del-ticket-al-plato). */
export async function nutricionDeProductos(ids: string[]): Promise<{ fecha: string | null; productos: Record<string, InfoDeProducto> }> {
  const respuesta = await fetch(`${API_BASE}/nutricion/productos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudieron traer las tablas");
  return respuesta.json();
}

/** Si el servicio tiene activas las señales anonimas (openspec senales-anonimas). */
export async function obtenerEstadoSenales(): Promise<{ activas: boolean }> {
  const respuesta = await fetch(`${API_BASE}/senales/estado`);
  if (!respuesta.ok) await fallar(respuesta, "No se pudo saber si las señales están activas");
  return respuesta.json();
}

/*
  Una tanda de señales. sendBeacon sobrevive al cierre de la pestaña y no espera
  respuesta; va como texto plano para que no haga falta un pedido previo de CORS.
  Si el navegador no lo tiene, fetch con keepalive. Un fallo no se muestra: es
  una estadistica, no algo que la persona pidio.
*/
export function enviarSenales(cuerpo: unknown): void {
  const datos = JSON.stringify(cuerpo);
  const url = `${API_BASE}/senales`;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      if (navigator.sendBeacon(url, new Blob([datos], { type: "text/plain" }))) return;
    }
    void fetch(url, { method: "POST", body: datos, headers: { "Content-Type": "text/plain" }, keepalive: true }).catch(() => {});
  } catch {
    /* sin red o sin permiso: se pierde esta tanda */
  }
}

/** El producto de cada categoria para la foto de Mas barato (openspec diseno-v2). */
export async function obtenerEjemplosPorCategoria(): Promise<Record<string, string>> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/ejemplos-por-categoria`);
  if (!respuesta.ok) await fallar(respuesta, "No se pudieron traer los ejemplos");
  return respuesta.json();
}

/** Las promos de bancos y billeteras vigentes hoy (openspec promos-bancarias). */
export async function obtenerPromosBancarias(): Promise<{ promos: PromoBancaria[]; proximas?: PromoBancaria[]; revisadas_hasta: string | null }> {
  const respuesta = await fetch(`${API_BASE}/promos-bancarias`);
  if (!respuesta.ok) await fallar(respuesta, "No se pudieron traer las promos bancarias");
  return leerJson(respuesta);
}

/** Las cadenas cuyo precio sale de su tienda online y no de SEPA (openspec sumar-monarca). */
export async function obtenerOrigenCadenas(): Promise<{ tienda_online: string[] }> {
  const respuesta = await fetch(`${API_BASE}/cadenas/origen`);
  if (!respuesta.ok) await fallar(respuesta, "No se pudo saber de dónde sale cada precio");
  return leerJson(respuesta);
}

/** Si la API lee fotos de tickets: apagado hasta activar Gemini pago (2026-11-23). */
// rubros_pendientes: la API contesto sin esperar su indice; con esperar=true
// el pedido queda abierto hasta que los rubros esten.
export async function obtenerEstadoGastos(esperar = false): Promise<{ fotos: boolean; rubros?: Record<string, string>; rubros_pendientes?: boolean }> {
  const respuesta = await fetch(`${API_BASE}/gastos/estado${esperar ? "?esperar=1" : ""}`);
  if (!respuesta.ok) await fallar(respuesta, "No se pudo saber si se leen fotos");
  return respuesta.json();
}

/** Mi compra: la lista en 1, 2 o 3 cadenas con sucursal cerca (openspec mi-compra). */
export async function dondeComprarLista(
  items: { id_producto: string; cantidad: number }[],
  latitud: number,
  longitud: number,
  radioKm: number,
): Promise<ResultadoDondeComprar> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/lista/donde-comprar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items, latitud, longitud, radio_km: radioKm }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo calcular dónde comprarla");
  return leerJson(respuesta);
}

/** Llevar la compra al sitio del super (openspec carrito-del-super). La cadena va con su nombre de SEPA. */
export type CarritoDelSuper = {
  cadena: string;
  sitio: string;
  modo: "carrito" | "link";
  url?: string | null;
  faltan: string[];
  sin_respuesta: string[];
  corregir?: string[];
  /** openspec terminar-la-compra: null si el super no lo informa o no lo confirma para la zona. */
  envio?: { precio: number } | null;
  retiro?: { lugar: string; km: number; precio: number } | null;
};

export async function llevarAlSuper(
  cadena: string,
  items: { id_producto: string; cantidad: number }[],
  punto?: { latitud: number; longitud: number },
): Promise<CarritoDelSuper> {
  const respuesta = await fetch(`${API_BASE}/carrito`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ cadena, items, ...(punto ? { latitud: punto.latitud, longitud: punto.longitud } : {}) }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudo armar el carrito");
  return respuesta.json();
}

/** openspec terminar-la-compra, "Bajá el total": los precios de cada producto y sus parecidos. */
export type ProductoConParecidos = {
  id_producto: string;
  precios: Record<string, number>;
  parecidos: { id_producto: string; nombre: string; marca: string | null; categoria: string | null; precios: Record<string, number> }[];
};

/** `cadenas` van con su nombre de SEPA; la respuesta llega con los de pantalla. */
export async function pedirParecidos(ids: string[], cadenas: string[]): Promise<{ productos: ProductoConParecidos[] }> {
  const respuesta = await fetch(`${API_BASE}/mismo-producto/parecidos`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ids, cadenas }),
  });
  if (!respuesta.ok) await fallar(respuesta, "No se pudieron buscar cambios");
  return leerJson(respuesta);
}
