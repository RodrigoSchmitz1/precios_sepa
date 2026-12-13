import { useZona } from "../contexto/zona";
import { abrirSelectorDeZona } from "../utils/eventoZona";

/*
  "¿Donde compras?" (openspec arreglos-del-consejo). Sin zona, la portada y Mi
  compra no nombran una cadena ganadora del pais -suele ser Maxi, que la
  mayoria no tiene cerca-: preguntan la zona. Usa la misma zona de siempre:
  la ubicacion del telefono o el selector del encabezado. Solo se muestra
  cuando ya se sabe que no hay zona guardada, asi no parpadea al cargar; si eso
  se sabe antes de que llegue la lista, ya ocupa su lugar y no empuja las
  promos despues.
*/
export default function PreguntaZona({ texto, className = "" }: { texto: string; className?: string }) {
  const { zona, lista, previa, usarUbicacion, ubicando, errorUbicacion } = useZona();
  if ((lista ? zona : previa) !== null) return null;
  return (
    <section aria-labelledby="titulo-pregunta-zona" className={`rounded-2xl border border-marca/30 bg-marca-tenue p-4 ${className}`}>
      <h2 id="titulo-pregunta-zona" className="text-lg font-bold text-tinta">
        📍 ¿Dónde comprás?
      </h2>
      <p className="text-sm text-tinta-media mt-1">{texto}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={usarUbicacion}
          disabled={ubicando || !lista}
          className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 fondo-marca text-white disabled:opacity-60"
        >
          {ubicando ? "Buscando tu ubicación…" : "Usar mi ubicación"}
        </button>
        <button
          type="button"
          onClick={abrirSelectorDeZona}
          className="rounded-xl px-4 py-2.5 text-sm font-bold min-h-11 bg-papel text-tinta border border-linea-fuerte hover:border-marca"
        >
          Elegir barrio o localidad
        </button>
      </div>
      {errorUbicacion && (
        <p role="alert" className="mt-2 text-xs text-alerta">
          {errorUbicacion}
        </p>
      )}
    </section>
  );
}
