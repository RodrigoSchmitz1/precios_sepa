/*
  El icono de cada rubro en Mis gastos (openspec diseno-v2), en un solo lugar.
  Los rubros llegan con tilde desde la API (/gastos/estado).
*/
import { leerRubros } from "./rubrosNoSuper";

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
};

export function iconoDeRubro(rubro: string): string {
  // Los rubros que no son del súper (gastos-compartidos) llegan con su nombre de
  // pantalla, que el usuario puede cambiar: se buscan en su lista.
  return ICONOS[rubro] ?? leerRubros().find((r) => r.nombre === rubro)?.icono ?? "🛒";
}
