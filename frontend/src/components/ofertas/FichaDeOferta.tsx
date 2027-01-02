import { Check, MapPin, Plus } from "lucide-react";
import Hoja from "../Hoja";
import Icono from "../Icono";
import BotonAvisame from "../BotonAvisame";
import AvisoPreciosViejos from "../preciosViejos/AvisoPreciosViejos";
import { delDia } from "../../utils/cadenasDeOtroDia";
import type { Oferta, SucursalConOfertas } from "../../types";
import { EVIDENCIA } from "../../utils/evidencia";
import { fechaCorta, formatearPesos } from "../../utils/formato";
import { direccionSucursal, nombreCorto, nombreDeOferta, textoDistancia } from "../../utils/ofertas";
import { FotoDeOferta } from "./Estantes";
import "./ofertas.css";

/* La ficha de una oferta: sucursal, vigencia, evidencia y "Avisame". */
export default function FichaDeOferta({
  oferta,
  sucursal,
  aclaraciones,
  puesta,
  alSumar,
  onCerrar,
}: {
  oferta: Oferta;
  /** Sin zona no se nombra una sucursal. */
  sucursal: SucursalConOfertas | null;
  aclaraciones: string;
  puesta: boolean;
  alSumar: (o: Oferta) => void;
  onCerrar: () => void;
}) {
  const nombre = nombreDeOferta(oferta);
  // A un precio viejo no se le pone sello: solo se dice hasta cuando vale su oferta, que ya va en las aclaraciones.
  const vigencia = oferta.vigente_hasta && !oferta.fecha_precio ? `hasta el ${fechaCorta(oferta.vigente_hasta)}` : null;
  const evidencia = oferta.fecha_precio && !oferta.descuento_pct ? "Precio de lista" : EVIDENCIA[oferta.nivel_evidencia].texto;
  return (
    <Hoja titulo={nombreCorto(oferta.cadena)} onCerrar={onCerrar}>
      <div className="ofertas">
        <div className="ofertas-pared !h-[206px] border-b-[6px] border-[var(--canto)]">
          <FotoDeOferta oferta={oferta} cerca grande />
        </div>
        <h3 className="mt-4 mb-3 text-[21px] font-extrabold leading-tight tracking-[-0.02em] text-balance">{nombre}</h3>
        {oferta.fecha_precio && <AvisoPreciosViejos cadena={oferta.cadena} fecha={oferta.fecha_precio} className="mb-3" />}
        <p className="flex flex-wrap items-end gap-2.5">
          <span className="cifra text-[72px]">{formatearPesos(oferta.precio_promo)}</span>
          {oferta.descuento_pct > 0 && (
            <>
              <span className="cifra mb-0.5 rounded-[5px] bg-lima px-2.5 pt-2 pb-1 text-[34px] text-sobre-lima">−{Math.round(oferta.descuento_pct)}%</span>
              <s className="text-base font-semibold text-tinta-media">{formatearPesos(oferta.precio_lista)}</s>
            </>
          )}
          {oferta.fecha_precio && <span className="mb-1 text-sm font-semibold text-tinta-media">{delDia(oferta.fecha_precio)}</span>}
        </p>
        {sucursal && (
          <p className="mt-3.5 flex items-center gap-2.5 text-[15px] font-bold">
            <Icono de={MapPin} />
            <span>
              {nombreCorto(oferta.cadena)}, {direccionSucursal(sucursal)}
              <small className="block text-[13px] font-semibold text-tinta-media">A {textoDistancia(sucursal.distancia_km)}</small>
            </span>
          </p>
        )}
        <p className="mt-2 text-[13px] text-tinta-media">
          {[aclaraciones, evidencia, vigencia].filter(Boolean).join(" · ")}
        </p>
        {oferta.id_producto && (
          <>
            <button
              type="button"
              aria-pressed={puesta}
              onClick={() => alSumar(oferta)}
              className="mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-[14px] fondo-marca text-[17px] font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97]"
            >
              <Icono de={puesta ? Check : Plus} />
              {puesta ? "En tu compra" : "Sumar a Mi compra"}
            </button>
            {/* BotonAvisame trae su aspecto solo dentro del detalle de un producto (producto.css). */}
            <div className="mt-2.5 flex flex-wrap gap-2 [&_button]:flex [&_button]:min-h-14 [&_button]:w-full [&_button]:items-center [&_button]:justify-center [&_button]:gap-2 [&_button]:rounded-[14px] [&_button]:bg-papel-hundido [&_button]:font-extrabold [&_button[aria-pressed=true]]:text-[var(--marca-texto)]">
              <BotonAvisame producto={{ id_producto: oferta.id_producto, descripcion: oferta.nombre ?? oferta.descripcion }} />
            </div>
          </>
        )}
      </div>
    </Hoja>
  );
}
