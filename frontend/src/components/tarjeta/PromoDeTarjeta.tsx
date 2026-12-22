import { useZona } from "../../contexto/zona";
import type { PromoBancaria } from "../../types";
import { formatearPesos } from "../../utils/formato";
import { nombreCadena } from "../../utils/nombres";
import { nombreDia } from "../../utils/promosBancarias";
import { useTarjetas } from "../../utils/tarjetas";
import { promoDeLaTarjeta } from "../../utils/tarjetaDePromo";

/*
  La promo del super de la tarjeta del frente (openspec
  gastos-y-tarjetas-con-estilo-nuevo): de las que ya trae la app, sin pedidos
  nuevos. Sin promo no ocupa lugar; sin banco cargado ofrece decirlo.
*/
const PERIODO = { compra: "por compra", dia: "por día", semana: "por semana", mes: "por mes" };

export default function PromoDeTarjeta({
  promos,
  entidad,
  hoy,
  onElegirBanco,
}: {
  promos: PromoBancaria[];
  entidad: string | undefined;
  hoy: string;
  onElegirBanco?: () => void;
}) {
  const { zona } = useZona();
  const misTarjetas = useTarjetas();
  if (!entidad) {
    return onElegirBanco ? (
      <button type="button" onClick={onElegirBanco} className="mt-3 min-h-11 w-full text-sm font-bold underline underline-offset-2">
        Decí de qué banco es para ver su promo del súper
      </button>
    ) : null;
  }
  const hallada = zona && promoDeLaTarjeta(promos, entidad, zona.cadenas, misTarjetas, hoy);
  if (!hallada) return null;
  const { promo, enDias, dia, cadenas } = hallada;
  const nombres = cadenas.map(nombreCadena);
  return (
    <div data-promo className="mt-4 flex items-center gap-3 rounded-[14px] bg-lima px-4 py-3 text-sobre-lima">
      <span className="cifra text-[46px]">{promo.porcentaje}%</span>
      <p className="min-w-0 font-extrabold leading-tight">
        en {nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres[0]} con {entidad}
        <span className="mt-0.5 block text-sm font-semibold">
          {enDias === 0 ? `Hoy, ${nombreDia(dia)}.` : `El ${nombreDia(dia)}.`}
          {promo.tope ? ` Tope ${formatearPesos(promo.tope)} ${PERIODO[promo.tope_periodo ?? "compra"]}.` : " Sin tope."}
          {promo.segmento && ` Solo ${promo.segmento}.`}
          {promo.rubros && promo.rubros.length > 0 && " Solo algunos rubros."}
        </span>
      </p>
    </div>
  );
}
