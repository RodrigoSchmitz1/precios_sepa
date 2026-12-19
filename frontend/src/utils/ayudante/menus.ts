import type { Parte } from "./bases";

/*
  Menus que rinden (openspec ayudante-fitness): una lista cerrada de comidas
  argentinas baratas y completas. Cada parte es una clave de las bases y sus
  gramos; las calorias y la proteina se calculan de las bases, no se escriben.
  Los gramos son de lo que se come (cocido).
*/

export type Menu = { id: string; nombre: string; momentos: ("desayuno" | "almuerzo" | "merienda" | "cena")[]; partes: Parte[] };

const ALM_CENA: Menu["momentos"] = ["almuerzo", "cena"];
const plato = (id: string, gramos: number): Parte => ({ clave: `plato:${id}`, gramos });
const corte = (id: string, gramos: number): Parte => ({ clave: `corte:${id}`, estado: "cocido", gramos });
const fresco = (id: string, gramos: number, estado: "crudo" | "cocido" = "crudo"): Parte => ({ clave: `fresco:${id}`, estado, gramos });

export const MENUS: Menu[] = [
  { id: "milanesa-con-pure", nombre: "Milanesa con puré", momentos: ALM_CENA, partes: [plato("milanesa-de-carne-frita", 150), plato("pure-de-papas", 200)] },
  { id: "milanesa-con-ensalada", nombre: "Milanesa con ensalada", momentos: ALM_CENA, partes: [plato("milanesa-de-carne-frita", 150), plato("ensalada-mixta", 150)] },
  { id: "milanesa-de-pollo-con-ensalada", nombre: "Milanesa de pollo con ensalada", momentos: ALM_CENA, partes: [plato("milanesa-de-pollo-frita", 150), plato("ensalada-mixta", 150)] },
  { id: "pollo-con-arroz", nombre: "Pollo con arroz", momentos: ALM_CENA, partes: [corte("pollo-pechuga-sin-piel", 150), plato("arroz-blanco-cocido", 150)] },
  { id: "pollo-a-la-plancha-con-ensalada", nombre: "Pollo a la plancha con ensalada", momentos: ALM_CENA, partes: [plato("pollo-a-la-plancha", 150), plato("ensalada-mixta", 150)] },
  { id: "pata-muslo-con-batata", nombre: "Pata muslo con batata", momentos: ALM_CENA, partes: [corte("pollo-pata-muslo-sin-piel", 150), fresco("batata", 200, "cocido")] },
  { id: "guiso-de-lentejas", nombre: "Guiso de lentejas", momentos: ALM_CENA, partes: [plato("lentejas-cocidas", 300), fresco("zanahoria", 60, "cocido")] },
  { id: "lentejas-con-arroz", nombre: "Lentejas con arroz", momentos: ALM_CENA, partes: [plato("lentejas-cocidas", 250), plato("arroz-blanco-cocido", 100)] },
  { id: "revuelto-de-acelga", nombre: "Revuelto de acelga con huevo y queso", momentos: ALM_CENA, partes: [plato("huevo-revuelto", 150), fresco("acelga", 100, "cocido"), plato("queso-mozzarella", 30)] },
  { id: "fideos-con-atun", nombre: "Fideos con atún", momentos: ALM_CENA, partes: [plato("fideos-cocidos", 200), plato("ensalada-de-atun", 120)] },
  { id: "peceto-con-papas", nombre: "Peceto con papas al horno", momentos: ALM_CENA, partes: [corte("vaca-peceto", 150), plato("papas-al-horno", 170)] },
  { id: "nalga-con-ensalada", nombre: "Nalga con ensalada", momentos: ALM_CENA, partes: [corte("vaca-nalga", 150), plato("ensalada-mixta", 150)] },
  { id: "carne-picada-con-pure", nombre: "Carne picada con puré", momentos: ALM_CENA, partes: [plato("carne-picada-cocida", 120), plato("pure-de-papas", 200)] },
  { id: "hamburguesa-casera-con-ensalada", nombre: "Hamburguesa casera con ensalada", momentos: ALM_CENA, partes: [plato("hamburguesa-casera", 120), plato("ensalada-mixta", 150)] },
  { id: "merluza-con-papas", nombre: "Merluza al horno con papas", momentos: ALM_CENA, partes: [plato("merluza-al-horno", 180), plato("papas-al-horno", 170)] },
  { id: "garbanzos-con-huevo", nombre: "Garbanzos con huevo", momentos: ALM_CENA, partes: [plato("garbanzos-cocidos", 250), plato("huevo-duro", 100)] },
  { id: "porotos-con-arroz", nombre: "Porotos con arroz", momentos: ALM_CENA, partes: [plato("porotos", 200), plato("arroz-blanco-cocido", 120)] },
  { id: "sopa-de-pollo-con-huevo", nombre: "Sopa de pollo con huevo", momentos: ALM_CENA, partes: [plato("sopa-de-pollo", 300), plato("huevo-duro", 100)] },
  { id: "yogur-con-avena", nombre: "Yogur con avena", momentos: ["desayuno", "merienda"], partes: [plato("yogur-descremado", 170), plato("avena-con-leche", 240)] },
  { id: "tostadas-con-huevo", nombre: "Tostadas con huevo", momentos: ["desayuno", "merienda"], partes: [plato("tostadas", 50), plato("huevo-revuelto", 110)] },
];
