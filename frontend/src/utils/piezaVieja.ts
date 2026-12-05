/*
  Despues de cada deploy, un telefono que ya tenia el sitio abierto sigue con el
  index.html viejo, y cuando pide una pieza diferida (el mapa de promos, por
  ejemplo) busca el archivo de la version anterior, que ya no existe: 404 y la
  seccion no carga. Visto el 05-12 en un iPhone (VistaMapaPromos y leaflet).

  Vite avisa con el evento "vite:preloadError". Se recarga la pagina una vez,
  que trae el index.html nuevo. Si vuelve a fallar enseguida, no se recarga de
  nuevo (sin conexion seria un bucle): queda el error comun de la seccion.
*/
const CLAVE = "changuito.recarga-por-pieza-vieja.v1";
const ESPERA_MS = 30_000;

export function debeRecargar(ahora = Date.now(), almacen: Pick<Storage, "getItem" | "setItem"> = window.sessionStorage): boolean {
  try {
    const ultima = Number(almacen.getItem(CLAVE) ?? 0);
    if (ahora - ultima < ESPERA_MS) return false;
    almacen.setItem(CLAVE, String(ahora));
    return true;
  } catch {
    return false; // sin almacenamiento no hay como evitar el bucle: mejor no recargar
  }
}

export function recargarSiFaltaUnaPieza(): void {
  window.addEventListener("vite:preloadError", (evento) => {
    if (!debeRecargar()) return;
    evento.preventDefault(); // que no llegue como error: la pagina se va a recargar
    window.location.reload();
  });
}
