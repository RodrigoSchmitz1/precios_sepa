/*
  El ahorro acumulado como imagen para compartir (openspec socios-fundadores):
  la cifra, desde cuando y Changuito. Nunca gastos, productos ni super.
*/
import { origenPublico } from "./plataforma";
import { formatearPesos, mesEnPalabras } from "./formato";

const LADO = 1080;

/** Todo lo que se escribe en la imagen, en orden. */
export function textoDeImagen(total: number, desde: string, enlace: string): string[] {
  return [
    "Changuito",
    "Me ayudó a ahorrar",
    formatearPesos(total),
    `desde ${mesEnPalabras(`${desde}-01`)} ${desde.slice(0, 4)}`,
    enlace.replace(/^https?:\/\//, ""),
  ];
}

/** La imagen del ahorro de un mes ("AAAA-MM"): "Ahorré $ X en diciembre 2026" (openspec compartir-mi-ahorro). */
export function textoDeImagenDelMes(total: number, mes: string, enlace: string): string[] {
  return [
    "Changuito",
    "Ahorré",
    formatearPesos(total),
    `en ${mesEnPalabras(`${mes}-01`)} ${mes.slice(0, 4)}`,
    enlace.replace(/^https?:\/\//, ""),
  ];
}

function dibujar([marca, frase, cifra, desde, enlace]: string[]): Promise<Blob | null> {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  // El mismo degrade de la marca (fondo-marca en index.css).
  const fondo = ctx.createLinearGradient(0, 0, LADO, LADO);
  fondo.addColorStop(0, "#3b1fd6");
  fondo.addColorStop(0.5, "#5b3df5");
  fondo.addColorStop(1, "#1294c4");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, LADO, LADO);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  const escribir = (texto: string, y: number, alto: number, peso = 700) => {
    ctx.font = `${peso} ${alto}px Manrope, system-ui, sans-serif`;
    ctx.fillText(texto, LADO / 2, y, LADO - 120);
  };
  escribir(marca, 150, 56, 800);
  escribir(frase, 400, 64);
  escribir(cifra, 540, 150, 800);
  escribir(desde, 680, 52);
  escribir(enlace, 960, 36, 500);
  return new Promise((listo) => lienzo.toBlob(listo, "image/png"));
}

export type ResultadoImagen = "compartida" | "descargada" | "cancelada" | "fallo";

/** Abre el menu de compartir con la imagen; donde no se puede, la descarga. */
export function compartirAhorro(total: number, desde: string, enlace = origenPublico()): Promise<ResultadoImagen> {
  return compartirLineas(textoDeImagen(total, desde, enlace), enlace);
}

/** Lo mismo con el ahorro de un mes ("AAAA-MM"). */
export function compartirAhorroDelMes(total: number, mes: string, enlace = origenPublico()): Promise<ResultadoImagen> {
  return compartirLineas(textoDeImagenDelMes(total, mes, enlace), enlace);
}

async function compartirLineas(lineas: string[], enlace: string): Promise<ResultadoImagen> {
  try {
    const imagen = await dibujar(lineas);
    if (!imagen) return "fallo";
    const archivo = new File([imagen], "changuito-ahorro.png", { type: "image/png" });
    if (typeof navigator.share === "function" && navigator.canShare?.({ files: [archivo] })) {
      try {
        await navigator.share({ files: [archivo], title: "Changuito", text: enlace });
        return "compartida";
      } catch (error) {
        if ((error as { name?: string } | null)?.name === "AbortError") return "cancelada";
        // Otro error (sin gesto directo): se descarga.
      }
    }
    const url = URL.createObjectURL(imagen);
    const a = document.createElement("a");
    a.href = url;
    a.download = archivo.name;
    a.click();
    URL.revokeObjectURL(url);
    return "descargada";
  } catch {
    return "fallo";
  }
}
