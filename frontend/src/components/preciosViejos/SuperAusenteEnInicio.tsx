import { useMemo, useState } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import Estantes from "../ofertas/Estantes";
import FichaDeOferta from "../ofertas/FichaDeOferta";
import Icono from "../Icono";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { useLista } from "../../contexto/lista";
import type { Oferta } from "../../types";
import { aclaracionesDeOfertaVieja, lineaDeOfertaVieja } from "../../utils/preciosViejos";
import { nombreDeOferta, sucursalElegida } from "../../utils/ofertas";
import { slugRubro } from "../../utils/rubros";
import { useSuperAusente } from "./useSuperAusente";
import "../ofertas/ofertas.css";

const EN_INICIO = 6;

/*
  Lo de un super que falta, en Inicio: las ofertas que siguen vigentes y despues
  productos a precio de lista. El cartel con la fecha va arriba, en la escena.
*/
export default function SuperAusenteEnInicio({
  cadena,
  latitud,
  longitud,
  hoja,
  abrir,
  cerrar,
}: {
  cadena: string;
  latitud: number;
  longitud: number;
  hoja: string | null;
  abrir: (hoja: string) => void;
  cerrar: () => void;
}) {
  const slug = slugRubro(cadena);
  const elegida = sucursalElegida(`${latitud},${longitud}`, slug);
  const { datos, error, reintentar } = useSuperAusente(
    JSON.stringify({ latitud, longitud, cadena: slug, ...(elegida ? { elegidas: [elegida] } : {}) }),
  );
  const { lista, enLista, agregar, quitar } = useLista();
  const tiendaOnline = useCadenasTiendaOnline();
  const puestas = useMemo(() => new Set(lista.map((i) => i.id_producto)), [lista]);
  const [tocada, setTocada] = useState<Oferta | null>(null);

  const sumar = (o: Oferta) => {
    const id = o.id_producto;
    if (!id) return;
    if (enLista(id)) quitar(id);
    else agregar({ id_producto: id, nombre: nombreDeOferta(o), cantidad: 1, categoria: o.categoria });
    navigator.vibrate?.(10);
  };
  const aclaraciones = (o: Oferta) => aclaracionesDeOfertaVieja(o, tiendaOnline);

  if (error) {
    return (
      <div className="px-5 pt-5">
        <p role="alert" className="text-sm text-alerta">No pudimos traer sus precios: {error}</p>
        <button type="button" onClick={reintentar} className="mt-3 min-h-12 w-full rounded-2xl fondo-marca font-extrabold text-white">
          Reintentar
        </button>
      </div>
    );
  }
  if (!datos) return <p role="status" className="px-5 pt-5 text-sm text-tinta-media">Cargando precios…</p>;

  const grupos = [
    { titulo: "Ofertas que siguen vigentes", filas: datos.ofertas ?? [] },
    { titulo: "A precio de lista", filas: datos.a_precio_de_lista ?? [] },
  ].filter((g) => g.filas.length > 0);

  return (
    <div className="ofertas">
      {grupos.map((g) => (
        <section key={g.titulo} className="pt-5">
          <h2 className="px-5 pb-2.5 text-[19px] font-extrabold tracking-[-0.02em] text-tinta">{g.titulo}</h2>
          <Estantes
            ofertas={g.filas.slice(0, EN_INICIO)}
            puestas={puestas}
            linea={lineaDeOfertaVieja}
            aclaraciones={aclaraciones}
            alAbrir={(o) => {
              setTocada(o);
              abrir("oferta");
            }}
            alSumar={sumar}
          />
        </section>
      ))}
      <Link to={`/promos/super/${slug}`} className="mx-5 mt-3 flex min-h-12 items-center justify-between gap-3 border-t border-linea font-bold text-tinta">
        <span>Ver todo lo de {cadena}</span>
        <Icono de={ChevronRight} />
      </Link>
      {hoja === "oferta" && tocada && (
        <FichaDeOferta
          oferta={tocada}
          sucursal={datos.sucursales.find((s) => s.sucursal === tocada.sucursal) ?? null}
          aclaraciones={aclaraciones(tocada)}
          puesta={!!tocada.id_producto && puestas.has(tocada.id_producto)}
          alSumar={sumar}
          onCerrar={cerrar}
        />
      )}
    </div>
  );
}
