/*
  Solo para medir, nunca en la app publicada (openspec app-nativa): pasa fotos de
  tickets por el OCR de Android, en un telefono o en el emulador, y comparte
  ocr.json con el texto de cada una (orquestacion/scripts/medir_ocr_de_tickets.py).
  Se compila con VITE_MEDIR_OCR=1.
*/
import { Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { TextRecognition } from "@capacitor-mlkit/text-recognition";
import { guardarTemporal } from "./arrancar";

function aBase64(archivo: Blob): Promise<string> {
  return new Promise((listo, fallar) => {
    const lector = new FileReader();
    lector.onload = () => listo(String(lector.result).split(",")[1] ?? "");
    lector.onerror = () => fallar(lector.error);
    lector.readAsDataURL(archivo);
  });
}

async function medir(fotos: File[], avisar: (texto: string) => void): Promise<void> {
  const textos: Record<string, string> = {};
  for (const [i, foto] of fotos.entries()) {
    avisar(`Leyendo ${i + 1} de ${fotos.length}…`);
    const uri = await guardarTemporal(foto.name, await aBase64(foto));
    try {
      textos[foto.name] = (await TextRecognition.processImage({ path: uri })).text;
    } finally {
      await Filesystem.deleteFile({ path: uri }).catch(() => {});
    }
  }
  const guardar = async (nombre: string, datos: unknown) => guardarTemporal(nombre, await aBase64(new Blob([JSON.stringify(datos, null, 2)])));
  const files = [await guardar("ocr.json", textos)];
  await Share.share({ title: "Medición del OCR", files });
}

export function ponerBotonDeMedir(): void {
  const entrada = document.createElement("input");
  entrada.type = "file";
  entrada.accept = "image/*";
  entrada.multiple = true;
  const boton = document.createElement("button");
  boton.textContent = "Medir OCR de fotos";
  boton.style.cssText = "position:fixed;left:8px;bottom:96px;z-index:2000;padding:10px;background:#000;color:#fff;border-radius:8px";
  boton.onclick = () => entrada.click();
  entrada.onchange = () => {
    const avisar = (texto: string) => (boton.textContent = texto);
    void medir([...(entrada.files ?? [])], avisar).then(
      () => avisar("Medir OCR de fotos"),
      (error: Error) => avisar(`Falló: ${error.message}`),
    );
  };
  document.body.appendChild(boton);
}
