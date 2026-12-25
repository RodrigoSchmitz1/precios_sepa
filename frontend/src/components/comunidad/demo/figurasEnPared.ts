/* Las 16 personas elegidas, dibujadas, como tarjetas de la pared. */
import type { Tarjeta } from "../motorDeLaPared";
import { colorDe, figuraSvg } from "./figura";
import { DEGRADADOS, TONOS } from "./trazos";

function cargarImagen(svg: string): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const imagen = new Image();
    imagen.onload = () => ok(imagen);
    imagen.onerror = mal;
    imagen.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

export const tarjetasDePersonas =
  (gente: readonly { id: number; nombre: string }[]): Tarjeta =>
  async (i, ancho, alto) => {
    const { id, nombre } = gente[i];
    const altoVista = (alto / ancho) * 100;
    const zoom = Math.min(1.1, (altoVista - 4) / 114);
    const imagen = await cargarImagen(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 100 ${altoVista}"><defs>${DEGRADADOS}</defs><rect width="100" height="${altoVista}" fill="url(#com-f${colorDe(id)})"/><g transform="translate(${50 - 50 * zoom} ${altoVista - 114 * zoom}) scale(${zoom})">${figuraSvg(id)}</g></svg>`,
    );
    return (x) => {
      const color = TONOS[colorDe(id)][5];
      x.drawImage(imagen, 0, 0, ancho, alto);
      const sombra = x.createLinearGradient(0, alto - 96, 0, alto);
      sombra.addColorStop(0, `${color}00`);
      sombra.addColorStop(0.62, `${color}e6`);
      sombra.addColorStop(1, color);
      x.fillStyle = sombra;
      x.fillRect(0, alto - 96, ancho, 96);
      x.fillStyle = "#fff";
      x.textAlign = "center";
      x.font = "800 37px Manrope,sans-serif";
      x.fillText(nombre, ancho / 2, alto - 16, ancho - 16);
    };
  };
