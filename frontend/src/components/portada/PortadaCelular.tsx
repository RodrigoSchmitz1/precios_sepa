import { Suspense, useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { ChevronRight, Search } from "lucide-react";
import BloqueAvisos from "../BloqueAvisos";
import Icono from "../Icono";
import FraseDeAhorro from "./FraseDeAhorro";
import PromoDeInicio from "./PromoDeInicio";
import SupersEnFila from "./SupersEnFila";
import { cargarFicha, fichaCargada, FichaDePromo } from "./cargarFicha";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { useZona } from "../../contexto/zona";
import type { FilaDeCadena } from "../../types";
import type { EstadoVidriera } from "../../contexto/useVidriera";
import { aclaracionesDeCompra } from "../../utils/aclaracionesDePromo";
import { recordarSuper, superElegido } from "../../utils/superElegido";
import { slugRubro } from "../../utils/rubros";

/** Cuantas promos del super elegido se ven en Inicio; el resto, en su pagina. */
const PROMOS_A_LA_VISTA = 6;

const promosDeInicio = (c: FilaDeCadena) => (c.destacadas ?? c.promos).slice(0, PROMOS_A_LA_VISTA);

const CARRUSEL = "flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-px-5 px-5 pt-2.5 pb-1 [scrollbar-width:none]";

function Fila({ a, children }: { a: string; children: React.ReactNode }) {
  return (
    <Link to={a} viewTransition className="mx-5 mt-3 flex min-h-12 items-center justify-between gap-3 border-t border-linea font-bold text-tinta">
      <span>{children}</span>
      <Icono de={ChevronRight} />
    </Link>
  );
}

/* La forma de lo que viene, para que al llegar las promos nada salte. */
function Cargando() {
  return (
    <div role="status">
      <span className="sr-only">Cargando promos…</span>
      <div aria-hidden="true">
        <div className="mt-3 flex h-12 items-center gap-[22px] px-5">
          {[72, 40, 84].map((w) => (
            <span key={w} className="h-4 rounded bg-papel-hundido" style={{ width: w }} />
          ))}
        </div>
        <div className="flex gap-3 overflow-hidden px-5 pt-2.5 pb-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className="w-[172px] shrink-0">
              <div className="h-[172px] rounded-[18px] bg-papel-hundido [@media(max-height:760px)]:h-[150px]" />
              <div className="mt-[11px] mb-[7px] h-[38px] rounded bg-papel-hundido" />
              <div className="h-[34px] w-28 rounded bg-papel-hundido" />
              <div className="mt-1.5 h-4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/*
  Inicio, la portada del celular (openspec estilo-nuevo-e-inicio): el ahorro y el
  buscador sobre violeta, los super en fila y las promos del elegido. Los datos
  son los de la vidriera (useVidriera).
*/
export default function PortadaCelular({ vidriera, error }: EstadoVidriera) {
  const { zona } = useZona();
  const tiendaOnline = useCadenasTiendaOnline();
  const navegar = useNavigate();
  const [texto, setTexto] = useState("");
  const [elegida, setElegida] = useState(superElegido);
  const cadenas = vidriera?.cadenas ?? [];
  // Al cambiar de zona puede no estar mas la elegida: se muestra la primera.
  const actual = cadenas.find((c) => c.cadena === elegida) ?? cadenas[0];

  // La ficha abierta va en la direccion (/?ver=<id>), asi "atras" la cierra.
  const ver = useSearchParams()[0].get("ver");
  const tocada = (useLocation().state as { cadena?: string } | null)?.cadena;
  // Primero la del super desde el que se toco: el mismo producto puede estar en promo en varios.
  const enOrden = [...cadenas].sort((a, b) => Number(b.cadena === (tocada ?? actual?.cadena)) - Number(a.cadena === (tocada ?? actual?.cadena)));
  const abierta = ver ? enOrden.flatMap(promosDeInicio).find((p) => p.id_producto === ver) ?? null : null;

  // Motion se baja cuando el navegador queda libre, despues de pintar Inicio.
  const [precargada, setPrecargada] = useState(false);
  // Crece solo si se toco una tarjeta con la ficha ya bajada; con un link directo, no.
  const [crece, setCrece] = useState(false);
  useEffect(() => {
    const bajar = () => void cargarFicha().then(() => setPrecargada(true));
    if (typeof window.requestIdleCallback === "function") {
      const pedido = window.requestIdleCallback(bajar, { timeout: 4000 });
      return () => window.cancelIdleCallback(pedido);
    }
    const espera = window.setTimeout(bajar, 1500);
    return () => window.clearTimeout(espera);
  }, []);

  function elegir(cadena: string) {
    recordarSuper(cadena);
    setElegida(cadena);
  }

  function buscar(e: FormEvent) {
    e.preventDefault();
    const consulta = texto.trim();
    if (consulta.length >= 2) navegar(`/mismo-producto?q=${encodeURIComponent(consulta)}`);
  }

  // Un link directo a una promo que ya no esta: el producto completo la reemplaza.
  if (ver && !abierta && (vidriera || error)) return <Navigate to={`/mismo-producto?p=${encodeURIComponent(ver)}`} replace />;

  return (
    <div>
      <div className="bg-campo text-white px-5 pt-1 pb-[18px] [@media(max-height:760px)]:pb-4">
        <FraseDeAhorro />
        <form
          role="search"
          onSubmit={buscar}
          className="mt-5 flex h-[52px] items-center gap-2.5 rounded-[14px] bg-white px-3.5 text-sobre-lima focus-within:outline-3 focus-within:outline-lima [@media(max-height:760px)]:mt-3.5"
        >
          <Icono de={Search} />
          <input
            type="search"
            enterKeyHint="search"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Buscá yerba, aceite, leche…"
            aria-label="Buscar un producto"
            className="h-full min-w-0 flex-1 bg-transparent text-base font-semibold placeholder:text-[#625e7c] focus:outline-none"
          />
        </form>
      </div>

      <div className="px-5 pt-4 empty:hidden">
        <BloqueAvisos zona={zona} />
      </div>

      {error && <p role="alert" className="mt-4 px-5 text-sm text-alerta">No se pudieron cargar las promos: {error}</p>}
      {!vidriera && !error && <Cargando />}
      {vidriera && !actual && <p className="mt-4 px-5 text-sm text-tinta-media">No encontramos promos vigentes. Probá con otra zona.</p>}

      {actual && (
        <section aria-label="Promos por supermercado">
          <SupersEnFila cadenas={cadenas.map((c) => c.cadena)} actual={actual.cadena} alElegir={elegir} />
          {/* La clave es la cadena: al cambiar, la fila arranca desde la primera. */}
          <ul key={actual.cadena} aria-label={`Promos de ${actual.cadena}`} className={`${CARRUSEL}${elegida ? " entra-fila" : ""}`}>
            {promosDeInicio(actual).map((p, i) => (
              <PromoDeInicio key={`${p.id_producto}-${i}`} promo={p} aclaraciones={aclaracionesDeCompra(p, tiendaOnline)} primera={i < 2} alTocar={() => setCrece(fichaCargada())} />
            ))}
          </ul>
          <Fila a={`/promos/super/${slugRubro(actual.cadena)}`}>Ver todo lo de {actual.cadena}</Fila>
        </section>
      )}

      <Fila a="/ofertas">Todas las ofertas</Fila>

      {(precargada || abierta) && (
        <Suspense fallback={null}>
          <FichaDePromo promo={abierta} aclaraciones={abierta ? aclaracionesDeCompra(abierta, tiendaOnline) : []} crece={crece} />
        </Suspense>
      )}
    </div>
  );
}
