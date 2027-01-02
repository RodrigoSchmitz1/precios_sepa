/* Las frases del aviso (openspec aviso-de-promo-bancaria). */
import type { PromoElegida } from "../../utils/avisoDePromo";
import { nombreCadena } from "../../utils/nombres";
import { diaDeLaSemana, nombreDia } from "../../utils/promosBancarias";

export const porcentaje = (n: number) => String(n).replace(".", ",");

export const diaDe = (fecha: string) => nombreDia(diaDeLaSemana(fecha));

export const enSuperCon = (e: PromoElegida) => `En ${nombreCadena(e.cadena)} con ${e.promo.entidad}`;

export const comoSeCobra = (tipo: "descuento" | "reintegro") => (tipo === "reintegro" ? "Reintegro" : "Descuento en caja");
