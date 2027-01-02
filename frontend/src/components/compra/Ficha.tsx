import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import { cotizarLista, obtenerPromosDeProductos } from "../../api/client";
import { useAnotador } from "../../contexto/anotador";
import { useLista } from "../../contexto/lista";
import { useAusentesDeLaZona } from "../../contexto/useCadenasAusentes";
import { useZona } from "../../contexto/zona";
import type { PromoCerca, ResultadoLista } from "../../types";
import { textoDeAusente } from "../../utils/cadenasDeOtroDia";
import { claseCambio, textoCambioLista } from "../../utils/cambioPrecio";
import { formatearPesos } from "../../utils/formato";
import { iconoDeGondola } from "../../utils/iconoDeGondola";
import { nombreParaLista } from "../../utils/nombreParaLista";
import { promosQueConvienen } from "../../utils/promosCerca";
import { urlFoto } from "../../utils/urlFoto";
import { cadenasVisibles } from "../../utils/zona";
import CambiarProducto from "../CambiarProducto";
import Hoja from "../Hoja";
import Icono from "../Icono";
import PromoCercana from "../PromoCercana";
import PreciosViejos from "../preciosViejos/PreciosViejos";
import { preciosViejosDeLaZona } from "../../utils/preciosViejos";
import { MasMenos } from "./Listado";

/*
  La ficha del producto (openspec mi-compra-con-buscar): la foto, su precio en
  cada cadena de la zona, la promo cerca si mejora ese precio y que hacer con el.
  Si ya esta en la lista, cambiarlo por otro va antes que los precios.
*/
export default function Ficha({ id, onCerrar, sinCantidad = false }: { id: string; onCerrar: () => void; sinCantidad?: boolean }) {
  const { lista, agregar, cambiarProducto, reemplazar } = useLista();
  const { avisar } = useAnotador();
  const { zona } = useZona();
  const ausentes = useAusentesDeLaZona();
  const item = lista.find((i) => i.id_producto === id);
  const [r, setR] = useState<ResultadoLista | null>(null);
  const [fallo, setFallo] = useState(false);
  const [promos, setPromos] = useState<PromoCerca[]>([]);
  const [sinFoto, setSinFoto] = useState(false);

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
  const solo = r?.solo_viejos?.find((p) => p.id_producto === id);
  const nombre = item?.nombre ?? (producto ? nombreParaLista(producto) : solo ? nombreParaLista(solo) : "Producto");
  const enZona = zona ? cadenasVisibles(zona) : null;
  const dibujo = iconoDeGondola(item?.categoria ?? producto?.categoria ?? solo?.categoria);
  const precios = Object.entries(producto?.precios ?? {})
    .filter(([cadena]) => !enZona || enZona.has(cadena))
    .sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));
  const viejos = preciosViejosDeLaZona((producto ?? solo)?.precios_viejos, enZona);
  const masBarato = r?.zona?.mas_barato[id];
  const convienen = masBarato ? promosQueConvienen(promos, masBarato.precio) : [];

  const losPrecios = (
    <>
      {!producto && !fallo && !r && <p className="text-tinta-media">Buscando precios…</p>}
      {fallo && <p className="text-alerta">No pudimos traer los precios. Probá de nuevo.</p>}
      {r && !producto && !solo && <p className="text-tinta-media">Este producto ya no tiene precio en dos o más cadenas.</p>}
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
        </>
      )}
      <PreciosViejos precios={viejos} />
      {(precios.length > 0 || viejos.length > 0) && (
        <>
          {ausentes
            .filter((a) => !a.con_precios)
            .map((a) => (
              <p key={a.cadena} className="mt-2 text-sm font-semibold text-tinta-media">{textoDeAusente(a)}</p>
            ))}
          <p className="mt-2 text-xs text-tinta-suave">Cada precio es el de la cadena en todo el país. En tu sucursal puede variar.</p>
        </>
      )}
    </>
  );
  const detalle = (
    <Link to={`/mismo-producto?p=${encodeURIComponent(id)}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-marca">
      Ver el detalle completo →
    </Link>
  );

  // Lo que ya esta en la lista: primero, cambiarlo si no era ese. La altura es fija
  // para que el campo quede arriba y el teclado no tape lo que encuentra.
  if (item) {
    return (
      <Hoja titulo={nombre} onCerrar={onCerrar}>
        <div className="compra min-h-[78dvh]">
          <div className="mb-3 flex items-center gap-3">
            {sinFoto ? (
              <span className="grid size-16 flex-none place-items-center rounded-xl bg-papel-hundido text-tinta-suave">
                <Icono de={dibujo} tam={32} />
              </span>
            ) : (
              <img src={urlFoto(id, 480)} alt="" onError={() => setSinFoto(true)} className="size-16 flex-none rounded-xl bg-white object-contain p-1" />
            )}
            <p className="min-w-0 flex-1 text-sm font-semibold text-tinta-media">{item.pedido ? `Pediste “${item.pedido}”` : ""}</p>
            {!sinCantidad && <MasMenos item={item} />}
          </div>
          <CambiarProducto
            item={item}
            onElegir={(nuevo) => {
              const antes = lista;
              cambiarProducto(id, nuevo);
              avisar({ texto: `Cambiado por ${nuevo.nombre.replace(/\.$/, "")}.`, deshacer: () => reemplazar(antes) });
              onCerrar();
            }}
          >
            <div className="mt-5">{losPrecios}</div>
            {detalle}
          </CambiarProducto>
        </div>
      </Hoja>
    );
  }

  return (
    <Hoja titulo={nombre} onCerrar={onCerrar}>
      <div className="mb-4 grid h-48 place-items-center rounded-2xl bg-[#ffc62e]">
        {sinFoto ? (
          <Icono de={dibujo} tam={84} className="text-sobre-lima/40" />
        ) : (
          <img src={urlFoto(id, 480)} alt="" onError={() => setSinFoto(true)} className="max-h-40 max-w-52 rounded-xl bg-white object-contain p-2" />
        )}
      </div>
      {losPrecios}
      <div className="compra mt-4 flex gap-2.5">
        <button
          type="button"
          className="boton"
          disabled={!producto && !solo}
          onClick={() => agregar({ id_producto: id, nombre, cantidad: 1, categoria: (producto ?? solo)?.categoria ?? undefined })}
        >
          <Icono de={Plus} /> Sumar a mi compra
        </button>
      </div>
      {detalle}
    </Hoja>
  );
}
