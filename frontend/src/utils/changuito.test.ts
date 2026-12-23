import { describe, expect, it } from "vitest";
import { ALTO, ANCHO, altoDeEnvase, Changuito } from "./changuito";

const FORMAS = [350, 1000, 500, 1500, 900, 250, 2250, 200];

function llenar(n: number): Changuito {
  const mundo = new Changuito();
  for (let i = 0; i < n; i++) {
    const alto = altoDeEnvase(FORMAS[i % FORMAS.length]);
    mundo.agregar(`779000000000${i}`, alto * (i % 3 === 0 ? 1.3 : 0.55), alto, 110 + ((i * 97) % 220), -60 - i * 30);
  }
  return mundo;
}

describe("la fisica del changuito", () => {
  it.each([1, 12, 24])("con %i productos termina quieta en menos de 3 s y ninguno queda fuera", (n) => {
    const mundo = llenar(n);
    let ms = 0;
    while (mundo.cuadro(16.7)) ms += 16.7;
    expect(ms).toBeLessThan(3000);
    for (const c of mundo.cuerpos) {
      const x = (c.a.x + c.b.x) / 2;
      const y = (c.a.y + c.b.y) / 2;
      expect(x).toBeGreaterThan(40);
      expect(x).toBeLessThan(ANCHO);
      expect(y).toBeGreaterThan(-20);
      expect(y).toBeLessThan(ALTO - 40);
      // Quieto de verdad: apoyado, no congelado a mitad de la caida.
      expect(Math.abs(c.a.y - c.a.py)).toBeLessThan(0.4);
    }
  });

  it("acomodado de una, sin recorrido", () => {
    const mundo = llenar(12);
    mundo.acomodar();
    for (const c of mundo.cuerpos) expect((c.a.y + c.b.y) / 2).toBeGreaterThan(0);
  });

  it("el alto sale del envase, entre 24 y 138", () => {
    expect(altoDeEnvase(null)).toBe(80);
    expect(altoDeEnvase(1)).toBeGreaterThanOrEqual(24);
    expect(altoDeEnvase(20000)).toBe(138);
  });

  it("sumar uno ya sumado no lo duplica", () => {
    const mundo = llenar(2);
    mundo.agregar(mundo.cuerpos[0].id, 50, 80);
    expect(mundo.cuerpos).toHaveLength(2);
  });
});
