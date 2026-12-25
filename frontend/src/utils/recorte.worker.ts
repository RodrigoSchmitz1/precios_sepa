/*
  Baja la foto mediana y la recorta fuera del hilo de la pantalla (openspec
  inicio-con-promos-destacadas). La foto no sale del telefono.
*/
import { colorDeEnvase, type Rgb } from "./colorDeMarca";
import { agregarBorde, recortar } from "./recorte";

/** deMarca: para las tarjetas de Comunidad, sin marco cuadrado ni sombra, y con el color del envase. */
export type PedidoDeRecorte = { id: string; url: string; deMarca?: boolean };
export type RespuestaDeRecorte =
  | { id: string; foto: Blob; recortada: boolean; color?: Rgb | null; ancho?: number; alto?: number }
  /** hayQueReintentar: fallo la red, no es que el producto no tenga foto. */
  | { id: string; foto: null; hayQueReintentar: boolean };

const LADO = 400;
const PIEZA = 340;
const BORDE = 5;
/* En Comunidad el borde es apenas un filo: el de calcomania la hacia parecer un juego. */
const FILO = 2;

/* La pieza con su borde blanco, con su propia proporcion. */
async function pieza(lienzo: OffscreenCanvas, caja: { x: number; y: number; ancho: number; alto: number }) {
  const escala = PIEZA / Math.max(caja.ancho, caja.alto);
  const margen = FILO + 2;
  const ancho = Math.round(caja.ancho * escala) + 2 * margen;
  const alto = Math.round(caja.alto * escala) + 2 * margen;
  const hoja = new OffscreenCanvas(ancho, alto);
  const x = hoja.getContext("2d", { willReadFrequently: true })!;
  x.drawImage(lienzo, caja.x, caja.y, caja.ancho, caja.alto, margen, margen, ancho - 2 * margen, alto - 2 * margen);
  const borde = x.getImageData(0, 0, ancho, alto);
  agregarBorde(borde.data, ancho, alto, FILO);
  x.putImageData(borde, 0, 0);
  return { foto: await hoja.convertToBlob({ type: "image/webp", quality: 0.86 }), ancho, alto };
}

type Figurita = { foto: Blob | null; color?: Rgb | null; ancho?: number; alto?: number };

async function figurita(foto: Blob, deMarca: boolean): Promise<Figurita> {
  const imagen = await createImageBitmap(foto);
  const lienzo = new OffscreenCanvas(imagen.width, imagen.height);
  const x = lienzo.getContext("2d", { willReadFrequently: true })!;
  x.fillStyle = "#fff";
  x.fillRect(0, 0, imagen.width, imagen.height);
  x.drawImage(imagen, 0, 0);
  const datos = x.getImageData(0, 0, imagen.width, imagen.height);
  const caja =
    recortar(datos.data, imagen.width, imagen.height) ?? (deMarca ? recortar(datos.data, imagen.width, imagen.height, true) : null);
  // Sin recorte, los pixeles quedan como estaban: el blanco no suma color.
  const color = deMarca ? colorDeEnvase(datos.data) : undefined;
  if (!caja) return { foto: null, color, ancho: imagen.width, alto: imagen.height };
  x.putImageData(datos, 0, 0);
  if (deMarca) return { ...(await pieza(lienzo, caja)), color };

  const escala = PIEZA / Math.max(caja.ancho, caja.alto);
  const ancho = caja.ancho * escala;
  const alto = caja.alto * escala;
  const pegatina = new OffscreenCanvas(LADO, LADO);
  const y = pegatina.getContext("2d", { willReadFrequently: true })!;
  y.drawImage(lienzo, caja.x, caja.y, caja.ancho, caja.alto, (LADO - ancho) / 2, (LADO - alto) / 2 - 4, ancho, alto);
  const borde = y.getImageData(0, 0, LADO, LADO);
  agregarBorde(borde.data, LADO, LADO, BORDE);
  y.putImageData(borde, 0, 0);

  // La sombra va dibujada en la imagen: un filtro CSS encima de algo que se mueve cuesta cuadros.
  const final = new OffscreenCanvas(LADO, LADO);
  const z = final.getContext("2d")!;
  z.shadowColor = "rgba(20, 10, 60, 0.34)";
  z.shadowBlur = 14;
  z.shadowOffsetY = 8;
  z.drawImage(pegatina, 0, 0);
  return { foto: await final.convertToBlob({ type: "image/webp", quality: 0.86 }) };
}

const responder = (r: RespuestaDeRecorte) => (self as unknown as { postMessage: (m: RespuestaDeRecorte) => void }).postMessage(r);

self.onmessage = async ({ data: { id, url, deMarca = false } }: MessageEvent<PedidoDeRecorte>) => {
  let foto: Blob;
  try {
    // Con la web y la API en direcciones distintas (la app, desarrollo), la cache puede tener la
    // foto que pidio un <img>, sin permiso para leerla: ahi se pide de nuevo.
    const respuesta = await fetch(url).catch(() => fetch(url, { cache: "reload" }));
    if (!respuesta.ok) return responder({ id, foto: null, hayQueReintentar: respuesta.status !== 404 });
    foto = await respuesta.blob();
  } catch {
    return responder({ id, foto: null, hayQueReintentar: true });
  }
  try {
    const { foto: recortada, ...demas } = await figurita(foto, deMarca);
    responder({ id, foto: recortada ?? foto, recortada: recortada !== null, ...demas });
  } catch {
    // Si no se pudo recortar, va la foto entera.
    responder({ id, foto, recortada: false });
  }
};
