import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import ListadoPromos from "../components/ListadoPromos";
import Ofertas from "../components/ofertas/Ofertas";
import BuscadorProducto from "../components/BuscadorProducto";
import ChipFiltro from "../components/ChipFiltro";
import type { Seleccion } from "../components/FiltroCategorias";
import { obtenerPromosDeUnSuper, SuperNoEncontrado } from "../api/client";
import { useZona } from "../contexto/zona";
import { useEsCelular } from "../contexto/useEsCelular";
import type { PromoMapa, SucursalMapa } from "../types";
import { formatearNumero } from "../utils/formato";
import { nombreRubro } from "../utils/nombres";
import { rubroDesdeSlug } from "../utils/rubros";
import { rotuloZona } from "../utils/zona";

/** Como la pagina de una categoria: el tope de la API es 6000. */
const PROMOS_POR_SUPER = 5000;

/*
  Todas las promos de un super (openspec promos-de-un-super): se llega desde
  "Ver todas" en la fila de ese super en la vidriera. Pedido de Rodrigo del
  2026-12-05: estaba en un Dia, queria elegir entre todas sus promos y la fila
  mostraba cuatro; el mapa no filtraba la cadena.

  La API cuenta igual que la vidriera (mismo circulo alrededor de la zona, sin
  vencidas, cada promo en una sola cadena): si la fila dice "Dia · 312 promos",
  esta pagina tiene esas 312. Tiene su propia direccion (/promos/super/dia) para
  compartirla. Las promos se filtran por categoria en el navegador, con lo que
  ya vino.
*/
function PromosSuperPage() {
  const { cadena = "" } = useParams();
  /* En el celular, la pantalla de Ofertas en ese super (openspec ofertas-en-una-pantalla). */
  return useEsCelular() ? <Ofertas superInicial={cadena} /> : <PromosSuperEscritorio />;
}

function PromosSuperEscritorio() {
  const { cadena: slug = "" } = useParams();
  const { zona, lista } = useZona();
  const [promos, setPromos] = useState<PromoMapa[]>([]);
  const [sucursales, setSucursales] = useState<Record<string, SucursalMapa>>({});
  const [hayMas, setHayMas] = useState(false);
  const [nombreApi, setNombreApi] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [noExiste, setNoExiste] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [filtro, setFiltro] = useState<Seleccion>(null);

  // Se espera a saber si hay zona, para no pedir el pais y enseguida la zona.
  const firma = lista ? JSON.stringify([slug, zona?.latitud ?? null, zona?.longitud ?? null, busqueda.trim()]) : "";
  const [firmaPedida, setFirmaPedida] = useState("");
  if (firma !== firmaPedida) {
    setFirmaPedida(firma);
    setCargando(true);
  }

  useEffect(() => {
    if (!firma) return;
    const [cadena, latitud, longitud, texto] = JSON.parse(firma) as [string, number | null, number | null, string];
    let cancelado = false;
    const timeoutId = setTimeout(
      () => {
        obtenerPromosDeUnSuper(cadena, {
          busqueda: texto,
          limite: PROMOS_POR_SUPER,
          cerca: latitud !== null && longitud !== null ? { latitud, longitud } : undefined,
        })
          .then((r) => {
            if (cancelado) return;
            setPromos(r.promos);
            setSucursales(r.sucursales);
            setHayMas(r.hay_mas);
            setNombreApi(r.cadena);
            setError(null);
            setNoExiste(false);
            setCargando(false);
          })
          .catch((e) => {
            if (cancelado) return;
            setNoExiste(e instanceof SuperNoEncontrado);
            setError(e.message);
            setCargando(false);
          });
      },
      texto ? 300 : 0,
    );
    return () => {
      cancelado = true;
      clearTimeout(timeoutId);
    };
  }, [firma]);

  const nombre = nombreApi ?? rubroDesdeSlug(slug);
  const lugar = zona ? `cerca de ${rotuloZona(zona)}` : "en todo el país";

  // Los filtros son los rubros (Almacén, Limpieza...): en un super hay de todo,
  // y las subcategorias serian decenas de chips.
  const rubros = useMemo(() => {
    const cuenta = new Map<string, number>();
    for (const p of promos) {
      const rubro = p.rubro ?? "Otros";
      cuenta.set(rubro, (cuenta.get(rubro) ?? 0) + 1);
    }
    return [...cuenta.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [promos]);

  // Un filtro de un rubro que ya no esta (otra zona, otra busqueda) se suelta.
  const filtroVigente = filtro && rubros.some(([r]) => r === filtro.valor) ? filtro : null;
  const vacia = !cargando && !error && promos.length === 0 && !busqueda.trim();

  if (noExiste) {
    return (
      <div className="max-w-4xl mx-auto">
        <Link to="/" className="text-sm font-medium text-marca hover:underline">
          ← Todas las promos
        </Link>
        <div className="mt-4 text-sm text-tinta-media bg-papel-hundido rounded-xl px-4 py-3">
          <p>No encontramos el súper “{rubroDesdeSlug(slug)}”. Puede que el link esté mal copiado.</p>
          <Link to="/" className="mt-2 inline-block font-medium text-marca hover:underline">
            Volver a la vidriera
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <Link to="/" className="text-sm font-medium text-marca hover:underline max-sm:inline-block max-sm:py-1">
        ← Todas las promos
      </Link>
      <header className="mt-3 mb-5">
        <h1 className="font-display text-3xl text-tinta mb-1">Promos de {nombre}</h1>
        <p className="text-tinta-media">
          Las de hoy {lugar}. Tocá 🔔 Avisame en un producto y te avisamos cuando vuelva a estar de oferta.
        </p>
      </header>

      {vacia ? (
        <div className="text-sm text-tinta-media bg-papel-hundido rounded-xl px-4 py-3">
          <p>
            No hay promos de {nombre} {lugar} hoy.
          </p>
          <Link to="/" className="mt-2 inline-block font-medium text-marca hover:underline">
            Volver a la vidriera
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <BuscadorProducto busqueda={busqueda} onBusquedaChange={setBusqueda} />
          </div>

          {rubros.length > 1 && (
            /* En el celular, una sola fila que se desliza de costado: con una docena de rubros, en varias
               lineas tapaban la primera pantalla. Desde 640 px, en varias lineas. */
            <div
              role="group"
              aria-label={`Filtrar las promos de ${nombre}`}
              className="flex gap-2 mb-5 overflow-x-auto pb-1 -mx-1 px-1 sm:flex-wrap sm:overflow-visible sm:mx-0 sm:px-0"
            >
              <ChipFiltro activo={filtroVigente === null} onClick={() => setFiltro(null)} texto="Todas" />
              {rubros.map(([rubro, cantidad]) => (
                <ChipFiltro
                  key={rubro}
                  activo={filtroVigente?.valor === rubro}
                  onClick={() => setFiltro(filtroVigente?.valor === rubro ? null : { tipo: "rubro", valor: rubro })}
                  texto={`${nombreRubro(rubro)} · ${formatearNumero(cantidad)}`}
                />
              ))}
            </div>
          )}

          <ListadoPromos
            promos={promos}
            sucursales={sucursales}
            cargando={cargando}
            error={error}
            hayMas={hayMas}
            filtro={filtroVigente}
            busqueda={busqueda}
            lugar={lugar}
            recorte={zona ? "Buscá un producto para afinar." : "Elegí tu zona arriba para ver las de cerca."}
            conAvisame
          />
        </>
      )}
    </div>
  );
}

export default PromosSuperPage;
