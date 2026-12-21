import { AL_TOCAR } from "./toque";

/*
  Las acciones rapidas de Hoy (openspec seccion-fitness): siempre a la vista,
  sin abrir otro menu. "Del súper" solo si tus tickets dejaron algo para anotar,
  y "Repetir ayer" solo si ayer tiene anotaciones.
*/

export type AccionRapida = "super" | "escanear" | "hablar" | "buscar" | "repetir";

type Props = { conSuper: boolean; conAyer: boolean; conVoz: boolean; escuchando: boolean; deshabilitado: boolean; onElegir: (accion: AccionRapida) => void };

const ICONOS: Record<AccionRapida, string> = {
  super: "M3 4h2l2.4 11h10.2L20 7H6 M9 20h.01M17 20h.01",
  escanear: "M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 8v8M11 8v8M14 8v8M17 8v8",
  hablar: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z M5 11a7 7 0 0 0 14 0 M12 18v3",
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5",
  repetir: "M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5",
};

const TEXTOS: Record<AccionRapida, string> = { super: "Del súper", escanear: "Escanear", hablar: "Hablar", buscar: "Buscar", repetir: "Repetir ayer" };

// Segun cuantas acciones hay: 2 a 5.
const COLUMNAS = ["grid-cols-2", "grid-cols-3", "grid-cols-4", "grid-cols-5"];

export default function AccionesRapidas({ conSuper, conAyer, conVoz, escuchando, deshabilitado, onElegir }: Props) {
  const acciones: AccionRapida[] = [...(conSuper ? ["super" as const] : []), "escanear", ...(conVoz ? ["hablar" as const] : []), "buscar", ...(conAyer ? ["repetir" as const] : [])];
  return (
    <div role="group" aria-label="Acciones rápidas" className={`grid gap-2 mb-4 ${COLUMNAS[acciones.length - 2]}`}>
      {acciones.map((a) => (
        <button
          key={a}
          type="button"
          // Del súper, escanear y buscar abren "Anotar", que necesita los cortes.
          disabled={deshabilitado && a !== "repetir"}
          onClick={() => onElegir(a)}
          aria-pressed={a === "hablar" ? escuchando : undefined}
          className={`tarjeta flex flex-col items-center justify-center gap-1.5 px-1 py-3 min-h-[68px] text-[11px] font-semibold text-tinta disabled:opacity-50 ${AL_TOCAR} ${a === "hablar" && escuchando ? "ring-2 ring-alerta" : ""}`}
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-none stroke-marca" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICONOS[a]} />
          </svg>
          {a === "hablar" && escuchando ? "Listo" : TEXTOS[a]}
        </button>
      ))}
    </div>
  );
}
