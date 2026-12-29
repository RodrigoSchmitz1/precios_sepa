import type { ResultadoImagen } from "../../utils/ahorroImagen";

/** Lo que se dice despues de compartir la imagen. */
export function textoDelResultado(r: ResultadoImagen): string {
  return r === "descargada" ? "Imagen descargada" : r === "fallo" ? "No se pudo armar la imagen en este navegador" : "";
}
