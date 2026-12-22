import { useState } from "react";
import { Link } from "react-router";
import { Store } from "lucide-react";
import type { PromoVidriera } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { nombreLegible } from "../../utils/texto";
import { urlFoto } from "../../utils/urlFoto";
import Icono from "../Icono";

/*
  Una promo del carrusel de Inicio (openspec estilo-nuevo-e-inicio): foto, lo que
  baja, nombre, precios y lo que cambia la compra. Sin codigo de producto no hay
  ficha que abrir: se muestra igual, sin parecer un boton.
*/
const PLATO = "relative grid place-items-center h-[172px] rounded-[18px] bg-plato overflow-hidden [@media(max-height:760px)]:h-[150px]";

type Props = { promo: PromoVidriera; aclaraciones: string[]; primera: boolean; alTocar: () => void };

export default function PromoDeInicio({ promo, aclaraciones, primera, alTocar }: Props) {
  const [sinFoto, setSinFoto] = useState(false);
  const id = promo.id_producto;
  const contenido = (
    <>
      <span className={PLATO} data-plato>
        {id && !sinFoto ? (
          <img
            src={urlFoto(id)}
            alt=""
            width={136}
            height={136}
            loading={primera ? "eager" : "lazy"}
            decoding="async"
            onError={() => setSinFoto(true)}
            className="size-[136px] object-contain mix-blend-multiply"
          />
        ) : (
          <Icono de={Store} tam={56} className="text-sobre-lima/40" />
        )}
        <span className="cifra absolute left-0 top-3.5 rounded-r-lg bg-lima text-sobre-lima text-[28px] pt-[7px] pr-[11px] pb-[5px] pl-2.5">
          −{Math.round(promo.descuento_pct)}%
        </span>
      </span>
      <span className="mt-[11px] mb-[7px] h-[2.56em] line-clamp-2 text-[15px] font-semibold leading-[1.28] text-tinta">
        {nombreLegible(promo.nombre ?? promo.descripcion, promo.marca)}
      </span>
      <span className="flex items-end gap-2">
        <span className="cifra text-[40px] text-tinta">{formatearPesos(promo.precio_promo)}</span>
        <s className="text-sm leading-[1.1] text-tinta-media">{formatearPesos(promo.precio_lista)}</s>
      </span>
      <span className="mt-1.5 min-h-4 text-xs leading-4 text-tinta-media">{aclaraciones.join(" · ")}</span>
    </>
  );
  const clase = "flex flex-col w-[172px] text-left";
  return (
    <li className="flex shrink-0 snap-start">
      {id ? (
        <Link
          to={`?ver=${encodeURIComponent(id)}`}
          state={{ desdeInicio: true, cadena: promo.cadena }}
          onClick={alTocar}
          preventScrollReset
          className={`${clase} transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97]`}
        >
          {contenido}
        </Link>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
    </li>
  );
}
