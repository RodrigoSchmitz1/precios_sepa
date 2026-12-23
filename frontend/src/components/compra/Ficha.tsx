import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { cotizarLista, obtenerPromosDeProductos } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { useZona } from "../../contexto/zona";
import type { ItemLista, PromoCerca, ResultadoLista } from "../../types";
import { claseCambio, textoCambioLista } from "../../utils/cambioPrecio";
import { formatearPesos } from "../../utils/formato";
import { nombreParaLista } from "../../utils/nombreParaLista";
import { promosQueConvienen } from "../../utils/promosCerca";
import { urlFoto } from "../../utils/urlFoto";
import { cadenasVisibles } from "../../utils/zona";
import CambiarProducto from "../CambiarProducto";
import Hoja from "../Hoja";
import Icono from "../Icono";
import PromoCercana from "../PromoCercana";
import { MasMenos } from "./Listado";

/*
  La ficha del producto (openspec mi-compra-con-buscar): la foto, su precio en
  cada cadena de la zona, la promo cerca si mejora ese precio y que hacer con el.
*/
export default function Ficha({ id, onCerrar, sinCantidad = false }: { id: string; onCerrar: () => void; sinCantidad?: boolean }) {
  const { lista, agregar, cambiarProducto } = useLista();
  const { zona } = useZona();
  const item = lista.find((i) => i.id_producto === id);
  const [r, setR] = useState<ResultadoLista | null>(null);
  const [fallo, setFallo] = useState(false);
  const [promos, setPromos] = useState<PromoCerca[]>([]);
  const [sinFoto, setSinFoto] = useState(false);
  const [cambiando, setCambiando] = useState<ItemLista | null>(null);

  useEffect(() => {
    let cancelado = false;
    cotizarLista([{ id_producto: id, cantidad: 1 }], zona?.cadenas ?? [])
      .then((x) => !cancelado && setR(x))
      .catch(() => !cancelado && setFallo(true));
    if (zona) {
      obtenerPromosDeProductos([id], { latitud: zona.latitud, longitud: zona.longitud })
        .then((x) => !cancelado && setPromos(x[id] ?? []))
        .catch(() => undefined);
    }
    return () => {
      cancelado = true;
    };
  }, [id, zona]);

  const producto = r?.productos.find((p) => p.id_producto === id);
  const nombre = item?.nombre ?? (producto ? nombreParaLista(producto) : "Producto");
  const enZona = zona ? cadenasVisibles(zona) : null;
  const precios = Object.entries(producto?.precios ?? {})
    .filter(([cadena]) => !enZona || enZona.has(cadena))
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const masBarato = r?.zona?.mas_barato[id];
  const convienen = masBarato ? promosQueConvienen(promos, masBarato.precio) : [];

  return (
    <Hoja titulo={nombre} onCerrar={onCerrar}>
      {!sinFoto && (
        <div className="mb-4 grid h-48 place-items-center rounded-2xl bg-[#ffc62e]">
          <img src={urlFoto(id, 480)} alt="" onError={() => setSinFoto(true)} className="max-h-40 max-w-52 rounded-xl bg-white object-contain p-2" />
        </div>
      )}
      {!producto && !fallo && !r && <p className="text-tinta-media">Buscando precios…</p>}
      {fallo && <p className="text-alerta">No pudimos traer los precios. Probá de nuevo.</p>}
      {r && !producto && <p className="text-tinta-media">Este producto ya no tiene precio en dos o más cadenas.</p>}
      {masBarato?.cambio && <p className={`mb-3 text-sm font-semibold ${claseCambio(masBarato.cambio)}`}>{textoCambioLista(masBarato.cambio, masBarato.cadena)}</p>}
      {convienen.length > 0 && (
        <div className="mb-3 space-y-3 rounded-2xl border-2 border-ahorro p-3">
          {convienen.map((p) => (
            <div key={`${p.cadena}-${p.calle}-${p.precio_promo}`}>
              <PromoCercana promo={p} />
              {p.requiere_compra_multiple && <p className="mt-1 text-xs font-semibold text-tinta-media">Ese precio es llevando más de una: no entra en el total.</p>}
            </div>
          ))}
        </div>
      )}
      {precios.length > 0 && (
        <>
          <h3 className="mb-2 text-sm font-bold text-tinta-media">{zona ? "Precio de lista en tu zona" : "Precio de lista por cadena"}</h3>
          <ul>
            {precios.map(([cadena, precio], i) => (
              <li key={cadena} className={`tira finita ${i === 0 && zona ? "gana" : ""}`}>
                <span>{cadena}</span>
                <span className="cifra">{formatearPesos(precio)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-tinta-suave">Cada precio es el de la cadena en todo el país. En tu sucursal puede variar.</p>
        </>
      )}
      <div className="compra mt-4 flex gap-2.5">
        {item ? (
          <>
            {!sinCantidad && <MasMenos item={item} />}
            <button type="button" className="boton suave" onClick={() => setCambiando(item)}>
              Cambiar por otro
            </button>
          </>
        ) : (
          <button
            type="button"
            className="boton"
            disabled={!producto}
            onClick={() => producto && agregar({ id_producto: id, nombre, cantidad: 1, categoria: producto.categoria ?? undefined })}
          >
            <Icono de={Plus} /> Sumar a mi compra
          </button>
        )}
      </div>
      <Link to={`/mismo-producto?p=${encodeURIComponent(id)}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-marca">
        Ver el detalle completo →
      </Link>
      {cambiando && (
        <CambiarProducto
          item={cambiando}
          onElegir={(nuevo) => {
            cambiarProducto(cambiando.id_producto, nuevo);
            onCerrar();
          }}
          onCerrar={() => setCambiando(null)}
        />
      )}
    </Hoja>
  );
}
