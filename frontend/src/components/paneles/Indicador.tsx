import type { ReactNode } from "react";

/** Una baldosa del mosaico. De a dos por fila; la que queda sola ocupa el ancho. */
export default function Indicador({ etiqueta, valor, adorno }: { etiqueta: string; valor: ReactNode; adorno?: ReactNode }) {
  return (
    <li className="grow basis-[calc(50%-0.25rem)] min-w-0 rounded-2xl bg-white/[0.08] border border-white/10 px-3 py-2.5 flex items-center gap-2.5">
      {adorno}
      <div className="min-w-0">
        <p data-etiqueta className="text-xs leading-tight text-panel-suave">{etiqueta}</p>
        <p className="text-base font-bold text-white numero break-words">{valor}</p>
      </div>
    </li>
  );
}
