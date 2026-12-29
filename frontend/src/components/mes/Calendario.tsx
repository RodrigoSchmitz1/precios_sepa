import { PenLine, Wallet } from "lucide-react";
import Icono from "../Icono";
import { useAlVerse } from "../../contexto/useAlVerse";
import { ahorroDelTicket } from "../../utils/ahorroDelMes";
import { formatearPesos, mesEnPalabras } from "../../utils/formato";
import { diaDeLaSemana, nombreDia } from "../../utils/promosBancarias";
import type { DiaDelMes, Evento, MesCompleto } from "../../utils/tuMes";
import Renglon from "./Renglon";
import { ICONO_DE_EVENTO } from "./iconos";

/*
  Un solo calendario (openspec tu-mes-con-calendario): una barra por dia segun lo
  gastado en el super y, en los proximos 7 dias, un icono de lo que viene. Tocar
  un dia muestra su detalle debajo, en lugar de "Lo que viene".
*/
const conMayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nombreDeLaFecha = (d: DiaDelMes) => `${nombreDia(diaDeLaSemana(d.fecha))} ${d.dia}`;
/** Una barra chica se tiene que ver igual. */
const MINIMO_DE_BARRA = 0.28;

/** "viernes 18, Coto, $ 54.100": lo que se lee al llegar a un dia. */
function etiqueta(d: DiaDelMes, eventos: Evento[]): string {
  return [
    `${nombreDeLaFecha(d)}${d.hoy ? ", hoy" : ""}`,
    ...(d.compras.length > 0 ? [[...new Set(d.compras.map((g) => g.cadena))].join(" y "), formatearPesos(d.monto)] : []),
    ...eventos.map((e) => e.texto),
  ].join(", ");
}

export default function Calendario({ mes, hoy, datos, eventos, elegido, onElegir }: {
  /** "AAAA-MM". */
  mes: string;
  hoy: string;
  datos: MesCompleto;
  /** Lo que viene, por fecha (los proximos 7 dias). */
  eventos: Map<string, Evento[]>;
  elegido: string | null;
  onElegir: (fecha: string | null) => void;
}) {
  const { ref, visible } = useAlVerse("mes.calendario");
  const mayor = Math.max(1, ...datos.dias.map((d) => d.monto));
  let orden = 0;
  return (
    <div
      ref={ref}
      role="group"
      aria-label={`Calendario de ${mesEnPalabras(`${mes}-01`)}`}
      className={`cal px-4 pt-3 max-[374px]:px-3 ${visible ? "" : "quieto"}`}
    >
      {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
        <span key={i} aria-hidden="true" className="pb-0.5 text-center text-[13px] font-bold text-tinta-media">
          {d}
        </span>
      ))}
      {Array.from({ length: datos.huecos }, (_, i) => (
        <span key={`h${i}`} />
      ))}
      {datos.dias.map((d) => {
        const delDia = d.fecha >= hoy ? (eventos.get(d.fecha) ?? []) : [];
        const iconos = [...new Set(delDia.map((e) => ICONO_DE_EVENTO[e.tipo]))].slice(0, 2);
        const compra = d.compras.length > 0;
        return (
          <button
            key={d.dia}
            type="button"
            data-fecha={d.fecha}
            data-compra={compra}
            aria-pressed={elegido === d.fecha}
            aria-current={d.hoy ? "date" : undefined}
            aria-label={etiqueta(d, delDia)}
            onClick={() => onElegir(elegido === d.fecha ? null : d.fecha)}
            className={`cal-dia numero ${compra ? "" : iconos.length > 0 ? "viene" : "vacio"} ${d.hoy ? "hoy" : ""}`}
          >
            {d.dia}
            {compra ? (
              <i
                className="cal-barra"
                style={{ "--alto": (MINIMO_DE_BARRA + (1 - MINIMO_DE_BARRA) * (d.monto / mayor)).toFixed(2), "--n": orden++ } as React.CSSProperties}
              />
            ) : (
              iconos.length > 0 && (
                <span className="cal-marcas">
                  {iconos.map((dibujo, i) => (
                    <Icono key={i} de={dibujo} tam={iconos.length > 1 ? 16 : 19} />
                  ))}
                </span>
              )
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Las compras del super de un dia, con su ahorro, y lo que cae ese dia. */
export function DetalleDelDia({ dia, hoy, eventos, onVolver }: { dia: DiaDelMes; hoy: string; eventos: Evento[]; onVolver: () => void }) {
  const sinCompras = dia.compras.length === 0;
  const pasado = dia.fecha <= hoy;
  return (
    <>
      <header className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-[21px] font-extrabold tracking-[-0.025em]">{dia.hoy ? "Hoy" : conMayuscula(nombreDeLaFecha(dia))}</h2>
        <button type="button" onClick={onVolver} className="min-h-11 text-[15px] font-extrabold text-marca">
          Lo que viene
        </button>
      </header>
      <ul>
        {dia.compras.map((g) => {
          const ahorro = ahorroDelTicket(g).total;
          return (
            <li key={g.id}>
              <Renglon
                a="/gastos"
                izquierda={<Icono de={Wallet} />}
                titulo={g.cadena}
                detalle={ahorro > 0 ? <span className="text-ahorro">Ahorraste {formatearPesos(ahorro)}</span> : "Compra del súper"}
                monto={formatearPesos(g.total)}
              />
            </li>
          );
        })}
        {eventos.map((e, i) => {
          const Dibujo = ICONO_DE_EVENTO[e.tipo];
          return (
            <li key={i}>
              <Renglon a={e.destino} izquierda={<Icono de={Dibujo} />} titulo={e.texto} detalle={e.detalle} monto={e.monto} gano={e.gano} />
            </li>
          );
        })}
        {sinCompras && pasado && (
          <li>
            <Renglon a={`/gastos?fecha=${dia.fecha}`} izquierda={<Icono de={PenLine} />} titulo="¿Compraste algo ese día?" detalle="Anotalo o sacale foto al ticket" />
          </li>
        )}
      </ul>
      {sinCompras && !pasado && eventos.length === 0 && <p className="border-t border-linea py-4 font-bold text-tinta-media">Nada anotado</p>}
    </>
  );
}

