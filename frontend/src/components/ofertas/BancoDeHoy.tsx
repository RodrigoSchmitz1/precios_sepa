import { useMemo } from "react";
import { ChevronRight, CreditCard } from "lucide-react";
import Icono from "../Icono";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { hoyEnArgentina } from "../../utils/gastos";
import { bancoDeHoy, promoDelBanco } from "../../utils/ofertas";
import { nombreCadena } from "../../utils/nombres";
import { conCadenasDePantalla } from "../../utils/promosBancarias";
import { useTarjetas } from "../../utils/tarjetas";

/* Con que pagar hoy en un super, en Inicio y en Ofertas (openspec ofertas-en-una-pantalla); sin promo no se muestra. */
/** `omitir`: una promo que ya se esta diciendo al lado (openspec aviso-de-promo-bancaria). */
export default function BancoDeHoy({ cadena, alTocar, omitir }: { cadena: string; alTocar: () => void; omitir?: string }) {
  const estado = usePromosBancarias();
  const tarjetas = useTarjetas();
  const promo = useMemo(() => {
    if (!estado || estado === "error") return null;
    const promos = conCadenasDePantalla(estado.promos);
    const argumentos = [promos, hoyEnArgentina(), nombreCadena(cadena), tarjetas] as const;
    if (omitir && promoDelBanco(...argumentos)?.id === omitir) return null;
    return bancoDeHoy(...argumentos);
  }, [estado, cadena, tarjetas, omitir]);
  if (!promo) return null;
  return (
    <button type="button" onClick={alTocar} className="mx-5 mt-2.5 flex min-h-11 w-[calc(100%-2.5rem)] items-center gap-2.5 text-left text-sm font-semibold text-tinta-media">
      <Icono de={CreditCard} />
      <span className="min-w-0 flex-1 leading-snug">
        <b className="text-base font-extrabold text-tinta">{promo.principal}</b>
        {promo.resto}
        {promo.detalle && <span className="block text-[13px]">{promo.detalle}</span>}
      </span>
      <Icono de={ChevronRight} />
    </button>
  );
}
