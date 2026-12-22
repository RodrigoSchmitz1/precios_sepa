import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import Icono from "./Icono";

/*
  La hoja que sube desde abajo (openspec gastos-y-tarjetas-con-estilo-nuevo):
  una sola para anotar un gasto, anotar una compra y los reintegros. Se monta
  solo abierta. Lo de atras queda quieto, el foco vuelve a donde estaba, y se
  cierra con su boton, Escape, "atras" (ver useHoja) o tocando afuera si no hay
  nada escrito.
*/
const ESCRITURA = 'textarea, input:not([type="date"]):not([type="checkbox"]):not([type="radio"])';

export default function Hoja({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const alCerrar = useRef(onCerrar);
  useEffect(() => {
    alCerrar.current = onCerrar;
  });

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null;
    const app = document.getElementById("root");
    const raiz = document.documentElement;
    const scroll = raiz.style.overflow;
    // Encima de la busqueda, que ya lo dejo quieto, no se suelta al cerrar.
    const estaba = app?.hasAttribute("inert");
    app?.setAttribute("inert", "");
    raiz.style.overflow = "hidden";
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus({ preventScroll: true });
    const alTeclear = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && alCerrar.current();
    window.addEventListener("keydown", alTeclear);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      if (!estaba) app?.removeAttribute("inert");
      raiz.style.overflow = scroll;
      if (antes?.isConnected) antes.focus({ preventScroll: true });
    };
  }, []);

  const afuera = () => {
    const escrito = [...(panel.current?.querySelectorAll<HTMLInputElement>(ESCRITURA) ?? [])].some((c) => c.value.trim() !== "");
    if (!escrito) alCerrar.current();
  };

  return createPortal(
    <div className="fixed inset-0 z-[1400] flex flex-col justify-end">
      <div data-afuera className="telon absolute inset-0 bg-[rgb(10_8_35/0.6)]" onClick={afuera} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className="hoja relative mx-auto flex max-h-[92dvh] w-full max-w-3xl flex-col rounded-t-[26px] bg-papel text-tinta outline-none"
      >
        <div className="flex items-center justify-between pl-5 pr-2 pt-2.5">
          <h2 id={idTitulo} className="text-[19px] font-extrabold tracking-[-0.02em]">
            {titulo}
          </h2>
          <button type="button" onClick={() => alCerrar.current()} aria-label="Cerrar" className="grid size-11 place-items-center">
            <Icono de={X} />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain px-5 pt-1 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
