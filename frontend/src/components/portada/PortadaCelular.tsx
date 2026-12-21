import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import BloqueAvisos from "../BloqueAvisos";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { useZona } from "../../contexto/zona";
import type { EstadoVidriera } from "../../contexto/useVidriera";
import type { PromoVidriera } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { EVIDENCIA } from "../../utils/evidencia";
import { etiquetaMayorista } from "../../utils/mayoristas";
import { TEXTO_TIENDA_ONLINE } from "../../utils/origenPrecio";
import { slugRubro } from "../../utils/rubros";
import { nombreLegible } from "../../utils/texto";

/** Cuantas promos del super elegido se ven en la portada; el resto, en su pagina. */
const PROMOS_A_LA_VISTA = 3;

/*
  La portada liviana del celular: buscador, los supermercados en una fila y solo
  las promos del elegido. Los datos son los de la vidriera (useVidriera).
*/
export default function PortadaCelular({ vidriera, error, sinAvisos = false }: EstadoVidriera & { sinAvisos?: boolean }) {
  const { zona } = useZona();
  const navegar = useNavigate();
  const [texto, setTexto] = useState("");
  const [elegida, setElegida] = useState("");
  const cadenas = vidriera?.cadenas ?? [];
  // Al cambiar de zona puede no estar mas la elegida: se muestra la primera.
  const actual = cadenas.find((c) => c.cadena === elegida) ?? cadenas[0];

  function buscar(e: FormEvent) {
    e.preventDefault();
    const consulta = texto.trim();
    if (consulta.length >= 2) navegar(`/mismo-producto?q=${encodeURIComponent(consulta)}`);
  }

  return (
    <div>
      <form role="search" onSubmit={buscar} className="flex items-center gap-2 rounded-2xl bg-papel p-1.5 pl-4 shadow-tarjeta">
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Buscá yerba, aceite, leche…"
          aria-label="Buscar un producto"
          className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-tinta placeholder:text-tinta-suave focus:outline-none"
        />
        <button type="submit" className="shrink-0 rounded-xl fondo-marca px-4 py-2.5 text-sm font-bold text-white">
          Buscar
        </button>
      </form>

      {/* Con la portada completa abierta, tus avisos ya estan ahi abajo. */}
      {!sinAvisos && (
        <div className="mt-4">
          <BloqueAvisos zona={zona} />
        </div>
      )}

      {error && <p className="mt-4 text-sm text-alerta">No se pudieron cargar las promos: {error}</p>}
      {!vidriera && !error && <p role="status" className="mt-4 text-sm text-tinta-suave">Cargando promos…</p>}
      {vidriera && !actual && <p className="mt-4 text-sm text-tinta-suave">No encontramos promos vigentes. Probá con otra zona.</p>}

      {actual && (
        <section aria-label="Promos por supermercado" className="mt-4">
          <div className="flex gap-5 overflow-x-auto border-b border-linea-fuerte [scrollbar-width:none]">
            {cadenas.map((c) => {
              const activa = c === actual;
              return (
                <button
                  key={c.cadena}
                  type="button"
                  aria-pressed={activa}
                  onClick={() => setElegida(c.cadena)}
                  className={`shrink-0 whitespace-nowrap border-b-[3px] pb-2.5 pt-1 text-base font-extrabold ${activa ? "border-marca text-tinta" : "border-transparent text-tinta-suave"}`}
                >
                  {c.cadena}
                </button>
              );
            })}
          </div>
          <ul>
            {actual.promos.slice(0, PROMOS_A_LA_VISTA).map((p, i) => (
              <li key={`${p.id_producto}-${i}`} className="border-b border-linea-fuerte">
                <FilaDePromo promo={p} />
              </li>
            ))}
          </ul>
          <Link to={`/promos/super/${slugRubro(actual.cadena)}`} className="mt-3 inline-block py-1 text-sm font-extrabold text-marca">
            Ver todo lo de {actual.cadena} →
          </Link>
        </section>
      )}
    </div>
  );
}

function FilaDePromo({ promo }: { promo: PromoVidriera }) {
  const tiendaOnline = useCadenasTiendaOnline();
  // Las mismas aclaraciones que la tarjeta de promo: de donde sale y como se compra.
  const aclaraciones = [
    etiquetaMayorista(promo),
    tiendaOnline.has(promo.cadena) ? TEXTO_TIENDA_ONLINE : null,
    promo.requiere_compra_multiple ? "llevando varios" : null,
    EVIDENCIA[promo.nivel_evidencia].texto,
  ].filter(Boolean);
  const contenido = (
    <>
      <span className="min-w-0">
        <span className="line-clamp-2 text-[15px] font-semibold leading-snug text-tinta">
          {nombreLegible(promo.nombre ?? promo.descripcion, promo.marca)}
        </span>
        <span className="numero text-xs text-tinta-suave">
          {formatearPesos(promo.precio_promo)} <s>{formatearPesos(promo.precio_lista)}</s>
        </span>
        <span className="block text-[11px] text-tinta-suave">{aclaraciones.join(" · ")}</span>
      </span>
      <span className="shrink-0 text-xl font-extrabold text-ahorro">−{Math.round(promo.descuento_pct)}%</span>
    </>
  );
  const clase = "flex items-center justify-between gap-3 py-3.5";
  return promo.id_producto ? (
    <Link to={`/mismo-producto?p=${encodeURIComponent(promo.id_producto)}`} className={clase}>
      {contenido}
    </Link>
  ) : (
    <div className={clase}>{contenido}</div>
  );
}
