import { useEffect, useRef, useState, type FormEvent } from "react";
import { buscarProductos, cotizarLista, obtenerSugeridos } from "../api/client";
import { useZona } from "../contexto/zona";
import { formatearPesos } from "../utils/formato";
import { nombreParaLista } from "../utils/nombreParaLista";
import { cadenasVisibles } from "../utils/zona";
import { opcionesParaCambiar, type OpcionCambio, type OrdenCambio } from "../utils/cambiarProducto";
import type { ItemLista } from "../types";
import FotoProducto from "./FotoProducto";

/*
  Cambiar un producto de la lista (openspec dictar-la-lista): "me pusieron
  los fideos mas baratos y quiero otros". Las marcas mas comunes de su
  categoria, con el precio mas bajo en los super de la zona, y un buscador.
  Todo sale del indice en memoria de la API: sugeridos y una cotizacion.
*/

const SUGERIDOS = 8;
const DE_LA_BUSQUEDA = 8;

type Props = {
  item: ItemLista;
  onElegir: (nuevo: ItemLista) => void;
  onCerrar: () => void;
};

function CambiarProducto({ item, onElegir, onCerrar }: Props) {
  const { zona } = useZona();
  const [sugeridos, setSugeridos] = useState<string[] | null>(item.categoria ? null : []);
  const [buscados, setBuscados] = useState<string[]>([]);
  const [busqueda, setBusqueda] = useState(item.categoria ? "" : (item.pedido ?? item.nombre.split(" ").slice(0, 2).join(" ")));
  const [buscando, setBuscando] = useState(false);
  const [opciones, setOpciones] = useState<OpcionCambio[] | null>(null);
  const [fallo, setFallo] = useState(false);
  const [orden, setOrden] = useState<OrdenCambio>("comunes");
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => titulo.current?.focus(), []);
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [onCerrar]);

  // Las marcas mas comunes de la categoria, una vez.
  useEffect(() => {
    if (!item.categoria) return;
    let cancelado = false;
    obtenerSugeridos([item.categoria], SUGERIDOS)
      .then((r) => !cancelado && setSugeridos((r[item.categoria!] ?? []).map((p) => p.id_producto)))
      .catch(() => !cancelado && setSugeridos([]));
    return () => {
      cancelado = true;
    };
  }, [item.categoria]);

  // Sin categoria, la hoja abre buscando lo pedido.
  const buscoAlAbrir = useRef(false);
  useEffect(() => {
    if (item.categoria || buscoAlAbrir.current || busqueda.trim().length < 2) return;
    buscoAlAbrir.current = true;
    void buscar(busqueda);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Una sola cotizacion con el producto de ahora, los sugeridos y lo buscado.
  const ids = sugeridos === null ? null : [...new Set([item.id_producto, ...sugeridos, ...buscados])];
  const clave = ids ? JSON.stringify([ids, zona?.cadenas ?? []]) : "";
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    const [pedir, cadenas] = JSON.parse(clave) as [string[], string[]];
    cotizarLista(
      pedir.map((id_producto) => ({ id_producto, cantidad: 1 })),
      cadenas
    )
      .then((r) => {
        if (cancelado) return;
        setFallo(false);
        setOpciones(opcionesParaCambiar(r, pedir, zona ? cadenasVisibles(zona) : null));
      })
      .catch(() => !cancelado && setFallo(true));
    return () => {
      cancelado = true;
    };
  }, [clave, zona]);

  async function buscar(consulta: string) {
    const q = consulta.trim();
    if (q.length < 2) return;
    setBuscando(true);
    try {
      const encontrados = await buscarProductos(q);
      setBuscados(encontrados.slice(0, DE_LA_BUSQUEDA).map((p) => p.id_producto));
      setOrden("comunes");
    } catch {
      setFallo(true);
    } finally {
      setBuscando(false);
    }
  }
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    void buscar(busqueda);
  };

  const ordenadas = opciones ? [...opciones] : [];
  if (orden === "baratos") ordenadas.sort((a, b) => (a.precio ?? Infinity) - (b.precio ?? Infinity));
  // Lo buscado va primero en "Más comunes": es lo que se pidió recien.
  if (orden === "comunes" && buscados.length > 0) {
    const posicion = new Map(buscados.map((id, i) => [id, i]));
    ordenadas.sort((a, b) => (posicion.get(a.producto.id_producto) ?? 99) - (posicion.get(b.producto.id_producto) ?? 99));
  }
  const conZona = zona !== null;

  const elegir = (o: OpcionCambio) => {
    if (o.producto.id_producto !== item.id_producto) {
      onElegir({
        id_producto: o.producto.id_producto,
        nombre: nombreParaLista(o.producto),
        cantidad: item.cantidad,
        categoria: o.producto.categoria,
      });
    }
    onCerrar();
  };

  return (
    <div className="fixed inset-0 z-[1500] bg-tinta/60 flex items-end sm:items-center justify-center" role="dialog" aria-modal="true" aria-labelledby="titulo-cambiar">
      <div className="w-full sm:max-w-md bg-papel rounded-t-3xl sm:rounded-3xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="min-w-0">
            {item.pedido && <p className="text-xs font-extrabold uppercase tracking-wide text-marca">Pediste “{item.pedido}”</p>}
            <h2 id="titulo-cambiar" ref={titulo} tabIndex={-1} className="text-xl font-bold text-tinta focus:outline-none">
              Elegí otro producto
            </h2>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="w-11 h-11 -mr-2 grid place-items-center text-2xl text-tinta-media shrink-0">
            ×
          </button>
        </div>

        <div role="group" aria-label="Ordenar" className="flex rounded-xl bg-papel-hundido p-1 mb-3">
          {(["comunes", "baratos"] as const).map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={orden === o}
              onClick={() => setOrden(o)}
              className={`flex-1 rounded-lg py-2 text-sm min-h-10 ${orden === o ? "bg-papel font-bold text-tinta shadow-sm" : "font-semibold text-tinta-media"}`}
            >
              {o === "comunes" ? "Más comunes" : "Más baratos"}
            </button>
          ))}
        </div>

        {fallo && !opciones && <p className="text-sm text-aviso mb-3">No pudimos traer las opciones. Probá de nuevo.</p>}
        {!opciones && !fallo && <p className="text-sm text-tinta-suave mb-3">Buscando opciones…</p>}
        {opciones && (
          <ul className="flex flex-col gap-2 mb-3">
            {ordenadas.map((o) => {
              const actual = o.producto.id_producto === item.id_producto;
              return (
                <li key={o.producto.id_producto}>
                  <button
                    type="button"
                    onClick={() => elegir(o)}
                    aria-current={actual ? "true" : undefined}
                    className={`w-full text-left flex items-center gap-3 rounded-2xl px-3 py-2.5 bg-papel ${actual ? "border-2 border-marca" : "border border-linea hover:border-marca-borde"}`}
                  >
                    <FotoProducto idProducto={o.producto.id_producto} tam={40} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-bold text-tinta leading-snug">{nombreParaLista(o.producto)}</span>
                      <span className="block text-xs text-tinta-media">{o.donde}</span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-extrabold text-tinta numero">{o.precio !== null ? `desde ${formatearPesos(o.precio)}` : ""}</span>
                      {actual && <span className="block text-[11px] font-extrabold text-marca">EN TU LISTA</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <form onSubmit={enviar} className="flex gap-2">
          <label htmlFor="buscar-otro" className="sr-only">
            Buscar otra marca o tipo
          </label>
          <input
            id="buscar-otro"
            type="search"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Otra marca o tipo…"
            className="flex-1 min-w-0 rounded-2xl border border-linea-fuerte bg-papel px-3.5 py-3 text-base text-tinta placeholder:text-tinta-suave focus:outline-none focus:border-tinta"
          />
          <button type="submit" disabled={buscando || busqueda.trim().length < 2} className="shrink-0 rounded-2xl bg-tinta text-white text-sm font-bold px-4 min-h-12 disabled:opacity-50">
            {buscando ? "…" : "Buscar"}
          </button>
        </form>
        <p className="text-xs text-tinta-media mt-3 leading-relaxed">
          {conZona
            ? "“Desde” es el precio más bajo entre los súper de tu zona, a precio de lista. Un producto que vende una sola cadena hace que el total ya no se compare entre súper."
            : "“Desde” es el precio más bajo del país, a precio de lista. Elegí tu zona para ver el de los súper cerca."}
        </p>
      </div>
    </div>
  );
}

export default CambiarProducto;
