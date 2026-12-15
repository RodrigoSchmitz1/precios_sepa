import { Link } from "react-router";
import { fraseDeDesperdicio, gramosConDesperdicio } from "../../utils/frescos";
import { filasDeTabla, formatearValor } from "../../utils/nutricion";
import type { Alimento } from "./datosDeAlimento";

/*
  La ficha de un alimento (openspec seccion-fitness): valores cada 100 g (con
  el cocido, si lo hay), porciones con sus gramos, el desperdicio, la fuente y
  "Anotar". Es la misma para cortes, frutas, verduras, platos y productos propios.
*/

type Props = { alimento: Alimento; onCerrar: () => void };

export default function FichaDeAlimento({ alimento: a, onCerrar }: Props) {
  const unidades = a.crudo.unidades ?? [];
  const primera = unidades[0];
  const conCascara = primera ? gramosConDesperdicio(primera.gramos, a.desperdicio) : null;
  const dondeAnotar = a.origen === "propio" ? `/fitness?propio=${encodeURIComponent(a.clave)}` : `/fitness?alimento=${encodeURIComponent(a.clave)}`;
  return (
    <section aria-label={`Ficha de ${a.nombre}`} className="rounded-3xl bg-tinta text-white p-5 mt-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wider text-white/60 uppercase">{a.grupo}</p>
          <h3 className="text-xl font-bold break-words">{a.nombre}</h3>
        </div>
        <div className="shrink-0 text-right">
          <p className="numero text-2xl font-bold leading-none">{formatearValor(a.crudo.kcal)}</p>
          <p className="text-[11px] text-white/60 mt-1">kcal cada 100 g{a.cocido ? " (crudo)" : ""}</p>
        </div>
      </div>

      <dl className="grid grid-cols-4 gap-2 my-4">
        {[
          ["Prot.", a.crudo.proteinas],
          ["Hidr.", a.crudo.hidratos],
          ["Gras.", a.crudo.grasas],
          ["Fibra", a.crudo.fibra],
        ].map(([nombre, valor]) =>
          valor === undefined ? null : (
            <div key={nombre as string} className="rounded-xl bg-white/10 py-2 text-center">
              <dd className="numero text-base font-bold">{formatearValor(valor as number)}</dd>
              <dt className="text-[10px] tracking-wider text-white/60 uppercase">{nombre as string}</dt>
            </div>
          ),
        )}
      </dl>

      {a.cocido && (
        <p className="numero text-sm text-white/80 py-2 border-t border-white/15">
          {a.cocido.como}: {formatearValor(a.cocido.kcal)} kcal · {formatearValor(a.cocido.proteinas)} g de proteína
        </p>
      )}
      {unidades.length > 0 && (
        <p className="numero text-sm text-white/80 py-2 border-t border-white/15">{unidades.map((u) => `${u.nombre} = ${u.gramos} g`).join(" · ")}</p>
      )}
      {a.desperdicio && (
        <p className="numero text-sm text-white/80 py-2 border-t border-white/15">
          {fraseDeDesperdicio(a.desperdicio)}.
          {primera && conCascara !== null && ` ${primera.nombre.replace(/^1\s+/, "Una ")} pesa unos ${conCascara} g con lo que se tira.`}
        </p>
      )}
      {a.origen === "propio" && (
        <ul className="text-sm text-white/80 py-2 border-t border-white/15 numero">
          {filasDeTabla(a.crudo).map((f) => (
            <li key={f.nombre}>
              {f.nombre}: {f.valor}
            </li>
          ))}
        </ul>
      )}
      {a.nota && <p className="text-sm text-white/70 py-2 border-t border-white/15">{a.nota}</p>}

      <div className="grid grid-cols-2 gap-2 mt-3">
        <Link to={dondeAnotar} className="grid place-items-center rounded-xl fondo-marca text-white text-sm font-bold min-h-11">
          Anotar
        </Link>
        <button type="button" onClick={onCerrar} className="rounded-xl border border-white/25 text-white text-sm font-bold min-h-11">
          Cerrar
        </button>
      </div>
      <p className="text-[11px] text-white/60 mt-3">Fuente: {a.fuente}. Valores de referencia: pueden variar según la pieza.</p>
    </section>
  );
}
