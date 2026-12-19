import { useEffect } from "react";
import { Link } from "react-router";
import type { Dias } from "../../utils/comidasGuardadas";
import type { Metas } from "../../utils/comidas";
import { conApodo, marcarVisto, silenciar } from "../../utils/ayudante/almacen";
import { elegirConsejo, type PreguntaId } from "../../utils/ayudante/consejos";
import CaraDelAyudante from "./CaraDelAyudante";
import FocoDeLaSemana from "./FocoDeLaSemana";
import OpcionesParaAnotar from "./OpcionesParaAnotar";
import { useCtx, useEstadoAyudante } from "./useAyudante";

/*
  El globo de Hoy (openspec ayudante-fitness): un solo consejo por vez, el de mayor
  prioridad, con su dato y su accion. "No me interesa" lo silencia. Sin mascota
  se ve igual, en una tarjeta sin dibujo.
*/

export default function GloboDeHoy({ dias, metas, onPreguntar }: { dias: Dias; metas: Metas; onPreguntar: (pregunta: PreguntaId) => void }) {
  const ctx = useCtx({ dias, metas });
  const [estado, cambiar] = useEstadoAyudante();
  const consejo = ctx ? elegirConsejo(ctx, estado) : null;
  const id = consejo?.id;
  const hoy = ctx?.hoy;
  useEffect(() => {
    if (id && hoy) cambiar((e) => marcarVisto(e, id, hoy));
  }, [id, hoy, cambiar]);

  if (!ctx) return null;
  return (
    <>
      {consejo && (
        <section aria-label="Consejo del ayudante" className="tarjeta p-4 mb-3">
          <div className="flex items-start gap-3">
            <CaraDelAyudante estado={estado} humor={consejo.humor} tamano={96} />
            <div className="min-w-0 flex-1">
              <p className="text-base font-bold text-tinta leading-snug">{conApodo(estado, consejo.texto)}</p>
              <p className="text-xs text-tinta-suave mt-1 numero">{consejo.dato}</p>
            </div>
          </div>
          {consejo.opciones && consejo.opciones.length > 0 && <OpcionesParaAnotar opciones={consejo.opciones} momento="cena" />}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2">
            {consejo.acciones?.map((a) =>
              a.tipo === "alimentos" ? (
                <Link key={a.texto} to="/fitness/alimentos" className="text-sm font-bold text-marca underline underline-offset-2 py-1.5">
                  {a.texto}
                </Link>
              ) : (
                <button key={a.texto} type="button" onClick={() => onPreguntar(a.pregunta)} className="text-sm font-bold text-marca underline underline-offset-2 py-1.5">
                  {a.texto}
                </button>
              ),
            )}
            <button type="button" onClick={() => cambiar((e) => silenciar(e, consejo.id))} className="text-sm text-tinta-media underline underline-offset-2 py-1.5 ml-auto">
              No me interesa
            </button>
          </div>
        </section>
      )}
      <FocoDeLaSemana compacto />
    </>
  );
}
