import type { TramoSemana, FilaResumen } from "../../utils/resumenGastos";
import { colorDeCadena, inicialDeCadena } from "../../utils/colorDeCadena";
import { formatearPesos, porcentajeEntero } from "../../utils/formato";
import { iconoDeRubro } from "../../utils/iconosRubro";
import Icono from "../Icono";
import { useAlVerse } from "../../contexto/useAlVerse";
import BarraAnimada from "../paneles/BarraAnimada";

/*
  Los graficos de Mis gastos (openspec mis-gastos-como-app), en SVG y CSS
  propios: una dona por categoria, barras por semana y el gasto por super.
*/

const COLORES_BARRA = [
  "var(--color-marca)",
  "var(--color-celeste)",
  "var(--color-dato-ocre)",
  "var(--color-dato-verde)",
  "var(--color-dato-ciruela)",
  "var(--color-alerta)",
  "var(--color-dato-azul)",
];
const COLOR_OTRAS = "var(--color-linea-fuerte)";
const SIN_COLOR = new Set(["Otros", "Otras", "Sin detalle"]);

/**
 * Lo gastado por rubro como barras con icono (openspec diseno-v2; antes una
 * dona). Se leen mejor en el celular y no hay porciones chiquitas. Cada fila se
 * puede tocar para ver sus productos.
 */
export function BarrasRubros({
  filas,
  elegido = null,
  onElegir,
}: {
  filas: FilaResumen[];
  elegido?: string | null;
  onElegir?: (nombre: string) => void;
}) {
  const { ref, visible } = useAlVerse("gastos.rubros");
  if (filas.length === 0) return null;
  const suma = filas.reduce((s, f) => s + f.total, 0);
  const maximo = Math.max(...filas.map((f) => f.total), 1);
  let color = 0;
  return (
    <ul ref={ref} className="grid gap-1" aria-label="Gasto por rubro">
      {filas.map((f) => {
        const fondo = SIN_COLOR.has(f.nombre) ? COLOR_OTRAS : COLORES_BARRA[color++ % COLORES_BARRA.length];
        const contenido = (
          <>
            <span aria-hidden="true" className="w-9 h-9 rounded-xl grid place-items-center bg-papel-hundido text-lg shrink-0">
              <Icono de={iconoDeRubro(f.nombre)} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="font-semibold text-tinta truncate">{f.nombre}</span>
                <span className="shrink-0 numero">
                  <span className="font-bold text-tinta">{formatearPesos(Math.round(f.total))}</span>{" "}
                  <span className="text-xs font-semibold text-tinta-suave">{porcentajeEntero(suma > 0 ? f.total / suma : 0)}</span>
                </span>
              </span>
              <BarraAnimada fraccion={f.total / maximo} color={fondo} visible={visible} className="h-2 bg-papel-hundido rounded-full mt-1.5" />
            </span>
          </>
        );
        const tocable = onElegir && f.nombre !== "Sin detalle";
        return (
          <li key={f.nombre}>
            {tocable ? (
              <button
                type="button"
                aria-pressed={elegido === f.nombre}
                onClick={() => onElegir(f.nombre)}
                className={`w-full flex items-center gap-3 py-1.5 px-1.5 -mx-1.5 rounded-xl text-left ${elegido === f.nombre ? "bg-marca-tenue" : ""}`}
              >
                {contenido}
              </button>
            ) : (
              <span className="flex items-center gap-3 py-1.5">{contenido}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SemanaASemana({ tramos, tramoDeHoy }: { tramos: TramoSemana[]; tramoDeHoy: number | null }) {
  const maximo = Math.max(...tramos.map((t) => t.total), 0);
  return (
    <div className="flex items-end gap-2.5 h-32" role="list" aria-label="Gasto por semana">
      {tramos.map((t, i) => (
        <div key={t.etiqueta} role="listitem" className="flex-1 h-full flex flex-col items-center justify-end gap-1.5">
          <span
            aria-hidden="true"
            className={`w-full rounded-t-lg rounded-b ${i === tramoDeHoy ? "bg-celeste" : "bg-marca"} ${t.total > 0 ? "" : "opacity-20"}`}
            style={{ height: `${maximo > 0 ? Math.max(4, (t.total / maximo) * 78) : 4}%` }}
          />
          <span className="text-[11px] text-tinta-suave">{t.etiqueta}</span>
          <span className="sr-only">{formatearPesos(t.total)}</span>
        </div>
      ))}
    </div>
  );
}

export function InicialDeCadena({ cadena }: { cadena: string }) {
  return (
    <span
      aria-hidden="true"
      className="w-10 h-10 rounded-xl grid place-items-center text-white font-extrabold text-sm shrink-0"
      style={{ background: colorDeCadena(cadena) }}
    >
      {inicialDeCadena(cadena)}
    </span>
  );
}

export function PorSuper({ filas, total, compras }: { filas: FilaResumen[]; total: number; compras: Map<string, number> }) {
  const { ref, visible } = useAlVerse("gastos.super");
  return (
    <ul ref={ref} className="grid gap-3">
      {filas.map((f) => {
        const n = compras.get(f.nombre) ?? 0;
        const parte = total > 0 ? f.total / total : 0;
        return (
          <li key={f.nombre} className="flex items-center gap-3">
            <InicialDeCadena cadena={f.nombre} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-tinta truncate">{f.nombre}</p>
              <p className="text-xs text-tinta-suave">
                {n} {n === 1 ? "compra" : "compras"}
              </p>
              <BarraAnimada
                fraccion={Math.max(0.02, parte)}
                color={colorDeCadena(f.nombre)}
                visible={visible}
                className="mt-1 h-1.5 rounded-full bg-papel-hundido"
              />
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-bold text-tinta numero">{formatearPesos(f.total)}</p>
              <p className="text-xs font-semibold text-tinta-suave numero">{porcentajeEntero(parte)}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
