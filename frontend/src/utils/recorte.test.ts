import { describe, expect, it } from "vitest";
import { agregarBorde, recortar } from "./recorte";

/* El recorte del fondo (openspec inicio-con-promos-destacadas), con fotos dibujadas. */

const L = 100;
type Color = [number, number, number];
const BLANCO: Color = [255, 255, 255];

function foto(fondo: Color = BLANCO) {
  const p = new Uint8ClampedArray(L * L * 4);
  for (let k = 0; k < L * L; k++) p.set([...fondo, 255], k * 4);
  return p;
}
const rectangulo = (p: Uint8ClampedArray, x: number, y: number, ancho: number, alto: number, color: Color) => {
  for (let j = y; j < y + alto; j++) for (let i = x; i < x + ancho; i++) p.set([...color, 255], (j * L + i) * 4);
};
/** Una pieza de varios colores, como un envase impreso. */
const envase = (p: Uint8ClampedArray, x: number, y: number, ancho: number, alto: number) => {
  const colores: Color[] = [[200, 30, 30], [30, 120, 40], [20, 40, 180], [230, 190, 20]];
  for (let j = 0; j < alto; j++) rectangulo(p, x, y + j, ancho, 1, colores[j % 4]);
};
const alfa = (p: Uint8ClampedArray, x: number, y: number) => p[(y * L + x) * 4 + 3];

describe("recortar", () => {
  it("una botella con un cartel al lado: queda la botella, sin el cartel", () => {
    const p = foto();
    envase(p, 20, 10, 30, 80);
    rectangulo(p, 70, 70, 18, 10, [20, 20, 20]);
    expect(recortar(p, L, L)).toEqual({ x: 20, y: 10, ancho: 30, alto: 80 });
    expect(alfa(p, 25, 20)).toBe(255);
    expect(alfa(p, 75, 75)).toBe(0);
    expect(alfa(p, 5, 5)).toBe(0);
  });

  it("un cartel que se mete en el recuadro del producto: no se recorta", () => {
    const p = foto();
    // Un paquete con una muesca donde va el cartel, sin tocarlo.
    envase(p, 20, 20, 60, 60);
    rectangulo(p, 60, 60, 20, 20, BLANCO);
    rectangulo(p, 66, 66, 14, 14, [20, 20, 20]);
    const antes = p.slice();
    expect(recortar(p, L, L)).toBeNull();
    expect(p).toEqual(antes);
  });

  it("un envase blanco sobre blanco: queda muy poco, no se recorta", () => {
    const p = foto();
    rectangulo(p, 25, 10, 50, 80, [250, 250, 250]);
    envase(p, 40, 45, 20, 10);
    expect(recortar(p, L, L)).toBeNull();
  });

  it("un envase blanco cortado abajo por donde entra el fondo: no se recorta", () => {
    const p = foto();
    envase(p, 20, 10, 60, 40);
    envase(p, 20, 50, 12, 50);
    envase(p, 68, 50, 12, 50);
    // El blanco del envase, unido al borde de abajo de la foto, con una etiqueta encima.
    rectangulo(p, 32, 50, 36, 50, [245, 245, 245]);
    envase(p, 38, 80, 24, 20);
    const antes = p.slice();
    expect(recortar(p, L, L)).toBeNull();
    expect(p).toEqual(antes);
  });

  it("el blanco puro entre las patas de un producto es fondo: se recorta", () => {
    const p = foto();
    envase(p, 20, 10, 60, 40);
    envase(p, 20, 50, 12, 40);
    envase(p, 68, 50, 12, 40);
    expect(recortar(p, L, L)).not.toBeNull();
  });

  it("fondo de color, como una foto sobre una mesa: no se recorta", () => {
    const p = foto([120, 90, 60]);
    envase(p, 30, 20, 30, 60);
    expect(recortar(p, L, L)).toBeNull();
  });

  it("lo que ocupa casi toda la foto no se recorta", () => {
    const p = foto();
    envase(p, 2, 2, 96, 96);
    expect(recortar(p, L, L)).toBeNull();
  });

  it("el blanco encerrado dentro del producto no es fondo", () => {
    const p = foto();
    envase(p, 20, 20, 60, 60);
    rectangulo(p, 40, 40, 20, 20, BLANCO);
    expect(recortar(p, L, L)).not.toBeNull();
    expect(alfa(p, 50, 50)).toBe(255);
  });
});

describe("agregarBorde", () => {
  it("pone un borde blanco y tapa los huecos encerrados", () => {
    const p = new Uint8ClampedArray(L * L * 4);
    envase(p, 30, 30, 40, 40);
    for (let j = 45; j < 55; j++) for (let i = 45; i < 55; i++) p[(j * L + i) * 4 + 3] = 0;
    agregarBorde(p, L, L, 5);
    expect(alfa(p, 27, 50)).toBe(255);
    expect([...p.slice((50 * L + 27) * 4, (50 * L + 27) * 4 + 3)]).toEqual(BLANCO);
    expect(alfa(p, 50, 50)).toBe(255);
    expect(alfa(p, 20, 50)).toBe(0);
  });
});

describe("para las tarjetas de Comunidad (solo la pieza principal)", () => {
  it("recorta aunque una esquina no sea blanca, y los pixeles de un recorte fallido no se tocan antes", () => {
    const lado = 20;
    const foto = new Uint8ClampedArray(lado * lado * 4).fill(255);
    const pintar = (x: number, y: number, c: number[]) => foto.set([...c, 255], (y * lado + x) * 4);
    for (let y = 6; y < 16; y++) for (let x = 6; x < 14; x++) pintar(x, y, [200, 30 + y * 10, x * 15]);
    pintar(19, 0, [0, 60, 160]);
    expect(recortar(foto.slice(), lado, lado)).toBeNull();
    expect(recortar(foto.slice(), lado, lado, true)).toEqual({ x: 6, y: 6, ancho: 8, alto: 10 });
  });
});
