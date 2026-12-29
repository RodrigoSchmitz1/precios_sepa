import { listarConY } from "./texto";

/** Lo que lee un lector de pantalla en lugar del dibujo de la casa. */
export function etiquetaDeLaCasa(nombres: string[]): string {
  return nombres.length === 0 ? "Una casa con las luces apagadas" : `Una casa con luz en las ventanas de ${listarConY(nombres)}`;
}
