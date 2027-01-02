import { Bath, Carrot, CupSoda, Package, PawPrint, Refrigerator, SprayCan, Wheat, type LucideIcon } from "lucide-react";
import { gondolaDe, type Gondola } from "./gondolas";

/* El dibujo de cada gondola, para cuando un producto no tiene foto (openspec fotos-sin-fallas). */
const ICONOS: Record<Gondola, LucideIcon> = {
  "Almacén": Wheat,
  Bebidas: CupSoda,
  Limpieza: SprayCan,
  "Cuidado personal": Bath,
  "Hogar y mascotas": PawPrint,
  "Frutas y verduras": Carrot,
  Heladera: Refrigerator,
  Otros: Package,
};

/** El de la gondola de la categoria; sin categoria conocida, un paquete. */
export const iconoDeGondola = (categoria: string | null | undefined): LucideIcon => ICONOS[gondolaDe(categoria)];
