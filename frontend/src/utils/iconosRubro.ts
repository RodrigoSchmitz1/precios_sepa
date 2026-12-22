/*
  El icono de cada rubro en Mis gastos (openspec diseno-v2), en un solo lugar.
  Los rubros llegan con tilde desde la API (/gastos/estado).
*/
import {
  Baby, Bath, Beef, Bike, Bus, Carrot, Coffee, Croissant, CupSoda, Droplet, House, Milk, Package, PartyPopper, PawPrint, PencilLine, Pill,
  ShoppingCart, Soup, SprayCan, Tag, Wrench, Zap, type LucideIcon,
} from "lucide-react";
import { leerRubros } from "./rubrosNoSuper";

const ICONOS: Record<string, LucideIcon> = {
  "Almacén": Package,
  "Lácteos": Milk,
  Bebidas: CupSoda,
  Carnes: Beef,
  "Verdulería y frutas": Carrot,
  Limpieza: SprayCan,
  Higiene: Bath,
  Mascotas: PawPrint,
  "Infusiones y azúcares": Coffee,
  "Aceites y grasas": Droplet,
  Condimentos: Soup,
  "Panadería": Croissant,
  "Bebés": Baby,
  "No alimentario": House,
  Otros: ShoppingCart,
  "Sin detalle": PencilLine,
};

/** Los rubros que no son del súper, por su clave: el nombre lo puede cambiar la persona. */
const POR_CLAVE: Record<string, LucideIcon> = {
  alquiler: House, servicios: Zap, delivery: Bike, salidas: PartyPopper, transporte: Bus, salud: Pill, hogar: Wrench,
  mascotas: PawPrint, carniceria: Beef, verduleria: Carrot,
};

export function iconoDeRubro(rubro: string): LucideIcon {
  if (ICONOS[rubro]) return ICONOS[rubro];
  const clave = leerRubros().find((r) => r.nombre === rubro)?.clave;
  // Los rubros que creo la persona (y "Otros gastos") comparten uno: su emoji queda en "Tus rubros".
  return clave ? (POR_CLAVE[clave] ?? Tag) : ShoppingCart;
}
