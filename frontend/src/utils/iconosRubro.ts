/*
  El icono de cada rubro en Mis gastos (openspec diseno-v2), en un solo lugar.
  Los rubros llegan con tilde desde la API (/gastos/estado).
*/
import { RUBROS_NO_SUPER } from "./rubrosNoSuper";

const ICONOS: Record<string, string> = {
  "Almacén": "🥫",
  "Lácteos": "🥛",
  Bebidas: "🥤",
  Carnes: "🥩",
  "Verdulería y frutas": "🥬",
  Limpieza: "🧽",
  Higiene: "🧴",
  Mascotas: "🐾",
  "Infusiones y azúcares": "🧉",
  "Aceites y grasas": "🫒",
  Condimentos: "🧂",
  "Panadería": "🥖",
  "Bebés": "🍼",
  "No alimentario": "🏠",
  Otros: "🛒",
  "Sin detalle": "✍️",
  // Los gastos que no son del súper (gastos-compartidos) llegan con su nombre de pantalla.
  ...Object.fromEntries(RUBROS_NO_SUPER.map((r) => [r.nombre, r.icono])),
};

export function iconoDeRubro(rubro: string): string {
  return ICONOS[rubro] ?? "🛒";
}
