import { DIAS_DE_SEMANA, fraseDeSemana, type Nutriente, type Semana as DatosSemana } from "../../utils/comidas";
import { fechaEnPalabras, formatearNumero } from "../../utils/formato";

/*
  La semana (openspec comidas-de-todos-los-dias): una frase y barras de los
  ultimos 7 dias. Un dia sin anotaciones queda vacio, no en cero.
*/

const ANCHO = 280;
const ALTO = 120;
const BASE = 100;
const INICIAL_DEL_DIA = ["D", "L", "M", "M", "J", "V", "S"];

type Props = {
  semana: DatosSemana;
  nutriente: Nutriente;
  meta?: number;
  /** "Comer te costó $ 5.000 por día en promedio (...)", si hay precios. */
  costo?: string | null;
  /** Sin esto no hay selector: la tarjeta muestra solo `nutriente`. */
  onNutriente?: (n: Nutriente) => void;
  titulo?: string;
  /** "esta semana", "este mes": para la frase. */
  cuando?: string;
};

export default function Semana({ semana, nutriente, meta, costo, onNutriente, titulo = "La semana", cuando }: Props) {
  const maximo = Math.max(meta ?? 0, ...semana.filas.map((f) => f.valor ?? 0), 1);
  const alto = (v: number) => (v / maximo) * (BASE - 10);
  const paso = ANCHO / semana.filas.length;
  const nombre = nutriente === "kcal" ? "calorías" : "proteínas";
  return (
    <section aria-label={titulo} className="tarjeta p-4 mb-3">
      <div className="flex items-center justify-between gap-3 mb-2">
        <h2 className="text-base font-bold text-tinta">{titulo}</h2>
        {onNutriente && <div role="group" aria-label="Qué mirar" className="flex gap-1">
          {(["kcal", "proteinas"] as const).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={nutriente === n}
              onClick={() => onNutriente(n)}
              className={`rounded-full border px-3 min-h-9 text-sm font-bold ${nutriente === n ? "fondo-marca text-white border-transparent" : "border-linea-fuerte text-tinta"}`}
            >
              {n === "kcal" ? "Calorías" : "Proteínas"}
            </button>
          ))}
        </div>}
      </div>
      <p className="text-sm font-semibold text-tinta mb-2">{fraseDeSemana(semana, nutriente, meta, cuando)}</p>
      {costo && <p className="text-sm text-tinta-media mb-2">{costo}</p>}
      <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} role="img" aria-label={`Barras de ${nombre} de los últimos ${semana.filas.length} días`} className="w-full h-auto">
        {meta && (
          <>
            <line x1={0} x2={ANCHO} y1={BASE - alto(meta)} y2={BASE - alto(meta)} stroke="currentColor" strokeDasharray="4 3" className="text-tinta-suave" data-testid="linea-de-meta" />
            <text x={ANCHO} y={BASE - alto(meta) - 3} textAnchor="end" fontSize="9" className="fill-tinta-suave">
              meta {formatearNumero(meta)}
            </text>
          </>
        )}
        {semana.filas.map((f, i) => {
          const x = i * paso + paso * 0.2;
          const [a, m, d] = f.fecha.split("-").map(Number);
          const letra = INICIAL_DEL_DIA[new Date(a, m - 1, d).getDay()];
          return (
            <g key={f.fecha}>
              {f.valor !== null && (
                <rect x={x} y={BASE - alto(f.valor)} width={paso * 0.6} height={alto(f.valor)} rx={3} className="fill-marca">
                  <title>{`${fechaEnPalabras(f.fecha)}: ${formatearNumero(Math.round(f.valor))}`}</title>
                </rect>
              )}
              {f.valor === null && <rect x={x} y={BASE - 2} width={paso * 0.6} height={2} className="fill-linea-fuerte" data-testid="dia-vacio" />}
              {semana.filas.length <= DIAS_DE_SEMANA && (
                <text x={x + paso * 0.3} y={BASE + 14} textAnchor="middle" fontSize="10" className="fill-tinta-suave">
                  {letra}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </section>
  );
}
