/*
  Si la pagina corre en el navegador o dentro de la app de Android (openspec
  app-nativa). Es el unico lugar que lo decide. No importa nada de Capacitor: el
  WebView de la app deja window.Capacitor, y asi la web no descarga ningun plugin.
*/
export function esApp(): boolean {
  const w = globalThis as { Capacitor?: { isNativePlatform?: () => boolean } };
  return w.Capacitor?.isNativePlatform?.() === true;
}

/**
 * La app abierta desde el icono de la pantalla de inicio del iPhone o del iPad.
 * navigator.standalone solo existe en iOS.
 */
export function esIconoDeIOS(): boolean {
  return (globalThis.navigator as { standalone?: boolean } | undefined)?.standalone === true;
}

/**
 * La direccion del sitio para los links que se le mandan a otra persona. En la
 * app, window.location.origin es "https://localhost": se usa la del sitio, que
 * sale de la URL de la API con la que se compilo la app.
 */
export function origenPublico(): string {
  if (!esApp()) return window.location.origin;
  return new URL(import.meta.env.VITE_API_URL as string).origin;
}
