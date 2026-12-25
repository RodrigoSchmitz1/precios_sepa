/*
  La figura de una persona y sus colores, como texto SVG: la usan los
  componentes (Figura) y la textura de la pared. Cuando haya fotos, cambia solo
  esto.
*/
import type { Marca } from "./ejemplos";
import { CABEZA, CUELLO, CUERPO, PELOS, SOMBRA, TONOS } from "./trazos";

/** El color y el peinado salen del identificador: siempre los mismos. */
export const colorDe = (id: number) => (id * 5) % TONOS.length;
export const peinadoDe = (id: number) => (id + Math.floor(id / PELOS.length)) % PELOS.length;

export function figuraSvg(id: number): string {
  const color = colorDe(id);
  const [detras, delante] = PELOS[peinadoDe(id)];
  const piel = `url(#com-c${color})`;
  const pelo = `url(#com-p${color})`;
  const brillo = `<g fill="none" stroke="url(#com-rim)" stroke-width="1.3"><path d="${detras || CABEZA}"/><path d="${CUERPO}"/></g>`;
  return [
    detras ? `<path fill="${pelo}" d="${detras}"/>` : "",
    `<path fill="${pelo}" d="${CUERPO}"/>`,
    `<path fill="${piel}" d="${CUELLO}"/>`,
    `<path fill="${TONOS[color][5]}" opacity=".28" d="${SOMBRA}"/>`,
    `<path fill="${piel}" d="${CABEZA}"/>`,
    brillo,
    `<path fill="${pelo}" d="${delante}"/>`,
  ].join("");
}

/** El fondo y el texto de cada marca. */
export const estiloDeMarca = (m: Marca) => ({ background: `radial-gradient(110% 90% at 15% 0,${m.colores[0]},${m.colores[1]})`, color: m.colores[2] });
