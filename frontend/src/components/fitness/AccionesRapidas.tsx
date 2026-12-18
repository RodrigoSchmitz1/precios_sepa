/*
  Las acciones rapidas de Hoy (openspec seccion-fitness): siempre a la vista,
  sin abrir otro menu. "Del súper" solo si tus tickets dejaron algo para anotar,
  y "Repetir ayer" solo si ayer tiene anotaciones.
*/

export type AccionRapida = "super" | "escanear" | "buscar" | "repetir";

type Props = { conSuper: boolean; conAyer: boolean; deshabilitado: boolean; onElegir: (accion: AccionRapida) => void };

const ICONOS: Record<AccionRapida, string> = {
  super: "M3 4h2l2.4 11h10.2L20 7H6 M9 20h.01M17 20h.01",
  escanear: "M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 8v8M11 8v8M14 8v8M17 8v8",
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5",
  repetir: "M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5",
};

const TEXTOS: Record<AccionRapida, string> = { super: "Del súper", escanear: "Escanear", buscar: "Buscar", repetir: "Repetir ayer" };

// Segun cuantas acciones hay: 2, 3 o 4.
const COLUMNAS = ["grid-cols-2", "grid-cols-3", "grid-cols-4"];

export default function AccionesRapidas({ conSuper, conAyer, deshabilitado, onElegir }: Props) {
  const acciones: AccionRapida[] = [...(conSuper ? ["super" as const] : []), "escanear", "buscar", ...(conAyer ? ["repetir" as const] : [])];
  return (
    <div role="group" aria-label="Acciones rápidas" className={`grid gap-2 mb-4 ${COLUMNAS[acciones.length - 2]}`}>
      {acciones.map((a) => (
        <button
          key={a}
          type="button"
          // Del súper, escanear y buscar abren "Anotar", que necesita los cortes.
          disabled={deshabilitado && a !== "repetir"}
          onClick={() => onElegir(a)}
          className="tarjeta flex flex-col items-center justify-center gap-1.5 px-1 py-3 min-h-[68px] text-[11px] font-semibold text-tinta disabled:opacity-50"
        >
          <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-none stroke-marca" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={ICONOS[a]} />
          </svg>
          {TEXTOS[a]}
        </button>
      ))}
    </div>
  );
}
