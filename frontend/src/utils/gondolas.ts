/*
  La gondola de cada categoria de la API (openspec mi-compra-con-buscar), para
  la lista de "Estoy en el super" y el filtro de la busqueda. El orden es el de
  la caminata: lo de heladera va al final.
*/
export const GONDOLAS = ["Almacén", "Bebidas", "Limpieza", "Cuidado personal", "Hogar y mascotas", "Frutas y verduras", "Otros", "Heladera"] as const;

export type Gondola = (typeof GONDOLAS)[number];

const CATEGORIAS: Record<Exclude<Gondola, "Otros">, string[]> = {
  "Almacén": [
    "Aceite", "Aceite de oliva y especiales", "Arroz", "Azucar", "Cacao", "Cafe", "Conservas", "Dietetica suplementos y frutos secos",
    "Dulces y mermeladas", "Edulcorantes", "Fideos", "Galletitas dulces", "Galletitas saladas", "Golosinas y chocolates", "Harina",
    "Leche en polvo", "Legumbres", "Otros condimentos", "Pan", "Premezclas e ingredientes para hornear", "Facturas y reposteria",
    "Rebozadores y pan rallado", "Sal", "Snacks", "Te", "Vinagre", "Yerba mate", "Alimentos para bebe",
  ],
  Bebidas: ["Aguas", "Cerveza", "Gaseosas", "Jugos", "Vinos y licores"],
  Limpieza: ["Lavanderia", "Limpieza del hogar", "Descartables"],
  "Cuidado personal": ["Higiene bebe", "Higiene personal", "Panales", "Perfumeria"],
  "Hogar y mascotas": ["Accesorios mascotas", "Alimento para mascotas", "Bazar y hogar", "Electro", "Ferreteria", "Jugueteria", "Libreria", "Textil y calzado"],
  "Frutas y verduras": ["Frutas", "Verduras", "Papa y tuberculos"],
  Heladera: [
    "Achuras y menudencias", "Carne vacuna", "Cerdo", "Comidas preparadas", "Elaborados de carne", "Embutidos", "Fiambres", "Huevos",
    "Leche fluida", "Manteca y margarina", "Otras carnes", "Otras grasas", "Pastas frescas y tapas", "Pescado", "Pollo", "Quesos",
    "Verduras y papas procesadas", "Yogur",
  ],
};

const DE_CATEGORIA = new Map(Object.entries(CATEGORIAS).flatMap(([g, cs]) => cs.map((c) => [c, g as Gondola])));

export const gondolaDe = (categoria: string | null | undefined): Gondola => DE_CATEGORIA.get(categoria ?? "") ?? "Otros";

export const tieneGondola = (categoria: string) => DE_CATEGORIA.has(categoria);
