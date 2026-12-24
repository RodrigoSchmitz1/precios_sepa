import type { ItemLista } from "../../types";

/** "Azúcar Ledesma 1 kg" -> "azúcar": para decir que falta sin repetir todo el nombre. */
export const nombreCorto = (item: ItemLista | undefined) => (item?.pedido ?? item?.nombre.split(" ")[0] ?? "un producto").toLocaleLowerCase("es-AR");

export const cuantosProductos = (n: number) => `${n} ${n === 1 ? "producto" : "productos"}`;

export const fraseDeRespuesta = (nombre: string, elegida: boolean) => (elegida ? `Comprás en ${nombre}` : `Te conviene ${nombre}`);

/** Varias cosas escritas juntas ("2 leches, yerba, fideos") se anotan de una. */
export const esUnaLista = (texto: string) => texto.split(/[\n,;]+/).filter((x) => x.trim().length > 1).length > 1;
