import { useState } from "react";
import { Plus } from "lucide-react";
import type { Especial } from "../../utils/especial";
import { tonoDe } from "../../utils/especialEnPantalla";
import { useSinBarra } from "../../utils/pantallaSola";
import Hoja from "../Hoja";
import Icono from "../Icono";
import { Arriba, Inicial } from "./comunes";
import SumarPersona from "./SumarPersona";

const TOPE = 30;

/* La primera vez en un telefono: quien sos (openspec gasto-especial). */
export default function QuienSos({
  especial,
  onElegir,
  onSumarme,
  onVolver,
}: {
  especial: Especial;
  onElegir: (id: string) => void;
  onSumarme: (nombre: string, aLosAnteriores?: boolean) => Promise<string | null>;
  /** Solo al cambiar quien soy: dejar todo como estaba. */
  onVolver?: () => void;
}) {
  const [otro, setOtro] = useState(false);
  useSinBarra();
  return (
    <section className="cielo mx-auto flex min-h-dvh max-w-xl flex-col sm:min-h-0 sm:rounded-[26px]">
      {onVolver ? (
        <div className="px-4 pt-2">
          <button type="button" onClick={onVolver} className="min-h-11 px-1 font-bold">
            Volver
          </button>
        </div>
      ) : (
        <Arriba />
      )}
      <div className="px-5 pb-6 pt-3">
        <h1 tabIndex={-1} className="text-balance text-[34px] font-extrabold leading-[1.05] tracking-[-0.045em]">
          {especial.nombre}. ¿Quién sos?
        </h1>
        <p className="mt-3 max-w-[32ch] font-semibold">Vas a ver los gastos y anotar los tuyos. No hace falta una cuenta.</p>
        <div className="mt-6 grid gap-2">
          {especial.participantes.map((p, i) => (
            <button key={p.id} type="button" onClick={() => onElegir(p.id)} className="flex min-h-16 items-center gap-3.5 rounded-[19px] bg-white pl-3 pr-3.5 text-left text-[19px] font-extrabold text-[#14122b]">
              <Inicial nombre={p.nombre} tono={tonoDe(i)} />
              <span className="min-w-0 truncate">{p.nombre}</span>
            </button>
          ))}
          {especial.participantes.length < TOPE && (
            <button type="button" onClick={() => setOtro(true)} className="flex min-h-16 items-center gap-3.5 rounded-[19px] pl-3 pr-3.5 text-left text-[19px] font-extrabold shadow-[inset_0_0_0_2px_#14122b]">
              <span aria-hidden="true" className="grid size-[42px] shrink-0 place-items-center rounded-[13px] bg-[#14122b] text-white">
                <Icono de={Plus} />
              </span>
              No estoy en la lista
            </button>
          )}
        </div>
        <p className="mt-4 text-sm font-semibold">Quien tenga el link puede ver y anotar gastos.</p>
      </div>
      {otro && (
        <Hoja titulo="¿Cómo te llamás?" onCerrar={() => setOtro(false)}>
          <SumarPersona especial={especial} propio onSumar={onSumarme} />
        </Hoja>
      )}
    </section>
  );
}
