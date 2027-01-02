import { useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAnotador } from "../contexto/anotador";
import { constructorDeVoz } from "../contexto/useDictado";
import { useLista } from "../contexto/lista";
import { vibrar } from "../utils/app/vibrar";

/** Cuanto hay que mantener apretado para dictar. */
export const MS_TOQUE_LARGO = 450;

/*
  Mi compra en la barra: cuantos productos hay. Mantenerla apretada dicta sin irse
  de la pantalla, o abre Mi compra si el telefono no puede dictar.
*/
export function useBotonMiCompra() {
  const { pathname } = useLocation();
  const navegar = useNavigate();
  const { dictar } = useAnotador();
  const { lista } = useLista();
  const puede = constructorDeVoz() !== null;
  const enCompra = pathname === "/lista";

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
      void vibrar();
    },
  };

  return { cuantos: lista.length, toques };
}
