import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Mic } from "lucide-react";
import { buscarProductos, cotizarLista, obtenerSugeridos } from "../api/client";
import { useZona } from "../contexto/zona";
import { constructorDeVoz } from "../contexto/useDictado";
import { formatearPesos } from "../utils/formato";
import { nombreParaLista } from "../utils/nombreParaLista";
import { cadenasVisibles } from "../utils/zona";
import { textoPedido } from "../utils/lista";
import { opcionesParaCambiar, unaPorMarcaPrimero, type OpcionCambio, type OrdenCambio } from "../utils/cambiarProducto";
import type { ItemLista, ProductoComparado } from "../types";
import Dictado from "./compra/Dictado";
import FotoProducto from "./FotoProducto";
import Icono from "./Icono";

/*
  Cambiar un producto de la lista (openspec dictar-la-lista). Va primero en la
  ficha: "fideos" anota una marca cualquiera y el dictado a veces entiende otra
  cosa, asi que corregirlo es de todos los dias (pedido del 29-12). Un campo que
  busca mientras se escribe y, sin escribir, otras marcas de lo pedido, con foto.
  Todo sale del indice en memoria de la API: sugeridos y una cotizacion.
*/

const SUGERIDOS = 8;
// Hasta 50 entran en una cotizacion.
const DE_LA_BUSQUEDA = 40;
const ESPERA_AL_ESCRIBIR_MS = 300;

type Buscado = { consulta: string; ids?: string[]; error?: boolean };

/** Los ids con su precio en la zona, de una sola cotizacion. null mientras llega. */
function useOpciones(ids: string[] | null): { opciones: OpcionCambio[] | null; fallo: boolean } {
  const { zona } = useZona();
  const clave = ids ? JSON.stringify([ids, zona?.cadenas ?? []]) : "";
  const [r, setR] = useState<{ clave: string; opciones: OpcionCambio[] | null } | null>(null);
  useEffect(() => {
    if (!clave) return;
    const [pedir, cadenas] = JSON.parse(clave) as [string[], string[]];
    if (pedir.length === 0) return;
    let cancelado = false;
    cotizarLista(
      pedir.map((id_producto) => ({ id_producto, cantidad: 1 })),
      cadenas,
    )
      .then((x) => !cancelado && setR({ clave, opciones: opcionesParaCambiar(x, pedir, zona ? cadenasVisibles(zona) : null) }))
      .catch(() => !cancelado && setR({ clave, opciones: null }));
    return () => {
      cancelado = true;
    };
  }, [clave, zona]);
  if (ids?.length === 0) return { opciones: [], fallo: false };
  const vigente = r?.clave === clave ? r : null;
  return { opciones: vigente?.opciones ?? null, fallo: vigente !== null && vigente.opciones === null };
}

const precioDe = (o: OpcionCambio) => (o.precio !== null ? formatearPesos(o.precio) : "");

export default function CambiarProducto({
  item,
  onElegir,
  children,
}: {
  item: ItemLista;
  onElegir: (nuevo: ItemLista) => void;
  /** Lo que sigue en la ficha; mientras se busca, el lugar es de los resultados. */
  children?: ReactNode;
}) {
  const [texto, setTexto] = useState("");
  const [dictando, setDictando] = useState(false);
  const [baratos, setBaratos] = useState(false);
  const [sugeridos, setSugeridos] = useState<string[] | null>(null);
  const [buscado, setBuscado] = useState<Buscado | null>(null);
  const consulta = texto.trim();
  const buscando = consulta.length >= 2;

  // Lo que trae lo pedido, una por marca primero: la categoria de "spray" es toda la
  // perfumeria. Si se sumo sin pedirlo, las marcas mas comunes de su categoria.
  const pedido = item.pedido ?? (item.categoria ? undefined : item.nombre.split(" ").slice(0, 2).join(" "));
  useEffect(() => {
    let cancelado = false;
    const deLaCategoria = () => (item.categoria ? obtenerSugeridos([item.categoria], SUGERIDOS).then((r): ProductoComparado[] => r[item.categoria!] ?? []) : Promise.resolve([]));
    const traer = pedido
      ? buscarProductos(pedido).then((r) => (r.some((p) => p.id_producto !== item.id_producto) ? unaPorMarcaPrimero(r) : deLaCategoria()))
      : deLaCategoria();
    traer
      .then((r) => !cancelado && setSugeridos(r.map((p) => p.id_producto).filter((id) => id !== item.id_producto).slice(0, SUGERIDOS)))
      .catch(() => !cancelado && setSugeridos([]));
    return () => {
      cancelado = true;
    };
  }, [item.categoria, item.id_producto, pedido]);

  useEffect(() => {
    if (!buscando) return;
    let cancelado = false;
    const espera = setTimeout(() => {
      buscarProductos(consulta, { limite: DE_LA_BUSQUEDA + 1, parecidos: true })
        .then((r) => !cancelado && setBuscado({ consulta, ids: r.map((p) => p.id_producto).filter((id) => id !== item.id_producto).slice(0, DE_LA_BUSQUEDA) }))
        .catch(() => !cancelado && setBuscado({ consulta, error: true }));
    }, ESPERA_AL_ESCRIBIR_MS);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [consulta, buscando, item.id_producto]);

  const vigente = buscado?.consulta === consulta ? buscado : null;
  const comunes = useOpciones(sugeridos);
  const encontrados = useOpciones(buscando ? (vigente?.ids ?? null) : null);

  const orden: OrdenCambio = baratos ? "baratos" : "comunes";
  const ordenadas = (opciones: OpcionCambio[] | null) =>
    orden === "baratos" ? [...(opciones ?? [])].sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity)) : (opciones ?? []);
  const lista = ordenadas(buscando ? encontrados.opciones : comunes.opciones);

  const elegir = (o: OpcionCambio) =>
    onElegir({
      id_producto: o.producto.id_producto,
      nombre: nombreParaLista(o.producto),
      cantidad: item.cantidad,
      categoria: o.producto.categoria,
      // Era otra cosa (dijo "sprite" y se entendio "spray"): lo pedido tambien se corrige.
      ...(buscando && o.producto.categoria !== item.categoria ? { pedido: textoPedido(consulta) } : {}),
    });

  const dicho = useCallback((t: string) => setTexto(t.replace(/[.,;]+$/, "")), []);
  const cerrarDictado = useCallback(() => setDictando(false), []);

  return (
    <div className="compra">
      <div className="flex gap-2">
        <input
          type="search"
          enterKeyHint="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          placeholder="Buscar otro: marca o producto"
          aria-label="Buscar otro producto para reemplazarlo"
          autoComplete="off"
          className="h-13 min-w-0 flex-1 rounded-2xl bg-papel-hundido px-4 text-[17px] font-semibold"
        />
        {constructorDeVoz() && (
          <button type="button" onClick={() => setDictando(true)} aria-label="Decir cuál querías" className="grid size-13 flex-none place-items-center rounded-2xl bg-papel-hundido">
            <Icono de={Mic} />
          </button>
        )}
      </div>

      {(lista.length > 1 || !buscando) && (
        <div className="titulo-compra">
          <h3>{buscando ? "Tocá el que querías" : "O elegí uno de estos"}</h3>
          {lista.length > 1 && (
            <button type="button" className="accion-texto" aria-pressed={baratos} onClick={() => setBaratos(!baratos)}>
              {baratos ? "Más comunes" : "Más baratos"}
            </button>
          )}
        </div>
      )}

      {buscando ? (
        <>
          {(vigente?.error || encontrados.fallo) && <p className="py-4 font-semibold text-tinta-media">No se pudo buscar. Revisá la conexión.</p>}
          {vigente?.ids?.length === 0 && <p className="py-4 font-semibold text-tinta-media">No encontramos eso. Probá con la marca o una palabra más corta.</p>}
          {!vigente?.error && !encontrados.fallo && !encontrados.opciones && <p className="py-4 text-tinta-media">Buscando…</p>}
          <ul>
            {lista.map((o) => (
              <li key={o.producto.id_producto} className="ren">
                <button type="button" className="prod" onClick={() => elegir(o)}>
                  <span className="mini" aria-hidden="true">
                    <FotoProducto idProducto={o.producto.id_producto} categoria={o.producto.categoria} tam={52} />
                  </span>
                  <span className="datos">
                    <b>{nombreParaLista(o.producto)}</b>
                    <small>{[precioDe(o) && `desde ${precioDe(o)}`, o.donde].filter(Boolean).join(" · ")}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {comunes.fallo && <p className="py-2 text-sm text-tinta-media">No pudimos traer opciones. Buscalo por su nombre.</p>}
          {comunes.opciones?.length === 0 && <p className="py-2 text-sm text-tinta-media">Buscalo por su nombre o su marca.</p>}
          {!comunes.opciones && !comunes.fallo && <p className="py-2 text-sm text-tinta-media">Buscando opciones…</p>}
          <div className="desliza">
            {lista.map((o) => (
              <button key={o.producto.id_producto} type="button" className="suelto" onClick={() => elegir(o)}>
                <span className="marco" aria-hidden="true">
                  <FotoProducto idProducto={o.producto.id_producto} categoria={o.producto.categoria} tam={72} />
                </span>
                <span className="nombre">{nombreParaLista(o.producto)}</span>
                <span className="hace">{[precioDe(o), !o.donde.startsWith("En ") && o.donde].filter(Boolean).join(" · ")}</span>
              </button>
            ))}
          </div>
          {children}
        </>
      )}
      {dictando && <Dictado onDicho={dicho} onCerrar={cerrarDictado} ejemplo="Sprite de dos litros…" queEscribir="el producto" />}
    </div>
  );
}
