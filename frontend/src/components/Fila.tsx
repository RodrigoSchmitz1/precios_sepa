import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import Icono from "./Icono";

/* Una fila que se abre: lo secundario de una pantalla, al final y cerrado. */
export default function Fila({ titulo, detalle, children }: { titulo: string; detalle?: string; children: ReactNode }) {
  return (
    <details className="group/fila border-t border-linea">
      <summary className="flex min-h-[60px] cursor-pointer list-none items-center gap-3 py-2 font-bold text-tinta">
        <span className="min-w-0 flex-1">
          {titulo}
          {detalle && <span className="block text-sm font-medium text-tinta-media">{detalle}</span>}
        </span>
        <Icono de={ChevronRight} className="transition-transform group-open/fila:rotate-90 motion-reduce:transition-none" />
      </summary>
      <div className="pt-2 pb-4">{children}</div>
    </details>
  );
}
