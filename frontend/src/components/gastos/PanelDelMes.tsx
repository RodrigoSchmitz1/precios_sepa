import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { formatearPesos, mesEnPalabras, porcentajeEntero } from "../../utils/formato";
import type { Avance } from "../../utils/presupuesto";
import CifraGrande from "../CifraGrande";
import Icono from "../Icono";
import CifraAnimada from "../paneles/CifraAnimada";

/*
  Lo de arriba de Mis gastos (openspec gastos-y-tarjetas-con-estilo-nuevo): el
  mes, el total como cifra de cartel, la variacion y los indicadores. Un
  indicador sin dato no ocupa lugar.
*/
export default function PanelDelMes({
  mes,
  hoy,
  meses,
  onMes,
  onAnotar,
  total,
  variacion,
  mesAnterior,
  ahorro,
  reintegros,
  onReintegros,
  avance,
  avanceEnIndicador,
}: {
  /** "AAAA-MM". */
  mes: string;
  hoy: string;
  /** Los meses con gastos, del mas nuevo al mas viejo. */
  meses: string[];
  onMes: (mes: string) => void;
  /** Sin onAnotar no se ofrece: en "Solo mios". */
  onAnotar?: () => void;
  total: number;
  variacion: number | null;
  mesAnterior: number | null;
  ahorro: number;
  /** null: no hay reintegros este mes. */
  reintegros: { pendiente: number; vencido: boolean } | null;
  onReintegros: () => void;
  avance: Avance | null;
  /** true cuando la pila no tiene una lamina de super donde mostrarlo. */
  avanceEnIndicador: boolean;
}) {
  const aca = meses.indexOf(mes);
  const viejo = meses[aca + 1];
  const nuevo = aca > 0 ? meses[aca - 1] : undefined;
  const nombre = `${mesEnPalabras(`${mes}-01`)}${mes.slice(0, 4) !== hoy.slice(0, 4) ? ` ${mes.slice(0, 4)}` : ""}`;
  const paso = (destino: string | undefined, etiqueta: string, icono: typeof ChevronLeft) => (
    <button type="button" aria-label={etiqueta} disabled={!destino} onClick={() => destino && onMes(destino)} className="grid size-11 place-items-center disabled:opacity-25">
      <Icono de={icono} />
    </button>
  );

  return (
    <section aria-label="Resumen del mes">
      <div className="flex items-center justify-between gap-2">
        <div className="-ml-3 flex min-w-0 items-center text-[17px] font-bold text-tinta">
          {paso(viejo, "Mes anterior", ChevronLeft)}
          <span aria-live="polite" className="min-w-[5.5rem] text-center capitalize">
            {nombre}
          </span>
          {paso(nuevo, "Mes siguiente", ChevronRight)}
        </div>
        {onAnotar && (
          <button type="button" onClick={onAnotar} className="fondo-marca inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl pl-3 pr-4 font-extrabold text-white transition-[scale] active:scale-[0.97]">
            <Icono de={Plus} /> Anotar
          </button>
        )}
      </div>

      <div data-total className="mt-2 text-tinta">
        <span className="sr-only">En {nombre} gastaste </span>
        <CifraGrande texto={formatearPesos(total)} maximo={104}>
          <CifraAnimada valor={total} clave="gastos.total" />
        </CifraGrande>
      </div>
      {variacion != null && (
        <p className="mt-2 font-semibold text-tinta-media">
          {Math.abs(variacion) < 0.005
            ? "Lo mismo que el mes anterior"
            : `${porcentajeEntero(Math.abs(variacion))} ${variacion > 0 ? "más" : "menos"} que el mes anterior (${formatearPesos(mesAnterior!)})`}
        </p>
      )}
      <Link to="/mes" className="inline-flex min-h-11 items-center text-sm font-bold text-marca underline underline-offset-2">
        Ver tu mes
      </Link>

      {/* El aviso de presupuesto se lee sin abrir ninguna lamina. */}
      {avance && avance.estado !== "bien" && (
        <p role="status" className="mb-2 rounded-2xl bg-aviso-tenue p-3 text-sm font-bold text-tinta">
          {avance.estado === "pasado" ? `Te pasaste del presupuesto por ${formatearPesos(-avance.queda)}.` : `Cerca de tu presupuesto: te quedan ${formatearPesos(avance.queda)}.`}
        </p>
      )}

      <ul aria-label="Indicadores del mes" className="mt-1 flex flex-wrap gap-2.5 empty:hidden">
        {ahorro > 0 && (
          <li className="min-w-0 flex-1 basis-[40%] rounded-[14px] bg-lima px-3.5 py-2.5 text-sobre-lima">
            <p data-etiqueta className="text-sm font-semibold">Ahorraste</p>
            <p className="cifra mt-1 text-[31px]">{formatearPesos(ahorro)}</p>
          </li>
        )}
        {reintegros && (
          <li className="min-w-0 flex-1 basis-[40%]">
            <button type="button" onClick={onReintegros} className="h-full w-full rounded-[14px] bg-papel-hundido px-3.5 py-2.5 text-left text-tinta">
              <span data-etiqueta className="block text-sm font-semibold leading-tight">
                Te tienen que devolver
              </span>
              <span className="cifra mt-1 block text-[31px]">{formatearPesos(reintegros.pendiente)}</span>
              {reintegros.vencido && <span className="mt-0.5 block text-sm font-bold text-alerta">¿Te llegaron?</span>}
            </button>
          </li>
        )}
        {avance && avanceEnIndicador && (
          <li className="min-w-0 flex-1 basis-[40%] rounded-[14px] bg-papel-hundido px-3.5 py-2.5 text-tinta">
            <p data-etiqueta className="text-sm font-semibold leading-tight">De tu presupuesto</p>
            <p className="cifra mt-1 text-[31px]">{porcentajeEntero(Math.min(avance.fraccion, 9.99))}</p>
          </li>
        )}
      </ul>
    </section>
  );
}
