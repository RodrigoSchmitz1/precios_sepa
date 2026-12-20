/*
  El lector de codigos de Google en la app de Android (openspec app-nativa). Abre
  su propia pantalla y no pide permiso de camara. El modulo lo instala Play
  Services la primera vez.
*/
import { BarcodeFormat, BarcodeScanner, GoogleBarcodeScannerModuleInstallState as Instalacion } from "@capacitor-mlkit/barcode-scanning";

export type LecturaNativa = { codigo: string } | "cancelado" | "no-disponible";

const ESPERA_INSTALACION_MS = 60_000;

async function instalarModulo(): Promise<boolean> {
  if ((await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable()).available) return true;
  return new Promise((listo) => {
    let soltar: (() => Promise<void>) | undefined;
    const terminar = (ok: boolean) => {
      clearTimeout(espera);
      void soltar?.();
      listo(ok);
    };
    const espera = setTimeout(() => terminar(false), ESPERA_INSTALACION_MS);
    void BarcodeScanner.addListener("googleBarcodeScannerModuleInstallProgress", ({ state }) => {
      if (state === Instalacion.COMPLETED) terminar(true);
      else if (state === Instalacion.FAILED || state === Instalacion.CANCELED) terminar(false);
    })
      .then((escucha) => {
        soltar = () => escucha.remove();
        return BarcodeScanner.installGoogleBarcodeScannerModule();
      })
      .catch(() => terminar(false));
  });
}

export async function escanearNativo(): Promise<LecturaNativa> {
  try {
    if (!(await instalarModulo())) return "no-disponible";
    const { barcodes } = await BarcodeScanner.scan({
      formats: [BarcodeFormat.Ean13, BarcodeFormat.Ean8, BarcodeFormat.UpcA, BarcodeFormat.UpcE],
    });
    const codigo = barcodes[0]?.rawValue;
    return codigo ? { codigo } : "cancelado";
  } catch (error) {
    return /cancel/i.test((error as Error)?.message ?? "") ? "cancelado" : "no-disponible";
  }
}
