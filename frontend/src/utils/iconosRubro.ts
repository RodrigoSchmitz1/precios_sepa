/*
  El icono de cada rubro en Mis gastos (openspec diseno-v2), en un solo lugar.
  Los rubros llegan con tilde desde la API (/gastos/estado).
*/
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
  return ICONOS[rubro] ?? "🛒";
}
