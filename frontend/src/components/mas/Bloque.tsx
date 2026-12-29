import type { ReactNode } from "react";
import { Link } from "react-router";

/* Un bloque del menu "Mas": el nombre arriba y, abajo, su dato. */
export type AlElegir = { replace: boolean; onClick: (e: React.MouseEvent, ruta: string) => void };

export default function Bloque({ a, nombre, clase, elegir, children }: { a: string; nombre: string; clase: string; elegir: AlElegir; children?: ReactNode }) {
  return (
    <Link
      to={a}
      replace={elegir.replace}
      onClick={(e) => elegir.onClick(e, a)}
      className={`relative flex min-w-0 flex-col justify-between gap-4 overflow-hidden rounded-[20px] px-4 pt-[15px] pb-3.5 text-[17px] font-extrabold leading-tight active:scale-[0.98] ${clase}`}
    >
      <span>{nombre}</span>
      {children && <span className="block">{children}</span>}
    </Link>
  );
}

export const CLASE_MES = "col-span-2 min-h-[132px] bg-lima text-sobre-lima focus-visible:!outline-sobre-lima";
export const CLASE_TARJETAS = "min-h-[124px] bg-panel text-white";
export const CLASE_HOGAR = "min-h-[124px] bg-[#ff9ed2] text-[#14122b] focus-visible:!outline-[#14122b]";
