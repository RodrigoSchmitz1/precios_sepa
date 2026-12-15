import type { Reciente } from "../../utils/comidas";
import type { Anotacion } from "../../utils/comidasGuardadas";

/*
  Lo ultimo que anotaste y lo que mas repetis, con los gramos de la ultima vez
  (openspec comidas-de-todos-los-dias). Se calcula en el telefono, sin guardar nada.
*/

const FILA = "w-full text-left px-3 py-2.5 min-h-11 hover:bg-marca-tenue transition-colors";

type Props = { recientes: Reciente[]; frecuentes: Reciente[]; onElegir: (anotacion: Anotacion) => void };

export default function Recientes({ recientes, frecuentes, onElegir }: Props) {
  if (recientes.length === 0 && frecuentes.length === 0) return null;
  return (
    <>
      {[
        ["Recientes", recientes],
        ["Los que más repetís", frecuentes],
      ].map(
        ([titulo, lista]) =>
          (lista as Reciente[]).length > 0 && (
            <div key={titulo as string}>
              <h3 className="text-xs font-bold text-tinta-suave mb-1">{titulo as string}</h3>
              <div className="rounded-2xl border border-linea divide-y divide-linea overflow-hidden">
                {(lista as Reciente[]).map((r) => (
                  <button key={r.clave} type="button" className={FILA} onClick={() => onElegir(r.anotacion)}>
                    <span className="block text-sm text-tinta break-words">
                      {r.anotacion.nombre}, <span className="numero">{r.anotacion.porcion ?? `${r.anotacion.gramos} g`}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ),
      )}
    </>
  );
}
