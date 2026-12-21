/*
  Comunidad (guia del rediseño): desafios de marcas. Todavia no hay ninguna marca,
  asi que todo lo de aca es de ejemplo y la seccion solo se ve en desarrollo (o
  compilando con VITE_COMUNIDAD=1). En produccion y en la app de Android no
  aparece: no se muestran premios que no existen.
*/
export const COMUNIDAD_VISIBLE = import.meta.env.DEV || import.meta.env.VITE_COMUNIDAD === "1";

export type Desafio = {
  id: string;
  marca: string;
  premio: string;
  /** El titulo partido en dos: al deslizar, cada parte sale para un costado. */
  titulo: [string, string];
  cupos: number;
  cierra: string;
  participan: number;
};

export const DESAFIOS_DE_EJEMPLO: Desafio[] = [
  { id: "yerba", marca: "Yerba Ejemplo", premio: "Un año de yerba", titulo: ["Un año", "de yerba"], cupos: 3, cierra: "15/01", participan: 128 },
  { id: "aceite", marca: "Aceites Ejemplo", premio: "Kit de cocina", titulo: ["Kit de", "cocina"], cupos: 5, cierra: "31/01", participan: 41 },
  { id: "cafe", marca: "Café Ejemplo", premio: "Cafetera italiana", titulo: ["Cafetera", "italiana"], cupos: 10, cierra: "10/02", participan: 86 },
  { id: "leche", marca: "Lácteos Ejemplo", premio: "Desayunos por un mes", titulo: ["Un mes de", "desayunos"], cupos: 8, cierra: "28/02", participan: 19 },
];

export const ELEGIDOS_DE_EJEMPLO = [
  { nombre: "Juli", ciudad: "Tandil", gano: "un año de yerba", color: "#c8ff4d" },
  { nombre: "Marcos", ciudad: "Rosario", gano: "kit de cocina", color: "#ffb84d" },
  { nombre: "Ana", ciudad: "Córdoba", gano: "cafetera italiana", color: "#9d8cff" },
  { nombre: "Leo", ciudad: "Salta", gano: "desayunos por un mes", color: "#6fd8ff" },
];
