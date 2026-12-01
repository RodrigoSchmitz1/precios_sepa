/** El evento que abre el selector de zona del encabezado desde cualquier pantalla (arreglos-del-consejo). */
export const EVENTO_ELEGIR_ZONA = "changuito:elegir-zona";

export function abrirSelectorDeZona() {
  window.dispatchEvent(new Event(EVENTO_ELEGIR_ZONA));
}
