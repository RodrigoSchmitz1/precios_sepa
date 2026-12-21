import type { Metas, Valores } from "../../utils/comidas";
import { formatearKcal } from "../../utils/comidas";
import { avanceDelAnillo } from "./anillo";
import { formatearValor } from "../../utils/nutricion";
import { useNumeroQueCuenta } from "../../contexto/useNumeroQueCuenta";

/*
  El resumen de Hoy (openspec seccion-fitness): un anillo con lo consumido
  contra la meta de calorias, las barras de proteinas, hidratos y grasas, y
  cuanto costo comer. Sin meta de calorias el anillo no inventa un porcentaje:
  muestra lo consumido y ofrece poner una meta.
*/

const RADIO = 56;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO;

type Props = {
  total: Valores;
  metas: Metas;
  /** "Comer hoy te costó $ 6.300 (…)", si hay precios. */
  frase: string | null;
  onPonerMeta: () => void;
  /** Con el ayudante al costado: anillo y barras grandes y las cifras abajo. */
  grande?: boolean;
};

function Macro({ nombre, valor, meta, grande }: { nombre: string; valor: number; meta?: number; grande: boolean }) {
  const avance = meta ? Math.min(valor / meta, 1) : null;
  const valorQueCuenta = useNumeroQueCuenta(valor);
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">{nombre}</p>
      <p className={`numero font-bold ${grande ? "text-xl" : "text-base"}`}>
        {formatearValor(valorQueCuenta)}
        {meta ? <span className="text-[11px] font-medium text-white/60"> / {formatearValor(meta)} g</span> : <span className="text-[11px] font-medium text-white/60"> g</span>}
      </p>
      {meta && valor > meta ? (
        <p className="mt-1 text-[11px] font-semibold text-white/80 numero">+{formatearValor(valor - meta)} g</p>
      ) : null}
      {avance !== null && (
        <div className={`mt-1.5 rounded-full bg-white/15 overflow-hidden ${grande ? "h-2" : "h-1"}`} role="presentation">
          <div className="h-full rounded-full bg-papel transition-[width] duration-700 ease-out motion-reduce:transition-none" style={{ width: `${Math.round(avance * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

export default function ResumenDelDia({ total, metas, frase, onPonerMeta, grande = false }: Props) {
  const avance = avanceDelAnillo(total.kcal, metas.kcal);
  const faltante = metas.kcal ? metas.kcal - total.kcal : null;
  // Al anotar una comida las cifras suben contando y el anillo se llena; el anillo, en CSS.
  const kcalQueCuenta = useNumeroQueCuenta(total.kcal);
  const porcentajeQueCuenta = useNumeroQueCuenta((avance ?? 0) * 100);
  return (
    <section aria-label="Total del día" className="rounded-3xl bg-tinta text-white p-5 mb-3">
      <div className={grande ? "flex flex-col gap-4" : "flex items-center gap-5"}>
        <div className={`relative shrink-0 ${grande ? "w-44 h-44" : "w-32 h-32"}`}>
          <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90" role="img" aria-label={avance === null ? "Calorías de hoy" : `${Math.round(avance * 100)}% de la meta de calorías`}>
            <circle cx="66" cy="66" r={RADIO} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="10" />
            {avance !== null && (
              <circle
                cx="66"
                cy="66"
                r={RADIO}
                fill="none"
                stroke="white"
                strokeWidth="10"
                strokeLinecap="round"
                style={{ strokeDasharray: `${avance * CIRCUNFERENCIA} ${CIRCUNFERENCIA}` }}
                className="transition-[stroke-dasharray] duration-700 ease-out motion-reduce:transition-none"
                data-testid="anillo"
              />
            )}
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            {avance === null ? (
              <>
                <b className="numero text-2xl leading-none">{formatearKcal(kcalQueCuenta)}</b>
                <span className="text-[11px] text-white/60">kcal hoy</span>
              </>
            ) : (
              <>
                <b className={`numero leading-none ${grande ? "text-4xl" : "text-3xl"}`}>{Math.round(porcentajeQueCuenta)}%</b>
                <span className="text-[11px] text-white/60">de la meta</span>
              </>
            )}
          </div>
        </div>
        <dl className={`grid min-w-0 ${grande ? "grid-cols-3 gap-3" : "gap-2.5"}`}>
          <div>
            <dt className="text-[11px] tracking-wider text-white/60 uppercase">Consumido</dt>
            <dd className="numero text-xl font-bold">
              {formatearKcal(kcalQueCuenta)} <span className="text-xs font-medium text-white/60">kcal</span>
            </dd>
          </div>
          {metas.kcal ? (
            <>
              <div>
                <dt className="text-[11px] tracking-wider text-white/60 uppercase">Meta diaria</dt>
                <dd className="numero text-xl font-bold">
                  {formatearKcal(metas.kcal)} <span className="text-xs font-medium text-white/60">kcal</span>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] tracking-wider text-white/60 uppercase">{faltante !== null && faltante < 0 ? "Por encima" : "Disponible"}</dt>
                <dd className="numero text-xl font-bold">
                  {formatearKcal(Math.abs(faltante ?? 0))} <span className="text-xs font-medium text-white/60">kcal</span>
                </dd>
              </div>
            </>
          ) : (
            <button type="button" onClick={onPonerMeta} className="col-span-2 text-left text-sm font-bold underline underline-offset-2 py-1.5 min-h-11">
              Poner una meta diaria
            </button>
          )}
        </dl>
      </div>

      <dl className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-white/15">
        <Macro nombre="Prot." valor={total.proteinas} meta={metas.proteinas} grande={grande} />
        <Macro nombre="Hidr." valor={total.hidratos} meta={metas.hidratos} grande={grande} />
        <Macro nombre="Gras." valor={total.grasas} meta={metas.grasas} grande={grande} />
      </dl>

      {frase && <p className="mt-4 pt-4 border-t border-white/15 text-sm font-semibold">{frase}</p>}
    </section>
  );
}
