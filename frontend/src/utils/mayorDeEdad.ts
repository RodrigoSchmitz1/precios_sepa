/*
  Lo que lee Gemini (fotos y lo que se cuenta con palabras) es solo para mayores
  de 18: lo exigen los terminos de su API. Se confirma una vez por telefono, en el
  mismo boton que lo manda, sin una pantalla aparte.
*/
const CLAVE = "changuito.mayor-de-18.v1";

export function esMayor(): boolean {
  try {
    return window.localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

export function confirmarMayor(): void {
  try {
    window.localStorage.setItem(CLAVE, "1");
  } catch {
    /* sin almacenamiento, se vuelve a preguntar la proxima vez */
  }
}
