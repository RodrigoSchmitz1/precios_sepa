/*
  Todo inventado: marcas, personas, premios, precios y videos. Ninguna pantalla
  importa esto: lo lee ProveedorComunidad, que manana lo va a llenar la API. Las
  fechas son relativas a hoy para que los desafios de ejemplo no venzan solos.
*/
import type { OBJETOS } from "./trazos";

export type Objeto = keyof typeof OBJETOS;
/** Una pieza del dibujo de un premio: objeto, x, y, escala. */
export type Pieza = readonly [Objeto, number, number, number];

export type Marca = {
  id: string;
  nombre: string;
  arroba: string;
  /** [luz, fondo, texto] */
  colores: readonly [string, string, string];
  ofertas: { nombre: string; detalle: string; precio: string }[];
};

export type Desafio = {
  id: string;
  marcaId: string;
  premio: string;
  eligen: number;
  /** En cuantos dias cierra, contando desde hoy (negativo: ya cerro). */
  cierraEn: number;
  /** Cuantos dias dura, para la barra del plazo. */
  dura: number;
  participan: number;
  pide: string;
  gana: string;
  producto: string;
  dibujo: readonly Pieza[];
  /** El ticket donde esta el producto, si lo compro: se comprueba aparte. */
  compra: { super: string; hace: number } | null;
  /** Solo en los cerrados: a quienes eligio la marca. */
  elegidos?: number[];
};

export type Persona = {
  id: number;
  nombre: string;
  ciudad: string;
  puntos: number;
  /** Lo que mas compra, solo si permitio mostrarlo. */
  compra: string | null;
  gano: { marcaId: string; premio: string } | null;
};

export type Dibujado = {
  alto: number;
  paisaje: "sierra" | "ventana" | "disco" | "nada";
  /** [x, escala] de la persona, o null si no sale. */
  persona: readonly [number, number] | null;
  objeto: Objeto;
  x: number;
  y: number;
  escala: number;
  giro?: number;
};

export type Publicacion = {
  id: number;
  personaId: number;
  titulo: string;
  desafioId: string;
  red: "Instagram" | "TikTok";
  meGusta: number;
  elegida: boolean;
  dibujo: Dibujado;
  /** null en los ejemplos: no hay video. */
  link: string | null;
};

export type Ejemplos = {
  marcas: Marca[];
  desafios: Desafio[];
  /** El que carga "Lacteos Ejemplo" con el boton de la demostracion. */
  porCargar: Desafio;
  personas: Persona[];
  yo: Persona & { miCompra: string };
  publicaciones: Publicacion[];
  siguiendo: string[];
};

const MARCAS: Marca[] = [
  { id: "yerba", nombre: "Yerba Ejemplo", arroba: "@yerbaejemplo", colores: ["#2f8f58", "#0d4a2a", "#fff"], ofertas: [{ nombre: "Yerba Ejemplo 1 kg", detalle: "Día · antes $ 4.900", precio: "$ 3.920" }, { nombre: "Yerba Ejemplo 500 g", detalle: "Coto · antes $ 2.650", precio: "$ 1.990" }] },
  { id: "aceites", nombre: "Aceites Ejemplo", arroba: "@aceitesejemplo", colores: ["#ffe08a", "#f5b021", "#2e1a00"], ofertas: [{ nombre: "Aceite de oliva Ejemplo 500 ml", detalle: "Carrefour · antes $ 9.800", precio: "$ 7.350" }] },
  { id: "cafe", nombre: "Café Ejemplo", arroba: "@cafeejemplo", colores: ["#c4552a", "#6e210a", "#fff"], ofertas: [{ nombre: "Café molido Ejemplo 250 g", detalle: "Jumbo · antes $ 8.400", precio: "$ 6.300" }] },
  { id: "lacteos", nombre: "Lácteos Ejemplo", arroba: "@lacteosejemplo", colores: ["#5f9bff", "#1a3aa8", "#fff"], ofertas: [{ nombre: "Leche entera Ejemplo 1 L", detalle: "Vea · antes $ 1.900", precio: "$ 1.520" }] },
  { id: "fideos", nombre: "Fideos Ejemplo", arroba: "@fideosejemplo", colores: ["#e2506a", "#8e1430", "#fff"], ofertas: [{ nombre: "Fideos Ejemplo 500 g", detalle: "Día · antes $ 1.450", precio: "$ 1.090" }] },
  { id: "galletitas", nombre: "Galletitas Ejemplo", arroba: "@galletitasejemplo", colores: ["#9a6cff", "#4a1fb0", "#fff"], ofertas: [{ nombre: "Galletitas Ejemplo 250 g", detalle: "Coto · antes $ 1.300", precio: "$ 980" }] },
];

const DOCE_PAQUETES: Pieza[] = Array.from({ length: 12 }, (_, i) => ["paquete", 28 + (i % 3) * 47, 101 - Math.floor(i / 3) * 45, 46] as const);

const DESAFIOS: Desafio[] = [
  { id: "yerba", marcaId: "yerba", premio: "Un año de yerba", eligen: 3, cierraEn: 24, dura: 40, participan: 128, pide: "Mostranos cómo tomás mate, con el paquete a la vista.", gana: "12 paquetes de 1 kilo, en tu casa.", producto: "un paquete de Yerba Ejemplo", dibujo: DOCE_PAQUETES, compra: { super: "Carrefour", hace: 4 } },
  { id: "aceite", marcaId: "aceites", premio: "Un kit de cocina", eligen: 5, cierraEn: 40, dura: 50, participan: 41, pide: "Contanos tu receta de los domingos, usando el aceite.", gana: "Sartén de hierro, tabla y una caja de aceites.", producto: "una botella de Aceites Ejemplo", dibujo: [["botella", 88, 6, 92], ["sarten", 12, 46, 108]], compra: null },
  { id: "cafe", marcaId: "cafe", premio: "Una cafetera italiana", eligen: 10, cierraEn: 50, dura: 60, participan: 86, pide: "Grabá tu primer café del día, desde que abrís el paquete.", gana: "Una cafetera de seis pocillos y café para estrenarla.", producto: "un paquete de Café Ejemplo", dibujo: [["mokaBase", 52, 0, 132], ["mokaJarra", 52, 0, 132], ["taza", 8, 70, 66]], compra: null },
  { id: "fideos", marcaId: "fideos", premio: "Una cena para ocho", eligen: 2, cierraEn: -6, dura: 30, participan: 57, pide: "Mostrá tu mesa con los fideos recién servidos.", gana: "Una olla, una sartén y fideos para todo el año.", producto: "un paquete de Fideos Ejemplo", dibujo: [["sarten", 30, 30, 120]], compra: null, elegidos: [8] },
];

const LACTEOS: Desafio = { id: "leche", marcaId: "lacteos", premio: "Desayunos por un mes", eligen: 8, cierraEn: 68, dura: 68, participan: 2, pide: "Mostrá el desayuno en tu casa, con la leche en la mesa.", gana: "Leche, yogur y manteca para 30 desayunos.", producto: "una leche de Lácteos Ejemplo", dibujo: [["leche", 78, 0, 104], ["leche", 44, 12, 98], ["taza", 8, 62, 74]], compra: null };

/* nombre, ciudad, premio que gano, marca del premio, lo que mas compra */
const GENTE: [string, string, string, string, string | null][] = [
  ["Juli", "Tandil", "yerba por seis meses", "yerba", "Yerba, galletitas y leche"],
  ["Marcos", "Rosario", "un juego de sartenes", "aceites", "Aceite, carnes y verdura"],
  ["Ana", "Córdoba", "un molinillo", "cafe", null],
  ["Leo", "Salta", "un termo", "yerba", "Yerba, fideos y gaseosas"],
  ["Caro", "Quilmes", "un año de aceite", "aceites", "Aceite, arroz y verdura"],
  ["Nico", "Mendoza", "café por tres meses", "cafe", "Café, pan y quesos"],
  ["Flor", "La Plata", "un equipo de mate", "yerba", null],
  ["Tomi", "Neuquén", "una cena para ocho", "fideos", "Carnes, aceite y pan"],
  ["Meli", "Posadas", "una prensa francesa", "cafe", "Café, leche y frutas"],
  ["Santi", "Paraná", "yerba por seis meses", "yerba", "Yerba y galletitas"],
  ["Vale", "Morón", "un kit de cocina", "aceites", null],
  ["Fede", "Bahía Blanca", "un molinillo", "cafe", "Café y congelados"],
  ["Lu", "Caballito", "un termo", "yerba", "Yerba, frutas y yogur"],
  ["Pablo", "Tucumán", "un año de aceite", "aceites", "Aceite y limpieza"],
  ["Sol", "Mar del Plata", "café por tres meses", "cafe", "Café, leche y cereales"],
  ["Gastón", "Junín", "un equipo de mate", "yerba", "Yerba, carnes y pan"],
];

const PERSONAS: Persona[] = GENTE.map(([nombre, ciudad, premio, marcaId, compra], i) => ({
  id: i + 1,
  nombre,
  ciudad,
  compra,
  gano: { marcaId, premio },
  puntos: 180 + ((i * 137) % 900),
}));

export const ID_PROPIO = 99;

const YO: Ejemplos["yo"] = { id: ID_PROPIO, nombre: "Ro", ciudad: "Palermo", puntos: 240, compra: null, gano: null, miCompra: "Yerba, café y pastas" };

const pub = (
  id: number,
  personaId: number,
  titulo: string,
  desafioId: string,
  red: Publicacion["red"],
  meGusta: number,
  elegida: boolean,
  [alto, paisaje, persona, objeto, x, y, escala, giro]: [number, Dibujado["paisaje"], Dibujado["persona"], Objeto, number, number, number, number?],
): Publicacion => ({ id, personaId, titulo, desafioId, red, meGusta, elegida, link: null, dibujo: { alto, paisaje, persona, objeto, x, y, escala, giro } });

const PUBLICACIONES: Publicacion[] = [
  pub(1, 3, "El café de las siete", "cafe", "Instagram", 64, false, [128, "ventana", [22, 0.95], "taza", 2, 70, 56]),
  pub(2, 1, "Mate en la sierra", "yerba", "TikTok", 212, true, [150, "sierra", [18, 1.05], "mate", 0, 84, 62, -6]),
  pub(3, 5, "Milanesas al horno", "aceite", "Instagram", 97, false, [104, "disco", null, "sarten", 8, 8, 82]),
  pub(4, 4, "Mate para seis", "yerba", "Instagram", 133, false, [140, "nada", [10, 0.92], "mate", 50, 78, 58, 8]),
  pub(5, 9, "Latte sin máquina", "cafe", "TikTok", 41, false, [112, "disco", null, "taza", 8, 10, 86]),
  pub(6, 8, "Fideos del domingo", "fideos", "TikTok", 76, true, [132, "sierra", [24, 0.9], "sarten", -10, 70, 64]),
  pub(7, 6, "Molido en casa", "cafe", "Instagram", 148, true, [142, "ventana", [4, 0.92], "moka", 48, 76, 64]),
  pub(8, 13, "Tereré de naranja", "yerba", "Instagram", 88, false, [118, "disco", [20, 0.86], "mate", -2, 62, 54, -8]),
  pub(9, 1, "Mi primer mate", "yerba", "TikTok", 58, false, [120, "disco", null, "mate", 10, 14, 84]),
  pub(10, 3, "Espuma perfecta", "cafe", "Instagram", 39, false, [120, "nada", [30, 0.8], "taza", -6, 60, 66]),
  pub(11, 10, "Mate de campo", "yerba", "TikTok", 51, false, [120, "sierra", [22, 0.86], "mate", -4, 66, 56]),
];

export const EJEMPLOS: Ejemplos = {
  marcas: MARCAS,
  desafios: DESAFIOS,
  porCargar: LACTEOS,
  personas: PERSONAS,
  yo: YO,
  publicaciones: PUBLICACIONES,
  siguiendo: ["cafe", "lacteos"],
};
