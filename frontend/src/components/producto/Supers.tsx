import { ChevronRight } from "lucide-react";
import type { PromoCerca } from "../../types";
import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import type { Detalle, Fila } from "../../utils/detalleDeProducto";
import { abrirSelectorDeZona } from "../../utils/eventoZona";
import { formatearPesos } from "../../utils/formato";
import Icono from "../Icono";
import PromoCercana from "../PromoCercana";

/*
  La unica comparacion del detalle (openspec detalle-de-producto): cada barra es
  cuanto mas se paga contra el precio de arriba. El texto "+ $ 560" va siempre:
  la barra es decorativa.
*/

const Cambios = ({ f }: { f: Fila }) =>
  f.cambios.map((c) => (
    <small key={c.texto} className={c.sube ? "cambio-sube" : "cambio-baja"}>
      {c.texto}
    </small>
  ));

function Nombre({ f }: { f: Fila }) {
  return (
    <b>
      {f.nombre}
      {f.notas.map((n) => (
        <small key={n}>{n}</small>
      ))}
      <Cambios f={f} />
    </b>
  );
}

export function Lista({ d, zona }: { d: Detalle; zona: string | null }) {
  if (d.filas.length === 0) return null;
  return (
    <section className="seccion" aria-labelledby="titulo-supers">
      <h2 id="titulo-supers">{d.titulo}</h2>
      <p className="lugar">
        {zona ? `En ${zona}` : "En todo el país"}
        <button type="button" onClick={abrirSelectorDeZona}>
          {zona ? "Cambiar" : "Elegir mi zona"}
        </button>
      </p>
      <ul>
        {d.filas.map((f) => (
          <li key={f.clave} className={`super ${f.gana ? "gana" : ""} ${f.creible ? "" : "dudoso"}`}>
            <Nombre f={f} />
            <span className="cifra">{formatearPesos(f.precio)}</span>
            {f.masCaro !== null && (
              <p>
                <i aria-hidden="true" style={{ "--w": f.barra.toFixed(3) } as React.CSSProperties} />+ {formatearPesos(f.masCaro)}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Plegado({ titulo, detalle, abierto, children }: { titulo: string; detalle?: string; abierto?: boolean; children: React.ReactNode }) {
  return (
    <details open={abierto}>
      <summary>
        <span>
          {titulo}
          {detalle && <small>{detalle}</small>}
        </span>
        <Icono de={ChevronRight} />
      </summary>
      {children}
    </details>
  );
}

export function OtrasOfertas({ promos }: { promos: PromoCerca[] }) {
  const tiendaOnline = useCadenasTiendaOnline();
  if (promos.length === 0) return null;
  const [primera] = promos;
  const desde = `Desde ${formatearPesos(primera.precio_promo)} en ${primera.cadena}${tiendaOnline.has(primera.cadena) ? " (tienda online)" : ""}${
    primera.requiere_compra_multiple ? ", llevando más de una" : ""
  }`;
  return (
    <Plegado titulo="Otras ofertas cerca" detalle={desde}>
      <ul className="ofertas">
        {promos.map((p) => (
          <li key={`${p.cadena}-${p.nombre_sucursal}-${p.precio_promo}`}>
            <PromoCercana promo={p} />
          </li>
        ))}
      </ul>
    </Plegado>
  );
}

export function Resto({ d, hayZona }: { d: Detalle; hayZona: boolean }) {
  if (d.resto.length === 0) return null;
  const primera = d.resto.find((f) => f.creible) ?? d.resto[0];
  return (
    <Plegado
      titulo={hayZona ? "En el resto del país" : "Las demás cadenas"}
      detalle={`Desde ${formatearPesos(primera.precio)} en ${primera.nombre}`}
      abierto={d.filas.length === 0}
    >
      <ul>
        {d.resto.map((f) => (
          <li key={f.clave} className={`fila ${f.creible ? "" : "dudoso"}`}>
            <span>
              {f.nombre}
              {f.notas.map((n) => (
                <small key={n}>{n}</small>
              ))}
              <Cambios f={f} />
            </span>
            <b className="cifra">{formatearPesos(f.precio)}</b>
          </li>
        ))}
      </ul>
    </Plegado>
  );
}
