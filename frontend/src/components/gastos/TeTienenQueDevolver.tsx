import type { Gasto, PromoBancaria } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { fechaCorta } from "../../utils/promosBancarias";
import { reintegrosDelMes } from "../../utils/reintegros";

/*
  "Te tienen que devolver" (openspec tope-restante-y-reintegro-esperado): los
  reintegros bancarios de los gastos del mes, con para cuando se esperan. El
  usuario marca si llegaron; lo que paso el plazo sin marcar se señala para
  reclamar, con la pagina de la promo. Los descuentos en caja no van: ya se
  cobraron.
*/
export default function TeTienenQueDevolver({
  gastos,
  hoy,
  promos,
  onMarcar,
  enHoja = false,
}: {
  gastos: Gasto[];
  hoy: string;
  /** Las promos vigentes, para el enlace a la fuente. */
  promos: PromoBancaria[];
  onMarcar?: (gasto: Gasto, recibido: "si" | "no" | undefined) => void;
  /** En la hoja el titulo ya esta arriba. */
  enHoja?: boolean;
}) {
  const { filas, pendiente } = reintegrosDelMes(gastos, hoy);
  if (filas.length === 0) return null;
  return (
    <section className={enHoja ? "" : "tarjeta p-5 sm:p-6 mb-4"} aria-label="Te tienen que devolver">
      {!enHoja && <h2 className="text-base font-bold text-tinta mb-1">Te tienen que devolver</h2>}
      <p className="text-3xl font-extrabold text-ahorro numero tracking-tight">{formatearPesos(pendiente)}</p>
      <ul className="mt-3 divide-y divide-linea">
        {filas.map(({ gasto, estado }) => {
          const pago = gasto.pago!;
          const fuente = pago.promo_id ? promos.find((p) => p.id === pago.promo_id)?.fuente : undefined;
          return (
            <li key={gasto.id} className="py-2.5 flex flex-col gap-1">
              <p className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">
                  <strong className="text-tinta">{gasto.cadena}</strong>
                  <span className="text-tinta-suave"> · {fechaCorta(gasto.fecha)} · {pago.entidad}</span>
                </span>
                <span className={`font-bold numero shrink-0 ${estado === "recibido" ? "text-tinta-suave line-through" : "text-tinta"}`}>
                  {formatearPesos(pago.ahorro)}
                </span>
              </p>
              <p className="text-xs text-tinta-media">
                {estado === "recibido" && "Ya te llegó."}
                {estado === "no-llego" && (
                  <>
                    Marcaste que no llegó: reclamalo en tu banco o billetera
                    {fuente && (
                      <>
                        {" "}
                        (
                        <a href={fuente} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                          bases de la promo
                        </a>
                        )
                      </>
                    )}
                    .
                  </>
                )}
                {estado === "vencido" && pago.acredita_hasta && (
                  <span className="font-semibold text-alerta">
                    Debería haber llegado el {fechaCorta(pago.acredita_hasta)}: ¿te llegó? Si no, reclamalo
                    {fuente && (
                      <>
                        {" "}
                        (
                        <a href={fuente} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                          bases de la promo
                        </a>
                        )
                      </>
                    )}
                    .
                  </span>
                )}
                {estado === "pendiente" &&
                  (pago.acredita_desde && pago.acredita_hasta
                    ? `Llega entre el ${fechaCorta(pago.acredita_desde)} y el ${fechaCorta(pago.acredita_hasta)}.`
                    : "Todavía no sabemos el plazo de esta promo.")}
              </p>
              {onMarcar && (
                <p className="flex flex-wrap gap-2">
                  {estado !== "recibido" && (
                    <button type="button" onClick={() => onMarcar(gasto, "si")} className="text-sm font-semibold text-marca min-h-11 px-1">
                      Ya me llegó
                    </button>
                  )}
                  {estado !== "no-llego" && estado !== "recibido" && (
                    <button type="button" onClick={() => onMarcar(gasto, "no")} className="text-sm font-semibold text-marca min-h-11 px-1">
                      No me llegó
                    </button>
                  )}
                  {(estado === "recibido" || estado === "no-llego") && (
                    <button type="button" onClick={() => onMarcar(gasto, undefined)} className="text-sm font-semibold text-marca min-h-11 px-1">
                      Deshacer
                    </button>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
