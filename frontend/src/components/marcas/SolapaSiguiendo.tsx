/* "Siguiendo": cuales de las marcas seguidas tienen ofertas cerca hoy. */
import { useEffect } from "react";
import { Bell, BellOff } from "lucide-react";
import { useNavigate } from "react-router";
import type { Listado, OfertasDeMarca } from "../../api/marcas";
import { useZona } from "../../contexto/zona";
import { abrirSelectorDeZona } from "../../utils/eventoZona";
import { alternarSeguida, alternarSilencio, claveDeOferta, marcarVistas, useMisMarcas, type Seguida } from "../../utils/misMarcas";
import { ponerPunto } from "../../utils/punto";
import Icono from "../Icono";
import { Imagen, precio, useAcciones, useEnVista, useFotoDeMarca } from "./comun";
import { useOfertasSeguidas } from "./ofertas";

function Sigue({ seguida, producto, oferta, sinDato }: { seguida: Seguida; producto: string | null; oferta?: OfertasDeMarca; sinDato: string | null }) {
  const { ir, decir } = useAcciones();
  const { ref, visto } = useEnVista();
  const { foto, estilo } = useFotoDeMarca(seguida.id, oferta?.mejor.id_producto ?? producto, visto);
  const o = oferta?.mejor;
  return (
    <li ref={ref} className="sigue" style={estilo}>
      <button type="button" className="entra" onClick={(e) => ir(`/comunidad/marca/${seguida.id}`, e.currentTarget)} disabled={!producto}>
        <b>{seguida.nombre}</b>
        <small>
          {o ? (
            <>
              <span className="pastilla">
                {precio(o.precio_promo)} en {o.cadena}
              </span>
              <br />
              Antes {precio(o.precio_lista)}
              {o.requiere_compra_multiple && ", llevando más de uno"}
            </>
          ) : (
            sinDato
          )}
        </small>
      </button>
      <Imagen foto={foto} />
      <button
        type="button"
        className="mas"
        aria-pressed={!seguida.silenciada}
        aria-label={`Avisos de ${seguida.nombre}`}
        onClick={() => {
          alternarSilencio(seguida.id);
          decir(seguida.silenciada ? `Avisos de ${seguida.nombre} prendidos` : `Sin avisos de ${seguida.nombre}`);
        }}
      >
        <Icono de={seguida.silenciada ? BellOff : Bell} />
      </button>
    </li>
  );
}

export default function SolapaSiguiendo({ listado }: { listado: Listado }) {
  const { seguidas } = useMisMarcas();
  const { zona } = useZona();
  const navegar = useNavigate();
  const ids = seguidas.filter((s) => listado.porId.has(s.id)).map((s) => s.id);
  const { datos, error, reintentar } = useOfertasSeguidas(zona, ids);

  // Verlas las da por vistas: el punto se va.
  useEffect(() => {
    ponerPunto(false);
    if (datos) marcarVistas(Object.values(datos).map((o) => claveDeOferta(o.mejor)));
  }, [datos]);

  if (seguidas.length === 0) {
    return (
      <>
        <p className="dice">Seguí tus marcas y mirá acá cuáles tienen ofertas cerca</p>
        <div className="elegir">
          <button type="button" className="boton" onClick={() => void navegar("/comunidad")}>
            Elegir marcas
          </button>
        </div>
      </>
    );
  }
  const conOferta = seguidas.filter((s) => datos?.[s.id]).length;
  const orden = [...seguidas].sort((a, b) => Number(!datos?.[a.id]) - Number(!datos?.[b.id]));
  const dice = !zona
    ? "Elegí tu zona y vas a ver las ofertas de tus marcas"
    : error
      ? "No pudimos ver las ofertas"
      : !datos
        ? "Buscando ofertas cerca…"
        : conOferta === 0
          ? "Hoy tus marcas no tienen ofertas cerca"
          : `${conOferta === 1 ? "Una" : conOferta} de tus marcas ${conOferta === 1 ? "tiene" : "tienen"} ofertas cerca`;
  return (
    <>
      <p className="dice" role="status">
        {dice}
      </p>
      {(!zona || error) && (
        <div className="elegir">
          <button type="button" className="boton" onClick={zona ? reintentar : abrirSelectorDeZona}>
            {zona ? "Reintentar" : "Elegir mi zona"}
          </button>
        </div>
      )}
      <ul className="seguidas" aria-label="Marcas que seguís">
        {orden.map((s) => (
          <Sigue
            key={s.id}
            seguida={s}
            producto={listado.porId.get(s.id)?.producto ?? null}
            oferta={datos?.[s.id]}
            sinDato={!listado.porId.has(s.id) ? "Hoy no está en los precios" : datos ? "Sin ofertas cerca hoy" : null}
          />
        ))}
      </ul>
      {seguidas
        .filter((x) => !listado.porId.has(x.id))
        .map((x) => (
          <p key={x.id} className="suave">
            <button type="button" className="link" onClick={() => alternarSeguida(x, x.desde)}>
              Dejar de seguir a {x.nombre}
            </button>
          </p>
        ))}
    </>
  );
}
