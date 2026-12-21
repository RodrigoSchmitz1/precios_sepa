/* La apertura de la portada se muestra una sola vez por telefono. */
const CLAVE = "changuito.apertura";

export function aperturaVista(): boolean {
  try {
    return localStorage.getItem(CLAVE) === "vista";
  } catch {
    // Sin almacenamiento no se puede recordar: mejor no repetirla en cada visita.
    return true;
  }
}

export function recordarApertura(): void {
  try {
    localStorage.setItem(CLAVE, "vista");
  } catch {
    // Nada que hacer: la proxima vez aperturaVista tambien falla y no se muestra.
  }
}
