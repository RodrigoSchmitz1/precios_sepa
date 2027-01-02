import { useState, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router";
import type { PromoMapa } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { iconoDeGondola } from "../../utils/iconoDeGondola";
import { nombreLegible } from "../../utils/texto";
import { urlFoto } from "../../utils/urlFoto";
import Icono from "../Icono";

/*
  La tarjeta quieta de una promo: foto, lo que baja, nombre, precios y lo que
  cambia la compra. La usan las filas de Inicio y, en dos columnas, la pagina de
  un super (openspec inicio-con-promos-destacadas). Sin a donde ir, se muestra
  igual, sin parecer un boton.
*/
type Props = {
  promo: Pick<PromoMapa, "id_producto" | "nombre" | "descripcion" | "marca" | "categoria" | "precio_promo" | "precio_lista" | "descuento_pct">;
  aclaraciones: string[];
  /** A donde lleva tocarla. */
  enlace?: Pick<LinkProps, "to" | "state" | "onClick" | "preventScrollReset">;
  /** En dos columnas, ocupa la suya. */
  flexible?: boolean;
  primera?: boolean;
  /** Mas datos al pie: donde vale, hasta cuando y que respaldo tiene. */
  pie?: ReactNode;
  /** Un boton aparte, fuera del enlace. */
  extra?: ReactNode;
};

export default function PromoDeInicio({ promo, aclaraciones, enlace, flexible, primera, pie, extra }: Props) {
  const [sinFoto, setSinFoto] = useState(false);
  const id = promo.id_producto;
  const contenido = (
    <>
      <span
        className={`relative grid place-items-center overflow-hidden rounded-[18px] bg-plato ${flexible ? "aspect-square w-full" : "h-[172px] [@media(max-height:760px)]:h-[150px]"}`}
        data-plato
      >
        {id && !sinFoto ? (
          <img
            src={urlFoto(id)}
            alt=""
            width={136}
            height={136}
            loading={primera ? "eager" : "lazy"}
            decoding="async"
            onError={() => setSinFoto(true)}
            className="size-[136px] max-h-[82%] max-w-[82%] object-contain mix-blend-multiply"
          />
        ) : (
          <Icono de={iconoDeGondola(promo.categoria)} tam={56} className="text-sobre-lima/40" />
        )}
        <span className="cifra absolute left-0 top-3.5 rounded-r-lg bg-lima text-sobre-lima text-[28px] pt-[7px] pr-[11px] pb-[5px] pl-2.5">
          −{Math.round(promo.descuento_pct)}%
        </span>
      </span>
      <span className="mt-[11px] mb-[7px] h-[2.56em] line-clamp-2 text-[15px] font-semibold leading-[1.28] text-tinta">
        {nombreLegible(promo.nombre ?? promo.descripcion, promo.marca)}
      </span>
      <span className="flex flex-wrap items-end gap-x-2">
        <span className="cifra text-[40px] text-tinta">{formatearPesos(promo.precio_promo)}</span>
        <s className="text-sm leading-[1.1] text-tinta-media">{formatearPesos(promo.precio_lista)}</s>
      </span>
      <span className="mt-1.5 min-h-4 text-xs leading-4 text-tinta-media">{aclaraciones.join(" · ")}</span>
      {pie}
    </>
  );
  const clase = `flex flex-col text-left ${flexible ? "w-full" : "w-[172px]"}`;
  return (
    <li className={flexible ? "flex min-w-0 flex-col items-start" : "flex shrink-0 snap-start"}>
      {enlace ? (
        <Link {...enlace} className={`${clase} transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97]`}>
          {contenido}
        </Link>
      ) : (
        <div className={clase}>{contenido}</div>
      )}
      {extra}
    </li>
  );
}
