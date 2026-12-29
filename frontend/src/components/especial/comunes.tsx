import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { Tono } from "../../utils/especialEnPantalla";
import Icono from "../Icono";

/* Lo que comparten las pantallas de un gasto especial y del hogar. */

export const BOTON = "flex min-h-14 w-full items-center justify-center gap-2 rounded-[17px] px-4 text-base font-extrabold leading-tight transition-transform duration-150 ease-[var(--sale)] active:scale-[0.97] disabled:opacity-40 motion-reduce:transition-none";
export const BOTON_MARCA = `${BOTON} fondo-marca text-white`;
export const BOTON_CLARO = `${BOTON} bg-papel-hundido text-tinta`;
/** Sobre el cielo y la noche: los colores no cambian con el modo oscuro. */
export const BOTON_TINTA = `${BOTON} bg-[#14122b] text-white`;
export const BOTON_BLANCO = `${BOTON} bg-white text-[#14122b]`;

/** "← Gastos", y a la derecha lo que tenga la pantalla. */
export function Arriba({ children }: { children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between pl-2.5 pr-3.5 pt-2">
      <Link to="/gastos" className="flex min-h-11 min-w-11 items-center gap-2 px-2 font-bold">
        <Icono de={ArrowLeft} />
        Gastos
      </Link>
      {children}
    </div>
  );
}

export function Inicial({ nombre, tono }: { nombre: string; tono: Tono }) {
  return (
    <span aria-hidden="true" className={`tono-${tono} grid size-[42px] shrink-0 place-items-center rounded-[13px] bg-[var(--c)] font-extrabold text-[color:var(--sobre)]`}>
      {nombre.charAt(0).toLocaleUpperCase("es")}
    </span>
  );
}
