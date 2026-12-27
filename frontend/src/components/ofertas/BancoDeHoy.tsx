import { useMemo } from "react";
import { CreditCard } from "lucide-react";
import Icono from "../Icono";
import { usePromosBancarias } from "../../contexto/usePromosBancarias";
import { hoyEnArgentina } from "../../utils/gastos";
import { bancoDeHoy } from "../../utils/ofertas";
import { conCadenasDePantalla } from "../../utils/promosBancarias";
import { useTarjetas } from "../../utils/tarjetas";

/* El banco de hoy en una linea (openspec ofertas-en-una-pantalla); sin promo no se muestra. */
export default function BancoDeHoy({ cadena, alTocar }: { cadena: string; alTocar: () => void }) {
  const estado = usePromosBancarias();
  const tarjetas = useTarjetas();
  const promo = useMemo(
    () => (estado && estado !== "error" ? bancoDeHoy(conCadenasDePantalla(estado.promos), hoyEnArgentina(), cadena, tarjetas) : null),
    [estado, cadena, tarjetas],
  );
  if (!promo) return null;
  return (
    <button type="button" onClick={alTocar} className="mx-5 mt-2.5 flex min-h-11 items-center gap-2.5 text-left text-sm font-semibold text-tinta-media">
      <Icono de={CreditCard} />
      <span>
        <b className="font-extrabold text-tinta">{promo.principal}</b>
        {promo.resto}
      </span>
    </button>
  );
}
