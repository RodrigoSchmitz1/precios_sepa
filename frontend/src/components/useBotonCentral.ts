import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAnotador } from "../contexto/anotador";
import { constructorDeVoz } from "../contexto/useDictado";
import { useLista } from "../contexto/lista";
import { vibrar } from "../utils/app/vibrar";

/** Cuanto hay que mantener apretado para dictar. */
export const MS_TOQUE_LARGO = 450;

/*
  Mi compra en la barra: el boton del centro cuando se esta en ella y su lugar
  propio (`lugar`) desde cualquier pantalla. El del centro es Ticket afuera; en Mi
  compra dicta, o abre el campo si el telefono no puede. Mantener apretado
  cualquiera de los dos dicta sin irse de la pantalla.
*/
export function useBotonCentral(lugar = false) {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { dictar } = useAnotador();
  const { lista } = useLista();
  const puede = constructorDeVoz() !== null;
  const enCompra = pathname === "/lista";
  const modo = lugar || !enCompra ? ("compra" as const) : puede ? ("dictar" as const) : ("anotar" as const);
  const cuantos = lista.length;
  const productos = cuantos === 1 ? "1 producto" : `${cuantos} productos`;
  const nombre = modo === "compra" ? "Mi compra" : modo === "dictar" ? "Dictar" : "Anotar";
  const lectura = modo === "compra" ? `Mi compra, ${productos}` : `${nombre} lo que falta, ${productos} en tu lista`;

  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const desde = useRef({ x: 0, y: 0 });
  const fueLargo = useRef(false);
  const soltar = () => {
    if (espera.current) clearTimeout(espera.current);
    espera.current = null;
  };
  useEffect(() => soltar, []);

  const toques = {
    onPointerDown: (e: PointerEvent) => {
      if (e.button !== 0) return;
      soltar();
      fueLargo.current = false;
      desde.current = { x: e.clientX, y: e.clientY };
      espera.current = setTimeout(() => {
        fueLargo.current = true;
        void vibrar();
        if (puede) dictar();
        else if (!enCompra) navegar("/lista");
      }, MS_TOQUE_LARGO);
    },
    onPointerMove: (e: PointerEvent) => {
      if (Math.hypot(e.clientX - desde.current.x, e.clientY - desde.current.y) > 12) soltar();
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
    onPointerLeave: soltar,
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    onClick: (e: MouseEvent) => {
      // El toque largo ya hizo lo suyo: al soltar no navega.
      if (fueLargo.current) {
        fueLargo.current = false;
        e.preventDefault();
        return;
      }
      if (modo === "dictar") dictar();
      else if (modo === "anotar") navegar("/lista?buscar=", { state: { desdeMiCompra: true } });
      else void vibrar();
    },
  };

  return { modo, nombre, lectura, cuantos, toques };
}
