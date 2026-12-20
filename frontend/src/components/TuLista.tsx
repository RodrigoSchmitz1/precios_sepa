import { useEffect, useState } from "react";
import { origenPublico } from "../utils/plataforma";
import MayoristasDeTuLista from "./MayoristasDeTuLista";
import { cotizarLista, obtenerPromosDeLista, obtenerPromosDeProductos } from "../api/client";
import { useZona } from "../contexto/zona";
import { fechaEnPalabras, formatearPesos } from "../utils/formato";
import { dondeSeGuarda, listaALink, MAXIMO_UNIDADES } from "../utils/lista";
import { useCuenta } from "../contexto/cuenta";
import { textoDelResultado, type DatosParaCompartir } from "../utils/compartir";
import { cifraDeLista, productosComparados, vistaDeLista } from "../utils/listaEnZona";
import { claseCambio, textoCambioLista } from "../utils/cambioPrecio";
import { promosQueConvienen, resumenPromosDeLista } from "../utils/promosCerca";
import { lineaPromosDeLista } from "../utils/promosDeLista";
import { listarConY } from "../utils/texto";
import { cadenasVisibles, rotuloZona } from "../utils/zona";
import type { ItemLista, PromoCerca, PromosDeLista, ResultadoLista } from "../types";
import BotonCompartir from "./BotonCompartir";
import PromoCercana from "./PromoCercana";
import FotoProducto from "./FotoProducto";
import AtribucionFotos from "./AtribucionFotos";
import MisTarjetas from "./MisTarjetas";
import OtrasOpcionesHoy from "./OtrasOpcionesHoy";
import PreguntaZona from "./PreguntaZona";
import LlevarAlSuper from "./LlevarAlSuper";
import ConfirmarCompraOnline from "./ConfirmarCompraOnline";
import CambiarProducto from "./CambiarProducto";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { useCadenasTiendaOnline } from "../contexto/useCadenasTiendaOnline";
import { TEXTO_TIENDA_ONLINE } from "../utils/origenPrecio";
import { useTarjetas } from "../utils/tarjetas";
import { hoyEnArgentina } from "../utils/gastos";
import { cifraConTarjeta, conCadenasDePantalla, diaDeLaSemana, opcionesDelDia, promosDelDia, textoPlazo, textoTopeRestante } from "../utils/promosBancarias";
import { useTopeRestante } from "../contexto/useTopeRestante";

/*
  Tu lista (2026-10-08): cuanto sale en cada cadena una lista de productos
  exactos, los de siempre de cada uno.

  La seccion respondia de a un producto -"¿cuanto cuesta esta yerba en cada
  cadena?"- y la pregunta real es la de la compra: "si compro siempre esto,
  ¿donde me conviene?". Es lo que la diferencia de Tu canasta, que cotiza
  categorias y gamas; aca son los codigos de barras exactos.

  Un total solo se compara con otro si las dos cadenas tienen los mismos
  productos: una cadena a la que le falta el aceite suma menos porque compra
  menos, no porque sea mas barata. Por eso el titular compara solo cadenas con
  la lista completa, y las incompletas van aparte diciendo que les falta.

  Con zona (2026-11, openspec lista-en-tu-zona) se compara entre las cadenas
  que el usuario tiene cerca, y las del resto del pais van aparte, plegadas y
  sin ahorro: con Lomas de Zamora elegida, el titular decia "ahorras 11%"
  contra la Cooperativa Obrera, que ahi no existe.

  Desde app-para-el-usuario (2026-11-27): una sola cifra arriba -la mas barata
  contra la SIGUIENTE, la misma cuenta que la portada (cifraDeLista)-, el precio
  de cada producto en esa cadena y, plegado, todo lo demas: las otras cadenas,
  cada producto donde esta mas barato y el total con promos. Antes habia cinco
  totales a la vista y no se sabia cual mirar.

  Con zona (2026-11, openspec promos-de-tu-lista), debajo de cada producto va
  la mejor promo de una sucursal cercana, si lo deja mas barato que la cadena
  mas barata de la zona. Los totales no las incluyen: las informan sobre todo
  Cooperativa Obrera, Carrefour y Dia, y mezclarlas haria ganar a quien mas
  informa, no a quien cobra menos.
*/

type Props = {
  lista: ItemLista[];
  onCambiarCantidad: (id: string, cantidad: number) => void;
  onQuitar: (id: string) => void;
  onVaciar: () => void;
  /** Tachar lo que ya esta en el changuito (lista-compartida-en-vivo). */
  onTachar?: (idProducto: string) => void;
  onTerminar?: () => void;
  onVer: (id: string) => void;
  /** Cambiar un producto por otro en su lugar (openspec dictar-la-lista). */
  onCambiarProducto?: (idViejo: string, nuevo: ItemLista) => void;
};

type Estado = { clave: string; resultado?: ResultadoLista; error?: string };
type EstadoPromos = { clave: string; promos: Record<string, PromoCerca[]> };
type EstadoConPromos = { clave: string; datos: PromosDeLista | null };

/** Las incompletas suelen ser muchas y valen menos: se muestran las primeras. */
const INCOMPLETAS_VISIBLES = 4;

function TuLista({ lista, onCambiarCantidad, onQuitar, onVaciar, onVer, onCambiarProducto, onTachar, onTerminar }: Props) {
  const { cuenta } = useCuenta();
  const [cambiando, setCambiando] = useState<ItemLista | null>(null);
  // La lista serializada: es la dependencia del efecto (un arreglo nuevo en cada
  // render dispararia una cotizacion por render) y lleva todo lo que se cotiza.
  // La zona tambien: cambiarla o borrarla vuelve a cotizar.
  // Hasta saber si hay zona guardada no se cotiza ni se pide elegirla: si no,
  // con zona guardada aparecia un instante "Elegi tu zona" y la cuenta del pais
  // (app-para-el-usuario).
  const { zona, lista: zonaLista } = useZona();
  const clave =
    lista.length > 0 && zonaLista
      ? JSON.stringify([lista.map((i) => [i.id_producto, i.cantidad]), zona?.cadenas ?? [], zona?.mayoristas ?? []])
      : "";
  const [estado, setEstado] = useState<Estado | null>(null);
  const [verTodas, setVerTodas] = useState(false);
  // Las promos dependen de que productos hay y de donde, no de las cantidades.
  const clavePromos =
    lista.length > 0 && zona ? JSON.stringify([lista.map((i) => i.id_producto), zona.latitud, zona.longitud]) : "";
  const [promos, setPromos] = useState<EstadoPromos | null>(null);
  const [conPromos, setConPromos] = useState<EstadoConPromos | null>(null);

  useEffect(() => {
    if (!clavePromos) return;
    let cancelado = false;
    const espera = setTimeout(() => {
      const [ids, latitud, longitud] = JSON.parse(clavePromos) as [string[], number, number];
      obtenerPromosDeProductos(ids, { latitud, longitud })
        .then((respuesta) => {
          if (!cancelado) setPromos({ clave: clavePromos, promos: respuesta });
        })
        // Las promos son un agregado: si fallan, la lista se ve igual.
        .catch(() => {
          if (!cancelado) setPromos({ clave: clavePromos, promos: {} });
        });
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [clavePromos]);

  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    // Se espera un momento: apretar "+" varias veces seguidas no tiene que
    // disparar una cotizacion por click.
    const espera = setTimeout(() => {
      const [pares, cadenas, mayoristas] = JSON.parse(clave) as [[string, number][], string[], string[]];
      cotizarLista(
        pares.map(([id_producto, cantidad]) => ({ id_producto, cantidad })),
        cadenas,
        // Los mayoristas cerca (openspec sumar-mayoristas): van aparte, al final.
        mayoristas,
      )
        .then((resultado) => {
          if (!cancelado) setEstado({ clave, resultado });
        })
        .catch((err) => {
          if (!cancelado) setEstado({ clave, error: err.message });
        });
    }, 250);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [clave]);

  // Mientras llega la cotizacion nueva se sigue mostrando la anterior: los
  // numeros cambian en el lugar en vez de parpadear.
  const r = estado?.resultado;
  const nombres = new Map(lista.map((i) => [i.id_producto, i.nombre]));
  const vista = r ? vistaDeLista(r, zona ? cadenasVisibles(zona) : null) : null;
  const enZona = vista?.alcance === "zona";
  const completas = vista?.completas ?? [];
  const incompletas = vista?.incompletas ?? [];
  // Cadenas de la comparacion cuyo precio sale de su tienda online (sumar-monarca):
  // se dice debajo de la lista, que en 375 px no tiene lugar al lado del nombre.
  const tiendaOnline = useCadenasTiendaOnline();
  const deTiendaOnline = [...completas, ...incompletas].map((c) => c.cadena).filter((c) => tiendaOnline.has(c));
  const comparados = r && vista ? productosComparados(r, vista) : lista.length;
  // El total con las promos cerca (total-con-promos-cerca): con los mismos
  // productos que el total de la zona, sin los que no tiene ninguna cadena cerca.
  const claveConPromos =
    zona && enZona && estado?.clave === clave
      ? JSON.stringify([
          lista.filter((i) => !vista!.noEnZona.includes(i.id_producto)).map((i) => [i.id_producto, i.cantidad]),
          zona.cadenas,
          zona.latitud,
          zona.longitud,
        ])
      : "";

  useEffect(() => {
    if (!claveConPromos) return;
    let cancelado = false;
    const [pares, cadenas, latitud, longitud] = JSON.parse(claveConPromos) as [[string, number][], string[], number, number];
    if (pares.length === 0) return;
    obtenerPromosDeLista(
      pares.map(([id_producto, cantidad]) => ({ id_producto, cantidad })),
      { cadenas, latitud, longitud }
    )
      .then((datos) => {
        if (!cancelado) setConPromos({ clave: claveConPromos, datos });
      })
      // Es un agregado: si falla, la lista se ve igual, sin la linea.
      .catch(() => {
        if (!cancelado) setConPromos({ clave: claveConPromos, datos: null });
      });
    return () => {
      cancelado = true;
    };
  }, [claveConPromos]);
  const nombrar = (ids: string[]) => listarConY(ids.map((id) => nombres.get(id) ?? id));
  // Sin zona no se nombra una cadena ganadora del pais: suele ser una que no
  // tenes cerca (arreglos-del-consejo). Los totales del pais quedan plegados.
  const sinZona = zonaLista && !zona;
  // La cifra: la mas barata contra la siguiente (app-para-el-usuario).
  const cifra = sinZona ? null : cifraDeLista(completas);
  const barata = cifra?.barata;
  const siguiente = cifra?.siguiente;
  const diferencia = cifra?.diferencia ?? 0;
  const comparacion = cifra?.comparacion ?? "sin_comparacion";
  // Con tus tarjetas (diseno-v2): la cifra incluye la mejor promo bancaria de hoy.
  const estadoPromos = usePromosBancarias();
  const tarjetas = useTarjetas();
  const topeRestante = useTopeRestante();
  const [eligiendoTarjetas, setEligiendoTarjetas] = useState(false);
  const promosVigentes = estadoPromos && estadoPromos !== "error" && zona ? estadoPromos.promos : [];
  const promosDeLaZona = zona ? conCadenasDePantalla(promosVigentes.filter((p) => p.cadenas.some((c) => zona.cadenas.includes(c)))) : [];
  const promosDeHoy = zona ? conCadenasDePantalla(promosDelDia(promosVigentes, diaDeLaSemana(hoyEnArgentina()), zona.cadenas, null)) : [];
  const conTarjeta = enZona ? cifraConTarjeta(completas, promosDeHoy, tarjetas, topeRestante) : null;
  // La cadena de la cifra: con tu tarjeta, la que gana con la promo; si no, la mas barata.
  const elegida = conTarjeta?.conTarjeta ? conTarjeta.mejor.cadena : barata;
  const misPromosDeHoy = promosDeHoy.filter((p) => tarjetas.entidades.includes(p.entidad));
  const otrasOpciones = enZona ? opcionesDelDia(completas, misPromosDeHoy, tarjetas, topeRestante).filter((o) => o.cadena.cadena !== elegida?.cadena) : [];
  // El precio de cada producto en la cadena de la cifra, y si otra de la zona lo tiene mas barato.
  const productoDe = new Map((r?.productos ?? []).map((p) => [p.id_producto, p]));
  const masBaratoDe = (id: string) => (enZona ? r?.zona?.mas_barato[id] : productoDe.get(id)?.mas_barato);
  // Una zona donde una sola cadena vende la lista: se dice, sin ahorro.
  const unicaDeLaZona = enZona && completas.length === 1 && incompletas.length === 0;
  const maximo = Math.max(...completas.map((c) => c.total), 1);
  const unidades = lista.reduce((suma, i) => suma + i.cantidad, 0);
  // Solo con la cotizacion y las promos de esta misma lista y zona: con una
  // cotizacion vieja, el filtro compararia contra los precios de otra zona.
  const mejorPromo = new Map<string, PromoCerca>();
  if (zona && estado?.clave === clave && r?.zona && promos?.clave === clavePromos) {
    const masBarato = r.zona.mas_barato;
    for (const item of lista) {
      const [mejor] = promosQueConvienen(promos.promos[item.id_producto], masBarato[item.id_producto]?.precio);
      if (mejor) mejorPromo.set(item.id_producto, mejor);
    }
  }
  const resumenPromos = resumenPromosDeLista(mejorPromo.size);
  const lineaPromos =
    claveConPromos && conPromos?.clave === claveConPromos && completas[0]
      ? lineaPromosDeLista(conPromos.datos, { cadena: completas[0].cadena, total: completas[0].total })
      : null;
  // El cambio de precio de la cadena mas barata de la zona (historia-de-precio).
  // Misma condicion que las promos: solo con la cotizacion de esta lista y zona.
  const cambioDeZona = new Map<string, string>();
  const claseDeCambio = new Map<string, string>();
  if (zona && estado?.clave === clave && r?.zona) {
    for (const item of lista) {
      const elegido = r.zona.mas_barato[item.id_producto];
      if (elegido?.cambio) {
        cambioDeZona.set(item.id_producto, textoCambioLista(elegido.cambio, elegido.cadena));
        claseDeCambio.set(item.id_producto, claseCambio(elegido.cambio));
      }
    }
  }

  // El mensaje para compartir (resultado-para-compartir): las cadenas de la zona
  // con la lista completa, solo con la cotizacion de esta misma lista y zona.
  const datosParaCompartir = (): DatosParaCompartir => ({
    titulo: "Mi compra del súper",
    texto: textoDelResultado({
      items: lista,
      zona: zona ? rotuloZona(zona) : null,
      completas: enZona && estado?.clave === clave ? completas : [],
      comparados,
      fecha: r?.fecha_datos ?? null,
      hoy: hoyEnArgentina(),
      formatearPesos,
    }),
    url: `${origenPublico()}/lista?l=${listaALink(lista)}`,
  });
  const botonResultado = enZona && (
    <div className="mt-3">
      <BotonCompartir
        etiqueta="📲 Mandar el resultado"
        copiarTexto
        datos={datosParaCompartir}
        clase="rounded-full bg-white text-marca font-bold text-sm px-4 min-h-11"
        claseAviso="text-xs text-white/90 break-all"
      />
    </div>
  );

  return (
    <section aria-labelledby="titulo-lista" className="mb-10 tarjeta p-4 sm:p-6">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <h2 id="titulo-lista" className="font-display text-2xl text-tinta">
          Tu lista
        </h2>
        <p className="text-xs text-tinta-suave">
          {lista.length} {lista.length === 1 ? "producto" : "productos"}
          {unidades > lista.length && ` · ${unidades} unidades`}
          {" · "}
          <button onClick={onVaciar} className="py-1 underline underline-offset-2 hover:text-tinta">
            vaciar
          </button>
        </p>
      </div>
      {/* Mandar la lista por WhatsApp (openspec compartir-y-pegar-la-lista): un
          texto que se entiende sin abrir el link, mas el link que la rearma. */}
      <div className="mb-4">
        <BotonCompartir etiqueta="Compartir lista" copiarTexto datos={datosParaCompartir} />
      </div>

      {/* Si llevo la compra al super: ¿la hizo? (confirmar-compra-online). */}
      <ConfirmarCompraOnline />

      {zona && vista && (
        <div className="mb-3 text-sm">
          <p className="text-xs font-bold text-ahorro uppercase tracking-wide">📍 En tu zona · {rotuloZona(zona)}</p>
          {vista.nadaEnZona && (
            <p className="text-tinta-media mt-1">
              Ninguna cadena cerca informa precios de tus productos. Abajo, cuánto salen en las cadenas del país.
            </p>
          )}
          {enZona && vista.noEnZona.length > 0 && (
            <p className="text-aviso mt-1">
              {/* SEPA es una lista de precios, no de stock: no se puede decir que
                  "no se consigue" (arreglos-segundo-explore). */}
              Ninguna cadena cerca informa precio de: {nombrar(vista.noEnZona)}. La comparación es con{" "}
              {comparados === 1 ? "el otro producto" : `los otros ${comparados}`}.
            </p>
          )}
          {resumenPromos && <p className="text-tinta font-semibold mt-1">🏷️ {resumenPromos}: mirá debajo de cada uno.</p>}
        </div>
      )}

      {sinZona && r && (
        <PreguntaZona
          className="mb-5"
          texto={`Elegí tu zona y te decimos en qué súper cerca te conviene comprar ${lista.length === 1 ? "tu producto" : `tus ${lista.length} productos`} y qué está en promo cerca tuyo.`}
        />
      )}
      {barata && conTarjeta?.conTarjeta && conTarjeta.mejor.pago && conTarjeta.mejor.promo ? (
        <div className="mb-3 rounded-2xl fondo-marca text-white p-4 sm:p-5 shadow-flotante" aria-label="Dónde te conviene">
          <p className="text-sm font-semibold text-white/85">
            Tu compra · {comparados} {comparados === 1 ? "producto" : "productos"} · hoy
          </p>
          <p className="mt-1 text-3xl sm:text-4xl font-extrabold numero tracking-tight">
            {formatearPesos(conTarjeta.mejor.pago.pagaEnCaja)} <span className="text-xl sm:text-2xl font-bold">en {conTarjeta.mejor.cadena.cadena}</span>
          </p>
          <p className="text-sm text-white/90">
            pagando con {conTarjeta.mejor.promo.entidad} ({conTarjeta.mejor.promo.porcentaje}%)
            {conTarjeta.mejor.pago.teDevuelven > 0 && ` y te devuelven ${formatearPesos(conTarjeta.mejor.pago.teDevuelven)} en ${textoPlazo(conTarjeta.mejor.promo)}`}
            {(() => {
              const queda = textoTopeRestante(conTarjeta.mejor.promo, conTarjeta.mejor.pago, formatearPesos);
              return queda ? ` (${queda})` : null;
            })()}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/15 border border-white/25 px-3 py-2">
              <p className="text-base font-bold numero">{formatearPesos(conTarjeta.sinPromo.total)}</p>
              <p className="text-[11px] text-white/85">{conTarjeta.sinPromo.cadena}, sin promo bancaria</p>
            </div>
            <div className="rounded-2xl bg-white text-tinta px-3 py-2">
              <p className="text-base font-bold numero">{formatearPesos(conTarjeta.mejor.final)}</p>
              <p className="text-[11px] text-tinta-media">{conTarjeta.mejor.cadena.cadena} con tu tarjeta</p>
            </div>
          </div>
          {botonResultado}
        </div>
      ) : barata ? (
        <div className="mb-3 rounded-2xl fondo-marca text-white p-4 sm:p-5 shadow-flotante" aria-label="Dónde te conviene">
          <p className="text-sm font-semibold text-white/85">
            {unicaDeLaZona ? "La única cadena de tu zona con tus productos" : `Tu compra · ${comparados} ${comparados === 1 ? "producto" : "productos"}`}
          </p>
          <p className="mt-1 text-3xl sm:text-4xl font-extrabold numero tracking-tight">
            {formatearPesos(barata.total)} <span className="text-xl sm:text-2xl font-bold">en {barata.cadena}</span>
          </p>
          {tiendaOnline.has(barata.cadena) && <p className="text-xs text-white/85">{TEXTO_TIENDA_ONLINE}</p>}
          {siguiente && comparacion !== "sin_comparacion" && (
            <p className="mt-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs sm:text-sm font-bold">
              {comparacion === "ahorro"
                ? `${formatearPesos(diferencia)} menos que en ${siguiente.cadena}`
                : `Casi lo mismo que en ${siguiente.cadena}: ${formatearPesos(diferencia)} de diferencia`}
            </p>
          )}
          {botonResultado}
        </div>
      ) : null}
      {barata && enZona && promosVigentes.length > 0 && (
        <div className="mb-5">
          <p className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-papel-hundido px-3 py-2 text-sm text-tinta">
            <span>
              💳 {tarjetas.entidades.length > 0 ? <>Calculado con <strong>tus tarjetas</strong></> : "Marcá tus tarjetas y te decimos con qué pagar"}
            </span>
            <button type="button" onClick={() => setEligiendoTarjetas((v) => !v)} className="text-xs font-bold text-marca underline underline-offset-2 min-h-8">
              {tarjetas.entidades.length > 0 ? "Cambiar" : "Marcar"}
            </button>
          </p>
          {eligiendoTarjetas && (
            <div className="mt-2">
              <MisTarjetas promos={promosVigentes} onListo={() => setEligiendoTarjetas(false)} />
            </div>
          )}
        </div>
      )}
      {r && !barata && !sinZona && r.productos.length > 0 && (
        <p className="text-sm text-tinta-media mb-5">
          Ninguna cadena {enZona && "de tu zona "}tiene todos los productos de tu lista, así que los totales no se comparan entre sí. Abajo,
          cuántos tiene cada una.
        </p>
      )}
      {estado?.error && <p className="text-sm text-alerta mb-4">{estado.error}</p>}

      {onTerminar && lista.some((i) => i.tachado) && (
        <button type="button" onClick={onTerminar} className="mb-3 w-full sm:w-auto rounded-xl fondo-marca text-white text-sm font-bold px-4 min-h-11">
          Terminé la compra
        </button>
      )}
      <ul className="divide-y divide-linea border-y border-linea mb-5">
        {lista.map((item) => (
          <li key={item.id_producto} className="py-2.5 flex gap-3">
            {onTachar && (
              // La casilla mide 24 px y lo que se toca, 32 x 48.
              <label className="shrink-0 w-8 h-12 grid place-items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.tachado === true}
                  onChange={() => onTachar(item.id_producto)}
                  aria-label={`${item.nombre}, en el changuito`}
                  className="w-6 h-6 accent-marca cursor-pointer"
                />
              </label>
            )}
            <div className={item.tachado ? "shrink-0 opacity-50" : "shrink-0"}>
              <FotoProducto idProducto={item.id_producto} tam={48} />
            </div>
            <div className="flex-1 min-w-0">
            {/* Lo que se dijo o escribio al anotarlo (dictar-la-lista): "Fideos". */}
            {item.pedido && <p className="text-[11px] font-extrabold uppercase tracking-wide text-marca">{item.pedido}</p>}
            {/* El nombre entero arriba y, debajo, la cantidad y el precio (app-para-el-usuario): al lado de los botones quedaba cortado. */}
            <div className="flex items-start gap-2">
              <button
                onClick={() => onVer(item.id_producto)}
                className={`flex-1 min-w-0 min-h-6 text-left text-sm line-clamp-2 hover:text-marca ${item.tachado ? "line-through text-tinta-suave" : "text-tinta"}`}
              >
                {item.nombre}
              </button>
              <button
                onClick={() => onQuitar(item.id_producto)}
                className="w-7 h-7 -mt-1 shrink-0 text-tinta-suave hover:text-alerta"
                aria-label={`Quitar ${item.nombre}`}
              >
                ×
              </button>
            </div>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <span className="flex items-center gap-1 shrink-0" role="group" aria-label={`Cantidad de ${item.nombre}`}>
                <button
                  onClick={() => onCambiarCantidad(item.id_producto, item.cantidad - 1)}
                  disabled={item.cantidad <= 1}
                  className="w-7 h-7 rounded-full border border-linea text-tinta-media disabled:opacity-40 hover:border-tinta"
                  aria-label="Una menos"
                >
                  −
                </button>
                <span className="w-6 text-center text-sm numero">{item.cantidad}</span>
                <button
                  onClick={() => onCambiarCantidad(item.id_producto, item.cantidad + 1)}
                  disabled={item.cantidad >= MAXIMO_UNIDADES}
                  className="w-7 h-7 rounded-full border border-linea text-tinta-media disabled:opacity-40 hover:border-tinta"
                  aria-label="Una más"
                >
                  +
                </button>
              </span>
              <span className="ml-auto flex items-center gap-2.5">
                {onCambiarProducto && (
                  <button
                    type="button"
                    onClick={() => setCambiando(item)}
                    aria-label={`Cambiar ${item.nombre}`}
                    className="rounded-full border border-linea-fuerte px-3 min-h-8 text-xs font-bold text-tinta hover:border-marca"
                  >
                    Cambiar
                  </button>
                )}
                <span className="text-right text-sm font-bold text-tinta numero">
                  {elegida && productoDe.get(item.id_producto)?.precios?.[elegida.cadena] !== undefined
                    ? formatearPesos(productoDe.get(item.id_producto)!.precios![elegida.cadena] * item.cantidad)
                    : ""}
                </span>
              </span>
            </div>
            {(() => {
              const otro = masBaratoDe(item.id_producto);
              const enBarata = elegida ? productoDe.get(item.id_producto)?.precios?.[elegida.cadena] : undefined;
              return elegida && otro && otro.cadena !== elegida.cadena && enBarata !== undefined && otro.precio < enBarata - 0.5 ? (
                <p className="text-xs text-tinta-media mt-0.5">
                  Más barato en {otro.cadena}: <span className="numero">{formatearPesos(otro.precio)}</span>
                </p>
              ) : null;
            })()}
            {cambioDeZona.has(item.id_producto) && (
              <p className={`text-xs mt-0.5 ${claseDeCambio.get(item.id_producto)}`}>{cambioDeZona.get(item.id_producto)}</p>
            )}
            {mejorPromo.has(item.id_producto) && (
              <div className="mt-1.5 mb-0.5 pl-3 border-l-2 border-ahorro">
                <PromoCercana promo={mejorPromo.get(item.id_producto)!} />
              </div>
            )}
            </div>
          </li>
        ))}
      </ul>

      {cambiando && onCambiarProducto && (
        <CambiarProducto item={cambiando} onElegir={(nuevo) => onCambiarProducto(cambiando.id_producto, nuevo)} onCerrar={() => setCambiando(null)} />
      )}

      {barata && vista && (vista.combinando < barata.total - 0.5 || lineaPromos) && (
        <details className="mb-3 border-b border-linea pb-3 group">
          <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
            Más formas de ahorrar
            <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
          </summary>
          {vista.combinando < barata.total - 0.5 && (
            <p className="text-sm text-tinta-media mt-1">
              Comprando cada producto donde está más barato{enZona && " en tu zona"}, {formatearPesos(vista.combinando)},
              aunque eso es ir a varias cadenas.
            </p>
          )}
          {/* Aparte del total de siempre, que sigue a precio de lista (total-con-promos-cerca). */}
          {lineaPromos && (
            <div className="mt-3 pl-3 border-l-2 border-ahorro text-sm">
              <p className={lineaPromos.cambia ? "text-tinta font-semibold" : "text-tinta"}>{lineaPromos.texto}</p>
              {lineaPromos.aviso && <p className="text-xs text-tinta-suave mt-0.5">{lineaPromos.aviso}</p>}
            </div>
          )}
        </details>
      )}

      {/* Llevar la compra a Carrefour o Dia (carrito-del-super): con zona y una cifra. */}
      {zona && enZona && elegida && <LlevarAlSuper cadenasZona={zona.cadenas} cadenaCifra={elegida.cadena} totales={completas} lista={lista} productos={r?.productos ?? []} />}

      {/* Las otras cadenas con su promo de hoy y su mejor dia (diseno-v2). */}
      <OtrasOpcionesHoy
        opciones={otrasOpciones}
        promosDeLaZona={promosDeLaZona}
        tarjetas={tarjetas}
        combinando={vista && elegida && vista.combinando < elegida.total - 0.5 ? vista.combinando : null}
      />

      {(completas.length > 0 || incompletas.length > 0) && (
        <details className="mb-5 border-b border-linea pb-3 group" open={!barata && !sinZona}>
          <summary className="cursor-pointer list-none flex items-center justify-between min-h-11 text-base font-bold text-tinta">
            {enZona ? "Todas las cadenas, a precio de lista" : sinZona ? "Todas las cadenas del país, a precio de lista" : "Otras cadenas"}
            <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
          </summary>
          <div className="mt-2">
      {completas.length > 0 && (
        <>
          <h3 className="text-base font-bold text-tinta mb-2">
            Con todos tus productos
          </h3>
          <ul className="space-y-1.5 mb-5">
            {completas.map((c) => (
              <li key={c.cadena} className="grid grid-cols-[minmax(0,9rem)_1fr_auto] sm:grid-cols-[11rem_1fr_auto] items-center gap-3">
                <span className={`text-sm truncate ${c === barata ? "text-tinta font-semibold" : "text-tinta-media"}`}>
                  {c.cadena}
                </span>
                <span className="h-2 bg-papel-hundido rounded-full overflow-hidden" aria-hidden="true">
                  <span
                    className={`block h-full rounded-full ${c === barata ? "bg-ahorro" : "bg-marca/40"}`}
                    style={{ width: `${(c.total / maximo) * 100}%` }}
                  />
                </span>
                <span className={`numero text-sm text-right ${c === barata ? "font-semibold text-tinta" : "text-tinta-media"}`}>
                  {formatearPesos(c.total)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {incompletas.length > 0 && (
        <>
          <h3 className="text-base font-bold text-tinta mb-2">
            Les falta algún producto
          </h3>
          <ul className="divide-y divide-linea mb-2">
            {(verTodas ? incompletas : incompletas.slice(0, INCOMPLETAS_VISIBLES)).map((c) => (
              <li key={c.cadena} className="py-1.5">
                <span className="flex items-baseline justify-between gap-3 text-sm text-tinta-media">
                  <span className="truncate">{c.cadena}</span>
                  <span className="numero shrink-0">
                    {formatearPesos(c.total)}{" "}
                    <span className="text-xs text-tinta-suave">
                      por {c.productos_con_precio} de {comparados}
                    </span>
                  </span>
                </span>
                <span className="block text-xs text-tinta-suave">
                  No tiene {c.faltan.map((id) => nombres.get(id) ?? id).join(", ")}
                </span>
              </li>
            ))}
          </ul>
          {incompletas.length > INCOMPLETAS_VISIBLES && (
            <button
              onClick={() => setVerTodas((v) => !v)}
              className="text-xs text-tinta-media underline underline-offset-2 hover:text-tinta mb-5"
            >
              {verTodas ? "Ver menos" : `Ver las ${incompletas.length - INCOMPLETAS_VISIBLES} restantes`}
            </button>
          )}
          {incompletas.length <= INCOMPLETAS_VISIBLES && <div className="mb-3" />}
        </>
      )}

      {deTiendaOnline.length > 0 && (
        <p className="text-xs text-tinta-suave -mt-2 mb-5">
          {listarConY(deTiendaOnline)}: {TEXTO_TIENDA_ONLINE}, porque no {deTiendaOnline.length === 1 ? "informa" : "informan"} a SEPA.
        </p>
      )}

      {enZona && vista && vista.otras.length > 0 && r && (
        <details className="mb-5 group">
          <summary className="cursor-pointer text-sm text-tinta-media underline underline-offset-2 hover:text-tinta">
            Otras cadenas del país ({vista.otras.length})
          </summary>
          <p className="text-xs text-tinta-suave mt-2 mb-1">
            No tienen sucursal en tu zona, así que no entran en la comparación.
          </p>
          <ul className="divide-y divide-linea">
            {vista.otras.map((c) => (
              <li key={c.cadena} className="py-1.5 flex items-baseline justify-between gap-3 text-sm text-tinta-media">
                <span className="truncate">{c.cadena}</span>
                <span className="numero shrink-0">
                  {formatearPesos(c.total)}
                  {!c.completa && (
                    <span className="text-xs text-tinta-suave">
                      {" "}
                      por {c.productos_con_precio} de {r.productos.length}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}

          </div>
        </details>
      )}

      {/* Mayoristas cerca, aparte de los totales (openspec sumar-mayoristas).
          Fuera del desplegable de todas las cadenas: ahi quedaba escondido. */}
      {zona && r?.mayoristas && <MayoristasDeTuLista filas={r.mayoristas} />}

      {r && r.no_encontrados.length > 0 && (
        <p className="text-xs text-aviso mb-3">
          {r.no_encontrados.length === 1 ? "Un producto ya no tiene" : `${r.no_encontrados.length} productos ya no tienen`}{" "}
          precio en dos o más cadenas hoy:{" "}
          {r.no_encontrados.map((id) => nombres.get(id) ?? id).join(", ")}.
        </p>
      )}

      <p className="text-xs text-tinta-suave leading-relaxed">
        El precio de cada cadena es la mediana entre todas sus sucursales del país
        {r?.fecha_datos && `, con precios del ${fechaEnPalabras(r.fecha_datos)}`}. En tu sucursal puede variar. Solo
        cuentan los precios que coinciden con el resto del mercado. {dondeSeGuarda(cuenta !== null)}
      </p>
      <AtribucionFotos />
    </section>
  );
}

export default TuLista;
