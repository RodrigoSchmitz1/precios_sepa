import { useState } from "react";
import { llevarAlSuper, type CarritoDelSuper } from "../api/client";
import type { ItemLista } from "../types";
import { cadenasParaLlevar, claveDeTildes, guardarTildes, leerTildes, SITIO_DE_CADENA } from "../utils/carritoDelSuper";
import { nombreCadena } from "../utils/nombres";
import { listarConY } from "../utils/texto";
import FotoProducto from "./FotoProducto";

/*
  "Lleva tu compra a {super}" en Mi compra (openspec carrito-del-super). En
  Carrefour la API arma el carrito y en Dia usa su link: un toque y el sitio del
  super abre con la compra cargada, con las cantidades de Changuito. Jumbo,
  Disco, Vea y Coto no abren un carrito armado desde afuera: una lista con un
  boton por producto para tocar "Agregar" alla, con tildes que quedan en el
  telefono. El pedido a la API sale recien al abrir el bloque.
*/
type Props = {
  /** Las cadenas de la zona, con su nombre de SEPA. */
  cadenasZona: string[];
  /** La cadena de la cifra, como se muestra ("Día", "Market (Carrefour)"). */
  cadenaCifra: string | null;
  lista: ItemLista[];
};

export default function LlevarAlSuper({ cadenasZona, cadenaCifra, lista }: Props) {
  const opciones = cadenasParaLlevar(cadenasZona);
  const inicial = opciones.find((o) => nombreCadena(o.cadena) === cadenaCifra) ?? opciones[0];
  const [elegida, setElegida] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [estado, setEstado] = useState<{ clave: string; datos: CarritoDelSuper | null; error: string | null } | null>(null);
  const [tildes, setTildes] = useState<{ clave: string; ids: string[] } | null>(null);
  if (!inicial || lista.length === 0) return null;
  const cadena = elegida && opciones.some((o) => o.cadena === elegida) ? elegida : inicial.cadena;
  const sitio = SITIO_DE_CADENA[cadena];
  const huella = JSON.stringify([cadena, lista.map((i) => [i.id_producto, i.cantidad])]);
  const actual = estado?.clave === huella ? estado : null;
  const nombres = new Map(lista.map((i) => [i.id_producto, i.nombre]));
  const nombrar = (ids: string[]) => listarConY(ids.map((id) => nombres.get(id) ?? id));
  const claveTildes = claveDeTildes(cadena, lista);
  const marcados = tildes?.clave === claveTildes ? tildes.ids : leerTildes(claveTildes);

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

  function alternar(id: string) {
    const ids = marcados.includes(id) ? marcados.filter((x) => x !== id) : [...marcados, id];
    guardarTildes(claveTildes, ids);
    setTildes({ clave: claveTildes, ids });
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
          <span className="block text-xs text-tinta-media">Sin volver a buscar cada producto.</span>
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
            {datos.modo !== "lista" ? (
              datos.url ? (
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
                    className="flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-base font-bold min-h-12 fondo-marca text-white"
                  >
                    Cargar en el carrito de {sitio} ↗
                  </a>
                  <p className="text-xs text-tinta-suave mt-2">
                    {datos.modo === "carrito"
                      ? `Se abre ${sitio} con un carrito nuevo con tu compra. `
                      : "Se suma a lo que ya tengas en el carrito. "}
                    El precio online puede no ser el de la sucursal.
                  </p>
                </>
              ) : (
                <p className="text-sm text-tinta-media">Ninguno de tus productos está en {sitio} online.</p>
              )
            ) : (
              <>
                <p className="text-sm text-tinta-media mb-2">
                  {sitio} no deja cargar un carrito desde afuera: abrí cada producto y tocá «Agregar». Andá tildando los que ya sumaste.
                </p>
                <ul className="divide-y divide-linea border-y border-linea">
                  {(datos.items ?? []).map((item) => {
                    const hecho = marcados.includes(item.id_producto);
                    return (
                      <li key={item.id_producto} className="py-2 flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={hecho}
                          onChange={() => alternar(item.id_producto)}
                          aria-label={`Ya lo agregué: ${nombres.get(item.id_producto) ?? item.id_producto}`}
                          className="w-5 h-5 shrink-0 accent-[var(--color-marca)]"
                        />
                        <FotoProducto idProducto={item.id_producto} tam={40} />
                        <span className={`flex-1 min-w-0 text-sm ${hecho ? "text-tinta-suave line-through" : "text-tinta"}`}>
                          <span className="line-clamp-2">{nombres.get(item.id_producto) ?? item.id_producto}</span>
                          <span className="text-xs text-tinta-media">Agregá {item.cantidad}</span>
                        </span>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 rounded-lg px-3 py-2 text-xs font-bold min-h-9 border border-linea-fuerte text-marca hover:border-marca"
                        >
                          Abrir ↗
                        </a>
                      </li>
                    );
                  })}
                </ul>
                <p className="text-xs text-tinta-suave mt-2">
                  {marcados.length} de {(datos.items ?? []).length} agregados. El precio online puede no ser el de la sucursal.
                </p>
              </>
            )}
          </>
        ) : null}
      </div>
    </details>
  );
}
