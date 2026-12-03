import { useState } from "react";
import { llevarAlSuper, type CarritoDelSuper } from "../api/client";
import type { ItemLista, TotalCadenaLista } from "../types";
import { cadenasParaLlevar } from "../utils/carritoDelSuper";
import { guardarPendiente } from "../utils/compraOnline";
import { formatearPesos } from "../utils/formato";
import { nombreCadena } from "../utils/nombres";
import { listarConY } from "../utils/texto";

/*
  "Lleva tu compra a {super}" en Mi compra (openspec carrito-del-super,
  carrito-solo-carrefour-y-dia). Solo Carrefour y Dia: en los dos la API arma el
  carrito y un toque abre el sitio del super con la compra cargada, con las
  cantidades de Changuito. Los demas super no abren un carrito armado desde
  afuera y no se ofrecen. El pedido a la API sale recien al abrir el bloque.
*/
type Props = {
  /** Las cadenas de la zona, con su nombre de SEPA. */
  cadenasZona: string[];
  /** La cadena de la cifra, como se muestra ("Día", "Market (Carrefour)"). */
  cadenaCifra: string | null;
  /** Los totales de la lista en las cadenas de la zona que la tienen completa (nombres de pantalla). */
  totales: TotalCadenaLista[];
  lista: ItemLista[];
  /** Precio por cadena (nombres de pantalla) y categoria de cada producto, para recordar la compra (confirmar-compra-online). */
  productos?: { id_producto: string; categoria?: string | null; precios?: Record<string, number> }[];
};

type Opcion = { cadena: string; sitio: string; total: number | null };

export default function LlevarAlSuper({ cadenasZona, cadenaCifra, totales, lista, productos = [] }: Props) {
  const totalDe = (cadena: string) => totales.find((t) => t.cadena === nombreCadena(cadena))?.total ?? null;
  // Una opcion por sitio; en Carrefour, la bandera de la cifra o la mas barata de la zona.
  const opciones: Opcion[] = cadenasParaLlevar(cadenasZona).map(({ sitio }) => {
    const banderas = cadenasZona.filter((c) => cadenasParaLlevar([c])[0]?.sitio === sitio);
    const deLaCifra = banderas.find((c) => nombreCadena(c) === cadenaCifra);
    const masBarata = [...banderas].sort((a, b) => (totalDe(a) ?? Infinity) - (totalDe(b) ?? Infinity))[0];
    const cadena = deLaCifra ?? masBarata;
    return { cadena, sitio, total: totalDe(cadena) };
  });
  const deLaCifra = opciones.find((o) => nombreCadena(o.cadena) === cadenaCifra);
  const inicial = deLaCifra ?? [...opciones].sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity))[0];
  const [elegida, setElegida] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<{ clave: string; datos: CarritoDelSuper | null; error: string | null } | null>(null);
  if (!inicial || lista.length === 0) return null;
  const opcion = opciones.find((o) => o.cadena === elegida) ?? inicial;
  const { cadena, sitio } = opcion;
  const esLaCifra = nombreCadena(cadena) === cadenaCifra;
  const huella = JSON.stringify([cadena, lista.map((i) => [i.id_producto, i.cantidad])]);
  const actual = estado?.clave === huella ? estado : null;
  const nombres = new Map(lista.map((i) => [i.id_producto, i.nombre]));
  const nombrar = (ids: string[]) => listarConY(ids.map((id) => nombres.get(id) ?? id));

  function pedir(cad: string) {
    const clave = JSON.stringify([cad, lista.map((i) => [i.id_producto, i.cantidad])]);
    if (estado?.clave === clave) return;
    setEstado({ clave, datos: null, error: null });
    llevarAlSuper(cad, lista.map((i) => ({ id_producto: i.id_producto, cantidad: i.cantidad })))
      .then((datos) => setEstado({ clave, datos, error: null }))
      .catch(() => setEstado({ clave, datos: null, error: "No se pudo armar ahora. Probá de nuevo en un rato." }));
  }

  function elegir(cad: string) {
    setElegida(cad);
    if (abierto) pedir(cad);
  }

  // Al llevarla, el telefono recuerda la compra para preguntar despues si se hizo (confirmar-compra-online).
  function recordar(d: CarritoDelSuper) {
    const afuera = new Set([...d.faltan, ...d.sin_respuesta]);
    const pantalla = nombreCadena(cadena);
    const items = lista
      .filter((i) => !afuera.has(i.id_producto))
      .map((i) => {
        const p = productos.find((x) => x.id_producto === i.id_producto);
        return { id_producto: i.id_producto, nombre: i.nombre, cantidad: i.cantidad, precio_unitario: p?.precios?.[pantalla] ?? 0, categoria: p?.categoria ?? null };
      });
    if (items.length === 0) return;
    const total = Math.round(items.reduce((s, i) => s + i.precio_unitario * i.cantidad, 0));
    guardarPendiente({ cadena: pantalla, cadenas_sepa: [cadena], sitio, items, total });
  }

  const datos = actual?.datos;
  return (
    <details
      className="mb-5 rounded-2xl border border-linea bg-papel group"
      onToggle={(e) => {
        const abre = (e.currentTarget as HTMLDetailsElement).open;
        setAbierto(abre);
        if (abre) pedir(cadena);
      }}
    >
      <summary className="cursor-pointer list-none flex items-center justify-between gap-3 min-h-12 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-base font-bold text-tinta">🛒 Llevá tu compra a {sitio}</span>
          <span className="block text-xs text-tinta-media">
            {!esLaCifra && opcion.total !== null ? (
              <>
                Tu compra en {sitio}: <span className="numero font-semibold">{formatearPesos(opcion.total)}</span>
              </>
            ) : (
              "Con el carrito ya cargado, sin buscar cada producto."
            )}
          </span>
        </span>
        <span aria-hidden="true" className="text-marca group-open:rotate-45 transition-transform">＋</span>
      </summary>
      <div className="px-4 pb-4">
        {opciones.length > 1 && (
          <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Llevarla a">
            {opciones.map((o) => (
              <button
                key={o.cadena}
                type="button"
                aria-pressed={o.cadena === cadena}
                onClick={() => elegir(o.cadena)}
                className={`rounded-full min-h-9 px-3 text-sm font-semibold border ${
                  o.cadena === cadena ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta-media border-linea"
                }`}
              >
                {o.sitio}
                {o.total !== null && <span className="numero font-normal"> · {formatearPesos(o.total)}</span>}
              </button>
            ))}
          </div>
        )}

        {!actual || (!actual.datos && !actual.error) ? (
          <p className="text-sm text-tinta-suave">Armando tu compra en {sitio}…</p>
        ) : actual.error ? (
          <p role="alert" className="text-sm text-alerta">{actual.error}</p>
        ) : datos ? (
          <>
            {datos.faltan.length > 0 && (
              <p className="text-sm text-tinta-media mb-2">No está en {sitio} online: {nombrar(datos.faltan)}.</p>
            )}
            {datos.sin_respuesta.length > 0 && (
              <p className="text-sm text-aviso mb-2">No pudimos consultar en {sitio}: {nombrar(datos.sin_respuesta)}.</p>
            )}
            {datos.url ? (
              <>
                {datos.corregir && datos.corregir.length > 0 && (
                  <p className="text-sm text-aviso mb-2">
                    Ahora va de a uno cada producto: en el carrito poné la cantidad de {nombrar(datos.corregir)}.
                  </p>
                )}
                <a
                  href={datos.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => recordar(datos)}
                  className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-bold min-h-12 fondo-marca text-white"
                >
                  Cargar en el carrito de {sitio} ↗
                </a>
                <p className="text-xs text-tinta-suave mt-2">
                  Se abre {sitio} con tu compra en el carrito. El precio online puede no ser el de la sucursal.
                </p>
              </>
            ) : (
              <p className="text-sm text-tinta-media">Ninguno de tus productos está en {sitio} online.</p>
            )}
          </>
        ) : null}
      </div>
    </details>
  );
}
