import { startTransition, useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { buscarProductos, cotizarLista } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import type { ItemLista, ProductoComparado, ResultadoLista } from "../../types";
import { formatearPesos, tamanoQueFalta } from "../../utils/formato";
import { gondolaDe, GONDOLAS, type Gondola } from "../../utils/gondolas";
import { MAXIMO_UNIDADES } from "../../utils/lista";
import { nombreParaLista } from "../../utils/nombreParaLista";
import { vibrar } from "../../utils/app/vibrar";
import FotoProducto from "../FotoProducto";
import Icono from "../Icono";
import { cuantosProductos, esUnaLista } from "./nombres";
import type { Plan } from "./usePlan";

/*
  Buscar, dentro de Mi compra (openspec mi-compra-con-buscar): a pantalla
  completa, con el precio mas bajo de la zona y sumando sin salir.
*/
type Fila = { item: ItemLista; detalle: string };

function filaDe(p: ProductoComparado): Fila {
  return {
    item: { id_producto: p.id_producto, nombre: nombreParaLista(p), cantidad: 1, categoria: p.categoria ?? undefined },
    detalle: tamanoQueFalta(p.descripcion, p.cantidad_normalizada, p.unidad_normalizada) ?? "",
  };
}

export default function Buscar({
  texto,
  onTexto,
  plan,
  sugeridos,
  onFicha,
  onAnotar,
  onVolver,
}: {
  texto: string;
  onTexto: (texto: string) => void;
  plan: Plan;
  /** Lo que se ofrece antes de escribir nada. */
  sugeridos: ItemLista[];
  onFicha: (id: string) => void;
  onAnotar: (texto: string) => Promise<boolean>;
  onVolver: () => void;
}) {
  const { lista, agregar, cambiarCantidad } = useLista();
  const { zona } = useZona();
  const consulta = texto.trim();
  const buscando = consulta.length >= 2 && !esUnaLista(consulta);
  const [busqueda, setBusqueda] = useState<{ consulta: string; productos?: ProductoComparado[]; error?: boolean } | null>(null);
  const [intento, setIntento] = useState(0);
  const [gondola, setGondola] = useState<Gondola | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    campo.current?.focus({ preventScroll: true });
    // Ocupa la pantalla: lo de atras no se alcanza con el teclado ni con un lector.
    const app = document.getElementById("root");
    app?.setAttribute("inert", "");
    document.documentElement.style.overflow = "hidden";
    return () => {
      app?.removeAttribute("inert");
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!buscando) return;
    let cancelado = false;
    const espera = setTimeout(() => {
      buscarProductos(consulta)
        .then((productos) => !cancelado && setBusqueda({ consulta, productos }))
        .catch(() => !cancelado && setBusqueda({ consulta, error: true }));
    }, 300);
    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [consulta, buscando, intento]);

  const vigente = buscando && busqueda?.consulta === consulta ? busqueda : null;
  const filas = buscando ? (vigente?.productos ?? []).map(filaDe) : sugeridos.map((item): Fila => ({ item, detalle: "" }));

  // El precio mas bajo de la zona de lo que se ve: una cotizacion de a una unidad.
  const clave = filas.length > 0 ? JSON.stringify([filas.slice(0, 50).map((f) => f.item.id_producto), zona?.cadenas ?? []]) : "";
  const [precios, setPrecios] = useState<{ clave: string; r: ResultadoLista } | null>(null);
  useEffect(() => {
    if (!clave) return;
    let cancelado = false;
    const [ids, cadenas] = JSON.parse(clave) as [string[], string[]];
    cotizarLista(ids.map((id_producto) => ({ id_producto, cantidad: 1 })), cadenas)
      .then((r) => !cancelado && startTransition(() => setPrecios({ clave, r })))
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [clave]);
  const r = precios?.clave === clave ? precios.r : null;
  const porId = new Map((r?.productos ?? []).map((p) => [p.id_producto, p]));

  const categoria = (f: Fila) => f.item.categoria ?? porId.get(f.item.id_producto)?.categoria;
  const gondolas = GONDOLAS.filter((g) => filas.some((f) => gondolaDe(categoria(f)) === g));
  const activa = gondola && gondolas.includes(gondola) ? gondola : null;
  const visibles = activa ? filas.filter((f) => gondolaDe(categoria(f)) === activa) : filas;

  const textoPrecio = (id: string) => {
    if (!r) return "";
    if (zona) {
      const barato = r.zona?.mas_barato[id];
      return barato ? `${formatearPesos(barato.precio)} en ${barato.cadena}` : "Sin precio cerca";
    }
    const p = porId.get(id);
    return p ? `desde ${formatearPesos(p.precio_mas_bajo)}` : "";
  };

  const anotar = async () => {
    if (await onAnotar(texto)) onVolver();
  };
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (esUnaLista(consulta)) void anotar();
    else campo.current?.blur();
  };
  // Un campo de una linea se come los saltos: una lista pegada entra separada por comas.
  const alPegar = (e: ClipboardEvent<HTMLInputElement>) => {
    const pegado = e.clipboardData.getData("text");
    if (!/[\r\n]/.test(pegado.trim())) return;
    e.preventDefault();
    onTexto(pegado.trim().replace(/\s*[\r\n]+\s*/g, ", "));
  };

  return createPortal(
    <div className="compra pantalla-buscar" role="search">
      <form onSubmit={enviar} className="flex items-center gap-1 pl-2.5 pr-5">
        <button type="button" onClick={onVolver} aria-label="Volver a la lista" className="grid size-11 flex-none place-items-center">
          <Icono de={ArrowLeft} />
        </button>
        <input
          ref={campo}
          type="search"
          enterKeyHint="search"
          value={texto}
          onChange={(e) => onTexto(e.target.value)}
          onPaste={alPegar}
          placeholder="Yerba, leche, jabón…"
          aria-label="Buscar un producto"
          autoComplete="off"
          className="h-13 min-w-0 flex-1 rounded-2xl bg-papel-hundido px-4 text-[17px] font-semibold"
        />
      </form>
      {gondolas.length > 1 && (
        <div className="solapas px-5 !mb-0" role="group" aria-label="Góndolas">
          {gondolas.map((g) => (
            <button key={g} type="button" aria-pressed={activa === g} onClick={() => setGondola(activa === g ? null : g)}>
              {g}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-5">
        {esUnaLista(consulta) && (
          <button type="button" className="boton mt-4" onClick={() => void anotar()}>
            Anotar los {consulta.split(/[\n,;]+/).filter((x) => x.trim().length > 1).length} productos
          </button>
        )}
        {buscando && !vigente && <p className="py-6 text-tinta-media">Buscando…</p>}
        {vigente?.error && (
          <div className="py-6">
            <p className="font-semibold text-tinta-media">No se pudo buscar. Revisá la conexión.</p>
            <button
              type="button"
              className="accion-texto"
              onClick={() => {
                setBusqueda(null);
                setIntento((n) => n + 1);
              }}
            >
              Reintentar
            </button>
          </div>
        )}
        {vigente?.productos?.length === 0 && (
          <p className="py-6 font-semibold text-tinta-media">No encontramos eso. Probá con la marca o una palabra más corta.</p>
        )}
        <ul>
          {visibles.map(({ item, detalle }) => {
            const enLista = lista.find((i) => i.id_producto === item.id_producto);
            return (
              <li key={item.id_producto} className="ren">
                <button type="button" className="prod" onClick={() => onFicha(item.id_producto)}>
                  <span className="mini" aria-hidden="true">
                    <FotoProducto idProducto={item.id_producto} tam={52} />
                  </span>
                  <span className="datos">
                    <b>{item.nombre}</b>
                    <small>{[detalle, textoPrecio(item.id_producto)].filter(Boolean).join(" · ")}</small>
                  </span>
                </button>
                <button
                  type="button"
                  className={`agrega ${enLista ? "ya" : ""}`}
                  aria-label={`Sumar ${item.nombre}${enLista ? `, llevás ${enLista.cantidad}` : ""}`}
                  onClick={() => {
                    void vibrar();
                    if (enLista) cambiarCantidad(item.id_producto, Math.min(enLista.cantidad + 1, MAXIMO_UNIDADES));
                    else agregar(item);
                  }}
                >
                  {enLista ? enLista.cantidad : <Icono de={Plus} />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-linea px-5 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] font-bold leading-tight">
        <span className="min-w-0">
          {lista.length === 0 ? (
            "Tu changuito está vacío"
          ) : (
            <>
              {cuantosProductos(lista.length)}
              {plan.nombre && `, en ${plan.nombre}`}
              {plan.total !== null && <span className="cifra block text-3xl">{formatearPesos(plan.total)}</span>}
            </>
          )}
        </span>
        <button type="button" className="boton !w-auto px-6" onClick={onVolver}>
          Listo
        </button>
      </div>
    </div>,
    document.body,
  );
}
