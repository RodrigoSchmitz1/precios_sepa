/*
  Las acciones rapidas de Hoy (openspec seccion-fitness): siempre a la vista,
  sin abrir otro menu. "Repetir ayer" solo si ayer tiene anotaciones.
*/

export type AccionRapida = "foto" | "escanear" | "buscar" | "repetir";

type Props = { conAyer: boolean; deshabilitado: boolean; onElegir: (accion: AccionRapida) => void };

const ICONOS: Record<AccionRapida, string> = {
  foto: "M4 8h3l2-3h6l2 3h3v11H4z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  escanear: "M4 7V4h3M20 7V4h-3M4 17v3h3M20 17v3h-3M7 8v8M11 8v8M14 8v8M17 8v8",
  buscar: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-3.5-3.5",
  repetir: "M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5",
};

const TEXTOS: Record<AccionRapida, string> = { foto: "Foto del plato", escanear: "Escanear", buscar: "Buscar", repetir: "Repetir ayer" };

export default function AccionesRapidas({ conAyer, deshabilitado, onElegir }: Props) {
  const acciones: AccionRapida[] = conAyer ? ["foto", "escanear", "buscar", "repetir"] : ["foto", "escanear", "buscar"];
  return (
    <div role="group" aria-label="Acciones rápidas" className={`grid gap-2 mb-4 ${conAyer ? "grid-cols-4" : "grid-cols-3"}`}>
      {acciones.map((a) => (
        <button
          key={a}
          type="button"
          // Foto, escanear y buscar abren "Anotar", que necesita los cortes.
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
