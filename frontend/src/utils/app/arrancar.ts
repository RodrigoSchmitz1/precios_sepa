/*
  Lo que la app de Android necesita y el navegador ya trae (openspec app-nativa).
  Este modulo se descarga solo dentro de la app (ver main.tsx).

  El WebView no tiene navigator.share: se completa con el dialogo de Android,
  asi los botones de la web andan sin cambios, tambien los que se sumen despues.
*/
import { App } from "@capacitor/app";
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

/** Deja el archivo en la carpeta temporal de la app y devuelve su direccion. */
export async function guardarTemporal(nombre: string, base64: string): Promise<string> {
  const { uri } = await Filesystem.writeFile({ path: nombre, data: base64, directory: Directory.Cache });
  return uri;
}

function aBase64(archivo: Blob): Promise<string> {
  return new Promise((listo, fallar) => {
    const lector = new FileReader();
    lector.onload = () => listo(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => fallar(lector.error);
    lector.readAsDataURL(archivo);
  });
}

export async function compartirNativo(datos: ShareData): Promise<void> {
  const files: string[] = [];
  for (const archivo of datos.files ?? []) files.push(await guardarTemporal(archivo.name, await aBase64(archivo)));
  try {
    await Share.share({ title: datos.title, text: datos.text, url: datos.url, ...(files.length ? { files } : {}) });
  } catch (error) {
    // La pagina distingue "la persona cerro el dialogo" por el nombre del error.
    if (/cancel/i.test((error as Error)?.message ?? "")) throw new DOMException("Cancelado", "AbortError");
    throw error;
  }
}

/** "Atras" de Android: cierra lo que este abierto; si no, vuelve; si no, sale. */
export function volverAtras(puedeVolver: boolean): void {
  if (document.querySelector('[role="dialog"], [role="menu"]')) {
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  } else if (puedeVolver) {
    window.history.back();
  } else {
    void App.exitApp();
  }
}

export function arrancarApp(): void {
  Object.defineProperty(navigator, "share", { configurable: true, value: compartirNativo });
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  void App.addListener("backButton", ({ canGoBack }) => volverAtras(canGoBack));
}
