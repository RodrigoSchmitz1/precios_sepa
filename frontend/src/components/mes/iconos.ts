import { CirclePercent, CreditCard, Repeat, Undo2, type LucideIcon } from "lucide-react";
import type { Evento } from "../../utils/tuMes";

export const ICONO_DE_EVENTO: Record<Evento["tipo"], LucideIcon> = {
  promo: CirclePercent,
  cierre: CreditCard,
  vencimiento: CreditCard,
  reintegro: Undo2,
  fijo: Repeat,
};
