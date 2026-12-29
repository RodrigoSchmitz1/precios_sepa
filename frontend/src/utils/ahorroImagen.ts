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

const CARTEL = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif';
const TEXTO = "Manrope, system-ui, sans-serif";
/** Donde empieza todo, a la izquierda. */
const MARGEN = 90;

/** El chango de la marca, en blanco sobre un cuadrado violeta. */
function logo(ctx: CanvasRenderingContext2D, x: number, y: number, lado: number) {
  ctx.fillStyle = "#5b3df5";
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, lado, lado, lado * 0.3);
  else ctx.rect(x, y, lado, lado);
  ctx.fill();
  if (typeof Path2D === "undefined") return;
  ctx.save();
  ctx.translate(x + lado * 0.2, y + lado * 0.2);
  ctx.scale((lado * 0.6) / 24, (lado * 0.6) / 24);
  ctx.strokeStyle = ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 1.9;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke(new Path2D("M1.5 2.5h2.6l1 4.2m0 0L7.4 15h10.2l2.9-8.3H5.1z"));
  for (const cx of [9, 16.5]) {
    ctx.beginPath();
    ctx.arc(cx, 19.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* Sobre lima, como el ahorro en Tu mes: la frase, la cifra de cartel, desde cuando, la marca y el enlace. */
async function dibujar([marca, frase, cifra, cuando, enlace]: string[]): Promise<Blob | null> {
  const lienzo = document.createElement("canvas");
  lienzo.width = lienzo.height = LADO;
  const ctx = lienzo.getContext("2d");
  if (!ctx) return null;
  // La letra de cartel se baja aparte; sin ella sale con la de reemplazo.
  await document.fonts?.load(`800 100px ${CARTEL}`, cifra).catch(() => undefined);
  ctx.fillStyle = "#c8ff4d";
  ctx.fillRect(0, 0, LADO, LADO);
  ctx.textBaseline = "alphabetic";
  const escribir = (texto: string, x: number, y: number, fuente: string) => {
    ctx.fillStyle = "#14122b";
    ctx.font = fuente;
    ctx.fillText(texto, x, y, LADO - x - MARGEN);
  };
  escribir(frase, MARGEN, 300, `800 72px ${TEXTO}`);
  // La cifra, lo mas grande que entre.
  ctx.font = `800 340px ${CARTEL}`;
  const ancho = ctx.measureText(cifra).width;
  const cuerpo = Math.min(340, Math.floor((340 * (LADO - 2 * MARGEN)) / Math.max(1, ancho)));
  escribir(cifra, MARGEN, 620, `800 ${cuerpo}px ${CARTEL}`);
  escribir(cuando, MARGEN, 720, `800 72px ${TEXTO}`);
  logo(ctx, MARGEN, 870, 110);
  escribir(marca, MARGEN + 134, 926, `800 52px ${TEXTO}`);
  escribir(enlace, MARGEN + 134, 972, `600 32px ${TEXTO}`);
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
