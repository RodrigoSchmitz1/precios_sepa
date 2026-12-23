import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { obtenerProducto } from "../api/client";
import Titular, { Resaltado } from "../components/Titular";
import FilaDeCifras from "../components/FilaDeCifras";
import TiraDePuntos from "../components/TiraDePuntos";
import { fechaEnPalabras, formatearNumero, formatearPesos, tamanoQueFalta } from "../utils/formato";
import { listarConY, nombreLegible } from "../utils/texto";
import { useZona } from "../contexto/zona";
import { partirPorZona } from "../utils/precioEnZona";
import { titularDelProducto, type TitularProducto } from "../utils/titularProducto";
import { cadenasDelDetalle, rotuloZona, type Zona } from "../utils/zona";
import { useLista } from "../contexto/lista";
import { etiquetaFechaPrecio } from "../utils/cadenasDeOtroDia";
import AvisoCadenasDeOtroDia from "../components/AvisoCadenasDeOtroDia";
import type { PrecioEnCadena, ProductoComparado, ProductoDetalle } from "../types";
import PromosCercaDelProducto from "../components/PromosCercaDelProducto";
import BloqueMayoristas from "../components/BloqueMayoristas";
import NutricionDelProducto from "../components/NutricionDelProducto";
import { usePromosCerca } from "../contexto/usePromosCerca";
import { avisoPromoEnTitular } from "../utils/promosCerca";
import BotonCompartir from "../components/BotonCompartir";
import BotonAvisame from "../components/BotonAvisame";
import { textoParaCompartir } from "../utils/compartir";
import { claseCambio, textoCambioDetalle } from "../utils/cambioPrecio";
import { agruparFormatos, nombrarCadenas } from "../utils/formatosDeCadena";
import { useCadenasTiendaOnline } from "../contexto/useCadenasTiendaOnline";
import { esDeTiendaOnline, TEXTO_TIENDA_ONLINE } from "../utils/origenPrecio";

/*
  El mismo producto: cuanto cuesta el mismo codigo de barras en cada cadena.

  Es la comparacion mas directa que permiten los datos: mismo producto, misma
  presentacion, y la unica diferencia es donde se compra. No hace falta
  normalizar por kilo ni elegir una canasta, asi que el numero se entiende sin
  leer la metodologia.

  El producto elegido va en la URL (?p=codigo) para que se pueda compartir.
*/

// Igual que SUCURSALES_MINIMAS_EXTREMO en api/mismo_producto.py: debajo de esto
// la mediana de la cadena puede ser un precio mal cargado en una sola sucursal.
/*
  Los dos productos que se muestran desplegados al entrar. Van por BUSQUEDA y no
  por codigo de barras: el id de un producto puede dejar de estar en el mart
  cualquier dia (si esa fecha no lo informa una segunda cadena, sale), y un
  ejemplo fijo que desaparece deja la portada vacia. Buscando, si cambia el
  envase o el codigo, sigue apareciendo el producto equivalente.

  Se eligen conocidos y no los de mayor diferencia: la portada tiene que
  mostrar como se ve la comparacion, y para eso sirve mas algo que el visitante
  compra que el producto mas disparatado del dia.
*/
/** Nombre legible con el tamano del envase entre parentesis, si la
 *  descripcion no lo dice ya. */
function nombreConTamano(p: ProductoComparado): string {
  const tamano = tamanoQueFalta(p.descripcion, p.cantidad_normalizada, p.unidad_normalizada);
  const legible = nombreLegible(p.nombre ?? p.descripcion, p.marca);
  return tamano ? `${legible} (${tamano})` : legible;
}



type Detalle = { id: string; producto?: ProductoDetalle; error?: string };

const SUCURSALES_MINIMAS = 3;

function porcentaje(valor: number): string {
  return `${Math.round(valor).toLocaleString("es-AR")}%`;
}

function textoSucursales(n: number): string {
  return `${formatearNumero(n)} ${n === 1 ? "sucursal" : "sucursales"}`;
}

/** "Coto", "Coto y Dia", "Coto, Dia y Vea". */
function listar(nombres: string[]): string {
  return nombres.length === 1 ? nombres[0] : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
}

/*
  Por que un precio queda fuera de la comparacion, con los numeros.

  Hasta el 2026-09-23 la fila decia "sin verificar" y el precio iba tachado.
  Ninguna de las dos cosas se entendia: "sin verificar" no dice contra que, y el
  tachado en este sitio es el precio de lista de una promo. Ademas no es un
  juicio sobre la cadena: puede ser una oferta real que nadie mas tiene.
*/
function explicarDescartes(p: ProductoDetalle): string | null {
  const fuera = p.precios.filter((x) => !x.precio_creible);
  if (fuera.length === 0) return null;
  const porPrecio = new Map<number, string[]>();
  for (const x of fuera) porPrecio.set(x.precio_mediano, [...(porPrecio.get(x.precio_mediano) ?? []), x.cadena]);
  const ref = p.precio_referencia;
  const partes = [...porPrecio].map(([precio, cadenas]) => {
    const quien = `${listar(cadenas)} ${cadenas.length > 1 ? "informan" : "informa"} ${formatearPesos(precio)}`;
    if (!ref) return quien;
    return `${quien}, ${precio < ref ? "menos de la mitad" : "más del doble"} de lo que cobran las demás (${formatearPesos(ref)} en la mediana)`;
  });
  const varios = porPrecio.size > 1;
  return (
    `${partes.join("; ")}. Ninguna otra cadena ${varios ? "confirma esos precios" : "confirma ese precio"}: ` +
    `puede ser una oferta o un error de carga, así que ${varios ? "se muestran" : "se muestra"} pero no ${varios ? "entran" : "entra"} en la diferencia.`
  );
}

/*
  Los puntos de la tira: solo los precios que entran en la comparacion. Con
  todos, la tira marcaba como extremo un precio que las cifras de al lado
  ignoraban (Changomas a $1.590 junto a "mas barato: $1.695"), y un error como
  Fanta a $309 contra $5.150 aplastaba a las demas cadenas contra un borde. Los
  descartados siguen en la lista, con su explicacion.
*/
/** Con zona, solo las cadenas de la zona: la tira es parte de la respuesta. */
function puntosComparables(p: ProductoDetalle, cadenasZona: Set<string> | null = null) {
  return p.precios
    .filter((x) => x.precio_creible && (!cadenasZona || cadenasZona.has(x.cadena)))
    .map((x) => ({ id: x.cadena, valor: x.precio_mediano, nombre: x.cadena }));
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm text-alerta bg-alerta-tenue border border-alerta/20 rounded-lg px-3 py-2">{children}</p>
  );
}


/** Las filas de precios de un grupo de cadenas. */
export function FilasDePrecios({ precios, fechaDatos, deZona = false }: { precios: PrecioEnCadena[]; fechaDatos?: string; deZona?: boolean }) {
  // En el grupo "En tu zona" el conteo es de toda la cadena: se dice "en el
  // país" para que no se lea como las sucursales de la zona (arreglos-segundo-explore).
  const sucursales = (n: number) => textoSucursales(n) + (deZona ? " en el país" : "");
  const tiendaOnline = useCadenasTiendaOnline();
  // Los formatos de una cadena con el mismo precio van en una fila
  // (formatos-de-una-cadena): "Changomás · HiperChangomás".
  return (
      <ul className="tarjeta divide-y divide-linea">
      {agruparFormatos(precios).map((x) => (
        <li
          key={x.cadena}
          className={`flex items-baseline gap-3 sm:gap-4 px-4 py-2.5 ${x.precio_creible ? "" : "bg-papel-hundido"}`}
        >
          <span className="flex-1 min-w-0">
            {/* Una fila de varios formatos puede partirse en dos lineas: recortada
                ("Changomás · HiperChango…") no decia cuales eran. */}
            <span className={`block text-base text-tinta ${x.cadenas.length > 1 ? "leading-snug" : "truncate"}`}>
              {x.cadena}
              {/* Farmacity compara el producto, pero no es un súper: se dice
                  para que no parezca una cadena más donde hacer la compra. */}
              {x.farmacia && <span className="text-xs text-tinta-suave"> · farmacia</span>}
              {/* No informa a SEPA: el precio sale de su tienda online (sumar-monarca). */}
              {esDeTiendaOnline(x.cadenas, tiendaOnline) && <span className="text-xs text-tinta-suave"> · {TEXTO_TIENDA_ONLINE}</span>}
            </span>
            {/*
              Segunda linea: por que esta atenuado y, en el celular, las
              sucursales. Un renglon en gris sin explicacion parece un error del
              sitio; con el motivo es informacion (el detalle con los numeros va
              debajo de la lista). En 375 px, con las sucursales como columna,
              "HiperChangomas" y "Market (Carrefour)" quedaban recortados.
            */}
            <span className="block text-xs">
              <span className={`sm:hidden ${x.sucursales < SUCURSALES_MINIMAS ? "text-aviso" : "text-tinta-suave"}`}>
                {sucursales(x.sucursales)}
              </span>
              {!x.precio_creible && (
                <span className="text-aviso">
                  <span className="sm:hidden"> · </span>fuera de la comparación
                </span>
              )}
              {/* SEPA no publico esta cadena en el ultimo dia: el precio es el
                  mas reciente que tiene (ver AvisoCadenasDeOtroDia). */}
              {etiquetaFechaPrecio(x.fecha_precio, fechaDatos) && (
                <span className="text-aviso">
                  <span className={x.precio_creible ? "sm:hidden" : ""}> · </span>
                  {etiquetaFechaPrecio(x.fecha_precio, fechaDatos)}
                </span>
              )}
            </span>
            {/* El ultimo cambio de precio de esta cadena, si es reciente y de
                3% o mas (historia-de-precio). Sin cambio no se dice nada. */}
            {x.cambio && (
              <span className={`block text-xs ${claseCambio(x.cambio)}`}>{textoCambioDetalle(x.cambio)}</span>
            )}
          </span>
          {x.precio_maximo > x.precio_minimo && (
            <span className="numero text-xs text-tinta-suave hidden sm:inline" title="Rango entre sucursales">
              {formatearPesos(x.precio_minimo)} a {formatearPesos(x.precio_maximo)}
            </span>
          )}
          <span
            className={`text-xs shrink-0 hidden sm:inline ${x.sucursales < SUCURSALES_MINIMAS ? "text-aviso" : "text-tinta-suave"}`}
          >
            {sucursales(x.sucursales)}
          </span>
          <span
            className={`numero text-sm w-20 sm:w-24 text-right shrink-0 ${
              x.precio_creible ? "font-semibold text-tinta" : "text-tinta-suave"
            }`}
          >
            {formatearPesos(x.precio_mediano)}
          </span>
        </li>
      ))}
      </ul>
  );
}

/** La lista de precios por cadena. Se extrae de VistaProducto para poder
 *  mostrarla tambien en los ejemplos de la portada, donde no va el titular.
 *  Con zona, las cadenas de la zona van primero y aparte (2026-11). */
function ListaDePrecios({ p, zona }: { p: ProductoDetalle; zona?: Zona | null }) {
  const descartes = explicarDescartes(p);
  const { enZona, resto } = zona ? partirPorZona(p.precios, cadenasDelDetalle(zona)) : { enZona: [], resto: p.precios };
  return (
    <>
      {zona && enZona.length > 0 && (
        <>
          <h3 className="text-sm font-bold text-tinta mb-2">En tu zona · {zona.nombre}</h3>
          <FilasDePrecios precios={enZona} fechaDatos={p.fecha_datos} deZona />
          {resto.length > 0 && <h3 className="text-sm font-bold text-tinta mt-5 mb-2">Otras cadenas del país</h3>}
        </>
      )}
      {resto.length > 0 && <FilasDePrecios precios={resto} fechaDatos={p.fecha_datos} />}
      {/* Fija, con o sin zona: no hay precio por sucursal de un producto exacto. */}
      <p className="text-xs text-tinta-suave mt-2 leading-relaxed">
        Cada precio es el de la cadena en todo el país: la mediana entre sus sucursales.
      </p>
      {descartes && <p className="text-xs text-tinta-media mt-2 leading-relaxed">{descartes}</p>}
    </>
  );
}

/** El titular del producto: de la zona si hay zona, y "casi lo mismo" si la
 *  diferencia es chica (ver utils/titularProducto). */
function TextoTitular({ p, t, nombre }: { p: ProductoDetalle; t: TitularProducto; nombre: string }) {
  const c = t.cifras;
  const pesos = (n: number) => <span className="numero">{formatearPesos(n)}</span>;
  if (t.alcance === "zona") {
    switch (t.tipo) {
      case "no_en_zona":
        // SEPA es una lista de precios, no de stock (arreglos-segundo-explore).
        return <>{nombre}: ninguna cadena cerca informa su precio</>;
      case "sin_creible_en_zona":
        return <>{nombre}: en tu zona el precio puede estar mal cargado</>;
      case "una_cadena":
        return <>Cerca tuyo solo {t.cadena} informa su precio: {pesos(t.precio)}</>;
      case "igual":
        return <>En tu zona sale {pesos(c.precio)} en todas las cadenas</>;
      case "casi_igual":
        return (
          <>
            En tu zona cuesta casi lo mismo: de {pesos(c.precio)} en {listarConY(c.baratas)} a {pesos(c.precioCaro)} en{" "}
            {listarConY(c.caras)}
          </>
        );
      case "diferencia":
        return (
          <>
            En tu zona, {listarConY(c.baratas)} lo tiene a {pesos(c.precio)}:{" "}
            <Resaltado tono="barato">un {c.menosPct}% menos</Resaltado> que {listarConY(c.caras)}
          </>
        );
    }
  }
  switch (t.tipo) {
    case "igual":
      return <>{nombre}: el mismo precio en las {p.cadenas} cadenas</>;
    case "casi_igual":
      return (
        <>
          {nombre}: cuesta casi lo mismo en las {p.cadenas} cadenas ({pesos(c.precioCaro - c.precio)} de diferencia)
        </>
      );
    case "sin_respaldo":
      return (
        <>
          {nombre}: de {pesos(c.precio)} a {pesos(c.precioCaro)} según la cadena
        </>
      );
    default:
      return (
        <>
          {nombre}: <Resaltado>{porcentaje(c.diferenciaPct)} más caro</Resaltado> en {nombrarCadenas(c.caras)} que en{" "}
          {nombrarCadenas(c.baratas)}
        </>
      );
  }
}

/** Agregar un producto a Tu lista, o avisar que ya esta. */
function BotonLista({ enLista, onAgregar, compacto = false }: { enLista: boolean; onAgregar: () => void; compacto?: boolean }) {
  if (enLista) {
    return (
      <span className={`shrink-0 text-marca ${compacto ? "text-xs px-2" : "text-sm"}`} aria-label="Está en tu lista">
        ✓ {compacto ? "En la lista" : "Está en tu lista"}
      </span>
    );
  }
  return (
    <button
      onClick={onAgregar}
      className={`shrink-0 rounded-full border border-marca-borde text-marca hover:bg-marca-tenue transition-colors ${
        compacto ? "text-xs px-2.5 py-1" : "text-sm px-4 py-2 font-medium"
      }`}
    >
      + {compacto ? "Lista" : "Agregar a tu lista"}
    </button>
  );
}


function VistaProducto({
  estado,
  onVolver,
  enLista,
  onAgregar,
  onElegir,
}: {
  estado: Detalle | null;
  onVolver?: () => void;
  onElegir?: (id: string) => void;
  enLista?: (id: string) => boolean;
  onAgregar?: (p: ProductoComparado) => void;
}) {
  // La zona solo en la vista de un producto elegido, no en los ejemplos de la
  // portada de la seccion (sin onVolver), que siguen siendo nacionales.
  const { zona: zonaElegida } = useZona();
  const zona = onVolver ? zonaElegida : null;
  // El titular ya pintado: es el texto que se comparte (compartir-por-whatsapp).
  const refTitular = useRef<HTMLSpanElement>(null);
  // Una sola vez: las usan el bloque de promos y el aviso bajo el titular.
  const promosCerca = usePromosCerca(zona ? (estado?.producto?.id_producto ?? null) : null, zona);
  if (estado === null) return <p className="text-sm text-tinta-suave mb-10">Cargando…</p>;

  // Sin onVolver la vista se usa como ejemplo dentro de la portada de la
  // seccion, donde no hay de donde volver.
  const volver = onVolver ? (
    <button onClick={onVolver} className="text-sm text-tinta-media hover:text-tinta mb-4">
      ← Mi compra
    </button>
  ) : null;

  if (estado.error || !estado.producto) {
    return (
      <div className="mb-10">
        {volver}
        <Aviso>{estado.error ?? "No se encontró el producto."}</Aviso>
      </div>
    );
  }

  const p = estado.producto;
  const nombre = nombreConTamano(p);
  const t = titularDelProducto(p, zona ? cadenasDelDetalle(zona) : null);
  const c = t.cifras;
  const hayDiferencia = p.precio_mas_alto > p.precio_mas_bajo;
  const deZona = t.alcance === "zona" && t.tipo !== "no_en_zona" && t.tipo !== "sin_creible_en_zona";
  const sufijo = deZona ? " en tu zona" : "";

  return (
    <section className="mb-12">
      {/* Siempre compacto: el producto elegido es el resultado (2026-11). */}
      <Titular antetitulo={deZona ? `${nombre} · ${rotuloZona(zona!)}` : "El mismo producto"} compacto>
        <span ref={refTitular}>
          <TextoTitular p={p} t={t} nombre={nombre} />
        </span>
      </Titular>
      {/* Si una promo cerca gana, se avisa sin cambiar el titular de precio de
          lista (total-con-promos-cerca). */}
      {deZona && avisoPromoEnTitular(promosCerca, c.precio) && (
        <p className="mb-4 text-sm font-semibold text-ahorro">🏷️ {avisoPromoEnTitular(promosCerca, c.precio)}</p>
      )}
      {/* Debajo de la banda y no arriba: la banda sube 40 px (-mt-10) y tapaba
          el boton, que quedaba invisible e intocable en el celular. */}
      {volver}
      <AvisoCadenasDeOtroDia className="mb-6" />
      {p.nombre && p.nombre !== p.descripcion && (
        <p className="-mt-2 mb-4 text-xs text-tinta-suave break-words">En SEPA figura como: {p.descripcion}</p>
      )}

      {(deZona ? c.precioCaro > c.precio : hayDiferencia) && (
        <div className="mb-6">
          <TiraDePuntos
            puntos={puntosComparables(p, deZona ? cadenasDelDetalle(zona!) : null)}
            formatear={formatearPesos}
            descripcion={`Precio de ${nombre} en cada cadena${sufijo}, de ${formatearPesos(c.precio)} a ${formatearPesos(c.precioCaro)}`}
          />
        </div>
      )}

      {onAgregar && enLista && (
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <BotonLista enLista={enLista(p.id_producto)} onAgregar={() => onAgregar(p)} />
          {/* Avisame cuando este de oferta (openspec promos-navegables-y-mes-en-gastos). */}
          <BotonAvisame producto={{ id_producto: p.id_producto, descripcion: p.nombre ?? p.descripcion }} />
          {/* Solo en el producto elegido: la URL ya lleva el producto y la zona. */}
          {onVolver && (
            <BotonCompartir
              datos={() => ({
                titulo: `${nombre} · Changuito`,
                texto: textoParaCompartir(nombre, refTitular.current?.textContent ?? "", zona ? rotuloZona(zona) : null),
                url: window.location.href,
              })}
            />
          )}
          <span className="text-xs text-tinta-suave">Sumalo con lo que comprás siempre y mirá dónde te conviene la compra entera.</span>
        </div>
      )}

      {zona && (
        <PromosCercaDelProducto
          idProducto={p.id_producto}
          zona={zona}
          // Sin cadenas de la zona que lo vendan no hay precio con que comparar.
          precioZona={deZona ? c.precio : undefined}
          promos={promosCerca}
        />
      )}

      <div className="mb-3">
        <FilaDeCifras
          cifras={
            t.tipo === "una_cadena"
              ? [
                  { etiqueta: "Precio en tu zona", valor: formatearPesos(t.precio), detalle: t.cadena },
                  { etiqueta: "Cadenas", valor: formatearNumero(p.cadenas), detalle: "lo venden en el país" },
                ]
              : [
                  { etiqueta: `Más barato${sufijo}`, valor: formatearPesos(c.precio), detalle: nombrarCadenas(c.baratas) },
                  { etiqueta: `Más caro${sufijo}`, valor: formatearPesos(c.precioCaro), detalle: nombrarCadenas(c.caras) },
                  { etiqueta: `Diferencia${sufijo}`, valor: formatearPesos(c.precioCaro - c.precio), detalle: "por el mismo producto" },
                  deZona
                    ? { etiqueta: "Cadenas en tu zona", valor: formatearNumero(c.cadenas), detalle: `de ${formatearNumero(p.cadenas)} en el país` }
                    : { etiqueta: "Cadenas", valor: formatearNumero(p.cadenas), detalle: "con este código de barras" },
                ]
          }
        />
      </div>
      {/* Lo que antes iba en la bajada del titular. */}
      <div className="mb-6 text-xs text-tinta-suave leading-relaxed space-y-1">
        {deZona && hayDiferencia && (
          <p>
            En todo el país, de {formatearPesos(p.precio_mas_bajo)} en {nombrarCadenas(p.precios.filter((x) => x.precio_mediano === p.precio_mas_bajo).map((x) => x.cadena))} a{" "}
            {formatearPesos(p.precio_mas_alto)} en {nombrarCadenas(p.precios.filter((x) => x.precio_mediano === p.precio_mas_alto).map((x) => x.cadena))}.
          </p>
        )}
        <p>
          Mismo código de barras ({p.id_producto}) en {p.cadenas} cadenas, con precios del {fechaEnPalabras(p.fecha_datos)}. El
          precio de cada cadena es la mediana entre sus sucursales.
        </p>
        {hayDiferencia && !p.extremos_respaldados && (
          <p className="text-aviso">
            El precio más bajo o el más alto sale de menos de {SUCURSALES_MINIMAS} sucursales: la diferencia puede deberse a
            un precio mal cargado.
          </p>
        )}
      </div>

      <ListaDePrecios p={p} zona={zona} />
      {/* Mayoristas aparte, comprando el bulto (openspec sumar-mayoristas). */}
      <BloqueMayoristas
        mayoristas={p.mayoristas}
        precioSuper={deZona ? c.precio : p.precio_mas_bajo}
        deZona={deZona}
        cercanos={zona?.mayoristas ?? null}
      />
      {/* La tabla nutricional se pide aparte: si falla, el detalle queda igual. */}
      {onElegir && <NutricionDelProducto idProducto={p.id_producto} cadenas={zona?.cadenas} onElegir={onElegir} />}
    </section>
  );
}


function MismoProductoPage() {
  const [params, setParams] = useSearchParams();
  const navegar = useNavigate();
  const id = params.get("p");
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  // La lista es la de todo el sitio (ProveedorLista, lista-a-mano).
  const { agregar: agregarItem, enLista } = useLista();

  const agregar = (p: ProductoComparado, cantidad = 1) =>
    agregarItem({ id_producto: p.id_producto, nombre: nombreConTamano(p), cantidad, categoria: p.categoria });

  useEffect(() => {
    if (!id) return;
    let cancelado = false;
    obtenerProducto(id)
      .then((producto) => {
        if (!cancelado) setDetalle({ id, producto });
      })
      .catch((err) => {
        if (!cancelado) setDetalle({ id, error: err.message });
      });
    return () => {
      cancelado = true;
    };
  }, [id]);

  // Buscar vive en Mi compra (openspec mi-compra-con-buscar): las direcciones
  // viejas llevan alla con lo buscado y la zona.
  if (!id) {
    const destino = new URLSearchParams(params);
    destino.set("buscar", destino.get("q") ?? "");
    destino.delete("q");
    return <Navigate to={`/lista?${destino}`} replace />;
  }

  const elegir = (idProducto: string) => {
    setParams({ p: idProducto });
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <VistaProducto
        estado={detalle?.id === id ? detalle : null}
        onVolver={() => navegar("/lista")}
        enLista={enLista}
        onAgregar={agregar}
        onElegir={elegir}
      />
    </div>
  );
}

export default MismoProductoPage;
