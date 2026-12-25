/*
  El color de una marca sale de su envase (openspec comunidad-con-marcas-reales):
  el tono que mas pesa, corregido hasta que el nombre se lea con 4,5 a 1 en tinta
  o en blanco. Sin logos. Funciones puras: el tono lo saca el worker del recorte.
*/
export type Rgb = [number, number, number];
/** Fondo, luz del degrade y color del texto, listos para CSS. */
export type Pintura = { c: string; luz: string; t: string };

export const TINTA: Rgb = [20, 18, 43];
const BLANCO: Rgb = [255, 255, 255];
const NEGRO: Rgb = [0, 0, 0];

/** El tono dominante de unos pixeles RGBA, contando mas lo saturado; null si casi no hay color. */
export function colorDeEnvase(pixeles: Uint8ClampedArray): Rgb | null {
  const tonos = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  let opacos = 0;
  for (let k = 0; k < pixeles.length; k += 8) {
    if (pixeles[k + 3] < 128) continue;
    opacos++;
    const r = pixeles[k], g = pixeles[k + 1], b = pixeles[k + 2];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const saturacion = max ? (max - min) / max : 0;
    if (saturacion < 0.35 || max < 60) continue;
    const d = max - min;
    const sexto = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const tono = tonos[Math.floor(sexto * 4) % 24];
    const peso = saturacion * saturacion;
    tono[0] += peso;
    tono[1] += r * peso;
    tono[2] += g * peso;
    tono[3] += b * peso;
  }
  const gana = tonos.reduce((a, b) => (b[0] > a[0] ? b : a));
  if (gana[0] === 0 || gana[0] < opacos * 0.01) return null;
  return [Math.round(gana[1] / gana[0]), Math.round(gana[2] / gana[0]), Math.round(gana[3] / gana[0])];
}

export function luminancia([r, g, b]: Rgb): number {
  const [x, y, z] = [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

export function contraste(a: Rgb, b: Rgb): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (oscuro + 0.05);
}

const mezcla = (a: Rgb, b: Rgb, k: number): Rgb => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * k)) as Rgb;
const css = (c: Rgb) => `rgb(${c.join(" ")})`;

/** El fondo (con su luz) y el texto de un color: los claros llevan tinta, los demas blanco. */
export function pintura(color: Rgb): Pintura {
  // Un poco apagado: el tono del envase se reconoce sin que la grilla grite.
  const [r, v, a] = color;
  const gris = Math.round(0.3 * r + 0.59 * v + 0.11 * a);
  const apagado = mezcla(mezcla(color, [gris, gris, gris], 0.17), TINTA, luminancia(color) > 0.3 ? 0.02 : 0.08);
  const claro = luminancia(apagado) > 0.3;
  let c = apagado;
  let luz = c;
  for (let k = 0; k < 40; k++) {
    luz = mezcla(c, BLANCO, claro ? 0.14 : 0.05);
    if (claro ? contraste(c, TINTA) >= 4.8 : contraste(luz, BLANCO) >= 4.6) break;
    c = mezcla(c, claro ? BLANCO : NEGRO, 0.05);
  }
  return { c: css(c), luz: css(luz), t: css(claro ? TINTA : BLANCO) };
}

/* Mientras no hay foto, o si no tiene un color claro: uno de Changuito, fijo para cada marca. */
const DE_CHANGUITO: Rgb[] = [[91, 61, 245], [11, 107, 67], [160, 38, 108], [20, 92, 150], [170, 62, 24], [62, 48, 140]];

export function colorDeRespaldo(id: string): Rgb {
  let suma = 0;
  for (const letra of id) suma = (suma * 31 + letra.charCodeAt(0)) % 9973;
  return DE_CHANGUITO[suma % DE_CHANGUITO.length];
}
