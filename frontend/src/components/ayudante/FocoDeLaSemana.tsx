import { useState } from "react";
import { formatearNumero } from "../../utils/formato";
import { formatearValor } from "../../utils/nutricion";
import { type Habito } from "../../utils/ayudante/almacen";
import { HABITOS, cumplimiento, definicion, focoDeLaSemana, repasoDeSemana } from "../../utils/ayudante/foco";
import CaraDelAyudante from "./CaraDelAyudante";
import { useCtx, useEstadoAyudante } from "./useAyudante";

/*
  Foco de la semana (openspec ayudante-fitness): el repaso de la semana anterior y
  un solo habito para esta. En Hoy aparece solo mientras falta decidirlo (la
  primera vez que se abre Fitness en la semana); en Progreso se ve siempre, con
  los dias que se cumplio.
*/

export default function FocoDeLaSemana({ compacto = false }: { compacto?: boolean }) {
  const ctx = useCtx();
  const [estado, cambiar] = useEstadoAyudante();
  const [eligiendo, setEligiendo] = useState(false);
  if (!ctx) return null;
  const foco = focoDeLaSemana(ctx, estado.foco);
  if (compacto && foco.decidido) return null;
  const repaso = repasoDeSemana(ctx);
  const decidir = (habito: Habito | null) => {
    cambiar((e) => ({ ...e, foco: { semana: foco.semana, habito } }));
    setEligiendo(false);
  };
  const texto = (h: Habito) => definicion(h).texto(ctx);
  const cumple = foco.habito ? cumplimiento(ctx, foco.habito) : null;
  return (
    <section aria-label="Foco de la semana" className="tarjeta p-4 mb-3">
      <div className="flex items-start gap-3">
        <CaraDelAyudante estado={estado} humor={foco.decidido && foco.habito ? "festejando" : "pensando"} tamano={72} />
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold tracking-wider text-tinta-suave uppercase">Foco de la semana</p>
          {!foco.decidido && (
            <p className="text-sm text-tinta-media mt-0.5" data-testid="repaso">
              La semana pasada: {repaso.anotados} {repaso.anotados === 1 ? "día anotado" : "días anotados"}
              {repaso.proteinaPromedio !== null ? `, proteína ${formatearValor(Math.round(repaso.proteinaPromedio))} g${repaso.metaDeProteina ? ` de ${formatearValor(repaso.metaDeProteina)} g` : ""} por día` : ""}
              {repaso.cambioDePeso !== null ? `, peso ${repaso.cambioDePeso > 0 ? "+" : ""}${formatearNumero(repaso.cambioDePeso)} kg` : ""}.
            </p>
          )}
          {foco.habito ? (
            <p className="text-base font-bold text-tinta mt-1">
              {foco.decidido ? "Tu foco" : "Esta semana"}: {texto(foco.habito)}
            </p>
          ) : (
            <p className="text-base font-bold text-tinta mt-1">Esta semana, sin foco. Está bien.</p>
          )}
          {foco.decidido && cumple && (
            <p className="numero text-sm text-tinta mt-0.5" data-testid="cumplimiento">
              {cumple.cumplidos} de {cumple.de} días
            </p>
          )}
        </div>
      </div>
      {!foco.decidido && foco.habito && (
        <div className="flex flex-wrap gap-2 mt-3">
          <button type="button" onClick={() => decidir(foco.habito)} className="min-h-11 px-4 rounded-xl bg-tinta text-white text-sm font-bold">
            Me sumo
          </button>
          <button type="button" onClick={() => setEligiendo(!eligiendo)} aria-expanded={eligiendo} className="min-h-11 px-3 rounded-xl border border-linea-fuerte text-sm font-semibold text-tinta">
            Otro foco
          </button>
          <button type="button" onClick={() => decidir(null)} className="min-h-11 px-3 text-sm font-semibold text-tinta-media underline underline-offset-2">
            Sin foco
          </button>
        </div>
      )}
      {foco.decidido && !eligiendo && (
        <button type="button" onClick={() => setEligiendo(true)} className="mt-2 text-sm font-bold text-marca underline underline-offset-2 py-1.5">
          Cambiar el foco
        </button>
      )}
      {eligiendo && (
        <ul className="flex flex-col gap-2 mt-3" aria-label="Elegí otro foco">
          {HABITOS.map((h) => (
            <li key={h.id}>
              <button type="button" onClick={() => decidir(h.id)} className="w-full text-left min-h-11 px-3 rounded-xl border border-linea-fuerte text-sm text-tinta">
                {h.texto(ctx)}
              </button>
            </li>
          ))}
          <li>
            <button type="button" onClick={() => decidir(null)} className="w-full text-left min-h-11 px-3 rounded-xl border border-linea-fuerte text-sm text-tinta-media">
              Sin foco esta semana
            </button>
          </li>
        </ul>
      )}
    </section>
  );
}
