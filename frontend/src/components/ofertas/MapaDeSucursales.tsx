import { useMemo, useState } from "react";
import { CircleMarker, MapContainer, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import MapaBase from "../MapaBase";
import Hoja from "../Hoja";
import "../../utils/leaflet";
import type { SucursalConOfertas } from "../../types";
import { colorDeCadena } from "../../utils/colorDeCadena";
import { formatearNumero } from "../../utils/formato";
import { direccionSucursal, nombreCorto, textoDistancia } from "../../utils/ofertas";

const EN_LA_LISTA = 6;

/*
  El mapa para elegir sucursal (openspec ofertas-en-una-pantalla). Se descarga
  recien al abrirlo. Elegir no cambia la zona.
*/
export default function MapaDeSucursales({
  sucursales,
  centro,
  cadena,
  elegida,
  lugar,
  alElegir,
  onCerrar,
}: {
  sucursales: SucursalConOfertas[];
  centro: [number, number];
  /** El super mirado, o null en "Todos". */
  cadena: string | null;
  elegida: string | null;
  lugar: string;
  alElegir: (s: SucursalConOfertas) => void;
  onCerrar: () => void;
}) {
  const visibles = useMemo(
    () => sucursales.filter((s) => !cadena || s.cadena === cadena).sort((a, b) => a.distancia_km - b.distancia_km),
    [sucursales, cadena],
  );
  const [tocada, setTocada] = useState<string | null>(() => elegida ?? visibles[0]?.sucursal ?? null);
  const actual = visibles.find((s) => s.sucursal === tocada) ?? null;
  const lista = visibles.slice(0, EN_LA_LISTA);
  if (actual && !lista.includes(actual)) lista.unshift(actual);
  return (
    <Hoja titulo={cadena ? `${nombreCorto(cadena)} cerca de ${lugar}` : `Súper cerca de ${lugar}`} onCerrar={onCerrar}>
      <div className="-mx-5 h-[34dvh] min-h-[200px]">
        <MapContainer center={actual ? [actual.latitud, actual.longitud] : centro} zoom={15} className="h-full w-full">
          <MapaBase />
          <CircleMarker center={centro} radius={8} pathOptions={{ color: "#fff", weight: 3, fillColor: "#14122b", fillOpacity: 1 }} />
          {visibles.map((s) => (
            <CircleMarker
              key={s.sucursal}
              center={[s.latitud, s.longitud]}
              radius={s.sucursal === tocada ? 16 : 11}
              pathOptions={{ color: "#fff", weight: s.sucursal === tocada ? 3 : 2, fillColor: colorDeCadena(s.cadena), fillOpacity: 1 }}
              eventHandlers={{ click: () => setTocada(s.sucursal) }}
            >
              <Tooltip>{`${nombreCorto(s.cadena)}, ${direccionSucursal(s)}`}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>
      <ul aria-label="Sucursales cercanas">
        {lista.map((s) => (
          <li key={s.sucursal}>
            <button
              type="button"
              aria-pressed={s.sucursal === tocada}
              onClick={() => setTocada(s.sucursal)}
              className="flex min-h-[58px] w-full items-center gap-3 border-b border-linea text-left leading-tight"
            >
              <span aria-hidden="true" className="size-3.5 shrink-0 rounded-full" style={{ background: colorDeCadena(s.cadena) }} />
              <span className={`flex-1 text-[15px] font-bold ${s.sucursal === tocada ? "text-marca" : ""}`}>
                {cadena ? "" : `${nombreCorto(s.cadena)}, `}
                {direccionSucursal(s)}
                <small className="block text-[13px] font-semibold text-tinta-media">A {textoDistancia(s.distancia_km)}</small>
              </span>
              <span className="cifra text-[30px]">
                {formatearNumero(s.cantidad)}
                <span className="sr-only"> ofertas</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        disabled={!actual}
        onClick={() => actual && alElegir(actual)}
        className="sticky bottom-0 mt-3 min-h-14 w-full rounded-2xl fondo-marca px-3 font-extrabold text-white disabled:opacity-60"
      >
        {actual ? `Ver las ${formatearNumero(actual.cantidad)} de ${direccionSucursal(actual)}` : "Elegí una sucursal"}
      </button>
    </Hoja>
  );
}
