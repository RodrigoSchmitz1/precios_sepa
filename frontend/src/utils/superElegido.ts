/* El super elegido en Inicio, mientras dure la visita: al volver de "Ver todo" o
   del producto completo se sigue en el mismo. */
const CLAVE = "changuito.inicio.super";

export function superElegido(): string {
  try {
    return sessionStorage.getItem(CLAVE) ?? "";
  } catch {
    return "";
  }
}

export function recordarSuper(cadena: string): void {
  try {
    sessionStorage.setItem(CLAVE, cadena);
  } catch {
    // Sin almacenamiento, al volver se muestra el primero.
  }
}
