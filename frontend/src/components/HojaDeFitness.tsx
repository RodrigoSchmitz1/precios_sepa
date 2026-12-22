import { useEffect, useRef, type ReactNode } from "react";
import "./hoja.css";

/*
  La hoja que sube desde abajo (openspec fitness-con-estilo-nuevo): la usan el
  ayudante, Anotar, el detalle de un alimento y la ficha. Atrapa el foco y lo
  devuelve al cerrar, se cierra con Escape y deja la pagina quieta atras. Si hay
  una encima de otra, solo responde la de arriba. Va en el mismo lugar del arbol
  (sin portal): no puede haber un transform en sus padres.
*/

const FOCO = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]):not(.hidden), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const pila: symbol[] = [];
let desbordeDeAntes = "";

type Props = { etiqueta: string; onCerrar: () => void; children: ReactNode; className?: string };

export default function Hoja({ etiqueta, onCerrar, children, className = "bg-lienzo" }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const cerrar = useRef(onCerrar);
  // Se lee al montar, antes de que un autoFocus de adentro lo cambie.
  const antes = useRef<Element | null>(typeof document === "undefined" ? null : document.activeElement);

  useEffect(() => {
    cerrar.current = onCerrar;
  }, [onCerrar]);

  useEffect(() => {
    const yo = Symbol();
    const anterior = antes.current;
    pila.push(yo);
    if (pila.length === 1) {
      desbordeDeAntes = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    const caja = panel.current!;
    if (!caja.contains(document.activeElement)) caja.focus({ preventScroll: true });

    const alApretar = (e: KeyboardEvent) => {
      if (pila.at(-1) !== yo) return;
      if (e.key === "Escape") {
        e.preventDefault();
        cerrar.current();
        return;
      }
      if (e.key !== "Tab") return;
      const todos = [...caja.querySelectorAll<HTMLElement>(FOCO)];
      const primero = todos[0];
      const ultimo = todos.at(-1);
      if (!primero || !ultimo) return e.preventDefault();
      const ahora = document.activeElement;
      const afuera = !caja.contains(ahora) || ahora === caja;
      if (e.shiftKey && (ahora === primero || afuera)) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (ahora === ultimo || !caja.contains(ahora))) {
        e.preventDefault();
        primero.focus();
      }
    };
    window.addEventListener("keydown", alApretar);
    return () => {
      window.removeEventListener("keydown", alApretar);
      pila.splice(pila.indexOf(yo), 1);
      if (pila.length === 0) document.body.style.overflow = desbordeDeAntes;
      if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus({ preventScroll: true });
    };
  }, []);

  return (
    <div className="hoja-velo fixed inset-0 z-[1600] flex flex-col justify-end sm:justify-center sm:items-center bg-tinta/40" onClick={onCerrar}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={etiqueta}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`hoja-panel w-full sm:max-w-lg max-h-[86dvh] overflow-y-auto overscroll-contain rounded-t-[30px] sm:rounded-3xl outline-none pb-[env(safe-area-inset-bottom)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}
