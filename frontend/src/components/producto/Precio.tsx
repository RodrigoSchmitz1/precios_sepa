import { useCadenasTiendaOnline } from "../../contexto/useCadenasTiendaOnline";
import { abrirSelectorDeZona } from "../../utils/eventoZona";
import { textoDistancia, type Detalle } from "../../utils/detalleDeProducto";
import { EVIDENCIA } from "../../utils/evidencia";
import { formatearPesos } from "../../utils/formato";
import { nombrarCadenas } from "../../utils/formatosDeCadena";
import { TEXTO_TIENDA_ONLINE } from "../../utils/origenPrecio";
import { direccionPromo, textoOtrasSucursales, textoVigencia } from "../../utils/promosCerca";
import { listarConY } from "../../utils/texto";

/* El precio grande y donde esta (openspec detalle-de-producto). */
export default function Precio({ d, hayZona }: { d: Detalle; hayZona: boolean }) {
  const tiendaOnline = useCadenasTiendaOnline();
  const { promo, cadenas, precio } = d.arriba;
  const texto = formatearPesos(precio);
  const quien = nombrarCadenas(cadenas);
  // Con pocas cadenas al mismo precio se nombran todas.
  const enCuales = cadenas.length > 3 ? quien : listarConY(cadenas);
  const online = cadenas.every((c) => tiendaOnline.has(c)) ? ` (${TEXTO_TIENDA_ONLINE})` : "";
  const evidencia = promo ? EVIDENCIA[promo.nivel_evidencia] : null;

  return (
    <div className={`respuesta ${promo ? "con-oferta" : ""}`} style={{ "--letras": texto.length } as React.CSSProperties}>
      <div className="vale">
        <b className="cifra grande">{texto}</b>
        {promo && (
          <span>
            <b className="cifra">-{Math.round(promo.descuento_pct)}%</b>
            <s aria-label={`Precio de lista ${formatearPesos(promo.precio_lista)}`}>{formatearPesos(promo.precio_lista)}</s>
          </span>
        )}
      </div>

      {promo ? (
        <p>
          Oferta en {promo.cadena}
          {online}
          <small>
            {[direccionPromo(promo), textoDistancia(promo.distancia_km), textoVigencia(promo), textoOtrasSucursales(promo)]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {evidencia && (
            <small>
              <span title={evidencia.ayuda} className="sello">
                {evidencia.texto}
              </span>
            </small>
          )}
        </p>
      ) : d.caso === "no_en_zona" ? (
        <p>
          Cerca tuyo ningún súper informa su precio
          <small>
            En el país, el más bajo es el de {quien}
            {online}
          </small>
        </p>
      ) : d.caso === "sin_creible_en_zona" ? (
        <p>
          El más bajo del país, en {quien}
          {online}
          <small>El precio que informan cerca tuyo puede estar mal cargado</small>
        </p>
      ) : !hayZona ? (
        <p>
          El más bajo del país, en {quien}
          {online}
        </p>
      ) : (
        <p>
          {d.caso === "una_cadena"
            ? `En ${quien}, la única cerca que informa su precio`
            : d.caso === "igual"
              ? "En todos los súper de tu zona"
              : d.caso === "casi_igual"
                ? `En ${enCuales}, y parecido en los demás`
                : `En ${enCuales}, el más bajo cerca tuyo`}
          {online}
        </p>
      )}

      {(!hayZona || d.filas.length === 0) && (
        <button type="button" className="elegir" onClick={abrirSelectorDeZona}>
          {hayZona ? "Cambiar de zona" : "Elegir mi zona"}
        </button>
      )}
    </div>
  );
}
